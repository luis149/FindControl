package ec.fincontrol.app;

import android.os.Bundle;
import android.webkit.WebResourceRequest;
import java.io.File;

/** Solo debug/no exportada: Angular y fetch nativo a HTTPS real, sesión solo RAM. */
public class LedgerNetworkActivity extends LedgerPreviewActivity {
    @Override public void onCreate(Bundle state) {
        String trial = getIntent().getStringExtra("network-trial");
        File fixture = trial == null ? null : new File(getFilesDir(), "ledger-network-" + trial + ".json");
        if (trial == null || !trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
                || fixture == null || !fixture.isFile() || fixture.length() > 4096) {
            // No construir WebView ni activar red sin el fixture privado del ensayo.
            super.onCreate(stateWithoutAuthorization(state));
            finish();
            return;
        }
        super.onCreate(state);
    }
    private Bundle stateWithoutAuthorization(Bundle state) {
        getIntent().putExtra("synthetic-only", false);
        return state;
    }
    @Override protected String fixtureScript() { return null; }
    @Override protected boolean allowApiNetwork(WebResourceRequest request) {
        var url = request.getUrl();
        String path = url.getPath();
        return "https".equals(url.getScheme()) && "127.0.0.1".equals(url.getHost()) && url.getPort() == 3443
                && url.getUserInfo() == null && path != null
                && path.matches("/v1/(auth/(login|logout)|me|categories(?:/[0-9a-f-]{36}(?:/reassign)?)?|transactions(?:/[0-9a-f-]{36})?)")
                && java.util.Arrays.asList("GET", "POST", "PATCH", "DELETE", "OPTIONS").contains(request.getMethod());
    }
}
