package ec.fincontrol.app;

import org.junit.Test;
import static org.junit.Assert.*;

public class ReceiptCameraSizingTest {
    @Test public void highResolutionIsSampledBeforeAnyPixelAllocation() throws Exception {
        for (int[] size : new int[][] {{8000,6000}, {12000,9000}, {16320,12240}, {24000,1}, {6011,4001}}) {
            int sample = ReceiptCameraSizing.sample(size[0], size[1]);
            assertTrue(sample > 1);
            assertEquals(0, sample & (sample - 1));
            long width = (size[0] + sample - 1) / sample;
            long height = (size[1] + sample - 1) / sample;
            assertTrue(width * height <= ReceiptCameraSizing.MAX_DECODE_PIXELS);
            assertTrue(width <= 4096 && height <= 4096);
        }
    }
    @Test public void rejectsAbusiveDimensionsAndIntegerOverflow() {
        for (int[] size : new int[][] {{0,1}, {-1,100}, {24001,1}, {20000,20000}, {Integer.MAX_VALUE,Integer.MAX_VALUE}}) {
            try { ReceiptCameraSizing.sample(size[0], size[1]); fail("UNBOUNDED_SOURCE"); }
            catch (ReceiptCameraFiles.Failure expected) { assertEquals(ReceiptCameraFiles.Reason.DIMENSIONS, expected.reason); }
        }
    }
    @Test public void outputPreservesAspectAndNeverEnlargesSmallImages() throws Exception {
        assertEquals(1, ReceiptCameraSizing.sample(100,120));
        assertArrayEquals(new int[] {100,120}, ReceiptCameraSizing.output(100,120));
        assertArrayEquals(new int[] {2048,1536}, ReceiptCameraSizing.output(4000,3000));
        assertArrayEquals(new int[] {1536,2048}, ReceiptCameraSizing.output(3000,4000));
        assertArrayEquals(new int[] {2048,1}, ReceiptCameraSizing.output(24000,1));
    }
}
