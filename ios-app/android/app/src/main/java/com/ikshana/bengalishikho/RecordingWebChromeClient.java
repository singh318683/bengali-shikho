package com.ikshana.bengalishikho;

import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;

/**
 * Bengali Shikho microphone.
 * Capacitor denies the WebView audio request when PermissionRequest.getOrigin() is null,
 * which some Samsung WebViews do. Once the app holds RECORD_AUDIO, grant the page.
 */
public class RecordingWebChromeClient extends WebChromeClient {

    private final WebChromeClient inner;
    private final MainActivity activity;

    public RecordingWebChromeClient(MainActivity activity, WebChromeClient inner) {
        this.activity = activity;
        this.inner = inner;
    }

    @Override
    public void onPermissionRequest(PermissionRequest request) {
        boolean audio = false;
        for (String resource : request.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) audio = true;
        }
        if (!audio) {
            if (inner != null) inner.onPermissionRequest(request);
            else request.deny();
            return;
        }
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(request.getResources());
            return;
        }
        activity.askForMicrophone(request);
    }

    @Override
    public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
        return inner != null && inner.onJsAlert(view, url, message, result);
    }

    @Override
    public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
        return inner != null && inner.onJsConfirm(view, url, message, result);
    }

    @Override
    public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
        return inner != null && inner.onJsPrompt(view, url, message, defaultValue, result);
    }
}
