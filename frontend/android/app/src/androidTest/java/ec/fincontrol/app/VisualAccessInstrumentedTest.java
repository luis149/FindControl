package ec.fincontrol.app;

import android.content.Intent;
import android.graphics.Bitmap;
import androidx.core.view.WindowCompat;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Capturas reales exclusivamente de formularios vacíos, nunca perfil o credenciales. */
@RunWith(AndroidJUnit4.class)
public class VisualAccessInstrumentedTest {
    private String js(MainActivity activity, String script) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        String[] value = {""};
        activity.runOnUiThread(() -> activity.getBridge().getWebView()
            .evaluateJavascript(script, result -> { value[0] = result; done.countDown(); }));
        assertTrue("JS_TIMEOUT", done.await(3, TimeUnit.SECONDS));
        return value[0];
    }
    private void waitFor(MainActivity activity, String script) throws Exception {
        for (int i = 0; i < 60; i++) {
            if ("true".equals(js(activity, script))) return;
            Thread.sleep(250);
        }
        fail("EMPTY_PUBLIC_SCREEN_REQUIRED");
    }
    private void capture(MainActivity activity, String name) throws Exception {
        boolean[] darkIcons = {false};
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() ->
            darkIcons[0] = WindowCompat.getInsetsController(activity.getWindow(), activity.getWindow().getDecorView())
                .isAppearanceLightStatusBars());
        assertTrue("DARK_STATUS_ICONS_REQUIRED_ON_LIGHT_BACKGROUND", darkIcons[0]);
        assertEquals("PRIVATE_OR_FILLED_SCREEN_REFUSED", "true", js(activity,
            "!!document.querySelector('app-access,app-reset-password')&&!document.querySelector('app-shell')&&" +
            "[...document.querySelectorAll('input')].every(e=>!e.value)&&!document.querySelector('.privacy-screen')"));
        Thread.sleep(400);
        Bitmap image = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        assertNotNull("SCREENSHOT_UNAVAILABLE", image);
        File file = new File(activity.getFilesDir(), "visual-access-" + name + ".png");
        assertFalse("EXISTING_CAPTURE_REFUSED", file.exists());
        try (FileOutputStream out = new FileOutputStream(file)) {
            assertTrue("SCREENSHOT_WRITE_FAILED", image.compress(Bitmap.CompressFormat.PNG, 100, out));
        } finally { image.recycle(); }
    }
    @Test public void capturesFourEmptyPublicScreens() throws Exception {
        var instrumentation = InstrumentationRegistry.getInstrumentation();
        Intent launch = new Intent(instrumentation.getTargetContext(), MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        MainActivity activity = (MainActivity) instrumentation.startActivitySync(launch);
        waitFor(activity, "!!document.querySelector('app-access,app-reset-password')&&!document.querySelector('app-shell')");
        instrumentation.runOnMainSync(() -> activity.getBridge().getWebView().evaluateJavascript("location.href='/acceso'", null));
        waitFor(activity, "!!document.querySelector('app-access #password')&&!document.getElementById('name')");
        capture(activity, "login");
        js(activity, "Array.from(document.querySelectorAll('app-access button')).find(b=>b.textContent.includes('Crear una cuenta')).click();true");
        waitFor(activity, "!!document.getElementById('name')");
        capture(activity, "register");
        js(activity, "Array.from(document.querySelectorAll('app-access button')).find(b=>b.textContent.includes('Volver al inicio')).click();true");
        waitFor(activity, "!document.getElementById('name')");
        js(activity, "Array.from(document.querySelectorAll('app-access button')).find(b=>b.textContent.includes('Olvidé')).click();true");
        waitFor(activity, "!!document.querySelector('a[href=\"/reset-password\"]')");
        capture(activity, "recovery");
        js(activity, "document.querySelector('a[href=\"/reset-password\"]').click();true");
        waitFor(activity, "!!document.getElementById('reset-link')");
        capture(activity, "reset");
    }
}
