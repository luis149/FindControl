package ec.fincontrol.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.view.PixelCopy;
import android.view.accessibility.AccessibilityNodeInfo;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Angular Android + API doble RAM: paginación, diálogo NATIVO, foco y texto ampliado. */
@RunWith(AndroidJUnit4.class)
public class LedgerReviewInstrumentedTest {
    private String phase = "launch";
    private String js(LedgerPreviewActivity activity, String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        String[] value = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.evaluateJavascript(script, result -> { value[0] = result; latch.countDown(); }));
        assertTrue("REVIEW_JS_" + phase, latch.await(4, TimeUnit.SECONDS));
        return value[0];
    }
    private void waitFor(LedgerPreviewActivity activity, String condition) throws Exception {
        for (int n = 0; n < 100; n++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(100);
        }
        fail("REVIEW_EXPECTATION_" + phase);
    }
    private void click(LedgerPreviewActivity activity, String text) throws Exception {
        assertEquals("REVIEW_BUTTON_" + phase, "true", js(activity,
                "(()=>{const b=[...document.querySelectorAll('app-movements button')]"
                + ".find(b=>b.textContent.trim()===" + JSONObject.quote(text) + ");"
                + "if(!b||b.disabled)return false;b.click();return true;})()"));
    }
    private void input(LedgerPreviewActivity activity, String id, String value) throws Exception {
        assertEquals("REVIEW_FIELD_" + phase, "true", js(activity,
                "(()=>{const e=document.getElementById(" + JSONObject.quote(id) + ");if(!e)return false;"
                + "e.value=" + JSONObject.quote(value) + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void list(LedgerPreviewActivity activity, int count) throws Exception {
        waitFor(activity, "document.querySelectorAll('.movement-row').length===" + count
                + "&&!document.querySelector('.add-movement')?.disabled");
    }
    private void nativeButton(String text) throws Exception {
        for (int n = 0; n < 50; n++) {
            AccessibilityNodeInfo root = InstrumentationRegistry.getInstrumentation().getUiAutomation().getRootInActiveWindow();
            if (root != null && "ec.fincontrol.app".contentEquals(root.getPackageName() == null ? "" : root.getPackageName())) {
                for (AccessibilityNodeInfo node : root.findAccessibilityNodeInfosByText(text)) {
                    if (text.equalsIgnoreCase(node.getText() == null ? "" : node.getText().toString()) && node.isClickable()
                            && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return;
                }
            }
            Thread.sleep(100);
        }
        fail("REVIEW_NATIVE_BUTTON_" + text + "_ROOT_"
                + (InstrumentationRegistry.getInstrumentation().getUiAutomation().getRootInActiveWindow() == null ? "ABSENT" : "PRESENT"));
    }
    private void askDelete(LedgerPreviewActivity activity) throws Exception {
        // No bloquear evaluateJavascript mientras el diálogo espera respuesta.
        js(activity, "setTimeout(()=>[...document.querySelectorAll('app-movements button')]"
                + ".find(b=>b.textContent.trim()==='Eliminar movimiento').click(),100);true");
    }
    private void capture(LedgerPreviewActivity activity, String name) throws Exception {
        waitFor(activity, "document.getAnimations().every(a=>a.playState!=='running')");
        CountDownLatch painted = new CountDownLatch(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.postVisualStateCallback(System.nanoTime(), new android.webkit.WebView.VisualStateCallback() {
                    @Override public void onComplete(long id) { painted.countDown(); }
                }));
        assertTrue("REVIEW_PAINT", painted.await(5, TimeUnit.SECONDS));
        String id = InstrumentationRegistry.getArguments().getString("captureId", "");
        assertTrue("REVIEW_CAPTURE_UUID", id.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        File directory = new File(activity.getFilesDir(), "ledger-preview-" + id);
        assertTrue("REVIEW_CAPTURE_DIRECTORY", directory.isDirectory() || directory.mkdir());
        CountDownLatch copied = new CountDownLatch(1);
        Exception[] error = {null};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            Bitmap image = Bitmap.createBitmap(activity.webView.getWidth(), activity.webView.getHeight(), Bitmap.Config.ARGB_8888);
            int[] origin = new int[2];
            activity.webView.getLocationInWindow(origin);
            // Solo el rectángulo WebView de NUESTRA ventana, no pantalla/notificaciones.
            Rect rectangle = new Rect(origin[0], origin[1], origin[0] + image.getWidth(), origin[1] + image.getHeight());
            PixelCopy.request(activity.getWindow(), rectangle, image, result -> {
                try {
                    if (result != PixelCopy.SUCCESS) throw new java.io.IOException("REVIEW_PIXEL_COPY_" + result);
                    try (FileOutputStream stream = new FileOutputStream(new File(directory, name + ".png"))) {
                        image.compress(Bitmap.CompressFormat.PNG, 100, stream);
                    }
                } catch (Exception exception) { error[0] = exception; }
                finally { image.recycle(); copied.countDown(); }
            }, new Handler(Looper.getMainLooper()));
        });
        assertTrue("REVIEW_PIXEL_COPY_TIMEOUT", copied.await(5, TimeUnit.SECONDS));
        assertNull("REVIEW_CAPTURE", error[0]);
    }
    @Test(timeout=180000) public void nativeCancelPagingAndAccessibleForms() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), LedgerPreviewActivity.class)
                .putExtra("synthetic-only", true).putExtra("review-controls", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        LedgerPreviewActivity activity = (LedgerPreviewActivity) instrumentation.startActivitySync(launch);
        try {
            waitFor(activity, "!!document.querySelector('app-access #email')");
            assertEquals("REVIEW_ISOLATION", "true", js(activity,
                    "!!window.__ledgerProbe&&!window.androidBridge&&!window.Capacitor?.isNativePlatform?.()&&!String(window.confirm).includes('=> true')"));
            input(activity, "email", "ledger@example.test"); input(activity, "password", "Clave ficticia de ensayo Android");
            js(activity, "document.querySelector('app-access form').requestSubmit();true");
            waitFor(activity, "!!document.querySelector('app-shell')");
            js(activity, "[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('Movimientos')).click();true");
            waitFor(activity, "!!document.querySelector('app-movements .empty')");
            waitFor(activity, "document.activeElement?.id==='section-title'");
            capture(activity, "empty");
            phase = "paging";
            js(activity, "window.__ledgerProbe.seedPages();true"); click(activity, "Actualizar"); list(activity, 30);
            click(activity, "Cargar más movimientos"); list(activity, 60);
            click(activity, "Cargar más movimientos"); list(activity, 65);
            assertEquals("REVIEW_PAGE_ORDER_UNIQUE", "true", js(activity,
                    "(()=>{const names=[...document.querySelectorAll('.movement-description strong')].map(e=>e.textContent);"
                    + "return new Set(names).size===65&&names[0]==='Ensayo página 01'&&names[64]==='Ensayo página 65'"
                    + "&&![...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Cargar más movimientos');})()"));
            click(activity, "Gastos"); list(activity, 30);
            click(activity, "Cargar más movimientos"); list(activity, 33);
            input(activity, "movement-search", "página 65"); click(activity, "Buscar"); list(activity, 1);
            phase = "native_cancel";
            js(activity, "document.querySelector('.movement-row').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            waitFor(activity, "document.activeElement?.tagName==='H2'");
            askDelete(activity); nativeButton("Cancelar");
            assertEquals("REVIEW_CANCEL_NO_WRITE", "true", js(activity,
                    "window.__ledgerProbe.rows()===65&&window.__ledgerProbe.writes===0&&document.getElementById('movement-amount')?.value==='1.01'"));
            phase = "native_confirm";
            askDelete(activity); nativeButton("Confirmar");
            waitFor(activity, "!!document.querySelector('.empty')");
            assertEquals("REVIEW_DELETE_ONLY_ONE", "true", js(activity, "window.__ledgerProbe.rows()===64&&window.__ledgerProbe.writes===1"));
            phase = "loading_error_retry";
            input(activity, "movement-search", ""); click(activity, "Buscar"); list(activity, 30);
            js(activity, "window.__ledgerProbe.failRead=true;true"); click(activity, "Actualizar");
            waitFor(activity, "!!document.querySelector('#ledger-error')&&document.querySelectorAll('.movement-row').length===0");
            js(activity, "window.__ledgerProbe.delayRead=true;true"); click(activity, "Actualizar");
            waitFor(activity, "[...document.querySelectorAll('[role=status]')].some(e=>e.textContent.includes('Cargando movimientos'))");
            list(activity, 30); capture(activity, "list");
            phase = "category_focus";
            click(activity, "Categorías");
            waitFor(activity, "document.activeElement?.textContent==='Mis categorías'");
            capture(activity, "categories");
            click(activity, "Volver a movimientos");
            phase = "error_focus_zoom";
            js(activity, "document.querySelector('.add-movement').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            input(activity, "movement-amount", "0");
            input(activity, "movement-category", "11111111-1111-4111-8111-111111111111");
            click(activity, "Guardar movimiento");
            waitFor(activity, "document.activeElement?.id==='ledger-error'&&document.querySelector('[role=alert]')?.textContent.includes('Revisa monto')");
            assertEquals("REVIEW_INVALID_NO_WRITE", "1", js(activity, "window.__ledgerProbe.writes"));
            float originalHeadingHeight = Float.parseFloat(js(activity, "document.querySelector('app-movements h2').getBoundingClientRect().height"));
            instrumentation.runOnMainSync(() -> activity.webView.getSettings().setTextZoom(200));
            // setTextZoom retorna antes de reflow/composición. No aceptar el layout100%.
            waitFor(activity, "document.querySelector('app-movements h2').getBoundingClientRect().height>=" + originalHeadingHeight * 1.5);
            waitFor(activity, "document.documentElement.scrollWidth<=innerWidth+1");
            assertEquals("REVIEW_LABELS_TARGETS", "true", js(activity,
                    "[...document.querySelectorAll('app-movements input,app-movements select,app-movements textarea')]"
                    + ".every(e=>!!document.querySelector('label[for=\"'+e.id+'\"]'))&&"
                    + "[...document.querySelectorAll('app-movements button')].filter(e=>e.getClientRects().length)"
                    + ".every(e=>e.getBoundingClientRect().height>=47.5)"));
            js(activity, "[...document.querySelectorAll('app-movements button')].find(b=>b.textContent.trim()==='Guardar movimiento').scrollIntoView({block:'center'});true");
            waitFor(activity, "(()=>{const b=[...document.querySelectorAll('app-movements button')].find(b=>b.textContent.trim()==='Guardar movimiento').getBoundingClientRect();"
                    + "return b.top>=0&&b.bottom<=document.querySelector('.tabs').getBoundingClientRect().top;})()");
            capture(activity, "form");
            android.os.Bundle result = new android.os.Bundle();
            result.putString("ledger_review", "native_cancel_no_write_confirm_one_delete;pages_30_60_65;filter_33;zoom_200;labels_focus_targets;loading_error_retry");
            instrumentation.addResults(result);
        } finally {
            // Zoom solo de esta instancia; destruirla evita depender de reflow al reducir.
            instrumentation.runOnMainSync(activity::finish);
        }
    }
}
