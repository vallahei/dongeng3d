// Hook pembuka video: 3 detik pertama yang membuat penonton berhenti menggulir.
// - Teks layar besar (dari naskah: "hook", atau diringkas dari baris pertama).
// - Kamera mendekat cepat + kilat putih + hentakan suara (musik/hook.mp3, disintesis gratis).
// - Nada bicara & ekspresi tokoh di adegan pertama dibuat memancing rasa penasaran.
import type {Ekspresi, Storyboard} from './tipe';
import {bacaEmosi, infoEmosi} from './emosi';

export type JenisHook = 'horor' | 'aksi' | 'misteri' | 'ceria' | 'sedih';

const MAKS_KATA = 8;

/** Ringkas baris pertama naskah menjadi teks layar ≤ 8 kata. */
export function teksHook(baris: string, judul = ''): string {
  let t = baris
    .replace(/\b(ikuti|follow|jangan lupa)\b[\s\S]*$/i, '')
    .replace(/["“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!t) return judul;
  // Pertanyaan adalah hook terbaik: ambil kalimat tanya bila ada.
  const tanya = /[^.!?…]*\?/.exec(t)?.[0]?.trim();
  if (tanya && tanya.split(' ').length >= 3) t = tanya;
  else {
    const bagian = t.split(/\.\.\.|…|—|–|(?<=[.!?])\s/).map((x) => x.trim()).filter(Boolean);
    const cukup = bagian.find((x) => x.split(' ').length >= 3);
    if (cukup) t = cukup;
  }
  const kata = t.split(' ');
  if (kata.length > MAKS_KATA) t = `${kata.slice(0, MAKS_KATA).join(' ').replace(/[,;:]$/, '')}...`;
  return t.replace(/[,;:]$/, '').trim();
}

/** Suasana hentakan pembuka dari gaya video & isi cerita. */
export function jenisHook(sb: {gaya: string; judul: string; ide: string; adegan: Array<{narasi: string}>}): JenisHook {
  const s = `${sb.judul} ${sb.ide} ${sb.adegan.slice(0, 3).map((a) => a.narasi).join(' ')}`.toLowerCase();
  if (sb.gaya === 'horor-ringan' || /hantu|arwah|seram|angker|teror|kuntilanak|pocong|mayat|kutukan/.test(s)) return 'horor';
  if (/perang|bertarung|pertarungan|pedang|serang|musuh|tembak|ledak|kejar|pertempuran|duel|silat/.test(s) || sb.gaya === 'kultivasi') return 'aksi';
  if (/sedih|air mata|menangis|kehilangan|meninggal|perpisahan|rindu/.test(s)) return 'sedih';
  if (sb.gaya === 'dongeng-anak' || /lucu|ceria|kancil|kelinci|bermain|sahabat/.test(s)) return 'ceria';
  return 'misteri';
}

/** Emosi suara bawaan untuk baris hook bila naskah tidak menyebutkannya. */
export function emosiHook(jenis: JenisHook): string {
  return {horor: 'misterius', aksi: 'tegas', misteri: 'misterius', ceria: 'terkejut', sedih: 'sedih'}[jenis];
}

const EKSPRESI_HOOK: Record<JenisHook, Ekspresi> = {horor: 'takut', aksi: 'tekad', misteri: 'terkejut', ceria: 'terkejut', sedih: 'sedih'};

/**
 * Pasang perlakuan hook pada storyboard baru: teks layar, kamera adegan pertama yang mendekat cepat,
 * dan ekspresi tokoh yang tidak datar. Tidak menimpa pilihan yang sudah jelas dari naskah/AI.
 */
export function pasangHook(sb: Storyboard, hook?: string): Storyboard {
  const a = sb.adegan[0];
  if (!a) return sb;
  const teks = (hook ?? '').trim() || teksHook(a.narasi, sb.judul);
  if (teks) sb.hook = teks.slice(0, 90);
  const jenis = jenisHook(sb);
  // Kamera: mendekat cepat (atau mendekat sambil berguncang untuk horor/aksi).
  if (!a.kamera || ['diam', 'pan-kiri', 'pan-kanan', 'zoom-out', 'naik', 'turun'].includes(a.kamera.gerak)) {
    a.kamera = {gerak: jenis === 'horor' || jenis === 'aksi' ? 'zoom-guncang' : 'zoom-in', kekuatan: 1.2};
  } else a.kamera = {...a.kamera, kekuatan: Math.max(a.kamera.kekuatan ?? 1, 1.15)};
  // Ekspresi: tokoh di adegan hook tidak boleh berwajah datar.
  const ek = infoEmosi(bacaEmosi(a.emosi))?.ekspresi;
  for (const k of a.karakter) if (!k.ekspresi || k.ekspresi === 'netral') k.ekspresi = ek && ek !== 'netral' ? ek : EKSPRESI_HOOK[jenis];
  return sb;
}
