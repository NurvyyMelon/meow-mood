/**
 * MeowMood v1.0.0 — Standalone Pure-Node Pixel Asset Generator
 * Generates:
 *  1. cat-data.js (10 MeowVerse pixel cats, 24 wearables, 8 expressive animations incl. happy/comfort/scratch)
 *  2. icons/icon-192.png, icon-512.png, icon-maskable-512.png & android-resources/ic_stat_mood.png
 *  3. scenes/scene_*.png — 6 crisp 540x960 HD pixel-art cozy diary sanctuary backdrops
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'icons');
const RES_DIR = path.join(ROOT, 'android-resources');
const SCENES_DIR = path.join(ROOT, 'scenes');

// --- Pure-Node PNG RGBA Encoder ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function hexToRgba(hex) {
  if (!hex) return null;
  let s = hex.startsWith('#') ? hex.slice(1) : hex;
  if (s.length === 6) s += 'ff';
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
    parseInt(s.slice(6, 8), 16),
  ];
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  if (a >= 255) { buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = 255; return; }
  const sA = a / 255, dA = buf[idx + 3] / 255, oA = sA + dA * (1 - sA);
  if (oA <= 0) return;
  buf[idx] = Math.round((r * sA + buf[idx] * dA * (1 - sA)) / oA);
  buf[idx + 1] = Math.round((g * sA + buf[idx + 1] * dA * (1 - sA)) / oA);
  buf[idx + 2] = Math.round((b * sA + buf[idx + 2] * dA * (1 - sA)) / oA);
  buf[idx + 3] = Math.round(oA * 255);
}

function patchFrame(base, edits) {
  const rows = base.slice();
  for (const [r, c, str] of edits) {
    if (r < 0 || r >= 24) continue;
    const next = rows[r].slice(0, c) + str + rows[r].slice(c + str.length);
    rows[r] = next.slice(0, 24).padEnd(24, '.');
  }
  return rows;
}

// --- 10 Official MeowVerse Pixel Cat Coats ---
const PALETTES = {
  ginger: {
    id: 'ginger', name: 'Ginger Tabby', subtitle: 'Marmalade stripes & cozy cream',
    colors: { '.': null, O: '#36211d', B: '#e88b42', L: '#f7b267', S: '#bf6228', M: '#9c4318', W: '#fff4e4', P: '#f29cb0', E: '#233d2c', G: '#f4fff6', C: '#d64550', Y: '#f7d154', H: '#ff6b8b', Z: '#9ec5ff', D: '#2b1d1a40' },
  },
  tuxedo: {
    id: 'tuxedo', name: 'Tuxedo', subtitle: 'Velvet charcoal & crisp white bib',
    colors: { '.': null, O: '#171824', B: '#2e3244', L: '#4a5068', S: '#212433', M: '#1d202e', W: '#f7f8fc', P: '#f09bb0', E: '#2f8f5b', G: '#f4fff8', C: '#c93b4b', Y: '#f6cf55', H: '#ff7096', Z: '#a8c7ff', D: '#15172245' },
  },
  calico: {
    id: 'calico', name: 'Calico', subtitle: 'Cream coat with autumn & espresso patches',
    colors: { '.': null, O: '#33221f', B: '#f7ebd9', L: '#fffaf0', S: '#decaa9', M: '#d97236', W: '#ffffff', P: '#f4a1b3', E: '#5c4018', G: '#fffdf2', C: '#3a8c7e', Y: '#f5cf58', H: '#ff6f8e', Z: '#9bc4ff', D: '#2a1d1a3d' },
  },
  midnight: {
    id: 'midnight', name: 'Midnight', subtitle: 'Indigo void cat with golden eyes',
    colors: { '.': null, O: '#11101d', B: '#26233d', L: '#3d395e', S: '#1a182b', M: '#312c4f', W: '#3d395e', P: '#c47b96', E: '#d9961a', G: '#fff3b0', C: '#7b4fd4', Y: '#ffe066', H: '#ff7aa2', Z: '#b3a1ff', D: '#11101d4d' },
  },
  sakura: {
    id: 'sakura', name: 'Sakura Mochi', subtitle: 'Pastel cherry-blossom fur & berry stripes',
    colors: { '.': null, O: '#4a1f31', B: '#f8a5c2', L: '#ffd1e2', S: '#e07aa0', M: '#c44d7a', W: '#fff7fa', P: '#ff6b9d', E: '#2a6f5b', G: '#f5fffb', C: '#e55284', Y: '#fde047', H: '#ff5c8a', Z: '#f9a8d4', D: '#4a1f3138' },
  },
  matcha: {
    id: 'matcha', name: 'Matcha Latte', subtitle: 'Serene Kyoto matcha coat & cream fluff',
    colors: { '.': null, O: '#24331d', B: '#8cb369', L: '#b8d69a', S: '#648a46', M: '#45662d', W: '#faf6ea', P: '#f2a2b0', E: '#7c4714', G: '#fffbeb', C: '#c84b31', Y: '#f7d154', H: '#ff7b89', Z: '#a7f3d0', D: '#24331d3d' },
  },
  siamese: {
    id: 'siamese', name: 'Siamese', subtitle: 'Cream ivory coat, espresso points & blue eyes',
    colors: { '.': null, O: '#2c1e18', B: '#f3e6d3', L: '#fff9f0', S: '#d4bfa3', M: '#5c4033', W: '#6b4c3b', P: '#e898a8', E: '#1d70b8', G: '#e0f2fe', C: '#0e9ad0', Y: '#fde047', H: '#ff6b8b', Z: '#93c5fd', D: '#2c1e183d' },
  },
  cyber: {
    id: 'cyber', name: 'Cyber Neon', subtitle: 'Midnight synthwave fur with glowing cyan eyes',
    colors: { '.': null, O: '#0a081e', B: '#1f1b4d', L: '#3b358c', S: '#141136', M: '#ec4899', W: '#c4f1ff', P: '#f472b6', E: '#06b6d4', G: '#ffffff', C: '#ec4899', Y: '#22d3ee', H: '#f43f5e', Z: '#38bdf8', D: '#0a081e55' },
  },
  honey: {
    id: 'honey', name: 'Golden Honey', subtitle: 'Warm butterscotch gold coat & emerald eyes',
    colors: { '.': null, O: '#422808', B: '#f5be4f', L: '#fde28a', S: '#d49226', M: '#b46e14', W: '#fffbeb', P: '#fb92a8', E: '#15803d', G: '#ecfdf5', C: '#ea580c', Y: '#fef08a', H: '#ff6b8b', Z: '#fde047', D: '#42280840' },
  },
  ragdoll: {
    id: 'ragdoll', name: 'Cloud Ragdoll', subtitle: 'Snow-white fluffy coat & sapphire eyes',
    colors: { '.': null, O: '#252a38', B: '#f8fafc', L: '#ffffff', S: '#dbe4f0', M: '#64748b', W: '#ffffff', P: '#f9a8d4', E: '#2563eb', G: '#e0f2fe', C: '#6366f1', Y: '#facc15', H: '#fb7185', Z: '#93c5fd', D: '#252a3838' },
  },
};

const BASE_IDLE = [
  '........................',
  '........................',
  '......O..........O......',
  '.....OLO........OBO.....',
  '.....OLPO......OPBO.....',
  '....OLPPOOOOOOOOPPBO....',
  '....OLLBBMBMMBMBBSSO....',
  '...OLLBBBBBBMMBBBBSSO...',
  '...OLMBGEBBBBBBGEBMSO...',
  '...OLBBEEBBWWBBEEBBSO...',
  '...OLMBBBWWPPWWBBBMSO...',
  '....OBBBWWWOOWWWBBSO....',
  '.....OOSWWWWWWWWSSO.....',
  '......OCCCCYYCCCCO......',
  '.....OLBBWWYYWWBBSO..OO.',
  '.....OLMBWWWWWWBMSO.OLBO',
  '.....OLBBWWWWWWBBSO.OMBO',
  '.....OBBMBWWWWBMBBO.OBSO',
  '.....OBBSBBBBBBBSBO.OBSO',
  '.....OSBOWWBBWWOBBBSBSO.',
  '......OOOWWOOWWOOOOOOO..',
  '.........OO..OO.........',
  '.....DDDDDDDDDDDDDD.....',
  '........................',
];

const BASE_SLEEP = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '...............ZZ.......',
  '................Z.......',
  '................ZZ......',
  '.....O......O...........',
  '....OLO....OBO..........',
  '....OLPO..OPBO..........',
  '...OLPPOOOOPPBOOOOO.....',
  '...OLLBBMMBBBOLLMBBO....',
  '..OLLBBBBBBBBSBBBMBBO...',
  '..OLBOOBBBBBOOOBBBMBSO..',
  '..OLBPPWWPPWWPPBBBBBSO..',
  '...OBBBWWWWWWBBBBBBBSO..',
  '....OOSWWWWWWBBOOOOOOO..',
  '.....OCCCCYYCCOBBMBBSO..',
  '......OOOOOOOOOSSSSSO...',
  '...............OOOOOO...',
  '.....DDDDDDDDDDDDDDD....',
  '........................',
];

function buildAnimations() {
  const idle1 = patchFrame(BASE_IDLE, [[13, 20, 'OO..'], [14, 19, 'OLBO.'], [15, 19, 'OMBO.'], [16, 8, 'WWWWWWWWBSO.OBSO']]);
  const idle2 = patchFrame(BASE_IDLE, [[2, 0, '........................'], [3, 6, 'O..........O'], [4, 5, 'OLO........OBO'], [14, 21, '.OO'], [15, 20, '.OLB']]);
  const idle3 = patchFrame(BASE_IDLE, [[13, 21, 'OO.'], [14, 20, 'OLBO'], [15, 20, 'OMBO']]);

  const blinkClosed = patchFrame(BASE_IDLE, [[8, 7, 'BBBBBBBBBB'], [9, 7, 'OOBBWWBBOO']]);
  const blinkClosed2 = patchFrame(blinkClosed, [[13, 21, 'OO.'], [14, 20, 'OLBO']]);

  const purrCore = patchFrame(BASE_IDLE, [[8, 7, 'OOBBBBBBOO'], [9, 6, 'BOBBOBWWBOBBO'], [10, 6, 'PPBWWPPWWBPP']]);
  const purr0 = patchFrame(purrCore, [[4, 1, 'H.H'], [5, 1, 'HHH'], [6, 2, 'H']]);
  const purr1 = patchFrame(purrCore, [[3, 1, 'H.H'], [4, 1, 'HHH'], [5, 2, 'H'], [13, 20, 'OO..'], [14, 19, 'OLBO.']]);
  const purr2 = patchFrame(purrCore, [[1, 2, 'H.H'], [2, 2, 'HHH'], [3, 3, 'H'], [5, 21, 'H']]);
  const purr3 = patchFrame(purrCore, [[0, 3, 'H'], [2, 20, 'H.H'], [3, 20, 'HHH'], [4, 21, 'H']]);

  const paw0 = patchFrame(BASE_IDLE, [[12, 1, 'Z'], [14, 2, 'OO.'], [15, 1, 'OWWOO'], [16, 1, 'OWPOO'], [17, 2, 'OBBO'], [18, 3, 'OBBO'], [19, 8, 'BBBB'], [20, 8, 'OOOOO'], [21, 9, '..']]);
  const paw1 = patchFrame(BASE_IDLE, [[9, 2, 'Z'], [10, 0, 'Z'], [11, 2, 'OO.'], [12, 1, 'OWWOO'], [13, 1, 'OWPO'], [14, 2, 'OBBO'], [15, 3, 'OB'], [19, 8, 'BBBB'], [20, 8, 'OOOOO'], [21, 9, '..']]);
  const paw2 = patchFrame(paw1, [[8, 2, 'Z'], [9, 0, 'Z..'], [10, 2, 'Z'], [13, 1, 'OPWO']]);
  const paw3 = patchFrame(paw0, [[10, 1, 'Z'], [12, 2, 'OO.'], [13, 1, 'OWWO'], [14, 1, 'OWPO'], [15, 2, 'OBBO'], [16, 3, 'OB']]);

  const sleep1 = patchFrame(BASE_SLEEP, [[4, 17, 'ZZZ'], [5, 19, 'Z'], [6, 15, '...Z....'], [7, 16, '.ZZZ'], [8, 16, '..'], [11, 12, 'OPBOOOOOO'], [12, 12, 'PBLLMBBO.']]);
  const sleep2 = patchFrame(sleep1, [[2, 19, 'ZZZ'], [3, 21, 'Z'], [4, 17, '...Z...'], [5, 19, 'ZZZ'], [6, 18, '.'], [7, 15, 'ZZ..'], [8, 16, 'ZZ']]);
  const sleep3 = patchFrame(BASE_SLEEP, [[1, 20, 'ZZZ'], [2, 22, 'Z'], [3, 21, 'Z'], [4, 20, 'ZZZ'], [6, 15, '.ZZ'], [7, 16, '.ZZ'], [8, 16, '..']]);

  // NEW MeowMood Poses!
  // 1) Happy (radiant bounce + golden sparkles!)
  const happySmile = patchFrame(BASE_IDLE, [[8, 7, 'OOBBBBBBOO'], [9, 6, 'BOBBOBWWBOBBO'], [10, 6, 'PPBWWPPWWBPP'], [11, 10, 'OPO.']]);
  const hopBase = [...happySmile.slice(1, 22), '........................', '.....DDDDDDDDDDDDDD.....', '........................'];
  const happy0 = patchFrame(happySmile, [[1, 2, 'Y'], [2, 1, 'YYY'], [3, 2, 'Y'], [2, 20, 'Y']]);
  const happy1 = patchFrame(hopBase, [[0, 20, 'Y'], [1, 19, 'YYY'], [2, 20, 'Y'], [1, 3, 'H.H'], [2, 3, 'HHH'], [3, 4, 'H']]);
  const happy2 = patchFrame(happySmile, [[0, 11, 'Y'], [1, 10, 'YYY'], [2, 11, 'Y'], [3, 2, 'Y'], [3, 21, 'Y']]);
  const happy3 = patchFrame(hopBase, [[1, 2, 'Y'], [2, 1, 'YYY'], [3, 2, 'Y'], [1, 20, 'H.H'], [2, 20, 'HHH']]);

  // 2) Comfort (gentle supportive listening pose with floating warm heart)
  const comfortBase = patchFrame(BASE_IDLE, [[8, 7, 'GEBBBBBBGE'], [9, 7, 'EEBBWWBBEE'], [10, 6, 'PPBWWPPWWBPP']]);
  const comfort0 = patchFrame(comfortBase, [[3, 1, 'H.H'], [4, 1, 'HHH'], [5, 2, 'H']]);
  const comfort1 = patchFrame(comfortBase, [[2, 1, 'H.H'], [3, 1, 'HHH'], [4, 2, 'H'], [8, 7, 'OOBBBBBBOO'], [9, 7, 'OOBBWWBBOO']]);
  const comfort2 = patchFrame(comfortBase, [[1, 2, 'H.H'], [2, 2, 'HHH'], [3, 3, 'H'], [3, 20, 'H.H'], [4, 20, 'HHH']]);
  const comfort3 = patchFrame(comfortBase, [[2, 20, 'H.H'], [3, 20, 'HHH'], [4, 21, 'H']]);

  // 3) Scratch (energetic dual-paw stress-paper shredder swipes!)
  const fierceFace = patchFrame(BASE_IDLE, [[8, 7, 'OOBBBBBBOO'], [9, 7, 'EEBBWWBBEE'], [11, 10, 'OPO.'], [12, 10, 'OPPO']]);
  const scratch0 = patchFrame(fierceFace, [[1, 2, 'H'], [2, 3, 'H'], [3, 4, 'H'], [12, 1, 'OO.'], [13, 0, 'OWWOO'], [14, 0, 'OWPOO']]);
  const scratch1 = patchFrame(fierceFace, [[1, 21, 'H'], [2, 20, 'H'], [3, 19, 'H'], [12, 20, '.OO'], [13, 19, 'OOWWO'], [14, 19, 'OOPWO']]);
  const scratch2 = patchFrame(fierceFace, [[0, 3, 'Y'], [1, 2, 'Y'], [2, 1, 'Y'], [0, 20, 'Y'], [1, 21, 'Y'], [11, 1, 'OO'], [12, 0, 'OWWO']]);
  const scratch3 = patchFrame(fierceFace, [[1, 10, 'H.H'], [2, 11, 'H'], [11, 20, 'OO'], [12, 19, 'OWWO'], [13, 19, 'OPWO']]);

  return {
    width: 24,
    height: 24,
    animations: {
      idle: { label: 'Idle', fps: 4, frames: [BASE_IDLE, idle1, idle2, idle3] },
      blink: { label: 'Blink', fps: 5, frames: [BASE_IDLE, blinkClosed, blinkClosed2, BASE_IDLE] },
      purr: { label: 'Purr', fps: 6, frames: [purr0, purr1, purr2, purr3] },
      paw: { label: 'Wave', fps: 6, frames: [paw0, paw1, paw2, paw3] },
      sleep: { label: 'Sleep', fps: 3, frames: [BASE_SLEEP, sleep1, sleep2, sleep3] },
      happy: { label: 'Happy', fps: 6, frames: [happy0, happy1, happy2, happy3] },
      comfort: { label: 'Comfort', fps: 4, frames: [comfort0, comfort1, comfort2, comfort3] },
      scratch: { label: 'Scratch', fps: 8, frames: [scratch0, scratch1, scratch2, scratch3] },
    },
  };
}

// --- 24 Official MeowVerse Wearables ---
const WEARABLES = [
  { id: 'acc-bow', slot: 'head', name: 'Pita Sakura', emoji: '🎀', price: 0, desc: 'Pita pink manis di telinga kanan', colors: { O: '#4a1c2e', P: '#ff6b9d', L: '#ffb3cf', C: '#ff3b7d' }, rows: [[1, 14, '.OO.OO.'], [2, 13, 'OPPOPPO'], [3, 13, 'OLPCPPO'], [4, 14, '.OO.OO.']] },
  { id: 'acc-glasses', slot: 'eyes', name: 'Kacamata Pintar', emoji: '👓', price: 0, desc: 'Kacamata bulat estetik buat nulis jurnal', colors: { O: '#3b2820', G: '#bae6fd99', L: '#ffffffcc' }, rows: [[7, 6, 'OOOO....OOOO'], [8, 5, 'O.LG.OOOO.LG.O'], [9, 5, 'O.GG.O..O.GG.O'], [10, 6, 'OOOO....OOOO']] },
  { id: 'acc-scarf', slot: 'neck', name: 'Syal Hangat', emoji: '🧣', price: 0, desc: 'Syal rajut merah-krem super cozy', colors: { O: '#7f1d1d', R: '#ef4444', L: '#fca5a5', W: '#fef3c7' }, rows: [[12, 6, 'OOOOOOOOOOOO'], [13, 5, 'ORWLRRWLRRWRO'], [14, 6, 'OOOOOOORWROO'], [15, 13, 'ORRO'], [16, 13, 'OWWO'], [17, 13, 'OOOO']] },
  { id: 'acc-nightcap', slot: 'head', name: 'Topi Tidur', emoji: '🌙', price: 30, desc: 'Topi tidur pixel bintang buat curhat malam', colors: { O: '#1e1b4b', B: '#4f46e5', L: '#818cf8', Y: '#fde047', W: '#ffffff' }, rows: [[0, 14, '.OO.'], [1, 12, 'OOBWO'], [2, 9, 'OOOBLBO'], [3, 7, 'OOBYBBBO'], [4, 6, 'OWWWWWWWWO'], [5, 6, '.OOOOOOOO.']] },
  { id: 'acc-sprout', slot: 'head', name: 'Tunas Daun', emoji: '🌱', price: 35, desc: 'Tunas hijau segar simbol bertumbuh tiap hari', colors: { O: '#1f4d28', G: '#4ade80', L: '#bbf7d0', S: '#16a34a' }, rows: [[0, 8, '.OO...OO.'], [1, 7, 'OLGO.OGSO'], [2, 8, 'OOGOOGOO'], [3, 11, 'OS'], [4, 11, 'OS']] },
  { id: 'acc-moon', slot: 'head', name: 'Mahkota Bulan', emoji: '🌛', price: 45, desc: 'Bulan sabit emas berkilau di dahi', colors: { O: '#713f12', Y: '#fde047', W: '#fef9c3' }, rows: [[1, 10, 'OO.'], [2, 9, 'OYO'], [3, 9, 'OYWO'], [4, 10, 'OOYO'], [5, 10, '.OO.']] },
  { id: 'acc-beret', slot: 'head', name: 'Topi Beret', emoji: '🎨', price: 50, desc: 'Topi seniman Prancis warna berry', colors: { O: '#3b1526', B: '#c93b6b', L: '#f4729f', S: '#932349' }, rows: [[1, 11, 'OO'], [2, 8, '.OOOOOOO.'], [3, 6, 'OLLBBBBBSO'], [4, 6, 'OBBBBBSSSO'], [5, 7, '.OOOOOOO.']] },
  { id: 'acc-bowtie', slot: 'neck', name: 'Dasi Kupu-kupu', emoji: '🎀', price: 40, desc: 'Dasi mungil rapi di kerah kucingmu', colors: { O: '#1e3a8a', B: '#3b82f6', L: '#93c5fd' }, rows: [[13, 9, 'OO.OO.OO'], [14, 9, 'OLBOBBLO'], [15, 9, 'OO.OO.OO']] },
  { id: 'acc-shades', slot: 'eyes', name: 'Kacamata Hitam', emoji: '🕶️', price: 50, desc: 'Biar kucingmu tampil super cool!', colors: { O: '#11131d', D: '#1f2937', L: '#93c5fd' }, rows: [[7, 5, 'OOOOOO..OOOOOO'], [8, 5, 'OLDDDDOOOLDDDDO'], [9, 6, 'ODDDDO..ODDDDO'], [10, 7, 'OOOO....OOOO']] },
  { id: 'acc-3d', slot: 'eyes', name: 'Kacamata 3D', emoji: '🎬', price: 55, desc: 'Kacamata retro merah-biru pixel!', colors: { O: '#1e293b', W: '#ffffff', R: '#ef4444', C: '#06b6d4' }, rows: [[7, 5, 'WWWWWW..WWWWWW'], [8, 5, 'WRRRRWWWWWCCCC'], [9, 6, 'WRRRW..WCCCW'], [10, 6, 'WWWWW..WWWWW']] },
  { id: 'acc-bellgold', slot: 'neck', name: 'Lonceng Jumbo', emoji: '🔔', price: 55, desc: 'Lonceng emas raksasa penanda hadir', colors: { O: '#713f12', Y: '#facc15', L: '#fef08a', S: '#ca8a04' }, rows: [[13, 10, 'OOOO'], [14, 9, 'OLYSO'], [15, 9, 'OYYSO'], [16, 10, 'OOOO']] },
  { id: 'acc-straw', slot: 'head', name: 'Topi Jerami', emoji: '👒', price: 65, desc: 'Topi santai liburan penuh ketenangan', colors: { O: '#5c3d12', Y: '#f6c967', L: '#fde69e', R: '#e11d48' }, rows: [[1, 9, 'OOOOOO'], [2, 8, 'OLLYLLYO'], [3, 8, 'ORRRRRRO'], [4, 5, 'OYYYYYYYYYYYYO'], [5, 5, '.OOOOOOOOOOOO.']] },
  { id: 'acc-monocle', slot: 'eyes', name: 'Monokel Sultan', emoji: '🧐', price: 70, desc: 'Monokel emas elegan untuk pendengar bijak', colors: { O: '#92400e', Y: '#fbbf24', G: '#e0f2fe88' }, rows: [[7, 14, 'YYYY'], [8, 13, 'YGGGY'], [9, 13, 'YGGGY'], [10, 14, 'YYYY'], [11, 17, 'Y'], [12, 17, 'Y']] },
  { id: 'acc-starshades', slot: 'eyes', name: 'Kacamata Bintang', emoji: '🤩', price: 75, desc: 'Gaya superstar warna pink-emas', colors: { O: '#831843', P: '#f472b6', Y: '#fde047' }, rows: [[7, 6, 'OOOO....OOOO'], [8, 5, 'OPYPPPOOPYPPPO'], [9, 6, 'OPPPPO..OPPPPO'], [10, 7, 'OOOO....OOOO']] },
  { id: 'acc-crown', slot: 'head', name: 'Mahkota Raja', emoji: '👑', price: 80, desc: 'Mahkota emas berkilau dengan permata', colors: { O: '#5c3c09', Y: '#fbbf24', L: '#fef08a', R: '#ef4444', B: '#38bdf8' }, rows: [[1, 8, 'O..OO..O'], [2, 8, 'OYOYYOYO'], [3, 8, 'OLLYLLYO'], [4, 8, 'OYBRRBYO'], [5, 8, 'OOOOOOOO']] },
  { id: 'acc-cape', slot: 'neck', name: 'Jubah Pahlawan', emoji: '🦸', price: 80, desc: 'Jubah merah pelindung hati anti-badmood!', colors: { O: '#7f1d1d', R: '#dc2626', L: '#f87171', Y: '#fbbf24' }, rows: [[13, 4, 'OO..OYYYYO..OO'], [14, 3, 'ORRO........ORRO'], [15, 2, 'OLRRO......ORRLO'], [16, 2, 'ORRRO......ORRRO'], [17, 2, 'ORRO........ORRO']] },
  { id: 'acc-astronaut', slot: 'head', name: 'Helm Astronot', emoji: '🧑‍🚀', price: 85, desc: 'Helm luar angkasa kaca transparan', colors: { O: '#334155', W: '#f8fafc', G: '#bae6fd77', L: '#ffffffbb' }, rows: [[1, 6, '.OOOOOOOOOO.'], [2, 4, 'OOWWWWWWWWWWO'], [3, 3, 'OWGLLGGGGGGGWO'], [4, 3, 'OWGLLGGGGGGGWO'], [5, 3, 'OWGGGGGGGGGGWO']] },
  { id: 'acc-tophat', slot: 'head', name: 'Topi Sulap', emoji: '🎩', price: 90, desc: 'Topi pesulap elegan berkelas', colors: { O: '#0f101a', B: '#2a2e45', L: '#4a5073', R: '#e11d48' }, rows: [[0, 9, 'OOOOOO'], [1, 8, 'OLBBBBBO'], [2, 8, 'OLBBBBBO'], [3, 8, 'ORRRRRRO'], [4, 6, 'OOOOOOOOOOOO']] },
  { id: 'gacha-flower', slot: 'head', rarity: 'RARE', price: 75, name: 'Mahkota Bunga', emoji: '🌺', desc: 'Rangkaian bunga pastel langka di kepala', colors: { O: '#3f2e20', P: '#fb7185', Y: '#fde047', G: '#4ade80', B: '#93c5fd' }, rows: [[3, 7, 'OGPYBGPYGO'], [4, 8, 'OPGYBGYPO']] },
  { id: 'gacha-witch', slot: 'head', rarity: 'EPIC', price: 95, name: 'Topi Penyihir', emoji: '🧙', desc: 'Topi penyihir ungu misterius + pita emas', colors: { O: '#1e1033', P: '#7c3aed', L: '#a78bfa', Y: '#fbbf24' }, rows: [[0, 11, 'OO.'], [1, 10, 'OLPO'], [2, 9, 'OLPPPO'], [3, 8, 'OYYYYYYO'], [4, 5, 'OPPPPPPPPPPPPO'], [5, 5, '.OOOOOOOOOOOO.']] },
  { id: 'gacha-headphones', slot: 'head', rarity: 'EPIC', price: 95, name: 'Headphone Neon', emoji: '🎧', desc: 'Headphone keren buat dengerin lo-fi & hujan', colors: { O: '#0f172a', B: '#334155', C: '#38bdf8', P: '#f472b6' }, rows: [[2, 7, '.OOOOOOOO.'], [3, 5, 'OO........OO'], [4, 4, 'O..........O'], [6, 2, 'OCB........BCO'], [7, 2, 'OPB........BPO'], [8, 2, 'OCB........BCO']] },
  { id: 'gacha-halo', slot: 'head', rarity: 'LEGENDARY', price: 130, name: 'Halo Emas Suci', emoji: '👼', desc: 'Cincin cahaya emas melayang legendaris!', colors: { O: '#b45309', Y: '#fde047', W: '#ffffff' }, rows: [[0, 8, '.OYYYYYO.'], [1, 7, 'OWY...YWO'], [2, 8, '.OYYYYYO.']] },
  { id: 'gacha-mlg', slot: 'eyes', rarity: 'LEGENDARY', price: 120, name: 'MLG Pixel Shades', emoji: '😎', desc: 'Kacamata legendaris anti-galau!', colors: { O: '#09090b', W: '#ffffff' }, rows: [[8, 4, 'OOOOOOOOOOOOOOOO'], [9, 5, 'OOWOOWO..OOWOOWO'], [10, 6, 'OOOOO....OOOOO']] },
  { id: 'gacha-wings', slot: 'neck', rarity: 'LEGENDARY', price: 140, name: 'Sayap Malaikat', emoji: '🪽', desc: 'Sayap putih emas melayang di punggung!', colors: { O: '#94a3b8', W: '#ffffff', L: '#e0f2fe', Y: '#fde047' }, rows: [[11, 0, '.OO..............OO.'], [12, 0, 'OWWO............OWWO'], [13, 0, 'OWLWOO........OOWLWO'], [14, 1, 'OWLLWO......OWLLWO'], [15, 2, 'OYYWO......OWYYO'], [16, 3, '.OO........OO.']] },
];

// --- Pixel Grid Drawing Primitives for 6 HD Scenes (90x160 upscaled 6x -> 540x960) ---
function createGrid(w, h) { return { w, h, data: new Uint8Array(w * h * 4) }; }
function setPx(g, x, y, r, gv, b, a = 255) {
  if (x < 0 || x >= g.w || y < 0 || y >= g.h) return;
  blendPixel(g.data, (y * g.w + x) * 4, r, gv, b, a);
}
function fillRect(g, x0, y0, rw, rh, hex) {
  const c = hexToRgba(hex);
  if (!c) return;
  for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) setPx(g, x, y, c[0], c[1], c[2], c[3]);
}
function fillGradV(g, y0, y1, hexA, hexB, bands = 14) {
  const a = hexToRgba(hexA), b = hexToRgba(hexB);
  const span = Math.max(1, y1 - y0);
  for (let y = y0; y < y1; y++) {
    const t = Math.floor(((y - y0) / span) * bands) / Math.max(1, bands - 1);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const gv = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    for (let x = 0; x < g.w; x++) setPx(g, x, y, r, gv, bl, 255);
  }
}
function drawCircle(g, cx, cy, rad, hex) {
  const c = hexToRgba(hex);
  for (let y = cy - rad; y <= cy + rad; y++) {
    for (let x = cx - rad; x <= cx + rad; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) setPx(g, x, y, c[0], c[1], c[2], c[3]);
    }
  }
}
function drawStars(g, seedInit, count, maxY, colors) {
  let seed = seedInit >>> 0;
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed % g.w;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const y = seed % maxY;
    const c = hexToRgba(colors[i % colors.length]);
    setPx(g, x, y, c[0], c[1], c[2], c[3]);
    if (i % 6 === 0) {
      setPx(g, x - 1, y, c[0], c[1], c[2], 140);
      setPx(g, x + 1, y, c[0], c[1], c[2], 140);
      setPx(g, x, y - 1, c[0], c[1], c[2], 140);
      setPx(g, x, y + 1, c[0], c[1], c[2], 140);
    }
  }
}
function drawCloud(g, cx, cy, w, hex, shadeHex) {
  fillRect(g, cx - w, cy, w * 2, 5, shadeHex);
  fillRect(g, cx - w + 2, cy - 2, w * 2 - 4, 5, hex);
  drawCircle(g, cx - Math.floor(w * 0.45), cy - 2, 4, hex);
  drawCircle(g, cx + Math.floor(w * 0.2), cy - 3, 5, hex);
  drawCircle(g, cx + Math.floor(w * 0.6), cy - 1, 3, hex);
}
function upscaleGridToPng(grid, scale = 6) {
  const W = grid.w * scale, H = grid.h * scale;
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      const s = (y * grid.w + x) * 4;
      const r = grid.data[s], gv = grid.data[s + 1], b = grid.data[s + 2], a = grid.data[s + 3];
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const d = ((y * scale + dy) * W + (x * scale + dx)) * 4;
          out[d] = r; out[d + 1] = gv; out[d + 2] = b; out[d + 3] = a;
        }
      }
    }
  }
  return encodePngRgba(W, H, out);
}

function drawCrescentMoon(g, cx, cy, rad, cutDx, cutDy, cutRad, hex) {
  const c = hexToRgba(hex);
  const y0 = Math.floor(cy - rad), y1 = Math.ceil(cy + rad);
  const x0 = Math.floor(cx - rad), x1 = Math.ceil(cx + rad);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const inOuter = (x - cx) ** 2 + (y - cy) ** 2 <= rad * rad;
      const inCut = (x - (cx + cutDx)) ** 2 + (y - (cy + cutDy)) ** 2 <= cutRad * cutRad;
      if (inOuter && !inCut) setPx(g, x, y, c[0], c[1], c[2], c[3]);
    }
  }
}

// 6 Cozy Pixel-Art Diary Scenes (90x160 -> 540x960)
function sceneStarryWindow() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 118, '#1a153a', '#44317a', 14);
  drawStars(g, 42, 65, 95, ['#fffbeb', '#fde047', '#c4b5fd', '#f9a8d4']);
  drawCrescentMoon(g, 68, 28, 10, 4, -3, 9, '#fef08a');
  // Cozy pastel clouds
  drawCloud(g, 24, 68, 14, '#5b4398', '#3c2a6e');
  drawCloud(g, 68, 80, 12, '#644ba6', '#433078');
  // Window wooden frame
  fillRect(g, 0, 0, 6, 122, '#3b2434');
  fillRect(g, 84, 0, 6, 122, '#3b2434');
  fillRect(g, 0, 0, 90, 7, '#3b2434');
  fillRect(g, 43, 6, 4, 114, '#4c2f43');
  fillRect(g, 6, 62, 78, 3, '#4c2f43');
  // Warm desk & sill
  fillRect(g, 0, 116, 90, 44, '#513244');
  fillRect(g, 0, 116, 90, 5, '#734a62');
  // Cozy fairy string lights along top
  for (let x = 10; x < 82; x += 12) {
    drawCircle(g, x, 10 + (x % 24 === 10 ? 2 : 0), 3, '#fde04744');
    fillRect(g, x - 1, 9 + (x % 24 === 10 ? 2 : 0), 2, 2, '#fef08a');
  }
  // Open pixel diary book + warm mug on sill
  fillRect(g, 12, 126, 28, 12, '#fde8f1');
  fillRect(g, 25, 126, 2, 12, '#d8b4fe');
  fillRect(g, 15, 129, 8, 1, '#a78bfa');
  fillRect(g, 15, 132, 7, 1, '#a78bfa');
  fillRect(g, 29, 129, 8, 1, '#f472b6');
  fillRect(g, 64, 124, 10, 12, '#fbbf24');
  fillRect(g, 74, 127, 3, 6, '#fbbf24');
  fillRect(g, 67, 119, 1, 4, '#ffffff88');
  fillRect(g, 71, 117, 1, 5, '#ffffff88');
  return g;
}

function sceneRainyCafe() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 115, '#2b3448', '#56647c', 12);
  // Distant rainy city bokeh lights
  drawCircle(g, 20, 74, 6, '#fbbf2455');
  drawCircle(g, 52, 66, 8, '#f472b644');
  drawCircle(g, 74, 78, 5, '#38bdf855');
  // Rain streaks on glass
  let s = 777;
  for (let i = 0; i < 65; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const x = s % 90;
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const y = s % 110;
    fillRect(g, x, y, 1, 5, '#cbd5e166');
  }
  // Hanging warm cafe pendant lamps
  for (const lx of [24, 66]) {
    fillRect(g, lx, 0, 2, 22, '#2d1c15');
    fillRect(g, lx - 6, 22, 14, 5, '#593320');
    drawCircle(g, lx + 1, 30, 14, '#fbbf2433');
    drawCircle(g, lx + 1, 29, 5, '#fef08a');
  }
  // Warm wooden cafe counter
  fillRect(g, 0, 114, 90, 46, '#4a2b1d');
  fillRect(g, 0, 114, 90, 5, '#7c4b32');
  // Coffee cup + croissant
  fillRect(g, 14, 122, 11, 10, '#fff7ed');
  fillRect(g, 16, 123, 7, 2, '#92400e');
  fillRect(g, 62, 124, 16, 8, '#d97706');
  fillRect(g, 64, 122, 12, 4, '#f59e0b');
  return g;
}

function sceneSakuraBreeze() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 112, '#f9a8d4', '#fef3c7', 14);
  drawCircle(g, 70, 34, 12, '#fff7ed');
  // Soft distant hills
  fillRect(g, 0, 96, 90, 22, '#c084fc');
  drawCircle(g, 24, 102, 26, '#d8b4fe');
  drawCircle(g, 72, 104, 28, '#c084fc');
  // Sakura tree canopy top-left & top-right
  for (const [cx, cy, r, col] of [
    [10, 16, 18, '#f472b6'], [26, 12, 14, '#fbcfe8'], [80, 18, 16, '#f472b6'], [66, 10, 12, '#fda4af'],
  ]) drawCircle(g, cx, cy, r, col);
  // Floating sakura petals
  let s = 909;
  for (let i = 0; i < 40; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const x = s % 90;
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const y = 20 + (s % 100);
    fillRect(g, x, y, 2, 1, i % 2 ? '#fff1f2' : '#fbcfe8');
  }
  // Soft meadow ground
  fillRect(g, 0, 114, 90, 46, '#86efac');
  fillRect(g, 0, 120, 90, 40, '#4ade80');
  return g;
}

function sceneMatchaVeranda() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 108, '#dcfce7', '#fef9c3', 12);
  // Bamboo stalks in garden
  for (const bx of [12, 22, 68, 78, 84]) {
    fillRect(g, bx, 0, 4, 112, '#4d7c0f');
    fillRect(g, bx + 1, 0, 1, 112, '#84cc16');
    for (let y = 16; y < 108; y += 22) fillRect(g, bx, y, 4, 1, '#365314');
  }
  // Soft sunlight glow
  drawCircle(g, 45, 38, 18, '#fef08a55');
  // Kyoto wooden veranda (engawa)
  fillRect(g, 0, 108, 90, 52, '#784826');
  for (let y = 112; y < 160; y += 8) fillRect(g, 0, y, 90, 1, '#573218');
  // Matcha tea bowl on tatami mat
  fillRect(g, 10, 120, 70, 26, '#d9f99d');
  fillRect(g, 10, 120, 70, 2, '#3f6212');
  fillRect(g, 10, 144, 70, 2, '#3f6212');
  fillRect(g, 60, 126, 12, 9, '#1f2937');
  fillRect(g, 62, 127, 8, 2, '#65a30d');
  return g;
}

function sceneSunsetRooftop() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 110, '#4c1d95', '#fb923c', 16);
  drawCircle(g, 45, 76, 16, '#fde047');
  drawCircle(g, 45, 76, 24, '#fdba7444');
  drawCloud(g, 20, 42, 14, '#fda4af', '#f472b6');
  drawCloud(g, 72, 54, 15, '#fed7aa', '#fb923c');
  // City silhouette
  const bldgs = [[0, 86, 14], [14, 78, 12], [26, 90, 10], [54, 82, 14], [68, 72, 12], [80, 86, 10]];
  for (const [x, y, w] of bldgs) {
    fillRect(g, x, y, w, 114 - y, '#2e1065');
    for (let wy = y + 4; wy < 108; wy += 6) {
      fillRect(g, x + 3, wy, 2, 3, '#fde047');
      if (w > 11) fillRect(g, x + 8, wy, 2, 3, '#fbbf24');
    }
  }
  // Rooftop ledge & fence
  fillRect(g, 0, 112, 90, 48, '#3b1f54');
  fillRect(g, 0, 112, 90, 5, '#6b3fa0');
  return g;
}

function sceneCloudSanctuary() {
  const g = createGrid(90, 160);
  fillGradV(g, 0, 160, '#a5b4fc', '#fbcfe8', 16);
  drawStars(g, 1234, 45, 95, ['#ffffff', '#fef08a', '#e0e7ff']);
  // Dreamy pastel cloud bank
  drawCloud(g, 16, 46, 16, '#ffffff', '#e0e7ff');
  drawCloud(g, 74, 38, 14, '#fff1f2', '#fbcfe8');
  drawCloud(g, 48, 76, 18, '#ffffff', '#ddd6fe');
  // Fluffy cloud floor
  for (let x = 0; x <= 90; x += 14) {
    drawCircle(g, x, 122, 14, '#ffffff');
    drawCircle(g, x + 7, 134, 16, '#f5f3ff');
  }
  fillRect(g, 0, 132, 90, 28, '#ede9fe');
  return g;
}

// --- Launcher Icon & Android Status-Bar Icon Generator ---
function generateIcons() {
  function renderLauncher(size, maskable = false) {
    const gridSize = 32;
    const g = createGrid(gridSize, gridSize);
    fillGradV(g, 0, gridSize, '#3b1d7a', '#a78bfa', 12);
    drawStars(g, 55, 16, 16, ['#ffffff', '#fde047']);
    // Small glowing crescent moon top-right (clean cutout over sky gradient)
    drawCrescentMoon(g, 25, 6, 3.2, 1.5, -1.2, 2.8, '#fef08a');
    // Draw cozy Sakura/Ginger pixel cat centered!
    const catColors = PALETTES.ginger.colors;
    const off = maskable ? 5 : 4;
    for (let r = 0; r < 24; r++) {
      for (let c = 0; c < 24; c++) {
        const ch = BASE_IDLE[r][c];
        if (ch === '.' || !catColors[ch]) continue;
        const rgba = hexToRgba(catColors[ch]);
        const gx = off + Math.floor(c * (maskable ? 22 / 24 : 1));
        const gy = off + Math.floor(r * (maskable ? 22 / 24 : 1));
        setPx(g, gx, gy, rgba[0], rgba[1], rgba[2], rgba[3]);
      }
    }
    // Floating pink heart top-left
    const hPx = [[5, 6], [7, 6], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [5, 8], [6, 8], [7, 8], [6, 9]];
    for (const [x, y] of hPx) fillRect(g, x, y, 1, 1, '#ff6b9d');

    const scale = Math.floor(size / gridSize);
    const out = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const sy = Math.min(gridSize - 1, Math.floor(y / scale));
      for (let x = 0; x < size; x++) {
        const sx = Math.min(gridSize - 1, Math.floor(x / scale));
        const sIdx = (sy * gridSize + sx) * 4;
        const dIdx = (y * size + x) * 4;
        out[dIdx] = g.data[sIdx];
        out[dIdx + 1] = g.data[sIdx + 1];
        out[dIdx + 2] = g.data[sIdx + 2];
        out[dIdx + 3] = g.data[sIdx + 3];
      }
    }
    return encodePngRgba(size, size, out);
  }

  function renderStatusBarIcon() {
    // 24x24 pure-white silhouette cat icon for Android notification bar
    const g = createGrid(24, 24);
    for (let r = 0; r < 24; r++) {
      for (let c = 0; c < 24; c++) {
        const ch = BASE_IDLE[r][c];
        if (ch !== '.' && ch !== 'D') setPx(g, c, r, 255, 255, 255, 255);
      }
    }
    return upscaleGridToPng(g, 3); // 72x72 crisp monochrome silhouette
  }

  return {
    icon192: renderLauncher(192, false),
    icon512: renderLauncher(512, false),
    maskable512: renderLauncher(512, true),
    statIcon: renderStatusBarIcon(),
  };
}

async function main() {
  await mkdir(ICONS_DIR, { recursive: true });
  await mkdir(RES_DIR, { recursive: true });
  await mkdir(SCENES_DIR, { recursive: true });

  // 1. Generate cat-data.js
  const spritePack = buildAnimations();
  const paletteIds = Object.keys(PALETTES);
  const catDataJs = `// Auto-generated standalone MeowMood v1.0.0 Pixel Cat Pack (MeowVerse Compatible)
export const GRID_WIDTH = 24;
export const GRID_HEIGHT = 24;
export const PALETTE_IDS = ${JSON.stringify(paletteIds, null, 2)};
export const PALETTES = ${JSON.stringify(PALETTES, null, 2)};
export const SPRITE_PACK = ${JSON.stringify(spritePack, null, 2)};
export const WEARABLES = ${JSON.stringify(WEARABLES, null, 2)};
export const WEARABLES_BY_ID = Object.fromEntries(WEARABLES.map((w) => [w.id, w]));
`;
  await writeFile(path.join(ROOT, 'cat-data.js'), catDataJs, 'utf8');
  console.log(`Generated cat-data.js (${paletteIds.length} cats, ${WEARABLES.length} wearables, ${Object.keys(spritePack.animations).length} animations).`);

  // 2. Generate launcher & status-bar icons
  const icons = generateIcons();
  await writeFile(path.join(ICONS_DIR, 'icon-192.png'), icons.icon192);
  await writeFile(path.join(ICONS_DIR, 'icon-512.png'), icons.icon512);
  await writeFile(path.join(ICONS_DIR, 'icon-maskable-512.png'), icons.maskable512);
  await writeFile(path.join(RES_DIR, 'ic_stat_mood.png'), icons.statIcon);
  console.log('Generated launcher icons (192, 512, maskable) & ic_stat_mood.png.');

  // 3. Generate 6 HD 540x960 pixel-art scenes
  const scenes = [
    ['scene_starry_window.png', sceneStarryWindow()],
    ['scene_rainy_cafe.png', sceneRainyCafe()],
    ['scene_sakura_breeze.png', sceneSakuraBreeze()],
    ['scene_matcha_veranda.png', sceneMatchaVeranda()],
    ['scene_sunset_rooftop.png', sceneSunsetRooftop()],
    ['scene_cloud_sanctuary.png', sceneCloudSanctuary()],
  ];
  for (const [name, grid] of scenes) {
    const png = upscaleGridToPng(grid, 6);
    await writeFile(path.join(SCENES_DIR, name), png);
    console.log(`Generated scenes/${name} (540x960, ${(png.length / 1024).toFixed(1)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
