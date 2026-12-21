import type {Adegan, Storyboard} from './tipe';
import {SENJATA_PER_ID} from './senjata';
import {ALAT_PER_ID} from './alat';
import {KENDARAAN_ID} from './tipe';
import {AKSI, CUACA, MODE_GERAK, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PERAN_FIGURAN, PROPERTI, TRANSISI, WAKTU} from './tipe';
import {ambilPreset, PRESET_BAWAAN} from './preset';
import {QARI, SURAH} from './quran';

function rapikanAyat(v: Adegan['ayat']): Adegan['ayat'] {
  if (!v || typeof v !== 'object') return undefined;
  const surah = Math.round(Number(v.surah));
  const s = SURAH[surah - 1];
  if (!s) return undefined;
  const ayat = Math.round(Number(v.ayat));
  if (!(ayat >= 1 && ayat <= s.ayat)) return undefined;
  return {
    surah,
    ayat,
    arab: typeof v.arab === 'string' && v.arab.trim() ? v.arab.trim() : undefined,
    terjemah: typeof v.terjemah === 'string' && v.terjemah.trim() ? v.terjemah.trim() : undefined,
  };
}

// Voice "premade" ElevenLabs (bisa dipakai paket gratis lewat API).
export const VOICE_BAWAAN = {
  narator: 'JBFqnCBsd6RMkjVDRZzb', // George — Warm, Captivating Storyteller
};

/** Model suara bawaan: ElevenLabs v3 (paling alami & ekspresif) dengan bahasa dipaksa Indonesia (tidak terdengar Melayu). */
export const MODEL_TTS = 'eleven_v3';
export const MODEL_SUARA: Array<[string, string]> = [
  ['eleven_v3', 'v3 — paling alami & ekspresif, logat Indonesia (disarankan)'],
  ['eleven_turbo_v2_5', 'Turbo v2.5 — logat Indonesia, lebih hemat kredit'],
  ['eleven_multilingual_v2', 'Multilingual v2 — lama (sering terdengar Melayu)'],
];

export function storyboardKosong(judul: string, ide: string, gaya = PRESET_BAWAAN): Storyboard {
  const preset = ambilPreset(gaya);
  return {
    versi: 1,
    judul,
    ide,
    gaya: preset.id,
    fps: 30,
    lebar: 1080,
    tinggi: 1920,
    bahasa: 'id',
    model: MODEL_TTS,
    voiceNarator: VOICE_BAWAAN.narator,
    setelanSuara: {stability: 0.45, similarity_boost: 0.8, style: 0.35, speed: 1},
    karakter: [],
    subtitle: {...preset.subtitle},
    musik: {volume: 0.32, ducking: 0.65},
    thumbnail: {adegan: 0},
    adegan: [],
  };
}

const pilih = <T extends string>(v: unknown, daftar: readonly T[], bawaan: T): T => (daftar.includes(v as T) ? (v as T) : bawaan);
const angka = (v: unknown, bawaan: number, min = -Infinity, max = Infinity) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : bawaan;
  return Math.min(max, Math.max(min, n));
};

