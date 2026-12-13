// Utilitas audio berbasis FFmpeg + sintesis musik latar sederhana (gratis, buatan sendiri).
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {CACHE, pastikan} from './jalur';
import {cariAlat} from './alat';

export function cekFfmpeg(): {ada: boolean; versi?: string; sumber?: string} {
  const a = cariAlat();
  if (!a) return {ada: false};
  const r = spawnSync(a.ffmpeg, ['-version'], {encoding: 'utf8', env: a.env, windowsHide: true});
  return {ada: true, versi: (r.stdout ?? '').split('\n')[0], sumber: a.sumber};
}

export const CARA_INSTAL_FFMPEG = `FFmpeg tidak ditemukan. Biasanya FFmpeg ikut terunduh otomatis lewat "npm run pasang".
Jalankan ulang "npm run pasang", atau pasang manual:
  • Windows : winget install Gyan.FFmpeg   (lalu buka ulang terminal)
  • macOS   : brew install ffmpeg
  • Linux   : sudo apt install ffmpeg   (Debian/Ubuntu)`;

function jalankan(alat: 'ffmpeg' | 'ffprobe', args: string[]): Promise<Buffer> {
  const a = cariAlat();
  if (!a) return Promise.reject(new Error(CARA_INSTAL_FFMPEG));
  const cmd = a[alat];
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, {env: a.env, windowsHide: true});
    const out: Buffer[] = [];
    let err = '';
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`${alat} gagal (${code}): ${err.slice(-600)}`))));
  });
}

