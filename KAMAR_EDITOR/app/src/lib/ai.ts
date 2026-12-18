// Satu pintu untuk penulis AI: Google Gemini (gratis) atau Claude (Anthropic).
// Pilihan: KAMAR_PENULIS=gemini|claude|gratis di .env; bila kosong → Gemini bila ada kuncinya, lalu Claude,
// lalu AI gratis tanpa kunci (Ollama lokal / Pollinations).
import Anthropic from '@anthropic-ai/sdk';
import {adaGemini, tanyaGemini, type PesanAI} from './gemini';
import {adaGratis, tanyaGratis} from './gratis';

export type MesinAI = 'gemini' | 'claude' | 'gratis';
export type {PesanAI};

export const adaKunciClaude = () => Boolean((process.env.ANTHROPIC_API_KEY ?? '').trim());

let paksaMesin: MesinAI | null = null;
/** Jalankan fn dengan mesin AI tertentu (cadangan bila mesin utama gagal). */
export async function denganMesin<T>(m: MesinAI, fn: () => Promise<T>): Promise<T> {
  const lama = paksaMesin;
  paksaMesin = m;
  try {
    return await fn();
  } finally {
    paksaMesin = lama;
  }
}

/** Mesin penulis yang aktif sekarang (null = penulis lokal). */
export function mesinAI(): MesinAI | null {
  if (paksaMesin === 'claude' && adaKunciClaude()) return 'claude';
  if (paksaMesin === 'gemini' && adaGemini()) return 'gemini';
  if (paksaMesin === 'gratis' && adaGratis()) return 'gratis';
  const mau = (process.env.KAMAR_PENULIS ?? '').trim().toLowerCase();
  if (mau === 'claude' && adaKunciClaude()) return 'claude';
  if (mau === 'gemini' && adaGemini()) return 'gemini';
  if (mau === 'gratis' && adaGratis()) return 'gratis';
  if (adaGemini()) return 'gemini';
  if (adaKunciClaude()) return 'claude';
  if (adaGratis()) return 'gratis';
  return null;
}

/** Urutan mesin untuk dicoba: mesin aktif, lalu cadangan lain yang tersedia (AI gratis paling akhir). */
export function urutanMesin(): MesinAI[] {
  const semua: MesinAI[] = [];
  const utama = mesinAI();
  if (utama) semua.push(utama);
  if (adaGemini()) semua.push('gemini');
  if (adaKunciClaude()) semua.push('claude');
  if (adaGratis()) semua.push('gratis');
  return [...new Set(semua)];
}

export const adaAI = () => mesinAI() !== null;
export const namaAI = (m: MesinAI | null = mesinAI()) => (m === 'gemini' ? 'Gemini' : m === 'claude' ? 'Claude' : m === 'gratis' ? 'AI gratis' : 'Penulis lokal');

async function tanyaClaudeTeks(system: string, messages: PesanAI[]): Promise<string> {
  const client = new Anthropic();
  const stream = client.messages.stream({
    model: process.env.KAMAR_MODEL_CLAUDE || 'claude-opus-5-5',
    max_tokens: 64000,
    thinking: {type: 'adaptive'},
    output_config: {effort: 'medium'},
    system,
    messages,
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('Claude menolak permintaan ini. Coba ubah ide atau isi naskahnya.');
  return msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
}

/** Kirim percakapan ke mesin AI aktif dan kembalikan teks balasannya. */
export async function tanyaAI(system: string, messages: PesanAI[], o: {json?: boolean; mesin?: MesinAI} = {}): Promise<string> {
  const m = o.mesin ?? mesinAI();
  if (m === 'gemini') return (await tanyaGemini(system, messages, {json: o.json})).teks;
  if (m === 'claude') return tanyaClaudeTeks(system, messages);
  if (m === 'gratis') return tanyaGratis(system, messages, {json: o.json});
  throw new Error('Belum ada kunci AI (GEMINI_API_KEY atau ANTHROPIC_API_KEY) di .env');
}
