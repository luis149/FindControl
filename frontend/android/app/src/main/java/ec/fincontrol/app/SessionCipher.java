package ec.fincontrol.app;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Cifrado autenticado; la clave la proporciona AndroidKeyStore, nunca JS. */
public final class SessionCipher {
    private static final byte VERSION = 1;
    private static final int NONCE_BYTES = 12;
    private static final int MAX_PLAINTEXT = 2048;
    private static final byte[] AAD = "FinControl:secure-session:v1".getBytes(StandardCharsets.UTF_8);

    private SessionCipher() {}

    public static byte[] encrypt(SecretKey key, byte[] plaintext) throws GeneralSecurityException {
        if (plaintext.length == 0 || plaintext.length > MAX_PLAINTEXT) throw new GeneralSecurityException("INVALID_SIZE");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key); // Nonce aleatorio generado por proveedor.
        byte[] nonce = cipher.getIV();
        if (nonce.length != NONCE_BYTES) throw new GeneralSecurityException("INVALID_NONCE");
        cipher.updateAAD(AAD);
        byte[] encrypted = cipher.doFinal(plaintext);
        byte[] envelope = new byte[1 + NONCE_BYTES + encrypted.length];
        envelope[0] = VERSION;
        System.arraycopy(nonce, 0, envelope, 1, NONCE_BYTES);
        System.arraycopy(encrypted, 0, envelope, 1 + NONCE_BYTES, encrypted.length);
        return envelope;
    }

    public static byte[] decrypt(SecretKey key, byte[] envelope) throws GeneralSecurityException {
        if (envelope.length < 1 + NONCE_BYTES + 16 || envelope.length > 1 + NONCE_BYTES + MAX_PLAINTEXT + 16
            || envelope[0] != VERSION) throw new GeneralSecurityException("INVALID_ENVELOPE");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        byte[] nonce = Arrays.copyOfRange(envelope, 1, 1 + NONCE_BYTES);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, nonce));
        cipher.updateAAD(AAD);
        return cipher.doFinal(envelope, 1 + NONCE_BYTES, envelope.length - 1 - NONCE_BYTES);
    }
}
