package ec.fincontrol.app;

import android.content.Intent;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** UI Angular/fetch/HTTPS reales. Sesión RAM aislada; nunca MainActivity ni Keystore. */
@RunWith(AndroidJUnit4.class)
public class LedgerNetworkInstrumentedTest {
    private String phase = "launch";
    private void replayMarker(String value) {
        android.os.Bundle result = new android.os.Bundle();
        result.putString("ledger_replay_mode", value);
        InstrumentationRegistry.getInstrumentation().addResults(result);
    }
    private String js(LedgerNetworkActivity activity, String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1);
        String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                activity.webView.evaluateJavascript(script, value -> { result[0] = value; latch.countDown(); }));
        assertTrue("LEDGER_NET_JS_TIMEOUT", latch.await(3, TimeUnit.SECONDS));
        return result[0];
    }
    private void waitFor(LedgerNetworkActivity activity, String condition) throws Exception {
        for (int n = 0; n < 200; n++) {
            if ("true".equals(js(activity, condition))) return;
            Thread.sleep(100);
        }
        String state = js(activity, "document.querySelector('app-movements .warning')?'WARNING':"
                + "document.querySelector('.add-movement')?'LIST':document.querySelector('#movement-amount')?'FORM':"
                + "document.querySelector('app-access')?'ACCESS':'ABSENT'").replace("\"", "");
        fail("LEDGER_NET_EXPECTATION_" + phase + "_" + state);
    }
    private void click(LedgerNetworkActivity activity, String label) throws Exception {
        assertEquals("LEDGER_NET_BUTTON_" + phase, "true", js(activity, "(function(){const b=[...document.querySelectorAll('app-movements button')]"
                + ".find(b=>b.textContent.trim()===" + JSONObject.quote(label) + ");if(!b||b.disabled)return false;b.click();return true;})()"));
    }
    private void input(LedgerNetworkActivity activity, String id, String value) throws Exception {
        assertEquals("LEDGER_NET_FIELD_" + phase, "true", js(activity, "(function(){const e=document.getElementById(" + JSONObject.quote(id)
                + ");if(!e)return false;e.value=" + JSONObject.quote(value)
                + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void list(LedgerNetworkActivity activity, int count) throws Exception {
        waitFor(activity, "document.querySelectorAll('app-movements .movement-row').length===" + count
                + "&&!!document.querySelector('.add-movement')&&!document.querySelector('.add-movement').disabled&&!document.querySelector('app-movements .warning')");
    }
    private void create(LedgerNetworkActivity activity, String type, String amount, String category, String description) throws Exception {
        js(activity, "document.querySelector('.add-movement').click();true");
        waitFor(activity, "!!document.getElementById('movement-amount')");
        input(activity, "movement-type", type); input(activity, "movement-amount", amount);
        input(activity, "movement-category", category); input(activity, "movement-date", "2026-11-26T09:30");
        input(activity, "movement-description", description); click(activity, "Guardar movimiento");
    }
    private void openRow(LedgerNetworkActivity activity, String description) throws Exception {
        assertEquals("LEDGER_NET_ROW_MISSING_" + phase, "true", js(activity, "(function(){const b=[...document.querySelectorAll('.movement-row')]"
                + ".find(b=>b.textContent.includes(" + JSONObject.quote(description) + "));if(!b)return false;b.click();return true;})()"));
        waitFor(activity, "!!document.getElementById('movement-amount')");
    }
    private void category(LedgerNetworkActivity activity, String name, int movementCount) throws Exception {
        click(activity, "Categorías"); click(activity, "Crear categoría");
        waitFor(activity, "!!document.getElementById('category-name')");
        input(activity, "category-name", name); click(activity, "Guardar categoría"); list(activity, movementCount);
    }
    private void editCategory(LedgerNetworkActivity activity, String name) throws Exception {
        click(activity, "Categorías");
        assertEquals("LEDGER_NET_CATEGORY_MISSING", "true", js(activity, "(function(){const li=[...document.querySelectorAll('.category-list li')]"
                + ".find(li=>li.textContent.includes(" + JSONObject.quote(name) + "));if(!li?.querySelector('button'))return false;li.querySelector('button').click();return true;})()"));
        waitFor(activity, "!!document.getElementById('category-name')");
    }
    @Test(timeout=180000) public void financialFormsThroughRealHttpsPostgres() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        String trial = InstrumentationRegistry.getArguments().getString("trial", "");
        assertTrue("LEDGER_NET_TRIAL_REQUIRED", trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        File fixture = new File(instrumentation.getTargetContext().getFilesDir(), "ledger-network-" + trial + ".json");
        assertTrue("LEDGER_NET_FIXTURE_REQUIRED", fixture.isFile() && fixture.length() < 4096);
        String source;
        try (FileInputStream stream = new FileInputStream(fixture); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[1024]; int n;
            while ((n = stream.read(buffer)) != -1) { assertTrue("FIXTURE_TOO_LARGE", bytes.size() + n < 4096); bytes.write(buffer, 0, n); }
            source = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
        }
        JSONObject data = new JSONObject(source);
        Intent launch = new Intent(instrumentation.getTargetContext(), LedgerNetworkActivity.class)
                .putExtra("synthetic-only", true).putExtra("network-trial", trial).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        LedgerNetworkActivity activity = (LedgerNetworkActivity) instrumentation.startActivitySync(launch);
        assertTrue("LEDGER_NET_FIXTURE_DELETE_FAILED", fixture.delete());
        try {
            phase = "login";
            waitFor(activity, "!!document.querySelector('app-access #email')");
            assertEquals("MOCK_TRANSPORT_FORBIDDEN", "true", js(activity,
                    "window.__ledgerProbe===undefined&&/\\[native code\\]/.test(window.fetch.toString())&&!window.androidBridge&&!window.Capacitor?.isNativePlatform?.()"));
            input(activity, "email", data.getString("email")); input(activity, "password", data.getString("password"));
            data.remove("password"); source = "";
            js(activity, "document.querySelector('app-access form').requestSubmit();true");
            waitFor(activity, "!!document.querySelector('app-shell')");
            js(activity, "[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('Movimientos')).click();true"); list(activity, 0);
            phase = "income"; create(activity, "income", "100.10", data.getString("income_category"), "Ingreso ensayo real"); list(activity, 1);
            phase = "lost_response"; create(activity, "expense", "20,05", data.getString("expense_category"), "Comida ensayo real");
            waitFor(activity, "!!document.querySelector('app-movements .warning')||"
                    + "(document.querySelectorAll('.movement-row').length===2&&!!document.querySelector('.add-movement')&&!document.querySelector('.add-movement').disabled)");
            if ("true".equals(js(activity, "!!document.querySelector('app-movements .warning')"))) {
                replayMarker("LEDGER_NET_RETRY_EXPLICIT");
                click(activity, "Reintentar la misma operación");
            } else {
                // Chromium puede reenviar un POST antes de entregar el error a
                // fetch si no recibió cabeceras. El host EXIGE replay misma clave
                // y una sola fila; esta rama no sustituye esa comprobación real.
                replayMarker("LEDGER_NET_RETRY_BROWSER");
            }
            list(activity, 2);
            phase = "edit";
            openRow(activity, "Comida ensayo real"); input(activity, "movement-amount", "30.10"); click(activity, "Guardar movimiento"); list(activity, 2);
            waitFor(activity, "document.querySelector('app-movements').textContent.includes('30.10')");
            phase = "filters";
            click(activity, "Ingresos"); list(activity, 1);
            assertEquals("INCOME_FILTER_WRONG", "true", js(activity, "document.querySelector('.movement-row').textContent.includes('Ingreso ensayo real')"));
            click(activity, "Gastos"); list(activity, 1);
            click(activity, "Todos"); list(activity, 2);
            input(activity, "movement-search", "Comida ensayo real"); click(activity, "Buscar"); list(activity, 1);
            click(activity, "Filtros de fecha y categoría");
            input(activity, "filter-from", "2026-11-01"); input(activity, "filter-to", "2026-12-01");
            input(activity, "filter-category", data.getString("expense_category")); click(activity, "Aplicar filtros"); list(activity, 1);
            input(activity, "filter-category", ""); input(activity, "filter-from", ""); input(activity, "filter-to", "");
            input(activity, "movement-search", ""); click(activity, "Aplicar filtros"); list(activity, 2);
            phase = "categories";
            category(activity, "Origen ensayo real", 2); category(activity, "Destino ensayo real", 2);
            js(activity, "document.querySelector('.add-movement').click();true");
            waitFor(activity, "!!document.getElementById('movement-amount')");
            js(activity, "window.__ledgerUiIds={};[...document.querySelectorAll('#movement-category option')].forEach(o=>{"
                    + "if(o.textContent==='Origen ensayo real')window.__ledgerUiIds.source=o.value;"
                    + "if(o.textContent==='Destino ensayo real')window.__ledgerUiIds.target=o.value;});true");
            input(activity, "movement-amount", "1.01");
            js(activity, "(function(){const e=document.getElementById('movement-category');e.value=window.__ledgerUiIds.source;e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");
            input(activity, "movement-date", "2026-11-26T09:30"); input(activity, "movement-description", "Reasignar ensayo real");
            click(activity, "Guardar movimiento"); list(activity, 3);
            editCategory(activity, "Origen ensayo real");
            input(activity, "category-name", "Origen revisado real"); click(activity, "Guardar categoría"); list(activity, 3);
            phase = "reassign";
            editCategory(activity, "Origen revisado real");
            js(activity, "window.confirm=()=>true;const e=document.getElementById('category-replacement');e.value=window.__ledgerUiIds.target;e.dispatchEvent(new Event('change',{bubbles:true}));true");
            click(activity, "Confirmar reasignación"); list(activity, 3);
            assertEquals("REASSIGNMENT_NOT_VISIBLE", "true", js(activity, "[...document.querySelectorAll('.movement-row')]"
                    + ".find(row=>row.textContent.includes('Reasignar ensayo real')).textContent.includes('Destino ensayo real')"));
            phase = "delete";
            openRow(activity, "Reasignar ensayo real"); click(activity, "Eliminar movimiento"); list(activity, 2);
            editCategory(activity, "Destino ensayo real"); click(activity, "Eliminar si no tiene uso"); list(activity, 2);
            openRow(activity, "Comida ensayo real"); click(activity, "Eliminar movimiento"); list(activity, 1);
            phase = "logout";
            js(activity, "[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('Perfil')).click();true");
            waitFor(activity, "document.querySelector('app-shell').textContent.includes('Ensayo red A')");
            js(activity, "[...document.querySelectorAll('app-shell button')].find(b=>b.textContent.includes('Cerrar sesión')).click();true");
            waitFor(activity, "!!document.querySelector('app-access #email')&&!document.getElementById('password').value");
        } finally { data.remove("password"); instrumentation.runOnMainSync(activity::finish); }
    }
}
