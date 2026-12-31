package com.nurvyymelon.meowmood;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.core.app.NotificationCompat;

/**
 * Foreground MediaPlayback Service for MeowMood's 6 True-Stereo 44.1kHz Healing Soundscapes.
 * Keeps Purr ASMR / Rain / Lo-Fi playing smoothly while screen is off, with auto-stop timer.
 */
public class CalmAmbientService extends Service {
    public static final String ACTION_START = "com.nurvyymelon.meowmood.CALM_START";
    public static final String ACTION_SET_VOLUME = "com.nurvyymelon.meowmood.CALM_VOLUME";
    public static final String ACTION_STOP = "com.nurvyymelon.meowmood.CALM_STOP";
    public static final String EXTRA_SOUND_ID = "soundId";
    public static final String EXTRA_VOLUME = "volume";
    public static final String EXTRA_TIMER_MINUTES = "timerMinutes";

    private static final String CHANNEL_ID = "meow_mood_calm_ambient";
    private static final int NOTIF_ID = 8250;

    private MediaPlayer player;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Runnable autoStopRunnable;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopEverything();
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopEverything();
            return START_NOT_STICKY;
        }

        if (ACTION_SET_VOLUME.equals(action)) {
            int vol = Math.max(5, Math.min(100, intent.getIntExtra(EXTRA_VOLUME, 65)));
            if (player != null) {
                float f = vol / 100f;
                try { player.setVolume(f, f); } catch (Exception ignored) {}
            }
            return START_STICKY;
        }

        String soundId = intent.getStringExtra(EXTRA_SOUND_ID);
        if (soundId == null || soundId.isEmpty()) soundId = "mood_01_cat_purr";
        int volume = Math.max(5, Math.min(100, intent.getIntExtra(EXTRA_VOLUME, 65)));
        int timerMinutes = Math.max(0, intent.getIntExtra(EXTRA_TIMER_MINUTES, 30));

        Notification notif = buildNotification(soundId, timerMinutes);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID, notif);
        }

        startSound(soundId, volume, timerMinutes);
        return START_STICKY;
    }

    private void startSound(String soundId, int volume, int timerMinutes) {
        releasePlayer();
        int rawId = getResources().getIdentifier(soundId, "raw", getPackageName());
        if (rawId == 0) rawId = getResources().getIdentifier("mood_01_cat_purr", "raw", getPackageName());
        if (rawId == 0) {
            stopEverything();
            return;
        }

        try {
            AssetFileDescriptor afd = getResources().openRawResourceFd(rawId);
            if (afd == null) {
                stopEverything();
                return;
            }
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
            player.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            player.setLooping(true);
            float f = volume / 100f;
            player.setVolume(f, f);
            player.prepare();
            player.start();
        } catch (Exception e) {
            stopEverything();
            return;
        }

        if (autoStopRunnable != null) handler.removeCallbacks(autoStopRunnable);
        if (timerMinutes > 0) {
            autoStopRunnable = this::stopEverything;
            handler.postDelayed(autoStopRunnable, timerMinutes * 60_000L);
        }
    }

    private Notification buildNotification(String soundId, int timerMinutes) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID, "Suara Penenang MeowMood", NotificationManager.IMPORTANCE_LOW
            );
            nm.createNotificationChannel(ch);
        }

        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent openPI = PendingIntent.getActivity(
            this, 8251, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, CalmAmbientService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPI = PendingIntent.getService(
            this, 8252, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconId = getResources().getIdentifier("ic_stat_mood", "drawable", getPackageName());
        if (iconId == 0) iconId = android.R.drawable.ic_lock_silent_mode_off;

        String sub = timerMinutes > 0 ? ("Auto-stop " + timerMinutes + " menit") : "Memutar tenang...";
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(iconId)
            .setContentTitle("🎧 MeowMood • Suara Penenang Aktif")
            .setContentText(sub)
            .setOngoing(true)
            .setContentIntent(openPI)
            .addAction(android.R.drawable.ic_media_pause, "Stop", stopPI)
            .build();
    }

    private void releasePlayer() {
        if (player != null) {
            try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) {}
            try { player.release(); } catch (Exception ignored) {}
            player = null;
        }
    }

    private void stopEverything() {
        if (autoStopRunnable != null) {
            handler.removeCallbacks(autoStopRunnable);
            autoStopRunnable = null;
        }
        releasePlayer();
        MeowMoodPlugin.emitCalmStopped();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) stopForeground(STOP_FOREGROUND_REMOVE);
            else stopForeground(true);
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (autoStopRunnable != null) handler.removeCallbacks(autoStopRunnable);
        releasePlayer();
        super.onDestroy();
    }
}
