// Modul ElevenLabs: TTS dengan timestamp, Sound Effects, daftar voice, kuota.
// - Semua hasil di-cache berdasarkan hash (teks + voice + setelan) di cache/elevenlabs/.
// - API key hanya dibaca dari .env (ELEVENLABS_API_KEY) dan tidak pernah ditulis ke log.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {CACHE, pastikan, bacaJson, tulisJson} from './jalur';
import {logBiaya, logError} from './log';
import type {KataWaktu} from '../shared/tipe';

const BASE = 'https://api.elevenlabs.io';
const DIR_CACHE = path.join(CACHE, 'elevenlabs');

export type KodeError = 'TANPA_KEY' | 'KEY_SALAH' | 'KUOTA_HABIS' | 'LIMIT' | 'JARINGAN' | 'PERMINTAAN_SALAH' | 'VOICE_TERKUNCI' | 'IZIN_KURANG' | 'LAIN';

export class ElevenLabsError extends Error {
  constructor(
    public kode: KodeError,
    pesan: string,
    public status?: number,
  ) {
    super(pesan);
    this.name = 'ElevenLabsError';
  }
}

export const PESAN: Record<KodeError, string> = {
  TANPA_KEY: 'ELEVENLABS_API_KEY belum diisi. Buka file KAMAR_EDITOR/.env lalu isi: ELEVENLABS_API_KEY=kunci_anda',
  KEY_SALAH: 'API key ElevenLabs ditolak (401). Periksa kembali isi ELEVENLABS_API_KEY di file .env.',
  KUOTA_HABIS: 'Kuota karakter ElevenLabs habis. Tunggu kuota terisi ulang atau upgrade paket di elevenlabs.io.',
  LIMIT: 'Terlalu banyak permintaan ke ElevenLabs (429). Sudah dicoba ulang beberapa kali; coba lagi sebentar lagi.',
  JARINGAN: 'Tidak bisa terhubung ke ElevenLabs. Periksa koneksi internet.',
  PERMINTAAN_SALAH: 'Permintaan ke ElevenLabs ditolak (data tidak valid).',
  VOICE_TERKUNCI: 'Voice ini tidak bisa dipakai lewat API dengan paket Anda (voice library butuh paket berbayar). Pilih voice kategori "premade".',
  IZIN_KURANG: 'API key ElevenLabs Anda tidak punya izin untuk fitur ini. Di elevenlabs.io → API Keys, edit key dan aktifkan izinnya (mis. Sound Effects / sound_generation).',
  LAIN: 'Terjadi kesalahan di ElevenLabs.',
};

function apiKey(): string {
  const k = (process.env.ELEVENLABS_API_KEY ?? '').trim();
  if (!k) throw new ElevenLabsError('TANPA_KEY', PESAN.TANPA_KEY);
  return k;
}

export function adaKey(): boolean {
  return Boolean((process.env.ELEVENLABS_API_KEY ?? '').trim());
}

