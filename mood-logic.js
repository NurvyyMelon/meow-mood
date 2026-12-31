/**
 * MeowMood v1.0.0 — Pure Mood, Journal, Empathy Engine, Analytics & Meow Passport Logic
 * Zero DOM dependencies so it runs identically in WebView, browser, and Node unit tests.
 */

export const MOODS = [
  {
    id: 'radiant',
    label: 'Berbinar',
    shortLabel: 'Senang',
    emoji: '✨',
    score: 5,
    color: '#f59e0b',
    softBg: '#fef3c7',
    pose: 'happy',
    particle: 'star',
    desc: 'Lagi bahagia banget, penuh energi & semangat!',
  },
  {
    id: 'cozy',
    label: 'Tenang',
    shortLabel: 'Nyaman',
    emoji: '🌿',
    score: 4,
    color: '#10b981',
    softBg: '#d1fae5',
    pose: 'purr',
    particle: 'heart',
    desc: 'Hati adem, damai, nyaman menjalani hari.',
  },
  {
    id: 'okay',
    label: 'Biasa Aja',
    shortLabel: 'Netral',
    emoji: '☁️',
    score: 3,
    color: '#3b82f6',
    softBg: '#dbeafe',
    pose: 'idle',
    particle: 'note',
    desc: 'Hari berjalan normal, nggak buruk nggak heboh.',
  },
  {
    id: 'tired',
    label: 'Lowbat',
    shortLabel: 'Capek',
    emoji: '🌙',
    score: 2,
    color: '#8b5cf6',
    softBg: '#ede9fe',
    pose: 'sleep',
    particle: 'star',
    desc: 'Baterai sosial / fisik habis, butuh rebahan.',
  },
  {
    id: 'anxious',
    label: 'Cemas',
    shortLabel: 'Gelisah',
    emoji: '🌀',
    score: 2,
    color: '#ec4899',
    softBg: '#fce7f3',
    pose: 'paw',
    particle: 'heart',
    desc: 'Pikiran rame, overthinking, atau deg-degan.',
  },
  {
    id: 'sad',
    label: 'Lagi Berat',
    shortLabel: 'Sedih',
    emoji: '🌧️',
    score: 1,
    color: '#6366f1',
    softBg: '#e0e7ff',
    pose: 'comfort',
    particle: 'heart',
    desc: 'Hati lagi mendung, pengen ditemenin pelan-pelan.',
  },
];

export const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m]));

export const ACTIVITY_TAGS = [
  { id: 'work', label: 'Kerja/Kuliah', emoji: '💻' },
  { id: 'friends', label: 'Teman', emoji: '🫶' },
  { id: 'family', label: 'Keluarga', emoji: '🏠' },
  { id: 'coffee', label: 'Ngopi/Jajan', emoji: '☕' },
  { id: 'music', label: 'Musik', emoji: '🎧' },
  { id: 'rain', label: 'Hujan', emoji: '🌧️' },
  { id: 'metime', label: 'Me-Time', emoji: '🛋️' },
  { id: 'exercise', label: 'Olahraga', emoji: '🏃' },
  { id: 'win', label: 'Pencapaian', emoji: '🏆' },
  { id: 'late', label: 'Begadang', emoji: '🦉' },
  { id: 'commute', label: 'Macet/Jalan', emoji: '🛵' },
  { id: 'healing', label: 'Healing', emoji: '🌸' },
  { id: 'payday', label: 'Cuan/Gajian', emoji: '💸' },
  { id: 'cat', label: 'Main Kucing', emoji: '🐱' },
];

export const TAG_BY_ID = Object.fromEntries(ACTIVITY_TAGS.map((t) => [t.id, t]));

