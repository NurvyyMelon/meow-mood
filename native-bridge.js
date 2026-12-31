/**
 * MeowMood v1.0.0 — Native Android Capacitor Bridge & MeowVerse Hub
 * Connects WebView to:
 *  - Daily Check-in Reminder Notification (MoodReminderScheduler + AlarmManager)
 *  - Native CalmAmbientService (background stereo healing soundscapes + auto-stop timer)
 *  - Interactive Pixel-Cat Home Screen Widget (MeowMoodWidgetProvider)
 *  - Dual MeowVerse Cross-App Bridge (MeowMinum + MeowAlarm detection & direct launch!)
 */

export const MEOWVERSE_APPS = {
  meowminum: {
    id: 'meowminum',
    name: 'MeowMinum',
    emoji: '💧',
    packageName: 'com.nurvyymelon.meowminum',
    apkUrl: 'https://github.com/NurvyyMelon/meow-minum/releases/latest/download/MeowMinum.apk',
    webUrl: 'https://nurvyymelon.github.io/meow-minum/',
    tagline: 'Minum air biar segar & mood ikutan stabil!',
  },
  meowalarm: {
    id: 'meowalarm',
    name: 'MeowAlarm',
    emoji: '⏰',
    packageName: 'com.nurvyymelon.meowalarm',
    apkUrl: 'https://github.com/NurvyyMelon/meow-alarm/releases/latest/download/MeowAlarm.apk',
    webUrl: 'https://nurvyymelon.github.io/meow-alarm/',
    tagline: 'Sehabis jurnal malam, pasang alarm & tidur nyenyak!',
  },
};

function getPlugin() {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return null;
  return cap.Plugins?.MeowMood || null;
}

export function isNativeAndroid() {
  return !!getPlugin();
}

export async function initNativeBridge({ onQuickMoodLaunch, onCalmStopped } = {}) {
  const plugin = getPlugin();
  if (!plugin) return false;
  try {
    await plugin.addListener('quickMoodLaunch', (data) => onQuickMoodLaunch?.(data));
    await plugin.addListener('calmStopped', (data) => onCalmStopped?.(data));
  } catch {}
  return true;
}

export async function consumePendingQuickMood() {
  const plugin = getPlugin();
  if (!plugin || typeof plugin.getPendingQuickMood !== 'function') return null;
  try {
    const res = await plugin.getPendingQuickMood();
    return res?.mood || null;
  } catch {
    return null;
  }
}

export async function syncNativeReminder({
  enabled = true,
  hour = 21,
  minute = 0,
  catName = 'Mochi',
} = {}) {
  const plugin = getPlugin();
  if (!plugin) return { ok: false };
  try {
    return await plugin.syncReminder({
      enabled: !!enabled,
      hour: Number(hour) || 21,
      minute: Number(minute) || 0,
      catName,
    });
  } catch {
    return { ok: false };
  }
}

export async function syncNativeWidget({
  catName = 'Mochi',
  coat = 'ginger',
  theme = 'lavender',
  streak = 0,
  level = 1,
  todayMoodLabel = 'Belum check-in',
  todayMoodEmoji = '🐾',
  todayPose = 'idle',
  speech = 'Gimana harimu cuy?',
  totalEntries = 0,
} = {}) {
  const plugin = getPlugin();
  if (!plugin || typeof plugin.syncWidget !== 'function') return false;
  try {
    await plugin.syncWidget({
      catName,
      coat,
      theme,
      streak: Number(streak) || 0,
      level: Number(level) || 1,
      todayMoodLabel,
      todayMoodEmoji,
      todayPose,
      speech,
      totalEntries: Number(totalEntries) || 0,
    });
    return true;
  } catch {
    return false;
  }
}

export async function startNativeCalmAmbient({ soundId = 'mood_01_cat_purr', volume = 65, timerMinutes = 30 } = {}) {
  const plugin = getPlugin();
  if (!plugin) return false;
  try {
    await plugin.startCalmAmbient({
      soundId,
      volume: Number(volume) || 65,
      timerMinutes: Number(timerMinutes) || 0,
    });
    return true;
  } catch {
    return false;
  }
}

export async function setNativeCalmVolume(volume = 65) {
  const plugin = getPlugin();
  if (!plugin) return false;
  try {
    await plugin.setCalmVolume({ volume: Number(volume) || 65 });
    return true;
  } catch {
    return false;
  }
}

export async function stopNativeCalmAmbient() {
  const plugin = getPlugin();
  if (!plugin) return false;
  try {
    await plugin.stopCalmAmbient();
    return true;
  } catch {
    return false;
  }
}

export async function getNativePermissionsStatus() {
  const plugin = getPlugin();
  if (!plugin) {
    return { native: false, notifications: 'web', exactAlarm: 'web', batteryOptimized: false };
  }
  try {
    const res = await plugin.getPermissionsStatus();
    return { native: true, ...res };
  } catch {
    return { native: true, notifications: 'unknown', exactAlarm: 'unknown', batteryOptimized: false };
  }
}

export async function requestNativeNotificationPermission() {
  const plugin = getPlugin();
  if (!plugin) return false;
  try { await plugin.requestNotificationPermission(); return true; } catch { return false; }
}

export async function openNativeExactAlarmSettings() {
  const plugin = getPlugin();
  if (!plugin) return false;
  try { await plugin.openExactAlarmSettings(); return true; } catch { return false; }
}

export async function openNativeBatterySettings() {
  const plugin = getPlugin();
  if (!plugin) return false;
  try { await plugin.openBatterySettings(); return true; } catch { return false; }
}

export async function getMeowVerseStatus() {
  const plugin = getPlugin();
  if (!plugin || typeof plugin.getMeowVerseStatus !== 'function') {
    return {
      native: false,
      meowminum: { installed: false, versionName: '' },
      meowalarm: { installed: false, versionName: '' },
    };
  }
  try {
    const res = await plugin.getMeowVerseStatus();
    return {
      native: true,
      meowminum: { installed: !!res?.meowminumInstalled, versionName: res?.meowminumVersion || '' },
      meowalarm: { installed: !!res?.meowalarmInstalled, versionName: res?.meowalarmVersion || '' },
    };
  } catch {
    return {
      native: true,
      meowminum: { installed: false, versionName: '' },
      meowalarm: { installed: false, versionName: '' },
    };
  }
}

export async function openMeowVersePartner(appId, { catName = 'Mochi', coat = 'ginger', preferWeb = false } = {}) {
  const app = MEOWVERSE_APPS[appId];
  if (!app) return { opened: false, mode: 'invalid' };
  const plugin = getPlugin();
  const fallbackUrl = preferWeb ? app.webUrl : app.apkUrl;

  if (plugin && typeof plugin.openMeowVerseApp === 'function') {
    try {
      return await plugin.openMeowVerseApp({
        packageName: app.packageName,
        catName,
        coat,
        fallbackUrl,
      });
    } catch {}
  }

  if (typeof window !== 'undefined') {
    window.open(preferWeb ? app.webUrl : app.apkUrl, '_blank', 'noopener');
  }
  return { opened: true, mode: 'web' };
}

export async function openExternalUrl(url) {
  const plugin = getPlugin();
  if (plugin && typeof plugin.openExternalUrl === 'function') {
    try { await plugin.openExternalUrl({ url }); return true; } catch {}
  }
  if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  return true;
}
