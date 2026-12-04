package ec.fincontrol.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.StatusBarNotification;
import android.view.WindowManager;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;
import static org.junit.Assume.assumeTrue;

/** Plugin/bridge/NotificationManager REALES. Permiso únicamente por intervención humana. */
@RunWith(AndroidJUnit4.class)
public class NativeAlertsInstrumentedTest {
    private NativeAlertsPreviewActivity activity;
    private String phase = "launch";
    private String js(String script) throws Exception {
        CountDownLatch latch = new CountDownLatch(1); String[] value = {""};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, result -> { value[0] = result; latch.countDown(); }));
        assertTrue("NATIVE_ALERT_JS_" + phase, latch.await(4, TimeUnit.SECONDS)); return value[0];
    }
    private void waitFor(String condition) throws Exception {
        for (int n = 0; n < 100; n++) {
            if ("true".equals(js(condition))) return;
            Thread.sleep(100);
        }
        fail("NATIVE_ALERT_EXPECTATION_" + phase);
    }
    private JSONObject call(String method, JSONObject options) throws Exception {
        js("window.__nativeResult=null;window.Capacitor.nativePromise('BudgetAlerts',"
            + JSONObject.quote(method) + "," + options + ").then(data=>window.__nativeResult={ok:true,data:data||{}})"
            + ".catch(()=>window.__nativeResult={ok:false});true");
        waitFor("window.__nativeResult!==null");
        JSONObject result = new JSONObject(js("window.__nativeResult"));
        assertTrue("NATIVE_ALERT_CALL_" + method, result.getBoolean("ok")); return result.getJSONObject("data");
    }
    private JSONObject empty() { return new JSONObject(); }
    private void enable(boolean enabled) throws Exception { call("enable", new JSONObject().put("enabled", enabled)); }
    private boolean show(String event) throws Exception { return call("show", new JSONObject().put("eventId", event)).getBoolean("shown"); }
    private String hash(String event) throws Exception {
        StringBuilder key = new StringBuilder();
        for (byte part : MessageDigest.getInstance("SHA-256").digest(event.getBytes(StandardCharsets.UTF_8))) {
            key.append(String.format(java.util.Locale.ROOT, "%02x", part & 0xff));
        }
        return key.toString();
    }
    private void launch() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        activity = (NativeAlertsPreviewActivity) instrumentation.startActivitySync(
            new Intent(instrumentation.getTargetContext(), NativeAlertsPreviewActivity.class)
                .putExtra("synthetic-only", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        instrumentation.runOnMainSync(() -> activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
        waitFor("!!window.__nativeAlertReview?.ready&&typeof window.Capacitor?.nativePromise==='function'");
        assertNull("SESSION_PLUGIN_MUST_NOT_BE_REGISTERED", activity.getBridge().getPlugin("SecureSession"));
        assertEquals("LOCAL_NATIVE_PAGE_ONLY", "true", js("location.origin==='https://localhost'&&!document.querySelector('app-root')"));
    }
    private void finish() {
        NativeAlertsPreviewActivity own = activity;
        if (own != null) InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> {
            own.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); own.finish();
        });
        activity = null;
    }
    private int ownActive(NotificationManager manager, String first, String second) {
        int count = 0;
        for (StatusBarNotification item : manager.getActiveNotifications()) {
            String tag = item.getTag();
            if (tag != null && tag.startsWith("fc-budget-")) {
                assertTrue("UNRELATED_BUDGET_NOTICE_REFUSE_CLEAR", tag.equals(first) || tag.equals(second)); count++;
            }
        }
        return count;
    }
    private void expectActive(NotificationManager manager, String first, String second, int expected) throws Exception {
        for (int n = 0; n < 50; n++) {
            if (ownActive(manager, first, second) == expected) return;
            Thread.sleep(100);
        }
        fail("NATIVE_ACTIVE_COUNT_" + phase);
    }
    @Test(timeout=720000) public void realNativeAlertsWithHumanPermission() throws Exception {
        assumeTrue("Opt-in manual obligatorio", "true".equals(InstrumentationRegistry.getArguments().getString("manualNotificationReview")));
        String event = InstrumentationRegistry.getArguments().getString("eventId", "");
        assertTrue("SYNTHETIC_EVENT_UUID_REQUIRED", event.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"));
        String secondEvent = UUID.randomUUID().toString(), firstKey = hash(event), secondKey = hash(secondEvent);
        String firstTag = "fc-budget-" + firstKey, secondTag = "fc-budget-" + secondKey;
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        SharedPreferences preferences = context.getSharedPreferences("budget-alert-events", Context.MODE_PRIVATE);
        assertFalse("EVENT_ALREADY_EXISTS_REFUSE_TEST", preferences.contains(firstKey));
        assertFalse("SECOND_EVENT_ALREADY_EXISTS_REFUSE_TEST", preferences.contains(secondKey));
        assertEquals("EXISTING_BUDGET_NOTICES_REFUSE_TEST", 0, ownActive(manager, firstTag, secondTag));
        int baselineSize = preferences.getAll().size();
        Bundle results = new Bundle();
        results.putBoolean("native_bridge_real", true);
        results.putBoolean("notification_delivery_verified", false);
        results.putBoolean("native_dedupe_verified", false);
        results.putBoolean("denied_permission_verified", false);
        results.putBoolean("own_cleanup_verified", false);
        try {
            launch();
            boolean initialGranted = call("status", empty()).getBoolean("granted");
            results.putBoolean("initial_permission_granted", initialGranted);
            phase = "disabled-before-permission";
            assertFalse("SHOW_WITHOUT_ENABLE", show(event));
            if (!initialGranted) {
                enable(true); assertFalse("SHOW_WITHOUT_PERMISSION", show(event));
                assertFalse("DENIED_EVENT_RESERVED", preferences.contains(firstKey));
                expectActive(manager, firstTag, secondTag, 0);
                results.putBoolean("denied_permission_verified", true);
                phase = "waiting-for-human-permission";
                js("window.__nativeAlertWait();true");
                Bundle waiting = new Bundle(); waiting.putString("native_review_stage", "WAITING_FOR_HUMAN_PERMISSION");
                InstrumentationRegistry.getInstrumentation().sendStatus(2, waiting);
                long deadline = android.os.SystemClock.elapsedRealtime() + 600000;
                String permissionResult = "null";
                while (android.os.SystemClock.elapsedRealtime() < deadline) {
                    permissionResult = js("window.__nativeAlertReview.permissionResult");
                    if (!"null".equals(permissionResult)) break;
                    Thread.sleep(250);
                }
                assertTrue("HUMAN_PERMISSION_RESPONSE_REQUIRED", "\"granted\"".equals(permissionResult) || "\"denied\"".equals(permissionResult));
                if ("\"denied\"".equals(permissionResult)) {
                    results.putBoolean("final_permission_granted", false);
                    assertFalse("DENIED_AFTER_DIALOG_SHOWN", show(event));
                    return; // Evidencia parcial válida; NO afirmar entrega/dedupe.
                }
            }
            results.putBoolean("final_permission_granted", true);
            phase = "native-delivery";
            assertTrue("PERMISSION_NOT_REPORTED_GRANTED", call("status", empty()).getBoolean("granted"));
            if (Build.VERSION.SDK_INT >= 33) assertEquals(PackageManager.PERMISSION_GRANTED, context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS));
            enable(true); assertTrue("FIRST_NATIVE_NOTICE_NOT_SHOWN", show(event));
            expectActive(manager, firstTag, secondTag, 1);
            boolean generic = false;
            for (StatusBarNotification notice : manager.getActiveNotifications()) {
                if (!firstTag.equals(notice.getTag())) continue;
                Notification data = notice.getNotification();
                generic = "FinControl".contentEquals(data.extras.getCharSequence(Notification.EXTRA_TITLE))
                    && "Tienes una alerta de presupuesto. Consúltala en la aplicación.".contentEquals(data.extras.getCharSequence(Notification.EXTRA_TEXT))
                    && data.visibility == Notification.VISIBILITY_PRIVATE;
            }
            assertTrue("NOTICE_NOT_GENERIC_PRIVATE", generic);
            results.putBoolean("notification_delivery_verified", true);
            phase = "native-dedupe-disarm";
            assertFalse("SAME_EVENT_REDELIVERED", show(event)); expectActive(manager, firstTag, secondTag, 1);
            call("disarm", empty()); assertFalse("DISARMED_EVENT_SHOWN", show(secondEvent));
            assertFalse("DISARM_RESERVED_EVENT", preferences.contains(secondKey));
            enable(true); assertFalse("REOPEN_REDELIVERED", show(event));
            assertEquals("REFUSE_DISABLE_UNRELATED", 1, ownActive(manager, firstTag, secondTag));
            enable(false); expectActive(manager, firstTag, secondTag, 0);
            assertFalse("DISABLED_EVENT_SHOWN", show(secondEvent));
            phase = "clear-and-new-instance";
            enable(true); assertTrue("SECOND_SYNTHETIC_NOTICE_NOT_SHOWN", show(secondEvent));
            expectActive(manager, firstTag, secondTag, 1);
            assertEquals("REFUSE_CLEAR_UNRELATED", 1, ownActive(manager, firstTag, secondTag));
            call("clear", empty()); expectActive(manager, firstTag, secondTag, 0);
            assertTrue("FIRST_DEDUPE_NOT_DURABLE", preferences.getBoolean(firstKey, false));
            assertTrue("SECOND_DEDUPE_NOT_DURABLE", preferences.getBoolean(secondKey, false));
            finish(); launch(); enable(true);
            assertFalse("NEW_INSTANCE_REDELIVERED_FIRST", show(event));
            assertFalse("NEW_INSTANCE_REDELIVERED_SECOND", show(secondEvent));
            expectActive(manager, firstTag, secondTag, 0);
            results.putBoolean("native_dedupe_verified", true);
            js("window.__nativeAlertFinish();true");
        } finally {
            try {
                // Solo fixtures exactos nuevos de este ensayo. Nunca preferencias/cuenta/sesión.
                manager.cancel(firstTag, 0); manager.cancel(secondTag, 0);
                SharedPreferences.Editor editor = preferences.edit();
                if (preferences.contains(firstKey)) {
                    assertTrue("UNEXPECTED_OWN_MARKER_TYPE", preferences.getBoolean(firstKey, false)); editor.remove(firstKey);
                }
                if (preferences.contains(secondKey)) {
                    assertTrue("UNEXPECTED_SECOND_MARKER_TYPE", preferences.getBoolean(secondKey, false)); editor.remove(secondKey);
                }
                assertTrue("OWN_MARKER_CLEANUP_FAILED", editor.commit());
                assertEquals("UNRELATED_MARKERS_CHANGED", baselineSize, preferences.getAll().size());
                results.putBoolean("own_cleanup_verified", true);
            } finally {
                InstrumentationRegistry.getInstrumentation().addResults(results);
                finish();
            }
        }
    }
}