export const JOURNAL_PROMPTS = [
  'Hal sekecil apa hari ini yang diam-diam bikin kamu tersenyum?',
  'Kalau hari ini dijadiin judul film, judulnya apa cuy?',
  'Apa satu hal yang bikin kamu bangga sama dirimu sendiri hari ini?',
  'Siapa atau hal apa yang paling ngasih energi baik hari ini?',
  'Ada pikiran apa yang pengen kamu lepasin sebelum tidur nanti?',
  'Makanan atau minuman paling nikmat yang kamu cicipi hari ini?',
  'Kalau kucingmu bisa ngomong satu kalimat buat kamu sekarang, kira-kira dia bilang apa?',
  'Apa satu momen paling tenang yang sempat kamu rasain hari ini?',
  'Kalau besok bisa di-setting mood-nya, kamu pengen besok rasanya kayak gimana?',
  'Hal berat apa yang ternyata berhasil kamu lewatin sampai jam segini?',
  'Lagu apa yang paling cocok jadi soundtrack hidupmu hari ini?',
  'Apa hal sederhana yang pengen kamu syukuri malam ini?',
  'Bagian mana dari hari ini yang paling bikin baterai sosialmu penuh lagi?',
  'Kalau kamu ketemu dirimu yang minggu lalu, mau bilang apa?',
  'Satu kebaikan kecil apa yang kamu terima atau kasih hari ini?',
  'Apa yang bikin kepalamu paling rame hari ini? Tumpahin aja di sini~',
  'Kira-kira tubuhmu lagi butuh apa sekarang: air minum, tidur, atau pelukan?',
  'Momen paling random atau lucu apa yang terjadi hari ini?',
  'Apa satu hal kecil yang bikin kamu semangat menyambut besok?',
  'Coba puji dirimu sendiri satu kalimat aja — kamu layak dapet itu!',
];

export const BREATHING_PRESETS = [
  {
    id: 'relax-478',
    name: '4-7-8 Anti-Cemas',
    emoji: '🌙',
    desc: 'Menenangkan detak jantung & bikin pikiran adem sebelum tidur.',
    phases: [
      { key: 'inhale', label: 'Tarik Napas Pelan', seconds: 4, hint: 'Hirup lewat hidung...' },
      { key: 'hold', label: 'Tahan Sebentar', seconds: 7, hint: 'Rasakan tenang di dada...' },
      { key: 'exhale', label: 'Hembuskan Lega', seconds: 8, hint: 'Lepas semua beban lewat mulut...' },
    ],
    targetCycles: 4,
  },
  {
    id: 'box-4444',
    name: '4-4-4-4 Box Fokus',
    emoji: '🌿',
    desc: 'Teknik napas kotak untuk menstabilkan emosi & jernihkan fokus.',
    phases: [
      { key: 'inhale', label: 'Tarik Napas', seconds: 4, hint: 'Pelan dan dalam...' },
      { key: 'hold', label: 'Tahan', seconds: 4, hint: 'Tetap rileks...' },
      { key: 'exhale', label: 'Hembuskan', seconds: 4, hint: 'Turunkan bahu...' },
      { key: 'rest', label: 'Jeda Hening', seconds: 4, hint: 'Nikmati sunyi sebentar...' },
    ],
    targetCycles: 4,
  },
  {
    id: 'quick-426',
    name: '4-2-6 Tenang Kilat',
    emoji: '✨',
    desc: 'Cepat meredakan deg-degan atau stres mendadak di tengah hari.',
    phases: [
      { key: 'inhale', label: 'Tarik Napas', seconds: 4, hint: 'Isi paru-paru pelan...' },
      { key: 'hold', label: 'Tahan Ringan', seconds: 2, hint: 'Santai aja...' },
      { key: 'exhale', label: 'Buang Panjang', seconds: 6, hint: 'Lepaskan ketegangan...' },
    ],
    targetCycles: 5,
  },
];

export const CALM_SOUNDS = [
  {
    id: 'mood_01_cat_purr',
    name: 'Dengkuran Kucing ASMR',
    emoji: '🐱',
    vibe: 'Purr hangat stereo bikin rileks',
    durationSec: 18,
  },
  {
    id: 'mood_02_rain_diary',
    name: 'Hujan Jendela Senja',
    emoji: '🌧️',
    vibe: 'Rintik hujan lembut ditemani guntur jauh',
    durationSec: 18,
  },
  {
    id: 'mood_03_lofi_journal',
    name: 'Lo-Fi Jurnal Malam',
    emoji: '🎹',
    vibe: 'Akord Rhodes hangat + vinyl cozy',
    durationSec: 16,
  },
  {
    id: 'mood_04_sakura_musicbox',
    name: 'Kotak Musik Sakura',
    emoji: '🌸',
    vibe: 'Melodi kotak musik lembut pengantar tenang',
    durationSec: 16,
  },
  {
    id: 'mood_05_night_meadow',
    name: 'Malam Padang Rumput',
    emoji: '🌌',
    vibe: 'Angin malam pelan & jangkrik desa pixel',
    durationSec: 18,
  },
  {
    id: 'mood_06_fireplace_tea',
    name: 'Perapian & Teh Hangat',
    emoji: '🔥',
    vibe: 'Gemericik api unggun hangat & tenang',
    durationSec: 18,
  },
];

