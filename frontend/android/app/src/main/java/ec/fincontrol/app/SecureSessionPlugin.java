package ec.fincontrol.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.RejectedExecutionException;
import org.json.JSONObject;

@CapacitorPlugin(name = "SecureSession")
public class SecureSessionPlugin extends Plugin {
    private final ExecutorService worker = new ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS,
        new ArrayBlockingQueue<>(16), new ThreadPoolExecutor.AbortPolicy());
    private SessionVault vault;

    @Override
    public void load() { vault = new SessionVault(getContext(), "session"); }

    private void enqueue(PluginCall call, Runnable operation) {
        try { worker.execute(operation); }
        catch (RejectedExecutionException ignored) {
            call.reject("Almacenamiento seguro ocupado o cerrado.", "SECURE_SESSION_UNAVAILABLE");
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        enqueue(call, () -> {
            try {
                String value = vault.read();
                JSObject result = new JSObject();
                result.put("value", value == null ? JSONObject.NULL : value);
                call.resolve(result);
            } catch (Exception ignored) { call.reject("No se pudo leer la sesión segura.", "SECURE_SESSION_UNAVAILABLE"); }
        });
    }

    @PluginMethod
    public void write(PluginCall call) {
        String value = call.getString("value");
        if (value == null || value.length() > 2048) {
            call.reject("Registro de sesión no válido.", "SECURE_SESSION_UNAVAILABLE");
            return;
        }
        enqueue(call, () -> {
            try { vault.write(value); call.resolve(); }
            catch (Exception ignored) { call.reject("No se pudo guardar la sesión segura.", "SECURE_SESSION_UNAVAILABLE"); }
        });
    }

    @PluginMethod
    public void clear(PluginCall call) {
        enqueue(call, () -> {
            try { vault.clear(); call.resolve(); }
            catch (Exception ignored) { call.reject("No se pudo confirmar el borrado seguro.", "SECURE_SESSION_UNAVAILABLE"); }
        });
    }

    @Override
    protected void handleOnDestroy() { worker.shutdown(); }
}
