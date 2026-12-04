package ec.fincontrol.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** DOBLE RAM explícito para ensayo HTTPS/PG. Nunca SessionVault/Keystore habitual. */
@CapacitorPlugin(name = "SecureSession")
public class ReportsNetworkMemorySessionPlugin extends Plugin {
    private String value;
    @PluginMethod public synchronized void read(PluginCall call) {
        JSObject result = new JSObject(); result.put("value", value == null ? org.json.JSONObject.NULL : value);
        call.resolve(result);
    }
    @PluginMethod public synchronized void write(PluginCall call) {
        String candidate = call.getString("value");
        if (candidate == null || candidate.length() > 2048) { call.reject("INVALID_MEMORY_FIXTURE"); return; }
        value = candidate; call.resolve();
    }
    @PluginMethod public synchronized void clear(PluginCall call) { value = null; call.resolve(); }
    @Override protected synchronized void handleOnDestroy() { value = null; }
}
