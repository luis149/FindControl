package ec.fincontrol.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import androidx.exifinterface.media.ExifInterface;
import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.Arrays;

/** Solo descriptor de un JPEG privado verificado por ReceiptCameraFiles.
 * Nunca decodifica el original completo ni conserva EXIF o un archivo de salida.
 */
public final class ReceiptCameraNormalizer {
    private ReceiptCameraNormalizer() {}
    private static final class BoundedOutput extends ByteArrayOutputStream {
        @Override public synchronized void write(int value) {
            if (count >= ReceiptCameraFiles.MAX_BYTES) throw new IllegalStateException("CAMERA_OUTPUT_LIMIT");
            super.write(value);
        }
        @Override public synchronized void write(byte[] bytes, int offset, int length) {
            if (length > ReceiptCameraFiles.MAX_BYTES - count) throw new IllegalStateException("CAMERA_OUTPUT_LIMIT");
            super.write(bytes, offset, length);
        }
        void wipe() { Arrays.fill(buf, (byte) 0); reset(); }
    }
    public static byte[] normalize(FileInputStream input) throws IOException {
        Bitmap bitmap = null;
        try {
            long length = input.getChannel().size();
            if (length <= 0) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.EMPTY);
            if (length > ReceiptCameraFiles.MAX_SOURCE_BYTES) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.TOO_LARGE);
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inJustDecodeBounds = true;
            BitmapFactory.decodeFileDescriptor(input.getFD(), null, options);
            if (!"image/jpeg".equals(options.outMimeType)) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.FORMAT);
            options.inSampleSize = ReceiptCameraSizing.sample(options.outWidth, options.outHeight);
            input.getChannel().position(0);
            ExifInterface exif = new ExifInterface(input.getFD());
            int orientation = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            input.getChannel().position(0);
            options.inJustDecodeBounds = false;
            options.inPreferredConfig = Bitmap.Config.ARGB_8888;
            options.inScaled = false;
            bitmap = BitmapFactory.decodeFileDescriptor(input.getFD(), null, options);
            if (bitmap == null) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.INVALID_IMAGE);
            if ((long) bitmap.getWidth() * bitmap.getHeight() > ReceiptCameraSizing.MAX_DECODE_PIXELS
                    || input.getChannel().size() != length) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.INVALID_IMAGE);
            int[] size = ReceiptCameraSizing.output(bitmap.getWidth(), bitmap.getHeight());
            Bitmap resized = Bitmap.createScaledBitmap(bitmap, size[0], size[1], true);
            if (resized != bitmap) { bitmap.recycle(); bitmap = resized; }
            Matrix matrix = orientationMatrix(orientation);
            Bitmap oriented = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true);
            if (oriented != bitmap) { bitmap.recycle(); bitmap = oriented; }
            for (int quality : new int[] { 90, 80, 70 }) {
                BoundedOutput output = new BoundedOutput();
                byte[] result = null;
                try {
                    if (!bitmap.compress(Bitmap.CompressFormat.JPEG, quality, output)) throw new IOException("CAMERA_ENCODE_FAILED");
                    result = ReceiptCameraJpeg.withoutMetadata(output.toByteArray());
                    ReceiptCameraFiles.dimensions(result);
                    return result;
                } catch (IllegalStateException overLimit) {
                    if (quality == 70) throw new ReceiptCameraFiles.Failure(ReceiptCameraFiles.Reason.TOO_LARGE);
                } catch (IOException invalid) {
                    if (result != null) Arrays.fill(result, (byte) 0);
                    throw invalid;
                } finally { output.wipe(); }
            }
            throw new IOException("CAMERA_ENCODE_FAILED");
        } catch (OutOfMemoryError exhausted) {
            // No dejar morir la app por presión de memoria; original se retira en plugin.
            throw new IOException("CAMERA_MEMORY_LIMIT");
        } finally { if (bitmap != null) bitmap.recycle(); }
    }
    static Matrix orientationMatrix(int orientation) {
        Matrix matrix = new Matrix();
        switch (orientation) {
            case ExifInterface.ORIENTATION_FLIP_HORIZONTAL: matrix.setScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_180: matrix.setRotate(180); break;
            case ExifInterface.ORIENTATION_FLIP_VERTICAL: matrix.setScale(1, -1); break;
            case ExifInterface.ORIENTATION_TRANSPOSE: matrix.setRotate(90); matrix.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_90: matrix.setRotate(90); break;
            case ExifInterface.ORIENTATION_TRANSVERSE: matrix.setRotate(270); matrix.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_270: matrix.setRotate(270); break;
            default: break;
        }
        return matrix;
    }
}
