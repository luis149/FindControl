package ec.fincontrol.app;

import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.CapConfig;
import com.getcapacitor.ServerPath;
import com.capacitorjs.plugins.app.AppPlugin;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;

/** Angular/puente/avisos reales, API HTTPS loopback. Solo almacenamiento de sesión es DOBLE RAM. */
public class PlanningNetworkActivity extends BridgeActivity {
    private boolean authorized() {
        String trial = getIntent().getStringExtra("network-trial");
        if (!getIntent().getBooleanExtra("synthetic-only", false) || trial == null
                || !trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")) return false;
        File fixture = new File(getFilesDir(), "planning-network-" + trial + ".json");
        return fixture.isFile() && fixture.length() > 0 && fixture.length() < 4096;
    }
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
                android.net.Uri uri = request.getUrl();
                boolean local = "https".equals(uri.getScheme()) && "localhost".equals(uri.getHost())
                    && uri.getPort() == -1 && uri.getPath() != null && !uri.getPath().startsWith("/_capacitor_");
                boolean api = "https".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost())
                    && uri.getPort() == 3443 && uri.getUserInfo() == null && uri.getPath() != null
                    && uri.getPath().matches("/v1/(auth/(login|refresh|logout)|me(/preferences)?|categories(/.*)?|transactions(/.*)?|budgets(/.*)?|goals(/.*)?|notifications(/.*)?)");
                if (api) return null; // Validación TLS normal del WebView; nunca onReceivedSslError/proceed.
                if (local) return super.shouldInterceptRequest(view, request);
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
        });
    }
    @Override protected void load() {
        // Antes de construir el puente: nunca registrar SecureSessionPlugin/SessionVault habitual.
        if (!authorized()) { finish(); return; }
        bridgeBuilder.setPlugins(new ArrayList<>(Arrays.asList(
            BudgetAlertsPlugin.class, PlanningMemorySessionPlugin.class, AppPlugin.class)));
        super.load();
    }
}
