package com.nurvyymelon.meowmood;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.widget.RemoteViews;

/**
 * Interactive MEOW.OS Mood Sanctuary Home Screen Widget (MeowMood v1.0.0):
 *  - Live 24x24 pixel cat matching user's chosen coat & today's mood pose
 *  - Tap Cat to Pet directly on Home Screen (switches to Purr + rotating comforting quotes!)
 *  - 3 Quick-Mood check-in shortcuts (✨ Berbinar, 🌿 Tenang, 🌧️ Lagi Berat) that launch straight to check-in
 */
public class MeowMoodWidgetProvider extends AppWidgetProvider {
    public static final String WIDGET_PREFS = "meow_mood_widget_prefs";
    public static final String ACTION_PET_CAT = "com.nurvyymelon.meowmood.WIDGET_PET_CAT";

    private static final String[] PET_QUOTES = new String[]{
        "Purrr~ semangat terus ya cuy!",
        "Kamu hebat udah lewatin hari ini ♥",
        "Yuk curhat 1 menit ke aku~ 🐾",
        "Tarik napas pelan, semua aman 🌿",
        "Jangan lupa minum & istirahat 🌙",
        "Hehe geli tauu dielus terus~ ✨",
    };

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) return;

        if (ACTION_PET_CAT.equals(intent.getAction())) {
            SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
            int pets = prefs.getInt("petCount", 0) + 1;
            String quote = PET_QUOTES[pets % PET_QUOTES.length];
            prefs.edit()
                .putInt("petCount", pets)
                .putLong("lastPetMs", System.currentTimeMillis())
                .putString("speech", quote)
                .apply();
            updateAllWidgets(context);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            updateOneWidget(context, appWidgetManager, widgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, MeowMoodWidgetProvider.class));
        for (int id : ids) {
            updateOneWidget(context, mgr, id);
        }
    }

    private static PendingIntent makeQuickMoodIntent(Context ctx, String moodId, int reqCode) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (moodId != null) i.putExtra(MainActivity.EXTRA_QUICK_MOOD, moodId);
        return PendingIntent.getActivity(
            ctx, reqCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static void updateOneWidget(Context context, AppWidgetManager mgr, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(WIDGET_PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();

        String catName = prefs.getString("catName", "Mochi");
        String coat = prefs.getString("coat", "ginger");
        String theme = prefs.getString("theme", "lavender");
        int streak = prefs.getInt("streak", 0);
        int level = prefs.getInt("level", 1);
        int petCount = prefs.getInt("petCount", 0);
        long lastPetMs = prefs.getLong("lastPetMs", 0L);
        String todayMoodEmoji = prefs.getString("todayMoodEmoji", "🐾");
        String todayMoodLabel = prefs.getString("todayMoodLabel", "Belum check-in");
        String todayPose = prefs.getString("todayPose", "idle");
        String speech = prefs.getString("speech", "Gimana harimu cuy?");

        boolean recentlyPetted = (now - lastPetMs) < 90_000L;
        String pose = recentlyPetted ? "purr" : todayPose;

        int layoutId = context.getResources().getIdentifier("meow_mood_widget", "layout", context.getPackageName());
        if (layoutId == 0) return;

        RemoteViews views = new RemoteViews(context.getPackageName(), layoutId);
        PixelCatWidgetRenderer.ThemePalette tp = PixelCatWidgetRenderer.getThemePalette(theme);

        Bitmap frameBmp = PixelCatWidgetRenderer.renderRetroFrameBitmap(theme);
        Bitmap catBmp = PixelCatWidgetRenderer.renderCatBitmap(coat, pose, theme);

        int idBg = resId(context, "widget_bg_art");
        int idCatImg = resId(context, "widget_cat_img");
        int idHeader = resId(context, "widget_header_title");
        int idMoodLine = resId(context, "widget_mood_line");
        int idSpeech = resId(context, "widget_cat_speech");
        int idStats = resId(context, "widget_stats");
        int idCatZone = resId(context, "widget_cat_zone");
        int idMainZone = resId(context, "widget_main_zone");
        int idBtnHappy = resId(context, "widget_btn_happy");
        int idBtnCozy = resId(context, "widget_btn_cozy");
        int idBtnHeavy = resId(context, "widget_btn_heavy");

        if (idBg != 0) views.setImageViewBitmap(idBg, frameBmp);
        if (idCatImg != 0) views.setImageViewBitmap(idCatImg, catBmp);

        if (idHeader != 0) {
            views.setTextViewText(idHeader, "🐾 MEOW.MOOD • " + catName.toUpperCase() + " Lv." + level);
            views.setTextColor(idHeader, tp.textPrimary);
        }
        if (idMoodLine != 0) {
            views.setTextViewText(idMoodLine, todayMoodEmoji + " " + todayMoodLabel);
            views.setTextColor(idMoodLine, tp.textAccent);
        }
        if (idSpeech != 0) {
            views.setTextViewText(idSpeech, speech);
            views.setTextColor(idSpeech, tp.textMuted);
        }
        if (idStats != 0) {
            views.setTextViewText(idStats, "🔥 " + streak + "h • ♥ " + petCount);
            views.setTextColor(idStats, tp.textMuted);
        }

        // Pet Cat on Home Screen
        Intent petIntent = new Intent(context, MeowMoodWidgetProvider.class);
        petIntent.setAction(ACTION_PET_CAT);
        PendingIntent petPI = PendingIntent.getBroadcast(
            context, 8301, petIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        if (idCatZone != 0) views.setOnClickPendingIntent(idCatZone, petPI);

        // Main zone opens MeowMood
        if (idMainZone != 0) views.setOnClickPendingIntent(idMainZone, makeQuickMoodIntent(context, null, 8302));

        // 3 Quick-Mood check-in buttons
        if (idBtnHappy != 0) {
            views.setTextColor(idBtnHappy, tp.textPrimary);
            views.setOnClickPendingIntent(idBtnHappy, makeQuickMoodIntent(context, "radiant", 8303));
        }
        if (idBtnCozy != 0) {
            views.setTextColor(idBtnCozy, tp.textPrimary);
            views.setOnClickPendingIntent(idBtnCozy, makeQuickMoodIntent(context, "cozy", 8304));
        }
        if (idBtnHeavy != 0) {
            views.setTextColor(idBtnHeavy, tp.textPrimary);
            views.setOnClickPendingIntent(idBtnHeavy, makeQuickMoodIntent(context, "sad", 8305));
        }

        mgr.updateAppWidget(widgetId, views);
    }

    private static int resId(Context context, String name) {
        return context.getResources().getIdentifier(name, "id", context.getPackageName());
    }
}