export const ROOM_SCENES = [
  { id: 'starry_window', name: 'Jendela Bintang', emoji: '🌠', file: './scenes/scene_starry_window.png', desc: 'Kamar loteng hangat menghadap bulan sabit' },
  { id: 'rainy_cafe', name: 'Kafe Hujan Sore', emoji: '☕', file: './scenes/scene_rainy_cafe.png', desc: 'Lampu kafe amber dengan rintik hujan di kaca' },
  { id: 'sakura_breeze', name: 'Taman Sakura Senja', emoji: '🌸', file: './scenes/scene_sakura_breeze.png', desc: 'Kelopak sakura beterbangan di langit senja' },
  { id: 'matcha_veranda', name: 'Beranda Kyoto', emoji: '🍵', file: './scenes/scene_matcha_veranda.png', desc: 'Teras kayu Jepang, bambu & secangkir teh' },
  { id: 'sunset_rooftop', name: 'Rooftop Sunset', emoji: '🌇', file: './scenes/scene_sunset_rooftop.png', desc: 'Awan oranye keemasan di atas kota' },
  { id: 'cloud_sanctuary', name: 'Langit Awan Pastel', emoji: '☁️', file: './scenes/scene_cloud_sanctuary.png', desc: 'Awan kapas merah muda penuh bintang kecil' },
];

export const THEMES = [
  { id: 'lavender', name: 'Senja Lavender', emoji: '💜', color: '#f7f2ff', accent: '#7c3aed' },
  { id: 'cream', name: 'Cozy Cream', emoji: '🧁', color: '#fdf6ea', accent: '#e88b42' },
  { id: 'midnight', name: 'Malam Bintang', emoji: '🌌', color: '#0f1226', accent: '#8b5cf6' },
  { id: 'sakura', name: 'Sakura Mochi', emoji: '🌸', color: '#fff2f7', accent: '#e55284' },
  { id: 'matcha', name: 'Matcha Tenang', emoji: '🍵', color: '#f4f8ee', accent: '#5a853c' },
];

export const CAT_SNACKS = [
  { id: 'snack-fish', name: 'Ikan Bakar Mini', emoji: '🐟', cost: 15, xp: 20, line: (n) => `Nyam nyam! ${n} lahap banget makan ikan bakarnya! 🐟✨` },
  { id: 'snack-dango', name: 'Dango Sakura', emoji: '🍡', cost: 25, xp: 35, line: (n) => `Manisss! ${n} sampe purr kenceng gara-gara dango sakura! 🍡💕` },
  { id: 'snack-matcha', name: 'Susu Matcha Hangat', emoji: '🍵', cost: 30, xp: 45, line: (n) => `Sluuurp~ ${n} makin adem minum susu matcha hangat! 🍵🌿` },
  { id: 'snack-cake', name: 'Kue Bintang Sultan', emoji: '🍰', cost: 50, xp: 80, line: (n) => `WAAAH!! ${n} loncat girang dapet Kue Bintang Sultan! 🍰👑` },
];

