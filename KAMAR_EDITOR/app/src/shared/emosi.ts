// Emosi per baris naskah → ekspresi wajah tokoh + cara bicara ElevenLabs (stability/style/speed).
// Naskah dari Gemini/Claude/manual menulis emosi seperti "RAKA (marah): ..." atau "(berbisik) ...".
import type {Ekspresi} from './tipe';

export interface InfoEmosi {
  label: string;
  ekspresi: Ekspresi;
  /** Nilai TTS. Stabilitas rendah + style tinggi = lebih ekspresif. */
  stability: number;
  style: number;
  speed: number;
  /** tag suasana untuk ElevenLabs v3 */
  tag?: string;
}

export const EMOSI: Record<string, InfoEmosi> = {
  marah: {label: 'Marah', ekspresi: 'marah', stability: 0.28, style: 0.65, speed: 1.05, tag: 'angry'},
  berteriak: {label: 'Berteriak', ekspresi: 'marah', stability: 0.22, style: 0.8, speed: 1.08, tag: 'shouting'},
  sedih: {label: 'Sedih', ekspresi: 'sedih', stability: 0.5, style: 0.55, speed: 0.9, tag: 'sad'},
  menangis: {label: 'Menangis', ekspresi: 'sedih', stability: 0.3, style: 0.7, speed: 0.88, tag: 'crying'},
  takut: {label: 'Takut', ekspresi: 'takut', stability: 0.3, style: 0.6, speed: 1.08, tag: 'nervous'},
  senang: {label: 'Senang', ekspresi: 'senang', stability: 0.4, style: 0.55, speed: 1.04, tag: 'happy'},
  tertawa: {label: 'Tertawa', ekspresi: 'senang', stability: 0.3, style: 0.7, speed: 1.05, tag: 'laughs'},
  terkejut: {label: 'Terkejut', ekspresi: 'terkejut', stability: 0.3, style: 0.6, speed: 1.06, tag: 'surprised'},
  tegas: {label: 'Tegas', ekspresi: 'tekad', stability: 0.5, style: 0.5, speed: 1.0, tag: 'firmly'},
  licik: {label: 'Licik', ekspresi: 'licik', stability: 0.4, style: 0.6, speed: 0.95, tag: 'mischievously'},
  sakit: {label: 'Kesakitan', ekspresi: 'sakit', stability: 0.4, style: 0.5, speed: 0.88, tag: 'pained'},
  berbisik: {label: 'Berbisik', ekspresi: 'takut', stability: 0.6, style: 0.3, speed: 0.88, tag: 'whispers'},
  tenang: {label: 'Tenang', ekspresi: 'netral', stability: 0.6, style: 0.25, speed: 0.95, tag: 'calm'},
  misterius: {label: 'Misterius', ekspresi: 'licik', stability: 0.55, style: 0.45, speed: 0.92, tag: 'mysterious'},
  bangga: {label: 'Bangga', ekspresi: 'tekad', stability: 0.45, style: 0.55, speed: 1.0, tag: 'proudly'},
};

/** Kata/sinonim (Indonesia & Inggris) → kunci EMOSI. */
const SINONIM: Array<[RegExp, string]> = [
  [/teriak|membentak|bentak|lantang|menggelegar|shout|yell|scream/i, 'berteriak'],
  [/marah|geram|murka|kesal|berang|emosi|angry|furious|rage/i, 'marah'],
  [/tangis|terisak|isak|tersedu|sesenggukan|cry|sob/i, 'menangis'],
  [/sedih|pilu|lirih|haru|duka|kecewa|putus asa|sad|grief/i, 'sedih'],
  [/takut|ngeri|gemetar|cemas|panik|khawatir|gugup|afraid|scared|fear|nervous/i, 'takut'],
  [/tawa|terbahak|cekikik|laugh|giggle/i, 'tertawa'],
  [/senang|gembira|bahagia|ceria|riang|girang|semangat|antusias|happy|joy|excited/i, 'senang'],
  [/kaget|terkejut|heran|tercengang|surprise|shock/i, 'terkejut'],
  [/tegas|berwibawa|yakin|mantap|memerintah|tekad|serius|firm|commanding|determined/i, 'tegas'],
  [/licik|sinis|mengejek|menyeringai|sombong|meremehkan|sly|sneer|mock/i, 'licik'],
  [/sakit|merintih|terluka|lemah|lemas|pain|hurt|weak/i, 'sakit'],
  [/bisik|pelan|lirih sekali|whisper/i, 'berbisik'],
  [/misteri|seram|mencekam|gelap|ominous|mysterious/i, 'misterius'],
  [/bangga|percaya diri|proud/i, 'bangga'],
  [/tenang|lembut|datar|sabar|bijak|hangat|calm|gentle|soft|warm/i, 'tenang'],
];

/** Ubah teks emosi bebas ("sambil menahan marah", "berbisik ketakutan") menjadi kunci EMOSI. */
export function bacaEmosi(teks?: string | null): string | undefined {
  const t = (teks ?? '').trim().toLowerCase();
  if (!t) return undefined;
  if (EMOSI[t]) return t;
  for (const [re, k] of SINONIM) if (re.test(t)) return k;
  return undefined;
}

export const infoEmosi = (e?: string | null): InfoEmosi | undefined => {
  const k = bacaEmosi(e);
  return k ? EMOSI[k] : undefined;
};

