package ec.fincontrol.app;

import android.content.Intent;
import android.view.KeyEvent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Solo navegación y campos ficticios, sin API, cuentas o contraseñas reales. */
@RunWith(AndroidJUnit4.class)
public class NavigationInstrumentedTest {
    private String js(MainActivity activity, String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, value -> { result[0] = value; done.countDown(); }));
        assertTrue("JS_TIMEOUT", done.await(3, TimeUnit.SECONDS));
        return result[0];
    }
    private void waitFor(MainActivity activity, String condition) throws Exception {
        for (int i = 0; i < 40; i++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(250);
        }
        fail("NAVIGATION_EXPECTATION_NOT_MET");
    }
    @Test public void accessLabelsTargetsAndDoubleTextSize() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(launch);
        waitFor(activity, "!!document.querySelector('app-access #email')");
        assertEquals("SPANISH_DOCUMENT_REQUIRED", "\"es\"", js(activity, "document.documentElement.lang"));
        assertEquals("ZOOM_MUST_NOT_BE_DISABLED", "true", js(activity,
            "!/user-scalable\\s*=\\s*no|maximum-scale\\s*=\\s*1(?:\\D|$)/i.test(document.querySelector('meta[name=viewport]').content)"));
        String fields = "(function(){return [...document.querySelectorAll('app-access input')].every(i=>" +
            "i.id&&document.querySelector('label[for=\"'+i.id+'\"]')?.textContent.trim());})()";
        assertEquals("INPUT_LABEL_MISSING", "true", js(activity, fields));
        assertEquals("TARGET_TOO_SMALL_OR_UNNAMED", "true", js(activity,
            "(function(){return [...document.querySelectorAll('app-access button,app-access input,app-access a')]" +
            ".filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=47.5&&" +
            "(e.tagName==='INPUT'||e.textContent.trim()||e.getAttribute('aria-label')));})()"));
        int[] original = {100};
        instrumentation.runOnMainSync(() -> {
            original[0] = activity.getBridge().getWebView().getSettings().getTextZoom();
            activity.getBridge().getWebView().getSettings().setTextZoom(200);
        });
        try {
            Thread.sleep(500);
            assertEquals("FORM_OVERFLOWS_AT_DOUBLE_TEXT_SIZE", "true", js(activity,
                "(function(){const m=document.querySelector('app-access main');" +
                "return m.scrollWidth<=m.clientWidth+1;})()"));
            assertEquals("INPUT_LABEL_MISSING_AT_DOUBLE_TEXT_SIZE", "true", js(activity, fields));
        } finally {
            instrumentation.runOnMainSync(() ->
                activity.getBridge().getWebView().getSettings().setTextZoom(original[0]));
        }
    }
    @Test public void nativeBackAndBackgroundClearSyntheticForm() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(launch);
        waitFor(activity, "!!document.querySelector('app-access #email')");
        js(activity, "Array.from(document.querySelectorAll('app-access button')).find(b=>b.textContent.includes('Crear una cuenta')).click();true");
        waitFor(activity, "!!document.querySelector('app-access #name')");
        instrumentation.sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
        waitFor(activity, "!document.querySelector('app-access #name')&&!!document.querySelector('app-access #email')");
        js(activity, "(function(){const input=document.getElementById('password');input.value='synthetic-not-submitted';input.dispatchEvent(new Event('input',{bubbles:true}));return true;})()");
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        instrumentation.getTargetContext().startActivity(home);
        Thread.sleep(700); // Solo espera de transición en test, sin red/sondeo de servicio.
        instrumentation.getTargetContext().startActivity(launch);
        waitFor(activity, "!!document.querySelector('app-access #password')&&!document.getElementById('password').value");
        waitFor(activity, "!document.querySelector('ion-router-outlet').hidden");
        assertEquals("ACCESSIBLE_LABEL_MISSING", "true", js(activity,
            "!!document.querySelector('label[for=email]')&&!!document.querySelector('label[for=password]')"));
    }
}
