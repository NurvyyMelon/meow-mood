/**
 * MeowMood v1.0.0 — Main Mobile App Controller (MeowVerse Edition)
 * Features:
 *  - Mood Check-in (6 expressive moods, 14 tags, 20+ prompts, 3 gratitudes, Polaroid photo)
 *  - Offline Empathetic "Kucing Pendengar" Reply Engine
 *  - Diary Timeline + Search/Filter + Shareable PNG Polaroid Card
 *  - Toples Emosi (Mood Jar Canvas) + 365-Day Year in Pixels + Mood Analytics
 *  - Mesin Cakar Stres (Stress Shredder w/ claw animation, particle confetti & SFX)
 *  - Napas Purr ASMR (3 Guided Breathing presets + Purr soundscape)
 *  - 6 True-Stereo 44.1kHz Healing Soundscapes (Native Background Service + Web Audio)
 *  - 10 MeowVerse Pixel Cats, 24 Wearables, 6 HD Pixel Scenes, 4 Snacks, 10 Achievements
 *  - 4-Digit Privacy PIN Lock, Daily Reminder, Meow Passport Offline Sync, JSON Backup/Restore
 */
import {
  MOODS,
  MOOD_BY_ID,
  ACTIVITY_TAGS,
  TAG_BY_ID,
  JOURNAL_PROMPTS,
  BREATHING_PRESETS,
  CALM_SOUNDS,
  ROOM_SCENES,
  THEMES,
  CAT_SNACKS,
  ACHIEVEMENTS,
  getLevelInfo,
  getGreetingByHour,
  toDateKey,
  formatDateIndo,
  getMonthFullLabel,
  computeStreak,
  buildYearInPixels,
  computeMoodStats,
  generateCatListenerReply,
  encodeMeowPassport,
  decodeMeowPassport,
  hashPin,
} from './mood-logic.js';
import { PALETTE_IDS, PALETTES, WEARABLES, WEARABLES_BY_ID } from './cat-data.js';
import { createCatStage, drawCatFrame } from './cat-canvas.js';
import {
  unlockAudio,
  getActiveCalmSoundId,
  playCalmSoundscape,
  setCalmSoundVolume,
  stopCalmSoundscape,
  playMeowSfx,
  playScratchShredSfx,
  playSparkleSfx,
  playBreathChime,
} from './sound-engine.js';
import {
  isNativeAndroid,
  initNativeBridge,
  consumePendingQuickMood,
  syncNativeReminder,
  syncNativeWidget,
  startNativeCalmAmbient,
  setNativeCalmVolume,
  stopNativeCalmAmbient,
  getNativePermissionsStatus,
  requestNativeNotificationPermission,
  openNativeExactAlarmSettings,
  openNativeBatterySettings,
  getMeowVerseStatus,
  openMeowVersePartner,
} from './native-bridge.js';

const STORAGE_KEY = 'meow_mood_state_v1';

const PET_LINES = [
  (n) => `Purrrr~ ${n} selalu dengerin kamu!`,
  (n) => `Elus terus cuy, enak nih~ 💕`,
  (n) => `Kamu hebat hari ini! 🐾`,
  (n) => `Meong~ jangan lupa minum air ya! 💧`,
  (n) => `${n} sayang sama kamu cuy~ ✨`,
  (n) => `Tarik napas pelan, semua bakal baik-baik aja 🌿`,
];

const SHRED_WIN_LINES = [
  (n) => `Srek! Srek! Krek!! ${n} udah nyakar bebanmu jadi debu pixel! Tarik napas lega ya cuy~ 🐾✨`,
  (n) => `BERES!! Kertas overthinking-nya udah hancur berkeping-keping di tangan ${n}! Kamu ringan lagi sekarang! 💜`,
  (n) => `Hiyyaaa!! ${n} nggak kasih ampun buat pikiran negatif hari ini! Minum air hangat yuk biar makin adem 🍵🐾`,
];

function createDefaultState() {
  return {
    version: 1,
    catName: 'Mochi',
    coat: 'ginger',
    theme: 'lavender',
    scene: 'starry_window',
    coins: 45,
    xp: 0,
    ownedWearables: ['acc-bow', 'acc-glasses', 'acc-scarf'],
    equipped: { head: null, eyes: null, neck: null },
    entries: {}, // keyed by YYYY-MM-DD
    shredCount: 0,
    breathSessions: 0,
    meowVerseLinked: false,
    reminder: { enabled: true, hour: 21, minute: 0 },
    pinHash: '',
    calmVolume: 65,
    calmTimerMin: 30,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    return {
      ...def,
      ...parsed,
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      reminder: { ...def.reminder, ...(parsed.reminder || {}) },
      entries: parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {},
      ownedWearables: Array.isArray(parsed.ownedWearables)
        ? Array.from(new Set([...def.ownedWearables, ...parsed.ownedWearables]))
        : def.ownedWearables,
    };
  } catch {
    return createDefaultState();
  }
}

let state = loadState();

// Runtime UI state
let editingDateKey = toDateKey();
let draftMood = null;
let draftTags = new Set();
let draftPhotoDataUrl = '';
let currentPromptIdx = Math.floor(Math.random() * JOURNAL_PROMPTS.length);
let timelineFilterMood = 'all';
let pixelsYear = new Date().getFullYear();
let selectedWearableSlot = 'head';
let activeBreathPresetId = BREATHING_PRESETS[0].id;
let breathRunning = false;
let breathTimerId = null;
let breathPhaseIdx = 0;
let breathSecLeft = 4;
let breathCycleDone = 0;
let activeSoundId = null;
let calmStopDeadline = 0;
let calmCountdownTimer = null;
let pinEntryBuffer = '';
let shredParticles = [];
let shredFxRaf = null;
let petIndex = 0;
let toastTimer = null;
let shareCardEntryKey = null;

// Live Pixel Cat Stages
const stages = {};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast('Penyimpanan penuh! Coba hapus foto lama atau export backup.');
  }
  syncWidgetNow();
}

function showToast(msg, ms = 2500) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

function vibrateSafe(pattern) {
  try { navigator?.vibrate?.(pattern); } catch {}
}

function syncAllCatStages() {
  const todayEntry = state.entries[toDateKey()];
  const moodPose = draftMood
    ? (MOOD_BY_ID[draftMood]?.pose || 'idle')
    : (todayEntry ? (MOOD_BY_ID[todayEntry.mood]?.pose || 'idle') : 'idle');

  Object.entries(stages).forEach(([name, st]) => {
    st.setCoat(state.coat);
    st.setEquipped(state.equipped);
    if (name === 'hero') st.setBasePose(moodPose);
  });
}

function applyThemeAndScene() {
  const themeObj = THEMES.find((t) => t.id === state.theme) || THEMES[0];
  document.documentElement.setAttribute('data-theme', themeObj.id);
  const meta = $('metaThemeColor');
  if (meta) meta.setAttribute('content', themeObj.color);

  const sceneObj = ROOM_SCENES.find((s) => s.id === state.scene) || ROOM_SCENES[0];
  const bgUrl = `url("${sceneObj.file}")`;
  const heroBg = $('heroSceneBg');
  if (heroBg) heroBg.style.backgroundImage = bgUrl;
  const profStage = $('catProfileStage');
  if (profStage) profStage.style.backgroundImage = bgUrl;
}

function getStatsSnapshot() {
  const todayKey = toDateKey();
  const streak = computeStreak(state.entries, todayKey);
  const stats = computeMoodStats(state.entries, todayKey, 14);
  return {
    ...stats,
    ...streak,
    shredCount: state.shredCount || 0,
    breathSessions: state.breathSessions || 0,
    meowVerseLinked: !!state.meowVerseLinked,
  };
}

