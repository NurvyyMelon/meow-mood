/**
 * Generates ALL 6 True-Stereo 16-bit 44.1kHz Healing Soundscape WAVs in android-resources/sounds/
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAMPLE_RATE, ALL_SYNTH_BUILDERS } from '../sound-synth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'android-resources', 'sounds');

function encodeStereoWav16({ left, right }) {
  const n = left.length;
  const channels = 2;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = n * blockAlign;
  const wav = Buffer.alloc(44 + dataSize);

  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8, 'ascii');
  wav.write('fmt ', 12, 'ascii');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(channels, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(SAMPLE_RATE * blockAlign, 28);
  wav.writeUInt16LE(blockAlign, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < n; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    wav.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    wav.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  return wav;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  let totalBytes = 0;
  for (const [id, builder] of Object.entries(ALL_SYNTH_BUILDERS)) {
    const stereo = builder();
    const wav = encodeStereoWav16(stereo);
    const outPath = path.join(OUT_DIR, `${id}.wav`);
    await writeFile(outPath, wav);
    totalBytes += wav.length;
    console.log(`Generated ${id}.wav (${(stereo.left.length / SAMPLE_RATE).toFixed(2)}s stereo, ${(wav.length / 1024).toFixed(0)} KB)`);
  }
  console.log(`TOTAL 6 STEREO HEALING WAVs: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
