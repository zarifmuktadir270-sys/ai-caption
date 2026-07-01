import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createSilentWav(durationSeconds = 1, sampleRate = 8000) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = durationSeconds * byteRate;
  const fileSize = 36 + dataSize;

  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF identifier
  buffer.write('RIFF', 0);
  // File length
  buffer.writeUInt32LE(fileSize, 4);
  // RIFF type
  buffer.write('WAVE', 8);
  // Format chunk identifier
  buffer.write('fmt ', 12);
  // Format chunk length
  buffer.writeUInt32LE(16, 16);
  // Sample format (raw)
  buffer.writeUInt16LE(1, 20);
  // Channel count
  buffer.writeUInt16LE(numChannels, 22);
  // Sample rate
  buffer.writeUInt32LE(sampleRate, 24);
  // Byte rate
  buffer.writeUInt32LE(byteRate, 28);
  // Block alignment
  buffer.writeUInt16LE(blockAlign, 32);
  // Bits per sample
  buffer.writeUInt16LE(bitsPerSample, 34);
  // Data chunk identifier
  buffer.write('data', 36);
  // Data chunk length
  buffer.writeUInt32LE(dataSize, 40);

  // The rest of the buffer is filled with 0 (silence)

  return buffer;
}

const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

const wavPath = path.join(assetsDir, 'silent.wav');
fs.writeFileSync(wavPath, createSilentWav(1, 8000));
console.log(`Generated silent WAV asset at: ${wavPath}`);
