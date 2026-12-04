package ec.fincontrol.app;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import static org.junit.Assert.*;

/** JVM real para política y archivos; no prueba SAF/FileProvider/chooser Android. */
public class CsvExportFilesTest {
    @Rule public TemporaryFolder temporary = new TemporaryFolder();
    @Test public void validatesUtf8HeaderAndPreservesBytes() throws Exception {
        String csv = CsvExportFiles.HEADER + "\"á,🌿\"\r\n";
        assertArrayEquals(csv.getBytes(StandardCharsets.UTF_8), CsvExportFiles.bytes(csv));
        assertArrayEquals(CsvExportFiles.HEADER.getBytes(StandardCharsets.UTF_8), CsvExportFiles.bytes(CsvExportFiles.HEADER));
    }
    @Test public void rejectsMalformedOrUnboundedContent() throws Exception {
        for (String csv : new String[] { "", "csv", CsvExportFiles.HEADER + "\0\r\n", CsvExportFiles.HEADER + "\ud800\r\n",
                CsvExportFiles.HEADER + "🌿".repeat(1400000) + "\r\n" }) {
            try { CsvExportFiles.bytes(csv); fail("INVALID_CSV_ACCEPTED"); } catch (IOException expected) { /* Denegación. */ }
        }
    }
    @Test public void cacheIsExclusiveLimitedAndExactRemovalDoesNotTouchNeighbors() throws Exception {
        File cache = temporary.newFolder("cache");
        CsvExportFiles files = new CsvExportFiles(cache);
        byte[] bytes = CsvExportFiles.bytes(CsvExportFiles.HEADER);
        File first = files.create(bytes), second = files.create(bytes), third = files.create(bytes);
        assertEquals(3, files.files().size());
        try { files.create(bytes); fail("CAPACITY_NOT_ENFORCED"); } catch (IOException expected) { /* No cuarto. */ }
        files.remove(second);
        assertTrue(first.exists()); assertTrue(third.exists()); assertFalse(second.exists());
        File outside = new File(cache, "outside.csv"); Files.write(outside.toPath(), bytes);
        try { files.remove(outside); fail("UNOWNED_DELETED"); } catch (IOException expected) { assertTrue(outside.exists()); }
    }
    @Test public void refusesUnknownDirectoryAndForeignEntryWithoutDeletingIt() throws Exception {
        File cache = temporary.newFolder("unowned");
        Files.createDirectory(new File(cache, "csv-exports").toPath());
        try { new CsvExportFiles(cache); fail("ADOPTED_UNOWNED_DIRECTORY"); } catch (IOException expected) { /* No marcador. */ }
        CsvExportFiles files = new CsvExportFiles(temporary.newFolder("owned"));
        File first = files.create(CsvExportFiles.bytes(CsvExportFiles.HEADER));
        File foreign = new File(first.getParentFile(), "do-not-delete.txt");
        Files.write(foreign.toPath(), "synthetic".getBytes(StandardCharsets.UTF_8));
        try { files.files(); fail("FOREIGN_ENTRY_ACCEPTED"); } catch (IOException expected) { assertTrue(foreign.exists()); }
    }
    @Test public void expiryIsBoundedAndFutureClockDoesNotRetainFileIndefinitely() throws Exception {
        File file = temporary.newFile("time.csv");
        assertTrue(file.setLastModified(1000000L));
        assertFalse(CsvExportFiles.expired(file, 1000000L + CsvExportFiles.TTL_MS - 1));
        assertTrue(CsvExportFiles.expired(file, 1000000L + CsvExportFiles.TTL_MS));
        assertTrue(CsvExportFiles.expired(file, 999999L));
    }
}