/** Setelan TTS dengan nuansa emosi. Tanpa emosi → objek sama persis (hash suara lama tidak berubah). */
export function setelanEmosi<T extends {stability: number; style: number; speed: number}>(dasar: T, emosi?: string | null): T {
  const e = infoEmosi(emosi);
  if (!e) return dasar;
  // Hormati kecepatan bawaan proyek: emosi hanya menggeser relatif terhadapnya.
  const speed = Math.min(1.2, Math.max(0.7, Math.round(dasar.speed * e.speed * 100) / 100));
  return {...dasar, stability: e.stability, style: e.style, speed};
}

/**
 * Tebak emosi baris yang tidak diberi emosi oleh penulis (penulis lokal / naskah tempelan), dari kata &
 * tanda bacanya. Narator hanya diberi emosi yang cocok untuk pencerita (sedih, misterius, tegas, senang);
 * dialog tokoh boleh semua emosi.
 */
export function tebakEmosiBaris(teks: string, dialog: boolean): string | undefined {
  const t = teks.toLowerCase();
  if (dialog) {
    if (/^\s*\w{1,4}\.\.\.\s*\w/.test(t) || /\b(tolong|jangan bunuh|ampun|lari|mati|bahaya|celaka|hantu)\b/.test(t)) return 'takut';
    if (/\b(awas|serang|hentikan|pergi kau|keluar)\b.*!/.test(t)) return 'berteriak';
    if (/\b(hahaha|hihi|haha)\b/.test(t)) return 'tertawa';
    if (/\b(gila|bodoh|dasar|mana ada|mustahil|omong kosong|pembohong|pendusta)\b/.test(t)) return 'licik';
    for (const [re, k] of SINONIM) if (k !== 'tenang' && k !== 'tegas' && re.test(t)) return k;
    if (/\?!|!\?/.test(t)) return 'terkejut';
    if (/!/.test(t)) return 'tegas';
    return undefined;
  }
  if (/\b(menangis|air mata|duka|kehilangan|meninggal|wafat|sedih|pilu|perpisahan)\b/.test(t)) return 'sedih';
  if (/\b(azab|bencana|binasa|banjir|air bah|badai|murka|petir|menghitam|tenggelam)\b/.test(t)) return 'misterius';
  if (/\b(hantu|arwah|seram|gelap|sunyi|misteri|bayangan|tengah malam|rahasia|tak seorang pun|tidak ada yang tahu|jangan pernah)\b/.test(t)) return 'misterius';
  if (/\b(serang|lawan|perang|bertarung|menyerbu|melawan|pertempuran)\b/.test(t) && /!/.test(t)) return 'tegas';
  if (/\b(bahagia|gembira|bersorak|tertawa|ceria|riang)\b/.test(t)) return 'senang';
  return undefined;
}

// ───────── Suasana adegan → ekspresi pemeran latar (figuran) ─────────
const SUASANA: Array<[RegExp, Ekspresi]> = [
  [/\b(azab|banjir|air bah|badai|petir|gempa|bencana|tsunami|panik|ketakutan|takut|ngeri|tenggelam|menjerit|binasa|hancur|kebakaran|terbakar|diserang|tolong|celaka|langit menghitam|gelap gulita)\b/, 'takut'],
  [/\b(mengejek|menertawakan|mencemooh|mengolok|mengolok-olok|menghina|meremehkan|mencibir|sinis|gila|sombong|angkuh|pembohong|dusta)\b/, 'licik'],
  [/\b(marah|murka|geram|mengamuk|membentak|mengusir|menyerbu|benci|membenci|berang|mengancam)\b/, 'marah'],
  [/\b(sedih|menangis|tangis|duka|berduka|pilu|meninggal|wafat|kehilangan|menyesal|terharu|haru)\b/, 'sedih'],
  [/\b(kaget|terkejut|tercengang|terheran|heran|takjub|ajaib|mukjizat|tiba-tiba|terperanjat|terpana)\b/, 'terkejut'],
  [/\b(gembira|bahagia|bersorak|sorak|bersyukur|merayakan|pesta|senang|riang|tertawa bahagia|menyambut|selamat)\b/, 'senang'],
  [/\b(berperang|bertempur|bersiap|tekad|teguh|berjuang|maju)\b/, 'tekad'],
];

/** Ekspresi pemeran latar mengikuti suasana narasi (bukan satu ekspresi tetap per peran). */
export function ekspresiFiguran(narasi: string | undefined, emosi: string | undefined, bawaan: Ekspresi, i: number): Ekspresi {
  const s = (narasi ?? '').toLowerCase();
  let e: Ekspresi | undefined = SUASANA.find(([re]) => re.test(s))?.[1];
  if (!e) {
    const x = infoEmosi(emosi)?.ekspresi;
    if (x && x !== 'netral' && x !== 'licik') e = x;
  }
  if (!e) return bawaan;
  // kerumunan tidak seragam: sebagian menampakkan reaksi berbeda yang masih senada
  const ragam: Partial<Record<Ekspresi, Ekspresi>> = {takut: 'terkejut', licik: 'senang', marah: 'tekad', sedih: 'netral', terkejut: 'takut', senang: 'senang', tekad: 'marah'};
  return i % 3 === 2 ? (ragam[e] ?? e) : e;
}
