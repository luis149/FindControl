package ec.fincontrol.app;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

/** Un registro cifrado en noBackupFilesDir. Pruebas usan alias/archivo separados. */
public final class SessionVault {
    private final AtomicFile file;
    private final String alias;

    public SessionVault(Context context, String namespace) {
        if (!namespace.equals("session") && !namespace.equals("synthetic-test")) throw new IllegalArgumentException("INVALID_NAMESPACE");
        this.alias = "ec.fincontrol.app." + namespace + ".v1";
        this.file = new AtomicFile(new File(context.getNoBackupFilesDir(), namespace + ".enc"));
    }

    private KeyStore keyStore() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    private SecretKey key(boolean create) throws Exception {
        KeyStore store = keyStore();
        if (store.containsAlias(alias)) return (SecretKey) store.getKey(alias, null);
        if (!create) throw new GeneralSecurityException("KEY_UNAVAILABLE");
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setRandomizedEncryptionRequired(true)
            .build());
        return generator.generateKey();
    }

    public synchronized void write(String value) throws Exception {
        byte[] plaintext = value.getBytes(StandardCharsets.UTF_8);
        FileOutputStream output = null;
        try {
            byte[] encrypted = SessionCipher.encrypt(key(true), plaintext);
            output = file.startWrite();
            output.write(encrypted);
            file.finishWrite(output);
            output = null;
        } finally {
            if (output != null) file.failWrite(output);
            Arrays.fill(plaintext, (byte) 0);
        }
    }

    public synchronized String read() throws Exception {
        if (!file.getBaseFile().exists() && !new File(file.getBaseFile().getPath() + ".bak").exists()) return null;
        try {
            if (file.getBaseFile().length() > 4096 || new File(file.getBaseFile().getPath() + ".bak").length() > 4096) {
                throw new GeneralSecurityException("INVALID_SIZE");
            }
            byte[] plaintext = SessionCipher.decrypt(key(false), file.readFully());
            try { return new String(plaintext, StandardCharsets.UTF_8); }
            finally { Arrays.fill(plaintext, (byte) 0); }
        } catch (Exception failure) {
            clear(); // Clave inválida/corrupción: cerrar, sin fallback a texto plano.
            throw new GeneralSecurityException("SECURE_SESSION_UNAVAILABLE");
        }
    }

    public synchronized void clear() throws Exception {
        // Destruir clave antes de borrar ciphertext: restos de archivo no se descifran.
        KeyStore store = keyStore();
        if (store.containsAlias(alias)) store.deleteEntry(alias);
        file.delete();
        if (file.getBaseFile().exists() || new File(file.getBaseFile().getPath() + ".bak").exists()
            || new File(file.getBaseFile().getPath() + ".new").exists()) {
            throw new GeneralSecurityException("CLEAR_NOT_CONFIRMED");
        }
    }
}