export const ACHIEVEMENTS = [
  { id: 'first-checkin', emoji: '🌱', title: 'Cerita Pertama', desc: 'Tulis check-in mood pertamamu', check: (s) => s.totalEntries >= 1 },
  { id: 'streak-3', emoji: '🔥', title: '3 Hari Jujur', desc: 'Jaga streak check-in 3 hari berturut-turut', check: (s) => s.bestStreak >= 3 },
  { id: 'streak-7', emoji: '🌟', title: 'Seminggu Penuh', desc: 'Check-in 7 hari tanpa putus', check: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', emoji: '👑', title: 'Pelukis Sebulan', desc: 'Streak check-in 30 hari berturut-turut', check: (s) => s.bestStreak >= 30 },
  { id: 'shred-1', emoji: '🐾', title: 'Cakar Beban', desc: 'Hancurkan kertas stres pertama', check: (s) => s.shredCount >= 1 },
  { id: 'shred-10', emoji: '⚡', title: 'Penghancur Stres', desc: 'Cakar habis 10 kertas overthinking', check: (s) => s.shredCount >= 10 },
  { id: 'breath-3', emoji: '🫧', title: 'Napas Purr', desc: 'Selesaikan 3 sesi latihan napas', check: (s) => s.breathSessions >= 3 },
  { id: 'gratitude-5', emoji: '💛', title: 'Hati Bersyukur', desc: 'Catat 5 hal yang disyukuri', check: (s) => s.gratitudeTotal >= 5 },
  { id: 'photo-1', emoji: '📸', title: 'Kenangan Polaroid', desc: 'Simpan 1 entri jurnal dengan foto', check: (s) => s.photoEntries >= 1 },
  { id: 'meowverse-citizen', emoji: '🌌', title: 'Warga MeowVerse', desc: 'Sambungkan Meow Passport atau buka app MeowVerse', check: (s) => !!s.meowVerseLinked },
];

const LEVEL_TITLES = [
  'Kitten Pendengar',
  'Sahabat Curhat',
  'Penjaga Bintang',
  'Terapis Purr',
  'Pawang Overthinking',
  'Suhu Ketenangan',
  'Guardian MeowVerse',
];

export function getLevelInfo(xp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  let remaining = safeXp;
  while (remaining >= level * 80) {
    remaining -= level * 80;
    level += 1;
  }
  const need = level * 80;
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2))];
  return {
    level,
    title,
    currentXp: remaining,
    nextLevelXp: need,
    progressPct: Math.min(100, Math.round((remaining / need) * 100)),
  };
}

export function getGreetingByHour(hour = new Date().getHours()) {
  if (hour >= 4 && hour < 11) return { greeting: 'Selamat Pagi, cuy!', prompt: 'Gimana perasaanmu mengawali pagi ini?' };
  if (hour >= 11 && hour < 15) return { greeting: 'Selamat Siang, cuy!', prompt: 'Sempat istirahat sebentar? Gimana mood siang ini?' };
  if (hour >= 15 && hour < 19) return { greeting: 'Selamat Sore, cuy!', prompt: 'Hari mulai teduh nih, gimana ceritamu hari ini?' };
  return { greeting: 'Selamat Malam, cuy!', prompt: 'Sebelum tidur, yuk tumpahin cerita hari ini bareng aku~' };
}

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function formatDateIndo(dateOrKey) {
  const d = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey;
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDateIndo(dateOrKey) {
  const d = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey;
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]}`;
}

export function getMonthLabel(monthIndex) {
  return MONTHS_ID[monthIndex] || '';
}

export function getMonthFullLabel(monthIndex) {
  return MONTHS_FULL_ID[monthIndex] || '';
}

export function addDaysToKey(dateKey, deltaDays) {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

/**
 * Computes current streak & best historical streak across sorted unique YYYY-MM-DD keys.
 */
export function computeStreak(entriesByDate = {}, todayKey = toDateKey()) {
  const keys = Object.keys(entriesByDate)
    .filter((k) => entriesByDate[k] && entriesByDate[k].mood)
    .sort();
  if (keys.length === 0) return { currentStreak: 0, bestStreak: 0 };

  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < keys.length; i++) {
    if (addDaysToKey(keys[i - 1], 1) === keys[i]) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 1;
    }
  }

  // Current streak counts backwards from today (or yesterday if user hasn't logged today yet)
  let cursor = entriesByDate[todayKey]?.mood ? todayKey : addDaysToKey(todayKey, -1);
  let currentStreak = 0;
  while (entriesByDate[cursor]?.mood) {
    currentStreak += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return { currentStreak, bestStreak };
}

/**
 * Builds 12-month Year-in-Pixels grid data for a given year.
 */
export function buildYearInPixels(entriesByDate = {}, year = new Date().getFullYear()) {
  const months = [];
  for (let m = 0; m < 12; m++) {
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const cells = [];
    for (let day = 1; day <= 31; day++) {
      if (day > daysInMonth) {
        cells.push({ valid: false, day, dateKey: null, mood: null });
      } else {
        const key = `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const entry = entriesByDate[key] || null;
        cells.push({
          valid: true,
          day,
          dateKey: key,
          mood: entry?.mood || null,
          entry,
        });
      }
    }
    months.push({ monthIndex: m, label: MONTHS_ID[m], daysInMonth, cells });
  }
  return months;
}

/**
 * Computes rich mood analytics (14-day sparkline, counts, averages, activity boost insights).
 */
