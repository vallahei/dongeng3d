// Penyusun musik pengiring orisinal (sintesis aditif sederhana, tanpa sampel & tanpa layanan luar).
// Setiap gaya di shared/musik.ts menentukan tangga nada, tempo, instrumen, dan pola gendang.
import fs from 'node:fs';
import path from 'node:path';
import {CACHE, pastikan} from './jalur';
import {keMp3} from './audio';
import type {Drum, GayaMusik, Instrumen} from '../shared/musik';
import type {JenisHook} from '../shared/hook';

const SR = 44100;

// Tangga nada dalam semiton (boleh pecahan: slendro ±240 sen).
const TANGGA: Record<GayaMusik['skala'], number[]> = {
  mayor: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  pentatonik: [0, 2, 4, 7, 9],
  pentaMinor: [0, 3, 5, 7, 10],
  pelog: [0, 1.2, 2.9, 6.6, 7.8], // pelog selisir (perkiraan)
  slendro: [0, 2.4, 4.8, 7.2, 9.6],
  degung: [0, 1, 5, 7, 8],
  hijaz: [0, 1, 4, 5, 7, 8, 10],
  horor: [0, 1, 6, 7, 11],
};

function acak(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const frek = (st: number, dasar = 146.83) => dasar * 2 ** (st / 12); // D3

class Kanvas {
  L: Float32Array;
  R: Float32Array;
  n: number;
  constructor(detik: number) {
    this.n = Math.ceil((detik + 1.5) * SR);
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
  }
  /** Tambahkan suara: fungsi gelombang per sampel (t detik sejak mulai) selama `dur` detik. */
  tambah(t0: number, dur: number, pan: number, gain: number, f: (t: number) => number) {
    const a = Math.max(0, Math.floor(t0 * SR));
    const b = Math.min(this.n, a + Math.floor(dur * SR));
    const kiri = gain * Math.cos((pan * Math.PI) / 2);
    const kanan = gain * Math.sin((pan * Math.PI) / 2);
    for (let i = a; i < b; i++) {
      const v = f((i - a) / SR);
      this.L[i] += v * kiri;
      this.R[i] += v * kanan;
    }
  }
}

const sin = (x: number) => Math.sin(2 * Math.PI * x);

// ───────── Instrumen ─────────
type Main = (k: Kanvas, t0: number, f: number, dur: number, pan: number, g: number, rnd: () => number) => void;

const INSTRUMEN: Record<Instrumen, Main> = {
  kecapi: (k, t0, f, _d, pan, g) => k.tambah(t0, 2.2, pan, g, (t) => (sin(f * t) + 0.4 * sin(2 * f * t) + 0.15 * sin(3 * f * t)) * Math.exp(-t * 3) * Math.min(1, t * 400)),
  sasando: (k, t0, f, _d, pan, g) =>
    k.tambah(t0, 3.5, pan, g, (t) => (sin(f * t) + sin(f * 1.003 * t) * 0.8 + 0.3 * sin(2 * f * t)) * 0.6 * Math.exp(-t * 1.4) * Math.min(1, t * 300)),
  sape: (k, t0, f, _d, pan, g) =>
    k.tambah(t0, 1.8, pan, g, (t) => (sin(f * t) + 0.6 * sin(2 * f * t) + 0.4 * sin(3 * f * t) + 0.25 * sin(4 * f * t)) * 0.7 * Math.exp(-t * 2.4) * Math.min(1, t * 500)),
  gambus: (k, t0, f, _d, pan, g) =>
    k.tambah(t0, 1.6, pan, g, (t) => (sin(f * t) + 0.5 * sin(2 * f * t) + 0.3 * sin(3 * f * t)) * Math.exp(-t * 3.4) * Math.min(1, t * 600)),
  piano: (k, t0, f, _d, pan, g) =>
    k.tambah(t0, 3, pan, g, (t) => (sin(f * t) + 0.3 * sin(2 * f * t) + 0.1 * sin(3 * f * t)) * Math.exp(-t * 1.8) * Math.min(1, t * 200)),
  gamelan: (k, t0, f, _d, pan, g) =>
    // bilah logam: parsial tak-harmonis + sedikit "ombak" (beating) khas gamelan
    k.tambah(t0, 2.6, pan, g, (t) => (sin(f * t) + 0.8 * sin(f * 1.007 * t) + 0.35 * sin(f * 2.76 * t) * Math.exp(-t * 4) + 0.15 * sin(f * 5.4 * t) * Math.exp(-t * 8)) * 0.55 * Math.exp(-t * 1.6) * Math.min(1, t * 800)),
  talempong: (k, t0, f, _d, pan, g) =>
    k.tambah(t0, 1.8, pan, g, (t) => (sin(f * t) + 0.5 * sin(f * 2.4 * t) * Math.exp(-t * 5) + 0.6 * sin(f * 1.005 * t)) * 0.6 * Math.exp(-t * 2.2) * Math.min(1, t * 800)),
  kolintang: (k, t0, f, _d, pan, g) => k.tambah(t0, 1, pan, g, (t) => (sin(f * t) + 0.25 * sin(f * 4 * t) * Math.exp(-t * 20)) * Math.exp(-t * 5.5) * Math.min(1, t * 900)),
  angklung: (k, t0, f, d, pan, g) =>
    // bambu digoyang: serangan berulang ±14 Hz
    k.tambah(t0, Math.max(0.5, d * 0.9), pan, g, (t) => {
      const fase = (t * 14) % 1;
      return (sin(f * t) + 0.45 * sin(3 * f * t)) * Math.exp(-fase * 6) * 0.8 * Math.min(1, (Math.max(0.5, d * 0.9) - t) * 8);
    }),
  suling: (k, t0, f, d, pan, g, rnd) => {
    const dur = Math.max(0.6, d * 1.6);
    const seed = rnd();
    k.tambah(t0, dur, pan, g, (t) => {
      const vib = 1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t * 2);
      const env = Math.min(1, t / 0.12) * Math.min(1, (dur - t) / 0.25);
      const napas = (Math.sin(t * 9000 + seed * 100) * Math.sin(t * 7333)) * 0.04;
      return (sin(f * 2 * vib * t) + 0.15 * sin(f * 4 * vib * t) + napas) * env * 0.7;
    });
  },
  sarune: (k, t0, f, d, pan, g) => {
    const dur = Math.max(0.4, d * 1.2);
    k.tambah(t0, dur, pan, g, (t) => {
      const vib = 1 + 0.01 * Math.sin(2 * Math.PI * 6 * t);
      const x = f * 2 * vib * t;
      const env = Math.min(1, t / 0.05) * Math.min(1, (dur - t) / 0.12);
      return (sin(x) + 0.5 * sin(3 * x) + 0.3 * sin(5 * x) + 0.15 * sin(7 * x)) * env * 0.45;
    });
  },
  gong: (k, t0, _f, _d, pan, g) => k.tambah(t0, 5, pan, g * 1.6, (t) => (sin(55 * t) + 0.6 * sin(55.6 * t) + 0.3 * sin(55 * 2.1 * t) * Math.exp(-t * 2)) * Math.exp(-t * 0.8) * Math.min(1, t * 60)),
  pad: (k, t0, f, d, pan, g) => {
    for (const det of [-0.1, 0, 0.1]) {
      const ff = f * 2 ** (det / 12);
      k.tambah(t0, d * 1.25, 0.5 + det * 2.5, g * 0.35, (t) => sin(ff * t) * Math.min(1, t / 1.4) * Math.min(1, (d * 1.25 - t) / 1.2));
    }
    void pan;
  },
  dengung: (k, t0, f, d, _pan, g) =>
    k.tambah(t0, d * 1.2, 0.5, g * 0.6, (t) => (sin((f / 2) * t) + 0.5 * sin((f / 2) * 1.06 * t) + 0.3 * sin((f / 4) * t)) * Math.min(1, t / 2) * Math.min(1, (d * 1.2 - t) / 1.5) * (0.7 + 0.3 * Math.sin(t * 0.7))),
};

