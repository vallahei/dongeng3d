// Ayat Al-Qur'an: teks Arab + terjemahan Indonesia (api.alquran.cloud) dan murattal qari asli (everyayah.com).
// Semua hasil disimpan di cache/quran/ → ayat yang sama tidak diunduh dua kali; bisa dipakai offline setelahnya.
import fs from 'node:fs';
import path from 'node:path';
import {CACHE, pastikan} from './jalur';
import {QARI, QARI_BAWAAN, SURAH, namaSurah} from '../shared/quran';
import {storyboardKosong} from '../shared/storyboard';
import {latarDariTeks} from '../shared/desainOtomatis';
import type {Adegan, GerakKamera, JenisLatar, Partikel, Storyboard, Waktu} from '../shared/tipe';

const DIR = path.join(CACHE, 'quran');
const API = 'https://api.alquran.cloud/v1';

export class QuranError extends Error {}

const cekAyat = (surah: number, ayat: number) => {
  const s = SURAH[surah - 1];
  if (!s) throw new QuranError(`Surah ${surah} tidak ada (1–114).`);
  if (!(ayat >= 1 && ayat <= s.ayat)) throw new QuranError(`Surah ${s.nama} hanya ${s.ayat} ayat (diminta ayat ${ayat}).`);
};

async function unduh(url: string): Promise<Response> {
  let terakhir: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {signal: AbortSignal.timeout(30000)});
      if (r.ok) return r;
      if (r.status === 404) throw new QuranError(`Tidak ditemukan (${r.status}): ${url}`);
      terakhir = new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (e instanceof QuranError) throw e;
      terakhir = e;
    }
    await new Promise((ok) => setTimeout(ok, 800 * (i + 1)));
  }
  throw new QuranError(`Gagal mengunduh dari ${new URL(url).host} (periksa internet): ${terakhir instanceof Error ? terakhir.message : terakhir}`);
}

export interface TeksAyat {
  surah: number;
  ayat: number;
  arab: string;
  terjemah: string;
  namaSurah: string;
}

/** Teks Arab (rasm Utsmani) + terjemahan Kemenag untuk satu ayat. */
export async function ambilAyat(surah: number, ayat: number): Promise<TeksAyat> {
  cekAyat(surah, ayat);
  const file = path.join(DIR, 'teks', `${surah}-${ayat}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const r = await unduh(`${API}/ayah/${surah}:${ayat}/editions/quran-uthmani,id.indonesian`);
  const j = (await r.json()) as {data?: Array<{text: string; edition?: {identifier?: string}}>};
  const d = j.data ?? [];
  const arab = d.find((x) => x.edition?.identifier === 'quran-uthmani')?.text ?? d[0]?.text ?? '';
  const terjemah = d.find((x) => x.edition?.identifier === 'id.indonesian')?.text ?? d[1]?.text ?? '';
  if (!arab) throw new QuranError(`Teks ayat ${surah}:${ayat} kosong.`);
  // Basmalah tergabung di awal ayat 1 (kecuali Al-Fatihah) pada edisi ini → pisahkan agar tidak dobel.
  let ar = arab.replace(/^\uFEFF/, '').trim();
  if (ayat === 1 && surah !== 1 && surah !== 9) {
    const b = ar.split(/\s+/);
    if (b.length > 4 && /^بِسْمِ/.test(b[0])) ar = b.slice(4).join(' ');
  }
  const hasil: TeksAyat = {surah, ayat, arab: ar, terjemah: terjemah.trim(), namaSurah: namaSurah(surah)};
  pastikan(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(hasil));
  return hasil;
}

/** Ambil beberapa ayat berurutan (dari..sampai, satu surah). */
export async function ambilRentang(surah: number, dari: number, sampai: number): Promise<TeksAyat[]> {
  cekAyat(surah, dari);
  cekAyat(surah, sampai);
  const out: TeksAyat[] = [];
  for (let a = Math.min(dari, sampai); a <= Math.max(dari, sampai); a++) out.push(await ambilAyat(surah, a));
  return out;
}

const tiga = (n: number) => String(n).padStart(3, '0');

/** Unduh murattal satu ayat (mp3). Mengembalikan path absolut berkas di cache. */
export async function unduhMurattal(surah: number, ayat: number, qari: string = QARI_BAWAAN): Promise<string> {
  cekAyat(surah, ayat);
  const id = QARI.some((q) => q.id === qari) ? qari : QARI_BAWAAN;
  const file = path.join(DIR, 'audio', id, `${tiga(surah)}${tiga(ayat)}.mp3`);
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return file;
  let r: Response;
  try {
    r = await unduh(`https://everyayah.com/data/${id}/${tiga(surah)}${tiga(ayat)}.mp3`);
  } catch (e) {
    if (id === QARI_BAWAAN) throw e;
    return unduhMurattal(surah, ayat, QARI_BAWAAN); // qari ini tidak punya ayat tsb → pakai qari bawaan
  }
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1000) throw new QuranError(`Berkas murattal ${surah}:${ayat} rusak/kosong.`);
  pastikan(path.dirname(file));
  fs.writeFileSync(file, buf);
  return file;
}

