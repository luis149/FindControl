package ec.fincontrol.app;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.nio.file.LinkOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** Política/archivos propios, probables en JVM sin simular APIs Android. */
public final class CsvExportFiles {
    public static final int MAX_BYTES = 5 * 1024 * 1024;
    public static final int MAX_FILES = 3;
    public static final long TTL_MS = 10 * 60 * 1000L;
    public static final String HEADER = "\"ID\",\"Fecha y hora (ISO 8601)\",\"Tipo\",\"Categoría\",\"Descripción\",\"Monto\",\"Moneda\"\r\n";
    private static final String MARKER = ".fincontrol-csv-owner";
    private static final byte[] OWNER = "FinControl CSV exports v1\n".getBytes(StandardCharsets.UTF_8);
    private final File root;
    public CsvExportFiles(File cache) throws IOException {
        root = new File(cache, "csv-exports");
        if (Files.isSymbolicLink(root.toPath())) throw new IOException("UNSAFE_EXPORT_DIRECTORY");
        if (!root.exists()) {
            Files.createDirectory(root.toPath());
            Files.write(new File(root, MARKER).toPath(), OWNER, StandardOpenOption.CREATE_NEW);
        }
        verifyDirectory();
    }
    private void verifyDirectory() throws IOException {
        File marker = new File(root, MARKER);
        if (Files.isSymbolicLink(root.toPath()) || !root.isDirectory()
                || !Files.isRegularFile(marker.toPath(), LinkOption.NOFOLLOW_LINKS) || marker.length() != OWNER.length
                || !Arrays.equals(Files.readAllBytes(marker.toPath()), OWNER)) {
            throw new IOException("UNKNOWN_EXPORT_DIRECTORY");
        }
    }
    public static byte[] bytes(String csv) throws IOException {
        if (csv == null || csv.length() > MAX_BYTES || !csv.startsWith(HEADER) || !csv.endsWith("\r\n") || csv.indexOf('\0') >= 0) {
            throw new IOException("INVALID_EXPORT");
        }
        ByteBuffer encoded = StandardCharsets.UTF_8.newEncoder().onMalformedInput(CodingErrorAction.REPORT)
            .onUnmappableCharacter(CodingErrorAction.REPORT).encode(CharBuffer.wrap(csv));
        if (encoded.remaining() > MAX_BYTES) throw new IOException("EXPORT_TOO_LARGE");
        byte[] bytes = new byte[encoded.remaining()]; encoded.get(bytes); return bytes;
    }
    private void own(File file) throws IOException {
        verifyDirectory();
        if (file == null || !file.getName().matches("fc-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.csv")
                || !root.getCanonicalFile().equals(file.getParentFile().getCanonicalFile())
                || Files.isSymbolicLink(file.toPath())) throw new IOException("UNOWNED_EXPORT");
    }
    public synchronized List<File> files() throws IOException {
        verifyDirectory();
        File[] entries = root.listFiles();
        if (entries == null) throw new IOException("EXPORT_DIRECTORY_UNAVAILABLE");
        List<File> result = new ArrayList<>();
        for (File file : entries) {
            if (file.getName().equals(MARKER)) continue;
            own(file);
            if (!file.isFile()) throw new IOException("UNEXPECTED_EXPORT_ENTRY");
            result.add(file);
        }
        return result;
    }
    public synchronized File create(byte[] bytes) throws IOException {
        if (bytes == null || bytes.length > MAX_BYTES || files().size() >= MAX_FILES) throw new IOException("EXPORT_CAPACITY");
        File file = new File(root, "fc-" + UUID.randomUUID() + ".csv");
        if (!file.createNewFile()) throw new IOException("EXPORT_ALREADY_EXISTS");
        try (FileOutputStream output = new FileOutputStream(file)) { output.write(bytes); output.getFD().sync(); }
        catch (IOException error) { Files.deleteIfExists(file.toPath()); throw error; }
        return file;
    }
    public synchronized void remove(File file) throws IOException { own(file); Files.deleteIfExists(file.toPath()); }
    public static boolean expired(File file, long now) { return now - file.lastModified() >= TTL_MS || file.lastModified() > now; }
}
