package ec.fincontrol.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.util.Arrays;

/** Captura delegada: sin permiso CAMERA, red, MediaStore público o rutas del JS. */
@CapacitorPlugin(name = "ReceiptCamera")
public class ReceiptCameraPlugin extends Plugin {
    private final Handler expiry = new Handler(Looper.getMainLooper());
    private ReceiptCameraFiles files;
    private File pendingFile;
    private volatile PluginCall pendingCall;
    private volatile boolean awaitingActivity;
    private boolean cleanupFailed;
    @Override public void load() {
        getBridge().execute(() -> {
            // Capacitor puede cargar el plugin dentro de su primera llamada.
            // No retirar el archivo que esa primera captura ya haya creado.
            try { if (pendingCall == null && !awaitingActivity) { ensureFiles(); cleanAll(); } }
            catch (Exception ignored) { cleanupFailed = true; }
        });
    }
    private void ensureFiles() throws Exception {
        if (files == null) files = new ReceiptCameraFiles(getContext().getCacheDir());
    }
    private Uri uri(File file) {
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".receiptcamera", file);
    }
    private void remove(File file) throws Exception {
        // Revocar antes de borrar; nunca conservar un URI entregable a JavaScript.
        getContext().revokeUriPermission(uri(file), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        files.remove(file);
    }
    private void revoke(File file) {
        getContext().revokeUriPermission(uri(file), Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
    }
    private void cleanAll() throws Exception {
        ensureFiles();
        for (File file : files.files()) remove(file);
        cleanupFailed = false;
    }
    private boolean confirmed(PluginCall call) {
        return call.getData().length() == 1 && Boolean.TRUE.equals(call.getBoolean("confirmed"));
    }
    private boolean cancelPending() {
        PluginCall call = pendingCall; pendingCall = null;
        File file = pendingFile; pendingFile = null;
        expiry.removeCallbacksAndMessages(null);
        boolean cleaned = true;
        if (file != null) {
            try { remove(file); } catch (Exception ignored) { cleanupFailed = true; cleaned = false; }
        }
        if (call != null) {
            if (!cleaned) call.reject("No se pudo confirmar la retirada de la foto temporal.", "RECEIPT_CAMERA_CLEANUP_FAILED");
            else {
                JSObject data = new JSObject(); data.put("status", "cancelled"); data.put("temporary_cleanup", true); call.resolve(data);
            }
        }
        // No permitir otro lanzamiento mientras la cámara externa antigua no haya retornado.
        return cleaned;
    }
    @PluginMethod public void capture(PluginCall call) {
        if (!confirmed(call)) { call.reject("Confirma la captura.", "RECEIPT_CAMERA_CONFIRMATION_REQUIRED"); return; }
        if (pendingCall != null || awaitingActivity) { call.reject("La cámara anterior sigue abierta.", "RECEIPT_CAMERA_BUSY"); return; }
        if (cleanupFailed) { call.reject("Retira las fotos temporales antes de continuar.", "RECEIPT_CAMERA_CLEANUP_FAILED"); return; }
        try {
            ensureFiles(); cleanAll();
            pendingFile = files.create(); pendingCall = call;
            Uri output = uri(pendingFile);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                .putExtra(MediaStore.EXTRA_OUTPUT, output)
                .putExtra(MediaStore.EXTRA_SIZE_LIMIT, ReceiptCameraFiles.MAX_SOURCE_BYTES)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri("Foto temporal FinControl", output));
            expiry.postDelayed(() -> getBridge().execute(() -> {
                if (pendingCall == call) cancelPending();
            }), ReceiptCameraFiles.TTL_MS);
            getActivity().runOnUiThread(() -> {
                if (pendingCall != call) return;
                try { awaitingActivity = true; startActivityForResult(call, intent, "photoTaken"); }
                catch (Exception ignored) {
                    awaitingActivity = false;
                    getBridge().execute(() -> fail(call, "RECEIPT_CAMERA_UNAVAILABLE"));
                }
            });
        } catch (Exception ignored) { fail(call, "RECEIPT_CAMERA_UNAVAILABLE"); }
    }
    private void fail(PluginCall call, String code) {
        if (pendingCall != null && pendingCall != call) return;
        pendingCall = null; File file = pendingFile; pendingFile = null;
        expiry.removeCallbacksAndMessages(null);
        if (file != null) {
            try { remove(file); } catch (Exception ignored) { cleanupFailed = true; }
        }
        call.reject(cleanupFailed ? "No se pudo confirmar la retirada de la foto temporal." : "No se pudo completar la captura.",
            cleanupFailed ? "RECEIPT_CAMERA_CLEANUP_FAILED" : code);
    }
    @ActivityCallback private void photoTaken(PluginCall call, ActivityResult result) {
        getBridge().execute(() -> {
            awaitingActivity = false;
            if (call == null || call != pendingCall || pendingFile == null) {
                // Una cámara externa puede haber reabierto su URI después de cancelar.
                // Al volver, retirar solo temporales propios si no hay otra llamada.
                if (pendingCall == null) {
                    try { cleanAll(); } catch (Exception ignored) { cleanupFailed = true; }
                }
                return;
            }
            if (result.getResultCode() != Activity.RESULT_OK) { cancelPending(); return; }
            byte[] bytes = null;
            String failureCode = "RECEIPT_CAMERA_READ_FAILED";
            try {
                // Ignorar thumbnail, URI y extras del Intent retornado. Solo archivo propio.
                revoke(pendingFile);
                failureCode = "RECEIPT_CAMERA_PROCESSING_FAILED";
                try (FileInputStream source = files.openSource(pendingFile)) {
                    bytes = ReceiptCameraNormalizer.normalize(source);
                }
                failureCode = "RECEIPT_CAMERA_CLEANUP_FAILED";
                remove(pendingFile); pendingFile = null; // Fallar cerrado si no se pudo retirar.
                expiry.removeCallbacksAndMessages(null);
                failureCode = "RECEIPT_CAMERA_PROCESSING_FAILED";
                JSObject data = new JSObject();
                data.put("status", "captured"); data.put("mime", "image/jpeg");
                data.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP)); data.put("temporary_cleanup", true);
                pendingCall = null; call.resolve(data);
            } catch (Exception error) {
                if (error instanceof ReceiptCameraFiles.Failure) {
                    ReceiptCameraFiles.Reason reason = ((ReceiptCameraFiles.Failure) error).reason;
                    switch (reason) {
                        case EMPTY: failureCode = "RECEIPT_CAMERA_EMPTY"; break;
                        case TOO_LARGE: failureCode = "RECEIPT_CAMERA_TOO_LARGE"; break;
                        case FORMAT: failureCode = "RECEIPT_CAMERA_FORMAT"; break;
                        case DIMENSIONS: failureCode = "RECEIPT_CAMERA_DIMENSIONS"; break;
                        default: failureCode = "RECEIPT_CAMERA_INVALID_IMAGE";
                    }
                }
                // Código acotado, nunca rutas, EXIF, contenido o mensajes privados.
                fail(call, failureCode);
            }
            finally { if (bytes != null) Arrays.fill(bytes, (byte) 0); }
        });
    }
    @PluginMethod public void cancel(PluginCall call) {
        if (!confirmed(call)) { call.reject("Confirma la retirada.", "RECEIPT_CAMERA_CONFIRMATION_REQUIRED"); return; }
        if (!cancelPending() || cleanupFailed) { call.reject("No se pudo confirmar la retirada temporal.", "RECEIPT_CAMERA_CLEANUP_FAILED"); return; }
        JSObject data = new JSObject(); data.put("cleared", true); call.resolve(data);
    }
    @PluginMethod public void clear(PluginCall call) {
        if (!confirmed(call)) { call.reject("Confirma la retirada.", "RECEIPT_CAMERA_CONFIRMATION_REQUIRED"); return; }
        cancelPending();
        try {
            cleanAll(); JSObject data = new JSObject(); data.put("cleared", true); call.resolve(data);
        } catch (Exception ignored) {
            cleanupFailed = true; call.reject("No se pudo confirmar la retirada temporal.", "RECEIPT_CAMERA_CLEANUP_FAILED");
        }
    }
    @Override protected void handleOnDestroy() {
        expiry.removeCallbacksAndMessages(null);
        getBridge().execute(() -> {
            cancelPending();
            try { cleanAll(); } catch (Exception ignored) { cleanupFailed = true; }
        });
    }
}
