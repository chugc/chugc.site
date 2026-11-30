package site.chugc.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.os.Message;
import android.widget.Toast;

import java.util.Locale;

/** A deliberately small web shell. No JavaScript/native bridge or credential storage. */
public class MainActivity extends Activity {
    private static final String HOME = "https://main.chugc.workers.dev/";
    private static final String HOST = "main.chugc.workers.dev";
    private WebView web;
    private boolean showingError;

    private static boolean isSite(Uri uri) {
        return "https".equalsIgnoreCase(uri.getScheme()) && HOST.equalsIgnoreCase(uri.getHost())
                && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private void openExternal(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!scheme.equals("https") && !scheme.equals("http") && !scheme.equals("tel") && !scheme.equals("mailto")) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "লিংক খোলার উপযুক্ত অ্যাপ পাওয়া যায়নি।", Toast.LENGTH_SHORT).show(); }
    }

    private boolean route(Uri uri) {
        if (isSite(uri)) return false;
        openExternal(uri);
        return true;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        // Reserve system bars on modern edge-to-edge Android devices as well.
        web.setOnApplyWindowInsetsListener((View view, android.view.WindowInsets insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        OfflineSite offlineSite = new OfflineSite(getAssets(), new java.io.File(getCacheDir(), "site-cache"));
        web.setWebViewClient(new WebViewClient() {
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) { return offlineSite.intercept(request); }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return route(req.getUrl()); }
            @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return route(Uri.parse(url)); }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) { if (!url.startsWith("data:")) showingError = false; }
            @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame() && !showingError) {
                    showingError = true;
                    view.loadDataWithBaseURL(null, "<!doctype html><html lang='bn'><meta name='viewport' content='width=device-width,initial-scale=1'><body style='font-family:sans-serif;padding:24px;line-height:1.6'><h1>পেজ খোলা যায়নি</h1><p>এই পৃষ্ঠার অফলাইন কপি না থাকলে ইন্টারনেট চালু করে আবার চেষ্টা করুন।</p><p><a href='" + HOME + "'>আবার চেষ্টা করুন</a></p></body></html>", "text/html", "UTF-8", null);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean dialog, boolean userGesture, Message resultMsg) {
                if (!userGesture) return false;
                WebView popup = new WebView(MainActivity.this);
                popup.getSettings().setJavaScriptEnabled(false);
                popup.getSettings().setAllowFileAccess(false);
                popup.getSettings().setAllowContentAccess(false);
                popup.setWebViewClient(new WebViewClient() {
                    private boolean handle(Uri uri) {
                        if (isSite(uri)) web.loadUrl(uri.toString()); else openExternal(uri);
                        popup.post(popup::destroy);
                        return true;
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) { return handle(req.getUrl()); }
                    @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return handle(Uri.parse(url)); }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
        });
        web.setDownloadListener((url, userAgent, contentDisposition, mimetype, length) -> openExternal(Uri.parse(url)));
        web.loadUrl(HOME);
    }

    @Override @SuppressWarnings("deprecation") public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
