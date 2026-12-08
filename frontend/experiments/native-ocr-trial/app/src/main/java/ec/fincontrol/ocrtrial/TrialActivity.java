package ec.fincontrol.ocrtrial;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import io.capawesome.capacitorjs.plugins.mlkit.textrecognition.TextRecognitionPlugin;

/** Identificador propio; no abre la app ni los archivos de FinControl. */
public class TrialActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(TextRecognitionPlugin.class);
        super.onCreate(state);
    }
}
