package ec.fincontrol.app;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityNodeInfo;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** API/HTTPS/PostgreSQL/Angular/CsvExport reales. No MainActivity ni almacén de sesión habitual. */
@RunWith(AndroidJUnit4.class)
public class ReportsNetworkInstrumentedTest {
    private ReportsNetworkActivity activity;
    private String phase = "launch";
    private String js(String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1); String[] result = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, value -> { result[0] = value; latch.countDown(); }));
        assertTrue("REPORTS_NET_JS_" + phase, latch.await(4, TimeUnit.SECONDS)); return result[0];
    }
    private void waitFor(String condition) throws Exception {
        Thread.sleep(150);
        for (int n = 0; n < 200; n++) {
            if ("true".equals(js(condition))) return;
            Thread.sleep(100);
        }
        fail("REPORTS_NET_EXPECTATION_" + phase);
    }
    private void input(String id, String value) throws Exception {
        assertEquals("REPORTS_NET_FIELD_" + id, "true", js("(()=>{const e=document.getElementById("
            + JSONObject.quote(id) + ");if(!e||e.disabled)return false;e.value=" + JSONObject.quote(value)
            + ";e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));return true;})()"));
    }
    private void click(String label) throws Exception {
        assertEquals("REPORTS_NET_BUTTON_" + label, "true", js("(()=>{const b=[...document.querySelectorAll('app-shell button')]"
            + ".find(b=>b.textContent.trim()===" + JSONObject.quote(label) + ");if(!b||b.disabled)return false;b.click();return true;})()"));
    }
    private String textHas(String value) {
        return "document.querySelector('app-reporting')?.textContent.includes(" + JSONObject.quote(value) + ")";
    }
    private void ready() throws Exception {
        waitFor("!!document.querySelector('app-reporting .totals')&&!document.querySelector('app-reporting [aria-busy=\"true\"]')");
    }
    @Test(timeout=240000) public void realReportsAndCsvDownloadWithSafePickerCancel() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        assertEquals("REPORTS_NETWORK_OPT_IN_REQUIRED", "true", InstrumentationRegistry.getArguments().getString("syntheticReportsReview"));
        String trial = InstrumentationRegistry.getArguments().getString("trial", "");
        assertTrue("REPORTS_TRIAL_UUID_REQUIRED", trial.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        Context context = instrumentation.getTargetContext();
        File fixture = new File(context.getFilesDir(), "reports-network-" + trial + ".json");
        assertTrue("REPORTS_PRIVATE_FIXTURE_REQUIRED", fixture.isFile() && fixture.length() > 0 && fixture.length() < 4096);
        JSONObject data = new JSONObject(new String(Files.readAllBytes(fixture.toPath()), StandardCharsets.UTF_8));
        CsvExportFiles exports = new CsvExportFiles(context.getCacheDir());
        assertTrue("REPORTS_EXISTING_EXPORTS_REFUSE_TEST", exports.files().isEmpty());
        Bundle results = new Bundle();
        try {
            activity = (ReportsNetworkActivity) instrumentation.startActivitySync(new Intent(context, ReportsNetworkActivity.class)
                .putExtra("synthetic-only", true).putExtra("network-trial", trial).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            assertTrue("REPORTS_OWN_FIXTURE_DELETE", fixture.delete());
            instrumentation.runOnMainSync(() -> activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            waitFor("!!document.getElementById('email')");
            input("email", data.getString("email")); input("password", data.getString("password"));
            js("document.querySelector('app-access form').requestSubmit();true");
            phase = "dashboard"; waitFor("!!document.getElementById('dashboard-month')"); ready();
            assertEquals("REPORTS_NO_API_DOUBLE", "true", js("!window.__reportsProbe&&!window.__ledgerProbe&&!window.__planningProbe"));
            input("dashboard-month", "2026-12"); click("Actualizar"); ready();
            waitFor(textHas("100.10") + "&&" + textHas("20.05") + "&&" + textHas("80.05"));
            assertEquals("REPORTS_BALANCE_PRIVATE", "true", js("document.querySelector('.balance-amount').textContent.includes('••••••')"));
            click("Mostrar saldo"); waitFor("document.querySelector('.balance-amount').textContent.includes('130.05')");
            results.putBoolean("real_dashboard_exact_historical_and_month_totals", true);
            input("dashboard-month", "2026-10"); click("Actualizar"); ready();
            waitFor(textHas("No hay gastos para este periodo") + "&&" + textHas("Aún no tienes movimientos"));
            results.putBoolean("real_empty_month", true);
            phase = "summary"; click("Consultar reportes"); waitFor("!!document.getElementById('report-type')"); ready();
            input("report-from", "2026-12-01"); input("report-to", "2027-01-01");
            input("report-type", "expense"); input("report-category", data.getString("expense_category"));
            click("Consultar reporte"); ready(); waitFor(textHas("-20.05"));
            results.putBoolean("real_summary_filters", true);
            // Cambiar SIN consultar. El archivo debe conservar el filtroexpense previamente aplicado.
            input("report-type", "income"); phase = "csv-native";
            click("Guardar CSV…");
            File created = null;
            for (int n = 0; n < 200; n++) {
                List<File> files = exports.files();
                if (files.size() == 1 && files.get(0).length() > 0) { created = files.get(0); break; }
                Thread.sleep(100);
            }
            assertNotNull("REPORTS_NATIVE_CSV_NOT_CREATED", created);
            assertTrue("REPORTS_NATIVE_CSV_SIZE", created.length() < 16384);
            byte[] bytes;
            try (FileInputStream stream = new FileInputStream(created)) {
                bytes = new byte[(int) created.length()];
                int offset = 0, count;
                while (offset < bytes.length && (count = stream.read(bytes, offset, bytes.length - offset)) > 0) offset += count;
                assertEquals("REPORTS_CSV_READ", bytes.length, offset);
            }
            StringBuilder hash = new StringBuilder();
            for (byte value : MessageDigest.getInstance("SHA-256").digest(bytes))
                hash.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
            java.util.Arrays.fill(bytes, (byte) 0);
            assertEquals("REPORTS_REAL_CSV_BYTES_OR_APPLIED_FILTER", data.getString("csv_sha256"), hash.toString());
            results.putBoolean("real_https_csv_native_cache_bytes_and_applied_filter", true);
            boolean picker = false;
            for (int n = 0; n < 100; n++) {
                AccessibilityNodeInfo root = instrumentation.getUiAutomation().getRootInActiveWindow();
                String owner = root == null || root.getPackageName() == null ? "" : root.getPackageName().toString();
                if ("com.android.documentsui".equals(owner) || "com.google.android.documentsui".equals(owner)) { picker = true; break; }
                Thread.sleep(100);
            }
            assertTrue("REPORTS_SYSTEM_DOCUMENT_PICKER_REQUIRED", picker);
            // Solo volver de DocumentsUI. Nunca elegir archivo/destino/cuenta ni enviar a terceros.
            instrumentation.sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
            waitFor("document.querySelector('.export-panel [role=\"status\"]')?.textContent.includes('Exportación cancelada')");
            assertTrue("REPORTS_NATIVE_CANCEL_CACHE_NOT_EMPTY", exports.files().isEmpty());
            results.putBoolean("real_picker_cancel_and_private_cleanup", true);
            phase = "logout";
            js("[...document.querySelectorAll('.tabs button')].find(b=>b.textContent.includes('Perfil')).click();true");
            waitFor("!!document.querySelector('app-shell .danger')"); click("Cerrar sesión");
            waitFor("!!document.getElementById('email')&&!document.querySelector('app-shell:not(.ion-page-hidden)')");
            assertTrue("REPORTS_LOGOUT_CACHE_NOT_EMPTY", exports.files().isEmpty());
            results.putBoolean("real_logout_and_cache_empty", true);
            instrumentation.addResults(results);
        } finally {
            // No eliminación amplia: plugin ya retira su único archivo en cancelación.
            if (activity != null) instrumentation.runOnMainSync(() -> activity.finish());
        }
    }
}