// ───────── Proyek video dari rentang ayat ─────────

// Latar tenang bergiliran (tanpa tokoh: ayat diiringi pemandangan alam).
const LATAR_TENANG: JenisLatar[] = ['langit', 'pegunungan', 'gurun', 'laut', 'padang', 'kota-arab', 'sungai', 'kabah', 'hutan-tropis', 'pantai'];
const WAKTU_TENANG: Waktu[] = ['senja', 'malam', 'pagi', 'sore', 'siang'];
const KAMERA_TENANG: GerakKamera[] = ['zoom-in', 'pan-kanan', 'naik', 'zoom-out', 'pan-kiri'];

function latarAyat(terjemah: string, i: number): {latar: JenisLatar; waktu?: Waktu; partikel?: Partikel} {
  const t = terjemah.toLowerCase();
  if (/neraka|api yang|azab|siksa/.test(t)) return {latar: 'gurun', waktu: 'senja', partikel: 'api'};
  if (/surga|taman|sungai-sungai|mengalir di bawahnya/.test(t)) return {latar: 'sungai', waktu: 'pagi', partikel: 'cahaya'};
  if (/malam|bintang|bulan/.test(t)) return {latar: 'langit', waktu: 'malam', partikel: 'kunang'};
  if (/matahari|fajar|subuh|pagi|dhuha|duha/.test(t)) return {latar: 'pegunungan', waktu: 'pagi', partikel: 'cahaya'};
  if (/hujan|awan/.test(t)) return {latar: 'pegunungan', waktu: 'siang', partikel: 'hujan'};
  if (/laut|lautan|kapal|bahtera|ikan/.test(t)) return {latar: 'laut', waktu: 'sore'};
  if (/gunung/.test(t)) return {latar: 'pegunungan'};
  if (/ka'?bah|baitullah|masjidilharam|masjidil haram|haji|tawaf/.test(t)) return {latar: 'kabah'};
  if (/masjid|salat|shalat|sujud|rukuk|zikir|ingat(lah)? (kepada )?allah|bertasbih/.test(t)) return {latar: i % 2 ? 'masjid-dalam' : 'masjid-jauh', waktu: i % 2 ? undefined : 'senja'};
  if (/langit/.test(t)) return {latar: 'langit'};
  const dariTeks = latarDariTeks(terjemah);
  if (dariTeks && !['istana', 'istana-arab', 'istana-saba', 'istana-kaca', 'kuburan', 'pasar', 'rumah', 'kota', 'desa'].includes(dariTeks)) return {latar: dariTeks};
  return {latar: LATAR_TENANG[i % LATAR_TENANG.length]};
}

export async function storyboardAyat(o: {surah: number; dari: number; sampai: number; qari?: string; gaya?: string; judul?: string}): Promise<Storyboard> {
  const daftar = await ambilRentang(o.surah, o.dari, o.sampai);
  const nm = namaSurah(o.surah);
  const a1 = Math.min(o.dari, o.sampai);
  const a2 = Math.max(o.dari, o.sampai);
  const judul = o.judul?.trim() || `QS. ${nm} : ${a1 === a2 ? a1 : `${a1}–${a2}`}`;
  const sb = storyboardKosong(judul, `Lantunan ayat suci Al-Qur'an ${judul}`, o.gaya);
  sb.qari = QARI.some((q) => q.id === o.qari) ? o.qari : QARI_BAWAAN;
  sb.musik = {...sb.musik, volume: 0}; // tilawah tanpa musik
  let sebelum: JenisLatar | undefined;
  sb.adegan = daftar.map((t, i): Adegan => {
    let {latar, waktu, partikel} = latarAyat(t.terjemah, i);
    if (latar === sebelum && !waktu) latar = LATAR_TENANG[(i + 3) % LATAR_TENANG.length];
    sebelum = latar;
    return {
      id: `ayat-${String(t.ayat).padStart(3, '0')}`,
      narasi: t.terjemah,
      pembicara: 'narator',
      ayat: {surah: t.surah, ayat: t.ayat, arab: t.arab, terjemah: t.terjemah},
      latar,
      waktu: waktu ?? WAKTU_TENANG[i % WAKTU_TENANG.length],
      karakter: [],
      figuran: [],
      properti: [],
      kamera: {gerak: KAMERA_TENANG[i % KAMERA_TENANG.length], kekuatan: 0.5},
      transisi: 'pudar',
      partikel: partikel ?? (i % 2 ? 'cahaya' : 'kunang'),
      durasiTambahan: 0.4,
    };
  });
  return sb;
}
