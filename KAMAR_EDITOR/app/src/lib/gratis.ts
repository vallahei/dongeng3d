// AI gratis cadangan — tanpa kunci, tanpa daftar.
// 1) Ollama di komputer sendiri (bila terpasang & ada modelnya) — offline, tanpa batas.
// 2) Pollinations.ai (text.pollinations.ai) — gratis tanpa kunci lewat internet.
// Matikan dengan KAMAR_AI_GRATIS=mati di .env.
import type {PesanAI} from './gemini';

export const adaGratis = () => !/^(mati|off|tidak|no|0|false)$/i.test((process.env.KAMAR_AI_GRATIS ?? '').trim());

const OLLAMA = () => (process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '');
const POLLINATIONS = () => process.env.KAMAR_POLLINATIONS_API || 'https://text.pollinations.ai/openai';

/** Pesan instruksi singkat agar model gratis tidak "banyak bacot": hanya hasil yang diminta. */
const RINGKAS = 'Balas HANYA dengan hasil yang diminta (JSON bila diminta JSON). Tanpa salam, tanpa penjelasan, tanpa markdown di luar hasil.';

let ollamaCek: {waktu: number; model: string | null} | null = null;

/** Model Ollama yang dipakai (OLLAMA_MODEL, atau model terbesar yang terpasang). null = Ollama tidak ada. */
export async function modelOllama(): Promise<string | null> {
  if (ollamaCek && Date.now() - ollamaCek.waktu < 60_000) return ollamaCek.model;
  let model: string | null = null;
  try {
    const res = await fetch(`${OLLAMA()}/api/tags`, {signal: AbortSignal.timeout(1500)});
    if (res.ok) {
      const j = (await res.json()) as {models?: Array<{name: string; size?: number}>};
      const ada = (j.models ?? []).filter((m) => !/embed/i.test(m.name));
      const paksa = (process.env.OLLAMA_MODEL ?? '').trim();
      model = paksa || ada.sort((a, b) => (b.size ?? 0) - (a.size ?? 0))[0]?.name || null;
    }
  } catch {
    model = null;
  }
  ollamaCek = {waktu: Date.now(), model};
  return model;
}

async function tanyaOllama(model: string, system: string, messages: PesanAI[], json: boolean): Promise<string> {
  const res = await fetch(`${OLLAMA()}/api/chat`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({model, stream: false, ...(json ? {format: 'json'} : {}), options: {num_ctx: 16384}, messages: [{role: 'system', content: `${system}\n\n${RINGKAS}`}, ...messages]}),
    signal: AbortSignal.timeout(900_000),
  });
  if (!res.ok) throw new Error(`Ollama membalas HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = (await res.json()) as {message?: {content?: string}};
  const teks = j.message?.content ?? '';
  if (!teks.trim()) throw new Error('Balasan Ollama kosong.');
  return teks;
}

async function tanyaPollinations(system: string, messages: PesanAI[], json: boolean): Promise<string> {
  const token = (process.env.POLLINATIONS_TOKEN ?? '').trim();
  const body = JSON.stringify({
    model: process.env.POLLINATIONS_MODEL || 'openai',
    messages: [{role: 'system', content: `${system}\n\n${RINGKAS}`}, ...messages],
    ...(json ? {response_format: {type: 'json_object'}} : {}),
    private: true,
  });
  let galat = '';
  for (let coba = 1; coba <= 3; coba++) {
    try {
      const res = await fetch(POLLINATIONS(), {
        method: 'POST',
        headers: {'Content-Type': 'application/json', ...(token ? {Authorization: `Bearer ${token}`} : {})},
        body,
        signal: AbortSignal.timeout(240_000),
      });
      if (res.ok) {
        const t = await res.text();
        let teks = t;
        try {
          const j = JSON.parse(t) as {choices?: Array<{message?: {content?: string}}>};
          if (j.choices) teks = j.choices[0]?.message?.content ?? '';
        } catch {
          /* balasan berupa teks biasa */
        }
        if (teks.trim()) return teks;
        galat = 'balasan kosong';
      } else {
        galat = `HTTP ${res.status}${res.status === 429 ? ' (terlalu sering, tunggu sebentar)' : ''}`;
        if (res.status < 500 && res.status !== 429) break;
      }
    } catch (e) {
      galat = e instanceof Error ? e.message : String(e);
      // Tidak tersambung sama sekali (internet putus/diblokir) → cukup sekali coba ulang.
      if (coba >= 2) break;
    }
    if (coba < 3) await new Promise((r) => setTimeout(r, 4000 * coba));
  }
  throw new Error(`AI gratis Pollinations tidak bisa dipakai (${galat}). Periksa internet, atau pasang Ollama (ollama.com) agar bisa offline.`);
}

/** Tanya AI gratis: Ollama lokal dulu, lalu Pollinations. */
export async function tanyaGratis(system: string, messages: PesanAI[], o: {json?: boolean} = {}): Promise<string> {
  const model = await modelOllama();
  if (model) {
    try {
      return await tanyaOllama(model, system, messages, Boolean(o.json));
    } catch (e) {
      ollamaCek = null;
      if (!/^(1|ya|true)$/i.test(process.env.KAMAR_HANYA_OLLAMA ?? '')) return tanyaPollinations(system, messages, Boolean(o.json));
      throw e;
    }
  }
  return tanyaPollinations(system, messages, Boolean(o.json));
}
