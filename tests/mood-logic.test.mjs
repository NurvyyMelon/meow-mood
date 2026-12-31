import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MOODS,
  ACTIVITY_TAGS,
  JOURNAL_PROMPTS,
  BREATHING_PRESETS,
  CALM_SOUNDS,
  ROOM_SCENES,
  THEMES,
  ACHIEVEMENTS,
  getLevelInfo,
  getGreetingByHour,
  computeStreak,
  buildYearInPixels,
  computeMoodStats,
  generateCatListenerReply,
  encodeMeowPassport,
  decodeMeowPassport,
  hashPin,
} from '../mood-logic.js';
import { GRID_WIDTH, GRID_HEIGHT, PALETTE_IDS, PALETTES, SPRITE_PACK, WEARABLES } from '../cat-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

async function runTests() {
  // 1. All 6 Stereo 44.1kHz Healing Soundscapes exist as valid Stereo 16-bit WAVs
  assert.equal(CALM_SOUNDS.length, 6, 'Must include 6 healing soundscapes');
  let totalWavBytes = 0;
  for (const s of CALM_SOUNDS) {
    const wavPath = path.join(ROOT, 'android-resources', 'sounds', `${s.id}.wav`);
    const buf = await readFile(wavPath);
    totalWavBytes += buf.length;
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF', `${s.id}.wav RIFF header`);
    assert.equal(buf.toString('ascii', 8, 12), 'WAVE', `${s.id}.wav WAVE header`);
    assert.equal(buf.readUInt16LE(22), 2, `${s.id}.wav must be Stereo (2 channels)`);
    assert.equal(buf.readUInt32LE(24), 44100, `${s.id}.wav sample rate`);
    assert.equal(buf.readUInt16LE(34), 16, `${s.id}.wav 16-bit PCM`);
    assert.ok(buf.length > 2_000_000, `${s.id}.wav should be full HD stereo (>2MB)`);
  }

  // 2. All 6 HD pixel scenes & 3 launcher icons exist as valid PNGs
  assert.equal(ROOM_SCENES.length, 6, 'Must include 6 HD pixel scenes');
  for (const sc of ROOM_SCENES) {
    const png = await readFile(path.join(ROOT, sc.file.replace('./', '')));
    assert.equal(png[0], 137, `${sc.id} PNG signature`);
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${sc.id} PNG header`);
  }
  for (const rel of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'android-resources/ic_stat_mood.png']) {
    const png = await readFile(path.join(ROOT, rel));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${rel} valid PNG`);
  }

  // 3. 10 MeowVerse cats, 8 animations (24x24), 24 wearables, 6 moods, 5 themes, 10 badges
  assert.equal(PALETTE_IDS.length, 10, 'Must include 10 MeowVerse cat coats');
  for (const id of PALETTE_IDS) assert.ok(PALETTES[id]?.colors?.B, `Palette ${id} valid`);
  for (const pose of ['idle', 'blink', 'purr', 'paw', 'sleep', 'happy', 'comfort', 'scratch']) {
    const anim = SPRITE_PACK.animations[pose];
    assert.ok(anim, `Animation ${pose} exists`);
    assert.equal(anim.frames.length, 4, `${pose} has 4 frames`);
    for (const frame of anim.frames) {
      assert.equal(frame.length, GRID_HEIGHT, `${pose} height == 24`);
      for (const row of frame) assert.equal(row.length, GRID_WIDTH, `${pose} row width == 24`);
    }
  }
  assert.equal(WEARABLES.length, 24);
  assert.equal(MOODS.length, 6);
  assert.equal(ACTIVITY_TAGS.length, 14);
  assert.ok(JOURNAL_PROMPTS.length >= 20);
  assert.equal(BREATHING_PRESETS.length, 3);
  assert.equal(THEMES.length, 5);
  assert.equal(ACHIEVEMENTS.length, 10);

  // 4. Streak & Year in Pixels & Mood Analytics
  const entries = {
    '2026-12-27': { dateKey: '2026-12-27', mood: 'okay', tags: ['work'], gratitudes: ['Kopi'], note: 'Kerja santai' },
    '2026-12-28': { dateKey: '2026-12-28', mood: 'cozy', tags: ['coffee', 'music'], gratitudes: ['Hujan', 'Musik'], note: 'Adem banget' },
    '2026-12-29': { dateKey: '2026-12-29', mood: 'radiant', tags: ['coffee', 'win'], gratitudes: ['Berhasil!'], photoDataUrl: 'data:image/jpeg;base64,xx' },
    '2026-12-31': { dateKey: '2026-12-31', mood: 'anxious', tags: ['late'], gratitudes: [] },
  };
  const streak = computeStreak(entries, '2026-12-31');
  assert.equal(streak.currentStreak, 1);
  assert.equal(streak.bestStreak, 3);

  const stats = computeMoodStats(entries, '2026-12-31', 14);
  assert.equal(stats.totalEntries, 4);
  assert.equal(stats.trend.length, 14);
  assert.equal(stats.gratitudeTotal, 4);
  assert.equal(stats.photoEntries, 1);
  assert.equal(stats.tagInsights[0].id, 'win', 'Highest mood tag ranked first');

  const yip = buildYearInPixels(entries, 2026);
  assert.equal(yip.length, 12);
  assert.equal(yip[1].daysInMonth, 28); // Feb 2026 = 28 days
  assert.equal(yip[11].cells[30].mood, 'anxious'); // Dec 31

  // 5. Kucing Pendengar empathy engine
  const workReply = generateCatListenerReply({ moodId: 'tired', note: 'Capek banget revisi deadline kantor', catName: 'Milo', rng: () => 0.1 });
  assert.ok(workReply.includes('Milo'), 'Reply includes cat name');
  const heavyReply = generateCatListenerReply({ moodId: 'sad', note: '', catName: 'Mochi', gratitudeCount: 1, rng: () => 0.1 });
  assert.ok(heavyReply.includes('syukuri'), 'Acknowledges gratitude on heavy mood');

  // 6. Leveling, Greeting, Meow Passport & PIN Hash
  assert.ok(getLevelInfo(250).level >= 3);
  assert.ok(getGreetingByHour(22).greeting.includes('Malam'));

  const passport = encodeMeowPassport({
    catName: 'Mochi ✨',
    coat: 'sakura',
    equipped: { head: 'acc-bow', eyes: 'acc-glasses', neck: 'acc-scarf' },
    level: 5,
  });
  assert.ok(passport.startsWith('MEOW-'));
  const decoded = decodeMeowPassport(passport);
  assert.equal(decoded.catName, 'Mochi ✨');
  assert.equal(decoded.coat, 'sakura');
  assert.equal(decoded.equipped.head, 'acc-bow');
  assert.equal(decodeMeowPassport(`${passport}TAMPERED`), null, 'Tampered passport rejected');

  const h1 = hashPin('1234');
  assert.equal(h1.length, 16);
  assert.equal(h1, hashPin('1234'));
  assert.notEqual(h1, hashPin('4321'));
  assert.equal(hashPin('12'), '');

  // 7. Native Android classes, widget XMLs & CI workflow present
  for (const rel of [
    'android-native/MainActivity.java',
    'android-native/MeowMoodPlugin.java',
    'android-native/MoodReminderScheduler.java',
    'android-native/MoodReminderReceiver.java',
    'android-native/CalmAmbientService.java',
    'android-native/MeowMoodWidgetProvider.java',
    'android-native/PixelCatWidgetRenderer.java',
    'android-native/res/meow_mood_widget.xml',
    'android-native/res/meow_mood_widget_info.xml',
    'android-native/res/widget_btn_pill.xml',
    '.github/workflows/build-apk.yml',
  ]) {
    await access(path.join(ROOT, rel));
  }

  // 8. Every DOM ID referenced via $('...') in app.js exists in index.html
  const htmlSrc = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  const appSrc = await readFile(path.join(ROOT, 'app.js'), 'utf8');
  const htmlIds = new Set([...htmlSrc.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const appUsedIds = [...new Set([...appSrc.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]))];
  const dynamicPermIds = new Set(['btnReqNotifPerm', 'btnOpenExactPerm', 'btnOpenBatteryPerm']);
  const missingIds = appUsedIds.filter((id) => !htmlIds.has(id) && !dynamicPermIds.has(id));
  assert.deepEqual(missingIds, [], `All DOM IDs in app.js must exist in index.html (missing: ${missingIds.join(', ')})`);

  console.log(`All MeowMood v1.0.0 tests PASSED! (${appUsedIds.length} DOM IDs verified, 6 stereo healing WAVs = ${(totalWavBytes / 1024 / 1024).toFixed(2)} MB)`);
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
