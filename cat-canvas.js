/**
 * Interactive 24x24 pixel cat canvas renderer for MeowMood v1.0.0.
 * Supports all 10 MeowVerse coats, 24 wearables, and 8 poses
 * (idle, blink, purr, paw, sleep, happy, comfort, scratch) + pixel particles.
 */
import { GRID_WIDTH, GRID_HEIGHT, PALETTES, PALETTE_IDS, SPRITE_PACK, WEARABLES_BY_ID } from './cat-data.js';

const HEART_SHAPE = ['.H.H.', 'HHHHH', 'HHHHH', '.HHH.', '..H..'];
const NOTE_SHAPE = ['..NNN', '..N.N', '..N..', 'NNN..', 'NN...'];
const STAR_SHAPE = ['..S..', '.SSS.', 'SSYSS', '.SSS.', '..S..'];
const CLAW_SHAPE = ['C....', '.C.C.', '..C.C', '...C.', '....C'];

function hexToRgbaCss(hex) {
  if (!hex) return null;
  let s = hex.startsWith('#') ? hex.slice(1) : hex;
  if (s.length === 6) s += 'ff';
  const r = parseInt(s.slice(0, 2), 16);
  const g = parseInt(s.slice(2, 4), 16);
  const b = parseInt(s.slice(4, 6), 16);
  const a = parseInt(s.slice(6, 8), 16);
  return `rgba(${r},${g},${b},${(a / 255).toFixed(4)})`;
}

const COLOR_CACHE = {};
for (const id of PALETTE_IDS) {
  const map = {};
  for (const [sym, hex] of Object.entries(PALETTES[id]?.colors || {})) {
    map[sym] = hexToRgbaCss(hex);
  }
  COLOR_CACHE[id] = map;
}

const ACCESSORY_CACHE = {};
for (const [id, item] of Object.entries(WEARABLES_BY_ID)) {
  if (!item.colors) continue;
  const map = {};
  for (const [sym, hex] of Object.entries(item.colors)) {
    map[sym] = hexToRgbaCss(hex);
  }
  ACCESSORY_CACHE[id] = map;
}

export function drawCatFrame(ctx, {
  coat = 'ginger',
  pose = 'idle',
  frameIdx = 0,
  equipped = {},
  width = ctx.canvas.width,
  height = ctx.canvas.height,
} = {}) {
  const anim = SPRITE_PACK.animations[pose] || SPRITE_PACK.animations.idle;
  const frame = anim.frames[frameIdx % anim.frames.length];
  const colors = COLOR_CACHE[coat] || COLOR_CACHE.ginger;
  const scale = Math.max(1, Math.floor(Math.min(width / GRID_WIDTH, height / GRID_HEIGHT)));
  const offX = Math.floor((width - GRID_WIDTH * scale) / 2);
  const offY = Math.floor((height - GRID_HEIGHT * scale) / 2);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    const row = frame[r];
    for (let c = 0; c < GRID_WIDTH; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const fill = colors[ch];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(offX + c * scale, offY + r * scale, scale, scale);
    }
  }

  if (pose === 'sleep') return;

  const hopDy = (pose === 'happy' && frameIdx % 2 === 1) ? -1
    : (pose === 'idle' && frameIdx % anim.frames.length === 2 ? 1 : 0);
  const slots = [
    { id: equipped?.neck, dy: pose === 'happy' && frameIdx % 2 === 1 ? -1 : 0 },
    { id: equipped?.eyes, dy: hopDy },
    { id: equipped?.head, dy: hopDy },
  ];

  for (const s of slots) {
    if (!s.id) continue;
    const item = WEARABLES_BY_ID[s.id];
    const itemColors = ACCESSORY_CACHE[s.id];
    if (!item || !item.rows || !itemColors) continue;
    for (const [rowIdx, colIdx, pattern] of item.rows) {
      const r = rowIdx + s.dy;
      if (r < 0 || r >= GRID_HEIGHT) continue;
      for (let i = 0; i < pattern.length; i++) {
        const ch = pattern[i];
        if (ch === '.') continue;
        const fill = itemColors[ch];
        if (!fill) continue;
        const c = colIdx + i;
        if (c < 0 || c >= GRID_WIDTH) continue;
        ctx.fillStyle = fill;
        ctx.fillRect(offX + c * scale, offY + r * scale, scale, scale);
      }
    }
  }
}