// ───────── Gendang ─────────
function pukul(k: Kanvas, t0: number, frekAwal: number, frekAkhir: number, turun: number, durasi: number, g: number, derau = 0, pan = 0.5) {
  let fase = 0;
  let x = 12345;
  k.tambah(t0, durasi, pan, g, (t) => {
    const f = frekAkhir + (frekAwal - frekAkhir) * Math.exp(-t * turun);
    fase += f / SR;
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const n = (x / 0x7fffffff) * 2 - 1;
    return (Math.sin(2 * Math.PI * fase) + n * derau * Math.exp(-t * 30)) * Math.exp(-t * (6 / durasi));
  });
}

function mainkanDrum(k: Kanvas, jenis: Drum, detik: number, ketuk: number, rnd: () => number) {
  if (jenis === 'tidak') return;
  const birama = ketuk * 4;
  for (let b = 0; b * birama < detik; b++) {
    const t = b * birama;
    switch (jenis) {
      case 'taiko':
        pukul(k, t, 130, 55, 18, 0.9, 0.5);
        pukul(k, t + ketuk * 2, 120, 55, 18, 0.8, 0.3);
        if (b % 2 === 1) pukul(k, t + ketuk * 3.5, 130, 60, 18, 0.6, 0.25);
        break;
      case 'perang':
        for (let i = 0; i < 4; i++) pukul(k, t + i * ketuk, 140, 50, 20, 0.7, i === 0 ? 0.55 : 0.38);
        pukul(k, t + ketuk * 1.5, 220, 180, 10, 0.18, 0.15, 0.9);
        pukul(k, t + ketuk * 3.5, 220, 180, 10, 0.18, 0.15, 0.9);
        if (b % 4 === 3) for (let i = 0; i < 4; i++) pukul(k, t + ketuk * (3 + i / 4), 160, 70, 20, 0.3, 0.25);
        break;
      case 'kendang': {
        // "dhung" rendah & "tak" tinggi bersahutan
        const pola = ['d', '', 't', 'd', '', 't', 't', ''];
        pola.forEach((p, i) => {
          if (!p || rnd() < 0.12) return;
          if (p === 'd') pukul(k, t + (i * ketuk) / 2, 160, 85, 14, 0.5, 0.3, 0, 0.4);
          else pukul(k, t + (i * ketuk) / 2, 420, 300, 30, 0.12, 0.14, 0.5, 0.6);
        });
        break;
      }
      case 'gondang':
        for (let i = 0; i < 8; i++) if (rnd() > 0.2) pukul(k, t + (i * ketuk) / 2, 260 + ((i * 37) % 5) * 40, 200, 20, 0.2, 0.18, 0.2, 0.3 + (i % 3) * 0.2);
        pukul(k, t, 120, 60, 16, 0.6, 0.3);
        break;
      case 'tifa':
        [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((x, i) => pukul(k, t + x * ketuk, 190, 140, 16, 0.35, i % 3 === 0 ? 0.32 : 0.2, 0.35));
        break;
      case 'rapai':
        for (let i = 0; i < 8; i++) pukul(k, t + (i * ketuk) / 2, 150, 110, 14, 0.3, i % 2 ? 0.16 : 0.3, 0.6);
        break;
      case 'marwas':
        [0, 1, 1.5, 2.5, 3].forEach((x, i) => pukul(k, t + x * ketuk, 330, 250, 25, 0.15, i === 0 ? 0.22 : 0.15, 0.7, 0.35 + rnd() * 0.3));
        pukul(k, t, 110, 70, 12, 0.5, 0.25);
        break;
      case 'detak':
        for (let i = 0; i < 2; i++) {
          pukul(k, t + i * ketuk * 2, 75, 45, 12, 0.35, 0.45);
          pukul(k, t + i * ketuk * 2 + 0.22, 70, 45, 12, 0.3, 0.3);
        }
        break;
    }
  }
}

/** Susun musik pengiring sepanjang `detik` dalam gaya tertentu → file mp3. */
export async function susunMusik(outputMp3: string, detik: number, gaya: GayaMusik, seed = 7): Promise<void> {
  const k = new Kanvas(detik);
  const rnd = acak(seed + gaya.id.length * 97);
  const tangga = TANGGA[gaya.skala] ?? TANGGA.pentatonik;
  const nada = (i: number) => tangga[((i % tangga.length) + tangga.length) % tangga.length] + 12 * Math.floor(i / tangga.length);
  const ketuk = 60 / gaya.tempo;
  const [utama, ...pengiring] = gaya.instrumen;
  const horor = gaya.skala === 'horor';

  // 1) Lapisan dasar: pad/dengung/gong mengikuti siklus 8 ketuk.
  const siklus = ketuk * 8;
  const akar = horor ? [0, 1, 6, 0] : tangga.length >= 7 ? [0, 5, 3, 4] : [0, 3, 1, 2];
  for (let c = 0; c * siklus < detik + 1; c++) {
    const t = c * siklus;
    const derajat = akar[c % akar.length];
    for (const ins of pengiring) {
      if (ins === 'gong') {
        INSTRUMEN.gong(k, t, 0, siklus, 0.5, 0.22, rnd);
        continue;
      }
      if (ins === 'pad' || ins === 'dengung') {
        const st = nada(derajat);
        const akor = horor ? [st, st + 1, st + 6] : [st, nada(derajat + 2), nada(derajat + (tangga.length >= 7 ? 4 : 3))];
        for (const s of akor) INSTRUMEN[ins](k, t, frek(s - 12), siklus, 0.5, ins === 'dengung' ? 0.09 : 0.05, rnd);
        continue;
      }
      // instrumen melodi kedua: frasa jarang di oktaf atas
      if (rnd() < 0.6) {
        for (let j = 0; j < 3; j++) INSTRUMEN[ins](k, t + ketuk * (2 + j * 1.5), frek(nada(derajat + 5 + Math.floor(rnd() * 4))), ketuk * 1.5, 0.25 + rnd() * 0.5, 0.06, rnd);
      }
    }
  }

  // 2) Melodi utama: ostinato (pola berulang seperti balungan) atau frasa acak terarah.
  const langkah = gaya.padat > 0.85 ? ketuk / 4 : gaya.padat > 0.6 ? ketuk / 2 : ketuk;
  const pola = Array.from({length: 8}, () => 4 + Math.floor(rnd() * 6));
  let posisi = 5;
  for (let i = 0; i * langkah < detik; i++) {
    const t = i * langkah;
    if (gaya.ostinato) {
      const frasa = Math.floor(i / 16);
      const n = pola[i % 8] + (frasa % 4 === 2 ? 1 : frasa % 4 === 3 ? -1 : 0);
      if (rnd() < 0.12 * (1 - gaya.padat)) continue;
      INSTRUMEN[utama](k, t, frek(nada(n)), langkah, 0.35 + (i % 2) * 0.3, gaya.padat > 0.85 ? 0.07 : 0.1, rnd);
      // Kotekan Bali / bonang: nada sahutan
      if (utama === 'gamelan' && gaya.padat > 0.85 && i % 2 === 1) INSTRUMEN.gamelan(k, t + langkah / 2, frek(nada(n + 2)), langkah, 0.7, 0.05, rnd);
    } else {
      if (rnd() > gaya.padat) continue;
      posisi += Math.floor(rnd() * 5) - 2;
      posisi = Math.max(2, Math.min(11, posisi));
      const panjang = utama === 'suling' || utama === 'sarune' ? langkah * (1 + Math.floor(rnd() * 3)) : langkah;
      INSTRUMEN[utama](k, t, frek(nada(posisi)), panjang, 0.3 + rnd() * 0.4, horor ? 0.06 : 0.1, rnd);
      if (horor && rnd() < 0.15) INSTRUMEN.piano(k, t + 0.05, frek(nada(posisi) + 1), langkah, 0.7, 0.05, rnd); // nada sumbang
    }
  }

  // 3) Gendang
  mainkanDrum(k, gaya.drum, detik, ketuk, rnd);

  // 4) Gema, normalisasi, fade, tulis MP3
  await tulisKanvas(k, outputMp3, detik, 1.5, rnd);
}

/** Gema (reverb sederhana), normalisasi, fade, tulis WAV → MP3. */
async function tulisKanvas(k: Kanvas, outputMp3: string, detik: number, fadeMasuk: number, rnd: () => number, gema = true): Promise<void> {
  const {L, R, n} = k;
  if (gema)
    for (const [d, g] of [
      [0.113, 0.3],
      [0.271, 0.2],
      [0.397, 0.14],
    ] as const) {
      const off = Math.floor(d * SR);
      for (let i = off; i < n; i++) {
        L[i] += R[i - off] * g;
        R[i] += L[i - off] * g;
      }
    }
  let puncak = 0;
  for (let i = 0; i < n; i++) puncak = Math.max(puncak, Math.abs(L[i]), Math.abs(R[i]));
  const skala = puncak > 0 ? 0.85 / puncak : 1;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fade = (fadeMasuk > 0 ? Math.min(1, t / fadeMasuk) : 1) * Math.min(1, Math.max(0, detik + 1 - t) / 3);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * skala * fade)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * skala * fade)) * 32767), 46 + i * 4);
  }
  const wav = path.join(pastikan(path.join(CACHE, 'tmp')), `musik-${Date.now()}-${Math.floor(rnd() * 1e6)}.wav`);
  fs.writeFileSync(wav, buf);
  try {
    await keMp3(wav, outputMp3);
  } finally {
    fs.rmSync(wav, {force: true});
  }
}


