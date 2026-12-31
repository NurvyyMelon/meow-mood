/**
 * MeowMood v1.0.0 — Pure True-Stereo 44.1kHz Healing Soundscape Synthesizer
 * Runs identically in Node (to bake res/raw/*.wav for Android APK) and Browser Web Audio!
 * 6 seamless stereo healing soundscapes:
 *   1. mood_01_cat_purr        — Warm feline purr ASMR (resonant 26Hz+52Hz purr + breath cycle)
 *   2. mood_02_rain_diary      — Cozy stereo window rain + soft distant warm pad
 *   3. mood_03_lofi_journal    — Warm electric Rhodes jazz chords + subtle vinyl warmth
 *   4. mood_04_sakura_musicbox — Delicate celesta/music-box pentatonic lullaby
 *   5. mood_05_night_meadow    — Soft evening breeze + gentle stereo village crickets
 *   6. mood_06_fireplace_tea   — Cozy crackling fireplace + warm low hearth rumble
 */

export const SAMPLE_RATE = 44100;

function makeRng(seedInit = 1337) {
  let s = seedInit >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createStereo(seconds) {
  const len = Math.floor(SAMPLE_RATE * seconds);
  return { left: new Float32Array(len), right: new Float32Array(len), len };
}

/**
 * Applies a short seamless crossfade overlap at buffer boundaries so loops never click.
 */
function makeSeamlessLoop(stereo, fadeSec = 0.6) {
  const { left, right, len } = stereo;
  const fade = Math.min(Math.floor(fadeSec * SAMPLE_RATE), Math.floor(len / 4));
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const wIn = Math.sin(t * Math.PI * 0.5);
    const wOut = Math.cos(t * Math.PI * 0.5);
    const endIdx = len - fade + i;
    const lMix = left[i] * wIn + left[endIdx] * wOut;
    const rMix = right[i] * wIn + right[endIdx] * wOut;
    left[i] = lMix;
    right[i] = rMix;
    left[endIdx] = lMix * wOut + left[endIdx] * wIn * 0.25;
    right[endIdx] = rMix * wOut + right[endIdx] * wIn * 0.25;
  }
  // Soft normalize to pleasant headroom (-1.5 dBFS max)
  let peak = 0.001;
  for (let i = 0; i < len; i++) {
    const a = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (a > peak) peak = a;
  }
  const gain = Math.min(1.0, 0.86 / peak);
  for (let i = 0; i < len; i++) {
    left[i] = Math.tanh(left[i] * gain * 1.15) * 0.9;
    right[i] = Math.tanh(right[i] * gain * 1.15) * 0.9;
  }
  return stereo;
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 1. Dengkuran Kucing ASMR (Warm stereo feline purr with inhale/exhale chest resonance)
function buildCatPurr() {
  const st = createStereo(18);
  const { left, right, len } = st;
  const rng = makeRng(101);
  let lpL = 0, lpR = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Breathing cycle ~2.25s (8 cycles in 18s for seamless loop!)
    const breathPhase = (t / 2.25) * Math.PI * 2;
    const inhale = 0.5 + 0.5 * Math.sin(breathPhase);
    const breathEnv = 0.42 + 0.58 * Math.pow(inhale, 0.85);

    // Core cat purr pulse ~26 Hz + harmonics (52Hz, 78Hz, 104Hz)
    const f0 = 25.5 + 1.5 * inhale;
    const p1 = Math.sin(2 * Math.PI * f0 * t);
    const p2 = Math.sin(2 * Math.PI * (f0 * 2) * t + 0.4) * 0.55;
    const p3 = Math.sin(2 * Math.PI * (f0 * 3) * t + 0.9) * 0.25;
    const p4 = Math.sin(2 * Math.PI * (f0 * 4) * t + 1.2) * 0.12;
    const purrCore = (p1 + p2 + p3 + p4) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.44 * t));

    // Soft filtered air/fur texture modulated by purr rattle
    const whiteL = rng() * 2 - 1;
    const whiteR = rng() * 2 - 1;
    lpL = lpL * 0.92 + whiteL * 0.08;
    lpR = lpR * 0.92 + whiteR * 0.08;
    const rattle = 0.5 + 0.5 * Math.sin(2 * Math.PI * 26 * t);

    // Subtle stereo warmth sway
    const pan = 0.08 * Math.sin(2 * Math.PI * (t / 9));
    const warmAirL = lpL * (0.28 + 0.35 * rattle);
    const warmAirR = lpR * (0.28 + 0.35 * rattle);

    left[i] = (purrCore * 0.36 + warmAirL * 0.5) * breathEnv * (1 - pan);
    right[i] = (purrCore * 0.36 + warmAirR * 0.5) * breathEnv * (1 + pan);
  }
  return makeSeamlessLoop(st, 1.0);
}

