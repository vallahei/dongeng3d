// Ayat Al-Qur'an untuk adegan: teks Arab (rasm Utsmani), terjemahan Kemenag, dan murattal qari asli
// (bukan suara AI). Dipakai bersama di server (unduh) dan Remotion/dashboard (tampilan).

export interface Surah {
  nomor: number;
  nama: string; // latin
  ayat: number; // jumlah ayat
}

const DATA =
  "Al-Fatihah:7|Al-Baqarah:286|Ali 'Imran:200|An-Nisa':176|Al-Ma'idah:120|Al-An'am:165|Al-A'raf:206|Al-Anfal:75|At-Taubah:129|Yunus:109|Hud:123|Yusuf:111|Ar-Ra'd:43|Ibrahim:52|Al-Hijr:99|An-Nahl:128|Al-Isra':111|Al-Kahf:110|Maryam:98|Taha:135|Al-Anbiya':112|Al-Hajj:78|Al-Mu'minun:118|An-Nur:64|Al-Furqan:77|Asy-Syu'ara':227|An-Naml:93|Al-Qasas:88|Al-'Ankabut:69|Ar-Rum:60|Luqman:34|As-Sajdah:30|Al-Ahzab:73|Saba':54|Fatir:45|Yasin:83|As-Saffat:182|Sad:88|Az-Zumar:75|Gafir:85|Fussilat:54|Asy-Syura:53|Az-Zukhruf:89|Ad-Dukhan:59|Al-Jasiyah:37|Al-Ahqaf:35|Muhammad:38|Al-Fath:29|Al-Hujurat:18|Qaf:45|Az-Zariyat:60|At-Tur:49|An-Najm:62|Al-Qamar:55|Ar-Rahman:78|Al-Waqi'ah:96|Al-Hadid:29|Al-Mujadilah:22|Al-Hasyr:24|Al-Mumtahanah:13|As-Saff:14|Al-Jumu'ah:11|Al-Munafiqun:11|At-Tagabun:18|At-Talaq:12|At-Tahrim:12|Al-Mulk:30|Al-Qalam:52|Al-Haqqah:52|Al-Ma'arij:44|Nuh:28|Al-Jinn:28|Al-Muzzammil:20|Al-Muddassir:56|Al-Qiyamah:40|Al-Insan:31|Al-Mursalat:50|An-Naba':40|An-Nazi'at:46|'Abasa:42|At-Takwir:29|Al-Infitar:19|Al-Mutaffifin:36|Al-Insyiqaq:25|Al-Buruj:22|At-Tariq:17|Al-A'la:19|Al-Gasyiyah:26|Al-Fajr:30|Al-Balad:20|Asy-Syams:15|Al-Lail:21|Ad-Duha:11|Asy-Syarh:8|At-Tin:8|Al-'Alaq:19|Al-Qadr:5|Al-Bayyinah:8|Az-Zalzalah:8|Al-'Adiyat:11|Al-Qari'ah:11|At-Takasur:8|Al-'Asr:3|Al-Humazah:9|Al-Fil:5|Quraisy:4|Al-Ma'un:7|Al-Kausar:3|Al-Kafirun:6|An-Nasr:3|Al-Lahab:5|Al-Ikhlas:4|Al-Falaq:5|An-Nas:6";

export const SURAH: Surah[] = DATA.split('|').map((s, i) => {
  const [nama, n] = s.split(':');
  return {nomor: i + 1, nama, ayat: Number(n)};
});

/** Qari (rekaman murattal asli, everyayah.com). id = nama folder di everyayah.com/data/. */
export const QARI = [
  {id: 'Alafasy_128kbps', nama: 'Mishary Rashid Alafasy'},
  {id: 'Abdul_Basit_Murattal_192kbps', nama: 'Abdul Basit Abdus Samad (murattal)'},
  {id: 'Husary_128kbps', nama: 'Mahmoud Khalil Al-Husary'},
  {id: 'Minshawy_Murattal_128kbps', nama: 'Muhammad Siddiq Al-Minshawi (murattal)'},
  {id: 'Abdurrahmaan_As-Sudais_192kbps', nama: 'Abdurrahman As-Sudais'},
  {id: 'Maher_AlMuaiqly_64kbps', nama: 'Maher Al-Muaiqly'},
  {id: 'Ghamadi_40kbps', nama: 'Saad Al-Ghamdi'},
] as const;
export const QARI_BAWAAN: string = QARI[0].id;

/** Alamat murattal di server studio (diunduh & di-cache saat pertama diputar). */
export const urlMurattal = (surah: number, ayat: number, qari?: string) => `/api/quran/murattal/${surah}/${ayat}${qari ? `?qari=${encodeURIComponent(qari)}` : ''}`;

export const namaSurah = (n: number) => SURAH[n - 1]?.nama ?? `Surah ${n}`;
export const labelAyat = (surah: number, ayat: number) => `QS. ${namaSurah(surah)} : ${ayat}`;

/** Penanda suara murattal (dibandingkan dengan suara.hash untuk tahu kapan perlu unduh ulang). */
export const hashAyat = (surah: number, ayat: number, qari?: string) => `ayat:${surah}:${ayat}:${qari || QARI_BAWAAN}`;

