// Google Gemini (Google AI Studio) lewat REST — kunci gratis dari https://aistudio.google.com/apikey.
// Kunci hanya dibaca dari .env (GEMINI_API_KEY) dan tidak pernah ditulis ke log.
const DASAR = process.env.KAMAR_GEMINI_API || 'https://generativelanguage.googleapis.com/v1beta';

export const adaGemini = () => Boolean((process.env.GEMINI_API_KEY ?? '').trim());

export interface PesanAI {
  role: 'user' | 'assistant';
  content: string;
}

export interface SumberWeb {
  judul: string;
  url: string;
}

let modelTerpilih: {nama: string; waktu: number} | null = null;

const kepala = () => ({'Content-Type': 'application/json', 'x-goog-api-key': (process.env.GEMINI_API_KEY ?? '').trim()});

function pesanGalat(status: number, teks: string): string {
  let pesan = teks;
  try {
    pesan = JSON.parse(teks)?.error?.message ?? teks;
  } catch {
    /* biarkan */
  }
  if (status === 400 && /api key|API_KEY/i.test(pesan)) return 'GEMINI_API_KEY tidak valid. Buat kunci baru di aistudio.google.com/apikey lalu tempel di .env.';
  if (status === 403) return `Gemini menolak akses (403). Pastikan Generative Language API aktif untuk kunci ini. (${pesan.slice(0, 160)})`;
  if (status === 429) return 'Kuota gratis Gemini sedang habis (429). Tunggu sebentar (biasanya per menit/per hari) lalu coba lagi.';
  return `Gemini membalas HTTP ${status}: ${pesan.slice(0, 200)}`;
}

let cekTerakhir: {kunci: string; waktu: number; hasil: {ok: boolean; pesan?: string}} | null = null;

/** Tanya Google langsung apakah GEMINI_API_KEY diterima (hasil disimpan 10 menit per kunci). */
export async function cekKunciGemini(): Promise<{ok: boolean; pesan?: string}> {
  const kunci = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!kunci) return {ok: false, pesan: 'GEMINI_API_KEY kosong.'};
  if (cekTerakhir && cekTerakhir.kunci === kunci && Date.now() - cekTerakhir.waktu < 600_000) return cekTerakhir.hasil;
  let hasil: {ok: boolean; pesan?: string};
  try {
    const res = await fetch(`${DASAR}/models?pageSize=1`, {headers: kepala(), signal: AbortSignal.timeout(15000)});
    hasil = res.ok ? {ok: true} : {ok: false, pesan: pesanGalat(res.status, await res.text())};
  } catch {
    // Tidak bisa menghubungi Google (internet putus) → jangan salahkan kuncinya.
    return {ok: true};
  }
  cekTerakhir = {kunci, waktu: Date.now(), hasil};
  return hasil;
}

/** Urutan versi dari nama model, mis. "gemini-2.5-flash" → 2.5. */
const versi = (nama: string) => Number(nama.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0);

/** Pilih model "flash" terbaru yang stabil (gratis di AI Studio). GEMINI_MODEL di .env bisa memaksa model tertentu. */
export async function modelGemini(segarkan = false): Promise<string> {
  const paksa = (process.env.GEMINI_MODEL ?? '').trim();
  if (paksa) return paksa.replace(/^models\//, '');
  if (!segarkan && modelTerpilih && Date.now() - modelTerpilih.waktu < 6 * 3600_000) return modelTerpilih.nama;
  let nama = 'gemini-2.5-flash';
  try {
    const res = await fetch(`${DASAR}/models?pageSize=200`, {headers: kepala(), signal: AbortSignal.timeout(20000)});
    if (res.ok) {
      const j = (await res.json()) as {models?: Array<{name: string; supportedGenerationMethods?: string[]}>};
      const calon = (j.models ?? [])
        .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''))
        .filter((n) => /^gemini-\d+(\.\d+)?-flash$/.test(n) || /^gemini-\d+(\.\d+)?-flash-\d{3}$/.test(n))
        .sort((a, b) => versi(b) - versi(a) || a.length - b.length);
      if (calon[0]) nama = calon[0];
    } else if (res.status === 400 || res.status === 403) throw new Error(pesanGalat(res.status, await res.text()));
  } catch (e) {
    if (e instanceof Error && /GEMINI_API_KEY|403/.test(e.message)) throw e;
  }
  modelTerpilih = {nama, waktu: Date.now()};
  return nama;
}

export interface HasilGemini {
  teks: string;
  sumber: SumberWeb[];
  pencarian: string[];
}

/** Satu permintaan ke Gemini. `json` meminta balasan JSON murni; `cariWeb` menyalakan Google Search grounding. */
export async function tanyaGemini(system: string, messages: PesanAI[], o: {json?: boolean; cariWeb?: boolean} = {}): Promise<HasilGemini> {
  if (!adaGemini()) throw new Error('GEMINI_API_KEY kosong');
  const body: Record<string, unknown> = {
    systemInstruction: {parts: [{text: system}]},
    contents: messages.map((m) => ({role: m.role === 'assistant' ? 'model' : 'user', parts: [{text: m.content}]})),
    generationConfig: {
      temperature: 0.9,
      maxOutputTokens: 32768,
      // Grounding (Google Search) tidak bisa digabung dengan mode JSON murni.
      ...(o.json && !o.cariWeb ? {responseMimeType: 'application/json'} : {}),
    },
    ...(o.cariWeb ? {tools: [{google_search: {}}]} : {}),
  };
  let model = await modelGemini();
  for (let coba = 1; coba <= 3; coba++) {
    const res = await fetch(`${DASAR}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: kepala(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(300_000),
    });
    if (res.status === 404 && coba === 1 && !process.env.GEMINI_MODEL) {
      model = await modelGemini(true);
      continue;
    }
    if ((res.status === 429 || res.status >= 500) && coba < 3) {
      await new Promise((r) => setTimeout(r, 4000 * coba));
      continue;
    }
    if (!res.ok) throw new Error(pesanGalat(res.status, await res.text()));
    const j = (await res.json()) as any;
    const kand = j.candidates?.[0];
    if (!kand) throw new Error(`Gemini tidak membalas${j.promptFeedback?.blockReason ? ` (diblokir: ${j.promptFeedback.blockReason})` : ''}. Coba ubah ide ceritanya.`);
    if (kand.finishReason === 'SAFETY' || kand.finishReason === 'PROHIBITED_CONTENT') throw new Error('Gemini menolak permintaan ini (filter keamanan). Coba ubah ide atau isi naskahnya.');
    const teks = (kand.content?.parts ?? []).map((p: {text?: string; thought?: boolean}) => (p.thought ? '' : p.text ?? '')).join('');
    if (!teks.trim()) throw new Error(`Balasan Gemini kosong (${kand.finishReason ?? 'tanpa alasan'}).`);
    const g = kand.groundingMetadata ?? {};
    const sumber: SumberWeb[] = (g.groundingChunks ?? []).map((c: any) => c.web).filter((w: any) => w?.uri).map((w: any) => ({judul: w.title || w.uri, url: w.uri}));
    return {teks, sumber, pencarian: g.webSearchQueries ?? []};
  }
  throw new Error('Gemini tidak bisa dihubungi setelah 3 kali mencoba.');
}
