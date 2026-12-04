package ec.fincontrol.app;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** QA separado, módulos reales en WebView sin Capacitor/JavaScriptInterface/red/cuenta. */
public class ReceiptReviewActivity extends Activity {
    private final Handler deadline = new Handler(Looper.getMainLooper());
    private final Set<String> paths = new HashSet<>();
    private final ArrayList<String> checks = new ArrayList<>();
    private String trial;
    private String manifestHash;
    private File resultFile;
    private WebView web;
    private boolean recorded;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        trial = getIntent().getStringExtra("review-trial");
        if (!"ec.fincontrol.app.receiptreview".equals(getPackageName())
                || !getIntent().getBooleanExtra("synthetic-only", false) || trial == null
                || !trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
                || getPackageManager().checkPermission("android.permission.INTERNET", getPackageName()) == PackageManager.PERMISSION_GRANTED) {
            finish(); return;
        }
        resultFile = new File(getFilesDir(), "receipt-review-" + trial + ".json");
        if (resultFile.exists() || new File(resultFile.getPath() + ".ready").exists()) { finish(); return; }
        try {
            byte[] bytes = asset("receipt-review/manifest.json");
            JSONObject manifest = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
            if (!"FINCONTROL_RECEIPT_ASSETS_V1".equals(manifest.getString("format"))) throw new IllegalStateException();
            manifestHash = hash(bytes);
            JSONArray expected = manifest.getJSONArray("checks");
            if (expected.length() != 11) throw new IllegalStateException();
            for (int index = 0; index < expected.length(); index++) {
                String name = expected.getString(index);
                if (!name.matches("[a-z_]{1,80}") || checks.contains(name)) throw new IllegalStateException();
                checks.add(name);
            }
            JSONObject files = manifest.getJSONObject("files");
            for (var iterator = files.keys(); iterator.hasNext();) {
                String path = iterator.next();
                if (!path.matches("receipt-review/(index\\.html|checks\\.js|review\\.css|contract\\.js|core/[a-z-]+\\.js)"))
                    throw new IllegalStateException();
                paths.add("/" + path);
            }
        } catch (Exception ignored) { finish(); return; }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WebView.setWebContentsDebuggingEnabled(false);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true); // Necesario para probar el módulo local real, no contenido externo.
        web.getSettings().setDomStorageEnabled(false);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                String text = message.message();
                if (!recorded && "https://localhost/receipt-review/checks.js".equals(message.sourceId())
                        && text != null && text.length() <= 4096 && text.startsWith("FINCONTROL_RECEIPT_REVIEW:")) {
                    try { record(new JSONObject(text.substring("FINCONTROL_RECEIPT_REVIEW:".length())), null); }
                    catch (Exception ignored) { recordFailure("INVALID_RESULT"); }
                }
                return true; // No publicar mensajes/errores arbitrarios del WebView.
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                var uri = request.getUrl();
                String path = uri.getPath();
                if (!"GET".equals(request.getMethod()) || !"https".equals(uri.getScheme())
                        || !"localhost".equals(uri.getHost()) || uri.getPort() != -1 || uri.getUserInfo() != null
                        || uri.getQuery() != null || path == null) return denied();
                if ("/receipt-review/".equals(path)) path = "/receipt-review/index.html";
                if (!paths.contains(path)) return denied();
                try {
                    String mime = path.endsWith(".js") ? "application/javascript" : path.endsWith(".css") ? "text/css" : "text/html";
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", "no-store");
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
                    return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, getAssets().open(path.substring(1)));
                } catch (Exception ignored) { return denied(); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                recordFailure("RENDERER_STOPPED"); view.destroy(); web = null; finish(); return true;
            }
        });
        setContentView(web);
        deadline.postDelayed(() -> recordFailure("WEBVIEW_TIMEOUT"), 60000);
        web.loadUrl("https://localhost/receipt-review/#" + trial);
    }
    private WebResourceResponse denied() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
            java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private byte[] asset(String path) throws Exception {
        try (InputStream input = getAssets().open(path); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096]; int count;
            while ((count = input.read(buffer)) != -1) {
                if (output.size() + count > 8192) throw new IllegalStateException();
                output.write(buffer, 0, count);
            }
            return output.toByteArray();
        }
    }
    private static String hash(byte[] bytes) throws Exception {
        StringBuilder result = new StringBuilder();
        for (byte value : MessageDigest.getInstance("SHA-256").digest(bytes))
            result.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
        return result.toString();
    }
    private void recordFailure(String code) {
        try { record(new JSONObject().put("id", trial).put("checks", new JSONObject()).put("status", "BLOQUEADA").put("elapsed_ms", 0), code); }
        catch (Exception ignored) { /* El colector no afirma éxito sin JSON válido. */ }
    }
    private void record(JSONObject supplied, String code) throws Exception {
        if (recorded || resultFile == null) return;
        if (!trial.equals(supplied.getString("id"))) throw new IllegalStateException();
        JSONObject suppliedChecks = supplied.getJSONObject("checks"), verified = new JSONObject();
        boolean complete = "EN_REVISION".equals(supplied.getString("status")) && suppliedChecks.length() == checks.size();
        for (String name : checks) {
            boolean pass = Boolean.TRUE.equals(suppliedChecks.opt(name));
            verified.put(name, pass); complete &= pass;
        }
        long elapsed = supplied.getLong("elapsed_ms");
        if (elapsed < 0 || elapsed > 60000) throw new IllegalStateException();
        JSONObject report = new JSONObject().put("id", trial).put("phase", 10).put("decision", "DEC-072")
            .put("status", complete ? "EN_REVISION" : "BLOQUEADA").put("synthetic_only", true)
            .put("real_webview", true).put("real_ocr", false).put("api_used", false)
            .put("financial_operations", false).put("junit_executed", false)
            .put("ocr_adapter", "explicit_synthetic_double").put("package", getPackageName())
            .put("source_manifest_sha256", manifestHash).put("checks", verified).put("elapsed_ms", elapsed);
        if (!complete) report.put("failure_code", code == null ? "LOCAL_CHECK_FAILED" : code);
        Files.write(resultFile.toPath(), (report.toString(2) + "\n").getBytes(StandardCharsets.UTF_8), StandardOpenOption.CREATE_NEW);
        // El colector espera el marcador creado DESPUÉS de cerrar el JSON.
        Files.write(new File(resultFile.getPath() + ".ready").toPath(), new byte[0], StandardOpenOption.CREATE_NEW);
        recorded = true; deadline.removeCallbacksAndMessages(null);
    }
    @Override public void onPause() {
        if (!recorded && web != null) { recordFailure("ACTIVITY_PAUSED"); web.stopLoading(); }
        super.onPause();
    }
    @Override public void onDestroy() {
        deadline.removeCallbacksAndMessages(null);
        if (web != null) { web.stopLoading(); web.destroy(); web = null; }
        super.onDestroy();
    }
}
