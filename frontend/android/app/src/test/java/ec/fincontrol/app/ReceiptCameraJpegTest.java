package ec.fincontrol.app;

import java.io.ByteArrayOutputStream;
import java.util.Arrays;
import org.junit.Test;
import static org.junit.Assert.*;

public class ReceiptCameraJpegTest {
    private static byte[] segment(int marker, byte[] value) {
        byte[] result = new byte[value.length + 4];
        result[0] = (byte)255; result[1] = (byte)marker;
        result[2] = (byte)((value.length + 2) >> 8); result[3] = (byte)(value.length + 2);
        System.arraycopy(value,0,result,4,value.length); return result;
    }
    private static byte[] join(byte[]... parts) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] bytes : parts) out.write(bytes); return out.toByteArray();
    }
    private static byte[] header() { return new byte[] {(byte)255,(byte)216}; }
    private static byte[] frame() { return segment(0xc0, new byte[] {8,0,120,0,100,1}); }
    private static byte[] scan() { return new byte[] {(byte)255,(byte)218,0,2,1,2,3,(byte)255,(byte)217}; }
    @Test public void removesAllPrivateSegmentsPreservesFrameScanAndClearsConsumedInput() throws Exception {
        byte[] expected = join(header(),frame(),scan());
        byte[] source = join(header(),segment(0xe1,new byte[] {1,2}),frame(),segment(0xe2,new byte[] {3,4}),
            segment(0xed,new byte[] {5,6}),segment(0xfe,new byte[] {7,8}),scan());
        assertArrayEquals(expected,ReceiptCameraJpeg.withoutMetadata(source));
        assertArrayEquals(new byte[source.length],source);
    }
    @Test public void noMetadataPreservesEveryByteButNotTheConsumedBuffer() throws Exception {
        byte[] source = join(header(),segment(0xe0,new byte[] {1,2,3}),frame(),scan());
        byte[] expected = source.clone();
        assertArrayEquals(expected,ReceiptCameraJpeg.withoutMetadata(source));
        assertTrue(Arrays.equals(new byte[source.length],source));
    }
    @Test public void rejectsTruncatedMarkerLengthOrMissingScanAndClearsSource() throws Exception {
        for (byte[] input : new byte[][] {
                join(header(),frame()), join(header(),frame(),new byte[] {(byte)255,(byte)225,0,1}),
                join(header(),frame(),new byte[] {(byte)255,(byte)225,127,(byte)255,1}),
                new byte[] {1,2,3} }) {
            try { ReceiptCameraJpeg.withoutMetadata(input); fail("MALFORMED_ENCODED_ACCEPTED"); }
            catch (java.io.IOException expected) { assertArrayEquals(new byte[input.length],input); }
        }
    }
}
