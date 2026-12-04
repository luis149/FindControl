package ec.fincontrol.app;

import android.content.Intent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Fixture privada suministrada por operador; jamás imprime enlace/contraseña. */
@RunWith(AndroidJUnit4.class)
public class RecoveryFlowInstrumentedTest {
    private String evaluate(MainActivity activity, String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        String[] value = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, result -> { value[0] = result; done.countDown(); }));
        assertTrue("JS_CALLBACK_TIMEOUT", done.await(3, TimeUnit.SECONDS));
        return value[0];
    }
    @Test public void confirmsSyntheticResetThroughRealAngularForm() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        File fixture = new File(instrumentation.getTargetContext().getFilesDir(), "recovery-probe.json");
        JSONObject data;
        try { data = new JSONObject(Files.readString(fixture.toPath(), StandardCharsets.UTF_8)); }
        finally { assertTrue("PRIVATE_FIXTURE_CLEANUP_FAILED", !fixture.exists() || fixture.delete()); }
        String link = data.getString("link");
        String password = data.getString("password");
        assertTrue("INVALID_FIXTURE_SCOPE", link.startsWith("https://127.0.0.1:3443/reset-password#token="));
        Intent intent = new Intent(instrumentation.getTargetContext(), MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(intent);
        boolean navigated = false, submitted = false, completed = false;
        String state = "NO_STATUS";
        for (int attempt = 0; attempt < 90; attempt++) {
            if (!navigated) {
                String ready = evaluate(activity, "!!document.querySelector('app-root')");
                if ("true".equals(ready)) {
                    // La navegación destruye el contexto JS: no esperar un callback
                    // evaluateJavascript de la página que se está descargando.
                    instrumentation.runOnMainSync(() -> activity.getBridge().getWebView()
                        .evaluateJavascript("window.location.href='/reset-password'", null));
                    navigated = true;
                }
            } else if (!submitted) {
                String ready = evaluate(activity, "!!document.getElementById('reset-link')");
                if ("true".equals(ready)) {
                    String script = "(function(){const values=[['reset-link'," + JSONObject.quote(link) +
                        "],['new-password'," + JSONObject.quote(password) + "],['confirm-password'," + JSONObject.quote(password) +
                        "]];for(const [id,value] of values){const input=document.getElementById(id);" +
                        "Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);" +
                        "input.dispatchEvent(new Event('input',{bubbles:true}));}" +
                        "document.querySelector('app-reset-password button[type=submit]').click();return true;})()";
                    evaluate(activity, script);
                    submitted = true;
                }
            } else {
                state = evaluate(activity, "(function(){const t=document.querySelector('app-reset-password [role=status]')?.textContent||'';" +
                    "return t.includes('Contraseña cambiada.')?'SUCCESS':t.includes('no está disponible')?'DISABLED':" +
                    "t.includes('Revisa el enlace')?'VALIDATION':t.includes('conexión')?'NETWORK':t.length?'OTHER':'EMPTY';})()");
                String ready = evaluate(activity,
                    "(document.querySelector('app-reset-password [role=status]')?.textContent||'').includes('Contraseña cambiada.')");
                if ("true".equals(ready)) { completed = true; break; }
            }
            Thread.sleep(500);
        }
        assertTrue("RESET_FORM_NOT_SUBMITTED", submitted);
        assertTrue("RESET_FORM_SUCCESS_NOT_CONFIRMED_" + state.replaceAll("[^A-Z_]", ""), completed);
        assertEquals("SENSITIVE_FIELDS_NOT_CLEARED", "true", evaluate(activity,
            "!document.getElementById('new-password')&&!document.getElementById('reset-link')"));
    }
}