export function computeMoodStats(entriesByDate = {}, todayKey = toDateKey(), daysBack = 14) {
  const allEntries = Object.values(entriesByDate).filter((e) => e && MOOD_BY_ID[e.mood]);
  const counts = Object.fromEntries(MOODS.map((m) => [m.id, 0]));
  let totalScore = 0;
  let gratitudeTotal = 0;
  let photoEntries = 0;

  const tagTotals = {};
  for (const e of allEntries) {
    const m = MOOD_BY_ID[e.mood];
    counts[e.mood] += 1;
    totalScore += m.score;
    if (Array.isArray(e.gratitudes)) {
      gratitudeTotal += e.gratitudes.filter((g) => String(g || '').trim().length > 0).length;
    }
    if (e.photoDataUrl) photoEntries += 1;
    for (const tid of e.tags || []) {
      if (!TAG_BY_ID[tid]) continue;
      if (!tagTotals[tid]) tagTotals[tid] = { id: tid, count: 0, scoreSum: 0 };
      tagTotals[tid].count += 1;
      tagTotals[tid].scoreSum += m.score;
    }
  }

  // Last N days series
  const trend = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const key = addDaysToKey(todayKey, -i);
    const entry = entriesByDate[key];
    const mood = entry ? MOOD_BY_ID[entry.mood] : null;
    trend.push({
      dateKey: key,
      shortDate: formatShortDateIndo(key),
      moodId: mood?.id || null,
      score: mood ? mood.score : 0,
      color: mood ? mood.color : null,
      emoji: mood ? mood.emoji : '',
    });
  }

  // Top mood
  let topMoodId = null;
  let topMoodCount = 0;
  for (const m of MOODS) {
    if (counts[m.id] > topMoodCount) {
      topMoodCount = counts[m.id];
      topMoodId = m.id;
    }
  }

  // Activity correlations sorted by average mood score (preferring >=1 entries)
  const tagInsights = Object.values(tagTotals)
    .map((t) => ({
      ...TAG_BY_ID[t.id],
      count: t.count,
      avgScore: Number((t.scoreSum / t.count).toFixed(2)),
    }))
    .sort((a, b) => b.avgScore - a.avgScore || b.count - a.count);

  const avgScore = allEntries.length ? Number((totalScore / allEntries.length).toFixed(2)) : 0;

  return {
    totalEntries: allEntries.length,
    counts,
    avgScore,
    topMoodId,
    trend,
    tagInsights,
    gratitudeTotal,
    photoEntries,
  };
}

/**
 * Offline Empathetic Cat Listener Engine ("Kucing Pendengar"):
 * Produces a warm, personal, sometimes playful Indonesian response based on mood,
 * note keywords, selected tags, and gratitude list — 100% private & offline.
 */
const KEYWORD_RULES = [
  {
    regex: /\b(deadline|kerja|kantor|tugas|kuliah|skripsi|revisi|bos|dosen|meeting|lembur)\b/i,
    replies: [
      (n) => `${n} ngelus tanganmu~ Kerja/tugas emang suka bikin kepala ngebul, tapi kamu udah berjuang keren banget hari ini! Jangan lupa minum air & renggangin bahu ya 🐾`,
      (n) => `Waduh urusan kerja/kuliah emang nggak ada habisnya ya cuy. Kata ${n}, setelah ini istirahat dulu — otak juga butuh di-charge! 💻☕`,
    ],
  },
  {
    regex: /\b(capek|lelah|ngantuk|begadang|pusing|sakit|demam|flu|puyeng)\b/i,
    replies: [
      (n) => `${n} langsung gulung badan di sampingmu sambil purr pelan... Tubuhmu udah ngasih sinyal minta istirahat nih cuy. Jangan dipaksa ya, rebahan dulu 🌙💤`,
      (n) => `Sini ${n} jagain~ Kalau badan lagi lowbat, nggak apa-apa banget buat melambat. Minum air hangat & tidur cukup malem ini ya! 💙`,
    ],
  },
  {
    regex: /\b(hujan|gerimis|mendung|dingin)\b/i,
    replies: [
      (n) => `Suasana hujan emang paling enak ditemenin dengkuran ${n} sambil minum yang hangat~ Semoga hatimu ikutan adem ya cuy 🌧️🍵`,
    ],
  },
  {
    regex: /\b(berhasil|lulus|kelar|selesai|gajian|senang|bahagia|menang|dapet|cuan)\b/i,
    replies: [
      (n) => `YEEEAY!! ${n} ikut loncat-loncat muterin kamar!! Kamu keren banget sih cuy, wajib rayain walau cuma pakai jajan kecil! 🎉✨`,
      (n) => `Wihhh mantap banget cuy!! ${n} bangga maksimal sama kamu — simpan rasa senang ini di hati baik-baik ya! 🏆🐾`,
    ],
  },
  {
    regex: /\b(sendiri|sepi|kangen|rindu|nangis|kecewa|sedih|berat|gagal|marah|kesel|bete)\b/i,
    replies: [
      (n) => `${n} duduk rapet banget di sebelahmu nih. Kamu nggak sendirian kok — nggak apa-apa banget ngerasa sedih atau kesel. Kalau masih nyesek, coba cakar kertas di tab Tenang yuk 🐾💜`,
      (n) => `Peluk jauh dari ${n}~ Perasaan berat hari ini bukan berarti kamu lemah, justru karena kamu manusia yang peduli. Pelan-pelan aja ya cuy, aku dengerin kok 🌧️💛`,
    ],
  },
  {
    regex: /\b(kopi|ngopi|matcha|makan|enak|jajan|bakso|mie|eskrim)\b/i,
    replies: [
      (n) => `Hayo enak banget tuh!! ${n} juga mau ikan bakar dong~ Seneng deh kamu sempet manjain diri sendiri hari ini! ☕🐟`,
    ],
  },
];