function syncWidgetNow() {
  const todayKey = toDateKey();
  const todayEntry = state.entries[todayKey];
  const mood = todayEntry ? MOOD_BY_ID[todayEntry.mood] : null;
  const snap = getStatsSnapshot();
  const lvl = getLevelInfo(state.xp);
  syncNativeWidget({
    catName: state.catName,
    coat: state.coat,
    theme: state.theme,
    streak: snap.currentStreak,
    level: lvl.level,
    todayMoodLabel: mood ? mood.label : 'Belum check-in',
    todayMoodEmoji: mood ? mood.emoji : '🐾',
    todayPose: mood ? mood.pose : 'idle',
    speech: todayEntry?.catReply ? todayEntry.catReply.slice(0, 42) : 'Gimana harimu cuy?',
    totalEntries: snap.totalEntries,
  });
}

// =========================================================================
// NAVIGATION & TABS
// =========================================================================
function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabId}`));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));

  if (tabId === 'calendar') {
    renderTimeline();
    renderMoodJar();
    renderYearInPixels();
    renderStats();
  } else if (tabId === 'cat') {
    renderCatTab();
  } else if (tabId === 'settings') {
    renderSettingsTab();
  }
}

function switchSubtab(containerId, subId) {
  const bar = $(containerId);
  if (!bar) return;
  const parent = bar.closest('.tab-panel');
  bar.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b.dataset.sub === subId));
  parent.querySelectorAll('.subpanel').forEach((sp) => sp.classList.toggle('active', sp.id === `sub-${subId}`));
  if (subId === 'pixels') {
    renderMoodJar();
    renderYearInPixels();
  } else if (subId === 'stats') {
    renderStats();
  }
}

// =========================================================================
// TAB 1: HARI INI (HERO + CHECK-IN + KUCING PENDENGAR + MEOWVERSE)
// =========================================================================
function renderHero() {
  const now = new Date();
  const todayKey = toDateKey(now);
  const { greeting } = getGreetingByHour(now.getHours());
  const snap = getStatsSnapshot();
  const lvl = getLevelInfo(state.xp);
  const todayEntry = state.entries[todayKey];
  const todayMood = todayEntry ? MOOD_BY_ID[todayEntry.mood] : null;

  $('brandSub').textContent = `${state.catName} siap dengerin ceritamu`;
  $('noteCatNameLabel').textContent = state.catName;
  $('heroGreeting').textContent = greeting;
  $('heroDateLabel').textContent = formatDateIndo(editingDateKey);
  $('btnBackToToday').classList.toggle('hidden', editingDateKey === todayKey);

  $('todayMoodPill').textContent = todayMood
    ? `${todayMood.emoji} Mood hari ini: ${todayMood.label}`
    : '🐾 Belum check-in hari ini';
  $('heroStreakPill').textContent = `🔥 ${snap.currentStreak} hari`;
  $('heroLevelPill').textContent = `⭐ Lv.${lvl.level}`;
  $('heroCoinPill').textContent = `🐟 ${state.coins}`;

  syncAllCatStages();
}

function loadCheckinFormForDate(dateKey) {
  editingDateKey = dateKey;
  const todayKey = toDateKey();
  const existing = state.entries[dateKey] || null;

  $('editingDateBadge').textContent = dateKey === todayKey ? 'Hari Ini' : formatDateIndo(dateKey);
  $('checkinCardTitle').textContent = existing
    ? (dateKey === todayKey ? 'Edit cerita hari ini' : `Edit cerita ${formatDateIndo(dateKey)}`)
    : (dateKey === todayKey ? 'Gimana perasaanmu hari ini?' : `Catat mood ${formatDateIndo(dateKey)}`);

  draftMood = existing?.mood || null;
  draftTags = new Set(existing?.tags || []);
  draftPhotoDataUrl = existing?.photoDataUrl || '';

  $('noteInput').value = existing?.note || '';
  const grats = existing?.gratitudes || ['', '', ''];
  $('gratitude1').value = grats[0] || '';
  $('gratitude2').value = grats[1] || '';
  $('gratitude3').value = grats[2] || '';
  $('gratitudeDetails').open = grats.some((g) => String(g || '').trim().length > 0);

  updatePhotoPreviewUI();
  renderMoodGrid();
  renderActivityTags();
  $('journalPromptText').textContent = JOURNAL_PROMPTS[currentPromptIdx % JOURNAL_PROMPTS.length];

  $('btnSaveCheckin').textContent = existing
    ? '💾 Perbarui Cerita Ini'
    : '💜 Simpan Cerita Hari Ini (+20 XP, +15 🐟)';

  renderCatReplyBox(existing);
  renderHero();
}

function renderMoodGrid() {
  const grid = $('moodGrid');
  grid.innerHTML = MOODS.map((m) => `
    <button
      type="button"
      class="mood-btn ${draftMood === m.id ? 'selected' : ''}"
      data-mood="${m.id}"
      style="--mood-color:${m.color};--mood-bg:${m.softBg}"
    >
      <span class="m-ico">${m.emoji}</span>
      <span class="m-lbl">${m.label}</span>
    </button>
  `).join('');
}

function renderActivityTags() {
  const cloud = $('activityTagCloud');
  cloud.innerHTML = ACTIVITY_TAGS.map((t) => `
    <button
      type="button"
      class="tag-chip ${draftTags.has(t.id) ? 'active' : ''}"
      data-tag="${t.id}"
    >${t.emoji} ${t.label}</button>
  `).join('');
}

function updatePhotoPreviewUI() {
  const has = !!draftPhotoDataUrl;
  $('polaroidPreviewWrap').classList.toggle('hidden', !has);
  $('btnRemovePhoto').classList.toggle('hidden', !has);
  if (has) $('polaroidPreviewImg').src = draftPhotoDataUrl;
}

function renderCatReplyBox(entry) {
  const card = $('catReplyCard');
  if (!entry || !entry.catReply) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');
  $('catReplyAuthor').textContent = `🐾 Balasan ${state.catName}`;
  $('catReplyText').textContent = entry.catReply;
  const heavy = ['sad', 'anxious', 'tired'].includes(entry.mood);
  $('catReplySupportRow').classList.toggle('hidden', !heavy);
}

function handleSaveCheckin() {
  unlockAudio();
  if (!draftMood) {
    showToast('Pilih ekspresi mood-mu dulu ya cuy! ✨');
    return;
  }

  const isNew = !state.entries[editingDateKey];
  const note = $('noteInput').value.trim();
  const gratitudes = [
    $('gratitude1').value.trim(),
    $('gratitude2').value.trim(),
    $('gratitude3').value.trim(),
  ].filter(Boolean);
  const tags = Array.from(draftTags);

  const catReply = generateCatListenerReply({
    moodId: draftMood,
    tags,
    note,
    catName: state.catName,
    gratitudeCount: gratitudes.length,
  });

  state.entries[editingDateKey] = {
    dateKey: editingDateKey,
    mood: draftMood,
    tags,
    note,
    gratitudes,
    photoDataUrl: draftPhotoDataUrl || '',
    catReply,
    updatedAt: Date.now(),
  };

  let rewardMsg = 'Cerita berhasil diperbarui! 💾';
  if (isNew) {
    const bonusXp = gratitudes.length > 0 ? 10 : 0;
    const totalXp = 20 + bonusXp;
    state.xp += totalXp;
    state.coins += 15;
    rewardMsg = `Tersimpan! +${totalXp} XP & +15 🐟 Koin Ikan!`;
  }

  saveState();
  playSparkleSfx();
  vibrateSafe(40);

  const moodObj = MOOD_BY_ID[draftMood];
  stages.hero?.triggerTemporaryPose(moodObj?.pose || 'happy', 2400);
  stages.hero?.spawnParticles(moodObj?.particle || 'heart', 9);
  $('catSpeech').textContent = `${moodObj?.emoji || '🐾'} Ceritamu kusimpan!`;

  loadCheckinFormForDate(editingDateKey);
  showToast(rewardMsg, 3000);
}

function handlePhotoSelected(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
        else { w = Math.round((w * maxDim) / h); h = maxDim; }
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      draftPhotoDataUrl = c.toDataURL('image/jpeg', 0.76);
      updatePhotoPreviewUI();
      showToast('Foto Polaroid siap ditempel! 📸');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// =========================================================================
// TAB 2: TIMELINE + MOOD JAR + YEAR IN PIXELS + STATS
// =========================================================================
function renderTimeline() {
  const filterWrap = $('timelineMoodFilters');
  filterWrap.innerHTML = [
    `<button type="button" class="tag-chip ${timelineFilterMood === 'all' ? 'active' : ''}" data-filter="all">Semua</button>`,
    ...MOODS.map((m) => `
      <button type="button" class="tag-chip ${timelineFilterMood === m.id ? 'active' : ''}" data-filter="${m.id}">${m.emoji} ${m.shortLabel}</button>
    `),
  ].join('');

  const query = ($('timelineSearch').value || '').trim().toLowerCase();
  const entries = Object.values(state.entries)
    .filter((e) => e && MOOD_BY_ID[e.mood])
    .filter((e) => timelineFilterMood === 'all' || e.mood === timelineFilterMood)
    .filter((e) => {
      if (!query) return true;
      const hay = `${e.note || ''} ${(e.gratitudes || []).join(' ')} ${(e.tags || []).join(' ')} ${formatDateIndo(e.dateKey)}`.toLowerCase();
      return hay.includes(query);
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  $('emptyTimeline').classList.toggle('hidden', entries.length > 0);
  const list = $('timelineList');
  list.innerHTML = entries.map((e) => {
    const m = MOOD_BY_ID[e.mood];
    const tagsHtml = (e.tags || []).map((tid) => {
      const t = TAG_BY_ID[tid];
      return t ? `<span class="diary-tag-pill">${t.emoji} ${escapeHtml(t.label)}</span>` : '';
    }).join('');
    const gratsHtml = (e.gratitudes || []).length
      ? `<div class="diary-gratitudes"><strong>💛 Disyukuri:</strong><br/>${e.gratitudes.map((g, idx) => `${idx + 1}. ${escapeHtml(g)}`).join('<br/>')}</div>`
      : '';
    const photoHtml = e.photoDataUrl
      ? `<img class="diary-photo" src="${e.photoDataUrl}" alt="Kenangan ${escapeHtml(e.dateKey)}" />`
      : '';
    const replyHtml = e.catReply
      ? `<div class="diary-reply">🐾 <strong>${escapeHtml(state.catName)}:</strong> ${escapeHtml(e.catReply)}</div>`
      : '';
    return `
      <article class="diary-card" style="--entry-color:${m.color};--entry-bg:${m.softBg}">
        <div class="diary-top">
          <span class="diary-date">📅 ${escapeHtml(formatDateIndo(e.dateKey))}</span>
          <span class="diary-mood-badge">${m.emoji} ${m.label}</span>
        </div>
        ${e.note ? `<p class="diary-note">${escapeHtml(e.note)}</p>` : ''}
        ${tagsHtml ? `<div class="diary-tags">${tagsHtml}</div>` : ''}
        ${photoHtml}
        ${gratsHtml}
        ${replyHtml}
        <div class="diary-actions">
          <button class="btn-ghost-xs" data-action="share" data-date="${e.dateKey}" type="button">📸 Kartu</button>
          <button class="btn-ghost-xs" data-action="edit" data-date="${e.dateKey}" type="button">✏️ Edit</button>
          <button class="btn-ghost-xs danger-text" data-action="delete" data-date="${e.dateKey}" type="button">🗑️</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderMoodJar() {
  const canvas = $('moodJarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const monthEntries = Object.values(state.entries)
    .filter((e) => e && e.dateKey.startsWith(monthPrefix) && MOOD_BY_ID[e.mood])
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  $('jarMonthBadge').textContent = `${getMonthFullLabel(now.getMonth()).slice(0, 3)} ${now.getFullYear()}`;
  $('jarSummarySub').textContent = monthEntries.length
    ? `${monthEntries.length} bintang emosi terkumpul di toples bulan ini!`
    : 'Check-in hari ini untuk menjatuhkan bintang pertama ke toples!';

  // Draw cozy glass jar silhouette
  ctx.save();
  // Cork lid
  ctx.fillStyle = '#c08457';
  ctx.fillRect(114, 14, 92, 18);
  ctx.fillStyle = '#9a633b';
  ctx.fillRect(114, 28, 92, 4);
  // Jar neck
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(104, 32, 112, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Jar body
  ctx.beginPath();
  ctx.roundRect(72, 48, 176, 128, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
  ctx.stroke();

  // Drop pixel stars / mood gems inside jar
  const cols = 7;
  monthEntries.slice(0, 35).forEach((entry, i) => {
    const m = MOOD_BY_ID[entry.mood];
    const row = Math.floor(i / cols);
    const col = i % cols;
    const jitterX = ((i * 19) % 7) - 3;
    const cx = 94 + col * 22 + jitterX;
    const cy = 156 - row * 21 - ((col % 2) * 3);

    // Draw chunky pixel star/gem
    ctx.fillStyle = m.color;
    ctx.fillRect(cx - 7, cy - 4, 14, 8);
    ctx.fillRect(cx - 4, cy - 7, 8, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(cx - 4, cy - 4, 3, 3);
  });

  // Glass highlight sheen
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(84, 62, 8, 92);
  ctx.restore();
}

function renderYearInPixels() {
  $('pixelsYearLabel').textContent = String(pixelsYear);
  $('pixelsLegend').innerHTML = MOODS.map((m) => `
    <span class="legend-item"><i class="legend-dot" style="background:${m.color}"></i>${m.shortLabel}</span>
  `).join('');

  const months = buildYearInPixels(state.entries, pixelsYear);
  const todayKey = toDateKey();
  const parts = ['<div class="px-hdr"></div>'];
  for (const mo of months) parts.push(`<div class="px-hdr">${mo.label}</div>`);

  for (let day = 1; day <= 31; day++) {
    parts.push(`<div class="px-day-num">${day}</div>`);
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const cell = months[mIdx].cells[day - 1];
      if (!cell.valid) {
        parts.push('<span class="px-cell invalid"></span>');
      } else {
        const moodObj = cell.mood ? MOOD_BY_ID[cell.mood] : null;
        const style = moodObj ? `style="background:${moodObj.color}"` : '';
        const cls = `px-cell ${moodObj ? 'filled' : ''} ${cell.dateKey === todayKey ? 'today-ring' : ''}`;
        parts.push(`<button type="button" class="${cls}" ${style} data-pxdate="${cell.dateKey}" title="${cell.dateKey}"></button>`);
      }
    }
  }
  $('yearPixelsGrid').innerHTML = parts.join('');
}

function showPixelDayDetail(dateKey) {
  const box = $('pixelDayDetail');
  const entry = state.entries[dateKey];
  box.classList.remove('hidden');
  if (!entry) {
    box.innerHTML = `
      <div class="card-head-row" style="margin-bottom:6px">
        <strong>📅 ${escapeHtml(formatDateIndo(dateKey))}</strong>
        <button class="btn-primary sm" data-fill-date="${dateKey}" type="button">✏️ Isi Mood Hari Ini</button>
      </div>
      <div style="color:var(--muted)">Belum ada catatan di tanggal ini.</div>
    `;
    return;
  }
  const m = MOOD_BY_ID[entry.mood];
  box.innerHTML = `
    <div class="card-head-row" style="margin-bottom:6px">
      <strong>📅 ${escapeHtml(formatDateIndo(dateKey))} • ${m.emoji} ${m.label}</strong>
      <button class="btn-soft-sm" data-fill-date="${dateKey}" type="button">✏️ Edit</button>
    </div>
    <div>${entry.note ? escapeHtml(entry.note) : '<em style="color:var(--muted)">Check-in tanpa catatan panjang</em>'}</div>
  `;
}

function renderStats() {
  const snap = getStatsSnapshot();
  $('statTotalEntries').textContent = String(snap.totalEntries);
  $('statCurrentStreak').textContent = `${snap.currentStreak}h`;
  $('statBestStreak').textContent = `${snap.bestStreak}h`;
  $('statAvgMood').textContent = snap.avgScore ? snap.avgScore.toFixed(1) : '-';

  // 14-day Trend Bar Chart
  $('moodTrendChart').innerHTML = snap.trend.map((pt) => {
    const pct = pt.score ? Math.round((pt.score / 5) * 100) : 8;
    const bg = pt.color || 'var(--border)';
    const dayNum = pt.dateKey.slice(8);
    return `
      <div class="trend-col" data-trend-date="${pt.dateKey}" title="${pt.shortDate}">
        <span class="trend-emo">${pt.emoji}</span>
        <div class="trend-bar" style="height:${pct}%;background:${bg}"></div>
        <span class="trend-day">${dayNum}</span>
      </div>
    `;
  }).join('');

  // Distribution Bars
  const maxCount = Math.max(1, ...Object.values(snap.counts));
  $('moodDistBars').innerHTML = MOODS.map((m) => {
    const c = snap.counts[m.id] || 0;
    const pct = Math.round((c / maxCount) * 100);
    return `
      <div class="dist-row">
        <span>${m.emoji} ${m.shortLabel}</span>
        <div class="dist-track"><div class="dist-fill" style="width:${pct}%;background:${m.color}"></div></div>
        <span class="mono-tag">${c}</span>
      </div>
    `;
  }).join('');

  // Tag Insights
  const insightEl = $('tagInsightList');
  if (!snap.tagInsights.length) {
    insightEl.innerHTML = '<div class="card-sub">Tambahkan tag aktivitas saat check-in biar kucingmu bisa membaca pola mood-mu!</div>';
  } else {
    insightEl.innerHTML = snap.tagInsights.slice(0, 6).map((t) => `
      <div class="insight-item">
        <span>${t.emoji} ${escapeHtml(t.label)} <span class="label-opt">(${t.count}x)</span></span>
        <span class="insight-score">⭐ ${t.avgScore.toFixed(1)}/5</span>
      </div>
    `).join('');
  }
}

// =========================================================================
// TAB 3: TENANG (MESIN CAKAR STRES + NAPAS PURR + 6 SUARA PENENANG)
// =========================================================================
function launchShredConfetti() {
  const canvas = $('shredFxCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const colors = ['#fff1f2', '#fecdd3', '#fda4af', '#f43f5e', '#fde68a', '#ddd6fe'];
  shredParticles = [];
  for (let i = 0; i < 42; i++) {
    shredParticles.push({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * (0.55 + Math.random() * 0.35),
      vx: (Math.random() - 0.5) * 210,
      vy: -(110 + Math.random() * 190),
      size: 5 + Math.floor(Math.random() * 7),
      color: colors[i % colors.length],
      age: 0,
      life: 950 + Math.random() * 450,
    });
  }
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(50, now - last);
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of shredParticles) {
      p.age += dt;
      p.vy += 320 * (dt / 1000);
      p.x += p.vx * (dt / 1000);
      p.y += p.vy * (dt / 1000);
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    shredParticles = shredParticles.filter((p) => p.age < p.life);
    if (shredParticles.length) shredFxRaf = requestAnimationFrame(loop);
    else shredFxRaf = null;
  }
  if (shredFxRaf) cancelAnimationFrame(shredFxRaf);
  shredFxRaf = requestAnimationFrame(loop);
}

function handleShredStress() {
  unlockAudio();
  const input = $('stressPaperInput');
  const txt = input.value.trim();
  if (!txt) {
    showToast('Tulis dulu unek-unek yang pengen dicakar cuy! 🐾');
    input.focus();
    return;
  }

  const slash = $('clawSlashOverlay');
  slash.classList.remove('hidden');
  input.classList.add('shredding');

  playScratchShredSfx();
  vibrateSafe([40, 50, 40, 50, 80]);
  stages.shred?.triggerTemporaryPose('scratch', 1500);
  stages.shred?.spawnParticles('claw', 10);
  launchShredConfetti();

  setTimeout(() => {
    input.value = '';
    input.classList.remove('shredding');
    slash.classList.add('hidden');

    state.shredCount = (state.shredCount || 0) + 1;
    state.xp += 10;
    state.coins += 5;
    saveState();
    renderHero();
    $('shredCountBadge').textContent = `🐾 ${state.shredCount}x`;

    const msgFn = SHRED_WIN_LINES[state.shredCount % SHRED_WIN_LINES.length];
    const box = $('shredResultMsg');
    box.textContent = msgFn(state.catName);
    box.classList.remove('hidden');
    stages.shred?.triggerTemporaryPose('purr', 1800);
    stages.shred?.spawnParticles('heart', 6);
    showToast('Beban tercakar habis! +10 XP, +5 🐟');
  }, 750);
}

// --- Guided Breathing Engine ---
function renderBreathPresets() {
  $('breathPresetRow').innerHTML = BREATHING_PRESETS.map((p) => `
    <button type="button" class="breath-preset-btn ${activeBreathPresetId === p.id ? 'active' : ''}" data-bpreset="${p.id}">
      ${p.emoji} ${p.name}
    </button>
  `).join('');
  if (!breathRunning) {
    const preset = BREATHING_PRESETS.find((p) => p.id === activeBreathPresetId) || BREATHING_PRESETS[0];
    $('breathPhaseLabel').textContent = preset.name;
    $('breathCountdown').textContent = String(preset.phases[0].seconds);
    $('breathHint').textContent = preset.desc;
    $('breathCyclePill').textContent = `Siklus 0 / ${preset.targetCycles}`;
  }
}

function stopBreathing({ completed = false } = {}) {
  breathRunning = false;
  if (breathTimerId) { clearInterval(breathTimerId); breathTimerId = null; }
  const orb = $('breathOrb');
  orb.classList.remove('inhale', 'hold', 'exhale', 'rest');
  $('btnToggleBreath').textContent = '▶ Mulai Latihan Napas';
  stages.breath?.setBasePose('idle');

  if (completed) {
    state.breathSessions = (state.breathSessions || 0) + 1;
    state.xp += 15;
    state.coins += 10;
    saveState();
    renderHero();
    playSparkleSfx();
    stages.breath?.triggerTemporaryPose('happy', 2400);
    stages.breath?.spawnParticles('star', 10);
    $('breathPhaseLabel').textContent = '✨ Sesi Napas Selesai!';
    $('breathHint').textContent = `${state.catName} bangga banget, detak jantungmu sekarang lebih tenang~ (+15 XP, +10 🐟)`;
    showToast('Napas Purr selesai! +15 XP, +10 🐟');
  }
}

function startBreathing() {
  unlockAudio();
  const preset = BREATHING_PRESETS.find((p) => p.id === activeBreathPresetId) || BREATHING_PRESETS[0];
  breathRunning = true;
  breathPhaseIdx = 0;
  breathCycleDone = 0;
  breathSecLeft = preset.phases[0].seconds;
  $('btnToggleBreath').textContent = '■ Hentikan Latihan';

  if ($('chkBreathPurr').checked && !activeSoundId) {
    toggleCalmSound('mood_01_cat_purr');
  }

  function applyPhaseUI() {
    const phase = preset.phases[breathPhaseIdx];
    const orb = $('breathOrb');
    orb.classList.remove('inhale', 'hold', 'exhale', 'rest');
    orb.classList.add(phase.key);
    $('breathPhaseLabel').textContent = phase.label;
    $('breathCountdown').textContent = String(breathSecLeft);
    $('breathHint').textContent = phase.hint;
    $('breathCyclePill').textContent = `Siklus ${breathCycleDone} / ${preset.targetCycles}`;
    stages.breath?.setBasePose(phase.key === 'exhale' || phase.key === 'rest' ? 'purr' : 'sleep');
  }

  playBreathChime(preset.phases[0].key);
  applyPhaseUI();

  breathTimerId = setInterval(() => {
    breathSecLeft -= 1;
    if (breathSecLeft <= 0) {
      breathPhaseIdx += 1;
      if (breathPhaseIdx >= preset.phases.length) {
        breathPhaseIdx = 0;
        breathCycleDone += 1;
        if (breathCycleDone >= preset.targetCycles) {
          stopBreathing({ completed: true });
          return;
        }
      }
      const nextPhase = preset.phases[breathPhaseIdx];
      breathSecLeft = nextPhase.seconds;
      playBreathChime(nextPhase.key);
      vibrateSafe(25);
    }
    applyPhaseUI();
  }, 1000);
}

// --- 6 True-Stereo Healing Soundscapes ---
function renderCalmSounds() {
  $('calmSoundList').innerHTML = CALM_SOUNDS.map((s) => {
    const isPlaying = activeSoundId === s.id;
    return `
      <div class="sound-item ${isPlaying ? 'playing' : ''}" data-sound="${s.id}">
        <div class="sound-item-left">
          <span class="sound-ico">${s.emoji}</span>
          <div>
            <div class="sound-name">${s.name}</div>
            <div class="sound-vibe">${s.vibe}</div>
          </div>
        </div>
        <span class="sound-play-pill">${isPlaying ? '■ Stop' : '▶ Putar'}</span>
      </div>
    `;
  }).join('');

  const banner = $('calmPlayingBanner');
  const topBtn = $('btnTopCalmAudio');
  if (activeSoundId) {
    const obj = CALM_SOUNDS.find((s) => s.id === activeSoundId);
    banner.classList.remove('hidden');
    $('calmPlayingLabel').textContent = `🎵 ${obj ? obj.name : activeSoundId}`;
    topBtn?.classList.add('playing-pulse');
  } else {
    banner.classList.add('hidden');
    topBtn?.classList.remove('playing-pulse');
  }
}

async function stopAllCalmAudio() {
  activeSoundId = null;
  calmStopDeadline = 0;
  if (calmCountdownTimer) { clearInterval(calmCountdownTimer); calmCountdownTimer = null; }
  stopCalmSoundscape();
  await stopNativeCalmAmbient();
  renderCalmSounds();
}

async function toggleCalmSound(soundId) {
  unlockAudio();
  if (activeSoundId === soundId) {
    await stopAllCalmAudio();
    return;
  }

  activeSoundId = soundId;
  const vol = state.calmVolume || 65;
  const mins = Number(state.calmTimerMin) || 0;

  if (isNativeAndroid()) {
    await startNativeCalmAmbient({ soundId, volume: vol, timerMinutes: mins });
  } else {
    playCalmSoundscape(soundId, vol / 100);
  }

  if (calmCountdownTimer) clearInterval(calmCountdownTimer);
  if (mins > 0) {
    calmStopDeadline = Date.now() + mins * 60_000;
    const tickRemain = () => {
      const leftMs = calmStopDeadline - Date.now();
      if (leftMs <= 0) {
        stopAllCalmAudio();
        showToast('Timer suara tenang selesai~ 🌙');
        return;
      }
      const m = Math.floor(leftMs / 60_000);
      const s = Math.floor((leftMs % 60_000) / 1000);
      $('calmTimerRemain').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };
    tickRemain();
    calmCountdownTimer = setInterval(tickRemain, 1000);
  } else {
    calmStopDeadline = 0;
    $('calmTimerRemain').textContent = '∞';
  }
  renderCalmSounds();
}

// =========================================================================
// TAB 4: KUCING, SNACK, 10 COATS, 24 WEARABLES, 6 SCENES, 10 BADGES
// =========================================================================
function renderCatTab() {
  const lvl = getLevelInfo(state.xp);
  $('catNameInput').value = state.catName;
  $('profileLevelTitle').textContent = `Lv.${lvl.level} • ${lvl.title}`;
  $('profileCoinBalance').textContent = `🐟 ${state.coins} Koin`;
  $('profileXpFill').style.width = `${lvl.progressPct}%`;
  $('profileXpSub').textContent = `${lvl.currentXp} / ${lvl.nextLevelXp} XP menuju Lv.${lvl.level + 1}`;

  // Snacks
  $('snackGrid').innerHTML = CAT_SNACKS.map((sn) => `
    <button type="button" class="snack-btn" data-snack="${sn.id}">
      <div>
        <div class="snack-name">${sn.emoji} ${sn.name}</div>
        <div class="snack-meta">+${sn.xp} XP</div>
      </div>
      <span class="wear-price">🐟 ${sn.cost}</span>
    </button>
  `).join('');

  // 10 Coats
  $('coatGrid').innerHTML = PALETTE_IDS.map((cid) => {
    const p = PALETTES[cid];
    return `
      <button type="button" class="coat-btn ${state.coat === cid ? 'active' : ''}" data-coat="${cid}">
        <span class="coat-swatch" style="background:${p.colors.B}"></span>
        <span class="coat-name">${p.name}</span>
      </button>
    `;
  }).join('');

  // 24 Wearables by slot
  const ownedSet = new Set(state.ownedWearables);
  const slotItems = WEARABLES.filter((w) => w.slot === selectedWearableSlot);
  $('wearableGrid').innerHTML = slotItems.map((w) => {
    const owned = ownedSet.has(w.id) || (w.price || 0) === 0;
    const eq = state.equipped[w.slot] === w.id;
    return `
      <button type="button" class="wear-btn ${eq ? 'equipped' : ''}" data-wear="${w.id}">
        <div class="wear-top">
          <span>${w.emoji} ${w.name}</span>
          <span class="wear-price">${eq ? 'Dipakai' : (owned ? 'Milik' : `🐟 ${w.price}`)}</span>
        </div>
        <div class="wear-desc">${w.desc}</div>
      </button>
    `;
  }).join('');

  // 6 Scenes
  $('sceneGrid').innerHTML = ROOM_SCENES.map((sc) => `
    <button type="button" class="scene-btn ${state.scene === sc.id ? 'active' : ''}" data-scene="${sc.id}">
      <div class="scene-thumb" style="background-image:url('${sc.file}')"></div>
      <div class="scene-meta">${sc.emoji} ${sc.name}</div>
    </button>
  `).join('');

  // 10 Achievements
  const snap = getStatsSnapshot();
  let unlockedCount = 0;
  $('achievementGrid').innerHTML = ACHIEVEMENTS.map((a) => {
    const ok = a.check(snap);
    if (ok) unlockedCount += 1;
    return `
      <div class="badge-item ${ok ? 'unlocked' : ''}">
        <div class="badge-title">${ok ? a.emoji : '🔒'} ${a.title}</div>
        <div class="badge-desc">${a.desc}</div>
      </div>
    `;
  }).join('');
  $('badgeProgressText').textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;

  applyThemeAndScene();
  syncAllCatStages();
}

// =========================================================================
// TAB 5: SETELAN, PIN LOCK, REMINDER, MEOW PASSPORT & BACKUP
// =========================================================================
async function renderSettingsTab() {
  const hasPin = !!state.pinHash;
  $('pinStatusBadge').textContent = hasPin ? 'Aktif 🔒' : 'Nonaktif';
  $('btnDisablePin').classList.toggle('hidden', !hasPin);
  $('btnLockNow').classList.toggle('hidden', !hasPin);

  $('chkReminderEnabled').checked = !!state.reminder.enabled;
  const hh = String(state.reminder.hour ?? 21).padStart(2, '0');
  const mm = String(state.reminder.minute ?? 0).padStart(2, '0');
  $('reminderTimeInput').value = `${hh}:${mm}`;

  $('themeGrid').innerHTML = THEMES.map((t) => `
    <button type="button" class="theme-btn ${state.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
      <span class="theme-dot" style="background:${t.accent}"></span>
      <span>${t.emoji} ${t.name}</span>
    </button>
  `).join('');

  const lvl = getLevelInfo(state.xp);
  $('passportCodeDisplay').textContent = encodeMeowPassport({
    catName: state.catName,
    coat: state.coat,
    equipped: state.equipped,
    level: lvl.level,
    origin: 'meowmood',
  });

  // Native Android permissions card
  const permStatus = await getNativePermissionsStatus();
  const permCard = $('androidPermCard');
  if (!permStatus.native) {
    permCard.classList.add('hidden');
  } else {
    permCard.classList.remove('hidden');
    $('androidPermList').innerHTML = `
      <div class="perm-row">
        <span>🔔 Notifikasi Pengingat: <strong>${permStatus.notifications}</strong></span>
        <button class="btn-soft-sm" id="btnReqNotifPerm" type="button">Izinkan</button>
      </div>
      <div class="perm-row">
        <span>⏰ Pengingat Tepat Waktu: <strong>${permStatus.exactAlarm}</strong></span>
        <button class="btn-soft-sm" id="btnOpenExactPerm" type="button">Atur</button>
      </div>
      <div class="perm-row">
        <span>🔋 Optimasi Baterai</span>
        <button class="btn-soft-sm" id="btnOpenBatteryPerm" type="button">Bebaskan</button>
      </div>
    `;
    $('btnReqNotifPerm')?.addEventListener('click', () => requestNativeNotificationPermission());
    $('btnOpenExactPerm')?.addEventListener('click', () => openNativeExactAlarmSettings());
    $('btnOpenBatteryPerm')?.addEventListener('click', () => openNativeBatterySettings());
  }
}

// =========================================================================
// SHAREABLE POLAROID MOOD CARD GENERATOR (640x820 PNG)
// =========================================================================
function wrapTextLines(ctx, text, maxWidth, maxLines = 6) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function openShareCardForDate(dateKey) {
  const entry = state.entries[dateKey];
  if (!entry) {
    showToast('Belum ada catatan untuk tanggal ini!');
    return;
  }
  shareCardEntryKey = dateKey;
  $('shareModal').classList.remove('hidden');

  const canvas = $('shareCardCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const mood = MOOD_BY_ID[entry.mood] || MOODS[0];
  const sceneObj = ROOM_SCENES.find((s) => s.id === state.scene) || ROOM_SCENES[0];

  const drawCard = (sceneImg) => {
    // Cream Polaroid Paper Frame
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e5dcf5';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Top Scene Banner
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(32, 32, W - 64, 340, 22);
    ctx.clip();
    if (sceneImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sceneImg, 32, 32, W - 64, 340);
    } else {
      ctx.fillStyle = '#2e1d54';
      ctx.fillRect(32, 32, W - 64, 340);
    }
    ctx.fillStyle = 'rgba(18, 12, 38, 0.34)';
    ctx.fillRect(32, 32, W - 64, 340);
    ctx.restore();

    // Pixel Cat Sprite centered on Polaroid scene!
    ctx.imageSmoothingEnabled = false;
    const catSize = 192;
    const catOff = document.createElement('canvas');
    catOff.width = catSize;
    catOff.height = catSize;
    drawCatFrame(catOff.getContext('2d'), {
      coat: state.coat,
      pose: mood.pose,
      frameIdx: 0,
      equipped: state.equipped,
      width: catSize,
      height: catSize,
    });
    ctx.drawImage(catOff, (W - catSize) / 2, 118);

    // Mood Pill overlay on scene top-left
    ctx.fillStyle = mood.color;
    ctx.beginPath();
    ctx.roundRect(52, 52, 230, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${mood.emoji} ${mood.label}`, 72, 81);

    // Date & Cat Name
    ctx.fillStyle = '#271b3d';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(formatDateIndo(dateKey), 36, 418);

    ctx.fillStyle = '#7c3aed';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`🐾 Ditemani ${state.catName}`, 36, 448);

    // User Note or Cat Reply
    ctx.fillStyle = '#33284a';
    ctx.font = '20px sans-serif';
    const bodyText = entry.note || entry.catReply || mood.desc;
    const lines = wrapTextLines(ctx, `"${bodyText}"`, W - 76, 6);
    lines.forEach((ln, idx) => ctx.fillText(ln, 36, 496 + idx * 30));

    // Gratitude strip if present
    if ((entry.gratitudes || []).length) {
      ctx.fillStyle = '#f5f0ff';
      ctx.beginPath();
      ctx.roundRect(34, 682, W - 68, 66, 14);
      ctx.fill();
      ctx.fillStyle = '#5b21b6';
      ctx.font = 'bold 16px sans-serif';
      const gText = `💛 Syukur: ${entry.gratitudes[0].slice(0, 48)}`;
      ctx.fillText(gText, 50, 721);
    }

    // Footer Stamp
    ctx.fillStyle = '#8b7ca8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('MeowMood v1.0 • MeowVerse Pixel Diary', 36, H - 28);
  };

  const img = new Image();
  img.onload = () => drawCard(img);
  img.onerror = () => drawCard(null);
  img.src = sceneObj.file;
}

// =========================================================================
// PRIVACY PIN LOCK SCREEN
// =========================================================================
function openPinLock() {
  if (!state.pinHash) return;
  pinEntryBuffer = '';
  updatePinDots();
  $('pinLockSub').textContent = `Masukkan PIN 4 digit untuk membuka jurnal ${state.catName}`;
  $('pinLockOverlay').classList.remove('hidden');
}

function updatePinDots() {
  document.querySelectorAll('#pinDots .pin-dot').forEach((d, idx) => {
    d.classList.toggle('filled', idx < pinEntryBuffer.length);
  });
}

function handlePinKey(key) {
  if (key === 'clear') {
    pinEntryBuffer = '';
    updatePinDots();
    return;
  }
  if (key === 'back') {
    pinEntryBuffer = pinEntryBuffer.slice(0, -1);
    updatePinDots();
    return;
  }
  if (pinEntryBuffer.length >= 4) return;
  pinEntryBuffer += key;
  updatePinDots();

  if (pinEntryBuffer.length === 4) {
    if (hashPin(pinEntryBuffer) === state.pinHash) {
      $('pinLockOverlay').classList.add('hidden');
      playSparkleSfx();
      pinEntryBuffer = '';
    } else {
      vibrateSafe([40, 40, 40]);
      $('pinDots').classList.add('shake');
      $('pinLockSub').textContent = 'PIN salah cuy, coba lagi ya~';
      setTimeout(() => {
        $('pinDots').classList.remove('shake');
        pinEntryBuffer = '';
        updatePinDots();
      }, 420);
    }
  }
}

// =========================================================================
// MEOWVERSE HUB & PARTNER STATUS
// =========================================================================
async function refreshMeowVerseStatus() {
  const status = await getMeowVerseStatus();
  $('mvMinumStatus').textContent = status.meowminum.installed
    ? `Terpasang v${status.meowminum.versionName}`
    : 'Web / APK';
  $('mvAlarmStatus').textContent = status.meowalarm.installed
    ? `Terpasang v${status.meowalarm.versionName}`
    : 'Web / APK';
}

async function launchPartnerApp(appId) {
  state.meowVerseLinked = true;
  saveState();
  const res = await openMeowVersePartner(appId, {
    catName: state.catName,
    coat: state.coat,
    preferWeb: !isNativeAndroid(),
  });
  showToast(res.mode === 'app' ? `Membuka ${appId}... 🐾` : `Membuka ${appId} di browser... 🌐`);
}

// =========================================================================
// INIT & EVENT LISTENERS
// =========================================================================
async function init() {
  // Initialize 5 live Pixel Cat Canvases
  stages.hero = createCatStage($('heroCatCanvas'), 'idle');
  stages.shred = createCatStage($('shredCatCanvas'), 'idle');
  stages.breath = createCatStage($('breathCatCanvas'), 'purr');
  stages.profile = createCatStage($('profileCatCanvas'), 'idle');
  stages.lock = createCatStage($('lockCatCanvas'), 'idle');
  Object.values(stages).forEach((s) => s.start());

  applyThemeAndScene();
  syncAllCatStages();
  loadCheckinFormForDate(toDateKey());
  renderBreathPresets();
  renderCalmSounds();
  $('shredCountBadge').textContent = `🐾 ${state.shredCount || 0}x`;
  $('calmVolumeSlider').value = String(state.calmVolume || 65);
  $('calmVolumeVal').textContent = `${state.calmVolume || 65}%`;

  // Bottom Navigation
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Subtab bars
  ['calendarSubtabs', 'calmSubtabs'].forEach((barId) => {
    $(barId)?.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip-btn');
      if (btn) switchSubtab(barId, btn.dataset.sub);
    });
  });

  // Topbar Quick Actions
  $('btnTopCalmAudio').addEventListener('click', () => {
    switchTab('calm');
    switchSubtab('calmSubtabs', 'sounds');
  });
  $('btnTopLock').addEventListener('click', () => {
    if (state.pinHash) openPinLock();
    else {
      switchTab('settings');
      showToast('Pasang PIN 4 digit dulu di Setelan 🔒');
    }
  });
  $('btnTopMeowMinum').addEventListener('click', () => launchPartnerApp('meowminum'));
  $('btnTopMeowAlarm').addEventListener('click', () => launchPartnerApp('meowalarm'));
  $('btnOpenMeowMinum').addEventListener('click', () => launchPartnerApp('meowminum'));
  $('btnOpenMeowAlarm').addEventListener('click', () => launchPartnerApp('meowalarm'));

  // Hero Cat Tap-to-Pet
  $('heroCatBtn').addEventListener('click', () => {
    unlockAudio();
    playMeowSfx();
    vibrateSafe(25);
    stages.hero.triggerTemporaryPose('purr', 1700);
    stages.hero.spawnParticles('heart', 7);
    const fn = PET_LINES[petIndex % PET_LINES.length];
    petIndex += 1;
    $('catSpeech').textContent = fn(state.catName);
  });

  $('btnBackToToday').addEventListener('click', () => loadCheckinFormForDate(toDateKey()));

  // Mood Grid & Activity Tags
  $('moodGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.mood-btn');
    if (!btn) return;
    unlockAudio();
    draftMood = btn.dataset.mood;
    const m = MOOD_BY_ID[draftMood];
    renderMoodGrid();
    stages.hero.setBasePose(m.pose);
    stages.hero.triggerTemporaryPose(m.pose, 1500);
    stages.hero.spawnParticles(m.particle, 6);
    $('catSpeech').textContent = `${m.emoji} ${m.label}!`;
  });

  $('activityTagCloud').addEventListener('click', (e) => {
    const btn = e.target.closest('.tag-chip');
    if (!btn) return;
    const tid = btn.dataset.tag;
    if (draftTags.has(tid)) draftTags.delete(tid);
    else draftTags.add(tid);
    renderActivityTags();
  });

  $('btnShufflePrompt').addEventListener('click', () => {
    currentPromptIdx = (currentPromptIdx + 1) % JOURNAL_PROMPTS.length;
    $('journalPromptText').textContent = JOURNAL_PROMPTS[currentPromptIdx];
  });

  $('btnAddPhoto').addEventListener('click', () => $('photoFileInput').click());
  $('photoFileInput').addEventListener('change', (e) => {
    handlePhotoSelected(e.target.files?.[0]);
    e.target.value = '';
  });
  $('btnRemovePhoto').addEventListener('click', () => {
    draftPhotoDataUrl = '';
    updatePhotoPreviewUI();
  });

  $('btnSaveCheckin').addEventListener('click', handleSaveCheckin);
  $('btnShareTodayCard').addEventListener('click', () => openShareCardForDate(editingDateKey));
  $('btnReplyToShred').addEventListener('click', () => {
    switchTab('calm');
    switchSubtab('calmSubtabs', 'shred');
  });
  $('btnReplyToBreath').addEventListener('click', () => {
    switchTab('calm');
    switchSubtab('calmSubtabs', 'breath');
  });

  // Timeline Search, Filter & Actions
  $('timelineSearch').addEventListener('input', () => renderTimeline());
  $('timelineMoodFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('.tag-chip');
    if (!btn) return;
    timelineFilterMood = btn.dataset.filter;
    renderTimeline();
  });
  $('timelineList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const { action, date } = btn.dataset;
    if (action === 'edit') {
      loadCheckinFormForDate(date);
      switchTab('today');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'share') {
      openShareCardForDate(date);
    } else if (action === 'delete') {
      if (confirm(`Hapus catatan tanggal ${formatDateIndo(date)}?`)) {
        delete state.entries[date];
        saveState();
        renderTimeline();
        renderHero();
        showToast('Catatan dihapus.');
      }
    }
  });

  // Year in Pixels interactions
  $('btnPrevYear').addEventListener('click', () => { pixelsYear -= 1; renderYearInPixels(); });
  $('btnNextYear').addEventListener('click', () => { pixelsYear += 1; renderYearInPixels(); });
  $('yearPixelsGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pxdate]');
    if (btn) showPixelDayDetail(btn.dataset.pxdate);
  });
  $('pixelDayDetail').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-fill-date]');
    if (!btn) return;
    loadCheckinFormForDate(btn.dataset.fillDate);
    switchTab('today');
  });
  $('moodTrendChart').addEventListener('click', (e) => {
    const col = e.target.closest('.trend-col');
    if (!col) return;
    loadCheckinFormForDate(col.dataset.trendDate);
    switchTab('today');
  });

  // Calm Tab: Stress Shredder
  $('quickStressChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.tag-chip');
    if (!btn) return;
    $('stressPaperInput').value = btn.dataset.text || '';
  });
  $('btnShredStress').addEventListener('click', handleShredStress);

  // Calm Tab: Breathing
  $('breathPresetRow').addEventListener('click', (e) => {
    const btn = e.target.closest('.breath-preset-btn');
    if (!btn) return;
    if (breathRunning) stopBreathing({ completed: false });
    activeBreathPresetId = btn.dataset.bpreset;
    renderBreathPresets();
  });
  $('btnToggleBreath').addEventListener('click', () => {
    if (breathRunning) stopBreathing({ completed: false });
    else startBreathing();
  });

  // Calm Tab: 6 Stereo Soundscapes
  $('calmSoundList').addEventListener('click', (e) => {
    const row = e.target.closest('.sound-item');
    if (row) toggleCalmSound(row.dataset.sound);
  });
  $('btnStopCalmSound').addEventListener('click', () => stopAllCalmAudio());
  $('calmVolumeSlider').addEventListener('input', (e) => {
    const v = Number(e.target.value) || 65;
    state.calmVolume = v;
    $('calmVolumeVal').textContent = `${v}%`;
    setCalmSoundVolume(v / 100);
    setNativeCalmVolume(v);
    saveState();
  });
  $('calmTimerChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.tag-chip');
    if (!btn) return;
    state.calmTimerMin = Number(btn.dataset.min) || 0;
    $('calmTimerChips').querySelectorAll('.tag-chip').forEach((c) => c.classList.toggle('active', c === btn));
    saveState();
    showToast(state.calmTimerMin > 0 ? `Auto-stop diatur ${state.calmTimerMin} menit` : 'Audio akan diputar terus ∞');
  });

  // Cat Tab Interactions
  $('btnSaveCatName').addEventListener('click', () => {
    const next = $('catNameInput').value.trim().slice(0, 16);
    if (!next) return;
    state.catName = next;
    saveState();
    renderHero();
    renderCatTab();
    showToast(`Nama kucing diganti jadi ${next}! 🐾`);
  });

  $('snackGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.snack-btn');
    if (!btn) return;
    const sn = CAT_SNACKS.find((x) => x.id === btn.dataset.snack);
    if (!sn) return;
    if (state.coins < sn.cost) {
      showToast(`Koin kurang cuy! Butuh 🐟 ${sn.cost} (kamu punya ${state.coins})`);
      return;
    }
    unlockAudio();
    state.coins -= sn.cost;
    state.xp += sn.xp;
    saveState();
    playSparkleSfx();
    stages.profile.triggerTemporaryPose('happy', 1900);
    stages.profile.spawnParticles('heart', 9);
    renderCatTab();
    renderHero();
    showToast(sn.line(state.catName), 3000);
  });

  $('coatGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.coat-btn');
    if (!btn) return;
    state.coat = btn.dataset.coat;
    saveState();
    syncAllCatStages();
    renderCatTab();
    showToast(`Ras kucing: ${PALETTES[state.coat]?.name} 🐱`);
  });

  $('wearableSlotTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tag-chip');
    if (!btn) return;
    selectedWearableSlot = btn.dataset.slot;
    $('wearableSlotTabs').querySelectorAll('.tag-chip').forEach((b) => b.classList.toggle('active', b === btn));
    renderCatTab();
  });

  $('wearableGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.wear-btn');
    if (!btn) return;
    const item = WEARABLES_BY_ID[btn.dataset.wear];
    if (!item) return;
    const owned = state.ownedWearables.includes(item.id) || (item.price || 0) === 0;
    if (!owned) {
      if (state.coins < item.price) {
        showToast(`Koin belum cukup cuy! Butuh 🐟 ${item.price}`);
        return;
      }
      state.coins -= item.price;
      state.ownedWearables.push(item.id);
      state.equipped[item.slot] = item.id;
      playSparkleSfx();
      showToast(`Berhasil beli & pakai ${item.name}! 🎉`);
    } else {
      state.equipped[item.slot] = state.equipped[item.slot] === item.id ? null : item.id;
      playMeowSfx();
    }
    saveState();
    syncAllCatStages();
    renderCatTab();
    renderHero();
  });

  $('sceneGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.scene-btn');
    if (!btn) return;
    state.scene = btn.dataset.scene;
    saveState();
    applyThemeAndScene();
    renderCatTab();
    showToast('Latar kamar diperbarui! 🖼️');
  });

  // Settings Tab: PIN, Reminder, Themes, Meow Passport, Backup/Restore
  $('btnSetPin').addEventListener('click', () => {
    const raw = $('pinSetupInput').value.replace(/\D/g, '');
    if (raw.length !== 4) {
      showToast('Masukkan tepat 4 angka untuk PIN ya cuy!');
      return;
    }
    state.pinHash = hashPin(raw);
    $('pinSetupInput').value = '';
    saveState();
    renderSettingsTab();
    showToast('PIN Privasi 4 digit aktif! 🔒');
  });
  $('btnDisablePin').addEventListener('click', () => {
    state.pinHash = '';
    saveState();
    renderSettingsTab();
    showToast('Kunci PIN dimatikan.');
  });
  $('btnLockNow').addEventListener('click', () => openPinLock());

  $('btnSaveReminder').addEventListener('click', async () => {
    const enabled = $('chkReminderEnabled').checked;
    const [hh, mm] = ($('reminderTimeInput').value || '21:00').split(':').map(Number);
    state.reminder = { enabled, hour: Number.isFinite(hh) ? hh : 21, minute: Number.isFinite(mm) ? mm : 0 };
    saveState();
    await syncNativeReminder({ ...state.reminder, catName: state.catName });
    showToast(enabled ? `Pengingat harian disetel jam ${String(state.reminder.hour).padStart(2, '0')}:${String(state.reminder.minute).padStart(2, '0')} 🔔` : 'Pengingat harian dimatikan.');
  });

  $('themeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-btn');
    if (!btn) return;
    state.theme = btn.dataset.themeId;
    saveState();
    applyThemeAndScene();
    renderSettingsTab();
  });

  $('btnCopyPassport').addEventListener('click', async () => {
    const code = $('passportCodeDisplay').textContent;
    try { await navigator.clipboard.writeText(code); } catch {}
    state.meowVerseLinked = true;
    saveState();
    showToast('Kode Meow Passport disalin! 📋✨');
  });

  $('btnImportPassport').addEventListener('click', () => {
    const raw = $('passportImportInput').value.trim();
    const decoded = decodeMeowPassport(raw);
    if (!decoded) {
      showToast('Kode Meow Passport tidak valid cuy!');
      return;
    }
    state.catName = decoded.catName;
    if (PALETTES[decoded.coat]) state.coat = decoded.coat;
    for (const slot of ['head', 'eyes', 'neck']) {
      const wid = decoded.equipped?.[slot];
      if (wid && WEARABLES_BY_ID[wid]) {
        if (!state.ownedWearables.includes(wid)) state.ownedWearables.push(wid);
        state.equipped[slot] = wid;
      }
    }
    state.meowVerseLinked = true;
    $('passportImportInput').value = '';
    saveState();
    syncAllCatStages();
    renderHero();
    renderSettingsTab();
    playSparkleSfx();
    showToast(`Selamat datang di MeowMood, ${state.catName}! 🌌🐾`, 3200);
  });

  $('btnExportJson').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MeowMood-Backup-${toDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON berhasil diunduh! 💾');
  });

  $('btnImportJson').addEventListener('click', () => $('jsonImportInput').click());
  $('jsonImportInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || !parsed.entries) throw new Error('Invalid');
        state = { ...createDefaultState(), ...parsed };
        saveState();
        applyThemeAndScene();
        loadCheckinFormForDate(toDateKey());
        renderSettingsTab();
        showToast('Data backup berhasil dipulihkan! ✨');
      } catch {
        showToast('File backup tidak valid cuy!');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  $('btnResetAllData').addEventListener('click', () => {
    if (!confirm('Yakin hapus SEMUA catatan jurnal & data kucing lokal? Pastikan sudah export backup dulu ya!')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = createDefaultState();
    saveState();
    applyThemeAndScene();
    loadCheckinFormForDate(toDateKey());
    renderSettingsTab();
    showToast('Data direset ke awal.');
  });

  // Share Modal & PIN Keypad
  $('btnCloseShareModal').addEventListener('click', () => $('shareModal').classList.add('hidden'));
  $('shareModal').addEventListener('click', (e) => {
    if (e.target === $('shareModal')) $('shareModal').classList.add('hidden');
  });
  $('btnDownloadShareCard').addEventListener('click', () => {
    const canvas = $('shareCardCanvas');
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const filename = `MeowMood-${shareCardEntryKey || toDateKey()}.png`;
      if (navigator.share && navigator.canShare) {
        try {
          const f = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare({ files: [f] })) {
            await navigator.share({ files: [f], title: 'MeowMood Polaroid' });
            return;
          }
        } catch {}
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Kartu Polaroid PNG tersimpan! 📸');
    }, 'image/png');
  });

  $('pinKeypad').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (btn) handlePinKey(btn.dataset.key);
  });

  // URL Shortcuts & Native Deep-Link Handling
  const params = new URLSearchParams(window.location.search);
  const qMood = params.get('quickMood');
  if (qMood && MOOD_BY_ID[qMood]) {
    draftMood = qMood;
    renderMoodGrid();
    syncAllCatStages();
  }
  const qTab = params.get('tab');
  const qSub = params.get('sub');
  if (qTab) switchTab(qTab);
  if (qTab === 'calm' && qSub) switchSubtab('calmSubtabs', qSub);

  // Native Bridge Init
  await initNativeBridge({
    onQuickMoodLaunch: ({ mood }) => {
      if (mood && MOOD_BY_ID[mood]) {
        draftMood = mood;
        switchTab('today');
        renderMoodGrid();
        syncAllCatStages();
        showToast(`Check-in cepat: ${MOOD_BY_ID[mood].emoji} ${MOOD_BY_ID[mood].label}`);
      }
    },
    onCalmStopped: () => {
      activeSoundId = null;
      renderCalmSounds();
    },
  });

  const pendingMood = await consumePendingQuickMood();
  if (pendingMood && MOOD_BY_ID[pendingMood]) {
    draftMood = pendingMood;
    renderMoodGrid();
    syncAllCatStages();
  }

  refreshMeowVerseStatus();
  syncNativeReminder({ ...state.reminder, catName: state.catName });
  syncWidgetNow();

  // Register PWA Service Worker when running in browser
  if ('serviceWorker' in navigator && !isNativeAndroid()) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Trigger PIN Lock on startup if enabled
  if (state.pinHash) openPinLock();
}

init();
