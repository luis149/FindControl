package ec.fincontrol.app;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.StatusBarNotification;
import android.view.WindowManager;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.PluginHandle;
import java.io.File;
import java.io.FileInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Angular/API/SQL/avisos reales; SOLO adaptador de almacenamiento sustituido por RAM debug. */
@RunWith(AndroidJUnit4.class)
public class PlanningNetworkInstrumentedTest {
    private PlanningNetworkActivity activity;
    private String phase = "launch";
    private String js(String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1); String[] value = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, result -> { value[0] = result; latch.countDown(); }));
        assertTrue("PLANNING_NET_JS_" + phase, latch.await(4, TimeUnit.SECONDS)); return value[0];
    }
    private void waitFor(String condition) throws Exception {
        for (int n = 0; n < 200; n++) {
            if ("true".equals(js(condition))) return;
            Thread.sleep(100);
        }
        fail("PLANNING_NET_EXPECTATION_" + phase);
    }
    private void input(String id, String value) throws Exception {
        assertEquals("PLANNING_NET_FIELD_" + id, "true", js("(()=>{const e=document.getElementById("
            + JSONObject.quote(id) + ");if(!e||e.disabled)return false;e.value=" + JSONObject.quote(value)
            + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void click(String label) throws Exception {
        assertEquals("PLANNING_NET_BUTTON_" + label, "true", js("(()=>{const e=[...document.querySelectorAll("
            + "'app-planning button,app-alerts button,app-movements button')].find(b=>b.textContent.trim()==="
            + JSONObject.quote(label) + ");if(!e||e.disabled)return false;e.click();return true;})()"));
    }
    private void tab(String label) throws Exception {
        js("[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes(" + JSONObject.quote(label) + ")).click();true");
    }
    private JSONObject read(File fixture) throws Exception {
        assertTrue("PRIVATE_FIXTURE_REQUIRED", fixture.isFile() && fixture.length() > 0 && fixture.length() < 4096);
        try (FileInputStream stream = new FileInputStream(fixture); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[512]; int n;
            while ((n = stream.read(buffer)) != -1) {
                assertTrue("FIXTURE_TOO_LARGE", bytes.size() + n < 4096); bytes.write(buffer, 0, n);
            }
            return new JSONObject(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
        }
    }
    private String hash(String event) throws Exception {
        assertTrue("ALERT_UUID_REQUIRED", event.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        StringBuilder result = new StringBuilder();
        for (byte part : MessageDigest.getInstance("SHA-256").digest(event.getBytes(StandardCharsets.UTF_8))) {
            result.append(String.format(java.util.Locale.ROOT, "%02x", part & 0xff));
        }
        return result.toString();
    }
    private Set<String> active(NotificationManager manager, Set<String> allowed) {
        Set<String> tags = new HashSet<>();
        for (StatusBarNotification item : manager.getActiveNotifications()) {
            String tag = item.getTag();
            if (tag != null && tag.startsWith("fc-budget-")) {
                assertTrue("FOREIGN_BUDGET_NOTICE_REFUSE_CLEAR", allowed.contains(tag)); tags.add(tag);
            }
        }
        return tags;
    }
    private void expectActive(NotificationManager manager, Set<String> allowed, int count) throws Exception {
        for (int n = 0; n < 50; n++) { if (active(manager, allowed).size() == count) return; Thread.sleep(100); }
        fail("PLANNING_NET_NOTICE_COUNT_" + phase);
    }
    private void goal(String percentage) throws Exception {
        waitFor("document.querySelector('app-planning .item')?.textContent.includes(" + JSONObject.quote(percentage)
            + ")&&!document.querySelector('app-planning .create-planning')?.disabled");
    }
    private void contribution(String amount) throws Exception {
        click("Aportar / retirar"); waitFor("!!document.getElementById('entry-amount')");
        input("entry-amount", amount); click("Confirmar entrada virtual");
        waitFor("!!document.querySelector('app-planning .create-planning')&&!document.querySelector('app-planning .create-planning').disabled");
    }
    private void expense(String category, String amount, int count) throws Exception {
        js("document.querySelector('.add-movement').click();true");
        waitFor("!!document.getElementById('movement-amount')");
        input("movement-type", "expense"); input("movement-amount", amount); input("movement-category", category);
        input("movement-date", "2026-12-02T09:30"); input("movement-description", "Gasto planificación ficticia");
        click("Guardar movimiento");
        waitFor("document.querySelectorAll('.movement-row').length===" + count + "&&!document.querySelector('.add-movement')?.disabled");
    }
    @Test(timeout=900000) public void realPlanningWithHumanReview() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        assertEquals("MANUAL_REVIEW_OPT_IN_REQUIRED", "true", InstrumentationRegistry.getArguments().getString("manualPlanningReview"));
        String trial = InstrumentationRegistry.getArguments().getString("trial", "");
        assertTrue("TRIAL_UUID_REQUIRED", trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        Context context = instrumentation.getTargetContext();
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        SharedPreferences preferences = context.getSharedPreferences("budget-alert-events", Context.MODE_PRIVATE);
        Map<String, ?> baseline = preferences.getAll(); // Solo dedupe opaco, nunca almacén de sesión.
        Set<String> allowedKeys = new HashSet<>(), allowedTags = new HashSet<>();
        assertEquals("EXISTING_NOTICES_REFUSE_TEST", 0, active(manager, allowedTags).size());
        File fixture = new File(context.getFilesDir(), "planning-network-" + trial + ".json");
        File eventsFixture = new File(context.getFilesDir(), "planning-events-" + trial + ".json");
        JSONObject data = read(fixture);
        Bundle results = new Bundle();
        boolean deliveryStarted = false;
        try {
            activity = (PlanningNetworkActivity) instrumentation.startActivitySync(
                new Intent(context, PlanningNetworkActivity.class).putExtra("synthetic-only", true)
                    .putExtra("network-trial", trial).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            assertTrue("OWN_CREDENTIAL_FIXTURE_DELETE", fixture.delete());
            instrumentation.runOnMainSync(() -> activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            PluginHandle storage = activity.getBridge().getPlugin("SecureSession");
            assertNotNull(storage);
            assertEquals("REAL_SESSION_STORE_FORBIDDEN", PlanningMemorySessionPlugin.class, storage.getInstance().getClass());
            assertEquals(BudgetAlertsPlugin.class, activity.getBridge().getPlugin("BudgetAlerts").getInstance().getClass());
            waitFor("!!document.getElementById('email')");
            assertEquals("MOCK_API_FORBIDDEN", "true", js("window.__planningProbe===undefined&&window.__ledgerProbe===undefined"));
            input("email", data.getString("email")); input("password", data.getString("password")); data.remove("password");
            js("document.querySelector('app-access form').requestSubmit();true"); waitFor("!!document.querySelector('app-shell')");
            phase = "budget-real-response-loss"; tab("Presupuestos");
            waitFor("!!document.getElementById('budget-month')&&!document.querySelector('.create-planning')?.disabled");
            input("budget-month", "2026-12"); click("Consultar mes"); waitFor("!document.querySelector('.create-planning')?.disabled");
            click("＋ Crear presupuesto"); waitFor("!!document.getElementById('budget-limit')");
            input("budget-limit", "0"); click("Guardar presupuesto");
            waitFor("!!document.querySelector('app-planning .warning')||"
                + "(document.querySelectorAll('app-planning .item').length===1&&!document.querySelector('.create-planning')?.disabled)");
            if ("true".equals(js("!!document.querySelector('app-planning .warning')"))) click("Reintentar la misma operación");
            waitFor("document.querySelectorAll('app-planning .item').length===1&&!document.querySelector('app-planning .warning')");
            assertEquals("ZERO_BUDGET_INVALID", "true", js("document.querySelector('app-planning .item').textContent.includes('Sin gasto permitido')"));
            click("Editar límite"); input("budget-limit", "100"); click("Guardar presupuesto");
            waitFor("!!document.querySelector('.create-planning')&&!document.querySelector('.create-planning').disabled");
            phase = "thresholds-real-expenses"; tab("Movimientos"); waitFor("!!document.querySelector('.add-movement')&&!document.querySelector('.add-movement').disabled");
            expense(data.getString("expense_category"), "80", 1); expense(data.getString("expense_category"), "20", 2);
            tab("Presupuestos"); waitFor("document.querySelector('app-planning .item')?.textContent.includes('100.00%')");
            phase = "goals-real"; tab("Metas"); waitFor("!!document.querySelector('.create-planning')&&!document.querySelector('.create-planning').disabled");
            click("＋ Crear meta"); waitFor("!!document.getElementById('goal-name')");
            input("goal-name", "Estudios ficticios WiFi"); input("goal-target", "200"); input("goal-date", "2027-06-30");
            click("Guardar meta"); goal("0.00%"); contribution("50"); goal("25.00%"); contribution("200"); goal("125.00%");
            click("Aportar / retirar"); input("entry-type", "withdrawal"); input("entry-amount", "250.01"); click("Confirmar entrada virtual");
            waitFor("!!document.querySelector('app-planning .error')");
            input("entry-amount", "20"); click("Confirmar entrada virtual"); goal("115.00%");
            phase = "real-preferences-and-bridge"; tab("Perfil");
            waitFor("!!document.getElementById('notification-enabled')&&!document.querySelector('app-alerts button')?.disabled");
            waitFor("document.querySelectorAll('app-alerts article').length===2");
            assertEquals("PERMISSION_REQUIRES_HUMAN_BEFORE_TRIAL", "true", js("document.querySelector('app-alerts').textContent.includes('Permiso Android: concedido')"));
            JSONArray events = read(eventsFixture).getJSONArray("events");
            assertEquals("EXPECTED_TWO_REAL_EVENTS", 2, events.length());
            for (int n = 0; n < events.length(); n++) {
                String key = hash(events.getString(n));
                assertFalse("OWN_EVENT_ALREADY_DELIVERED", baseline.containsKey(key));
                allowedKeys.add(key); allowedTags.add("fc-budget-" + key);
            }
            assertTrue("EVENT_FIXTURE_DELETE", eventsFixture.delete());
            // Desde aquí finally conoce los IDs exactos emitidos por esta API/usuario.
            deliveryStarted = true;
            click("Consultar y avisar de las 30 alertas más recientes");
            waitFor("document.querySelector('app-alerts').textContent.includes('2 avisos nuevos mostrados')");
            expectActive(manager, allowedTags, 2);
            click("Consultar y avisar de las 30 alertas más recientes");
            waitFor("document.querySelector('app-alerts').textContent.includes('0 avisos nuevos mostrados')");
            expectActive(manager, allowedTags, 2);
            js("document.getElementById('notification-enabled').click();true"); click("Guardar preferencia");
            waitFor("document.querySelector('app-alerts').textContent.includes('Preferencia confirmada')");
            expectActive(manager, allowedTags, 0);
            click("Actualizar / reintentar");
            waitFor("!!document.getElementById('notification-enabled')&&!document.getElementById('notification-enabled').checked&&!document.querySelector('app-alerts button')?.disabled");
            results.putBoolean("planning_angular_https_postgres_ui_passed", true);
            results.putBoolean("planning_angular_native_alerts_passed", true);
            phase = "manual-review";
            tab("Metas"); goal("115.00%");
            js("window.__planningHumanDone=false;(()=>{const b=document.createElement('button');b.id='finish-planning-review';"
                + "b.textContent='Terminar revisión de prueba';b.style='position:fixed;top:0;right:0;z-index:99999;font-size:12px;min-height:48px';"
                + "b.onclick=()=>window.__planningHumanDone=true;document.body.append(b);})();true");
            Bundle waiting = new Bundle(); waiting.putString("planning_review_stage", "WAITING_FOR_HUMAN_PLANNING_REVIEW");
            instrumentation.sendStatus(2, waiting);
            long deadline = android.os.SystemClock.elapsedRealtime() + 600000;
            while (android.os.SystemClock.elapsedRealtime() < deadline && !"true".equals(js("window.__planningHumanDone===true"))) Thread.sleep(500);
            assertEquals("HUMAN_FINISH_REQUIRED", "true", js("window.__planningHumanDone===true"));
            tab("Metas"); goal("120.00%"); // El humano añade únicamente un aporte de USD10.
            results.putBoolean("human_review_finished", true); // No equivale a aprobación de fase.
        } finally {
            try {
                if (deliveryStarted) {
                    active(manager, allowedTags); // No cancelar avisos ajenos.
                    for (String tag : allowedTags) manager.cancel(tag, 0);
                    Map<String, ?> current = preferences.getAll();
                    Set<String> newKeys = new HashSet<>(current.keySet()); newKeys.removeAll(baseline.keySet());
                    assertTrue("UNRELATED_NATIVE_MARKER_REFUSE_CLEANUP", allowedKeys.containsAll(newKeys));
                    for (String key : baseline.keySet()) assertEquals("BASELINE_MARKER_CHANGED", baseline.get(key), current.get(key));
                    SharedPreferences.Editor editor = preferences.edit();
                    for (String key : newKeys) { assertEquals(Boolean.TRUE, current.get(key)); editor.remove(key); }
                    assertTrue("OWN_NATIVE_CLEANUP_FAILED", editor.commit());
                    assertEquals("NATIVE_BASELINE_NOT_RESTORED", baseline, preferences.getAll());
                    results.putBoolean("own_native_cleanup_verified", true);
                } else {
                    assertEquals("NATIVE_STATE_CHANGED_BEFORE_DELIVERY", baseline, preferences.getAll());
                    results.putBoolean("own_native_cleanup_verified", true);
                }
            } finally {
                instrumentation.addResults(results);
                if (activity != null) instrumentation.runOnMainSync(() -> {
                    activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); activity.finish();
                });
            }
        }
    }
}
