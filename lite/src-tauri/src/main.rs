#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use include_dir::{include_dir, Dir};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tauri::{http, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri::webview::{NewWindowResponse, PageLoadEvent};

static SITE: Dir<'_> = include_dir!("$CARGO_MANIFEST_DIR/../../public");
static TEMP_ID: AtomicU64 = AtomicU64::new(0);
const MAX_SIZE: u64 = 8 * 1024 * 1024;
const ORIGIN: &str = "https://main.chugc.workers.dev";

// Reject any encoded/path-special characters rather than ever accessing arbitrary files.
fn safe_file(path: &str) -> Option<String> {
    if !path.starts_with('/') || !path.bytes().all(|b| b.is_ascii_alphanumeric() || b"/._-".contains(&b)) {
        return None;
    }
    if path.split('/').any(|part| part == "..") { return None; }
    let mut name = path.trim_start_matches('/').to_owned();
    if name.is_empty() || name.ends_with('/') { name.push_str("index.html"); }
    if name == "sw.js" { return None; } // native protocol supplies offline behavior
    Some(name)
}

fn marked_offline(data: Vec<u8>, name: &str) -> Vec<u8> {
    if name.ends_with(".html") {
        String::from_utf8_lossy(&data).replace("id=\"offline-banner\" hidden", "id=\"offline-banner\" data-offline-copy=\"true\"").into_bytes()
    } else { data }
}

fn save_cache(root: &Path, name: &str, data: &[u8]) {
    let target = root.join(name);
    if let Some(parent) = target.parent() {
        if std::fs::create_dir_all(parent).is_err() { return; }
        let temp = parent.join(format!(".cgc-{}-{}.tmp", std::process::id(), TEMP_ID.fetch_add(1, Ordering::Relaxed)));
        if std::fs::write(&temp, data).is_ok() {
            if std::fs::rename(&temp, &target).is_err() {
                // Windows rename cannot replace an existing destination.
                let _ = std::fs::remove_file(&target);
                let _ = std::fs::rename(&temp, &target);
            }
        }
        let _ = std::fs::remove_file(temp);
    }
}

fn response(status: u16, mime: &str, data: Vec<u8>) -> http::Response<Vec<u8>> {
    http::Response::builder().status(status).header("Content-Type", mime).header("Cache-Control", "no-store").body(data).expect("valid response")
}

fn serve(path: &str, query: Option<&str>, method: &str, cache: Option<PathBuf>, client: &reqwest::blocking::Client, force_offline: bool) -> http::Response<Vec<u8>> {
    if method != "GET" { return response(405, "text/plain", b"Method not allowed".to_vec()); }
    let name = match safe_file(path) { Some(n) => n, None => return response(404, "text/plain", b"Not found".to_vec()) };
    let mime = mime_guess::from_path(&name).first_or_octet_stream().essence_str().to_owned();
    let bundled = SITE.get_file(&name);
    if !force_offline {
        let url = format!("{}{}{}", ORIGIN, path, query.map(|q| format!("?{}", q)).unwrap_or_default());
        if let Ok(res) = client.get(url).send() {
            if res.status().is_success() {
                let mut bytes = Vec::new();
                if res.take(MAX_SIZE + 1).read_to_end(&mut bytes).is_ok() && bytes.len() as u64 <= MAX_SIZE {
                    // Cache only the public bundled paths, never arbitrary requests or HTML queries.
                    if bundled.is_some() && (query.is_none() || name.starts_with("assets/")) {
                        if let Some(root) = &cache { save_cache(root, &name, &bytes); }
                    }
                    return response(200, &mime, bytes);
                }
            }
        }
    }
    if let Some(data) = cache.and_then(|root| std::fs::read(root.join(&name)).ok()) {
        return response(200, &mime, marked_offline(data, &name));
    }
    if let Some(file) = bundled { return response(200, &mime, marked_offline(file.contents().to_vec(), &name)); }
    response(503, "text/plain; charset=utf-8", "অফলাইনে এই পৃষ্ঠাটি সংরক্ষিত নেই।".as_bytes().to_vec())
}

fn internal(url: &tauri::Url) -> bool {
    (url.scheme() == "cgc" && url.host_str() == Some("localhost")) ||
    ((url.scheme() == "http" || url.scheme() == "https") && url.host_str() == Some("cgc.localhost"))
}
fn open_external(url: &tauri::Url) {
    if url.username().is_empty() && url.password().is_none() && ["http", "https", "tel", "mailto"].contains(&url.scheme()) {
        let _ = open::that(url.as_str());
    }
}

fn main() {
    let client = reqwest::blocking::Client::builder().timeout(Duration::from_secs(6)).redirect(reqwest::redirect::Policy::none()).build().expect("HTTP client");
    tauri::Builder::default()
        .register_asynchronous_uri_scheme_protocol("cgc", move |ctx, request, responder| {
            let cache = ctx.app_handle().path().app_cache_dir().ok().map(|p| p.join("site"));
            let path = request.uri().path().to_string();
            let query = request.uri().query().map(str::to_owned);
            let method = request.method().as_str().to_owned();
            let client = client.clone();
            let offline = std::env::var_os("CGC_LITE_FORCE_OFFLINE").is_some();
            std::thread::spawn(move || responder.respond(serve(&path, query.as_deref(), &method, cache, &client, offline)));
        })
        .setup(|app| {
            let smoke = std::env::var_os("CGC_LITE_FORCE_OFFLINE").is_some();
            if smoke {
                let handle = app.handle().clone();
                std::thread::spawn(move || { std::thread::sleep(Duration::from_secs(45)); handle.exit(1); });
            }
            WebviewWindowBuilder::new(app, "main", WebviewUrl::CustomProtocol("cgc://localhost/".parse().unwrap()))
                .title("cgc lite").inner_size(1100.0, 760.0).min_inner_size(320.0, 440.0)
                .on_page_load(move |window, payload| {
                    if smoke && payload.event() == PageLoadEvent::Finished {
                        let _ = window.eval(r#"if (document.querySelector('h1') && document.querySelector('#offline-banner[data-offline-copy="true"]') && document.styleSheets.length) { document.title = 'CGC_SMOKE_OK'; }"#);
                    }
                })
                .on_document_title_changed(move |window, title| {
                    if smoke && title == "CGC_SMOKE_OK" { window.app_handle().exit(0); }
                })
                .on_navigation(|url| { if internal(url) { true } else { open_external(url); false } })
                .on_new_window(|url, _features| { if !internal(&url) { open_external(&url); } NewWindowResponse::Deny })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error running cgc lite");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn paths_are_restricted() {
        assert_eq!(safe_file("/").as_deref(), Some("index.html"));
        assert_eq!(safe_file("/teachers/").as_deref(), Some("teachers/index.html"));
        for p in ["/../password", "/%2e%2e/x", "/foo\\bar", "/sw.js"] { assert!(safe_file(p).is_none(), "{p}"); }
    }
    #[test]
    fn first_launch_offline_uses_embedded_pages() {
        let client = reqwest::blocking::Client::new();
        for page in ["/", "/teachers/", "/assets/css/base.css"] {
            let res = serve(page, None, "GET", None, &client, true);
            assert_eq!(res.status(), 200);
            if page == "/" { assert!(String::from_utf8_lossy(res.body()).contains("data-offline-copy=\"true\"")); }
        }
        assert_eq!(serve("/missing/", None, "GET", None, &client, true).status(), 503);
        assert_eq!(serve("/", None, "POST", None, &client, true).status(), 405);
    }
}
