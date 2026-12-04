package ec.fincontrol.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Angular real en WebView Android aislado; API DOBLE. Nunca MainActivity/Keystore. */
@RunWith(AndroidJUnit4.class)
public class LedgerPreviewInstrumentedTest {
    private String js(LedgerPreviewActivity activity, String script) throws Exception {
        var latch = new CountDownLatch(1);
        String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.evaluateJavascript(script, value -> { result[0] = value; latch.countDown(); }));
        assertTrue("LEDGER_JS_TIMEOUT", latch.await(3, TimeUnit.SECONDS));
        return result[0];
    }
    private void waitFor(LedgerPreviewActivity activity, String condition) throws Exception {
        for (int i = 0; i < 100; i++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(100);
        }
        fail("LEDGER_EXPECTATION_TIMEOUT");
    }
    private void click(LedgerPreviewActivity activity, String text) throws Exception {
        assertEquals("BUTTON_MISSING", "true", js(activity, "(function(){const b=[...document.querySelectorAll('app-movements button')]"
                + ".find(b=>b.textContent.trim()===" + org.json.JSONObject.quote(text) + ");if(!b)return false;b.click();return true;})()"));
    }
    private void input(LedgerPreviewActivity activity, String id, String value) throws Exception {
        assertEquals("FIELD_MISSING", "true", js(activity, "(function(){const e=document.getElementById("
                + org.json.JSONObject.quote(id) + ");if(!e)return false;e.value=" + org.json.JSONObject.quote(value)
                + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void capture(LedgerPreviewActivity activity, String name) throws Exception {
        waitFor(activity, "document.getAnimations().every(a=>a.playState!=='running')");
        String expected = "empty".equals(name) ? "!!document.querySelector('app-movements .empty')"
                : "form".equals(name) ? "document.getElementById('movement-description')?.value==='Almuerzo ficticio'"
                : "list".equals(name) ? "document.querySelector('app-movements .movement-row')?.textContent.includes('Almuerzo ficticio')"
                : "document.querySelector('app-movements .category-list')?.textContent.includes('Transporte ficticio')";
        waitFor(activity, expected);
        CountDownLatch painted = new CountDownLatch(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.postVisualStateCallback(System.nanoTime(), new android.webkit.WebView.VisualStateCallback() {
                    @Override public void onComplete(long requestId) { painted.countDown(); }
                }));
        assertTrue("VISUAL_STATE_TIMEOUT", painted.await(5, TimeUnit.SECONDS));
        String captureId = InstrumentationRegistry.getArguments().getString("captureId", "");
        assertTrue("CAPTURE_ID_REQUIRED", captureId.matches("[0-9a-f-]{36}"));
        File directory = new File(activity.getFilesDir(), "ledger-preview-" + captureId);
        assertTrue("CAPTURE_DIRECTORY_FAILED", directory.isDirectory() || directory.mkdir());
        Exception[] error = {null};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            try {
                Bitmap bitmap = Bitmap.createBitmap(activity.webView.getWidth(), activity.webView.getHeight(), Bitmap.Config.ARGB_8888);
                activity.webView.draw(new Canvas(bitmap));
                try (FileOutputStream stream = new FileOutputStream(new File(directory, name + ".png"))) {
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream);
                }
                bitmap.recycle();
            } catch (Exception exception) { error[0] = exception; }
        });
        assertNull("CAPTURE_FAILED", error[0]);
    }
    @Test public void isolatedAngularLedgerFormsAndUncertainRetry() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), LedgerPreviewActivity.class)
                .putExtra("synthetic-only", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        LedgerPreviewActivity activity = (LedgerPreviewActivity) instrumentation.startActivitySync(launch);
        try {
            waitFor(activity, "!!document.querySelector('app-access #email')");
            input(activity, "email", "ledger@example.test"); input(activity, "password", "Clave ficticia de ensayo Android");
            js(activity, "document.querySelector('app-access form').requestSubmit();true");
            waitFor(activity, "!!document.querySelector('app-shell')");
            js(activity, "[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('Movimientos')).click();true");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            assertEquals("SANDBOX_MUST_NOT_USE_NATIVE_BRIDGE", "true", js(activity,
                    "!window.androidBridge&&!window.Capacitor?.isNativePlatform?.()"));
            capture(activity, "empty");
            js(activity, "document.querySelector('[aria-label=\"Crear movimiento\"]').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            input(activity, "movement-amount", "20,05");
            input(activity, "movement-category", "11111111-1111-4111-8111-111111111111");
            input(activity, "movement-date", "2026-11-26T09:30");
            input(activity, "movement-description", "Almuerzo ficticio");
            capture(activity, "form");
            js(activity, "window.__ledgerProbe.loseNext=true;true");
            click(activity, "Guardar movimiento");
            waitFor(activity, "!!document.querySelector('app-movements .warning')");
            assertEquals("SYNTHETIC_COMMIT_MISSING", "1", js(activity, "window.__ledgerProbe.rows()"));
            click(activity, "Reintentar la misma operación");
            waitFor(activity, "!!document.querySelector('app-movements .movement-row')&&!document.querySelector('app-movements .warning')");
            assertEquals("RETRY_DUPLICATED_ROW", "1", js(activity, "window.__ledgerProbe.rows()"));
            assertEquals("IDEMPOTENT_REPLAY_NOT_USED", "1", js(activity, "window.__ledgerProbe.replay"));
            assertEquals("WRONG_MONEY_DISPLAY", "true", js(activity, "document.querySelector('.movement-row .amount').textContent.includes('20.05')"));
            capture(activity, "list");
            js(activity, "document.querySelector('app-movements .movement-row').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            input(activity, "movement-amount", "10.01"); click(activity, "Guardar movimiento");
            waitFor(activity, "!!document.querySelector('app-movements .movement-row')&&document.querySelector('.movement-row .amount').textContent.includes('10.01')");
            click(activity, "Ingresos");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            click(activity, "Todos");
            waitFor(activity, "!!document.querySelector('app-movements .movement-row')");
            js(activity, "document.querySelector('app-movements .movement-row').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            click(activity, "Eliminar movimiento");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            assertEquals("DELETE_FAILED", "0", js(activity, "window.__ledgerProbe.rows()"));
            click(activity, "Categorías"); click(activity, "Crear categoría");
            waitFor(activity, "!!document.getElementById('category-name')");
            input(activity, "category-name", "Transporte ficticio"); click(activity, "Guardar categoría");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            click(activity, "Categorías");
            waitFor(activity, "document.querySelector('app-movements .category-list').textContent.includes('Transporte ficticio')");
            capture(activity, "categories");
            assertEquals("SMALL_VISIBLE_TARGET", "true", js(activity,
                    "[...document.querySelectorAll('app-movements button,app-movements input,app-movements select')]"
                    + ".filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=47.5)"));
            click(activity, "Volver a movimientos");
            js(activity, "document.querySelector('[aria-label=\"Crear movimiento\"]').click();true");
            waitFor(activity, "!!document.getElementById('movement-description')");
            input(activity, "movement-description", "borrador ficticio para borrar");
            js(activity, "window.dispatchEvent(new Event('fincontrol:background'));true");
            waitFor(activity, "!document.getElementById('movement-description')&&!document.querySelector('app-movements').textContent.includes('borrador ficticio')");
        } finally { instrumentation.runOnMainSync(activity::finish); }
    }
}
