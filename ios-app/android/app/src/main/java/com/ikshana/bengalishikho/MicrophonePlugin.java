package com.ikshana.bengalishikho;

import android.Manifest;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Bengali Shikho microphone: ask for RECORD_AUDIO before the WebView calls getUserMedia. */
@CapacitorPlugin(
    name = "Microphone",
    permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone") }
)
public class MicrophonePlugin extends Plugin {

    @PluginMethod
    public void request(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        requestPermissionForAlias("microphone", call, "micResult");
    }

    @PermissionCallback
    public void micResult(PluginCall call) {
        if (call == null) return;
        if (getPermissionState("microphone") == PermissionState.GRANTED) call.resolve();
        else call.reject("denied");
    }
}