const MOOD_DEFAULT_REPLIES = {
  radiant: [
    (n) => `Waaah auramu bersinar banget hari ini cuy! ${n} ikut ketularan happy sampe ekornya goyang-goyang! ✨🐾`,
    (n) => `YESSS! Hari yang indah banget~ ${n} catat momen berbinar ini di toples bintang kita ya! 🌟💛`,
    (n) => `Mantap jiwa cuy!! Energi positifmu hari ini level sultan, semoga nular sampai besok! 👑✨`,
  ],
  cozy: [
    (n) => `Adem banget rasanya ya cuy~ ${n} langsung purr lembut nemenin ketenanganmu hari ini 🌿💕`,
    (n) => `Hari yang damai itu rezeki paling mahal! ${n} seneng banget lihat hatimu tenang begini 🍵🐾`,
    (n) => `Purrrrr~ Nggak perlu heboh, cukup nyaman dan tenang aja udah bikin ${n} bahagia banget buat kamu ☁️💚`,
  ],
  okay: [
    (n) => `Hari yang biasa aja juga tetap berharga kok cuy! Nggak semua hari harus dramatis — yang penting kamu aman & terus jalan ☁️🐾`,
    (n) => `Oke banget cuy! ${n} tepuk-tepuk bahumu pelan. Kadang hari santai gini justru waktu terbaik buat tarik napas sejenak 🌤️`,
    (n) => `Makasih udah tetap check-in meski harinya terasa netral! ${n} selalu ada di sini nemenin kamu tiap hari 🐱💙`,
  ],
  tired: [
    (n) => `Bateraimu tinggal 10% nih kayaknya cuy... ${n} udah siapin bantal pixel, yuk pelan-pelan istirahat dan matiin overthinking-nya 🌙💤`,
    (n) => `Kamu udah berusaha keras banget sampai jam segini. Kata ${n}, rebahan tanpa rasa bersalah itu HALAL hari ini! 🛏️🐾`,
    (n) => `Sini senderan sama ${n}~ Jangan lupa minum air di MeowMinum terus pasang alarm tidur di MeowAlarm biar besok segar lagi! 💜`,
  ],
  anxious: [
    (n) => `Hei, tarik napas bareng ${n} yuk... Pikiran yang rame belum tentu semuanya bakal kejadian kok. Satu langkah kecil dulu aja ya cuy 🌀🐾`,
    (n) => `${n} pegang tanganmu erat-erat nih! Kalau kepalamu lagi penuh banget, yuk pindah sebentar ke tab Tenang buat Napas Purr 4-7-8 🫧💗`,
    (n) => `Pelan-pelan ya cuy. Nggak semua hal harus beres detik ini juga. Kamu aman di sini bareng ${n} 🌸🐾`,
  ],
  sad: [
    (n) => `${n} langsung meluk lututmu sambil mendengkur pelan... Hari ini memang berat, tapi makasih ya udah mau cerita jujur ke aku 🌧️💜`,
    (n) => `Nggak apa-apa banget buat lagi nggak baik-baik aja, cuy. Hujan juga nggak pernah turun selamanya — ${n} temenin sampai reda ya ☂️🐾`,
    (n) => `Kamu udah hebat banget bisa bertahan melewati hari yang berat ini. Malam ini fokus sayangin diri sendiri dulu ya, aku jaga di sini 💛🌙`,
  ],
};

