package com.nurvyymelon.meowmood;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static final String EXTRA_QUICK_MOOD = "extra_quick_mood";
    public static volatile String pendingQuickMood = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MeowMoodPlugin.class);
        super.onCreate(savedInstanceState);
        handleQuickMoodIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleQuickMoodIntent(intent);
    }

    private void handleQuickMoodIntent(Intent intent) {
        if (intent == null) return;
        String mood = intent.getStringExtra(EXTRA_QUICK_MOOD);
        if (mood != null && !mood.isEmpty()) {
            pendingQuickMood = mood;
            MeowMoodPlugin.emitQuickMoodLaunch(mood);
        }
    }
}
