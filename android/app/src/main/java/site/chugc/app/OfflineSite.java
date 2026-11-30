package site.chugc.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.util.AtomicFile;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Network-first public pages, with saved visited copies and a bundled fallback. */
final class OfflineSite {
    private static final String HOST = "main.chugc.workers.dev";
    private static final int MAX_FILE = 8 * 1024 * 1024;
    private static final long MAX_CACHE = 32L * 1024 * 1024;
    private final AssetManager assets;
    private final File cacheRoot;
    OfflineSite(AssetManager assets, File cacheRoot) { this.assets = assets; this.cacheRoot = cacheRoot; }

    private static String assetPath(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme()) || !HOST.equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)) return null;
        String path = uri.getPath();
        if (path == null || !path.equals(uri.getEncodedPath()) || !path.matches("/[A-Za-z0-9_./-]*")) return null;
        for (String part : path.split("/")) if (part.equals("..")) return null;
        if (path.startsWith("/api/") || path.equals("/sw.js")) return null;
        String query = uri.getEncodedQuery();
        if (query != null && !(path.startsWith("/assets/") && query.matches("v=\\d+(&scene=\\d+)?"))) return null;
        if (path.endsWith("/")) path += "index.html";
        if (mime(path).equals("application/octet-stream")) return null;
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

    private static byte[] readLimited(InputStream in) throws IOException {
        try (InputStream source = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count, size = 0;
            while ((count = source.read(buffer)) != -1) {
                size += count;
                if (size > MAX_FILE) throw new IOException("Static file too large to cache");
                out.write(buffer, 0, count);
            }
            return out.toByteArray();
        }
    }

    private static void collect(File dir, List<File> files) {
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File f : children) {
            if (f.isDirectory()) collect(f, files);
            else if (f.isFile() && !f.getName().endsWith(".bak") && !f.getName().endsWith(".new")) files.add(f);
        }
    }

    private synchronized void save(String name, byte[] data) {
        File file = new File(cacheRoot, name);
        File dir = file.getParentFile();
        if (dir == null || (!dir.isDirectory() && !dir.mkdirs())) return;
        AtomicFile atomic = new AtomicFile(file);
        FileOutputStream stream = null;
        try {
            stream = atomic.startWrite();
            stream.write(data);
            atomic.finishWrite(stream);
            List<File> files = new ArrayList<>();
            collect(cacheRoot, files);
            long total = 0;
            for (File f : files) total += f.length();
            Collections.sort(files, new Comparator<File>() {
                @Override public int compare(File a, File b) { return Long.compare(a.lastModified(), b.lastModified()); }
            });
            for (File f : files) {
                if (total <= MAX_CACHE) break;
                long size = f.length();
                if (f.delete()) total -= size;
            }
        } catch (IOException e) { if (stream != null) atomic.failWrite(stream); }
    }

    private synchronized byte[] local(String path) {
        try { return readLimited(new AtomicFile(new File(cacheRoot, path)).openRead()); }
        catch (IOException ignored) { /* use the built-in first-launch copy */ }
        try { return readLimited(assets.open(path)); }
        catch (IOException ignored) { return null; }
    }

    private static WebResourceResponse response(String path, byte[] data, boolean offline) {
        if (offline && path.endsWith(".html")) {
            String html = new String(data, StandardCharsets.UTF_8)
                .replace("id=\"offline-banner\" hidden", "id=\"offline-banner\" data-offline-copy=\"true\"");
            data = html.getBytes(StandardCharsets.UTF_8);
        }
        WebResourceResponse result = new WebResourceResponse(mime(path), path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css") ? "UTF-8" : null, new ByteArrayInputStream(data));
        result.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
        return result;
    }

    WebResourceResponse intercept(WebResourceRequest request) {
        if (!"GET".equalsIgnoreCase(request.getMethod())) return null;
        String path = assetPath(request.getUrl());
        if (path == null) return null;
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(request.getUrl().toString()).openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);
            conn.setUseCaches(false);
            conn.setRequestProperty("Accept-Encoding", "identity");
            int status = conn.getResponseCode();
            if (status == 200) {
                if (conn.getContentLength() > MAX_FILE) return null;
                byte[] data = readLimited(conn.getInputStream());
                save(path, data);
                return response(path, data, false);
            }
            if (status < 500) return null; // Preserve real redirects and not-found responses.
        } catch (IOException ignored) { /* use last visited or built-in copy */ }
        finally { if (conn != null) conn.disconnect(); }
        byte[] data = local(path);
        return data == null ? null : response(path, data, true);
    }
}