export function generateCatListenerReply({
  moodId = 'okay',
  tags = [],
  note = '',
  catName = 'Mochi',
  gratitudeCount = 0,
  rng = Math.random,
} = {}) {
  const safeName = (catName || 'Mochi').trim() || 'Mochi';
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];

  const trimmedNote = String(note || '').trim();
  if (trimmedNote.length >= 3) {
    for (const rule of KEYWORD_RULES) {
      if (rule.regex.test(trimmedNote)) {
        const base = pick(rule.replies)(safeName);
        if (gratitudeCount >= 2) {
          return `${base} Plus keren banget kamu masih sempet nyatet ${gratitudeCount} hal yang disyukuri! 💛`;
        }
        return base;
      }
    }
  }

  // Tag-aware flavour if no keyword matched
  if (tags.includes('late') && (moodId === 'tired' || moodId === 'anxious')) {
    return `${safeName} lihat kamu habis begadang nih~ Jangan lupa balas dendam tidur berkualitas malam ini ya cuy! 🦉🌙`;
  }
  if (tags.includes('win') && (moodId === 'radiant' || moodId === 'cozy')) {
    return `Pencapaian baru!! ${safeName} kasih bintang emas ⭐⭐⭐⭐⭐ buat usaha kerasmu hari ini cuy! 🏆`;
  }

  const pool = MOOD_DEFAULT_REPLIES[moodId] || MOOD_DEFAULT_REPLIES.okay;
  let reply = pick(pool)(safeName);
  if (gratitudeCount >= 1 && (moodId === 'sad' || moodId === 'anxious' || moodId === 'tired')) {
    reply += ` Hebat lho, di hari kayak gini kamu tetap nemu hal kecil buat disyukuri 💛`;
  }
  return reply;
}

/**
 * Offline Portable MeowVerse Passport Code ("MEOW-...")
 * Encodes cat identity cleanly so users can bring their exact cat between MeowVerse apps.
 */
function simpleChecksum(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash % 1296).toString(36).toUpperCase().padStart(2, '0');
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
  if (typeof atob === 'function') {
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64 + pad, 'base64').toString('utf8');
}

export function encodeMeowPassport({
  catName = 'Mochi',
  coat = 'ginger',
  equipped = {},
  level = 1,
  origin = 'meowmood',
} = {}) {
  const payload = {
    v: 1,
    n: String(catName || 'Mochi').slice(0, 18),
    c: String(coat || 'ginger'),
    e: {
      h: equipped?.head || '',
      y: equipped?.eyes || '',
      k: equipped?.neck || '',
    },
    l: Math.max(1, Math.floor(Number(level) || 1)),
    o: origin,
  };
  const body = toBase64Url(JSON.stringify(payload));
  const chk = simpleChecksum(body);
  return `MEOW-${chk}-${body}`;
}

export function decodeMeowPassport(code) {
  const cleaned = String(code || '').trim();
  const match = cleaned.match(/^MEOW-([A-Z0-9]{2})-([A-Za-z0-9_-]+)$/);
  if (!match) return null;
  const [, chk, body] = match;
  if (simpleChecksum(body) !== chk) return null;
  try {
    const data = JSON.parse(fromBase64Url(body));
    if (!data || data.v !== 1 || !data.n || !data.c) return null;
    return {
      catName: String(data.n).slice(0, 18),
      coat: String(data.c),
      equipped: {
        head: data.e?.h || null,
        eyes: data.e?.y || null,
        neck: data.e?.k || null,
      },
      level: Math.max(1, Number(data.l) || 1),
      origin: data.o || 'meowverse',
    };
  } catch {
    return null;
  }
}

/**
 * Deterministic lightweight hash for 4-digit privacy PIN (works identically in WebView & Node).
 */
export function hashPin(pin) {
  const clean = String(pin || '').replace(/\D/g, '');
  if (clean.length !== 4) return '';
  let h1 = 0xdeadbeef ^ clean.length;
  let h2 = 0x41c6ce57 ^ clean.length;
  const salted = `MeowMood::PIN::${clean}::v1`;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}