// 2. Hujan Jendela Senja (Stereo pink rain + glass droplets + distant warm hum)
function buildRainDiary() {
  const st = createStereo(18);
  const { left, right, len } = st;
  const rng = makeRng(202);
  let b0L = 0, b1L = 0, b2L = 0;
  let b0R = 0, b1R = 0, b2R = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const wL = rng() * 2 - 1;
    const wR = rng() * 2 - 1;
    // Soft pink-ish filter
    b0L = 0.996 * b0L + wL * 0.04;
    b1L = 0.955 * b1L + wL * 0.09;
    b2L = 0.72 * b2L + wL * 0.14;
    b0R = 0.996 * b0R + wR * 0.04;
    b1R = 0.955 * b1R + wR * 0.09;
    b2R = 0.72 * b2R + wR * 0.14;

    const swell = 0.82 + 0.18 * Math.sin(2 * Math.PI * (t / 6));
    left[i] = (b0L * 0.5 + b1L * 0.45 + b2L * 0.25) * swell;
    right[i] = (b0R * 0.5 + b1R * 0.45 + b2R * 0.25) * swell;
  }

  // Add subtle glass-window raindrops across stereo field
  for (let d = 0; d < 140; d++) {
    const start = Math.floor(rng() * (len - 1800));
    const freq = 950 + rng() * 1900;
    const amp = 0.035 + rng() * 0.07;
    const pan = rng();
    const dropLen = Math.floor(SAMPLE_RATE * (0.014 + rng() * 0.025));
    for (let k = 0; k < dropLen && start + k < len; k++) {
      const env = Math.exp(-k / (dropLen * 0.22));
      const sig = Math.sin(2 * Math.PI * freq * (k / SAMPLE_RATE)) * env * amp;
      left[start + k] += sig * (1 - pan * 0.7);
      right[start + k] += sig * (0.3 + pan * 0.7);
    }
  }
  return makeSeamlessLoop(st, 1.0);
}

// 3. Lo-Fi Jurnal Malam (Warm Rhodes Maj7 chord progression + subtle vinyl crackle)
function buildLofiJournal() {
  const st = createStereo(16);
  const { left, right, len } = st;
  const rng = makeRng(303);

  // 4 cozy jazz chords x 4 seconds each = 16s exact loop
  const chords = [
    [53, 60, 64, 67, 69], // Fmaj9
    [52, 59, 62, 67, 71], // Em7
    [50, 57, 60, 64, 67], // Dm9
    [48, 55, 59, 62, 67], // Cmaj9
  ];

  for (let cIdx = 0; cIdx < chords.length; cIdx++) {
    const chord = chords[cIdx];
    const startSample = Math.floor(cIdx * 4 * SAMPLE_RATE);
    const durSamples = Math.floor(4.35 * SAMPLE_RATE);
    for (let nIdx = 0; nIdx < chord.length; nIdx++) {
      const freq = midiToHz(chord[nIdx]);
      const strumOffset = Math.floor(nIdx * 0.038 * SAMPLE_RATE);
      const pan = 0.25 + (nIdx / Math.max(1, chord.length - 1)) * 0.5;
      for (let k = 0; k < durSamples; k++) {
        const idx = (startSample + strumOffset + k) % len;
        const t = k / SAMPLE_RATE;
        const attack = Math.min(1, t / 0.035);
        const decay = Math.exp(-t * 0.72);
        const trem = 0.9 + 0.1 * Math.sin(2 * Math.PI * 3.2 * t + nIdx);
        // Rhodes-style warm tine + fundamental
        const tone = (
          Math.sin(2 * Math.PI * freq * t) * 0.72
          + Math.sin(2 * Math.PI * freq * 2 * t) * 0.18 * Math.exp(-t * 2.1)
          + Math.sin(2 * Math.PI * freq * 3 * t) * 0.06 * Math.exp(-t * 4.5)
        ) * attack * decay * trem * 0.19;
        left[idx] += tone * (1 - pan * 0.45);
        right[idx] += tone * (0.55 + pan * 0.45);
      }
    }
  }

  // Gentle warm vinyl hiss + soft crackle
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const w = rng() * 2 - 1;
    lp = lp * 0.96 + w * 0.04;
    const crackle = rng() > 0.9992 ? (rng() * 2 - 1) * 0.08 : 0;
    left[i] += lp * 0.035 + crackle * 0.6;
    right[i] += lp * 0.035 + crackle * 0.4;
  }
  return makeSeamlessLoop(st, 0.7);
}

