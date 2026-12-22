// "Cari Inspirasi Otomatis": cari bahan cerita di internet, lalu tulis naskah sesuai durasi.
// 1) Ada ANTHROPIC_API_KEY → Claude memakai alat web search + web fetch (server Anthropic) untuk riset.
// 2) Tanpa key / gagal → Wikipedia bahasa Indonesia (API publik, gratis, tanpa key), naskah disusun lokal.
import Anthropic from '@anthropic-ai/sdk';
import {logError} from './log';
import {ambilJson, tebakGenre} from './penulis';
import {DUNIA_VISUAL, adaClaude, normalisasiNaskah, simpanNaskah, teksBalasan, tulisDenganClaude} from './naskah';
import {denganMesin, mesinAI, namaAI, urutanMesin} from './ai';
import {tanyaGemini} from './gemini';
import {kataJudul} from './naskah';
import {tokohIslam} from '../shared/tokohIslam';
import {ATURAN_ISLAM, BAGIAN_ISLAM, BAGIAN_NON_ISLAM, KALIMAT_NON_ISLAM, temaIslami} from '../shared/sudutIslam';
import {betulkanEjaan} from '../shared/ejaan';
import {JENIS_INSPIRASI, KARAKTER_PER_DETIK, estimasiNaskah, fmtDurasi, idBaris, rencanaDurasi, type Naskah, type RencanaDurasi, type RisetNaskah, type SumberRiset} from '../shared/naskah';
import {PRESET} from '../shared/preset';

type Log = (pesan: string, jenis?: 'info' | 'ok' | 'peringatan' | 'error' | 'progres') => void;

export interface OpsiInspirasi {
  tema?: string; // kosong = dipilihkan
  jenis?: string; // kunci JENIS_INSPIRASI
  durasi?: number;
  gaya?: string;
  nada?: string;
  catatan?: string;
}

export interface HasilRiset extends RisetNaskah {
  ide: string;
  alur: string[];
  fakta: string[];
}

