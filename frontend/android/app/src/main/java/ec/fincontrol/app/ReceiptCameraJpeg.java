package ec.fincontrol.app;

import java.io.IOException;
import java.util.Arrays;

/** Solo JPEG recién generado por Bitmap.compress; retira segmentos de metadatos.
 * Consume y borra el buffer recibido incluso ante fallo. No interpreta EXIF.
 */
public final class ReceiptCameraJpeg {
    private ReceiptCameraJpeg() {}
    public static byte[] withoutMetadata(byte[] encoded) throws IOException {
        try {
            ReceiptCameraFiles.dimensions(encoded);
            int read = 2, write = 2;
            while (read + 3 < encoded.length) {
                int start = read;
                if ((encoded[read++] & 255) != 255) throw new IOException("INVALID_ENCODED_JPEG");
                while (read < encoded.length && (encoded[read] & 255) == 255) read++;
                if (read >= encoded.length) throw new IOException("INVALID_ENCODED_JPEG");
                int marker = encoded[read++] & 255;
                if (read + 2 > encoded.length) throw new IOException("INVALID_ENCODED_JPEG");
                int length = ((encoded[read] & 255) << 8) | (encoded[read + 1] & 255);
                if (length < 2 || read + length > encoded.length) throw new IOException("INVALID_ENCODED_JPEG");
                if (marker == 0xda) {
                    int remaining = encoded.length - start;
                    System.arraycopy(encoded, start, encoded, write, remaining);
                    return Arrays.copyOf(encoded, write + remaining);
                }
                if (marker == 0 || marker == 0xd8 || marker == 0xd9
                        || (marker >= 0xd0 && marker <= 0xd7)) throw new IOException("INVALID_ENCODED_JPEG");
                int end = read + length;
                // EXIF/XMP, ICC, IPTC y comentarios. JFIF/tablas/píxeles se conservan.
                if (marker != 0xe1 && marker != 0xe2 && marker != 0xed && marker != 0xfe) {
                    int count = end - start;
                    System.arraycopy(encoded, start, encoded, write, count);
                    write += count;
                }
                read = end;
            }
            throw new IOException("INVALID_ENCODED_JPEG");
        } finally { Arrays.fill(encoded, (byte) 0); }
    }
}