/** Lengkapi & rapikan storyboard (dari Claude, penulis lokal, atau editan dashboard) agar aman dirender. */
export function normalisasi(input: Partial<Storyboard>): Storyboard {
  const dasar = storyboardKosong(input.judul ?? 'Tanpa Judul', input.ide ?? '', input.gaya);
  const sb: Storyboard = {
    ...dasar,
    ...input,
    setelanSuara: {...dasar.setelanSuara, ...(input.setelanSuara ?? {})},
    subtitle: {...dasar.subtitle, ...(input.subtitle ?? {})},
    musik: {...dasar.musik, ...(input.musik ?? {})},
    thumbnail: {...dasar.thumbnail, ...(input.thumbnail ?? {})},
    adegan: [],
  } as Storyboard;
  // proyek lama yang belum punya suara asli: pindah ke model berlogat Indonesia (tidak ada suara yang hilang)
  if (!MODEL_SUARA.some(([m]) => m === sb.model)) sb.model = MODEL_TTS;
  else if (sb.model === 'eleven_multilingual_v2' && !(input.adegan ?? []).some((a) => a?.suara?.file && !a.suara.perkiraan)) sb.model = MODEL_TTS;
  if (typeof sb.qari !== 'string' || !QARI.some((q) => q.id === sb.qari)) delete sb.qari;
  if (sb.gerak && !MODE_GERAK.includes(sb.gerak)) delete sb.gerak;
  if (typeof sb.hook === 'string' && sb.hook.trim()) sb.hook = sb.hook.trim().slice(0, 90);
  else delete sb.hook;
  const ids = new Set<string>();
  sb.adegan = (input.adegan ?? []).map((a: Partial<Adegan>, i) => {
    let id = (a.id ?? '').toString().trim() || `adegan-${String(i + 1).padStart(2, '0')}`;
    while (ids.has(id)) id += 'b';
    ids.add(id);
    return {
      id,
      narasi: (a.narasi ?? '').toString().trim(),
      pembicara: a.pembicara || 'narator',
      voiceId: a.voiceId || undefined,
      emosi: a.emosi ? String(a.emosi).trim().slice(0, 30) || undefined : undefined,
      latar: pilih(a.latar, LATAR, 'desa'),
      waktu: pilih(a.waktu, WAKTU, 'siang'),
      cuaca: a.cuaca && a.cuaca !== 'cerah' ? pilih(a.cuaca, CUACA, 'cerah') : undefined,
      karakter: (a.karakter ?? []).map((k) => ({
        id: k.id,
        x: angka(k.x, 0.5, -0.3, 1.3),
        y: k.y === undefined ? undefined : angka(k.y, 0.86, 0.1, 1.2),
        skala: k.skala === undefined ? undefined : angka(k.skala, 1, 0.2, 3),
        ekspresi: pilih(k.ekspresi, EKSPRESI, 'netral'),
        aksi: pilih(k.aksi, AKSI, 'diam'),
        menghadap: k.menghadap === 'kiri' || k.menghadap === 'depan' || k.menghadap === 'belakang' ? k.menghadap : 'kanan',
        memegang: k.memegang && (k.memegang === 'pedang' || SENJATA_PER_ID[k.memegang] || ALAT_PER_ID[k.memegang]) ? k.memegang : 'tidak',
        naik: k.naik && (KENDARAAN_ID as readonly string[]).includes(k.naik) ? k.naik : undefined,
        bicara: Boolean(k.bicara),
        masuk: k.masuk === 'kiri' || k.masuk === 'kanan' ? k.masuk : 'tidak',
        duduk: k.duduk && ['singgasana', 'kursi', 'lantai', 'berdiri'].includes(k.duduk) ? k.duduk : undefined,
        posisiManual: k.posisiManual ? true : undefined,
      })),
      figuran: Array.isArray(a.figuran)
        ? a.figuran.filter((f) => f && PERAN_FIGURAN.includes(f.peran)).map((f) => ({
            peran: f.peran,
            jumlah: f.jumlah === undefined ? undefined : Math.round(angka(f.jumlah, 2, 0, 12)),
            geserX: typeof f.geserX === 'number' && f.geserX !== 0 ? angka(f.geserX, 0, -0.8, 0.8) : undefined,
            geserY: typeof f.geserY === 'number' && f.geserY !== 0 ? angka(f.geserY, 0, -0.3, 0.15) : undefined,
            renggang: typeof f.renggang === 'number' && f.renggang !== 1 ? angka(f.renggang, 1, 0.1, 3) : undefined,
            hadap: f.hadap === 'kanan' || f.hadap === 'kiri' ? f.hadap : undefined,
          }))
        : undefined,
      figuranManual: a.figuranManual === true && Array.isArray(a.figuran) ? true : undefined,
      sutradaraOtomatis: a.sutradaraOtomatis === false ? false : undefined,
      atur: aturBersih(a.atur),
      skalaFiguran: a.skalaFiguran === undefined || a.skalaFiguran === 1 ? undefined : angka(a.skalaFiguran, 1, 0.3, 2.5),
      skalaSinggasana: a.skalaSinggasana === undefined || a.skalaSinggasana === 1 ? undefined : angka(a.skalaSinggasana, 1, 0.3, 2.5),
      skalaLatar: a.skalaLatar === undefined || a.skalaLatar === 1 ? undefined : angka(a.skalaLatar, 1, 0.6, 2.5),
      properti: (a.properti ?? [])
        .filter((p) => PROPERTI.includes(p.jenis))
        .map((p) => ({
          jenis: p.jenis,
          x: angka(p.x, 0.5, -0.3, 1.3),
          y: p.y === undefined ? undefined : angka(p.y, 0.8, 0.2, 1.2),
          skala: p.skala === undefined ? undefined : angka(p.skala, 1, 0.1, 4),
          balik: p.balik ? true : undefined,
          depan: p.depan ? true : undefined,
        })),
      kamera: {gerak: pilih(a.kamera?.gerak, GERAK_KAMERA, 'zoom-in'), kekuatan: angka(a.kamera?.kekuatan, 1, 0, 3)},
      transisi: pilih(a.transisi, TRANSISI, 'pudar'),
      partikel: pilih(a.partikel, PARTIKEL, 'tidak-ada'),
      sfx: (a.sfx ?? []).filter((s) => s && s.prompt).map((s) => ({...s, pada: angka(s.pada, 0, 0), volume: angka(s.volume, 0.8, 0, 1)})),
      durasiTambahan: a.durasiTambahan ? angka(a.durasiTambahan, 0, 0, 10) : undefined,
      suara: a.suara,
      ayat: rapikanAyat(a.ayat),
    };
  });
  sb.thumbnail.adegan = Math.min(Math.max(0, sb.thumbnail.adegan), Math.max(0, sb.adegan.length - 1));
  // Tokoh pustaka yang sudah dihapus diganti penggantinya ("Nabi (cahaya)" → Nabi berwajah bersinar).
  const ganti = (id: string) => ID_TOKOH_DIGANTI[id] ?? id;
  if (Array.isArray(sb.karakter)) sb.karakter = [...new Set(sb.karakter.map(ganti))];
  for (const a of sb.adegan) {
    a.pembicara = ganti(a.pembicara);
    for (const k of a.karakter) k.id = ganti(k.id);
  }
  return sb;
}

