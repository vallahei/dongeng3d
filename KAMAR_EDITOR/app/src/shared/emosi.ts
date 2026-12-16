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
}

export const EMOSI: Record<string, InfoEmosi> = {
  marah: {label: 'Marah', ekspresi: 'marah', stability: 0.28, style: 0.65, speed: 1.05},
  berteriak: {label: 'Berteriak', ekspresi: 'marah', stability: 0.22, style: 0.8, speed: 1.08},
  sedih: {label: 'Sedih', ekspresi: 'sedih', stability: 0.5, style: 0.55, speed: 0.9},
  menangis: {label: 'Menangis', ekspresi: 'sedih', stability: 0.3, style: 0.7, speed: 0.88},
  takut: {label: 'Takut', ekspresi: 'takut', stability: 0.3, style: 0.6, speed: 1.08},
  senang: {label: 'Senang', ekspresi: 'senang', stability: 0.4, style: 0.55, speed: 1.04},
  tertawa: {label: 'Tertawa', ekspresi: 'senang', stability: 0.3, style: 0.7, speed: 1.05},
  terkejut: {label: 'Terkejut', ekspresi: 'terkejut', stability: 0.3, style: 0.6, speed: 1.06},
  tegas: {label: 'Tegas', ekspresi: 'tekad', stability: 0.5, style: 0.5, speed: 1.0},
  licik: {label: 'Licik', ekspresi: 'licik', stability: 0.4, style: 0.6, speed: 0.95},
  sakit: {label: 'Kesakitan', ekspresi: 'sakit', stability: 0.4, style: 0.5, speed: 0.88},
  berbisik: {label: 'Berbisik', ekspresi: 'takut', stability: 0.6, style: 0.3, speed: 0.88},
  tenang: {label: 'Tenang', ekspresi: 'netral', stability: 0.6, style: 0.25, speed: 0.95},
  misterius: {label: 'Misterius', ekspresi: 'licik', stability: 0.55, style: 0.45, speed: 0.92},
  bangga: {label: 'Bangga', ekspresi: 'tekad', stability: 0.45, style: 0.55, speed: 1.0},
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
