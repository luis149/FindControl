package ec.fincontrol.app;

import org.junit.Before;
import org.junit.Test;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import static org.junit.Assert.*;

/** JCE/JVM real, NO AndroidKeyStore. La prueba de Keystore es instrumentada. */
public class SessionCipherTest {
    private SecretKey key;
    private final byte[] plaintext = "synthetic-refresh-only".getBytes(StandardCharsets.UTF_8);
    @Before public void setup() throws Exception {
        KeyGenerator generator = KeyGenerator.getInstance("AES");
        generator.init(256); key = generator.generateKey();
    }
    @Test public void roundtripAndFreshNonce() throws Exception {
        byte[] a = SessionCipher.encrypt(key, plaintext), b = SessionCipher.encrypt(key, plaintext);
        assertArrayEquals(plaintext, SessionCipher.decrypt(key, a));
        assertFalse(Arrays.equals(a, b));
    }
    @Test(expected = GeneralSecurityException.class) public void rejectsTampering() throws Exception {
        byte[] value = SessionCipher.encrypt(key, plaintext);
        value[value.length - 1] ^= 1; SessionCipher.decrypt(key, value);
    }
    @Test(expected = GeneralSecurityException.class) public void rejectsWrongKey() throws Exception {
        byte[] value = SessionCipher.encrypt(key, plaintext); setup(); SessionCipher.decrypt(key, value);
    }
    @Test(expected = GeneralSecurityException.class) public void rejectsOversizedRecord() throws Exception {
        SessionCipher.encrypt(key, new byte[2049]);
    }
    @Test(expected = GeneralSecurityException.class) public void rejectsUnknownEnvelope() throws Exception {
        byte[] value = SessionCipher.encrypt(key, plaintext); value[0] = 2; SessionCipher.decrypt(key, value);
    }
}
