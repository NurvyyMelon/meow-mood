/**
 * MeowMood v1.0.0 — True-Stereo Hybrid Calm Sound Engine + Cozy Cat SFX
 * Plays all 6 True-Stereo 44.1kHz healing soundscapes + tactile cute SFX (meow, scratch shred, chimes).
 */
import { SAMPLE_RATE, synthesizeStereoPcm } from './sound-synth.js';

let audioCtx = null;
let calmSource = null;
let calmGain = null;
let calmActiveId = null;
const stereoCache = {};

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

function getStereoAudioBuffer(ctx, id) {
  if (!stereoCache[id]) {
    stereoCache[id] = synthesizeStereoPcm(id);
  }
  const st = stereoCache[id];
  const buf = ctx.createBuffer(2, st.left.length, SAMPLE_RATE);
  buf.copyToChannel(st.left, 0);
  buf.copyToChannel(st.right, 1);
  return buf;
}

export function getActiveCalmSoundId() {
  return calmActiveId;
}

export function playCalmSoundscape(soundId, volume = 0.65) {
  stopCalmSoundscape();
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    const buf = getStereoAudioBuffer(ctx, soundId);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const gain = ctx.createGain();
    const target = Math.max(0.05, Math.min(1, Number(volume) || 0.65));
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.6);

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);

    calmSource = src;
    calmGain = gain;
    calmActiveId = soundId;
    return true;
  } catch {
    return false;
  }
}

export function setCalmSoundVolume(volume = 0.65) {
  if (!calmGain || !audioCtx) return;
  const target = Math.max(0.05, Math.min(1, Number(volume) || 0.65));
  calmGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
}

export function stopCalmSoundscape() {
  if (calmSource) {
    try { calmSource.stop(); } catch {}
    try { calmSource.disconnect(); } catch {}
    calmSource = null;
  }
  if (calmGain) {
    try { calmGain.disconnect(); } catch {}
    calmGain = null;
  }
  calmActiveId = null;
}

// --- Cute Tactile SFX (Soft Meow, Stress Paper Scratch, Breath Chime, Save Sparkle) ---

export function playMeowSfx() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(580, now);
  osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

export function playScratchShredSfx() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  // 3 rapid crisp paper-rip / cat-claw swipes
  for (let swipe = 0; swipe < 3; swipe++) {
    const start = now + swipe * 0.14;
    const len = Math.floor(ctx.sampleRate * 0.11);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + swipe * 450, start);
    filter.frequency.exponentialRampToValueAtTime(3400, start + 0.1);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
  }
}

export function playSparkleSfx() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const t = now + i * 0.065;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.27);
  });
}

export function playBreathChime(phaseKey = 'inhale') {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freq = phaseKey === 'inhale' ? 440 : phaseKey === 'hold' ? 523.25 : phaseKey === 'exhale' ? 392 : 349.23;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.58);
}