// 4. Kotak Musik Sakura (Delicate stereo celesta/music-box lullaby)
function buildSakuraMusicbox() {
  const st = createStereo(16);
  const { left, right, len } = st;

  // Pentatonic Japanese-inspired dreamy melody (step = 0.5s, 32 steps = 16s)
  const melody = [
    72, 76, 79, 84, 79, 76, 74, 79,
    72, 76, 81, 84, 81, 79, 76, null,
    74, 79, 83, 86, 83, 79, 76, 79,
    72, 76, 79, 84, 79, 74, 72, null,
  ];
  const bass = [
    48, null, null, null, 55, null, null, null,
    53, null, null, null, 55, null, null, null,
    50, null, null, null, 55, null, null, null,
    48, null, null, null, 55, null, null, null,
  ];

  function addNote(midi, startSec, amp, pan, decayRate) {
    const freq = midiToHz(midi);
    const start = Math.floor(startSec * SAMPLE_RATE);
    const dur = Math.floor(2.4 * SAMPLE_RATE);
    for (let k = 0; k < dur; k++) {
      const idx = (start + k) % len;
      const t = k / SAMPLE_RATE;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * decayRate);
      const sig = (
        Math.sin(2 * Math.PI * freq * t) * 0.78
        + Math.sin(2 * Math.PI * freq * 2.002 * t) * 0.16 * Math.exp(-t * 3.0)
        + Math.sin(2 * Math.PI * freq * 4.01 * t) * 0.06 * Math.exp(-t * 6.0)
      ) * env * amp;
      left[idx] += sig * (1 - pan * 0.5);
      right[idx] += sig * (0.5 + pan * 0.5);
    }
  }

  for (let s = 0; s < melody.length; s++) {
    if (melody[s]) addNote(melody[s], s * 0.5, 0.24, (s % 4) / 3, 2.2);
    if (bass[s]) addNote(bass[s], s * 0.5, 0.16, 0.5, 1.0);
  }
  return makeSeamlessLoop(st, 0.6);
}

// 5. Malam Padang Rumput (Soft breeze + warm stereo night crickets)
function buildNightMeadow() {
  const st = createStereo(18);
  const { left, right, len } = st;
  const rng = makeRng(505);
  let windL = 0, windR = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const wL = rng() * 2 - 1;
    const wR = rng() * 2 - 1;
    windL = windL * 0.992 + wL * 0.008;
    windR = windR * 0.992 + wR * 0.008;

    const breezeEnv = 0.55 + 0.45 * Math.sin(2 * Math.PI * (t / 9));

    // Gentle cricket chirps (left & right offset)
    const cGateL = Math.max(0, Math.sin(2 * Math.PI * 0.5 * t)) > 0.72 ? 1 : 0;
    const cPulseL = 0.5 + 0.5 * Math.sin(2 * Math.PI * 24 * t);
    const cricketL = cGateL * cPulseL * Math.sin(2 * Math.PI * 4120 * t) * 0.045;

    const cGateR = Math.max(0, Math.sin(2 * Math.PI * 0.333 * t + 1.8)) > 0.74 ? 1 : 0;
    const cPulseR = 0.5 + 0.5 * Math.sin(2 * Math.PI * 21 * t);
    const cricketR = cGateR * cPulseR * Math.sin(2 * Math.PI * 4480 * t) * 0.04;

    // Warm night drone pad (very subtle C3 + G3)
    const pad = (Math.sin(2 * Math.PI * 130.81 * t) * 0.04 + Math.sin(2 * Math.PI * 196.0 * t) * 0.03) * (0.7 + 0.3 * Math.sin(2 * Math.PI * (t / 6)));

    left[i] = windL * 1.4 * breezeEnv + cricketL + cricketR * 0.25 + pad;
    right[i] = windR * 1.4 * breezeEnv + cricketR + cricketL * 0.25 + pad;
  }
  return makeSeamlessLoop(st, 1.0);
}

// 6. Perapian & Teh Hangat (Warm low fireplace hearth + cozy stereo crackles)
function buildFireplaceTea() {
  const st = createStereo(18);
  const { left, right, len } = st;
  const rng = makeRng(606);
  let rL = 0, rR = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const wL = rng() * 2 - 1;
    const wR = rng() * 2 - 1;
    // Deep cozy rumble
    rL = rL * 0.988 + wL * 0.012;
    rR = rR * 0.988 + wR * 0.012;
    const flicker = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.67 * t + Math.sin(t * 2.1));
    left[i] = rL * 1.8 * flicker;
    right[i] = rR * 1.8 * flicker;
  }

  // Wood pops & cozy crackles across stereo image
  for (let c = 0; c < 190; c++) {
    const start = Math.floor(rng() * (len - 900));
    const pan = rng();
    const amp = 0.08 + rng() * 0.22;
    const popLen = Math.floor(SAMPLE_RATE * (0.004 + rng() * 0.012));
    const freq = 1400 + rng() * 2800;
    for (let k = 0; k < popLen && start + k < len; k++) {
      const env = Math.exp(-k / (popLen * 0.18));
      const snap = ((rng() * 2 - 1) * 0.65 + Math.sin(2 * Math.PI * freq * (k / SAMPLE_RATE)) * 0.35) * env * amp;
      left[start + k] += snap * (1 - pan * 0.75);
      right[start + k] += snap * (0.25 + pan * 0.75);
    }
  }
  return makeSeamlessLoop(st, 1.0);
}

export const ALL_SYNTH_BUILDERS = {
  mood_01_cat_purr: buildCatPurr,
  mood_02_rain_diary: buildRainDiary,
  mood_03_lofi_journal: buildLofiJournal,
  mood_04_sakura_musicbox: buildSakuraMusicbox,
  mood_05_night_meadow: buildNightMeadow,
  mood_06_fireplace_tea: buildFireplaceTea,
};

export function synthesizeStereoPcm(id) {
  const builder = ALL_SYNTH_BUILDERS[id] || ALL_SYNTH_BUILDERS.mood_01_cat_purr;
  return builder();
}
