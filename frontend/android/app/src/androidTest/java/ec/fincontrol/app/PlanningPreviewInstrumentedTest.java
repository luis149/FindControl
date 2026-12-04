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

/** UI Angular REAL en Android, API DOBLE RAM. No MainActivity, SQL, red ni permisos. */
@RunWith(AndroidJUnit4.class)
public class PlanningPreviewInstrumentedTest {
    private String phase = "launch";
    private String js(PlanningPreviewActivity activity, String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1); String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.webView.evaluateJavascript(script, value -> { result[0] = value; latch.countDown(); }));
        assertTrue("PLANNING_JS_" + phase, latch.await(4, TimeUnit.SECONDS)); return result[0];
    }
    private void waitFor(PlanningPreviewActivity activity, String condition) throws Exception {
        for (int n = 0; n < 150; n++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(100);
        }
        fail("PLANNING_EXPECTATION_" + phase);
    }
    private void input(PlanningPreviewActivity activity, String id, String value) throws Exception {
        assertEquals("PLANNING_FIELD_" + phase, "true", js(activity,
            "(()=>{const e=document.getElementById(" + JSONObject.quote(id) + ");if(!e)return false;e.value="
            + JSONObject.quote(value) + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void click(PlanningPreviewActivity activity, String text) throws Exception {
        assertEquals("PLANNING_BUTTON_" + text, "true", js(activity,
            "(()=>{const b=[...document.querySelectorAll('app-planning button,app-alerts button')]"
            + ".find(b=>b.textContent.trim()===" + JSONObject.quote(text) + ");if(!b||b.disabled)return false;b.click();return true;})()"));
    }
    private void tab(PlanningPreviewActivity activity, String text) throws Exception {
        js(activity, "[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes(" + JSONObject.quote(text) + ")).click();true");
    }
    private void nativeButton(String text) throws Exception {
        for (int n = 0; n < 50; n++) {
            AccessibilityNodeInfo root = InstrumentationRegistry.getInstrumentation().getUiAutomation().getRootInActiveWindow();
            if (root != null && "ec.fincontrol.app".contentEquals(root.getPackageName() == null ? "" : root.getPackageName())) {
                for (AccessibilityNodeInfo node : root.findAccessibilityNodeInfosByText(text)) {
                    if (text.equalsIgnoreCase(node.getText() == null ? "" : node.getText().toString())
                            && node.isClickable() && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return;
                }
            }
            Thread.sleep(100);
        }
        fail("PLANNING_NATIVE_" + text);
    }
    private void confirm(PlanningPreviewActivity activity, String button, String answer) throws Exception {
        js(activity, "setTimeout(()=>[...document.querySelectorAll('app-planning button')]"
            + ".find(b=>b.textContent.trim()===" + JSONObject.quote(button) + ").click(),50);true");
        nativeButton(answer);
    }
    private void capture(PlanningPreviewActivity activity, String name) throws Exception {
        waitFor(activity, "document.getAnimations().every(a=>a.playState!=='running')");
        js(activity, "document.querySelector('ion-content').scrollToTop(0);true");
        js(activity, "window.__planningPainted=false;requestAnimationFrame(()=>requestAnimationFrame(()=>window.__planningPainted=true));true");
        waitFor(activity, "window.__planningPainted===true");
        assertEquals("PLANNING_HEADER_TABS_GEOMETRY_" + phase, "true", js(activity,
            "(()=>{const h=document.querySelector('ion-header').getBoundingClientRect(),n=document.querySelector('.tabs').getBoundingClientRect();"
            + "return h.top>=-1&&h.bottom<=innerHeight+1&&n.top>=0&&n.bottom<=innerHeight+1;})()"));
        CountDownLatch painted = new CountDownLatch(1);
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.webView.postVisualStateCallback(System.nanoTime(), new android.webkit.WebView.VisualStateCallback() {
                @Override public void onComplete(long id) { painted.countDown(); }
            }));
        assertTrue("PLANNING_PAINT", painted.await(5, TimeUnit.SECONDS));
        String id = InstrumentationRegistry.getArguments().getString("captureId", "");
        assertTrue("PLANNING_CAPTURE_UUID", id.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        File directory = new File(activity.getFilesDir(), "planning-preview-" + id);
        assertTrue("PLANNING_DIRECTORY", directory.isDirectory() || directory.mkdir());
        CountDownLatch copied = new CountDownLatch(1); Exception[] failure = {null};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            Bitmap image = Bitmap.createBitmap(activity.webView.getWidth(), activity.webView.getHeight(), Bitmap.Config.ARGB_8888);
            int[] origin = new int[2]; activity.webView.getLocationInWindow(origin);
            Rect rectangle = new Rect(origin[0], origin[1], origin[0] + image.getWidth(), origin[1] + image.getHeight());
            PixelCopy.request(activity.getWindow(), rectangle, image, result -> {
                try {
                    if (result != PixelCopy.SUCCESS) throw new java.io.IOException("PIXEL_COPY_FAILED");
                    File file = new File(directory, name + ".png");
                    if (!file.createNewFile()) throw new java.io.IOException("CAPTURE_ALREADY_EXISTS");
                    try (FileOutputStream stream = new FileOutputStream(file)) { image.compress(Bitmap.CompressFormat.PNG, 100, stream); }
                } catch (Exception error) { failure[0] = error; }
                finally { image.recycle(); copied.countDown(); }
            }, new Handler(Looper.getMainLooper()));
        });
        assertTrue("PLANNING_COPY_TIMEOUT", copied.await(5, TimeUnit.SECONDS)); assertNull("PLANNING_CAPTURE", failure[0]);
    }
    private void goalList(PlanningPreviewActivity activity, String percentage) throws Exception {
        waitFor(activity, "!!document.querySelector('app-planning .item')&&!document.querySelector('app-planning .create-planning')?.disabled"
            + "&&document.querySelector('app-planning .item').textContent.includes(" + JSONObject.quote(percentage) + ")");
    }
    private void contribution(PlanningPreviewActivity activity, String amount) throws Exception {
        click(activity, "Aportar / retirar"); waitFor(activity, "!!document.getElementById('entry-amount')");
        input(activity, "entry-amount", amount); click(activity, "Confirmar entrada virtual");
        waitFor(activity, "!!document.querySelector('app-planning .create-planning')&&!document.querySelector('app-planning .create-planning').disabled");
    }
    @Test(timeout=180000) public void isolatedBudgetsGoalsPreferencesAndPrivacy() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        PlanningPreviewActivity activity = (PlanningPreviewActivity) instrumentation.startActivitySync(
            new Intent(instrumentation.getTargetContext(), PlanningPreviewActivity.class)
                .putExtra("synthetic-only", true).putExtra("review-controls", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        try {
            waitFor(activity, "!!document.getElementById('email')");
            assertEquals("PLANNING_ISOLATION", "true", js(activity, "!!window.__planningProbe&&!window.androidBridge&&!window.Capacitor?.isNativePlatform?.()"));
            input(activity, "email", "planning@example.test"); input(activity, "password", "Clave ficticia de ensayo Android");
            js(activity, "document.querySelector('app-access form').requestSubmit();true");
            waitFor(activity, "!!document.querySelector('app-shell')");
            phase = "budget-zero-retry"; tab(activity, "Presupuestos");
            waitFor(activity, "!!document.getElementById('budget-month')&&!document.querySelector('app-planning .create-planning')?.disabled");
            input(activity, "budget-month", "2026-12"); click(activity, "Consultar mes");
            waitFor(activity, "!document.querySelector('app-planning .create-planning')?.disabled");
            click(activity, "＋ Crear presupuesto"); waitFor(activity, "!!document.getElementById('budget-limit')");
            input(activity, "budget-limit", "0");
            js(activity, "window.__planningProbe.loseNext=true;true"); click(activity, "Guardar presupuesto");
            waitFor(activity, "!!document.querySelector('app-planning .warning')");
            assertEquals("BUDGET_SINGLE_COMMIT", "1", js(activity, "window.__planningProbe.budgets()"));
            click(activity, "Reintentar la misma operación");
            waitFor(activity, "document.querySelectorAll('app-planning .item').length===1&&!document.querySelector('app-planning .warning')");
            assertEquals("BUDGET_REPLAY", "1", js(activity, "window.__planningProbe.replay"));
            assertEquals("ZERO_DIVISION", "true", js(activity, "document.querySelector('app-planning .item').textContent.includes('Sin gasto permitido')"));
            click(activity, "Editar límite"); input(activity, "budget-limit", "100,00"); click(activity, "Guardar presupuesto");
            waitFor(activity, "document.querySelector('app-planning .item')?.textContent.includes('100.00')");
            capture(activity, "budgets");
            phase = "goal-create"; tab(activity, "Metas");
            waitFor(activity, "!!document.querySelector('app-planning .create-planning')&&!document.querySelector('app-planning .create-planning').disabled");
            click(activity, "＋ Crear meta"); waitFor(activity, "!!document.getElementById('goal-name')");
            input(activity, "goal-name", "Estudios ficticios"); input(activity, "goal-target", "200,00"); input(activity, "goal-date", "2027-06-30");
            capture(activity, "goal-form"); click(activity, "Guardar meta"); goalList(activity, "0.00%");
            phase = "goal-125"; contribution(activity, "50,00"); goalList(activity, "25.00%");
            contribution(activity, "200,00"); goalList(activity, "125.00%");
            capture(activity, "goals");
            phase = "withdraw-excess"; click(activity, "Aportar / retirar"); input(activity, "entry-type", "withdrawal");
            input(activity, "entry-amount", "250,01"); click(activity, "Confirmar entrada virtual");
            waitFor(activity, "!!document.querySelector('app-planning .error')&&document.activeElement?.classList.contains('error')");
            assertEquals("EXCESS_WITHDRAWAL_MUTATED", "2", js(activity, "window.__planningProbe.entries()"));
            input(activity, "entry-amount", "20,00"); click(activity, "Confirmar entrada virtual"); goalList(activity, "115.00%");
            phase = "archive"; confirm(activity, "Archivar", "Confirmar");
            waitFor(activity, "document.querySelector('app-planning .item')?.textContent.includes('Archivada')");
            assertEquals("ARCHIVED_ENTRY_ENABLED", "true", js(activity, "[...document.querySelectorAll('app-planning button')].find(b=>b.textContent.trim()==='Aportar / retirar').disabled"));
            click(activity, "Historial"); waitFor(activity, "document.querySelectorAll('app-planning .history-row').length===3");
            click(activity, "Volver al listado"); confirm(activity, "Reactivar", "Confirmar"); goalList(activity, "115.00%");
            click(activity, "Editar"); waitFor(activity, "!!document.getElementById('goal-name')");
            confirm(activity, "Eliminar meta e historial", "Cancelar");
            assertEquals("CANCEL_DELETED_GOAL", "1", js(activity, "window.__planningProbe.goals()"));
            click(activity, "Volver al listado");
            phase = "read-error-retry"; js(activity, "window.__planningProbe.failRead=true;true"); click(activity, "Actualizar / reintentar");
            waitFor(activity, "!!document.querySelector('app-planning .error')");
            click(activity, "Actualizar / reintentar"); goalList(activity, "115.00%");
            phase = "preferences"; tab(activity, "Perfil");
            waitFor(activity, "!!document.getElementById('notification-enabled')&&!document.querySelector('app-alerts button')?.disabled");
            js(activity, "document.getElementById('notification-enabled').click();true"); click(activity, "Guardar preferencia");
            waitFor(activity, "document.querySelector('app-alerts').textContent.includes('Preferencia confirmada')");
            click(activity, "Actualizar / reintentar");
            waitFor(activity, "!!document.getElementById('notification-enabled')&&!document.getElementById('notification-enabled').checked");
            capture(activity, "alerts");
            phase = "zoom-and-privacy"; tab(activity, "Metas"); goalList(activity, "115.00%");
            click(activity, "＋ Crear meta"); waitFor(activity, "!!document.getElementById('goal-name')");
            input(activity, "goal-name", "Borrador sintético privado");
            js(activity, "window.__planningOriginalHeading=document.querySelector('app-planning .editor h2').getBoundingClientRect().height;true");
            instrumentation.runOnMainSync(() -> activity.webView.getSettings().setTextZoom(200));
            waitFor(activity, "document.querySelector('app-planning .editor h2').getBoundingClientRect().height>window.__planningOriginalHeading*1.4");
            assertEquals("PLANNING_ZOOM_OVERFLOW", "true", js(activity, "document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1"));
            js(activity, "window.dispatchEvent(new Event('fincontrol:background'));true");
            waitFor(activity, "!document.getElementById('goal-name')&&!document.querySelector('app-planning').textContent.includes('Borrador sintético privado')");
        } finally { instrumentation.runOnMainSync(activity::finish); }
    }
}
