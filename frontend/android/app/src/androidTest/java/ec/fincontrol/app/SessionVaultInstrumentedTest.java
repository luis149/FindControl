package ec.fincontrol.app;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Solo alias/archivo synthetic-test; ejecutar en teléfono con permiso específico. */
@RunWith(AndroidJUnit4.class)
public class SessionVaultInstrumentedTest {
    private SessionVault vault;
    @Before public void setup() throws Exception {
        vault = new SessionVault(InstrumentationRegistry.getInstrumentation().getTargetContext(), "synthetic-test");
        vault.clear();
    }
    @After public void cleanup() throws Exception { vault.clear(); }
    @Test public void writesReadsAndClearsUsingRealAndroidKeyStore() throws Exception {
        assertNull(vault.read());
        vault.write("{\"synthetic\":\"only-test-namespace\"}");
        SessionVault reopened = new SessionVault(InstrumentationRegistry.getInstrumentation().getTargetContext(), "synthetic-test");
        assertEquals("{\"synthetic\":\"only-test-namespace\"}", reopened.read());
        reopened.clear();
        assertNull(vault.read());
    }
}
