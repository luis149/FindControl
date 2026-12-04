package ec.fincontrol.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Avisos inmediatos y genéricos, solo por acción explícita. Sin red, alarmas ni datos financieros. */
@CapacitorPlugin(name = "BudgetAlerts", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class BudgetAlertsPlugin extends Plugin {
    private static final String CHANNEL = "fincontrol-budget-alerts";
    private static final String PREFIX = "fc-budget-";
    private static final int MAX_EVENTS = 10000;
    private boolean enabled = false; // Nunca persistir habilitación de sesión.
    private NotificationManager manager() {
        return (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
    }
    private boolean allowed() {
        NotificationManager manager = manager();
        if (manager == null || !manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) return false;
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }
    private void channel() {
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Alertas de presupuesto", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Avisos genéricos solicitados desde la aplicación.");
        channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        manager().createNotificationChannel(channel);
    }
    private JSObject permissionStatus() {
        JSObject result = new JSObject(); result.put("granted", allowed()); return result;
    }
    @PluginMethod
    public void status(PluginCall call) { call.resolve(permissionStatus()); }
    @PluginMethod
    public void request(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "permissionResult");
        } else {
            channel(); call.resolve(permissionStatus());
        }
    }
    @PermissionCallback
    private void permissionResult(PluginCall call) {
        // Conceder permiso no habilita ni entrega automáticamente un aviso.
        channel(); call.resolve(permissionStatus());
    }
    @PluginMethod
    public synchronized void enable(PluginCall call) {
        enabled = Boolean.TRUE.equals(call.getBoolean("enabled")) && allowed();
        if (!enabled) cancelDisplayed();
        call.resolve();
    }
    @PluginMethod
    public synchronized void clear(PluginCall call) {
        enabled = false; cancelDisplayed(); call.resolve();
    }
    @PluginMethod
    public synchronized void disarm(PluginCall call) { enabled = false; call.resolve(); }
    private void cancelDisplayed() {
        NotificationManager manager = manager();
        if (manager == null) return;
        for (StatusBarNotification notification : manager.getActiveNotifications()) {
            String tag = notification.getTag();
            if (tag != null && tag.startsWith(PREFIX)) manager.cancel(tag, notification.getId());
        }
    }
    @PluginMethod
    public synchronized void show(PluginCall call) {
        String event = call.getString("eventId");
        if (event == null || !event.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")) {
            call.reject("Identificador de alerta no válido.", "INVALID_ALERT"); return;
        }
        JSObject result = new JSObject(); result.put("shown", false);
        if (!enabled || !allowed()) { call.resolve(result); return; }
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(event.getBytes(StandardCharsets.UTF_8));
            StringBuilder key = new StringBuilder();
            for (byte part : hash) key.append(String.format(java.util.Locale.ROOT, "%02x", part & 0xff));
            SharedPreferences delivered = getContext().getSharedPreferences("budget-alert-events", Context.MODE_PRIVATE);
            if (delivered.contains(key.toString())) { call.resolve(result); return; }
            if (delivered.getAll().size() >= MAX_EVENTS) {
                call.reject("No se pueden registrar más avisos sin una revisión de almacenamiento.", "ALERT_CAPACITY_REACHED"); return;
            }
            channel();
            // Reservar dedupe ANTES de notificar: caída puede perder un aviso, nunca lo duplica.
            if (!delivered.edit().putBoolean(key.toString(), true).commit()) {
                call.reject("No se pudo registrar el aviso.", "ALERT_STORAGE_UNAVAILABLE"); return;
            }
            Notification notification = new Notification.Builder(getContext(), CHANNEL)
                .setSmallIcon(R.drawable.ic_budget_notification)
                .setContentTitle("FinControl")
                .setContentText("Tienes una alerta de presupuesto. Consúltala en la aplicación.")
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setOnlyAlertOnce(true)
                .setAutoCancel(true)
                .build();
            if (Build.VERSION.SDK_INT >= 33
                    && getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                call.resolve(result); return;
            }
            manager().notify(PREFIX + key, 0, notification);
            result.put("shown", true); call.resolve(result);
        } catch (Exception ignored) {
            call.reject("No se pudo mostrar el aviso local.", "ALERT_UNAVAILABLE");
        }
    }
    @Override
    protected synchronized void handleOnPause() { enabled = false; }
    @Override
    protected synchronized void handleOnDestroy() { enabled = false; }
}
