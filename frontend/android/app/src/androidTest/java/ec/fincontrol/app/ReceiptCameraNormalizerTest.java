package ec.fincontrol.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import androidx.exifinterface.media.ExifInterface;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.UUID;
import org.junit.Before;
import org.junit.After;
import org.junit.Test;
import static org.junit.Assert.*;

/** Decoder/compressor Android reales con fixtures internos. Sin cámara, sesión o red. */
public class ReceiptCameraNormalizerTest {
    /** Inspección independiente: AndroidX sintetiza ORIENTATION=0 al leer un
     * JPEG sin ese atributo. Verificar ausencia de segmentos, no ese valor virtual.
     */
    private static void assertNoPrivateMetadata(byte[] jpeg) {
        assertTrue(jpeg.length >= 4 && (jpeg[0] & 255) == 255 && (jpeg[1] & 255) == 216);
        int offset = 2;
        while (offset + 3 < jpeg.length) {
            assertEquals(255, jpeg[offset++] & 255);
            while (offset < jpeg.length && (jpeg[offset] & 255) == 255) offset++;
            assertTrue(offset < jpeg.length);
            int marker = jpeg[offset++] & 255;
            if (marker == 0xda || marker == 0xd9) return; // Antes de datos comprimidos.
            assertFalse("EXIF/XMP/ICC/IPTC/comment in normalized JPEG",
                marker == 0xe1 || marker == 0xe2 || marker == 0xed || marker == 0xfe);
            assertTrue(offset + 2 <= jpeg.length);
            int length = ((jpeg[offset] & 255) << 8) | (jpeg[offset + 1] & 255);
            assertTrue(length >= 2 && offset + length <= jpeg.length);
            offset += length;
        }
        fail("NORMALIZED_JPEG_MISSING_SCAN");
    }
    private File syntheticCache;
    @Before public void isolatedSyntheticDirectory() throws Exception {
        syntheticCache = new File(InstrumentationRegistry.getInstrumentation().getTargetContext()
            .getCacheDir(), "normalizer-test-" + UUID.randomUUID());
        assertTrue(syntheticCache.mkdir());
    }
    @After public void removeOnlyOwnedSyntheticDirectory() throws Exception {
        if (syntheticCache == null) return;
        ReceiptCameraFiles files = new ReceiptCameraFiles(syntheticCache);
        for (File file : files.files()) files.remove(file);
        File root = new File(syntheticCache, "receipt-camera");
        Files.delete(new File(root, ".fincontrol-camera-owner").toPath());
        Files.delete(root.toPath());
        Files.delete(syntheticCache.toPath());
    }
    @Test public void highResolutionJpegIsSampledAndCompressedWithNoMetadata() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(syntheticCache);
        File file = files.create();
        byte[] result = null;
        try {
            try (InputStream source = InstrumentationRegistry.getInstrumentation().getContext()
                    .getAssets().open("camera-108mp.jpg"); FileOutputStream output = new FileOutputStream(file)) {
                byte[] buffer = new byte[8192];
                try { int count; while ((count = source.read(buffer)) != -1) output.write(buffer, 0, count); }
                finally { Arrays.fill(buffer, (byte) 0); }
            }
            try (FileInputStream source = files.openSource(file)) { result = ReceiptCameraNormalizer.normalize(source); }
            assertTrue(result.length > 0 && result.length <= ReceiptCameraFiles.MAX_BYTES);
            BitmapFactory.Options bounds = new BitmapFactory.Options(); bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(result, 0, result.length, bounds);
            assertTrue(bounds.outWidth > 0 && bounds.outWidth <= 2048);
            assertTrue(bounds.outHeight > 0 && bounds.outHeight <= 2048);
            assertEquals("image/jpeg", bounds.outMimeType);
            // El resultado ya está orientado y no conserva EXIF GPS.
            ExifInterface exif = new ExifInterface(new java.io.ByteArrayInputStream(result));
            assertNull(exif.getAttribute(ExifInterface.TAG_GPS_LATITUDE));
            assertNoPrivateMetadata(result);
        } finally {
            if (result != null) Arrays.fill(result, (byte) 0);
            files.remove(file);
        }
    }
    @Test public void oversizedByteSourceIsReducedAndExifRotationIsApplied() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(syntheticCache);
        File file = files.create();
        Bitmap bitmap = Bitmap.createBitmap(640, 480, Bitmap.Config.ARGB_8888);
        byte[] result = null;
        try {
            bitmap.eraseColor(Color.WHITE);
            try (FileOutputStream output = new FileOutputStream(file)) { assertTrue(bitmap.compress(Bitmap.CompressFormat.JPEG,90,output)); }
            ExifInterface exif = new ExifInterface(file.getAbsolutePath());
            exif.setAttribute(ExifInterface.TAG_ORIENTATION, Integer.toString(ExifInterface.ORIENTATION_ROTATE_90));
            exif.setAttribute(ExifInterface.TAG_GPS_LATITUDE, "0/1,0/1,0/1");
            exif.saveAttributes();
            // JPEG permite bytes posteriores a EOI; el original supera5MiB sin reservar imagen gigante.
            try (java.io.RandomAccessFile padded = new java.io.RandomAccessFile(file,"rw")) {
                padded.setLength(ReceiptCameraFiles.MAX_BYTES + 1024L);
            }
            try (FileInputStream source = files.openSource(file)) { result = ReceiptCameraNormalizer.normalize(source); }
            ReceiptCameraFiles.dimensions(result);
            BitmapFactory.Options bounds = new BitmapFactory.Options(); bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(result, 0, result.length, bounds);
            assertEquals(480,bounds.outWidth); assertEquals(640,bounds.outHeight);
            ExifInterface cleared = new ExifInterface(new java.io.ByteArrayInputStream(result));
            assertNull(cleared.getAttribute(ExifInterface.TAG_GPS_LATITUDE));
            assertNoPrivateMetadata(result);
        } finally {
            bitmap.recycle(); if (result != null) Arrays.fill(result,(byte)0); files.remove(file);
        }
    }
    @Test public void malformedJpegFailsAndOwnedTemporaryCanBeRemoved() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(syntheticCache);
        File file = files.create();
        try {
            Files.write(file.toPath(),new byte[] {(byte)255,(byte)216,1,2,3});
            try (FileInputStream source = files.openSource(file)) {
                try { ReceiptCameraNormalizer.normalize(source); fail("CORRUPT_ACCEPTED"); }
                catch (java.io.IOException expected) { /* Sin devolver bytes. */ }
            }
        } finally { files.remove(file); }
        assertFalse(file.exists());
    }
}
