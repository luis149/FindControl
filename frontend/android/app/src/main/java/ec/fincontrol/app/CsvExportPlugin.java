package ec.fincontrol.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.Arrays;

/** Exportación SOLO tras botones humanos, sin red, tokens, permisos de almacenamiento ni rutas externas del JS. */
@CapacitorPlugin(name = "CsvExport")
public class CsvExportPlugin extends Plugin {
    private final Handler expiry = new Handler(Looper.getMainLooper());
    private CsvExportFiles files;
    private File pendingFile;
    private volatile PluginCall pendingCall;
    private volatile PluginCall sharingCall;
    private File sharingFile;
    private void ensureFiles() throws Exception {
        if (files == null) files = new CsvExportFiles(getContext().getCacheDir());
        for (File file : files.files()) {
            if (!file.equals(pendingFile) && CsvExportFiles.expired(file, System.currentTimeMillis())) remove(file);
        }
    }
    private Uri uri(File file) { return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".csvexports", file); }
    private void remove(File file) throws Exception {
        try { getContext().revokeUriPermission(uri(file), Intent.FLAG_GRANT_READ_URI_PERMISSION); }
        finally { files.remove(file); }
    }
    private File prepare(PluginCall call) throws Exception {
        if (pendingCall != null || sharingCall != null) throw new IllegalStateException("EXPORT_BUSY");
        if (!Boolean.TRUE.equals(call.getBoolean("confirmed")) || call.getData().length() != 2) throw new IllegalArgumentException("CONFIRM_EXPORT");
        byte[] bytes = CsvExportFiles.bytes(call.getString("csv"));
        call.getData().remove("csv"); // No conservar contenido financiero dentro de un PluginCall guardado.
        try {
            ensureFiles();
            File file = files.create(bytes);
            expiry.postDelayed(() -> getBridge().execute(() -> expire(file)), CsvExportFiles.TTL_MS);
            return file;
        } finally { Arrays.fill(bytes, (byte) 0); }
    }
    private void expire(File file) {
        try {
            if (file.equals(pendingFile)) cancelPending();
            if (file.equals(sharingFile)) cancelSharing();
            remove(file);
        } catch (Exception ignored) { /* Limpieza se reintenta solo en próxima entrada o botón explícito. */ }
    }
    private boolean cancelPending() {
        PluginCall call = pendingCall; File file = pendingFile;
        pendingCall = null; pendingFile = null;
        boolean cleaned = true;
        if (file != null) { try { remove(file); } catch (Exception ignored) { cleaned = false; } }
        if (call != null) { JSObject result = new JSObject(); result.put("status", "cancelled"); result.put("temporary_cleanup", cleaned); call.resolve(result); }
        return cleaned;
    }
    @PluginMethod public void save(PluginCall call) {
        try {
            pendingFile = prepare(call); pendingCall = call;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("text/csv").putExtra(Intent.EXTRA_TITLE, "fincontrol-movimientos.csv");
            getActivity().runOnUiThread(() -> {
                if (pendingCall != call) return;
                try { startActivityForResult(call, intent, "documentChosen"); }
                catch (Exception ignored) { getBridge().execute(() -> failPending(call)); }
            });
        } catch (Exception ignored) {
            call.getData().remove("csv");
            if (pendingCall == call) {
                File file = pendingFile; pendingCall = null; pendingFile = null;
                if (file != null) { try { remove(file); } catch (Exception cleanupIgnored) { /* TTL. */ } }
            }
            call.reject("No se pudo preparar el CSV. Retira las copias temporales e inténtalo de nuevo.", "CSV_EXPORT_UNAVAILABLE");
        }
    }
    private void failPending(PluginCall call) {
        if (pendingCall != call) return;
        File file = pendingFile; pendingCall = null; pendingFile = null;
        if (file != null) { try { remove(file); } catch (Exception ignored) { /* TTL y limpieza explícita. */ } }
        call.reject("No se pudo abrir el selector de documentos.", "CSV_EXPORT_UNAVAILABLE");
    }
    private boolean cancelSharing() {
        PluginCall call = sharingCall; File file = sharingFile;
        sharingCall = null; sharingFile = null;
        boolean cleaned = true;
        if (file != null) { try { remove(file); } catch (Exception ignored) { cleaned = false; } }
        if (call != null) { JSObject result = new JSObject(); result.put("status", "cancelled"); result.put("temporary_cleanup", cleaned); call.resolve(result); }
        return cleaned;
    }
    @ActivityCallback private void documentChosen(PluginCall call, ActivityResult result) {
        getBridge().execute(() -> writeDocument(call, result));
    }
    private void writeDocument(PluginCall call, ActivityResult result) {
        if (call == null || call != pendingCall || pendingFile == null) {
            if (call != null) call.reject("La exportación se interrumpió. No se guardó desde esta respuesta.", "CSV_EXPORT_INTERRUPTED");
            return;
        }
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { cancelPending(); return; }
        File file = pendingFile;
        Uri destination = result.getData().getData();
        if (destination == null || !"content".equals(destination.getScheme())) { failPending(call); return; }
        try (InputStream input = Files.newInputStream(file.toPath());
             OutputStream output = getContext().getContentResolver().openOutputStream(destination, "wt")) {
            if (output == null) throw new IllegalStateException("OUTPUT_UNAVAILABLE");
            byte[] buffer = new byte[16384]; int count; long total = 0;
            try {
                while ((count = input.read(buffer)) != -1) {
                    total += count;
                    if (total > CsvExportFiles.MAX_BYTES) throw new IllegalStateException("EXPORT_TOO_LARGE");
                    output.write(buffer, 0, count);
                }
                output.flush();
            } finally { Arrays.fill(buffer, (byte) 0); }
        } catch (Exception ignored) {
            pendingCall = null; pendingFile = null;
            try { remove(file); } catch (Exception cleanupIgnored) { /* TTL. */ }
            call.reject("No se pudo completar el guardado. Puede quedar un archivo incompleto en el destino elegido; revísalo antes de reintentar.", "CSV_EXPORT_WRITE_FAILED");
            return;
        }
        pendingCall = null; pendingFile = null;
        boolean cleaned = true;
        try { remove(file); } catch (Exception ignored) { cleaned = false; }
        JSObject data = new JSObject(); data.put("status", "saved"); data.put("temporary_cleanup", cleaned); call.resolve(data);
    }
    @PluginMethod public void share(PluginCall call) {
        try {
            File file = prepare(call);
            sharingFile = file; sharingCall = call;
            Uri content = uri(file);
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/csv")
                .putExtra(Intent.EXTRA_STREAM, content).putExtra(Intent.EXTRA_TITLE, "Reporte FinControl")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newUri(getContext().getContentResolver(), "CSV FinControl", content));
            getActivity().runOnUiThread(() -> {
                if (sharingCall != call) return;
                try {
                    Intent chooser = Intent.createChooser(send, "Compartir CSV").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    chooser.setClipData(send.getClipData());
                    getActivity().startActivity(chooser);
                    getBridge().execute(() -> {
                        if (sharingCall != call) return;
                        sharingCall = null; sharingFile = null;
                        JSObject result = new JSObject(); result.put("status", "chooser_opened"); call.resolve(result);
                    });
                } catch (Exception ignored) {
                    getBridge().execute(() -> {
                        if (sharingCall != call) return;
                        sharingCall = null; sharingFile = null;
                        try { remove(file); } catch (Exception cleanupIgnored) { /* TTL. */ }
                        call.reject("No se pudo abrir el selector para compartir.", "CSV_EXPORT_UNAVAILABLE");
                    });
                }
            });
        } catch (Exception ignored) {
            call.getData().remove("csv");
            if (sharingCall == call) {
                File file = sharingFile; sharingCall = null; sharingFile = null;
                if (file != null) { try { remove(file); } catch (Exception cleanupIgnored) { /* TTL. */ } }
            }
            call.reject("No se pudo preparar el CSV. Retira las copias temporales e inténtalo de nuevo.", "CSV_EXPORT_UNAVAILABLE");
        }
    }
    @PluginMethod public void clear(PluginCall call) {
        if (!Boolean.TRUE.equals(call.getBoolean("confirmed")) || call.getData().length() != 1) {
            call.reject("Se requiere confirmación explícita.", "CSV_EXPORT_CONFIRMATION_REQUIRED"); return;
        }
        boolean cleaned = cancelPending();
        if (!cancelSharing()) cleaned = false;
        try { ensureFiles(); for (File file : files.files()) remove(file); }
        catch (Exception ignored) { cleaned = false; }
        if (!cleaned) { call.reject("No se pudo confirmar la retirada de todas las copias temporales.", "CSV_EXPORT_CLEANUP_FAILED"); return; }
        JSObject result = new JSObject(); result.put("cleared", true); call.resolve(result);
    }
    @PluginMethod public void cancel(PluginCall call) {
        if (!Boolean.TRUE.equals(call.getBoolean("confirmed")) || call.getData().length() != 1) {
            call.reject("Se requiere confirmación explícita.", "CSV_EXPORT_CONFIRMATION_REQUIRED"); return;
        }
        boolean cleaned = cancelPending();
        if (!cancelSharing()) cleaned = false;
        if (!cleaned) { call.reject("No se pudo retirar la copia de la operación cancelada.", "CSV_EXPORT_CLEANUP_FAILED"); return; }
        call.resolve();
    }
    @Override protected void handleOnResume() {
        getBridge().execute(() -> { try { ensureFiles(); } catch (Exception ignored) { /* El siguiente botón informa del error. */ } });
    }
    @Override protected void handleOnDestroy() {
        expiry.removeCallbacksAndMessages(null);
        getBridge().execute(() -> { cancelPending(); cancelSharing(); });
    }
}
