/**
 * Renders the original music-box loop behind "Relive this moment".
 * Notes wrap around the end of the buffer, so the loop has no seam.
 * Run: node scripts/generate-relive-theme.js
 */
const { Buffer } = require('buffer');
const fs = require('fs');
const path = require('path');

const RATE = 16000;
const BEAT = 0.5;
const CHORDS = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];
const total = Math.round(CHORDS.length * PATTERN.length * BEAT * RATE);
const mix = new Float64Array(total);

function addNote(start, frequency, seconds, gain, soft) {
  const length = Math.round(seconds * RATE);
  const from = Math.round(start * RATE);
  for (let i = 0; i < length; i += 1) {
    const time = i / RATE;
    const phase = 2 * Math.PI * frequency * time;
    const envelope = soft
      ? Math.sin((Math.PI * i) / length) ** 2
      : Math.min(1, time / 0.01) * Math.exp(-2.6 * time);
    const tone = soft
      ? Math.sin(phase)
      : Math.sin(phase) + 0.25 * Math.sin(phase * 3) * Math.exp(-6 * time);
    mix[(from + i) % total] += tone * envelope * gain;
  }
}

CHORDS.forEach((chord, bar) => {
  const barStart = bar * PATTERN.length * BEAT;
  chord
    .slice(0, 3)
    .forEach(note => addNote(barStart, note / 2, 5.5, 0.1, true));
  PATTERN.forEach((step, beat) =>
    addNote(barStart + beat * BEAT, chord[step] * 2, 2.2, 0.2, false),
  );
});

const peak = mix.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
const data = Buffer.alloc(total * 2);
mix.forEach((value, i) =>
  data.writeInt16LE(Math.round((value / peak) * 0.6 * 32767), i * 2),
);

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);

const target = path.join(
  __dirname,
  '../src/features/couple/assets/audio/relive_theme.wav',
);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, Buffer.concat([header, data]));
console.log(target, header.length + data.length);
