package ec.fincontrol.app;

import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.CapConfig;
import com.getcapacitor.ServerPath;
import com.capacitorjs.plugins.app.AppPlugin;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;

/** Angular real y CSV nativo real; API y almacenamiento DOBLES en paquete sin INTERNET. */
public class ReportsReviewActivity extends BridgeActivity {
    volatile Uri selectedDocument;
    @Override public void onCreate(Bundle state) {
        config = new CapConfig.Builder(this).setHostname("localhost").setAndroidScheme("https")
            .setAllowNavigation(new String[0]).setAllowMixedContent(false)
            .setResolveServiceWorkerRequests(false).setWebContentsDebuggingEnabled(false)
            .setLoggingEnabled(false).create();
        bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.ASSET_PATH, "public"));
        super.onCreate(state);
        if (bridge == null) { finish(); return; }
        WebView web = bridge.getWebView();
        web.getSettings().setDomStorageEnabled(false);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"https".equals(uri.getScheme()) || !"localhost".equals(uri.getHost()) || uri.getPort() != -1
                        || uri.getPath() == null || uri.getPath().startsWith("/_capacitor_")) return denied();
                WebResourceResponse response = super.shouldInterceptRequest(view, request);
                if (response == null) return denied();
                if ("/".equals(uri.getPath()) || "/index.html".equals(uri.getPath())) {
                    try (InputStream input = response.getData(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                        byte[] buffer = new byte[4096]; int count;
                        while ((count = input.read(buffer)) != -1) {
                            if (bytes.size() + count > 2097152) return denied();
                            bytes.write(buffer, 0, count);
                        }
                        String html = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
                        if (!html.contains("</head>")) return denied();
                        html = html.replace("</head>", "<script src=\"/reports-review-fixture.js\"></script><script src=\"/reports-review-controls.js\"></script></head>");
                        response.setData(new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
                    } catch (Exception ignored) { return denied(); }
                }
                return response;
            }
            private WebResourceResponse denied() {
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
        });
    }
    @Override protected void load() {
        if (!"ec.fincontrol.app.reportsreview".equals(getPackageName())) { finish(); return; }
        bridgeBuilder.setPlugins(new ArrayList<>(Arrays.asList(
            CsvExportPlugin.class, ReportsMemorySessionPlugin.class, ReportsReviewPlugin.class, AppPlugin.class)));
        super.load();
    }
    @Override public void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (resultCode == RESULT_OK && data != null && data.getData() != null
                && "content".equals(data.getData().getScheme())) selectedDocument = data.getData();
        super.onActivityResult(requestCode, resultCode, data);
    }
}
