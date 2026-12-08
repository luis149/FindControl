package ec.fincontrol.app;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/** Política verificable en JVM. No lee rutas aportadas por JavaScript. */
public final class ReceiptCameraFiles {
    public enum Reason { EMPTY, TOO_LARGE, FORMAT, INVALID_IMAGE, DIMENSIONS }
    public static final class Failure extends IOException {
        private static final long serialVersionUID = 1L;
        public final Reason reason;
        public Failure(Reason reason) { super("CAMERA_" + reason.name()); this.reason = reason; }
    }
    public static final int MAX_BYTES = 5 * 1024 * 1024;
    public static final long MAX_SOURCE_BYTES = 48L * 1024 * 1024;
    public static final long TTL_MS = 60_000L;
    private static final String MARKER = ".fincontrol-camera-owner";
    private static final byte[] OWNER = "FinControl receipt camera v1\n".getBytes(StandardCharsets.UTF_8);
    private final File root;
    public ReceiptCameraFiles(File cache) throws IOException {
        root = new File(cache, "receipt-camera");
        if (Files.isSymbolicLink(root.toPath())) throw new IOException("UNSAFE_CAMERA_DIRECTORY");
        if (!root.exists()) {
            Files.createDirectory(root.toPath());
            Files.write(new File(root, MARKER).toPath(), OWNER, StandardOpenOption.CREATE_NEW);
        }
        verify();
    }
    private void verify() throws IOException {
        File marker = new File(root, MARKER);
        if (Files.isSymbolicLink(root.toPath()) || !root.isDirectory()
                || !Files.isRegularFile(marker.toPath(), LinkOption.NOFOLLOW_LINKS)
                || marker.length() != OWNER.length || !Arrays.equals(Files.readAllBytes(marker.toPath()), OWNER)) {
            throw new IOException("UNKNOWN_CAMERA_DIRECTORY");
        }
    }
    private void own(File file) throws IOException {
        verify();
        if (file == null || !file.getName().matches("fc-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\.jpg")
                || !root.getCanonicalFile().equals(file.getParentFile().getCanonicalFile())
                || Files.isSymbolicLink(file.toPath())) throw new IOException("UNOWNED_CAMERA_FILE");
    }
    public synchronized List<File> files() throws IOException {
        verify(); File[] entries = root.listFiles();
        if (entries == null) throw new IOException("CAMERA_DIRECTORY_UNAVAILABLE");
        List<File> result = new ArrayList<>();
        for (File entry : entries) {
            if (entry.getName().equals(MARKER)) continue;
            own(entry);
            if (!entry.isFile()) throw new IOException("UNEXPECTED_CAMERA_ENTRY");
            result.add(entry);
        }
        return result;
    }
    public synchronized File create() throws IOException {
        if (!files().isEmpty()) throw new IOException("CAMERA_CAPACITY");
        File file = new File(root, "fc-" + UUID.randomUUID() + ".jpg");
        if (!file.createNewFile()) throw new IOException("CAMERA_FILE_EXISTS");
        return file;
    }
    public synchronized void remove(File file) throws IOException { own(file); Files.deleteIfExists(file.toPath()); }
    /** Original privado abierto sin cargar todos sus bytes en memoria. */
    public synchronized FileInputStream openSource(File file) throws IOException {
        own(file);
        if (!Files.isRegularFile(file.toPath(), LinkOption.NOFOLLOW_LINKS) || file.length() <= 0) throw new Failure(Reason.EMPTY);
        if (file.length() > MAX_SOURCE_BYTES) throw new Failure(Reason.TOO_LARGE);
        FileInputStream stream = new FileInputStream(file);
        try {
            if (stream.getChannel().size() <= 0) throw new Failure(Reason.EMPTY);
            if (stream.getChannel().size() > MAX_SOURCE_BYTES) throw new Failure(Reason.TOO_LARGE);
            if (stream.read() != 255 || stream.read() != 216) throw new Failure(Reason.FORMAT);
            stream.getChannel().position(0);
            return stream;
        } catch (IOException error) { stream.close(); throw error; }
    }
    public synchronized byte[] read(File file) throws IOException {
        own(file);
        if (!file.isFile() || file.length() <= 0) throw new Failure(Reason.EMPTY);
        if (file.length() > MAX_BYTES) throw new Failure(Reason.TOO_LARGE);
        byte[] buffer = new byte[MAX_BYTES + 1];
        try (InputStream input = Files.newInputStream(file.toPath())) {
            int total = 0, count;
            while (total < buffer.length && (count = input.read(buffer, total, buffer.length - total)) != -1) total += count;
            if (total <= 0) throw new Failure(Reason.EMPTY);
            if (total > MAX_BYTES) throw new Failure(Reason.TOO_LARGE);
            byte[] bytes = Arrays.copyOf(buffer, total);
            try { dimensions(bytes); return bytes; }
            catch (IOException error) { Arrays.fill(bytes, (byte) 0); throw error; }
        } finally { Arrays.fill(buffer, (byte) 0); }
    }
    private static int u16(byte[] b, int i) { return ((b[i] & 255) << 8) | (b[i + 1] & 255); }
    public static void dimensions(byte[] bytes) throws IOException {
        if (bytes.length > MAX_BYTES) throw new Failure(Reason.TOO_LARGE);
        if (bytes.length < 2 || (bytes[0] & 255) != 255 || (bytes[1] & 255) != 216) throw new Failure(Reason.FORMAT);
        int offset = 2;
        while (offset + 3 < bytes.length) {
            if ((bytes[offset++] & 255) != 255) break;
            while (offset < bytes.length && (bytes[offset] & 255) == 255) offset++;
            if (offset >= bytes.length) break;
            int marker = bytes[offset++] & 255;
            if (marker == 0xda || marker == 0xd9 || marker == 0 || offset + 2 > bytes.length) break;
            int length = u16(bytes, offset);
            if (length < 2 || offset + length > bytes.length) break;
            if (marker == 0xc0 || marker == 0xc1 || marker == 0xc2) {
                if (length < 8 || bytes[offset + 2] != 8) break;
                int height = u16(bytes, offset + 3), width = u16(bytes, offset + 5);
                if (height <= 0 || width <= 0) break;
                if (height > 6000 || width > 6000 || (long) height * width > 12_000_000L) throw new Failure(Reason.DIMENSIONS);
                return;
            }
            offset += length;
        }
        throw new Failure(Reason.INVALID_IMAGE);
    }
}
