package ec.fincontrol.app;

import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.CapConfig;
import com.getcapacitor.ServerPath;
import java.io.ByteArrayInputStream;
import java.util.Collections;
import java.util.ArrayList;

/** Puente real, SOLO plugin de avisos y HTML local de ensayo. Nunca sesión ni Angular. */
public class NativeAlertsPreviewActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        if (!getIntent().getBooleanExtra("synthetic-only", false)) {
            super.onCreate(state); finish(); return;
        }
        config = new CapConfig.Builder(this).setHostname("localhost").setAndroidScheme("https")
            .setAllowNavigation(new String[0]).setAllowMixedContent(false)
            .setResolveServiceWorkerRequests(false).setWebContentsDebuggingEnabled(false)
            .setLoggingEnabled(false).create();
        // No MainActivity, SecureSession ni sus plugins de registro.
        bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.ASSET_PATH, "native-alert-preview"));
        super.onCreate(state);
        if (bridge == null) { finish(); return; }
        bridge.getWebView().getSettings().setDomStorageEnabled(false);
        bridge.getWebView().getSettings().setAllowFileAccess(false);
        bridge.getWebView().getSettings().setAllowContentAccess(false);
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!"https".equals(request.getUrl().getScheme()) || !"localhost".equals(request.getUrl().getHost())
                        || request.getUrl().getPort() != -1) {
                    return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
                }
                return super.shouldInterceptRequest(view, request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
        });
    }
    @Override protected void load() {
        if (!getIntent().getBooleanExtra("synthetic-only", false)) { finish(); return; }
        // Sustituir lista después del loader de BridgeActivity, no registrar sesión.
        bridgeBuilder.setPlugins(new ArrayList<>(Collections.singletonList(BudgetAlertsPlugin.class)));
        super.load();
    }
}
