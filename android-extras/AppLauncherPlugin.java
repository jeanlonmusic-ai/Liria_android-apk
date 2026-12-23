package com.liria.assistant.android;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

@CapacitorPlugin(name = "AppLauncher")
public class AppLauncherPlugin extends Plugin {

    @PluginMethod
    public void openApp(PluginCall call) {
        String packageName = call.getString("packageName");
        if (packageName == null || packageName.isEmpty()) {
            call.reject("Falta packageName");
            return;
        }
        Intent launchIntent = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
        if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(launchIntent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } else {
            call.reject("App no encontrada: " + packageName);
        }
    }

    @PluginMethod
    public void openAppByName(PluginCall call) {
        String appName = call.getString("appName", "").toLowerCase().trim();
        if (appName.isEmpty()) {
            call.reject("Falta el nombre de la aplicación");
            return;
        }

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
                    ret.put("packageName", app.packageName);
                    call.resolve(ret);
                    return;
                }
            }
        }
        call.reject("No encontré ninguna app llamada: " + appName);
    }
}
