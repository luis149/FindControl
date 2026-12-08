package ec.fincontrol.ocrtrial;

import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import androidx.test.core.app.ActivityScenario;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import io.capawesome.capacitorjs.plugins.mlkit.textrecognition.TextRecognitionPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;

/** Plugin publicado + Capacitor9 + MLKit en Android real. No recorrido Angular/API.
 * No imprime ni guarda el texto OCR, solo señales y métricas del ejemplo ficticio.
 */
public class NativeOcrTest {
    private static final String PHOTO_HASH = "93b525e2064408fa242998229c3b73807566891ab9b5d9af2b3ba6f3dbcbc7c3";
    private static final String PRINT_HASH = "719650f62a54a8c345f9d6fc3ef2d804165da9648408f2eaee5b5155e3197dfb";

    private static String sha(byte[] bytes) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
        StringBuilder out = new StringBuilder();
        for (byte value : digest) out.append(String.format(java.util.Locale.ROOT, "%02x", value & 255));
        return out.toString();
    }
    private static File fixture(String name, String expected) throws Exception {
        byte[] bytes;
        try (InputStream input = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open(name)) {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            try {
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                bytes = output.toByteArray();
            } finally { Arrays.fill(buffer, (byte) 0); }
        }
        assertEquals("FIXTURE_HASH_CHANGED", expected, sha(bytes));
        File result = privateFile(name);
        try { Files.write(result.toPath(), bytes); }
        catch (Exception error) { Files.deleteIfExists(result.toPath()); throw error; }
        finally { Arrays.fill(bytes, (byte) 0); }
        return result;
    }
    private static File privateFile(String name) throws Exception {
        File result = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir(), name);
        assertTrue("PRIVATE_FIXTURE_ALREADY_EXISTS", result.createNewFile());
        return result; // Solo asignar al llamador si fue creado por este test.
    }
    private static JSONObject recognize(ActivityScenario<TrialActivity> scenario, File file, String name) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        AtomicReference<JSObject> output = new AtomicReference<>();
        AtomicReference<String> failed = new AtomicReference<>();
        long start = android.os.SystemClock.elapsedRealtime();
        scenario.onActivity(activity -> {
            try {
                TextRecognitionPlugin plugin = (TextRecognitionPlugin) activity.getBridge()
                    .getPlugin("TextRecognition").getInstance();
                JSObject options = new JSObject();
                options.put("path", Uri.fromFile(file).toString()); options.put("script", "LATIN");
                PluginCall call = new PluginCall(null, "TextRecognition", "fixed-test", "processImage", options) {
                    @Override public void resolve(JSObject value) { output.set(value); done.countDown(); }
                    @Override public void resolve() { failed.set("EMPTY_PLUGIN_RESULT"); done.countDown(); }
                    @Override public void reject(String message) { failed.set("PLUGIN_REJECTED"); done.countDown(); }
                    @Override public void reject(String message, Exception exception) { failed.set("PLUGIN_REJECTED"); done.countDown(); }
                };
                plugin.processImage(call);
            } catch (Exception error) { failed.set("PLUGIN_INVOCATION_FAILED"); done.countDown(); }
        });
        JSONObject report = new JSONObject();
        report.put("name", name);
        boolean finished = done.await(25, TimeUnit.SECONDS);
        report.put("elapsedMs", android.os.SystemClock.elapsedRealtime() - start);
        report.put("completed", finished && failed.get() == null && output.get() != null);
        report.put("rejected", finished && failed.get() != null);
        String text = output.get() == null ? "" : output.get().optString("text", "");
        report.put("recognizedCharacters", text.codePointCount(0, text.length()));
        report.put("merchantExact", Pattern.compile("\\btienda\\s+alfa\\b", Pattern.CASE_INSENSITIVE).matcher(text).find());
        report.put("dateExact", text.contains(name.equals("printed") ? "2026-12-04" : "2026-12-07"));
        report.put("amountExact", Pattern.compile("\\b20[.,]05\\b").matcher(text).find());
        report.put("usdPresent", Pattern.compile("\\bUSD\\b", Pattern.CASE_INSENSITIVE).matcher(text).find());
        report.put("commerceLabel", Pattern.compile("\\bCOMERCIO\\b", Pattern.CASE_INSENSITIVE).matcher(text).find());
        report.put("dateLabel", Pattern.compile("\\bFECHA\\b", Pattern.CASE_INSENSITIVE).matcher(text).find());
        report.put("totalLabel", Pattern.compile("\\bTOTAL\\b", Pattern.CASE_INSENSITIVE).matcher(text).find());
        return report;
    }
    @Test public void fixedPhotosAndNegativeControls() throws Exception {
        JSONArray results = new JSONArray();
        File photo = null, printed = null, blank = null, corrupt = null;
        boolean cleanup = false;
        try (ActivityScenario<TrialActivity> scenario = ActivityScenario.launch(TrialActivity.class)) {
            photo = fixture("handwritten.jpg", PHOTO_HASH);
            printed = fixture("printed.jpg", PRINT_HASH);
            results.put(recognize(scenario, photo, "handwritten"));
            results.put(recognize(scenario, printed, "printed"));
            blank = privateFile("blank-test.jpg");
            Bitmap bitmap = Bitmap.createBitmap(640, 480, Bitmap.Config.ARGB_8888);
            try (FileOutputStream output = new FileOutputStream(blank)) {
                bitmap.eraseColor(Color.WHITE);
                assertTrue(bitmap.compress(Bitmap.CompressFormat.JPEG, 90, output));
            } finally { bitmap.recycle(); }
            results.put(recognize(scenario, blank, "blank"));
            corrupt = privateFile("corrupt-test.jpg");
            Files.write(corrupt.toPath(), new byte[] {1, 2, 3});
            results.put(recognize(scenario, corrupt, "corrupt"));
            assertEquals(PHOTO_HASH, sha(Files.readAllBytes(photo.toPath())));
            assertEquals(PRINT_HASH, sha(Files.readAllBytes(printed.toPath())));
        } finally {
            cleanup = true;
            for (File file : new File[] {photo, printed, blank, corrupt}) {
                if (file != null && file.exists() && !file.delete()) cleanup = false;
            }
            JSONObject report = new JSONObject();
            report.put("results", results); report.put("cleanup", cleanup);
            report.put("rawTextSaved", false); report.put("financialApiUsed", false);
            android.os.Bundle status = new android.os.Bundle();
            status.putString("fincontrol_mlkit_report", report.toString());
            InstrumentationRegistry.getInstrumentation().sendStatus(2, status);
        }
        assertTrue("OWNED_FIXTURE_CLEANUP_FAILED", cleanup);
        assertEquals("INCOMPLETE_PROBES", 4, results.length());
        for (int index = 0; index < 2; index++) {
            JSONObject row = results.getJSONObject(index);
            assertTrue("LEGIBLE_PHOTO_NOT_RECOGNIZED", row.getBoolean("completed")
                && row.getBoolean("merchantExact") && row.getBoolean("dateExact")
                && row.getBoolean("amountExact") && row.getBoolean("usdPresent"));
        }
        assertEquals(0, results.getJSONObject(2).getInt("recognizedCharacters"));
        assertTrue(results.getJSONObject(3).getBoolean("rejected"));
    }
}
