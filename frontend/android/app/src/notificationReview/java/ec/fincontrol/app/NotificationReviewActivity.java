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
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;

/** APK separado: solo avisos reales y utilidades de revisión; sin sesión ni API. */
public class NotificationReviewActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        config = new CapConfig.Builder(this).setHostname("localhost").setAndroidScheme("https")
            .setAllowNavigation(new String[0]).setAllowMixedContent(false)
            .setResolveServiceWorkerRequests(false).setWebContentsDebuggingEnabled(false)
            .setLoggingEnabled(false).create();
        bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.ASSET_PATH, "notification-review"));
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
        bridgeBuilder.setPlugins(new ArrayList<>(Arrays.asList(BudgetAlertsPlugin.class, NotificationReviewPlugin.class)));
        super.load();
    }
}
