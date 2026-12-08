package ec.fincontrol.app;

import java.io.File;
import java.io.RandomAccessFile;
import java.nio.file.Files;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import static org.junit.Assert.*;

/** JVM real: archivos/política, no cámara, FileProvider, grants ni decoder Android. */
public class ReceiptCameraFilesTest {
    @Rule public TemporaryFolder temporary = new TemporaryFolder();
    private static byte[] jpeg(int width, int height) {
        return new byte[] { (byte) 255, (byte) 216, (byte) 255, (byte) 192, 0, 8, 8,
            (byte) (height >> 8), (byte) height, (byte) (width >> 8), (byte) width, 1 };
    }
    @Test public void ownCaptureIsExclusiveBoundedAndRemovedWithoutTouchingNeighbors() throws Exception {
        File cache = temporary.newFolder("cache");
        ReceiptCameraFiles files = new ReceiptCameraFiles(cache);
        File file = files.create();
        try { files.create(); fail("SECOND_CAPTURE"); } catch (java.io.IOException expected) { /* Ocupado. */ }
        byte[] header = jpeg(100, 120); Files.write(file.toPath(), header);
        assertArrayEquals(header, files.read(file)); // Cabecera sintética, no prueba decodificar.
        File other = new File(cache, "preserve.jpg"); Files.write(other.toPath(), header);
        try { files.remove(other); fail("UNOWNED_REMOVED"); } catch (java.io.IOException expected) { assertTrue(other.exists()); }
        files.remove(file); assertFalse(file.exists()); assertTrue(other.exists()); assertTrue(files.files().isEmpty());
    }
    @Test public void rejectsEmptyTooLargeTruncatedAndMismatchedContent() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(temporary.newFolder("bounded"));
        File file = files.create();
        try { files.read(file); fail("EMPTY"); } catch (java.io.IOException expected) { /* Rechazado. */ }
        try (RandomAccessFile output = new RandomAccessFile(file, "rw")) { output.setLength(ReceiptCameraFiles.MAX_BYTES + 1L); }
        try { files.read(file); fail("TOO_LARGE"); } catch (java.io.IOException expected) { /* Antes de leer. */ }
        for (byte[] invalid : new byte[][] { new byte[] { 1, 2, 3 }, jpeg(0, 100), jpeg(6001, 1), jpeg(4000, 4000),
                new byte[] { (byte) 255, (byte) 216, (byte) 255, (byte) 192, 0, 8 } }) {
            Files.write(file.toPath(), invalid);
            try { files.read(file); fail("INVALID_CAPTURE"); } catch (java.io.IOException expected) { /* Conserva hasta retirar. */ }
        }
        files.remove(file);
    }
    @Test public void acceptsBoundaryDimensionsWithoutAllocatingPixels() throws Exception {
        ReceiptCameraFiles.dimensions(jpeg(4000, 3000));
        ReceiptCameraFiles.dimensions(jpeg(6000, 1));
    }
    @Test public void reportsEmptyAndTooLargeDistinctlyWithoutReturningPhotoBytes() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(temporary.newFolder("codes"));
        File file = files.create();
        try { files.read(file); fail("EMPTY_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.EMPTY, expected.reason); }
        try (RandomAccessFile output = new RandomAccessFile(file, "rw")) { output.setLength(ReceiptCameraFiles.MAX_BYTES + 1L); }
        try { files.read(file); fail("LARGE_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.TOO_LARGE, expected.reason); }
        files.remove(file);
    }
    @Test public void distinguishesFormatMalformedHeaderAndResolutionOverLimit() throws Exception {
        try { ReceiptCameraFiles.dimensions(new byte[] { (byte) 137, 80, 78, 71 }); fail("PNG_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.FORMAT, expected.reason); }
        try { ReceiptCameraFiles.dimensions(new byte[] { (byte) 255, (byte) 216 }); fail("TRUNCATED_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.INVALID_IMAGE, expected.reason); }
        try { ReceiptCameraFiles.dimensions(jpeg(4208, 3120)); fail("13MP_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.DIMENSIONS, expected.reason); }
        try { ReceiptCameraFiles.dimensions(jpeg(0, 120)); fail("ZERO_ACCEPTED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.INVALID_IMAGE, expected.reason); }
    }
    @Test public void unknownDirectoryAndForeignEntriesAreNeverDeleted() throws Exception {
        File cache = temporary.newFolder("unknown");
        File root = new File(cache, "receipt-camera"); assertTrue(root.mkdir());
        File original = new File(root, "personal.jpg"); Files.write(original.toPath(), jpeg(10, 10));
        try { new ReceiptCameraFiles(cache); fail("ADOPTED_UNKNOWN"); } catch (java.io.IOException expected) { assertTrue(original.exists()); }
        ReceiptCameraFiles files = new ReceiptCameraFiles(temporary.newFolder("owned"));
        File file = files.create();
        File foreign = new File(file.getParentFile(), "do-not-delete.txt"); Files.writeString(foreign.toPath(), "synthetic");
        try { files.files(); fail("FOREIGN_ACCEPTED"); } catch (java.io.IOException expected) { assertTrue(foreign.exists()); }
    }
    @Test public void sourceAllowsLargeJpegForSamplingButNeverLoadsItAsBridgePayload() throws Exception {
        ReceiptCameraFiles files = new ReceiptCameraFiles(temporary.newFolder("large-source"));
        File file = files.create();
        try (RandomAccessFile output = new RandomAccessFile(file, "rw")) {
            output.write(jpeg(12000,9000)); output.setLength(ReceiptCameraFiles.MAX_BYTES + 1L);
        }
        try (java.io.FileInputStream source = files.openSource(file)) {
            assertEquals(255, source.read()); assertEquals(216, source.read());
        }
        try { files.read(file); fail("LARGE_SOURCE_SENT_RAW"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.TOO_LARGE, expected.reason); }
        try (RandomAccessFile output = new RandomAccessFile(file, "rw")) { output.setLength(ReceiptCameraFiles.MAX_SOURCE_BYTES + 1); }
        try { files.openSource(file); fail("SOURCE_LIMIT_IGNORED"); }
        catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.TOO_LARGE, expected.reason); }
        files.remove(file); assertFalse(file.exists());
    }
}
