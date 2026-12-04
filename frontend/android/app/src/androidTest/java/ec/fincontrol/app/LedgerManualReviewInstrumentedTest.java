package ec.fincontrol.app;

import android.content.Intent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import static org.junit.Assume.assumeTrue;

/** Revisión humana opt-in; datos RAM/API doble, nunca sesión habitual o SQL. */
@RunWith(AndroidJUnit4.class)
public class LedgerManualReviewInstrumentedTest {
    private String js(LedgerPreviewActivity activity, String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.evaluateJavascript(script, value -> {
                    result[0] = value;
                    latch.countDown();
                }));
        assertTrue("MANUAL_JS_TIMEOUT", latch.await(3, TimeUnit.SECONDS));
        return result[0];
    }
    private void waitFor(LedgerPreviewActivity activity, String condition) throws Exception {
        for (int i = 0; i < 100; i++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(100);
        }
        fail("MANUAL_UI_NOT_READY");
    }
    @Test public void isolatedManualReview() throws Exception {
        assumeTrue("Requiere autorización manual explícita", "true".equals(
                InstrumentationRegistry.getArguments().getString("manualSyntheticReview")));
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), LedgerPreviewActivity.class)
                .putExtra("synthetic-only", true).putExtra("review-controls", true)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        LedgerPreviewActivity activity = (LedgerPreviewActivity) instrumentation.startActivitySync(launch);
        try {
            waitFor(activity, "!!document.querySelector('app-access #email')&&!!window.__ledgerProbe");
            assertEquals("MANUAL_NATIVE_BRIDGE_FORBIDDEN", "true", js(activity,
                    "!window.androidBridge&&!window.Capacitor?.isNativePlatform?.()"));
            js(activity, "for(const [id,value] of [['email','ledger@example.test'],"
                    + "['password','Clave ficticia de ensayo Android']]){const e=document.getElementById(id);"
                    + "e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}"
                    + "document.querySelector('app-access form').requestSubmit();true");
            waitFor(activity, "!!document.querySelector('app-shell')");
            js(activity, "[...document.querySelectorAll('.tabs button')]"
                    + ".find(b=>b.textContent.includes('Movimientos')).click();true");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            // No acciones financieras automatizadas ni aprobación de UX:
            // la persona usa teclado/touch; volver atrás cierra el sandbox.
            long deadline = android.os.SystemClock.elapsedRealtime() + 600000;
            while (!activity.isFinishing() && !activity.isDestroyed()
                    && android.os.SystemClock.elapsedRealtime() < deadline) {
                Thread.sleep(500);
            }
            android.os.Bundle result = new android.os.Bundle();
            result.putString("manual_review", "SESSION_ENDED_NOT_HUMAN_ACCEPTANCE");
            instrumentation.addResults(result);
        } finally {
            instrumentation.runOnMainSync(() -> {
                if (!activity.isDestroyed()) activity.finish();
            });
        }
    }
}
