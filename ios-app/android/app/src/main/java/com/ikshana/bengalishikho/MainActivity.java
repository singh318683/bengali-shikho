package com.ikshana.bengalishikho;

import android.Manifest;
import android.os.Build;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private ActivityResultLauncher<String> micPermissionLauncher;
    private PermissionRequest pendingMicRequest;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MicrophonePlugin.class);
        micPermissionLauncher = registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
            PermissionRequest pending = pendingMicRequest;
            pendingMicRequest = null;
            if (pending == null) return;
            if (granted) pending.grant(pending.getResources());
            else pending.deny();
        });
        super.onCreate(savedInstanceState);
        installRecordingClient();
    }

    /** Fallback prompt if Record is tapped before the Microphone plugin runs. */
    void askForMicrophone(PermissionRequest request) {
        if (pendingMicRequest != null) pendingMicRequest.deny();
        pendingMicRequest = request;
        micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO);
    }

    private void installRecordingClient() {
        if (Build.VERSION.SDK_INT < 26 || getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        WebChromeClient existing = webView.getWebChromeClient();
        if (existing instanceof RecordingWebChromeClient) return;
        webView.setWebChromeClient(new RecordingWebChromeClient(this, existing));
    }
}
