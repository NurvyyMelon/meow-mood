package com.nurvyymelon.meowmood;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;

/**
 * Schedules daily MeowMood evening check-in reminders via AlarmManager
 * and persists preferences so reminders automatically reschedule after reboot.
 */
public final class MoodReminderScheduler {
    public static final String PREFS_NAME = "meow_mood_reminder_prefs";
    public static final String ACTION_FIRE_REMINDER = "com.nurvyymelon.meowmood.ACTION_FIRE_REMINDER";
    private static final int REQUEST_CODE = 8201;

    private MoodReminderScheduler() {}

    public static void saveAndSchedule(Context ctx, boolean enabled, int hour, int minute, String catName) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putBoolean("enabled", enabled)
            .putInt("hour", hour)
            .putInt("minute", minute)
            .putString("catName", catName != null ? catName : "Mochi")
            .apply();

        if (enabled) {
            scheduleNext(ctx, hour, minute, catName);
        } else {
            cancel(ctx);
        }
    }

    public static void rescheduleFromPrefs(Context ctx) {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean("enabled", false)) return;
        int hour = prefs.getInt("hour", 21);
        int minute = prefs.getInt("minute", 0);
        String catName = prefs.getString("catName", "Mochi");
        scheduleNext(ctx, hour, minute, catName);
    }

    public static void scheduleNext(Context ctx, int hour, int minute, String catName) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 10_000L) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Intent intent = new Intent(ctx, MoodReminderReceiver.class);
        intent.setAction(ACTION_FIRE_REMINDER);
        intent.putExtra("catName", catName != null ? catName : "Mochi");

        PendingIntent pi = PendingIntent.getBroadcast(
            ctx, REQUEST_CODE, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        long triggerAt = cal.getTimeInMillis();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        }
    }

    public static void cancel(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(ctx, MoodReminderReceiver.class);
        intent.setAction(ACTION_FIRE_REMINDER);
        PendingIntent pi = PendingIntent.getBroadcast(
            ctx, REQUEST_CODE, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        am.cancel(pi);
    }
}
