package ec.fincontrol.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

/** Solo incluido en la variante de revisión. Nunca modifica permisos/canales. */
@CapacitorPlugin(name = "NotificationReview")
public class NotificationReviewPlugin extends Plugin {
    private static final String CHANNEL = "fincontrol-budget-alerts";
    private String event;
    private String key;
    private NotificationManager manager() {
        if (!"ec.fincontrol.app.notificationreview".equals(getContext().getPackageName())) {
            throw new IllegalStateException("REVIEW_PACKAGE_REQUIRED");
        }
        return (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
    }
    private SharedPreferences markers() {
        return getContext().getSharedPreferences("budget-alert-events", Context.MODE_PRIVATE);
    }
    @PluginMethod public synchronized void begin(PluginCall call) {
        try {
            manager();
            if (event == null) {
                event = UUID.randomUUID().toString();
                StringBuilder hash = new StringBuilder();
                for (byte part : MessageDigest.getInstance("SHA-256").digest(event.getBytes(StandardCharsets.UTF_8))) {
                    hash.append(String.format(java.util.Locale.ROOT, "%02x", part & 0xff));
                }
                key = hash.toString();
                if (markers().contains(key)) throw new IllegalStateException("EVENT_ALREADY_EXISTS");
            }
            JSObject result = new JSObject(); result.put("eventId", event); call.resolve(result);
        } catch (Exception ignored) { call.reject("No se pudo iniciar la revisión aislada."); }
    }
    @PluginMethod public void settings(PluginCall call) {
        manager();
        try {
            Intent intent = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
                .putExtra(Settings.EXTRA_CHANNEL_ID, CHANNEL);
            getActivity().startActivity(intent); call.resolve();
        } catch (Exception ignored) { call.reject("Abre los ajustes de notificaciones de esta app de prueba manualmente."); }
    }
    @PluginMethod public synchronized void inspect(PluginCall call) {
        NotificationManager manager = manager();
        if (event == null) { call.reject("Inicia la revisión primero."); return; }
        int active = 0;
        for (StatusBarNotification notice : manager.getActiveNotifications()) {
            if (("fc-budget-" + key).equals(notice.getTag())) active++;
        }
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        JSObject result = new JSObject();
        result.put("active", active);
        result.put("reserved", markers().contains(key));
        result.put("channelExists", channel != null);
        result.put("channelBlocked", channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE);
        result.put("appEnabled", manager.areNotificationsEnabled());
        call.resolve(result);
    }
    @PluginMethod public synchronized void cleanup(PluginCall call) {
        NotificationManager manager = manager();
        if (event == null) { call.reject("No hay evento propio que retirar."); return; }
        manager.cancel("fc-budget-" + key, 0);
        if (!markers().edit().remove(key).commit()) { call.reject("No se pudo retirar el marcador propio."); return; }
        call.resolve();
    }
}
