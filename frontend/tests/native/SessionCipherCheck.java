package ec.fincontrol.app;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

/** Prueba JCE real en JVM; NO simula ni acredita AndroidKeyStore. */
public final class SessionCipherCheck {
    private static int checks = 0;
    private static void check(boolean condition) {
        if (!condition) throw new AssertionError("CRYPTO_CHECK_FAILED");
        checks++;
    }
    private static void rejects(SecretKey key, byte[] bytes) throws Exception {
        try { SessionCipher.decrypt(key, bytes); throw new AssertionError("CORRUPTION_ACCEPTED"); }
        catch (GeneralSecurityException expected) { checks++; }
    }
    public static void main(String[] args) throws Exception {
        KeyGenerator generator = KeyGenerator.getInstance("AES");
        generator.init(256);
        SecretKey key = generator.generateKey();
        byte[] plaintext = "{\"synthetic\":\"refresh-only\"}".getBytes(StandardCharsets.UTF_8);
        byte[] a = SessionCipher.encrypt(key, plaintext);
        byte[] b = SessionCipher.encrypt(key, plaintext);
        check(Arrays.equals(SessionCipher.decrypt(key, a), plaintext));
        check(!Arrays.equals(a, b));
        rejects(generator.generateKey(), a);
        byte[] corrupt = a.clone(); corrupt[corrupt.length - 1] ^= 1; rejects(key, corrupt);
        byte[] nonce = a.clone(); nonce[1] ^= 1; rejects(key, nonce);
        byte[] version = a.clone(); version[0] = 2; rejects(key, version);
        rejects(key, new byte[0]); rejects(key, Arrays.copyOf(a, 20));
        rejects(key, new byte[4096]);
        try { SessionCipher.encrypt(key, new byte[2049]); throw new AssertionError("SIZE_ACCEPTED"); }
        catch (GeneralSecurityException expected) { checks++; }
        try { SessionCipher.encrypt(key, new byte[0]); throw new AssertionError("EMPTY_ACCEPTED"); }
        catch (GeneralSecurityException expected) { checks++; }
        System.out.println("JVM AES-GCM: " + checks + " comprobaciones correctas; no AndroidKeyStore ni dispositivo.");
    }
}
