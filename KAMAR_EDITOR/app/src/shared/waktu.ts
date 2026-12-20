// Perhitungan waktu yang dipakai bersama oleh pipeline & dashboard.
import type {KataWaktu, PropsVideo, Storyboard, DesainKarakter} from './tipe';
import {labelAyat, perkiraanDurasiAyat} from './quran';

/** Perkiraan waktu kata (dipakai bila audio ElevenLabs belum ada → mode pratinjau tanpa suara). */
export function perkiraanKata(teks: string, kecepatan = 1): KataWaktu[] {
  const kata = teks.trim().split(/\s+/).filter(Boolean);
  const hasil: KataWaktu[] = [];
  let t = 0;
  for (const k of kata) {
    const huruf = k.replace(/[^\p{L}\p{N}]/gu, '').length;
    const d = (0.09 + huruf * 0.05) / kecepatan;
    hasil.push({teks: k, mulai: +t.toFixed(3), akhir: +(t + d).toFixed(3)});
    t += d + 0.03;
    if (/[,;:]$/.test(k)) t += 0.18;
    if (/[.!?…]["”]?$/.test(k)) t += 0.3;
  }
  return hasil;
}

/** Amplitudo sintetis dari waktu kata (untuk gerak mulut di mode pratinjau). */
export function amplitudoSintetis(kata: KataWaktu[], fps: number): number[] {
  const akhir = kata.length ? kata[kata.length - 1].akhir : 0;
  const n = Math.ceil(akhir * fps) + 1;
  const a = new Array(n).fill(0);
  for (const k of kata) {
    for (let f = Math.floor(k.mulai * fps); f < Math.ceil(k.akhir * fps); f++) {
      const u = (f / fps - k.mulai) / Math.max(0.05, k.akhir - k.mulai);
      a[f] = Math.round((0.35 + 0.55 * Math.abs(Math.sin(u * Math.PI * Math.max(1, Math.round(k.teks.length / 3))))) * 100) / 100;
    }
  }
  return a;
}

export const JEDA_AWAL = 0.25; // detik sebelum narasi adegan dimulai
export const JEDA_HOOK = 0.6; // jeda adegan pertama bila ada hook (dentuman di detik 0,32)
export const JEDA_AKHIR = 0.45; // detik setelah narasi selesai
export const DURASI_MIN = 2.0;

export interface MasukanProps {
  storyboard: Storyboard;
  desain: Record<string, DesainKarakter>;
  baseUrl: string; // contoh: '/berkas/proyek/nama' atau 'http://localhost:9999/proyek/nama'
  amplitudo: Record<string, number[]>; // per id adegan
  musikFile?: string; // relatif proyek
  hookFile?: string; // relatif proyek
}

export function susunProps(m: MasukanProps): PropsVideo {
  const sb = m.storyboard;
  const fps = sb.fps;
  const url = (rel: string) => `${m.baseUrl}/${rel.split('/').map(encodeURIComponent).join('/')}`;
  let mulai = 0;
  const adegan: PropsVideo['adegan'] = sb.adegan.map((a, i) => {
    // Adegan ayat: tanpa subtitle per kata (ditampilkan teks Arab + terjemahan), lama = murattal.
    const kata = a.ayat ? [] : a.suara?.kata?.length ? a.suara.kata : perkiraanKata(a.narasi, sb.setelanSuara.speed);
    const durasiSuara = a.ayat ? (a.suara?.durasi ?? perkiraanDurasiAyat(a.ayat.arab)) + 0.6 : a.suara?.durasi ?? (kata.length ? kata[kata.length - 1].akhir : 0);
    // Adegan hook: beri ruang untuk desir + dentuman pembuka sebelum kata pertama.
    const offset = Math.round((i === 0 && sb.hook ? JEDA_HOOK : JEDA_AWAL) * fps);
    const durasiFrame = Math.max(Math.round(DURASI_MIN * fps), offset + Math.ceil(durasiSuara * fps) + Math.round((JEDA_AKHIR + (a.durasiTambahan ?? 0)) * fps));
    const amp = m.amplitudo[a.id] ?? amplitudoSintetis(kata, fps);
    const info = {
      id: a.id,
      mulaiFrame: mulai,
      durasiFrame,
      offsetAudioFrame: offset,
      audioSrc: a.suara?.file && !a.suara.perkiraan ? url(a.suara.file) : undefined,
      amplitudo: amp,
      kata,
      sfx: (a.sfx ?? [])
        .filter((s) => s.file)
        .map((s) => ({src: url(s.file!), mulaiFrame: Math.round((s.pada ?? 0) * fps), volume: s.volume ?? 0.8})),
      ayat: a.ayat ? {arab: a.ayat.arab ?? '', terjemah: a.ayat.terjemah || a.narasi, label: labelAyat(a.ayat.surah, a.ayat.ayat)} : undefined,
    };
    mulai += durasiFrame;
    return info;
  });
  const total = mulai;
  // Musik: volume dasar, turun otomatis saat ada narasi (ducking) dengan attack/release halus.
  const dasar = sb.musik.volume;
  const target = new Array(total).fill(0);
  for (const info of adegan) {
    for (let i = 0; i < info.amplitudo.length; i++) {
      const g = info.mulaiFrame + info.offsetAudioFrame + i;
      if (g < total && info.amplitudo[i] > 0.06) target[g] = 1;
    }
  }
  // Saat ayat Al-Qur'an dilantunkan musik dibungkam penuh (adab mendengarkan tilawah).
  const hening = new Array(total).fill(false);
  for (const info of adegan) if (info.ayat) for (let f = info.mulaiFrame; f < Math.min(total, info.mulaiFrame + info.durasiFrame); f++) hening[f] = true;
  const env = new Array(total).fill(0);
  let e = 0;
  for (let f = 0; f < total; f++) {
    // lihat sedikit ke depan agar musik turun sebelum kata pertama
    const depan = target.slice(f, f + 4).some((x) => x === 1) ? 1 : 0;
    e = depan > e ? Math.min(1, e + 0.25) : Math.max(0, e - 0.05);
    env[f] = e;
  }
  let senyap = 0;
  const redam = hening.map((h) => (senyap = h ? Math.min(1, senyap + 0.08) : Math.max(0, senyap - 0.04)));
  const musikGain = env.map((v, f) => {
    if (redam[f] >= 1) return 0;
    const fadeIn = Math.min(1, f / (fps * 1.5));
    const fadeOut = Math.min(1, (total - f) / (fps * 2));
    return Math.round(dasar * (1 - sb.musik.ducking * v) * (1 - redam[f]) * fadeIn * fadeOut * 1000) / 1000;
  });
  return {
    storyboard: sb,
    desain: m.desain,
    baseUrl: m.baseUrl,
    adegan,
    musikSrc: m.musikFile ? url(m.musikFile) : undefined,
    musikGain,
    hookSrc: m.hookFile ? url(m.hookFile) : undefined,
    totalFrame: Math.max(1, total),
  };
}

export interface Potongan {
  kata: KataWaktu[];
  mulai: number;
  akhir: number;
}

/** Kelompokkan kata menjadi potongan pendek (maks n kata, putus di tanda baca). */
export function potongKata(kata: KataWaktu[], n: number): Potongan[] {
  const hasil: Potongan[] = [];
  let buf: KataWaktu[] = [];
  const dorong = () => {
    if (buf.length) hasil.push({kata: buf, mulai: buf[0].mulai, akhir: buf[buf.length - 1].akhir});
    buf = [];
  };
  for (const k of kata) {
    buf.push(k);
    if (buf.length >= n || /[.,!?;:…"”]$/.test(k.teks)) dorong();
  }
  dorong();
  return hasil;
}