/** id tokoh pustaka yang dihapus → id penggantinya. */
export const ID_TOKOH_DIGANTI: Record<string, string> = {'arab-nabi': 'arab-nabi-wajah-bersinar'};

/** Bersihkan pengaturan benda (geser/ukuran/hapus) dari pratinjau. */
function aturBersih(atur: unknown): Record<string, {dx?: number; dy?: number; s?: number; hapus?: boolean}> | undefined {
  if (!atur || typeof atur !== 'object') return undefined;
  const hasil: Record<string, {dx?: number; dy?: number; s?: number; hapus?: boolean}> = {};
  for (const [k, v] of Object.entries(atur as Record<string, {dx?: unknown; dy?: unknown; s?: unknown; hapus?: unknown}>)) {
    if (!v || typeof v !== 'object' || k.length > 120) continue;
    const dx = typeof v.dx === 'number' && Number.isFinite(v.dx) && v.dx !== 0 ? Math.max(-6000, Math.min(6000, v.dx)) : undefined;
    const dy = typeof v.dy === 'number' && Number.isFinite(v.dy) && v.dy !== 0 ? Math.max(-6000, Math.min(6000, v.dy)) : undefined;
    const s = typeof v.s === 'number' && Number.isFinite(v.s) && v.s !== 1 ? Math.max(0.1, Math.min(6, v.s)) : undefined;
    const hapus = v.hapus === true ? true : undefined;
    if (dx === undefined && dy === undefined && s === undefined && !hapus) continue;
    hasil[k] = {dx, dy, s, hapus};
  }
  return Object.keys(hasil).length ? hasil : undefined;
}
