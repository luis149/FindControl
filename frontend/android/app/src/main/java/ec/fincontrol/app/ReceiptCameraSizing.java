package ec.fincontrol.app;

/** Política pura: antes de reservar píxeles Android, con aritmética long. */
public final class ReceiptCameraSizing {
    public static final int MAX_SIDE = 2048;
    public static final int MAX_SOURCE_SIDE = 24_000;
    public static final long MAX_SOURCE_PIXELS = 200_000_000L;
    public static final long MAX_DECODE_PIXELS = 4_194_304L;
    private ReceiptCameraSizing() {}
    public static int sample(int width, int height) throws ReceiptCameraFiles.Failure {
        if (width <= 0 || height <= 0 || width > MAX_SOURCE_SIDE || height > MAX_SOURCE_SIDE
                || (long) width * height > MAX_SOURCE_PIXELS) {
            throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.DIMENSIONS);
        }
        int sample = 1;
        // Techo de cada dimensión: incluso JPEG que no sea múltiplo del muestreo.
        while ((long) ceil(width, sample) * ceil(height, sample) > MAX_DECODE_PIXELS
                || ceil(width, sample) > 4096 || ceil(height, sample) > 4096) sample *= 2;
        return sample;
    }
    private static int ceil(int value, int divisor) { return (value + divisor - 1) / divisor; }
    public static int[] output(int width, int height) {
        if (width <= 0 || height <= 0) throw new IllegalArgumentException("INVALID_CAMERA_SIZE");
        if (Math.max(width, height) <= MAX_SIDE) return new int[] { width, height };
        if (width >= height) return new int[] { MAX_SIDE, Math.max(1, (int) ((long) height * MAX_SIDE / width)) };
        return new int[] { Math.max(1, (int) ((long) width * MAX_SIDE / height)), MAX_SIDE };
    }
}