const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function panggil(jalur: string, init: RequestInit & {json?: unknown} = {}, percobaan = 4): Promise<Response> {
  const headers: Record<string, string> = {'xi-api-key': apiKey(), ...(init.headers as Record<string, string>)};
  let body = init.body;
  if (init.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(init.json);
  }
  for (let i = 0; i < percobaan; i++) {
    let res: Response;
    try {
      res = await fetch(BASE + jalur, {...init, headers, body});
    } catch (e) {
      if (i < percobaan - 1) {
        await tidur(1500 * (i + 1));
        continue;
      }
      logError(`elevenlabs ${jalur}`, e);
      throw new ElevenLabsError('JARINGAN', PESAN.JARINGAN);
    }
    if (res.ok) return res;
    const teks = await res.text().catch(() => '');
    let detail: {status?: string; message?: string} = {};
    try {
      const j = JSON.parse(teks);
      detail = typeof j.detail === 'object' ? j.detail : {message: String(j.detail ?? '')};
    } catch {
      detail = {message: teks.slice(0, 300)};
    }
    logError(`elevenlabs ${jalur} HTTP ${res.status}`, `${detail.status ?? ''} ${detail.message ?? ''}`);
    if (res.status === 402 && /library voice|upgrade your subscription to use this voice/i.test(detail.message ?? ''))
      throw new ElevenLabsError('VOICE_TERKUNCI', PESAN.VOICE_TERKUNCI, 402);
    const kuota = /quota|credits|limit_exceeded/i.test(`${detail.status} ${detail.message}`);
    if (res.status === 429 && !kuota && i < percobaan - 1) {
      await tidur(2000 * 2 ** i);
      continue;
    }
    if (res.status >= 500 && i < percobaan - 1) {
      await tidur(2000 * (i + 1));
      continue;
    }
    if (kuota || res.status === 402) throw new ElevenLabsError('KUOTA_HABIS', `${PESAN.KUOTA_HABIS} (${detail.message ?? ''})`, res.status);
    if (detail.status === 'missing_permissions') throw new ElevenLabsError('IZIN_KURANG', `${PESAN.IZIN_KURANG} (${detail.message ?? ''})`, res.status);
    const kodeEl = `${detail.status ?? ''} ${detail.message ?? ''}`;
    // Akun gratis yang dipakai lewat VPN/proxy/IP bersama diblokir ElevenLabs walau key-nya benar.
    if (/unusual_activity|unusual activity|free tier usage disabled|abuse/i.test(kodeEl))
      throw new ElevenLabsError(
        'KEY_SALAH',
        `ElevenLabs memblokir pemakaian paket GRATIS dari koneksi ini ("aktivitas tidak biasa"), padahal API key-nya benar. Penyebabnya: jaringan/IP yang sama dipakai banyak akun gratis (sering terjadi pada IP bersama provider internet), atau VPN/proxy. Coba jaringan lain (mis. hotspot HP), lalu Generate Suara lagi. Kalau tetap diblokir, ElevenLabs hanya membuka blokir untuk paket berbayar. [${detail.message ?? detail.status}]`,
        res.status,
      );
    if (res.status === 401 || res.status === 403)
      throw new ElevenLabsError('KEY_SALAH', `${PESAN.KEY_SALAH}${detail.message ? ` Pesan ElevenLabs: "${detail.message}"` : ''}`, res.status);
    if (res.status === 429) throw new ElevenLabsError('LIMIT', PESAN.LIMIT, 429);
    if (res.status === 400 || res.status === 422)
      throw new ElevenLabsError('PERMINTAAN_SALAH', `${PESAN.PERMINTAAN_SALAH} ${detail.message ?? ''}`, res.status);
    throw new ElevenLabsError('LAIN', `${PESAN.LAIN} (HTTP ${res.status}) ${detail.message ?? ''}`, res.status);
  }
  throw new ElevenLabsError('LAIN', PESAN.LAIN);
}

export function hash(obj: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 20);
}

// ───────────────────────── Kuota ─────────────────────────
export interface InfoKuota {
  terpakai: number;
  batas: number;
  sisa: number;
  paket: string;
  reset?: string;
}