// ───────────────────────── Riset dengan Claude (web search) ─────────────────────────
async function risetClaude(o: OpsiInspirasi, log: Log): Promise<HasilRiset> {
  const client = new Anthropic();
  const jenis = JENIS_INSPIRASI[o.jenis ?? ''] ?? JENIS_INSPIRASI['cerita-rakyat'];
  const system = `Kamu adalah periset cerita untuk aplikasi video animasi pendek "Kamar Editor" (TikTok/Reels/Shorts, bahasa Indonesia).
Tugas: CARI DI INTERNET satu kisah yang menarik untuk dijadikan video, baca sumbernya, lalu rangkum bahannya.
- Gunakan alat web_search (boleh beberapa kata kunci, bahasa Indonesia & Inggris) dan web_fetch untuk membaca halaman terbaik.
- Utamakan kisah yang punya alur jelas (awal–konflik–klimaks–akhir), tokoh yang kuat, dan kejutan. Hindari kisah yang sedang viral tentang orang sungguhan yang masih hidup, berita kriminal nyata, atau topik sensitif.
- Pilih kisah yang bisa digambarkan dengan dunia visual ini (boleh diadaptasi):
${DUNIA_VISUAL}
- Cek minimal 2 sumber bila bisa. Tulis ringkasan & alur dengan KATA-KATAMU SENDIRI (jangan menyalin kalimat sumber).

Setelah selesai riset, balas dengan SATU objek JSON saja:
{
  "judul": judul kisah,
  "ide": premis 1 kalimat untuk video,
  "ringkasan": 2–3 kalimat,
  "alur": [8–16 poin kejadian penting secara berurutan, termasuk nama tokoh & tempat],
  "fakta": [0–4 fakta/detail unik yang bisa jadi hook],
  "sumber": [{"judul": string, "url": string}]
}${temaIslami(o.tema, o.catatan) ? `\n\n${ATURAN_ISLAM}\n- Cari dengan kata kunci Islami (mis. "kisah Nabi ... dalam Al-Qur'an", "Qashashul Anbiya"); pakai situs Islam tepercaya (NU Online, Muhammadiyah, Kemenag, Rumaysho, Muslim.or.id, tafsir).` : ''}`;
  const pesan = o.tema?.trim()
    ? `Carikan inspirasi cerita tentang: ${o.tema.trim()}\nJenis: ${jenis.label}.${o.catatan ? `\nPermintaan tambahan: ${o.catatan}` : ''}`
    : `Carikan sendiri SATU kisah yang menarik dan belum terlalu sering dibuat video. Jenis: ${jenis.label}.${o.catatan ? `\nPermintaan tambahan: ${o.catatan}` : ''}`;
  const tools: Anthropic.ToolUnion[] = [
    {type: 'web_search_20260318', name: 'web_search', max_uses: 6, user_location: {type: 'approximate', country: 'ID', timezone: 'Asia/Jakarta'}},
    {type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 4},
  ];
  const messages: Anthropic.MessageParam[] = [{role: 'user', content: pesan}];
  const sumber = new Map<string, SumberRiset>();
  let msg: Anthropic.Message | null = null;
  let pencarian = 0;
  // Riset bisa berhenti sementara (pause_turn) — kirim ulang apa adanya agar server melanjutkan (maks 5×).
  for (let lanjut = 0; lanjut <= 5; lanjut++) {
    const stream = client.messages.stream({
      model: process.env.KAMAR_MODEL_CLAUDE || 'claude-opus-5-5',
      max_tokens: 32000,
      thinking: {type: 'adaptive'},
      output_config: {effort: 'medium'},
      system,
      tools,
      messages,
    });
    stream.on('contentBlock', (b) => {
      if (b.type === 'server_tool_use' && b.name === 'web_search') {
        pencarian++;
        const q = (b.input as {query?: string})?.query;
        if (q) log(`🔎 Mencari: "${q}"`);
      } else if (b.type === 'server_tool_use' && b.name === 'web_fetch') {
        const u = (b.input as {url?: string})?.url;
        if (u) log(`📄 Membaca: ${u}`);
      }
    });
    msg = await stream.finalMessage();
    for (const b of msg.content) {
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (!sumber.has(r.url)) sumber.set(r.url, {judul: r.title, url: r.url});
      if (b.type === 'text') for (const c of b.citations ?? []) if ('url' in c && c.url && !sumber.has(c.url)) sumber.set(c.url, {judul: ('title' in c && c.title) || c.url, url: c.url});
    }
    if (msg.stop_reason === 'refusal') throw new Error('Claude menolak topik ini. Coba tema lain.');
    if (msg.stop_reason !== 'pause_turn') break;
    messages.push({role: 'assistant', content: msg.content});
  }
  if (!msg || msg.stop_reason === 'pause_turn') throw new Error('Riset belum selesai setelah beberapa kali dilanjutkan.');
  const j = ambilJson(teksBalasan(msg)) as Partial<HasilRiset>;
  if (!j.judul || !Array.isArray(j.alur) || !j.alur.length) throw new Error('Hasil riset Claude tidak lengkap');
  // Sumber yang disebut Claude di JSON lebih dulu, lalu yang benar-benar dibuka/dicari.
  const semua = new Map<string, SumberRiset>();
  for (const s of [...(j.sumber ?? []), ...sumber.values()]) if (s?.url && /^https?:\/\//.test(s.url) && !semua.has(s.url)) semua.set(s.url, {judul: s.judul || s.url, url: s.url});
  log(`Riset selesai (${pencarian} pencarian): "${j.judul}" — ${semua.size} sumber.`, 'ok');
  return {
    mesin: 'claude-web',
    tema: o.tema?.trim() || undefined,
    jenis: o.jenis,
    judul: String(j.judul),
    ide: String(j.ide || j.judul),
    ringkasan: String(j.ringkasan ?? ''),
    alur: j.alur.map(String),
    fakta: (j.fakta ?? []).map(String),
    sumber: [...semua.values()].slice(0, 8),
  };
}

// ───────────────────────── Riset dengan Gemini (Google Search) ─────────────────────────
async function risetGemini(o: OpsiInspirasi, log: Log): Promise<HasilRiset> {
  const jenis = JENIS_INSPIRASI[o.jenis ?? ''] ?? JENIS_INSPIRASI['cerita-rakyat'];
  const system = `Kamu adalah periset cerita untuk aplikasi video animasi pendek "Kamar Editor" (TikTok/Reels/Shorts, bahasa Indonesia).
Tugas: CARI DI GOOGLE satu kisah yang menarik untuk dijadikan video, lalu rangkum bahannya dengan kata-katamu sendiri.
- Utamakan kisah dengan alur jelas (awal–konflik–klimaks–akhir), tokoh kuat, dan kejutan. Hindari berita kriminal nyata, orang sungguhan yang masih hidup, atau topik sensitif.
- Pilih kisah yang bisa digambarkan dengan dunia visual ini (boleh diadaptasi):
${DUNIA_VISUAL}

Balas dengan SATU objek JSON saja (tanpa teks lain):
{"judul": string, "ide": premis 1 kalimat, "ringkasan": 2–3 kalimat, "alur": [8–16 poin kejadian berurutan dengan nama tokoh & tempat], "fakta": [0–4 detail unik untuk hook], "tokoh": [{"nama": string, "penampilan": pakaian, aksesoris, usia, suara}]}${temaIslami(o.tema, o.catatan) ? `\n\n${ATURAN_ISLAM}\n- Cari di Google dengan kata kunci Islami (mis. "kisah Nabi ... dalam Al-Qur'an", "Qashashul Anbiya"); pakai situs Islam tepercaya (NU Online, Muhammadiyah, Kemenag, Rumaysho, Muslim.or.id, tafsir).` : ''}`;
  const pesan = o.tema?.trim()
    ? `Carikan inspirasi cerita tentang: ${o.tema.trim()}\nJenis: ${jenis.label}.${o.catatan ? `\nPermintaan tambahan: ${o.catatan}` : ''}`
    : `Carikan sendiri SATU kisah menarik yang belum terlalu sering dibuat video. Jenis: ${jenis.label}.${o.catatan ? `\nPermintaan tambahan: ${o.catatan}` : ''}`;
  const h = await tanyaGemini(system, [{role: 'user', content: pesan}], {cariWeb: true});
  for (const q of h.pencarian) log(`🔎 Mencari di Google: "${q}"`);
  const j = ambilJson(h.teks) as Partial<HasilRiset> & {tokoh?: Array<{nama?: string; penampilan?: string}>};
  if (!j.judul || !Array.isArray(j.alur) || !j.alur.length) throw new Error('Hasil riset Gemini tidak lengkap');
  const semua = new Map<string, SumberRiset>();
  for (const s of h.sumber) if (/^https?:\/\//.test(s.url) && !semua.has(s.url)) semua.set(s.url, s);
  const fakta = (j.fakta ?? []).map(String);
  for (const t of j.tokoh ?? []) if (t?.nama && t.penampilan) fakta.push(`Penampilan ${t.nama}: ${t.penampilan}`);
  log(`Riset selesai (${h.pencarian.length} pencarian Google): "${j.judul}" — ${semua.size} sumber.`, 'ok');
  return {
    mesin: 'gemini-web',
    tema: o.tema?.trim() || undefined,
    jenis: o.jenis,
    judul: String(j.judul),
    ide: String(j.ide || j.judul),
    ringkasan: String(j.ringkasan ?? ''),
    alur: j.alur.map(String),
    fakta,
    sumber: [...semua.values()].slice(0, 8),
  };
}

// ───────────────────────── Riset gratis: Wikipedia ─────────────────────────
const WIKI = () => process.env.KAMAR_WIKI_API || 'https://id.wikipedia.org/w/api.php';

async function wikiMentah(param: Record<string, string>): Promise<any> {
  const url = `${WIKI()}?${new URLSearchParams({format: 'json', formatversion: '2', ...param})}`;
  const res = await fetch(url, {headers: {'User-Agent': 'KamarEditor/1.0 (aplikasi pembuat video lokal)'}, signal: AbortSignal.timeout(20000)});
  if (!res.ok) throw new Error(`Wikipedia membalas HTTP ${res.status}`);
  return res.json();
}

/** Panggil API Wikipedia. Pencarian yang kosong diulang memakai saran ejaan Wikipedia ("Did you mean"). */
async function wiki(param: Record<string, string>): Promise<any> {
  if (param.list !== 'search') return wikiMentah(param);
  const r = await wikiMentah({...param, srinfo: 'suggestion|totalhits'});
  const saran: string | undefined = r?.query?.searchinfo?.suggestion;
  if ((r?.query?.search ?? []).length || !saran || saran.toLowerCase() === (param.srsearch ?? '').toLowerCase()) return r;
  return wikiMentah({...param, srsearch: saran});
}

/** Kategori Wikipedia untuk memilih kisah acak bila tema dikosongkan. */
const KATEGORI_ACAK: Record<string, string[]> = {
  'cerita-rakyat': ['Kategori:Cerita rakyat Indonesia', 'Kategori:Legenda Indonesia'],
  misteri: ['Kategori:Legenda Indonesia', 'Kategori:Makhluk mitologi Indonesia', 'Kategori:Hantu Indonesia'],
  fabel: ['Kategori:Fabel', 'Kategori:Cerita rakyat Indonesia'],
  sejarah: ['Kategori:Pahlawan nasional Indonesia', 'Kategori:Legenda Indonesia'],
  inspiratif: ['Kategori:Pahlawan nasional Indonesia'],
  mitologi: ['Kategori:Mitologi Jawa', 'Kategori:Mitologi Yunani', 'Kategori:Legenda Indonesia'],
};

const acak = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

/** Kata umum pada tema yang tidak cukup untuk menentukan artikel ("nabi", "perang", …). */
const KATA_UMUM_TEMA = new Set(kataJudul('nabi rasul rasulullah kisah cerita sejarah legenda zaman jaman masa mukjizat perang pertempuran raja ratu asal usul hikayat dongeng islam muslim kaum umat sahabat mitos tokoh'));

async function pilihJudulWiki(o: OpsiInspirasi, log: Log): Promise<string> {
  const jenis = JENIS_INSPIRASI[o.jenis ?? ''] ?? JENIS_INSPIRASI['cerita-rakyat'];
  if (o.tema?.trim()) {
    const tema = betulkanEjaan(o.tema.trim());
    if (tema !== o.tema.trim()) log(`Ejaan dibetulkan: "${o.tema.trim()}" → "${tema}"`);
    const kata = kataJudul(tema);
    const bobot = (k: string) => (KATA_UMUM_TEMA.has(k) ? 0.3 : 1);
    const inti = kata.filter((k) => !KATA_UMUM_TEMA.has(k));
    const asli = tema.split(/\s+/).filter((w) => kataJudul(w).length && !KATA_UMUM_TEMA.has(kataJudul(w)[0]));
    const islami = temaIslami(tema, o.catatan);
    const kueri = [...new Set([...(islami ? [`${asli.join(' ') || tema} dalam Islam`, `Nabi ${asli.join(' ')}`.trim()] : []), `${tema} ${jenis.kunci}`, tema, asli.join(' '), tema.replace(/\bperang\b/gi, 'pertempuran'), ...asli.map((_, i) => asli.filter((__, j) => j !== i).join(' ')), ...[...asli].sort((x, y) => y.length - x.length)].map((q) => q.trim()).filter(Boolean))].slice(0, 10);
    let terbaik: {title: string; skor: number} | null = null;
    for (const q of kueri) {
      log(`🔎 Mencari di Wikipedia: "${q}"`);
      const r = await wiki({action: 'query', list: 'search', srsearch: q, srlimit: '10', srnamespace: '0'});
      const hasil = ((r?.query?.search ?? []) as Array<{title: string; snippet: string}>).filter((h) => !/\(disambiguasi\)|^Daftar /i.test(h.title));
      for (const h of hasil) {
        // judul artikel wajib memuat kata penting dari tema (agar "Nabi Musa" tidak berubah jadi "Nabi Ilyas")
        const kt = kataJudul(h.title.replace(/\bpertempuran\b/gi, 'perang $&'));
        const skorJudul = kata.filter((k) => kt.includes(k)).reduce((n, k) => n + bobot(k), 0);
        if (skorJudul < 1 && !(inti.length === 0 && skorJudul > 0)) continue;
        const ks = kataJudul(h.snippet.replace(/<[^>]+>/g, ' '));
        let skor = skorJudul * 2 + kata.filter((k) => ks.includes(k)).length * 0.2 - Math.max(0, kt.length - kata.length) * 0.05;
        // kisah Islami: utamakan artikel versi Islam, hindari artikel versi Alkitab
        if (islami && /\b(islam|nabi|al-?qur'?an)\b|alaihis/i.test(h.title)) skor += 3;
        if (islami && BAGIAN_NON_ISLAM.test(h.title)) skor -= 5;
        if (!terbaik || skor > terbaik.skor) terbaik = {title: h.title, skor};
      }
      if (terbaik && terbaik.skor >= Math.min(4, inti.length * 2)) break;
    }
    if (terbaik) return terbaik.title;
    throw new Error(`Tidak ada artikel Wikipedia yang cocok untuk "${o.tema}".`);
  }
  const kategori = [...(KATEGORI_ACAK[o.jenis ?? ''] ?? KATEGORI_ACAK['cerita-rakyat'])].sort(() => Math.random() - 0.5);
  for (const k of kategori) {
    log(`🎲 Memilih kisah acak dari ${k.replace('Kategori:', 'kategori ')}…`);
    const r = await wiki({action: 'query', list: 'categorymembers', cmtitle: k, cmlimit: '200', cmnamespace: '0', cmtype: 'page'});
    const anggota = ((r?.query?.categorymembers ?? []) as Array<{title: string}>).filter((x) => !/^Daftar /i.test(x.title));
    if (anggota.length) return acak(anggota).title;
  }
  // Cadangan: pencarian umum
  const r = await wiki({action: 'query', list: 'search', srsearch: jenis.kunci, srlimit: '30', srnamespace: '0'});
  const hasil = (r?.query?.search ?? []) as Array<{title: string}>;
  if (!hasil.length) throw new Error('Wikipedia tidak mengembalikan hasil.');
  return acak(hasil).title;
}

const BAGIAN_ABAIKAN = /^(referensi|rujukan|catatan|lihat (pula|juga)|pranala luar|bacaan lanjutan|daftar pustaka|galeri|sumber|catatan kaki|film|adaptasi|dalam budaya populer|budaya populer|media)/i;
const BAGIAN_KISAH = /(kisah|cerita|sinopsis|alur|legenda|hikayat|ringkasan|versi|mitos|riwayat|kehidupan|biografi|asal[- ]usul)/i;

/** Pecah teks menjadi kalimat yang enak dibacakan (≤ ±120 karakter). */
export function kalimatTts(teks: string): string[] {
  const bersih = teks
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
  const kal = bersih.match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g)?.map((x) => x.trim()).filter((x) => x.length > 12) ?? [];
  const hasil: string[] = [];
  for (const k of kal) {
    if (k.length <= 190) {
      hasil.push(k);
      continue;
    }
    // kalimat sangat panjang → potong di titik koma / koma sebelum kata sambung, dekat tengah
    let sisa = k;
    while (sisa.length > 190) {
      const tengah = Math.min(150, Math.round(sisa.length / 2) + 30);
      const cocok = [...sisa.slice(0, tengah).matchAll(/[;,] (?=(lalu|kemudian|namun|tetapi|sehingga|akhirnya|sementara|karena|hingga|sejak)\b)|; /g)];
      const potong = cocok.length ? cocok[cocok.length - 1].index! : -1;
      if (potong < 40) break;
      hasil.push(sisa.slice(0, potong).trim() + '.');
      sisa = sisa.slice(potong + 1).trim();
      sisa = sisa.charAt(0).toUpperCase() + sisa.slice(1);
    }
    hasil.push(sisa);
  }
  return hasil;
}

async function risetWikipedia(o: OpsiInspirasi, log: Log, judulPasti?: string): Promise<HasilRiset> {
  const judul = judulPasti ?? (await pilihJudulWiki(o, log));
  log(`📄 Membaca artikel: ${judul}`);
  const r = await wiki({action: 'query', prop: 'extracts|info', explaintext: '1', exsectionformat: 'wiki', inprop: 'url', redirects: '1', titles: judul});
  const hal = r?.query?.pages?.[0];
  const teks: string = hal?.extract ?? '';
  if (!teks.trim()) throw new Error(`Artikel "${judul}" kosong.`);
  // Pisahkan bagian "== Judul =="
  const bagian: Array<{judul: string; isi: string}> = [{judul: '', isi: ''}];
  for (const baris of teks.split('\n')) {
    const h = /^={2,}\s*(.+?)\s*={2,}$/.exec(baris.trim());
    if (h) bagian.push({judul: h[1], isi: ''});
    else bagian[bagian.length - 1].isi += baris + '\n';
  }
  const islami = temaIslami(o.tema, o.catatan, judul);
  let bagianIslam: typeof bagian = [];
  let pakai = bagian.filter((b) => !BAGIAN_ABAIKAN.test(b.judul) && b.isi.trim());
  // Kisah Islami: hanya bagian versi Islam (artikel "Adam dan Hawa" memuat versi Alkitab, Yahudi & Islam).
  if (islami) {
    // bagian bertingkat: "== Dalam Islam ==" mencakup subbagian di bawahnya sampai bagian setingkat berikutnya
    const level = (j: string) => (teks.match(new RegExp(`^(=+)\\s*${j.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=+$`, 'm'))?.[1].length ?? 2);
    let dalamIslam = false;
    let levelIslam = 0;
    const versiIslam = pakai.filter((b) => {
      if (!b.judul) return false;
      const lv = level(b.judul);
      if (BAGIAN_ISLAM.test(b.judul)) [dalamIslam, levelIslam] = [true, lv];
      else if (dalamIslam && lv <= levelIslam) dalamIslam = false;
      return dalamIslam;
    });
    pakai = pakai.filter((b) => !BAGIAN_NON_ISLAM.test(b.judul));
    if (versiIslam.length) {
      log(`Memakai bagian versi Islam dari artikel: ${versiIslam.map((b) => b.judul).join(', ')}`);
      pakai = [pakai[0]?.judul === '' ? pakai[0] : {judul: '', isi: ''}, ...versiIslam];
      bagianIslam = versiIslam;
    }
  }
  const saring = (k: string[]) => (islami ? k.filter((x) => !KALIMAT_NON_ISLAM.test(x)) : k);
  const kisah = bagianIslam.length ? bagianIslam : pakai.filter((b) => b.judul && BAGIAN_KISAH.test(b.judul));
  const intro = saring(kalimatTts(pakai[0]?.judul === '' ? pakai[0].isi : ''));
  const alur = saring(kalimatTts((kisah.length ? kisah : pakai.filter((b) => b.judul)).map((b) => b.isi).join(' ')));
  if (islami) log('Sudut pandang Islam: kalimat versi Alkitab/Tanakh/agama lain dibuang dari bahan.');
  const semua = alur.length >= 4 ? alur : [...intro, ...alur];
  if (semua.length < 3) throw new Error(`Artikel "${judul}" terlalu pendek untuk dijadikan cerita. Coba lagi untuk kisah lain.`);
  const url = hal?.fullurl ?? `https://id.wikipedia.org/wiki/${encodeURIComponent(judul.replace(/ /g, '_'))}`;
  log(`Bahan terkumpul: ${semua.length} kalimat dari "${judul}".`, 'ok');
  return {
    mesin: 'wikipedia',
    tema: o.tema?.trim() || undefined,
    jenis: o.jenis,
    judul,
    ide: intro[0] ?? `Kisah ${judul}`,
    ringkasan: intro.slice(0, 2).join(' '),
    alur: semua,
    fakta: [],
    sumber: [{judul: `Wikipedia: ${judul} (CC BY-SA)`, url}],
  };
}

// ───────────────────────── Rujukan untuk judul yang diketik pengguna ─────────────────────────
const PENANDA_KISAH = /\b(kisah|sejarah|legenda|asal[- ]usul|hikayat|babad|cerita rakyat|dongeng|fabel|mitos|nabi|rasul|sahabat|khalifah|sultan|raja|ratu|kerajaan|perang|pertempuran|penaklukan|pahlawan|wali|sunan|syekh|imam|panglima|riwayat|biografi|tragedi|peristiwa)\b/i;

/**
 * Cari artikel Wikipedia yang benar-benar tentang judul (mis. "Kisah Nabi Ibrahim dan Raja Namrud" → "Ibrahim",
 * "Khalid bin Walid di Perang Yarmuk" → "Pertempuran Yarmuk"). Judul cerita karangan baru ("Kucing yang Takut Hujan")
 * tidak dicarikan artikel. null = tidak ada rujukan yang cocok.
 */
export async function bahanUntukJudul(judul: string, log: Log): Promise<HasilRiset | null> {
  const kata = kataJudul(judul);
  if (!kata.length) return null;
  const dikenal = PENANDA_KISAH.test(judul) || Boolean(tokohIslam(judul));
  const r = await wiki({action: 'query', list: 'search', srsearch: judul.replace(/^(kisah|cerita|sejarah)\s+/i, ''), srlimit: '8', srnamespace: '0'});
  const hasil = ((r?.query?.search ?? []) as Array<{title: string}>).filter((h) => !/\(disambiguasi\)|^Daftar |\((?:[^)]*\s)?(?:film|album|lagu|singel|sinetron|serial|novel|komik|permainan|gim|band|grup musik|acara|drama|anime|manga|buku|majalah|kapal|perusahaan|klub)\b[^)]*\)/i.test(h.title));
  let terbaik: {title: string; skor: number} | null = null;
  for (const h of hasil) {
    const kt = kataJudul(h.title.replace(/\s*\(.*\)$/, ''));
    if (!kt.length) continue;
    const cocok = kt.filter((k) => kata.includes(k)).length;
    // semua kata judul artikel harus ada di judul pengguna; cukup kuat bila ≥2 kata cocok atau judulnya kisah yang dikenal
    if (cocok < kt.length || !(cocok >= 2 || dikenal)) continue;
    let skor = cocok + cocok / kata.length;
    if (temaIslami(judul) && /\b(islam|nabi)\b/i.test(h.title)) skor += 2;
    if (temaIslami(judul) && BAGIAN_NON_ISLAM.test(h.title)) continue;
    if (!terbaik || skor > terbaik.skor) terbaik = {title: h.title, skor};
  }
  if (!terbaik) return null;
  log(`📚 Rujukan kisah asli: Wikipedia "${terbaik.title}"`);
  try {
    return await risetWikipedia({tema: terbaik.title, jenis: /legenda|asal[- ]usul|rakyat|dongeng|hikayat/i.test(judul) ? 'cerita-rakyat' : 'sejarah'}, log, terbaik.title);
  } catch {
    return null;
  }
}

/** Naskah narator dari bahan rujukan (dipakai bila AI tidak bisa menulis). */
export function naskahDariBahan(riset: HasilRiset, o: OpsiInspirasi, r: RencanaDurasi): Naskah {
  return naskahLokalDariRiset(riset, o, r);
}

// ───────────────────────── Naskah dari riset tanpa Claude ─────────────────────────
function hook(r: HasilRiset): string {
  const j = r.judul.replace(/\s*\(.*\)$/, '');
  switch (r.jenis) {
    case 'misteri':
      return `Konon, ada kisah tentang ${j}... yang sampai sekarang masih membuat merinding.`;
    case 'sejarah':
    case 'inspiratif':
      return `Kisah ${j} ini nyata... dan akhirnya akan membuatmu terdiam.`;
    case 'fabel':
      return `Pernah dengar kisah ${j}? Ceritanya lebih cerdik dari yang kamu kira!`;
    default:
      return `Pernah dengar kisah ${j}? Ternyata ceritanya tidak sesederhana itu...`;
  }
}

function penutup(r: HasilRiset): string {
  const j = r.judul.replace(/\s*\(.*\)$/, '');
  return r.jenis === 'misteri' ? `Itulah kisah ${j}. Percaya atau tidak... ikuti untuk kisah berikutnya!` : `Itulah kisah ${j}. Ikuti untuk kisah menarik berikutnya!`;
}

const KATA_PERISTIWA =
  /\b(tiba-tiba|namun|tetapi|akhirnya|kemudian|suatu (hari|malam|ketika)|ketika|berubah|dikutuk|kutukan|mengutuk|berdoa|doa|marah|murka|menangis|mati|meninggal|tewas|membunuh|menyerang|perang|bertarung|melawan|badai|petir|banjir|api|terbakar|hilang|menghilang|lenyap|rahasia|ternyata|menolak|mendorong|mengusir|menyelamatkan|menolong|kabur|lari|janji|bersumpah|sakti|ajaib|gaib|hantu|roh|naga|raksasa|batu|menikah|kembali|pulang|pergi|berlayar)\b/gi;

/**
 * Pilih kalimat bahan sampai mendekati target karakter, urutan tetap.
 * Kalimat yang berisi peristiwa (konflik, kejutan, klimaks) dan bagian awal/akhir cerita diutamakan.
 */
export function pilihMerata(kalimat: string[], targetKarakter: number): string[] {
  const total = kalimat.reduce((n, k) => n + k.length, 0);
  if (total <= targetKarakter) return kalimat;
  const n = kalimat.length;
  const skor = kalimat.map((k, i) => {
    const peristiwa = (k.match(KATA_PERISTIWA) ?? []).length;
    let s = 1 + Math.min(4, peristiwa) * 1.2;
    if (i === 0) s += 3; // pembuka cerita
    if (i >= n - 3) s += 2.5; // klimaks & akhir
    if (/\b(adalah|merupakan|dikenal sebagai|berasal dari)\b/i.test(k)) s -= 1; // kalimat definisi, kurang dramatis
    return s / Math.max(0.6, k.length / 90);
  });
  const urut = kalimat.map((_, i) => i).sort((a, b) => skor[b] - skor[a]);
  const dipilih = new Set<number>();
  let jumlah = 0;
  for (const i of urut) {
    if (jumlah + kalimat[i].length > targetKarakter) continue;
    dipilih.add(i);
    jumlah += kalimat[i].length;
  }
  return [...dipilih].sort((x, y) => x - y).map((i) => kalimat[i]);
}

function naskahLokalDariRiset(riset: HasilRiset, o: OpsiInspirasi, r: RencanaDurasi): Naskah {
  const awal = hook(riset);
  const akhir = penutup(riset);
  const ruang = Math.round(r.detik * KARAKTER_PER_DETIK * 1.03) - awal.length - akhir.length;
  const isi = pilihMerata(riset.alur, Math.max(200, ruang));
  const gaya = o.gaya && PRESET[o.gaya] ? o.gaya : riset.jenis === 'misteri' ? 'horor-ringan' : tebakGenre(`${riset.judul} ${riset.ringkasan} ${riset.jenis ?? ''}`);
  return normalisasiNaskah({
    judul: riset.judul.replace(/\s*\(.*\)$/, '').split(/\s+/).slice(0, 7).join(' '),
    ide: riset.ide,
    gaya,
    durasi: r.detik,
    nada: o.nada,
    tokoh: [],
    baris: [awal, ...isi, akhir].map((teks) => ({id: idBaris(), pembicara: 'narator', teks})),
    sumber: 'lokal',
    riset: {mesin: riset.mesin, tema: riset.tema, jenis: riset.jenis, judul: riset.judul, ringkasan: riset.ringkasan, sumber: riset.sumber},
  });
}

// ───────────────────────── Alur utama ─────────────────────────
export async function cariInspirasiDanTulis(o: OpsiInspirasi, log: Log): Promise<Naskah> {
  const r = rencanaDurasi(o.durasi ?? 60);
  log(`Target naskah: ±${fmtDurasi(r.detik)}${o.tema ? ` · tema "${o.tema}"` : ' · tema dipilihkan otomatis'} · ${(JENIS_INSPIRASI[o.jenis ?? ''] ?? JENIS_INSPIRASI['cerita-rakyat']).label}`);
  let riset: HasilRiset | null = null;
  if (mesinAI() === 'gemini') {
    try {
      log('Gemini mencari inspirasi di Google…');
      riset = await risetGemini(o, log);
    } catch (e) {
      logError('riset gemini', e);
      log(`Riset dengan Gemini gagal (${e instanceof Error ? e.message : e}).${adaClaude() ? ' Mencoba Claude…' : ' Beralih ke Wikipedia.'}`, 'peringatan');
    }
  }
  if (!riset && adaClaude()) {
    try {
      log('Claude mencari inspirasi di internet (web search)…');
      riset = await risetClaude(o, log);
    } catch (e) {
      logError('riset claude', e);
      const pesan = e instanceof Error ? e.message : String(e);
      log(`Riset dengan Claude gagal (${pesan}).${/web.?search|not enabled|disabled/i.test(pesan) ? ' Pastikan fitur Web search diizinkan di pengaturan organisasi Claude Console.' : ''} Beralih ke Wikipedia.`, 'peringatan');
    }
  } else if (!riset) log('Mencari bahan di Wikipedia bahasa Indonesia (gratis). Isi GEMINI_API_KEY (gratis) agar riset memakai Google.');
  if (!riset) {
    try {
      riset = await risetWikipedia(o, log);
    } catch (e) {
      if (!o.tema?.trim()) throw e;
      logError('riset wikipedia', e);
      // Tidak ada bahan → tema langsung ditulis AI (Gemini/Claude/AI gratis) sebagai judul.
      log(`${e instanceof Error ? e.message : e} Naskah ditulis langsung dari tema.`, 'peringatan');
      const {tulisNaskah} = await import('./naskah');
      return tulisNaskah({ide: betulkanEjaan(o.tema), gaya: o.gaya, durasi: r.detik, nada: o.nada, catatan: o.catatan}, log);
    }
  }

  let n: Naskah | null = null;
  const bahan = [`Judul: ${riset.judul}`, `Ringkasan: ${riset.ringkasan}`, `Alur:\n${riset.alur.map((a, i) => `${i + 1}. ${a}`).join('\n')}`, riset.fakta.length ? `Fakta menarik:\n- ${riset.fakta.join('\n- ')}` : '']
    .filter(Boolean)
    .join('\n');
  for (const m of urutanMesin()) {
    try {
      const rs = riset;
      n = await denganMesin(m, () => tulisDenganClaude({ide: o.tema?.trim() ? betulkanEjaan(o.tema) : rs.ide, gaya: o.gaya, durasi: r.detik, nada: o.nada, catatan: o.catatan, bahan}, r, log));
      n = {...n, riset: {mesin: riset.mesin, tema: riset.tema, jenis: riset.jenis, judul: riset.judul, ringkasan: riset.ringkasan, sumber: riset.sumber}};
      break;
    } catch (e) {
      logError(`tulis dari riset ${m}`, e);
      log(`${namaAI(m)} tidak bisa menulis (${e instanceof Error ? e.message : e}).`, 'peringatan');
    }
  }
  if (!n) {
    n = naskahLokalDariRiset(riset, o, r);
    log('Naskah disusun dari bahan riset (narator saja). Baca & rapikan kalimatnya sebelum dijadikan video.', 'peringatan');
  }
  const e = estimasiNaskah(n);
  log(`Naskah: ${n.baris.length} baris, ±${fmtDurasi(e.detik)} (target ${fmtDurasi(r.detik)}).`);
  if (e.detik < r.detik * 0.85) log(`Bahan dari sumber hanya cukup untuk ±${fmtDurasi(e.detik)}. Tambah baris sendiri atau coba tema lain.`, 'peringatan');
  const tersimpan = simpanNaskah(n);
  log(`Naskah tersimpan: naskah/${tersimpan.id}.md`, 'ok');
  return tersimpan;
}