export async function durasiAudio(file: string): Promise<number> {
  const out = await jalankan('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(out.toString().trim()) || 0;
}

/** Ambil isi chunk "data" dari WAV (panjang chunk bisa tak terisi saat ditulis ke pipe). */
function dataWav(buf: Buffer): Buffer {
  let i = 12;
  while (i + 8 <= buf.length) {
    const id = buf.toString('ascii', i, i + 4);
    const n = buf.readUInt32LE(i + 4);
    if (id === 'data') return Buffer.from(buf.subarray(i + 8));
    i += 8 + n + (n % 2);
  }
  return Buffer.alloc(0);
}

/** Amplitudo (RMS ternormalisasi 0..1) per frame video, untuk lip-sync & ducking. */
export async function amplitudoPerFrame(file: string, fps: number): Promise<number[]> {
  const sr = 8000;
  // WAV (bukan s16le mentah) agar juga jalan dengan FFmpeg ringkas bawaan Remotion.
  const wav = await jalankan('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(sr), '-c:a', 'pcm_s16le', '-f', 'wav', '-']);
  const pcm = dataWav(wav);
  const sampel = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const perFrame = sr / fps;
  const n = Math.ceil(sampel.length / perFrame);
  const rms: number[] = [];
  for (let f = 0; f < n; f++) {
    let s = 0;
    const a = Math.floor(f * perFrame);
    const b = Math.min(sampel.length, Math.floor((f + 1) * perFrame));
    for (let i = a; i < b; i++) s += (sampel[i] / 32768) ** 2;
    rms.push(Math.sqrt(s / Math.max(1, b - a)));
  }
  const urut = [...rms].sort((x, y) => x - y);
  const p95 = urut[Math.floor(urut.length * 0.95)] || 1;
  return rms.map((v) => Math.round(Math.min(1, v / p95) * 100) / 100);
}

/** Konversi audio apa pun ke mp3 (dipakai untuk musik WAV hasil sintesis). */
export async function keMp3(input: string, output: string): Promise<void> {
  await jalankan('ffmpeg', ['-y', '-v', 'error', '-i', input, '-codec:a', 'libmp3lame', '-b:a', '160k', output]);
}

// ───────────────────── Musik latar sintetis ─────────────────────
const SKALA: Record<string, number[][]> = {
  // akor (dalam semitone relatif A2=110Hz)
  pentatonik: [
    [0, 7, 12, 16],
    [-3, 4, 9, 14],
    [-5, 2, 7, 12],
    [-7, 0, 5, 9],
  ],
  minor: [
    [0, 3, 7, 12],
    [-4, 0, 3, 8],
    [-7, -3, 0, 5],
    [-5, -1, 2, 7],
  ],
  mayor: [
    [3, 7, 10, 15],
    [-2, 2, 5, 10],
    [0, 3, 7, 12],
    [-4, 0, 3, 8],
  ],
  horor: [
    [0, 1, 6, 12],
    [-1, 0, 5, 11],
    [0, 3, 6, 13],
    [-2, 1, 6, 10],
  ],
};
const MELODI: Record<string, number[]> = {
  pentatonik: [12, 14, 16, 19, 21, 24, 26, 28],
  minor: [12, 14, 15, 17, 19, 20, 24, 26],
  mayor: [15, 17, 19, 22, 24, 27, 29, 31],
  horor: [12, 13, 18, 19, 24, 25],
};

function frek(semitone: number): number {
  return 110 * 2 ** (semitone / 12);
}

/** Pseudo-random deterministik. */
function acak(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export async function buatMusik(
  outputMp3: string,
  detik: number,
  opsi: {skala: 'pentatonik' | 'minor' | 'mayor' | 'horor'; tempo: number; drum: boolean; seed?: number},
): Promise<void> {
  const sr = 44100;
  const n = Math.ceil((detik + 1) * sr);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const akor = SKALA[opsi.skala] ?? SKALA.minor;
  const melodi = MELODI[opsi.skala] ?? MELODI.minor;
  const rnd = acak(opsi.seed ?? 7);
  const ketuk = 60 / opsi.tempo;
  const panjangAkor = ketuk * 8;

  // 1) Pad akor: beberapa sinus sedikit detune, attack/release lembut.
  for (let c = 0; c * panjangAkor < detik + 1; c++) {
    const notes = akor[c % akor.length];
    const t0 = c * panjangAkor;
    const dur = panjangAkor * 1.25;
    for (const nt of notes) {
      for (const det of [-0.12, 0, 0.12]) {
        const f = frek(nt + det);
        const pan = 0.5 + det * 2;
        const a = Math.floor(t0 * sr);
        const b = Math.min(n, Math.floor((t0 + dur) * sr));
        for (let i = a; i < b; i++) {
          const t = (i - a) / sr;
          const env = Math.min(1, t / 1.6) * Math.min(1, (dur - t) / 1.4);
          const v = Math.sin(2 * Math.PI * f * (i / sr)) * env * 0.028;
          L[i] += v * (1 - pan + 0.5);
          R[i] += v * (pan + 0.5);
        }
      }
    }
  }
  // 2) Petikan arpeggio (seperti kecapi/guzheng) dengan peluruhan eksponensial.
  for (let k = 0; k * ketuk < detik; k++) {
    if (rnd() < 0.35) continue;
    const t0 = k * ketuk + (rnd() < 0.3 ? ketuk / 2 : 0);
    const nt = melodi[Math.floor(rnd() * melodi.length)];
    const f = frek(nt);
    const a = Math.floor(t0 * sr);
    const b = Math.min(n, a + sr * 2);
    const pan = rnd();
    for (let i = a; i < b; i++) {
      const t = (i - a) / sr;
      const env = Math.exp(-t * 3.2) * Math.min(1, t * 300);
      const v = (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t)) * env * 0.05;
      L[i] += v * (1.2 - pan);
      R[i] += v * (0.2 + pan);
    }
  }
  // 3) Drum rendah (taiko) untuk nuansa tegang.
  if (opsi.drum) {
    for (let k = 0; k * ketuk * 2 < detik; k++) {
      const t0 = k * ketuk * 2;
      const kuat = k % 4 === 0 ? 1 : 0.55;
      const a = Math.floor(t0 * sr);
      const b = Math.min(n, a + Math.floor(sr * 0.8));
      for (let i = a; i < b; i++) {
        const t = (i - a) / sr;
        const f = 55 + 70 * Math.exp(-t * 18);
        const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6) * 0.16 * kuat;
        L[i] += v;
        R[i] += v;
      }
    }
  }
  // 4) Reverb sederhana (delay berumpan balik) + fade in/out + normalisasi.
  for (const [d, g] of [
    [0.113, 0.32],
    [0.271, 0.22],
    [0.397, 0.15],
  ] as const) {
    const off = Math.floor(d * sr);
    for (let i = off; i < n; i++) {
      L[i] += R[i - off] * g;
      R[i] += L[i - off] * g;
    }
  }
  let puncak = 0;
  for (let i = 0; i < n; i++) puncak = Math.max(puncak, Math.abs(L[i]), Math.abs(R[i]));
  const skala = puncak > 0 ? 0.8 / puncak : 1;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const fade = Math.min(1, t / 2) * Math.min(1, Math.max(0, detik + 1 - t) / 3);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * skala * fade)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * skala * fade)) * 32767), 46 + i * 4);
  }
  const wav = path.join(pastikan(path.join(CACHE, 'tmp')), `musik-${Date.now()}.wav`);
  fs.writeFileSync(wav, buf);
  try {
    await keMp3(wav, outputMp3);
  } finally {
    fs.rmSync(wav, {force: true});
  }
}