export async function kuota(): Promise<InfoKuota> {
  const res = await panggil('/v1/user/subscription');
  const j = (await res.json()) as {character_count: number; character_limit: number; tier: string; next_character_count_reset_unix?: number};
  return {
    terpakai: j.character_count,
    batas: j.character_limit,
    sisa: Math.max(0, j.character_limit - j.character_count),
    paket: j.tier,
    reset: j.next_character_count_reset_unix ? new Date(j.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : undefined,
  };
}

// ───────────────────────── Voices ─────────────────────────
export interface Voice {
  voice_id: string;
  name: string;
  preview_url?: string;
  labels?: Record<string, string>;
  category?: string;
}

export async function daftarVoice(paksa = false): Promise<Voice[]> {
  const file = path.join(DIR_CACHE, 'voices.json');
  if (!paksa && fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs < 6 * 3600_000) return bacaJson<Voice[]>(file);
  const res = await panggil('/v1/voices');
  const j = (await res.json()) as {voices: Voice[]};
  const voices = j.voices.map((v) => ({voice_id: v.voice_id, name: v.name, preview_url: v.preview_url, labels: v.labels, category: v.category}));
  tulisJson(file, voices);
  return voices;
}

// ───────────────────────── TTS ─────────────────────────
export interface SetelanTTS {
  model: string;
  stability: number;
  similarity_boost: number;
  style: number;
  speed: number;
  /** tag emosi v3 (mis. "sad", "whispers") — hanya untuk eleven_v3 */
  tag?: string;
}

/** Model TTS yang dipakai bila model pilihan ditolak (mis. belum tersedia untuk paket/akun). */
export const MODEL_CADANGAN: Record<string, string[]> = {
  eleven_v3: ['eleven_turbo_v2_5', 'eleven_multilingual_v2'],
  eleven_turbo_v2_5: ['eleven_multilingual_v2'],
  eleven_flash_v2_5: ['eleven_multilingual_v2'],
};

/** Badan permintaan TTS sesuai model: v3 = stabilitas 0/0,5/1 + tag emosi; v2.5/v3 = bahasa dipaksa Indonesia. */
function badanTTS(teks: string, model: string, s: SetelanTTS, bahasa = 'id') {
  const v3 = model === 'eleven_v3';
  const pakaiBahasa = v3 || /_v2_5$/.test(model);
  const voice_settings = v3
    ? {stability: s.stability < 0.3 ? 0 : s.stability < 0.75 ? 0.5 : 1, similarity_boost: s.similarity_boost, use_speaker_boost: true}
    : {stability: s.stability, similarity_boost: s.similarity_boost, style: s.style, speed: s.speed, use_speaker_boost: true};
  return {
    text: (v3 && s.tag ? `[${s.tag}] ` : '') + teks.trim(),
    model_id: model,
    voice_settings,
    ...(pakaiBahasa ? {language_code: bahasa} : {}),
  };
}

export interface HasilTTS {
  fileMp3: string; // path absolut di cache
  kata: KataWaktu[];
  durasi: number;
  hash: string;
  dariCache: boolean;
  karakterTerpakai: number;
}

export function hashTTS(teks: string, voiceId: string, s: SetelanTTS): string {
  return hash({teks: teks.trim(), voiceId, ...s});
}

export function sudahDiCache(h: string): boolean {
  return fs.existsSync(path.join(DIR_CACHE, 'tts', `${h}.mp3`)) && fs.existsSync(path.join(DIR_CACHE, 'tts', `${h}.json`));
}

/** Ubah alignment per huruf dari ElevenLabs menjadi daftar kata + waktu. */
export function alignmentKeKata(a: {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]}): KataWaktu[] {
  const kata: KataWaktu[] = [];
  let buf = '';
  let mulai = 0;
  let akhir = 0;
  let dalamTag = false;
  a.characters.forEach((c, i) => {
    // tag emosi v3 ("[sad]") tidak diucapkan → tidak masuk subtitle
    if (c === '[') dalamTag = true;
    if (dalamTag) {
      if (c === ']') dalamTag = false;
      return;
    }
    if (/\s/.test(c)) {
      if (buf) kata.push({teks: buf, mulai, akhir});
      buf = '';
      return;
    }
    if (!buf) mulai = a.character_start_times_seconds[i];
    buf += c;
    akhir = a.character_end_times_seconds[i];
  });
  if (buf) kata.push({teks: buf, mulai, akhir});
  return kata;
}

/**
 * TTS ditolak 401 padahal key bisa membaca akun → cari tahu penyebab sebenarnya (tanpa memakai kredit):
 * voice bukan milik akun ini (mis. dibuat/ditambahkan di akun lama), atau akunnya sendiri yang diblokir.
 */
async function diagnosa401(voiceId: string, asli: ElevenLabsError): Promise<ElevenLabsError> {
  let keyOk = false;
  try {
    await panggil('/v1/user/subscription', {}, 1);
    keyOk = true;
  } catch {
    /* key memang ditolak */
  }
  if (!keyOk) return asli;
  try {
    await panggil(`/v1/voices/${encodeURIComponent(voiceId)}`, {}, 1);
  } catch {
    return new ElevenLabsError(
      'VOICE_TERKUNCI',
      `Voice "${voiceId}" tidak ada di akun ElevenLabs yang sekarang (kemungkinan voice itu dibuat/ditambahkan di akun lama). API key-nya benar. Perbaikan: di tab Suara pilih voice narator lain (mis. George), dan di adegan/tokoh ubah "Voice khusus" ke Otomatis atau voice premade, lalu Generate Suara lagi.`,
      401,
    );
  }
  if (!asli.message.startsWith(PESAN.KEY_SALAH)) return asli;
  return new ElevenLabsError(
    'KEY_SALAH',
    `API key benar dan voice tersedia, tetapi ElevenLabs menolak membuat suara untuk akun ini. ${asli.message.slice(PESAN.KEY_SALAH.length).trim()} Biasanya ini pemblokiran akun gratis ("unusual activity": banyak akun gratis dari satu jaringan/IP, termasuk IP bersama dari provider internet). Coba jaringan lain (mis. hotspot HP), atau buka elevenlabs.io → Text to Speech dan coba buat suara di situsnya: kalau di sana juga ditolak, masalahnya di akun, bukan di aplikasi.`,
    401,
  );
}