/**
 * Hentakan pembuka (±2,5 detik) untuk hook video: dentuman sinematik + desir "whoosh" + nada khas
 * sesuai suasana. Disintesis sendiri (gratis, tanpa kredit ElevenLabs SFX).
 */
export async function susunHook(outputMp3: string, jenis: JenisHook, seed = 11): Promise<void> {
  const detik = 2.2;
  const k = new Kanvas(detik);
  const rnd = acak(seed);
  const derau = () => rnd() * 2 - 1;
  // 1) desir naik singkat (noise diredam, menyapu kiri→kanan) sebelum dentuman
  let lp = 0;
  k.tambah(0, 0.35, 0.2, 0.35, (t) => {
    lp += (derau() - lp) * (0.05 + t * 0.9);
    return lp * (t / 0.35) ** 2;
  });
  let lp2 = 0;
  k.tambah(0, 0.35, 0.8, 0.35, (t) => {
    lp2 += (derau() - lp2) * (0.05 + t * 0.9);
    return lp2 * (t / 0.35) ** 2;
  });
  // 2) dentuman: sinus menukik 90→38 Hz + klik serangan
  const boom = (t: number) => {
    const fase = 38 * t + (52 / 9) * (1 - Math.exp(-t * 9));
    return (Math.sin(2 * Math.PI * fase) * 1.0 + 0.25 * Math.sin(4 * Math.PI * fase)) * Math.exp(-t * 2.2) * Math.min(1, t * 900) + (t < 0.01 ? derau() * (1 - t / 0.01) * 0.6 : 0);
  };
  k.tambah(0.32, 1.9, 0.5, 1, boom);
  // 3) nada khas suasana
  const nada = (f: number, g: number, dur: number, pan: number, redam = 1.6) =>
    k.tambah(0.32, dur, pan, g, (t) => (sin(f * t) + 0.4 * sin(2 * f * t) + 0.2 * sin(3.01 * f * t)) * Math.exp(-t * redam) * Math.min(1, t * 300));
  if (jenis === 'horor') {
    // gugus sumbang + gesekan logam
    for (const [st, p] of [[0, 0.3], [1, 0.7], [6, 0.5]] as const) nada(frek(st + 12), 0.12, 1.8, p, 1.2);
    k.tambah(0.32, 1.6, 0.5, 0.08, (t) => sin(2100 * t + 30 * Math.sin(2 * Math.PI * 7 * t)) * Math.exp(-t * 2));
  } else if (jenis === 'aksi') {
    // "shing" pedang + kuint kuat
    k.tambah(0.32, 0.9, 0.6, 0.1, (t) => (sin(3200 * t) + sin(4710 * t) * 0.7 + derau() * 0.3) * Math.exp(-t * 5));
    for (const st of [0, 7, 12]) nada(frek(st - 12), 0.12, 1.6, 0.5, 2);
  } else if (jenis === 'ceria') {
    for (const [i, st] of [0, 4, 7, 12].entries()) k.tambah(0.32 + i * 0.07, 1.2, 0.3 + i * 0.15, 0.12, (t) => (sin(frek(st + 12) * t) + 0.3 * sin(frek(st + 24) * t)) * Math.exp(-t * 3) * Math.min(1, t * 500));
  } else if (jenis === 'sedih') {
    for (const st of [0, 3, 7]) nada(frek(st), 0.1, 2, 0.5, 1);
  } else {
    // misteri: nada menggantung (sus4) bergetar
    for (const st of [0, 5, 10]) nada(frek(st), 0.1, 1.9, 0.5, 1.1);
  }
  await tulisKanvas(k, outputMp3, detik, 0, rnd);
}
