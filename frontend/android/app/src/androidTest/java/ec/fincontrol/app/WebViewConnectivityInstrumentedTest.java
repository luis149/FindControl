package ec.fincontrol.app;

import android.content.Intent;
import android.webkit.WebView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Diagnóstico exclusivo del APK de tests: solo GET público, sin formularios/tokens. */
@RunWith(AndroidJUnit4.class)
public class WebViewConnectivityInstrumentedTest {
    @Test public void publicHealthFromPackagedWebView() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent intent = new Intent(instrumentation.getTargetContext(), MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(intent);
        String result = "";
        for (int attempt = 0; attempt < 50; attempt++) {
            CountDownLatch callback = new CountDownLatch(1);
            String[] value = {""};
            instrumentation.runOnMainSync(() -> activity.getBridge().getWebView().evaluateJavascript(
                "(function(){if(!document.querySelector('app-root'))return 'LOADING';" +
                "if(!window.__fincontrolHealthProbe){window.__fincontrolHealthProbe='WAITING';" +
                "if(typeof AbortSignal.timeout!=='function'){window.__fincontrolHealthProbe='MISSING_ABORT_TIMEOUT';return window.__fincontrolHealthProbe;}" +
                "const legacy={transport:window.fetch};" +
                "Promise.resolve().then(()=>legacy.transport('https://127.0.0.1:3443/v1/health/live'))" +
                ".then(()=>{throw new Error('LEGACY_NOT_REPRODUCED');},e=>{if(!String(e.message).includes('Illegal invocation'))throw new Error('OTHER_LEGACY_FAILURE');})" +
                ".then(()=>{const transport=legacy.transport;return transport('https://127.0.0.1:3443/v1/health/live',{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});})" +
                ".then(r=>{if(r.status!==200){window.__fincontrolHealthProbe='HEALTH_'+r.status;return;}" +
                "return fetch('https://127.0.0.1:3443/v1/auth/register',{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/json'},body:'{}'," +
                "credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})" +
                ".then(p=>window.__fincontrolHealthProbe='HTTP_'+p.status);})" +
                ".catch(()=>window.__fincontrolHealthProbe='FETCH_REJECTED');}" +
                "return window.__fincontrolHealthProbe;})()", output -> { value[0] = output; callback.countDown(); }));
            assertTrue("JS_CALLBACK_TIMEOUT", callback.await(2, TimeUnit.SECONDS));
            result = value[0];
            if (result.contains("HTTP_") || result.contains("FETCH_REJECTED") || result.contains("MISSING_")) break;
            Thread.sleep(500);
        }
        assertEquals("WEBVIEW_HEALTH_AND_INVALID_BODY_NO_ACCOUNT", "\"HTTP_400\"", result);
    }
}
