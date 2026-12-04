package ec.fincontrol.app;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.JsResult;
import android.app.AlertDialog;
import android.webkit.RenderProcessGoneDetail;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Solo APK debug. UI Angular real, transporte ficticio, sin Capacitor/Keystore. */
public class LedgerPreviewActivity extends Activity {
    public WebView webView;
    private AlertDialog confirmation;
    private JsResult pendingConfirmation;
    protected boolean allowApiNetwork(WebResourceRequest request) { return false; }
    protected String fixtureScript() { return "/ledger-fixture.js"; }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (!getIntent().getBooleanExtra("synthetic-only", false)) { finish(); return; }
        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(false);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        boolean reviewControls = getIntent().getBooleanExtra("review-controls", false);
        if (reviewControls) webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                android.net.Uri origin = android.net.Uri.parse(url);
                if (!"https".equals(origin.getScheme()) || !"localhost".equals(origin.getHost())
                        || pendingConfirmation != null || isFinishing()) { result.cancel(); return true; }
                pendingConfirmation = result;
                confirmation = new AlertDialog.Builder(LedgerPreviewActivity.this)
                        .setTitle("Confirmar acción").setMessage(message)
                        .setNegativeButton("Cancelar", (dialog, which) -> finishConfirmation(false))
                        .setPositiveButton("Confirmar", (dialog, which) -> finishConfirmation(true))
                        .setOnCancelListener(dialog -> finishConfirmation(false)).create();
                confirmation.show();
                confirmation.getButton(AlertDialog.BUTTON_NEGATIVE).requestFocus();
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // El sandbox por defecto no permite red; la subclase de ensayo
                // real exige su autorización/fixture y allowlist HTTPS exacta.
                if (allowApiNetwork(request)) return null;
                String path = request.getUrl().getPath();
                if (!"https".equals(request.getUrl().getScheme()) || !"localhost".equals(request.getUrl().getHost())
                        || path == null || path.contains("..")) return denied();
                try {
                    if ("/ledger-fixture.js".equals(path) && fixtureScript() == null) return denied();
                    String asset = "/ledger-fixture.js".equals(path) ? "ledger-fixture.js"
                            : "public/" + ("/".equals(path) ? "index.html" : path.substring(1));
                    InputStream stream = getAssets().open(asset);
                    String mime = path.endsWith(".css") ? "text/css"
                            : path.endsWith(".js") ? "application/javascript" : "text/html";
                    if ("/".equals(path) || path.endsWith("index.html")) {
                        String html;
                        try (InputStream input = stream; ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                            byte[] buffer = new byte[4096];
                            int count;
                            while ((count = input.read(buffer)) != -1) {
                                if (bytes.size() + count > 2097152) throw new java.io.IOException("HTML_TOO_LARGE");
                                bytes.write(buffer, 0, count);
                            }
                            html = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
                        }
                        if (fixtureScript() != null) {
                            html = html.replace("</head>", "<script src=\"" + fixtureScript() + "\"></script></head>");
                        }
                        stream = new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8));
                    }
                    return new WebResourceResponse(mime, "UTF-8", stream);
                } catch (Exception ignored) { return denied(); }
            }
            private WebResourceResponse denied() {
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                        java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                view.destroy();
                webView = null;
                finish();
                return true;
            }
        });
        setContentView(webView);
        webView.loadUrl("https://localhost/" + (reviewControls ? "?review-controls=1" : ""));
    }
    private void finishConfirmation(boolean accepted) {
        JsResult result = pendingConfirmation;
        pendingConfirmation = null;
        if (result != null) { if (accepted) result.confirm(); else result.cancel(); }
    }
    @Override public void onDestroy() {
        finishConfirmation(false);
        if (confirmation != null) confirmation.dismiss();
        if (webView != null) { webView.stopLoading(); webView.destroy(); }
        super.onDestroy();
    }
}