export function createCatStage(canvas, initialPose = 'idle') {
  const ctx = canvas.getContext('2d');
  let coat = 'ginger';
  let equipped = {};
  let basePose = initialPose;
  let activePose = initialPose;
  let overrideUntil = 0;
  let nextBlinkAt = performance.now() + 3400;
  let frameIdx = 0;
  let acc = 0;
  let lastTs = 0;
  let particles = [];
  let rafId = null;

  function setCoat(id) {
    if (PALETTES[id]) coat = id;
  }

  function setEquipped(eq = {}) {
    equipped = { ...eq };
  }

  function setBasePose(pose) {
    if (!SPRITE_PACK.animations[pose]) return;
    if (basePose !== pose) {
      basePose = pose;
      if (performance.now() >= overrideUntil) {
        activePose = pose;
        frameIdx = 0;
        acc = 0;
      }
    }
  }

  function triggerTemporaryPose(pose, durationMs = 1600) {
    if (!SPRITE_PACK.animations[pose]) return;
    activePose = pose;
    frameIdx = 0;
    acc = 0;
    overrideUntil = performance.now() + durationMs;
  }

  function spawnParticles(kind = 'heart', count = 6) {
    const scale = Math.max(2, Math.floor(canvas.width / GRID_WIDTH));
    for (let i = 0; i < count; i++) {
      particles.push({
        kind,
        x: canvas.width * (0.16 + Math.random() * 0.68),
        y: canvas.height * (0.3 + Math.random() * 0.35),
        vy: -(34 + Math.random() * 30),
        life: 850 + Math.random() * 450,
        age: 0,
        sway: Math.random() * Math.PI * 2,
        amp: 3 + Math.random() * 5,
        block: Math.max(2, Math.round(scale * 0.36)),
      });
    }
  }

  function drawParticles() {
    const colors = COLOR_CACHE[coat] || COLOR_CACHE.ginger;
    for (const p of particles) {
      const t = p.age / p.life;
      if (t >= 1) continue;
      const alpha = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);
      const px = Math.round(p.x + Math.sin(p.age / 160 + p.sway) * p.amp);
      const py = Math.round(p.y);
      const b = p.block;
      const shape = p.kind === 'note' ? NOTE_SHAPE
        : p.kind === 'star' ? STAR_SHAPE
        : p.kind === 'claw' ? CLAW_SHAPE
        : HEART_SHAPE;
      ctx.globalAlpha = alpha * 0.95;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          const ch = shape[r][c];
          if (ch === '.') continue;
          if (p.kind === 'note') ctx.fillStyle = '#a78bfa';
          else if (p.kind === 'star') ctx.fillStyle = ch === 'Y' ? '#ffffff' : '#fbbf24';
          else if (p.kind === 'claw') ctx.fillStyle = '#fb7185';
          else ctx.fillStyle = colors.H || '#ff6b8b';
          ctx.fillRect(px + c * b, py + r * b, b, b);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCatFrame(ctx, { coat, pose: activePose, frameIdx, equipped });
    if (particles.length) drawParticles();
  }

  function tick(now) {
    if (!lastTs) lastTs = now;
    const dt = Math.min(100, Math.max(0, now - lastTs));
    lastTs = now;

    if (overrideUntil > 0 && now >= overrideUntil) {
      overrideUntil = 0;
      activePose = basePose;
      frameIdx = 0;
      acc = 0;
    }

    if (activePose === 'idle' && overrideUntil === 0 && now >= nextBlinkAt) {
      activePose = 'blink';
      frameIdx = 0;
      acc = 0;
      overrideUntil = now + 760;
      nextBlinkAt = now + 3600 + Math.random() * 2800;
    }

    const anim = SPRITE_PACK.animations[activePose] || SPRITE_PACK.animations.idle;
    const frameDur = 1000 / (anim.fps || 4);
    acc += dt;
    while (acc >= frameDur) {
      acc -= frameDur;
      frameIdx = (frameIdx + 1) % anim.frames.length;
    }

    if (particles.length) {
      for (const p of particles) {
        p.age += dt;
        p.y += (p.vy * dt) / 1000;
      }
      particles = particles.filter((p) => p.age < p.life);
    }

    render();
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return { setCoat, setEquipped, setBasePose, triggerTemporaryPose, spawnParticles, start, stop, render };
}
