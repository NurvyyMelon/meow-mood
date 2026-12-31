package com.nurvyymelon.meowmood;

import android.Manifest;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.lang.ref.WeakReference;

/**
 * Capacitor Plugin exposing MeowMood native daily check-in reminders,
 * background stereo healing soundscape playback, interactive MEOW.OS widget,
 * Android 12-16 permissions, and dual MeowVerse cross-app bridge (MeowMinum + MeowAlarm).
 */
@CapacitorPlugin(
    name = "MeowMood",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class MeowMoodPlugin extends Plugin {
    private static final String TAG = "MeowMoodPlugin";
    private static WeakReference<MeowMoodPlugin> activeInstance = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    public static void emitQuickMoodLaunch(String mood) {
        MeowMoodPlugin plugin = activeInstance.get();
        if (plugin == null || mood == null) return;
        JSObject obj = new JSObject();
        obj.put("mood", mood);
        plugin.notifyListeners("quickMoodLaunch", obj, true);
    }

    public static void emitCalmStopped() {
        MeowMoodPlugin plugin = activeInstance.get();
        if (plugin == null) return;
        plugin.notifyListeners("calmStopped", new JSObject(), true);
    }

    @PluginMethod
    public void getPendingQuickMood(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("mood", MainActivity.pendingQuickMood != null ? MainActivity.pendingQuickMood : "");
        MainActivity.pendingQuickMood = null;
        call.resolve(ret);
    }

    @PluginMethod
    public void syncReminder(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", true);
        int hour = call.getInt("hour", 21);
        int minute = call.getInt("minute", 0);
        String catName = call.getString("catName", "Mochi");

        MoodReminderScheduler.saveAndSchedule(getContext(), enabled, hour, minute, catName);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncWidget(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(
                MeowMoodWidgetProvider.WIDGET_PREFS, Context.MODE_PRIVATE
            );
            prefs.edit()
                .putString("catName", call.getString("catName", "Mochi"))
                .putString("coat", call.getString("coat", "ginger"))
                .putString("theme", call.getString("theme", "lavender"))
                .putInt("streak", call.getInt("streak", 0))
                .putInt("level", call.getInt("level", 1))
                .putString("todayMoodLabel", call.getString("todayMoodLabel", "Belum check-in"))
                .putString("todayMoodEmoji", call.getString("todayMoodEmoji", "🐾"))
                .putString("todayPose", call.getString("todayPose", "idle"))
                .putString("speech", call.getString("speech", "Gimana harimu cuy?"))
                .putInt("totalEntries", call.getInt("totalEntries", 0))
                .apply();
            MeowMoodWidgetProvider.updateAllWidgets(getContext());
        } catch (Exception e) {
            Log.w(TAG, "syncWidget failed", e);
        }
        call.resolve();
    }

    @PluginMethod
    public void startCalmAmbient(PluginCall call) {
        String soundId = call.getString("soundId", "mood_01_cat_purr");
        int volume = call.getInt("volume", 65);
        int timerMinutes = call.getInt("timerMinutes", 30);

        Intent svc = new Intent(getContext(), CalmAmbientService.class);
        svc.setAction(CalmAmbientService.ACTION_START);
        svc.putExtra(CalmAmbientService.EXTRA_SOUND_ID, soundId);
        svc.putExtra(CalmAmbientService.EXTRA_VOLUME, volume);
        svc.putExtra(CalmAmbientService.EXTRA_TIMER_MINUTES, timerMinutes);
        ContextCompat.startForegroundService(getContext(), svc);
        call.resolve();
    }

    @PluginMethod
    public void setCalmVolume(PluginCall call) {
        int volume = call.getInt("volume", 65);
        Intent svc = new Intent(getContext(), CalmAmbientService.class);
        svc.setAction(CalmAmbientService.ACTION_SET_VOLUME);
        svc.putExtra(CalmAmbientService.EXTRA_VOLUME, volume);
        try { getContext().startService(svc); } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void stopCalmAmbient(PluginCall call) {
        Intent svc = new Intent(getContext(), CalmAmbientService.class);
        svc.setAction(CalmAmbientService.ACTION_STOP);
        try { getContext().startService(svc); } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void getPermissionsStatus(PluginCall call) {
        JSObject ret = new JSObject();
        Context ctx = getContext();

        if (Build.VERSION.SDK_INT >= 33) {
            boolean granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
            ret.put("notifications", granted ? "granted" : "denied");
        } else {
            ret.put("notifications", "granted");
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            ret.put("exactAlarm", (am != null && am.canScheduleExactAlarms()) ? "granted" : "denied");
        } else {
            ret.put("exactAlarm", "granted");
        }

        boolean batteryOptimized = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            batteryOptimized = pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }
        ret.put("batteryOptimized", batteryOptimized);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notifPermCallback");
        } else {
            call.resolve();
        }
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
        } catch (Exception e) {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void getMeowVerseStatus(PluginCall call) {
        JSObject ret = new JSObject();
        PackageManager pm = getContext().getPackageManager();
        putPackageInfo(pm, "com.nurvyymelon.meowminum", "meowminum", ret);
        putPackageInfo(pm, "com.nurvyymelon.meowalarm", "meowalarm", ret);
        call.resolve(ret);
    }

    private void putPackageInfo(PackageManager pm, String pkg, String prefix, JSObject ret) {
        try {
            PackageInfo info = pm.getPackageInfo(pkg, 0);
            ret.put(prefix + "Installed", true);
            ret.put(prefix + "Version", info.versionName != null ? info.versionName : "installed");
        } catch (Exception e) {
            ret.put(prefix + "Installed", false);
            ret.put(prefix + "Version", "");
        }
    }

    @PluginMethod
    public void openMeowVerseApp(PluginCall call) {
        String pkg = call.getString("packageName", "");
        String catName = call.getString("catName", "Mochi");
        String coat = call.getString("coat", "ginger");
        String fallbackUrl = call.getString("fallbackUrl", "https://nurvyymelon.github.io/meow-minum/");

        JSObject ret = new JSObject();
        try {
            Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                launch.putExtra("meowverse_from", "meowmood");
                launch.putExtra("meowverse_cat_name", catName);
                launch.putExtra("meowverse_coat", coat);
                getContext().startActivity(launch);
                ret.put("opened", true);
                ret.put("mode", "app");
                call.resolve(ret);
                return;
            }
        } catch (Exception e) {
            Log.w(TAG, "Direct MeowVerse launch fallback", e);
        }

        try {
            Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse(fallbackUrl));
            web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(web);
            ret.put("opened", true);
            ret.put("mode", "browser");
        } catch (Exception e) {
            ret.put("opened", false);
            ret.put("mode", "error");
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url != null && !url.isEmpty()) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            } catch (Exception ignored) {}
        }
        call.resolve();
    }
}
