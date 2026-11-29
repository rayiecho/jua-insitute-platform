// Jua's own background music for lesson videos, made in code so it is free to use
// forever: soft chords (D – Bm – G – A) with a light marimba-like pattern on top.
// A 16-second loop, played quietly under the narration. Writes public/hub-music/warm.wav.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const RATE = 22050;
const BAR = 4; // seconds per chord
const LOOP = BAR * 4;
const n = RATE * LOOP;
const out = new Float32Array(n);
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// D major, B minor, G major, A major (voiced low and close, warm).
const CHORDS = [
  [50, 57, 62, 66],
  [47, 54, 59, 62],
  [43, 50, 55, 59],
  [45, 52, 57, 61],
];
// Marimba notes per chord, eighth notes, from the chord's upper notes.
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

function add(start, dur, f, amp, shape) {
  const s0 = Math.floor(start * RATE);
  const len = Math.floor(dur * RATE);
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const v = shape(t, dur) * amp * (Math.sin(2 * Math.PI * f * t) + 0.18 * Math.sin(2 * Math.PI * 2 * f * t));
    out[(s0 + i) % n] += v; // wrap around so the loop is seamless
  }
}
const pad = (t, d) => Math.min(1, t / 1.4) * Math.min(1, (d - t) / 1.6);
const pluck = (t) => Math.exp(-t * 5.5) * Math.min(1, t * 400);

CHORDS.forEach((chord, c) => {
  for (const m of chord) add(c * BAR, BAR + 1.6, hz(m), 0.09, pad);
  add(c * BAR, BAR + 1.6, hz(chord[0] - 12), 0.07, pad); // soft bass
  PATTERN.forEach((k, j) => {
    const note = chord[1 + (k % 3)] + 12;
    add(c * BAR + j * (BAR / 8), 1.2, hz(note), j % 4 === 0 ? 0.055 : 0.035, pluck);
  });
});

// Gentle low-pass (one-pole) to keep it soft, then normalise to a quiet level.
let y = 0;
for (let i = 0; i < n * 2; i++) {
  y += 0.18 * (out[i % n] - y);
  if (i >= n) out[i % n] = y;
}
const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;

const buf = Buffer.alloc(44 + n * 2);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + n * 2, 4);
buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(RATE, 24);
buf.writeUInt32LE(RATE * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round((out[i] / peak) * 0.7 * 32767), 44 + i * 2);

const file = path.join(ROOT, 'public', 'hub-music', 'warm.wav');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, buf);
console.log(`Wrote ${file} (${LOOP}s loop, ${(buf.length / 1024).toFixed(0)} KB)`);
