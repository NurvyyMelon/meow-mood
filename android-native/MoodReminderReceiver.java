package com.nurvyymelon.meowmood;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;

/**
 * Fires gentle daily evening check-in notification & reschedules across reboots.
 */
public class MoodReminderReceiver extends BroadcastReceiver {
    private static final String CHANNEL_ID = "meow_mood_daily_checkin";
    private static final int NOTIF_ID = 8209;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_LOCKED_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            MoodReminderScheduler.rescheduleFromPrefs(context);
            return;
        }

        if (MoodReminderScheduler.ACTION_FIRE_REMINDER.equals(action)) {
            String catName = intent.getStringExtra("catName");
            if (catName == null || catName.isEmpty()) catName = "Mochi";
            showCheckinNotification(context, catName);
            // Automatically schedule tomorrow's check-in
            MoodReminderScheduler.rescheduleFromPrefs(context);
        }
    }

    private void showCheckinNotification(Context ctx, String catName) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Pengingat Jurnal MeowMood",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            ch.setDescription("Sapaan harian kucing pendengar MeowMood");
            nm.createNotificationChannel(ch);
        }

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentPI = PendingIntent.getActivity(
            ctx, 8210, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconId = ctx.getResources().getIdentifier("ic_stat_mood", "drawable", ctx.getPackageName());
        if (iconId == 0) iconId = android.R.drawable.ic_menu_edit;

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(iconId)
            .setContentTitle("🌙 Gimana harimu hari ini cuy?")
            .setContentText(catName + " siap dengerin ceritamu 1 menit sebelum istirahat~ 🐾")
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(contentPI);

        nm.notify(NOTIF_ID, b.build());
    }
}
