package ec.fincontrol.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SecureSessionPlugin.class);
        registerPlugin(BudgetAlertsPlugin.class);
        registerPlugin(CsvExportPlugin.class);
        registerPlugin(ReceiptCameraPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

}
