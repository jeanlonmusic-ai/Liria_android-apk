package com.liria.assistant.android;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.AlarmClock;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

@CapacitorPlugin(name = "DeviceControl")
public class DeviceControlPlugin extends Plugin {

    @PluginMethod
    public void openAppByName(PluginCall call) {
        String appName = call.getString("appName", "").toLowerCase().trim();
        PackageManager pm = getContext().getPackageManager();
        List<ApplicationInfo> packages = pm.getInstalledApplications(PackageManager.GET_META_DATA);

        for (ApplicationInfo app : packages) {
            String label = pm.getApplicationLabel(app).toString().toLowerCase();
            if (label.contains(appName)) {
                Intent launchIntent = pm.getLaunchIntentForPackage(app.packageName);
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(launchIntent);
                    JSObject ret = new JSObject();
                    ret.put("opened", true);
                    ret.put("name", label);
                    call.resolve(ret);
                    return;
                }
            }
        }
        call.reject("No encontré la aplicación " + appName);
    }

    @PluginMethod
    public void setAlarm(PluginCall call) {
        int hour = call.getInt("hour", 8);
        int minutes = call.getInt("minutes", 0);
        String message = call.getString("message", "Alarma de Liria");

        Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM)
                .putExtra(AlarmClock.EXTRA_HOUR, hour)
                .putExtra(AlarmClock.EXTRA_MINUTES, minutes)
                .putExtra(AlarmClock.EXTRA_MESSAGE, message)
                .putExtra(AlarmClock.EXTRA_SKIP_UI, true) // Crea la alarma directamente sin abrir la app
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        if (intent.resolveActivity(getContext().getPackageManager()) != null) {
            getContext().startActivity(intent);
            call.resolve();
        } else {
            call.reject("No hay aplicación de reloj compatible.");
        }
    }

    @PluginMethod
    public void openSystemSetting(PluginCall call) {
        String type = call.getString("type", "general");
        String action = Settings.ACTION_SETTINGS;

        if ("wifi".equals(type)) action = Settings.ACTION_WIFI_SETTINGS;
        else if ("bluetooth".equals(type)) action = Settings.ACTION_BLUETOOTH_SETTINGS;
        else if ("overlay".equals(type)) {
            Intent overlayIntent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName()));
            overlayIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(overlayIntent);
            call.resolve();
            return;
        }

        Intent intent = new Intent(action);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }
}
