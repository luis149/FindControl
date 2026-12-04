package ec.fincontrol.app;

import android.graphics.Bitmap;
import android.graphics.Rect;
import android.os.Handler;
import android.os.Looper;
import android.view.PixelCopy;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.util.Arrays;
import java.util.UUID;

/** Instrumentación QA solo en paquete separado. No SQL, red ni datos/sesión habituales. */
@CapacitorPlugin(name = "ReportsReview")
public class ReportsReviewPlugin extends Plugin {
    private String id;
    private File directory;
    private String reportName = "result.json";
    private JSObject historicalChecks;
    private static final String[] INITIAL_CHECKS = {
        "dashboard_totals_and_historical_balance", "empty_month", "applied_filter_summary",
        "network_error_and_retry", "csv_uses_applied_not_edited_filter", "native_save_cancel_and_cleanup",
        "native_save_bytes_and_cleanup", "native_chooser_opened_only"
    };
    private void authorized() throws Exception {
        if (!"ec.fincontrol.app.reportsreview".equals(getContext().getPackageName()) || id == null || directory == null)
            throw new IllegalStateException("REPORTS_REVIEW_REQUIRED");
    }
    @PluginMethod public void begin(PluginCall call) {
        try {
            if (!"ec.fincontrol.app.reportsreview".equals(getContext().getPackageName()) || id != null) throw new IllegalStateException();
            id = UUID.randomUUID().toString();
            directory = new File(getContext().getFilesDir(), "reports-review-" + id);
            if (!directory.mkdir()) throw new IllegalStateException();
            JSObject result = new JSObject(); result.put("id", id); call.resolve(result);
        } catch (Exception ignored) { call.reject("REPORTS_BEGIN_FAILED"); }
    }
    /** Continuación explícita de UNA evidencia propia. No restaura tokens/CSV ni altera el original. */
    @PluginMethod public void resume(PluginCall call) {
        try {
            if (!"ec.fincontrol.app.reportsreview".equals(getContext().getPackageName()) || id != null
                    || !Boolean.TRUE.equals(call.getBoolean("confirmed")) || call.getData().length() != 1)
                throw new IllegalStateException();
            File[] candidates = getContext().getFilesDir().listFiles(file ->
                file.getName().matches("reports-review-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
                    && !Files.isSymbolicLink(file.toPath()) && file.isDirectory());
            if (candidates == null || candidates.length != 1) throw new IllegalStateException();
            File original = new File(candidates[0], "result.json");
            if (!Files.isRegularFile(original.toPath(), LinkOption.NOFOLLOW_LINKS)
                    || original.length() == 0 || original.length() > 16384) throw new IllegalStateException();
            JSObject saved = new JSObject(new String(Files.readAllBytes(original.toPath()), StandardCharsets.UTF_8));
            String savedId = candidates[0].getName().substring("reports-review-".length());
            if (!savedId.equals(saved.getString("id")) || !"synthetic_double".equals(saved.getString("api_transport"))
                    || !"real".equals(saved.getString("native_csv_plugin"))
                    || !Boolean.FALSE.equals(saved.get("owner_account_accessed"))
                    || !Boolean.FALSE.equals(saved.get("database_accessed"))) throw new IllegalStateException();
            org.json.JSONObject checks = saved.getJSONObject("checks");
            JSObject verified = new JSObject();
            for (String key : INITIAL_CHECKS) {
                if (!Boolean.TRUE.equals(checks.get(key))) throw new IllegalStateException();
                verified.put(key, true);
            }
            // Crear archivo de continuación NUEVO; no truncar result.json ni otra continuación.
            String name = "continuation-" + UUID.randomUUID().toString() + ".json";
            if (!new File(candidates[0], name).createNewFile()) throw new IllegalStateException();
            id = savedId; directory = candidates[0]; reportName = name; historicalChecks = verified;
            JSObject result = new JSObject(); result.put("id", id); result.put("checks", verified);
            result.put("continuation_file", reportName); result.put("source_evidence", "result.json");
            call.resolve(result);
        } catch (Exception ignored) { call.reject("REPORTS_RESUME_REQUIRES_ONE_VALID_SAVED_REVIEW"); }
    }
    @PluginMethod public void inspect(PluginCall call) {
        try {
            authorized();
            CsvExportFiles exports = new CsvExportFiles(getContext().getCacheDir());
            JSObject result = new JSObject(); result.put("temporary_files", exports.files().size());
            String expected = call.getString("expectedCsv");
            boolean matches = false;
            ReportsReviewActivity activity = (ReportsReviewActivity) getActivity();
            if (expected != null && expected.length() < CsvExportFiles.MAX_BYTES && activity.selectedDocument != null) {
                byte[] bytes = expected.getBytes(StandardCharsets.UTF_8);
                try (InputStream stream = getContext().getContentResolver().openInputStream(activity.selectedDocument)) {
                    if (stream != null) {
                        ByteArrayOutputStream received = new ByteArrayOutputStream();
                        byte[] buffer = new byte[4096]; int count;
                        while ((count = stream.read(buffer)) != -1) {
                            if (received.size() + count > bytes.length) throw new IllegalStateException();
                            received.write(buffer, 0, count);
                        }
                        Arrays.fill(buffer, (byte) 0);
                        byte[] actual = received.toByteArray();
                        try { matches = Arrays.equals(bytes, actual); }
                        finally { Arrays.fill(actual, (byte) 0); }
                    }
                } finally { Arrays.fill(bytes, (byte) 0); }
            }
            result.put("saved_document_matches", matches);
            call.resolve(result);
        } catch (Exception ignored) { call.reject("REPORTS_INSPECT_FAILED"); }
    }
    @PluginMethod public void capture(PluginCall call) {
        try {
            authorized();
            String name = call.getString("name");
            if (name == null || !name.matches("dashboard|empty|summary")) throw new IllegalArgumentException();
            File target = new File(directory, name + ".png");
            getActivity().runOnUiThread(() -> {
                if (!getActivity().hasWindowFocus()) { call.reject("OWN_WINDOW_NOT_FOCUSED"); return; }
                android.webkit.WebView web = getBridge().getWebView();
                web.postVisualStateCallback(System.nanoTime(), new android.webkit.WebView.VisualStateCallback() {
                    @Override public void onComplete(long requestId) {
                        Bitmap image = Bitmap.createBitmap(web.getWidth(), web.getHeight(), Bitmap.Config.ARGB_8888);
                        int[] origin = new int[2]; web.getLocationInWindow(origin);
                        PixelCopy.request(getActivity().getWindow(), new Rect(origin[0], origin[1],
                            origin[0] + image.getWidth(), origin[1] + image.getHeight()), image, copied -> {
                            try {
                                if (copied != PixelCopy.SUCCESS || !target.createNewFile()) throw new IllegalStateException();
                                try (FileOutputStream out = new FileOutputStream(target)) { image.compress(Bitmap.CompressFormat.PNG, 100, out); }
                                call.resolve();
                            } catch (Exception ignored) { call.reject("REPORTS_CAPTURE_FAILED"); }
                            finally { image.recycle(); }
                        }, new Handler(Looper.getMainLooper()));
                    }
                });
            });
        } catch (Exception ignored) { call.reject("REPORTS_CAPTURE_FAILED"); }
    }
    @PluginMethod public void record(PluginCall call) {
        try {
            authorized();
            JSObject checks = call.getObject("checks");
            String state = call.getString("state");
            if (checks == null || checks.length() > 20 || !Arrays.asList("EN_PROGRESO", "EN_REVISION", "BLOQUEADA").contains(state))
                throw new IllegalArgumentException();
            JSObject safe = new JSObject();
            java.util.Iterator<String> keys = checks.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                if (!key.matches("[a-z_]{1,50}") || !(checks.get(key) instanceof Boolean)) throw new IllegalArgumentException();
                safe.put(key, checks.get(key));
            }
            JSObject report = new JSObject();
            report.put("id", id); report.put("status", state); report.put("checks", safe);
            report.put("api_transport", "synthetic_double"); report.put("native_csv_plugin", "real");
            report.put("session_storage", "synthetic_ram_double"); report.put("owner_account_accessed", false);
            report.put("database_accessed", false); report.put("recipient_delivery_verified", false);
            if (historicalChecks != null) {
                report.put("source_evidence", "result.json");
                report.put("historical_checks", historicalChecks);
                report.put("continuation_session", "new_synthetic_ram_login_logout");
            }
            // Solo informe propio del UUID, nunca ruta/JSON arbitrarios del JS.
            File target = new File(directory, reportName);
            if (Files.isSymbolicLink(target.toPath())) throw new IllegalStateException();
            try (FileOutputStream output = new FileOutputStream(target)) {
                output.write(report.toString(2).getBytes(StandardCharsets.UTF_8));
            }
            call.resolve();
        } catch (Exception ignored) { call.reject("REPORTS_RECORD_FAILED"); }
    }
}
