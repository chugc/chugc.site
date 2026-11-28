package site.chugc.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;

/** Network-first static resources with a bundled first-launch offline fallback. */
final class OfflineSite {
    private static final String HOST = "main.chugc.workers.dev";
    private final AssetManager assets;
    OfflineSite(AssetManager assets) { this.assets = assets; }

    private static String assetPath(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme()) || !HOST.equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)) return null;
        String path = uri.getPath();
        if (path == null || !path.matches("/[A-Za-z0-9_./-]*")) return null;
        for (String part : path.split("/")) if (part.equals("..")) return null;
        if (path.endsWith("/")) path += "index.html";
        if (path.equals("/sw.js")) return null; // Do not install a bundled fallback as a fresh online cache.
        return "site" + path;
    }

    private static String mime(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".xml")) return "application/xml";
        if (p.endsWith(".txt")) return "text/plain";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    WebResourceResponse intercept(WebResourceRequest request) {
        if (!"GET".equalsIgnoreCase(request.getMethod())) return null;
        String path = assetPath(request.getUrl());
        if (path == null) return null;
        InputStream local;
        try { local = assets.open(path); } catch (IOException notBundled) { return null; }
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(request.getUrl().toString()).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);
            conn.setUseCaches(false);
            conn.setRequestProperty("Accept-Encoding", "identity");
            if (conn.getResponseCode() == 200) {
                final HttpURLConnection openConnection = conn;
                InputStream remote = new FilterInputStream(conn.getInputStream()) {
                    @Override public void close() throws IOException { try { super.close(); } finally { openConnection.disconnect(); } }
                };
                local.close();
                WebResourceResponse result = new WebResourceResponse(mime(path), path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css") ? "UTF-8" : null, remote);
                result.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
                return result;
            }
            conn.disconnect();
        } catch (IOException error) {
            if (conn != null) conn.disconnect();
        }
        try {
            if (path.endsWith(".html")) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int count;
                while ((count = local.read(buffer)) != -1) bytes.write(buffer, 0, count);
                local.close();
                String html = new String(bytes.toByteArray(), StandardCharsets.UTF_8)
                    .replace("id=\"offline-banner\" hidden", "id=\"offline-banner\" data-offline-copy=\"true\"");
                local = new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8));
            }
            WebResourceResponse result = new WebResourceResponse(mime(path), path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css") ? "UTF-8" : null, local);
            result.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
            return result;
        } catch (IOException error) {
            try { local.close(); } catch (IOException ignored) { }
            return null;
        }
    }
}
