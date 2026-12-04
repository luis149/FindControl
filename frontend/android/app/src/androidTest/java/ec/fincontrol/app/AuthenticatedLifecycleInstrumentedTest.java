package ec.fincontrol.app;

import android.content.Intent;
import android.graphics.Bitmap;
import android.view.MotionEvent;
import android.view.KeyEvent;
import android.os.SystemClock;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Cuenta sintética aislada; IPC privado solo enumera fases, nunca credenciales. */
@RunWith(AndroidJUnit4.class)
public class AuthenticatedLifecycleInstrumentedTest {
    private String js(MainActivity activity, String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        String[] result = {""};
        activity.runOnUiThread(() ->
            activity.getBridge().getWebView().evaluateJavascript(script, value -> { result[0] = value; done.countDown(); }));
        assertTrue("JS_CALLBACK_TIMEOUT", done.await(3, TimeUnit.SECONDS));
        return result[0];
    }
    private void waitFor(MainActivity activity, String expression, String failure) throws Exception {
        for (int i = 0; i < 100; i++) {
            if ("true".equals(js(activity, expression))) return;
            Thread.sleep(250);
        }
        if ("OFFLINE_ERROR_MISSING".equals(failure)) {
            String state = js(activity, "(function(){const p=document.querySelector('.privacy-screen');" +
                "return p?(p.textContent.includes('Comprobando')?'CHECKING':p.textContent.includes('No pudimos')?'ERROR':'OBSCURED_IDLE'):" +
                "document.querySelector('app-shell')?'PRIVATE_VISIBLE':document.querySelector('app-access')?'ACCESS_VISIBLE':'NO_VIEW';})()");
            fail(failure + "_" + state.replaceAll("[^A-Z_]", ""));
        }
        if ("RETURN_NOT_REVALIDATED".equals(failure)) {
            String state = js(activity, "(function(){if(document.hidden)return 'DOCUMENT_HIDDEN';" +
                "const p=document.querySelector('.privacy-screen');return p?" +
                "(p.textContent.includes('Comprobando')?'CHECKING':p.textContent.includes('No pudimos')?'CONNECTION_ERROR':'OBSCURED_IDLE'):" +
                "document.querySelector('app-access')?'ACCESS_VISIBLE':'OTHER';})()");
            fail(failure + "_" + state.replaceAll("[^A-Z_]", ""));
        }
        fail(failure);
    }
    private void phase(File directory, String name) throws Exception {
        phase(directory, name, 100);
    }
    private void phase(File directory, String name, int attempts) throws Exception {
        Files.writeString(new File(directory, "lifecycle-request").toPath(), name, StandardCharsets.UTF_8);
        File response = new File(directory, "lifecycle-response");
        for (int i = 0; i < attempts; i++) {
            if (response.exists() && name.equals(Files.readString(response.toPath(), StandardCharsets.UTF_8))) return;
            Thread.sleep(200);
        }
        fail("HOST_PHASE_TIMEOUT_" + name);
    }
    private void progress(File directory, String stage) throws Exception {
        Files.writeString(new File(directory, "lifecycle-progress").toPath(), stage, StandardCharsets.UTF_8);
    }
    private void capture(MainActivity activity, String name, String condition) throws Exception {
        waitFor(activity, "(" + condition + ")&&[...document.querySelectorAll('input[type=password]')].every(e=>!e.value)", "UNSAFE_CAPTURE_REFUSED");
        boolean darkHeader = name.equals("home") || name.equals("profile");
        boolean[] lightBackground = {false};
        for (int i = 0; i < 20; i++) {
            InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
                lightBackground[0] = androidx.core.view.WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView())
                    .isAppearanceLightStatusBars());
            if (lightBackground[0] == !darkHeader) break;
            Thread.sleep(100);
        }
        assertEquals("SYSTEM_BAR_CONTRAST_MISMATCH", !darkHeader, lightBackground[0]);
        assertEquals("UNSAFE_CAPTURE_REFUSED", "true", js(activity, condition +
            "&&[...document.querySelectorAll('input[type=password]')].every(e=>!e.value)"));
        Bitmap image = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        assertNotNull("SCREENSHOT_UNAVAILABLE", image);
        File file = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getFilesDir(), "lifecycle-visual-" + name + ".png");
        assertFalse("EXISTING_CAPTURE_REFUSED", file.exists());
        try (FileOutputStream out = new FileOutputStream(file)) {
            assertTrue("SCREENSHOT_WRITE_FAILED", image.compress(Bitmap.CompressFormat.PNG, 100, out));
        } finally { image.recycle(); }
    }
    private void roundTrip(Intent launch) throws Exception {
        var context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        context.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        Thread.sleep(700);
        context.startActivity(launch);
    }
    @Test public void revalidatesDisconnectsRetriesAndRejectsRevokedSession() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        File directory = instrumentation.getTargetContext().getFilesDir();
        File fixture = new File(directory, "lifecycle-fixture.json");
        JSONObject data;
        try { data = new JSONObject(Files.readString(fixture.toPath(), StandardCharsets.UTF_8)); }
        finally { assertTrue("FIXTURE_DELETE_FAILED", !fixture.exists() || fixture.delete()); }
        String email = data.getString("email"), password = data.getString("password");
        assertTrue("NON_SYNTHETIC_FIXTURE", email.matches("mobile-lifecycle-[a-f0-9-]+@example\\.test"));
        Intent launch = new Intent(instrumentation.getTargetContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(launch);
        // Nunca cerrar o reemplazar una sesión habitual para poder continuar.
        waitFor(activity, "!!document.querySelector('app-access,app-reset-password')&&!document.querySelector('app-shell')", "ACCESS_REQUIRED_NO_OWNER_SESSION");
        js(activity, "(function(){if(document.querySelector('app-reset-password')){" +
            "document.querySelector('app-reset-password a[href=\"/acceso\"]').click();}return true;})()");
        waitFor(activity, "!!document.querySelector('app-access #password')&&!document.querySelector('app-shell')", "ACCESS_REQUIRED_NO_OWNER_SESSION");
        String point = js(activity, "(function(){const r=document.getElementById('email').getBoundingClientRect();" +
            "return [r.x+r.width/2,r.y+r.height/2,devicePixelRatio].join(',');})()").replace("\"", "");
        String[] coordinates = point.split(",");
        float scale = Float.parseFloat(coordinates[2]);
        int[] location = new int[2];
        instrumentation.runOnMainSync(() -> activity.getBridge().getWebView().getLocationOnScreen(location));
        float x = location[0] + Float.parseFloat(coordinates[0]) * scale;
        float y = location[1] + Float.parseFloat(coordinates[1]) * scale;
        long down = SystemClock.uptimeMillis();
        MotionEvent press = MotionEvent.obtain(down, down, MotionEvent.ACTION_DOWN, x, y, 0);
        MotionEvent release = MotionEvent.obtain(down, down + 80, MotionEvent.ACTION_UP, x, y, 0);
        try { instrumentation.sendPointerSync(press); instrumentation.sendPointerSync(release); }
        finally { press.recycle(); release.recycle(); }
        waitFor(activity, "document.activeElement?.id==='email'", "EMAIL_FOCUS_MISSING");
        boolean[] keyboard = {false};
        for (int i = 0; i < 40 && !keyboard[0]; i++) {
            instrumentation.runOnMainSync(() -> {
                var insets = androidx.core.view.ViewCompat.getRootWindowInsets(activity.getBridge().getWebView());
                keyboard[0] = insets != null && insets.isVisible(androidx.core.view.WindowInsetsCompat.Type.ime());
            });
            Thread.sleep(100);
        }
        assertTrue("NATIVE_KEYBOARD_NOT_VISIBLE", keyboard[0]);
        capture(activity, "keyboard", "!!document.querySelector('app-access')&&[...document.querySelectorAll('input')].every(e=>!e.value)");
        instrumentation.sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
        Thread.sleep(300);
        // Una credencial incorrecta del usuario de ensayo; nunca datos del propietario.
        js(activity, "(function(){for(const [id,value] of [['email'," + JSONObject.quote(email) +
            "],['password','synthetic-wrong-password-not-owner']]){const e=document.getElementById(id);" +
            "Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);" +
            "e.dispatchEvent(new Event('input',{bubbles:true}));}" +
            "document.querySelector('app-access button[type=submit]').click();return true;})()");
        waitFor(activity, "(document.getElementById('access-feedback')?.textContent||'').includes('No fue posible')", "INVALID_LOGIN_ERROR_MISSING");
        capture(activity, "login-error", "!!document.querySelector('app-access')&&document.getElementById('email').value===" + JSONObject.quote(email));
        js(activity, "(function(){for(const [id,value] of [['email'," + JSONObject.quote(email) +
            "],['password'," + JSONObject.quote(password) + "]]){const e=document.getElementById(id);" +
            "Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);" +
            "e.dispatchEvent(new Event('input',{bubbles:true}));}" +
            "document.querySelector('app-access button[type=submit]').click();return true;})()");
        waitFor(activity, "!!document.querySelector('app-shell .tabs')", "SYNTHETIC_LOGIN_FAILED");
        capture(activity, "home", "!!document.querySelector('app-shell')&&!document.querySelector('app-shell h3')");
        js(activity, "Array.from(document.querySelectorAll('app-shell .tabs button')).find(b=>b.textContent.includes('Perfil')).click();true");
        waitFor(activity, "!!document.querySelector('app-shell h3')", "PROFILE_NOT_LOADED");
        capture(activity, "profile", "document.querySelector('app-shell h3')?.textContent==='Ensayo separado ciclo de vida'&&" +
            "document.querySelector('app-shell main')?.textContent.includes(" + JSONObject.quote(email) + ")");
        phase(directory, "signed-in");
        boolean coordinated = "true".equals(InstrumentationRegistry.getArguments().getString("coordinatedExpiry"));
        if (coordinated) {
            // La misma instrumentación y proceso sobreviven en segundo plano.
            // El propietario abre la app y el operador confirma solo después del TTL.
            instrumentation.getTargetContext().startActivity(new Intent(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            progress(directory, "waiting-human-return-after-access-expiry");
            phase(directory, "await-human-return", 10500); // Máximo35min; no desbloqueo automático.
        } else if ("true".equals(InstrumentationRegistry.getArguments().getString("realAccessExpiry"))) {
            // Espera real mayor a TTL15min. Solo esta ventana permanece encendida;
            // no cambiar reloj, credenciales, ajustes del dispositivo ni TTL del servidor.
            instrumentation.runOnMainSync(() -> activity.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            progress(directory, "waiting-real-access-expiry");
            try {
                boolean control = "true".equals(InstrumentationRegistry.getArguments().getString("screenReturnControl"));
                Thread.sleep(control ? 2000 : TimeUnit.MINUTES.toMillis(16));
                progress(directory, "access-wait-completed");
                // Reproducir interacción humana inocua antes de quitar KEEP_SCREEN_ON.
                // Sin ella, el timeout de pantalla ya vencido puede bloquear el equipo
                // inmediatamente al quitar el flag, antes del HOME/retorno del ensayo.
                int[] top = new int[2];
                instrumentation.runOnMainSync(() -> activity.getBridge().getWebView().getLocationOnScreen(top));
                String titlePoint = js(activity, "(function(){const r=document.getElementById('section-title').getBoundingClientRect();" +
                    "return [r.x+r.width/2,r.y+r.height/2,devicePixelRatio].join(',');})()").replace("\"", "");
                String[] titleCoordinates = titlePoint.split(",");
                float titleScale = Float.parseFloat(titleCoordinates[2]);
                float headerX = top[0] + Float.parseFloat(titleCoordinates[0]) * titleScale;
                float headerY = top[1] + Float.parseFloat(titleCoordinates[1]) * titleScale;
                long touchTime = SystemClock.uptimeMillis();
                MotionEvent headerDown = MotionEvent.obtain(touchTime, touchTime, MotionEvent.ACTION_DOWN, headerX, headerY, 0);
                MotionEvent headerUp = MotionEvent.obtain(touchTime, touchTime + 80, MotionEvent.ACTION_UP, headerX, headerY, 0);
                try { instrumentation.sendPointerSync(headerDown); instrumentation.sendPointerSync(headerUp); }
                finally { headerDown.recycle(); headerUp.recycle(); }
                progress(directory, "access-wait-safe-interaction-completed");
            }
            finally {
                instrumentation.runOnMainSync(() -> activity.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            }
        }
        if (!coordinated) roundTrip(launch);
        waitFor(activity, "!document.querySelector('ion-router-outlet').hidden&&!document.querySelector('.privacy-screen')", "RETURN_NOT_REVALIDATED");
        assertEquals("PROFILE_NOT_CLEARED_ON_BACKGROUND", "false", js(activity, "!!document.querySelector('app-shell h3')"));
        js(activity, "Array.from(document.querySelectorAll('app-shell button')).find(b=>b.textContent.includes('Actualizar perfil')).click();true");
        waitFor(activity, "!!document.querySelector('app-shell h3')", "PROFILE_RELOAD_FAILED");
        phase(directory, "offline");
        progress(directory, "offline-before-roundtrip");
        roundTrip(launch);
        progress(directory, "offline-after-roundtrip");
        waitFor(activity, "(document.querySelector('.privacy-screen')?.textContent||'').includes('No pudimos comprobar')", "OFFLINE_ERROR_MISSING");
        progress(directory, "offline-error-visible");
        assertEquals("PRIVATE_OUTLET_EXPOSED_OFFLINE", "true", js(activity,
            "document.querySelector('ion-router-outlet').hidden&&document.querySelector('ion-router-outlet').hasAttribute('inert')&&!document.querySelector('app-shell h3')"));
        capture(activity, "offline", "document.querySelector('ion-router-outlet').hidden&&!document.querySelector('app-shell h3')&&!!document.querySelector('.privacy-screen')");
        phase(directory, "online");
        js(activity, "document.querySelector('.privacy-screen button').click();true");
        waitFor(activity, "!document.querySelector('ion-router-outlet').hidden&&!document.querySelector('.privacy-screen')", "RETRY_DID_NOT_RECOVER");
        phase(directory, "revoke");
        roundTrip(launch);
        waitFor(activity, "!!document.querySelector('app-access #password')&&!document.querySelector('ion-router-outlet').hidden", "REVOKED_SESSION_NOT_REJECTED");
        assertEquals("OLD_PROFILE_VISIBLE", "false", js(activity, "!!document.querySelector('app-shell h3')"));
        phase(directory, "done");
    }
}