/** Perkiraan lama bacaan (detik) sebelum murattal diunduh — bacaan tartil ±11 huruf/detik. */
export function perkiraanDurasiAyat(arab?: string): number {
  const huruf = (arab ?? '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').length;
  return Math.max(4, huruf / 11 + 1.5);
}

/** Potong terjemahan panjang jadi beberapa bagian pendek untuk ditampilkan bergantian. */
export function potongTerjemah(teks: string, maksKata = 18): string[] {
  const kalimat = teks.replace(/\s+/g, ' ').trim().split(/(?<=[.;:!?,])\s+/);
  const hasil: string[] = [];
  let buf = '';
  for (const k of kalimat) {
    const calon = buf ? `${buf} ${k}` : k;
    if (calon.split(' ').length > maksKata && buf) {
      hasil.push(buf);
      buf = k;
    } else buf = calon;
  }
  if (buf) hasil.push(buf);
  // kalimat tunggal yang terlalu panjang dipecah per maksKata kata
  return hasil.flatMap((b) => {
    const w = b.split(' ');
    if (w.length <= maksKata * 1.4) return [b];
    const out: string[] = [];
    for (let i = 0; i < w.length; i += maksKata) out.push(w.slice(i, i + maksKata).join(' '));
    return out;
  });
}

// ───────── Mengenali rujukan ayat di dalam teks naskah (mis. "Hud: 69-83", "QS. Al-A'raf 80–84", "surah An-Naml ayat 54") ─────────

/** Kunci nama surah yang kebal ejaan (Asy-Syu'ara = Ash-Shu'ara, Adz-Dzariyat = Az-Zariyat, As-Saffat = Ash-Shaffat, …). */
function kunciSurah(s: string, dhKeZ = true): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^\s*(surat|surah|qs\.?|q\.s\.?)\s*/, '')
    .replace(/^(al|an|ash|as|asy|adz|adh|az|at|ats|ath|ad|ar|al-)[\s-]+/, '')
    .replace(/['’‘`ʼ\-\s.]/g, '')
    .replace(/dz/g, 'z')
    .replace(/dh/g, dhKeZ ? 'z' : 'd')
    .replace(/sy|sh/g, 's')
    .replace(/th|ts/g, 't')
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'h')
    .replace(/q/g, 'k')
    .replace(/ii|ee/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/(.)\1+/g, '$1');
}
const ALIAS_SURAH: Record<string, number> = {imran: 3, alimran: 3, yasin: 36, yasn: 36, tha: 20, taha: 20, ar: 7, mukmin: 23, mukminun: 23, gafir: 40, mukmn: 23, insirah: 94, alamnasrah: 94, kautsar: 108, kautar: 108, kausar: 108};
const PETA_SURAH = new Map<string, number>();
for (const s of SURAH) {
  PETA_SURAH.set(kunciSurah(s.nama), s.nomor);
  PETA_SURAH.set(kunciSurah(s.nama, false), s.nomor);
}

/** Nomor surah dari namanya (berbagai ejaan), atau undefined. */
export function cariSurah(nama: string): number | undefined {
  const k1 = kunciSurah(nama);
  const k2 = kunciSurah(nama, false);
  return PETA_SURAH.get(k1) ?? PETA_SURAH.get(k2) ?? ALIAS_SURAH[k1] ?? ALIAS_SURAH[k2];
}

export interface RujukanAyat {
  surah: number;
  dari: number;
  sampai: number;
  label: string;
}

/** Semua rujukan ayat yang disebut di teks, mis. "Al-A'raf: 80-84, Hud: 69-83" → [{7,80,84},{11,69,83}]. */
export function cariRujukanAyat(teks: string): RujukanAyat[] {
  const hasil: RujukanAyat[] = [];
  const tambah = (surah: number | undefined, a: string, b?: string) => {
    if (!surah) return;
    const s = SURAH[surah - 1];
    let dari = Number(a);
    let sampai = b ? Number(b) : dari;
    if (sampai < dari) [dari, sampai] = [sampai, dari];
    if (!(dari >= 1 && sampai <= s.ayat)) return;
    if (hasil.some((r) => r.surah === surah && r.dari === dari && r.sampai === sampai)) return;
    hasil.push({surah, dari, sampai, label: `QS. ${s.nama} : ${dari === sampai ? dari : `${dari}–${sampai}`}`});
  };
  // QS 11:69-83 (nomor surah)
  for (const m of teks.matchAll(/\b(?:QS|Q\.S)\.?\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/gi)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 114) tambah(n, m[2], m[3]);
  }
  // Nama surah lalu ":"/"ayat" lalu nomor ayat (boleh rentang)
  const re = /((?:[A-Za-z'’‘`ʼ]+[\s-]){0,3}[A-Za-z'’‘`ʼ]+)\s*(?::|,?\s+ayat(?:\s+ke)?)\s*(\d{1,3})(?:\s*(?:[-–—]|s\.?d\.?|sampai(?: dengan)?|hingga)\s*(\d{1,3}))?/gi;
  for (const m of teks.matchAll(re)) {
    const kata = m[1].trim().split(/\s+/);
    let surah: number | undefined;
    // coba nama terpanjang dulu dari kata paling dekat dengan angka ("surah Ali Imran" → "Ali Imran")
    for (let n = Math.min(3, kata.length); n >= 1 && !surah; n--) surah = cariSurah(kata.slice(-n).join(' '));
    tambah(surah, m[2], m[3]);
  }
  return hasil;
}
