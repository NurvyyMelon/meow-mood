/**
 * Configures the generated Capacitor Android project for MeowMood v1.0.0 APK:
 *  - Bundles all 6 True-Stereo 44.1kHz Healing Soundscape WAVs into res/raw/
 *  - Installs 7 native Java classes (Reminder Scheduler/Receiver, CalmAmbientService, Home Widget, MeowVerse Bridge)
 *  - Copies widget XML resources, status-bar cat icon, and launcher icons
 *  - Patches AndroidManifest.xml with permissions, services, receivers & dual MeowVerse package queries
 *  - Configures noCompress += ['wav'] & optional release signing
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const androidRes = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
const manifestPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

const SOUND_FILES = [
  'mood_01_cat_purr.wav',
  'mood_02_rain_diary.wav',
  'mood_03_lofi_journal.wav',
  'mood_04_sakura_musicbox.wav',
  'mood_05_night_meadow.wav',
  'mood_06_fireplace_tea.wav',
];

const JAVA_FILES = [
  'MainActivity.java',
  'MeowMoodPlugin.java',
  'MoodReminderScheduler.java',
  'MoodReminderReceiver.java',
  'CalmAmbientService.java',
  'MeowMoodWidgetProvider.java',
  'PixelCatWidgetRenderer.java',
];

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function copyResources() {
  const rawDir = path.join(androidRes, 'raw');
  const drawableDir = path.join(androidRes, 'drawable');
  const layoutDir = path.join(androidRes, 'layout');
  const xmlDir = path.join(androidRes, 'xml');
  await fs.mkdir(rawDir, { recursive: true });
  await fs.mkdir(drawableDir, { recursive: true });
  await fs.mkdir(layoutDir, { recursive: true });
  await fs.mkdir(xmlDir, { recursive: true });

  for (const file of SOUND_FILES) {
    await fs.copyFile(path.join(rootDir, 'android-resources', 'sounds', file), path.join(rawDir, file));
  }
  await fs.copyFile(path.join(rootDir, 'android-resources', 'ic_stat_mood.png'), path.join(drawableDir, 'ic_stat_mood.png'));

  const widgetResSrc = path.join(rootDir, 'android-native', 'res');
  await fs.copyFile(path.join(widgetResSrc, 'meow_mood_widget.xml'), path.join(layoutDir, 'meow_mood_widget.xml'));
  await fs.copyFile(path.join(widgetResSrc, 'meow_mood_widget_info.xml'), path.join(xmlDir, 'meow_mood_widget_info.xml'));
  await fs.copyFile(path.join(widgetResSrc, 'widget_btn_pill.xml'), path.join(drawableDir, 'widget_btn_pill.xml'));

  console.log(`Copied ${SOUND_FILES.length} stereo healing WAVs, status icon & widget XMLs.`);
}

async function copyLauncherIcons() {
  const stdIcon = path.join(rootDir, 'icons', 'icon-512.png');
  const maskIcon = path.join(rootDir, 'icons', 'icon-maskable-512.png');
  const mipmapDirs = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];

  for (const dirName of mipmapDirs) {
    const dir = path.join(androidRes, dirName);
    if (!(await exists(dir))) continue;
    await fs.copyFile(stdIcon, path.join(dir, 'ic_launcher.png'));
    await fs.copyFile(stdIcon, path.join(dir, 'ic_launcher_round.png'));
    await fs.copyFile(maskIcon, path.join(dir, 'ic_launcher_foreground.png'));
  }

  await fs.writeFile(
    path.join(androidRes, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F7F2FF</color>\n</resources>\n`,
    'utf8',
  );
  console.log('Updated Android launcher icons with pixel cat mood icon.');
}

async function installNativeClasses() {
  const srcDir = path.join(rootDir, 'android-native');
  const destDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'java', 'com', 'nurvyymelon', 'meowmood');
  await fs.mkdir(destDir, { recursive: true });
  for (const file of JAVA_FILES) {
    await fs.copyFile(path.join(srcDir, file), path.join(destDir, file));
  }
  console.log(`Installed ${JAVA_FILES.length} native Java classes.`);
}

async function patchAndroidManifest() {
  let xml = await fs.readFile(manifestPath, 'utf8');

  const requiredPermissions = [
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.VIBRATE',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  ];

  const missing = requiredPermissions.filter((p) => !xml.includes(p));
  if (missing.length > 0) {
    const block = missing.map((p) => `    <uses-permission android:name="${p}" />`).join('\n');
    xml = xml.replace('</manifest>', `${block}\n</manifest>`);
  }

  if (!xml.includes('CalmAmbientService')) {
    const components = `        <service
            android:name=".CalmAmbientService"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback" />

        <receiver
            android:name=".MoodReminderReceiver"
            android:exported="true"
            android:directBootAware="true">
            <intent-filter>
                <action android:name="com.nurvyymelon.meowmood.ACTION_FIRE_REMINDER" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>

        <receiver
            android:name=".MeowMoodWidgetProvider"
            android:exported="true"
            android:label="MeowMood MEOW.OS">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="com.nurvyymelon.meowmood.WIDGET_PET_CAT" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/meow_mood_widget_info" />
        </receiver>
    </application>`;
    xml = xml.replace('    </application>', components);
  }

  if (!xml.includes('com.nurvyymelon.meowminum')) {
    const queriesBlock = `    <queries>
        <package android:name="com.nurvyymelon.meowminum" />
        <package android:name="com.nurvyymelon.meowalarm" />
    </queries>
</manifest>`;
    xml = xml.replace('</manifest>', queriesBlock);
  }

  await fs.writeFile(manifestPath, xml, 'utf8');
  console.log('Patched AndroidManifest.xml with Reminder, CalmAmbientService, Widget & MeowVerse queries.');
}

async function patchStyles() {
  const stylesPath = path.join(androidRes, 'values', 'styles.xml');
  if (!(await exists(stylesPath))) return;
  const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">#7C3AED</item>
        <item name="colorPrimaryDark">#F7F2FF</item>
        <item name="colorAccent">#7C3AED</item>
        <item name="android:statusBarColor">#F7F2FF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:navigationBarColor">#FCF9FF</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">#F7F2FF</item>
        <item name="android:statusBarColor">#F7F2FF</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:navigationBarColor">#FCF9FF</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">#F7F2FF</item>
    </style>
</resources>
`;
  await fs.writeFile(stylesPath, stylesXml, 'utf8');
}

async function patchBuildGradle() {
  const gradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');
  if (!(await exists(gradlePath))) return;
  let gradle = await fs.readFile(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 10');
  gradle = gradle.replace(/versionName\s+"[^"]+"/, 'versionName "1.0.0"');

  if (!gradle.includes('androidResources')) {
    gradle = gradle.replace(
      /    buildTypes \{/,
      `    androidResources {\n        noCompress += ['wav']\n    }\n    buildTypes {`,
    );
  }

  if (!gradle.includes('signingConfigs')) {
    const signingAndBuildTypes = `    signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && new File(ksPath).exists()) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
                storeType "PKCS12"
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`;
    gradle = gradle.replace(/    buildTypes \{\s*\r?\n\s*release \{/, signingAndBuildTypes);
  }

  await fs.writeFile(gradlePath, gradle, 'utf8');
  console.log('Updated android/app/build.gradle (v1.0.0, code 10, noCompress wav).');
}

async function main() {
  await copyResources();
  await copyLauncherIcons();
  await installNativeClasses();
  await patchAndroidManifest();
  await patchStyles();
  await patchBuildGradle();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