export async function tts(teks: string, voiceId: string, s: SetelanTTS): Promise<HasilTTS> {
  const h = hashTTS(teks, voiceId, s);
  const dir = pastikan(path.join(DIR_CACHE, 'tts'));
  const mp3 = path.join(dir, `${h}.mp3`);
  const meta = path.join(dir, `${h}.json`);
  if (sudahDiCache(h)) {
    const m = bacaJson<{kata: KataWaktu[]; durasi: number}>(meta);
    return {fileMp3: mp3, kata: m.kata, durasi: m.durasi, hash: h, dariCache: true, karakterTerpakai: 0};
  }
  const urutan = [s.model, ...(MODEL_CADANGAN[s.model] ?? [])];
  let res: Response | undefined;
  let modelDipakai = s.model;
  for (const [i, model] of urutan.entries()) {
    try {
      res = await panggil(`/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, {method: 'POST', json: badanTTS(teks, model, s)});
      modelDipakai = model;
      break;
    } catch (e) {
      // model belum tersedia / parameter ditolak → coba model berikutnya; kuota, key salah, jaringan → hentikan
      const bisaGanti = e instanceof ElevenLabsError && (e.kode === 'PERMINTAAN_SALAH' || e.kode === 'LAIN' || (e.kode === 'KEY_SALAH' && e.status === 403));
      if (e instanceof ElevenLabsError && e.kode === 'KEY_SALAH' && e.status === 401) throw await diagnosa401(voiceId, e);
      if (!bisaGanti || i === urutan.length - 1) throw e;
    }
  }
  if (!res) throw new ElevenLabsError('LAIN', PESAN.LAIN);
  const j = (await res.json()) as {
    audio_base64: string;
    alignment: {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]} | null;
  };
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
  const kata = j.alignment ? alignmentKeKata(j.alignment) : [];
  const durasi = j.alignment ? Math.max(0, ...j.alignment.character_end_times_seconds) : 0;
  tulisJson(meta, {teks: teks.trim(), voiceId, setelan: s, kata, durasi, alignment: j.alignment});
  const n = teks.trim().length;
  logBiaya('tts', n, `voice=${voiceId} model=${modelDipakai}${modelDipakai !== s.model ? ` (pengganti ${s.model})` : ''} hash=${h}`);
  return {fileMp3: mp3, kata, durasi, hash: h, dariCache: false, karakterTerpakai: n};
}

// ───────────────────────── Sound Effects ─────────────────────────
export function perkiraanBiayaSfx(durasi?: number): number {
  // Perkiraan ElevenLabs: ±40 kredit/detik bila durasi ditentukan, ±200 bila otomatis.
  return durasi ? Math.ceil(durasi * 40) : 200;
}

export function hashSfx(prompt: string, durasi?: number): string {
  return hash({sfx: prompt.trim().toLowerCase(), durasi: durasi ?? null});
}

export function sfxDiCache(h: string): boolean {
  return fs.existsSync(path.join(DIR_CACHE, 'sfx', `${h}.mp3`));
}

export async function sfx(prompt: string, durasi?: number): Promise<{fileMp3: string; hash: string; dariCache: boolean; biaya: number}> {
  const h = hashSfx(prompt, durasi);
  const dir = pastikan(path.join(DIR_CACHE, 'sfx'));
  const mp3 = path.join(dir, `${h}.mp3`);
  if (fs.existsSync(mp3)) return {fileMp3: mp3, hash: h, dariCache: true, biaya: 0};
  const body: Record<string, unknown> = {text: prompt, prompt_influence: 0.5};
  if (durasi) body.duration_seconds = Math.min(22, Math.max(0.5, durasi));
  const res = await panggil('/v1/sound-generation?output_format=mp3_44100_128', {method: 'POST', json: body});
  fs.writeFileSync(mp3, Buffer.from(await res.arrayBuffer()));
  const biaya = perkiraanBiayaSfx(durasi);
  logBiaya('sfx', biaya, `prompt="${prompt}" durasi=${durasi ?? 'auto'} hash=${h}`);
  return {fileMp3: mp3, hash: h, dariCache: false, biaya};
}
