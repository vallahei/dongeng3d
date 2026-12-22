// Sudut pandang Islam: kisah nabi, sahabat & sejarah Islam diceritakan menurut Al-Qur'an & hadis,
// bukan versi Alkitab/Tanakh. Dipakai di riset (Wikipedia/Google/Claude) dan penulis naskah.
import {tokohIslam} from './tokohIslam';

const PENANDA =
  /\b(islam|islami|muslim|muslimah|al[- ]?qur'?an|quran|qur'?ani|hadi[st]|hadits|sunnah|sirah|nabi|rasul|rasulullah|sahabat nabi|khulafa|khalifah|alaihis?salam|'?alaihissalam|a\.?s\.?|saw|shallallahu|tafsir|ayat|surah|surat al|allah|ilahi|tauhid|mukjizat|mukjijat|kaum (ad|'ad|tsamud|luth|lut|nuh|saba)|bani israil)\b/i;

// Nama para nabi & tokoh kisah Al-Qur'an (juga ejaan versi Alkitab yang sering dipakai Wikipedia).
const NABI =
  /\b(adam|hawa|habil|qabil|kabil|idris|nuh|hud|saleh|shalih|ibrahim|abraham|luth|lut|lot|sodom|gomora|ismail|ishaq|ishak|yaqub|yakub|yusuf|ayub|ayyub|syuaib|syu'aib|musa|harun|firaun|fir'aun|namrud|zulkifli|daud|sulaiman|balqis|ilyas|ilyasa|yunus|zakaria|zakariya|yahya|isa al-masih|maryam|muhammad|ashabul kahfi|dzulkarnain|zulkarnain|luqman|khidir|qarun|ya'juj|yajuj|ka'?bah|mekah|makkah|madinah)\b/i;

/** Tema/judul/permintaan yang sebaiknya diceritakan menurut versi Islam. */
export function temaIslami(...teks: Array<string | undefined>): boolean {
  const t = teks.filter(Boolean).join(' ');
  return PENANDA.test(t) || NABI.test(t) || Boolean(tokohIslam(t));
}

/** Kalimat yang bersumber dari agama/kitab lain (dibuang dari bahan kisah Islami). */
export const KALIMAT_NON_ISLAM =
  /\b(alkitab|alkitabiah|biblika|tanakh|kitab kejadian|kejadian\s+(pasal\s+)?\d|perjanjian (lama|baru)|injil (matius|markus|lukas|yohanes)|kristen|kristiani|kekristenan|nasrani|katolik|protestan|ortodoks|gereja|yudaisme|agama yahudi|tradisi yahudi|yahudi dan kristen|kristen dan yahudi|talmud|midrash|rabi|rabinik|yesus|kristus|bapa gereja|santo|santa|mormon|gnostik|abrahamik|samawi lainnya|ibrani)\b/i;

/** Judul bagian artikel yang membahas versi Islam. */
export const BAGIAN_ISLAM = /(islam|al-?qur'?an|quran|hadis|hadits|muslim|tafsir)/i;
/** Judul bagian artikel yang membahas versi agama lain. */
export const BAGIAN_NON_ISLAM = /(alkitab|tanakh|kristen|kristiani|yahudi|yudaisme|gereja|katolik|protestan|ortodoks|mormon|gnostik|bahai|baha'i|perjanjian lama|perjanjian baru|kitab kejadian|talmud|midrash|rabinik)/i;

export const ATURAN_ISLAM = `SUDUT PANDANG ISLAM (WAJIB — penonton & pembuat video beragama Islam):
- Ceritakan kisah ini menurut Al-Qur'an, hadis sahih, dan kitab kisah para nabi dalam Islam (mis. Qashashul Anbiya, tafsir Ibnu Katsir).
- JANGAN memakai, mengutip, atau menyebut versi Alkitab, Tanakh, Taurat versi Yahudi/Kristen, Kitab Kejadian, Talmud, atau tradisi gereja. Jangan membandingkan dengan agama lain.
- Pakai sebutan Islami: "Nabi Adam 'alaihissalam" (sebut lengkap sekali, selanjutnya "Nabi Adam"), "Allah", "Iblis", "malaikat Jibril", "Rasulullah ﷺ" untuk Nabi Muhammad; nama sesuai ejaan Islam (Hawa, Ibrahim, Musa, Isa, Luth, Yunus, Sulaiman, dll.).
- Peristiwa harus sesuai Al-Qur'an; sebutkan surah/ayatnya bila relevan (mis. "QS. Al-Baqarah: 30–37"). Jangan mengarang mukjizat, dialog Allah, atau rincian yang tidak ada dalam sumber Islam; bila riwayatnya berbeda-beda, ambil yang masyhur.
- Jaga adab: Allah, malaikat, dan para nabi tidak digambarkan dengan cara yang merendahkan; nada hormat dan mengambil hikmah.`;
