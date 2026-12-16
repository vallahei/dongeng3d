// Modul ini WAJIB di-import paling awal oleh setiap entry (CLI & server).
// Tugasnya: memastikan semua file sementara & cache tetap di dalam folder KAMAR_EDITOR.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..'); // .../KAMAR_EDITOR

const tmp = path.join(ROOT, 'cache', 'tmp');
fs.mkdirSync(tmp, {recursive: true});
process.env.TMPDIR = tmp;
process.env.TMP = tmp;
process.env.TEMP = tmp;
process.env.npm_config_cache = path.join(ROOT, 'cache', 'npm');

// ───────── .env: dibaca ulang tiap kali dibutuhkan + memperbaiki salah isi yang umum ─────────
const KUNCI_ENV = ['ELEVENLABS_API_KEY', 'ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'KAMAR_PENULIS', 'REMOTION_BROWSER', 'FFMPEG_PATH', 'FFPROBE_PATH', 'PORT'];
/** Catatan untuk user bila isi .env tampak salah (tanpa pernah menampilkan kunci). */
export const catatanEnv: string[] = [];
const asliDariSistem = new Set(KUNCI_ENV.filter((k) => (process.env[k] ?? '').trim()));

function bacaTeksEnv(file: string): string | null {
  if (!fs.existsSync(file)) return null;
  const b = fs.readFileSync(file);
  // Notepad bisa menyimpan sebagai "Unicode" (UTF-16) — dukung juga.
  if (b[0] === 0xff && b[1] === 0xfe) return b.subarray(2).toString('utf16le');
  return b.toString('utf8').replace(/^\uFEFF/, '');
}

/** Muat (ulang) .env. Dipanggil saat start dan setiap kali status diminta, jadi edit .env tidak perlu restart. */
export function muatEnv(): void {
  catatanEnv.length = 0;
  const file = path.join(ROOT, '.env');
  let teks = bacaTeksEnv(file);
  if (teks === null) {
    for (const alt of ['.env.txt', '.env.example.txt']) {
      const t = bacaTeksEnv(path.join(ROOT, alt));
      if (t !== null) {
        teks = t;
        catatanEnv.push(`Kunci dibaca dari "${alt}". Sebaiknya ganti nama file itu menjadi ".env".`);
        break;
      }
    }
  }
  const isi = teks ? dotenv.parse(teks) : {};
  for (const k of KUNCI_ENV) {
    if (asliDariSistem.has(k) && !(isi[k] ?? '').trim()) continue;
    process.env[k] = (isi[k] ?? '').trim().replace(/^["']|["']$/g, '').trim();
  }
  // Kunci ElevenLabs berbentuk sk_xxxxxxxx; kunci Claude berbentuk sk-ant-xxxx.
  const ant = process.env.ANTHROPIC_API_KEY ?? '';
  if (ant && !ant.startsWith('sk-ant-')) {
    if (/^sk_[A-Za-z0-9]{20,}$/.test(ant) && !process.env.ELEVENLABS_API_KEY) {
      process.env.ELEVENLABS_API_KEY = ant;
      catatanEnv.push('Kunci ElevenLabs tertulis di baris ANTHROPIC_API_KEY — sudah dipakai sebagai kunci ElevenLabs. Pindahkan ke baris ELEVENLABS_API_KEY.');
    } else catatanEnv.push('ANTHROPIC_API_KEY bukan kunci Claude (harus diawali sk-ant-), jadi diabaikan.');
    process.env.ANTHROPIC_API_KEY = '';
  }
  // Kunci Gemini: bentuknya tidak dinilai di sini (Google memakai lebih dari satu format), keabsahannya
  // dicek langsung ke Google (lib/gemini.ts → cekKunciGemini). Di sini hanya membereskan salah ketik umum:
  // spasi di tengah, dan awalan "AIza" yang diketik ulang di depan kunci yang sudah diawali AIza.
  let gem = (process.env.GEMINI_API_KEY ?? '').replace(/\s+/g, '');
  const dobel = /^(?:A[Il1]za)+(AIza.+)$/i.exec(gem);
  if (dobel && dobel[1] !== gem) {
    gem = dobel[1];
    catatanEnv.push('Di baris GEMINI_API_KEY ada tambahan "AIza" di depan kunci — sudah dibuang otomatis. Cukup tempel kuncinya apa adanya.');
  }
  process.env.GEMINI_API_KEY = gem;
  if (!gem && teks) {
    const m = teks.match(/\bAIza[0-9A-Za-z_-]{30,}\b/);
    if (m) {
      process.env.GEMINI_API_KEY = m[0];
      catatanEnv.push('Kunci Gemini ditemukan di luar baris GEMINI_API_KEY= — sudah dipakai. Sebaiknya tulis: GEMINI_API_KEY=AIza...');
    }
  }
  if (!process.env.ELEVENLABS_API_KEY && teks) {
    // Kunci ditempel di tempat lain (mis. di baris komentar atau tanpa "ELEVENLABS_API_KEY=")?
    const m = teks.match(/\bsk_[A-Za-z0-9]{20,}\b/);
    if (m) {
      process.env.ELEVENLABS_API_KEY = m[0];
      catatanEnv.push('Kunci ElevenLabs ditemukan di luar baris ELEVENLABS_API_KEY= — sudah dipakai. Sebaiknya tulis: ELEVENLABS_API_KEY=sk_...');
    }
  }
}
muatEnv();

// Hormati HTTPS_PROXY / HTTP_PROXY (fetch bawaan Node tidak otomatis memakainya).
import {EnvHttpProxyAgent, setGlobalDispatcher} from 'undici';
if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY) {
  setGlobalDispatcher(new EnvHttpProxyAgent());
}
