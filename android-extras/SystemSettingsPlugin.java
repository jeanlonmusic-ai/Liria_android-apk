package com.liria.assistant.android;

import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemSettings")
public class SystemSettingsPlugin extends Plugin {

    @PluginMethod
    public void openSettings(PluginCall call) {
        String section = call.getString("section", "general");
        String action = Settings.ACTION_SETTINGS;
        if ("display".equals(section)) {
            action = Settings.ACTION_DISPLAY_SETTINGS;
        } else if ("sound".equals(section)) {
            action = Settings.ACTION_SOUND_SETTINGS;
        }
        Intent intent = new Intent(action);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        JSObject ret = new JSObject();
        ret.put("opened", true);
        call.resolve(ret);
    }
}
