// Perancang karakter otomatis: dari nama + peran/petunjuk (mis. "patih", "putri", "nelayan")
// dibuat DesainKarakter baru — pakaian, tutup kepala, rambut & warna berbeda untuk tiap tokoh.
// Deterministik: nama yang sama selalu menghasilkan desain yang sama (konsisten antar video).
import type {DesainKarakter, JenisLatar} from './tipe';
import {PAKAIAN, TUTUP_KEPALA} from './tipe';
import {tebakProfesi, profesiDariKonteks, terapkanProfesi, PROFESI} from './profesi';
import {ALAT} from './alat';
import {nada} from '../remotion/warna';
import {ADAT_PER_ID, SENJATA_PER_ID, senjataDisebut, senjataTokoh, tebakAdat, type Adat} from './senjata';

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function acak(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const KULIT = ['#f1c79e', '#e8b98c', '#e0a878', '#d29a6a', '#c68a5a', '#b07548', '#9a6640'];
const RAMBUT = ['#1a1210', '#2a1b14', '#3b2417', '#20160f', '#4a2c1a'];
const MATA = ['#3a2412', '#4a2c17', '#2b1d12', '#5a3a1e'];

export type Arketipe =
  | 'raja'
  | 'ratu'
  | 'pangeran'
  | 'putri'
  | 'patih'
  | 'prajurit'
  | 'pendekar'
  | 'ulama'
  | 'pertapa'
  | 'petani'
  | 'nelayan'
  | 'saudagar'
  | 'penjahat'
  | 'roh'
  | 'rakyat';

const R = (re: string) => new RegExp(`\\b(${re})`, 'gi');
export const POLA: Array<[Arketipe, RegExp]> = [
  ['roh', R('roh|hantu|arwah|siluman|jin\\b|genderuwo|kuntilanak|penunggu|makhluk gaib|dewa\\b|dewi\\b|bidadari|peri\\b')],
  ['penjahat', R('penjahat|perampok|bandit|begal|pencuri|penyamun|bajak laut|perompak|pembunuh|preman|musuh|antagonis|jahat')],
  ['ratu', R('ratu|permaisuri|maharani|baginda ratu')],
  ['raja', R('raja|prabu|sultan|baginda|maharaja|sri baginda|sunan amangkurat|kaisar')],
  ['putri', R('putri|tuan putri|dewi sri|puteri')],
  ['pangeran', R('pangeran|putra mahkota|raden')],
  ['patih', R('mahapatih|patih|adipati|tumenggung|menteri|bupati|demang|bangsawan|ningrat|penasihat|senopati|teuku|tengku|tuanku|daeng|karaeng|andi|datuk|opu')],
  ['prajurit', R('prajurit|panglima|pasukan|tentara|bhayangkara|ksatria|kesatria|laskar|hulubalang|pengawal|serdadu|jenderal|pahlawan')],
  ['pendekar', R('pendekar|jawara|pesilat|murid|pemburu|kelana')],
  ['ulama', R('ulama|sunan|wali|kyai|kiai|syekh|ustaz|ustadz|haji|imam|santri')],
  ['pertapa', R('pertapa|resi|begawan|empu|mpu|petapa|guru|dukun|tabib|kakek sakti|orang tua sakti')],
  ['nelayan', R('nelayan|pelaut|anak laut|tukang perahu|pelayar')],
  ['petani', R('petani|penggembala|peladang|penebang|pencari kayu|buruh|miskin|yatim|janda miskin')],
  ['saudagar', R('saudagar|pedagang|juragan|orang kaya|hartawan|kaya raya|tuan tanah|nakhoda')],
];

const PEREMPUAN = R(
  'cut nyak|cut|ratu|putri|puteri|dewi|ibu|ibunya|nenek|gadis|perempuan|wanita|nyai|nyi|mbok|bibi|permaisuri|dayang|istri|istrinya|janda|bidadari|dara|anak perempuan|kakak perempuan|adik perempuan|ratu|srikandi|kuntilanak|si cantik',
);
const TUA = new RegExp('\\b(kakek|nenek|tua|sepuh|renta|resi|begawan|empu|mpu|eyang|mbah|pertapa|orang tua|lanjut usia)\\b', 'gi');
const ANAK = R('anak kecil|bocah|si kecil|anak-anak|balita|cilik');
const AKHIRAN_PEREMPUAN = /(wati|sari|ningsih|ningrum|ayu|asih|dewi|rini|yanti|ratih|kencana|wulan|ningtyas)$/i;

/** Tebak arketipe dari peran/deskripsi/konteks. */
const hitung = (re: RegExp, s: string) => (s.match(re) ?? []).length;
const cocok = (re: RegExp, s: string) => hitung(re, s) > 0;

/** Tebak arketipe dari peran/deskripsi/konteks: arketipe yang paling sering disebut menang. */
export function tebakArketipe(petunjuk: string): Arketipe {
  let terbaik: Arketipe = 'rakyat';
  let maks = 0;
  for (const [a, re] of POLA) {
    const n = hitung(re, petunjuk);
    if (n > maks) [terbaik, maks] = [a, n];
  }
  return terbaik;
}

const LELAKI = /\b(ayah|bapak|kakek|paman|pak|raja|pangeran|patih|mahapatih|lelaki|laki-laki|pria|putra|anak laki|prabu|sultan|sunan|kyai|kiai|ki|resi|empu|mpu|pemuda|tuan)\b/gi;

export function tebakPerempuan(nama: string, petunjuk: string): boolean {
  if (cocok(LELAKI, nama)) return false;
  if (cocok(PEREMPUAN, nama) || nama.trim().split(/\s+/).some((w) => AKHIRAN_PEREMPUAN.test(w))) return true;
  return hitung(PEREMPUAN, petunjuk) > hitung(LELAKI, petunjuk);
}

const pilih = <T,>(xs: readonly T[], r: () => number): T => xs[Math.floor(r() * xs.length) % xs.length];

interface Palet {
  baju: string[];
  aksen: string[];
  celana: string[];
}

const PALET: Record<Arketipe, Palet> = {
  raja: {baju: ['#7a1f3d', '#5b2a86', '#8e2a1f', '#1f4e79'], aksen: ['#f2c14e', '#e8b04a'], celana: ['#3a2a1a', '#4a2b5a', '#6b3a1a']},
  ratu: {baju: ['#9b2d5a', '#6a2c91', '#1f6b5a', '#a8323e'], aksen: ['#f2c14e', '#f6d27a'], celana: ['#5a2a3a', '#3b2a5a', '#6b3a1a']},
  pangeran: {baju: ['#1f5f8b', '#2d7a4f', '#7a3b1f', '#4a2f7a'], aksen: ['#f2c14e', '#e0c070'], celana: ['#2a2a3a', '#3a2a1a']},
  putri: {baju: ['#e07aa0', '#c45cb0', '#5fb0c9', '#f0a35e', '#8fcf8a'], aksen: ['#f6d27a', '#ffffff', '#f2c14e'], celana: ['#7a3a5a', '#5a3a7a', '#6b4a2e']},
  patih: {baju: ['#2f3e5c', '#5a3a22', '#3d5a3a', '#6a2a2a'], aksen: ['#d9a441', '#c89b3c'], celana: ['#4a3420', '#2e2a24', '#5a4026']},
  prajurit: {baju: ['#6a2a22', '#3a4a2a', '#2a3a5a', '#5a3a2a'], aksen: ['#8d939c', '#a7a08a', '#7d6a4a'], celana: ['#2e2a24', '#3a2a1a']},
  pendekar: {baju: ['#2a2a2a', '#1f4a5a', '#5a2a2a', '#3a5a3a', '#e8e2d0'], aksen: ['#c0392b', '#d9a441', '#2a2a2a'], celana: ['#1e1e24', '#3a2a1a']},
  ulama: {baju: ['#f3efe4', '#e8e2d0', '#d9e4d0'], aksen: ['#2d6a4f', '#3a5a7a'], celana: ['#f3efe4', '#d0c8b4']},
  pertapa: {baju: ['#c97b2a', '#8a6a4a', '#e0d4b8', '#6a7a5a'], aksen: ['#5a3a22', '#c0392b'], celana: ['#6a4a2a', '#8a6a4a']},
  petani: {baju: ['#a9825a', '#6b7a4a', '#8a6a4a', '#5a6a7a'], aksen: ['#6b4a2e', '#4a3a2a'], celana: ['#4b3a2a', '#2e2a24']},
  nelayan: {baju: ['#3f6f8f', '#5a8aa0', '#a9825a', '#2f5a6a'], aksen: ['#d9b46a', '#6b4a2e'], celana: ['#2e3a4a', '#4b3a2a']},
  saudagar: {baju: ['#1f6b5a', '#7a4a1f', '#2d4a7a', '#7a1f4a'], aksen: ['#f2c14e', '#d9a441'], celana: ['#2a2a2a', '#3a2a1a']},
  penjahat: {baju: ['#2a2a32', '#3a2222', '#22302a'], aksen: ['#6a1a1a', '#1a1a1a', '#4a3a2a'], celana: ['#1a1a1e', '#2a2420']},
  roh: {baju: ['#cfefff', '#e8f6ff', '#d8ffe8', '#efe0ff'], aksen: ['#8ff3ff', '#bde0ff'], celana: ['#cfefff', '#e0eaff']},
  rakyat: {baju: ['#c0623a', '#3a7a5a', '#4a6a9a', '#9a6a3a', '#7a4a7a', '#5a8a4a', '#b0503a'], aksen: ['#6b4a2e', '#2a2a2a', '#d9a441'], celana: ['#3a2a1a', '#2e2a24', '#4b3a2a', '#2a3242']},
};

export function slugNama(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40) || 'tokoh'
  );
}

/**
 * Rancang desain karakter baru.
 * @param nama nama tokoh (mis. "Gajah Mada")
 * @param petunjuk peran/deskripsi/konteks kalimat (mis. "mahapatih Majapahit, prajurit")
 */
export function rancangKarakter(nama: string, petunjuk = '', id?: string, konteks = '', adatCerita?: Adat): DesainKarakter {
  // petunjuk = peran/deskripsi (diutamakan); konteks = kalimat naskah yang menyebut tokoh (cadangan)
  const petunjukAsli = petunjuk;
  let arketipe = tebakArketipe(`${nama} ${petunjuk}`);
  if (arketipe === 'rakyat' && konteks) arketipe = tebakArketipe(konteks);
  if (konteks) petunjuk = `${petunjuk} ${arketipe === 'rakyat' ? konteks : ''}`;
  const teks = `${nama} ${petunjuk}`;
  const perempuan = arketipe === 'ratu' || arketipe === 'putri' || (arketipe !== 'raja' && arketipe !== 'pangeran' && tebakPerempuan(nama, hitung(PEREMPUAN, petunjukAsli) + hitung(LELAKI, petunjukAsli) ? petunjukAsli : petunjuk));
  // "biru tua", "hijau tua", … adalah warna, bukan usia.
  const teksUsia = teks.replace(/\b(merah|biru|hijau|cokelat|coklat|ungu|abu-abu|abu|kuning|jingga|oranye|emas|krem|nila) tua\b/gi, '$1');
  const tua = cocok(TUA, teksUsia) || arketipe === 'pertapa';
  const anak = cocok(ANAK, teksUsia) && !tua;
  const r = acak(hash((id ?? nama).toLowerCase()));
  const p = PALET[arketipe];
  const baju = pilih(p.baju, r);
  const d: DesainKarakter = {
    id: id ?? slugNama(nama),
    nama,
    deskripsi: `Dirancang otomatis (${arketipe}${perempuan ? ', perempuan' : ''}${tua ? ', tua' : ''}${anak ? ', anak' : ''}).`,
    kulit: pilih(KULIT, r),
    rambut: tua ? pilih(['#d8d8d4', '#bdbdb8', '#e8e6e0'], r) : pilih(RAMBUT, r),
    gayaRambut: perempuan ? pilih(['panjang', 'sanggul', 'kepang'] as const, r) : pilih(['acak', 'pendek', 'ikat', 'pendek'] as const, r),
    jenggot: 'tidak',
    baju,
    bajuAksen: pilih(p.aksen, r),
    celana: pilih(p.celana, r),
    sepatu: pilih(['#3a2618', '#2a1d14', '#4a3020', '#1e1a18'], r),
    sabuk: pilih(['#7a2e22', '#d9a441', '#2a2a2a', '#5a3a22', '#2d6a4f'], r),
    mata: pilih(MATA, r),
    tutupKepala: 'tidak',
    pakaian: 'baju',
  };
  if (anak) d.tinggi = 0.78;
  if (tua && !perempuan) d.jenggot = r() < 0.6 ? 'panjang' : 'tipis';
  if (tua && perempuan) d.gayaRambut = 'sanggul';

  switch (arketipe) {
    case 'raja':
      Object.assign(d, {tutupKepala: 'mahkota', pakaian: 'kain', kalung: '#f2c14e', selendang: pilih(['#f2c14e', '#d6324a', '#ffffff'], r), sabuk: '#f2c14e', gayaRambut: 'pendek', jubahBesar: pilih(['#5a1424', '#2a1a4a', '#14324a'], r)});
      if (!tua) d.jenggot = 'tipis';
      break;
    case 'ratu':
    case 'putri':
      Object.assign(d, {tutupKepala: 'mahkota', pakaian: 'kain', kalung: '#f2c14e', gayaRambut: 'sanggul', selendang: pilih(['#f6d27a', '#ffffff', '#e07aa0'], r)});
      if (arketipe === 'putri' && r() < 0.5) Object.assign(d, {tutupKepala: 'tidak', gayaRambut: 'panjang'});
      break;
    case 'pangeran':
      Object.assign(d, {tutupKepala: 'mahkota', warnaTutup: '#e0c070', pakaian: 'kain', kalung: '#f2c14e', gayaRambut: pilih(['ikat', 'pendek'] as const, r), sabuk: '#e0c070', jubahBesar: pilih(['#1a3a5a', '#3a1a4a', '#1f4a2f', '#5a2a14'], r)});
      break;
    case 'patih':
      Object.assign(d, {tutupKepala: 'blangkon', warnaTutup: pilih(['#4a2f22', '#2a2a3a', '#5a3a1a'], r), pakaian: 'kain', selendang: pilih(['#d9a441', '#c0392b', '#2d6a4f'], r), kalung: '#d9a441'});
      if (/prajurit|perang|pasukan|panglima|senopati|menaklukkan|sumpah|bhayangkara/i.test(`${petunjuk} ${konteks}`)) Object.assign(d, {pakaian: 'zirah', bajuAksen: '#b8a46a'});
      if (!tua && r() < 0.5) d.jenggot = 'tipis';
      break;
    case 'prajurit':
      Object.assign(d, {tutupKepala: 'helm', pakaian: 'zirah', warnaTutup: pilih(['#9aa3ad', '#b8a46a', '#8d7a5a'], r)});
      break;
    case 'pendekar':
      Object.assign(d, {ikatKepala: pilih(['#c0392b', '#2a2a2a', '#d9a441', '#1f4a8a'], r), gayaRambut: perempuan ? 'ikat' : pilih(['acak', 'ikat'] as const, r)});
      break;
    case 'ulama':
      Object.assign(d, {tutupKepala: r() < 0.55 ? 'sorban' : 'peci', pakaian: 'jubah', jenggot: perempuan ? 'tidak' : 'tipis'});
      if (perempuan) Object.assign(d, {tutupKepala: 'kerudung', warnaTutup: pilih(['#ffffff', '#2d6a4f', '#3a5a7a'], r)});
      break;
    case 'pertapa':
      Object.assign(d, {pakaian: 'jubah', gayaRambut: r() < 0.5 ? 'botak' : 'ikat'});
      if (!perempuan) d.jenggot = 'panjang';
      break;
    case 'petani':
      Object.assign(d, {tambalan: true, tutupKepala: r() < 0.6 ? 'caping' : 'tidak', alat: /penebang|kayu bakar|pencari kayu/i.test(teks) ? 'kapak-kayu' : /gembala/i.test(teks) ? 'tongkat-gembala' : r() < 0.6 ? 'cangkul' : 'sabit'});
      if (perempuan) d.pakaian = 'kain';
      break;
    case 'nelayan':
      Object.assign(d, {tutupKepala: 'caping', warnaTutup: '#c9a45a', tambalan: r() < 0.5, alat: r() < 0.6 ? 'jala' : 'pancing'});
      break;
    case 'saudagar':
      Object.assign(d, {tutupKepala: perempuan ? 'tidak' : 'peci', kalung: '#f2c14e', pakaian: perempuan ? 'kain' : 'baju', sabuk: '#f2c14e'});
      break;
    case 'penjahat':
      Object.assign(d, {topeng: r() < 0.6, ikatKepala: r() < 0.5 ? '#1a1a1a' : undefined, gayaRambut: perempuan ? 'panjang' : 'acak', jenggot: perempuan ? 'tidak' : 'tipis'});
      break;
    case 'roh':
      Object.assign(d, {tembus: true, pakaian: 'jubah', kulit: '#dfe9f2', rambut: perempuan ? '#1a1a2a' : '#e8f0f8', gayaRambut: perempuan ? 'panjang' : d.gayaRambut});
      break;
    default:
      if (perempuan) {
        d.pakaian = 'kain';
        if (r() < 0.3) Object.assign(d, {tutupKepala: 'kerudung', warnaTutup: pilih(['#d07a9a', '#5a8aa0', '#e0c070', '#ffffff'], r)});
      } else if (r() < 0.35) d.ikatKepala = pilih(['#c0392b', '#2a2a2a', '#d9a441', '#1f6b5a'], r);
  }
  // Profesi (polisi, dokter, kuli, guru, ojol, penyihir, …) menentukan seragam & alat kerja.
  const profesi = tebakProfesi(`${nama} ${petunjukAsli}`) ?? (konteks ? profesiDariKonteks(konteks) : undefined);
  if (profesi) {
    terapkanProfesi(d, profesi, {perempuan, tua, anak, r, teks: `${nama} ${petunjukAsli} ${konteks}`});
    d.deskripsi = d.deskripsi?.replace(/\)\.$/, `, ${profesi.nama}).`);
  }
  if (perempuan) d.jenggot = 'tidak';
  const modern = Boolean(profesi && profesi.kelompok !== 'dongeng');
  const adat = adatCerita ?? tebakAdat(`${nama} ${petunjuk}`);
  terapkanAdat(d, arketipe, adat, `${petunjuk} ${konteks}`, modern);
  const kunoArab = !profesi || ['dongeng', 'tani, laut & pasar', 'jasa & seni', 'pendidikan'].includes(profesi.kelompok);
  if (adat?.id === 'arab' && kunoArab) terapkanArab(d, arketipe, {perempuan, tua, anak}, acak(hash(`${d.id}|arab`)), `${petunjuk} ${konteks}`);
  if (tokohCahaya(nama, petunjukAsli, adat?.id === 'arab')) {
    d.cahaya = true;
    d.deskripsi = 'Nabi/rasul/malaikat: tidak digambar wujudnya, tampil sebagai cahaya.';
  }
  if (d.tutupKepala === 'tidak') delete d.tutupKepala;
  return d;
}

/** Nabi, rasul & malaikat tidak digambar wujudnya (tampil sebagai cahaya). */
const NAMA_CAHAYA = /\b(nabi|rasul|rasulullah|rasullullah|malaikat|jibril|jibrail|mikail|mikal|israfil|izrail|izroil|ruhul qudus|ar-?ruh)\b/i;
const PERAN_CAHAYA = /^\s*(seorang |sang |para |utusan |ia |dia )?(nabi|rasul|rasulullah|malaikat)\b|\b(adalah|sebagai|menjadi) (seorang |sang )?(nabi|rasul|malaikat)\b/i;
const BUKAN_CAHAYA = /\b(sahabat|pengikut|umat|istri|isteri|paman|bibi|putri|putra|anak|cucu|keluarga|musuh|penentang|pembenci|kaum|pendusta|nabi palsu|mengaku nabi)\b/i;
export function tokohCahaya(nama: string, peran = '', zamanArab = false): boolean {
  if (/nabi palsu|mengaku (sebagai )?nabi/i.test(`${nama} ${peran}`)) return false;
  if (NAMA_CAHAYA.test(nama) && !BUKAN_CAHAYA.test(nama)) return true;
  if (zamanArab && /^(nabi |rasulullah |sayyidina )?muhammad( saw| s\.a\.w\.?| shallallahu.*)?$/i.test(nama.trim())) return true;
  return PERAN_CAHAYA.test(peran) && !BUKAN_CAHAYA.test(peran.split(/[,.;]/)[0]);
}

const WARNA_GAMIS = ['#efe6d2', '#e2d4b4', '#cbb48a', '#a8885e', '#7a6248', '#f3efe4', '#8a7a62', '#5f6e7a', '#6b4e36'];
const WARNA_ABAYA = ['#1e1e24', '#2e2a3a', '#4a3a2e', '#3a2a3e', '#24323e', '#5a3a2a'];
const WARNA_KAIN_KEPALA = ['#f3efe4', '#f3efe4', '#e8dcc0', '#2a2a2e', '#6b4e36', '#1f3a2e'];

/** Busana Arab kuno (zaman para nabi): gamis, imamah/keffiyeh, abaya & cadar, bisht raja, pedang di pinggang. */
function terapkanArab(d: DesainKarakter, arketipe: Arketipe, o: {perempuan: boolean; tua: boolean; anak: boolean}, r: () => number, teks: string) {
  if (d.tembus) return; // roh/jin tetap transparan bercahaya
  const pria = !o.perempuan;
  delete d.ikatKepala;
  delete d.selendang;
  d.sepatu = pilih(['#6b4a2e', '#5a3a22', '#8a6a44'], r);
  if (pria) {
    d.pakaian = 'gamis';
    d.baju = pilih(WARNA_GAMIS, r);
    d.bajuAksen = nada(d.baju, -0.3);
    d.celana = nada(d.baju, -0.12);
    d.tutupKepala = pilih(['imamah', 'imamah', 'keffiyeh', 'sorban'] as const, r);
    d.warnaTutup = pilih(WARNA_KAIN_KEPALA, r);
    d.gayaRambut = pilih(['pendek', 'gondrong', 'keriting', 'ikal', 'cepak'] as const, r);
    if (!o.anak) {
      d.jenggot = o.tua ? pilih(['panjang', 'lebat'] as const, r) : pilih(['pendek', 'lebat', 'runcing', 'tipis', 'pendek'] as const, r);
      d.kumis = pilih(['tipis', 'tebal', 'tebal', 'melintang'] as const, r);
      if (d.jenggot === 'panjang') delete d.kumis;
    }
  } else {
    d.pakaian = 'abaya';
    d.baju = pilih(WARNA_ABAYA, r);
    d.bajuAksen = pilih(['#c9a441', '#8a1f2b', '#3a5a7a', '#e8dcc0'], r);
    d.celana = d.baju;
    d.gayaRambut = pilih(['panjang', 'ikal', 'kepang-dua', 'sanggul'] as const, r);
    if (!o.anak) {
      d.tutupKepala = r() < 0.3 ? 'cadar' : 'kerudung';
      d.warnaTutup = d.tutupKepala === 'cadar' ? '#1e1e22' : pilih(['#1e1e24', '#e8dcc0', '#4a3a5a', '#6b4a3a', '#f3efe4'], r);
    } else d.tutupKepala = 'tidak';
  }
  switch (arketipe) {
    case 'raja':
    case 'pangeran':
      // raja/pembesar Quraisy penyembah berhala: bisht berlis emas, sorban bertahta permata, kalung emas
      Object.assign(d, {
        pakaian: 'bisht',
        baju: pilih(['#3a1a4a', '#5a1424', '#1a2a4a', '#2a1a12', '#14324a'], r),
        bajuAksen: '#f2c14e',
        celana: pilih(['#f3efe4', '#efe6d2'], r),
        tutupKepala: 'sorban-raja',
        warnaTutup: pilih(['#f3efe4', '#7a1f3d', '#1f3a5a', '#2a2a2e'], r),
        kalung: '#f2c14e',
        sabuk: '#c9a441',
        jubahBesar: '',
        pinggang: arketipe === 'raja' ? 'pedang-raja-arab' : 'pedang-arab',
      });
      if (!o.tua) Object.assign(d, {jenggot: 'lebat', kumis: 'tebal'});
      break;
    case 'ratu':
    case 'putri':
      Object.assign(d, {pakaian: 'abaya', baju: pilih(['#5a1424', '#3a1a4a', '#14324a', '#2a4a3a'], r), bajuAksen: '#f2c14e', kalung: '#f2c14e', tutupKepala: 'kerudung', warnaTutup: pilih(['#e8dcc0', '#7a1f3d', '#2a2a2e'], r)});
      break;
    case 'patih':
    case 'saudagar':
      Object.assign(d, {pakaian: r() < 0.5 ? 'bisht' : 'gamis', bajuAksen: '#d9a441', kalung: arketipe === 'saudagar' ? '#f2c14e' : d.kalung, sabuk: '#6b4a2e'});
      if ((d.pakaian as string) === 'bisht') Object.assign(d, {baju: pilih(['#4a3020', '#2a2a2e', '#5a4a2a', '#3a2a40'], r), celana: '#efe6d2'});
      if (pria) d.pinggang = 'pedang-arab';
      break;
    case 'prajurit':
      Object.assign(d, {tutupKepala: pilih(['keffiyeh', 'imamah', 'helm'] as const, r), sabuk: '#5a3a22', pinggang: 'pedang-arab'});
      if ((d.tutupKepala as string) === 'helm') d.warnaTutup = '#9aa3ad';
      d.pakaian = /zirah|baju besi|perang|pertempuran|badar|uhud|khandaq/i.test(teks) || r() < 0.4 ? 'zirah' : 'gamis';
      if (d.pakaian === 'zirah') d.bajuAksen = '#a8a08a';
      break;
    case 'pendekar':
      Object.assign(d, {tutupKepala: pilih(['keffiyeh', 'imamah'] as const, r), sabuk: '#5a3a22', pinggang: 'pedang-arab'});
      break;
    case 'penjahat':
      Object.assign(d, {baju: pilih(['#2a2a2e', '#3a2a22', '#22302a'], r), tutupKepala: 'keffiyeh', warnaTutup: '#2a2a2e', sabuk: '#3a2418', pinggang: 'khanjar'});
      d.celana = nada(d.baju, -0.1);
      break;
    case 'ulama':
    case 'pertapa':
      if (pria) Object.assign(d, {baju: pilih(['#f3efe4', '#efe6d2', '#e2d4b4'], r), tutupKepala: 'imamah', warnaTutup: pilih(['#f3efe4', '#1e1e22', '#2d6a4f'], r)});
      if (pria && arketipe === 'pertapa') d.jenggot = 'panjang';
      break;
    case 'petani':
    case 'nelayan':
      d.tambalan = true;
      if (pria && r() < 0.5) d.tutupKepala = 'keffiyeh';
      break;
  }
  if (d.pakaian === 'zirah' || d.pakaian === 'gamis') d.celana = d.pakaian === 'zirah' ? '#3a2a1a' : d.celana;
  if (d.senjata && !['pedang-arab', 'pedang-raja-arab', 'tombak-arab', 'khanjar', 'perisai-arab', 'busur-panah'].includes(d.senjata)) d.senjata = SENJATA_PER_ID[d.senjata]?.bentuk === 'tombak' ? 'tombak-arab' : 'pedang-arab';
}

/** Sesuaikan busana & senjata dengan suku/budaya cerita (iket Sunda, udeng Bali, peci Melayu, dst.). */
function terapkanAdat(d: DesainKarakter, arketipe: Arketipe, adat: Adat | undefined, teks: string, modern = false) {
  if (adat) {
    d.adat = adat.id;
    d.deskripsi = d.deskripsi?.replace(/\)\.$/, `, ${adat.nama}).`);
    if (!modern && d.tutupKepala === 'blangkon') {
      if (adat.id === 'sunda') Object.assign(d, {tutupKepala: undefined, ikatKepala: d.warnaTutup ?? '#3a2a20'});
      else if (adat.id === 'bali') Object.assign(d, {tutupKepala: undefined, ikatKepala: '#f3efe4'});
      else if (['melayu', 'minangkabau', 'aceh', 'bugis', 'banjar', 'palembang', 'lampung', 'betawi', 'madura', 'nusa-tenggara'].includes(adat.id))
        Object.assign(d, {tutupKepala: 'peci', warnaTutup: adat.id === 'minangkabau' ? '#5a1a1a' : adat.id === 'aceh' ? '#8a1a1a' : '#1c1c22'});
      else if (['dayak', 'papua', 'toraja', 'nias', 'maluku'].includes(adat.id)) Object.assign(d, {tutupKepala: undefined, ikatKepala: '#c0392b'});
    }
    if (!modern && ['dayak', 'papua', 'nias', 'maluku'].includes(adat.id) && ['prajurit', 'pendekar', 'rakyat', 'petani'].includes(arketipe)) {
      Object.assign(d, {ikatKepala: d.ikatKepala ?? '#c0392b', tutupKepala: d.tutupKepala === 'helm' ? undefined : d.tutupKepala, pakaian: d.pakaian === 'zirah' ? 'baju' : d.pakaian});
    }
  }
  // senjata yang disebut bersama tokoh di naskah menang atas senjata bawaan adat
  const disebut = senjataDisebut(teks);
  const bawaan = modern ? undefined : senjataTokoh(arketipe, adat);
  const pilihan = disebut ? senjataVarianAdat(disebut, adat) : bawaan;
  if (pilihan) d.senjata = pilihan;
}

/** "keris" di cerita Bali → keris-bali; "tombak" di cerita Batak → hujur, dst. */
export function senjataVarianAdat(id: string, adat: Adat | undefined): string {
  const bentuk = SENJATA_PER_ID[id]?.bentuk;
  if (!adat || !bentuk) return id;
  return adat.senjata.find((x) => SENJATA_PER_ID[x]?.bentuk === bentuk) ?? id;
}



// ───────── Latar dari teks ─────────
export const POLA_LATAR: Array<[JenisLatar, RegExp]> = [
  ['kemah-gurun', /\b(kemah|tenda|berkemah|perkemahan)\b[^.]{0,50}\b(gurun|badui|kafilah|padang pasir|arab|unta)|\b(gurun|badui|kafilah|padang pasir)\b[^.]{0,50}\b(kemah|tenda|berkemah|perkemahan)\b/i],
  ['kabah', /(ka'?bah|kakbah|baitullah|masjidil haram|\bthawaf|\btawaf)/i],
  ['istana-arab', /(istana|balairung|singgasana) (raja |penguasa |kaisar )?(arab|quraisy|namrud|namrudz|firaun|fir'aun|abrahah|yaman|persia|romawi)|istana (namrud|firaun|fir'aun|abrahah)/i],
  ['kota-arab', /\b(mekah|makkah|madinah|yatsrib|thaif|taif|quraisy|jahiliyah|jahiliah|kota arab|kampung arab|badui|kabilah|bani hasyim|abu jahal|abu lahab)\b/i],
  ['gua', /\b(gua|goa|terowongan|liang)\b/i],
  ['kuburan', /\b(kuburan|makam|pemakaman|nisan|kubur|dikubur|liang lahat|pocong|kuntilanak)\b/i],
  ['candi', /\b(candi|kuil|pura|petilasan|prasasti|arca|pertapaan|biara|vihara|keramat|altar|pemujaan)\b/i],
  ['istana', /\b(istana|keraton|kraton|kedaton|singgasana|takhta|tahta|balairung|pendopo|paseban|ibu ?kota kerajaan|di hadapan (sang |para )?(raja|ratu|prabu|menteri|pembesar|bangsawan)|menteri|mahapatih|diangkat menjadi (patih|raja|ratu|senapati|panglima)|dinobatkan|penobatan|naik takhta|baginda|abdi dalem|sumpah palapa|permaisuri|selir)\b/i],
  ['rumah', /\b(kamar|dapur|ranjang|tempat tidur|ruang tamu|ruangan|bilik|lemari|di dalam rumah|dalam rumah|masuk rumah|jendela|pintu kamar|lantai)\b/i],
  ['perkemahan', /\b(berkemah|perkemahan|kemah|tenda|bumi perkemahan|pramuka|jambore|mendirikan tenda)\b/i],
  ['pasar', /\b(pasar|pedagang|berdagang|lapak|warung|dagangan|berjualan|pembeli)\b/i],
  ['kota', /\b(kota|perkotaan|jalan raya|gedung|apartemen|kantor|mobil|motor|lampu jalan|metropolitan|jakarta|surabaya|bandung|batavia|stasiun|sekolah|kampus|toko|trotoar)\b/i],
  ['gurun', /\b(gurun|padang pasir|unta|oase|sahara|jazirah arab)\b/i],
  ['salju', /\b(salju|bersalju|musim dingin|membeku|beku|kutub|badai salju)\b/i],
  ['pantai', /\b(pantai|laut|lautan|samudra|samudera|kapal|perahu|berlayar|pelabuhan|ombak|dermaga|teluk|nelayan|selat|bahtera|armada)\b/i],
  ['sungai', /\b(sungai|air terjun|curug|danau|telaga|sendang|jeram|rakit|tepi sungai|hulu|hilir)\b/i],
  ['hutan-bambu', /\b(bambu|hutan bambu|rumpun bambu)\b/i],
  ['hutan-tropis', /\b(hutan|rimba|belantara|pepohonan|tropis|harimau|orang ?utan|liana|semak belukar)\b/i],
  ['puncak', /\b(puncak|kawah|tebing|di atas awan)\b/i],
  ['pegunungan', /\b(gunung|pegunungan|bukit|lereng|lembah|dataran tinggi|gunung berapi|merapi|mendaki)\b/i],
  ['padang', /\b(perang|pertempuran|medan|bertempur|menyerbu|menyerang kerajaan|ekspedisi|menaklukkan|penaklukan|pemberontakan|memberontak|padang|sabana|lapangan|alun-alun|pasukan)\b/i],
  ['sawah', /\b(sawah|padi|bertani|ladang|panen|pematang|kerbau|membajak|menanam padi)\b/i],
  ['desa', /\b(desa|rumah|kampung|halaman|gubuk|dusun|pondok)\b/i],
];

/** Latar yang cocok dengan sebuah kalimat (atau undefined bila tidak ada petunjuk). */
export function latarDariTeks(s: string): JenisLatar | undefined {
  return POLA_LATAR.find(([, re]) => re.test(s))?.[0];
}

/** Latar yang paling sering disebut di seluruh teks — untuk latar pembuka cerita. */
export function latarDominan(teks: string[], cadangan: JenisLatar = 'desa'): JenisLatar {
  const n = new Map<JenisLatar, number>();
  for (const s of teks) for (const [l, re] of POLA_LATAR) if (re.test(s)) n.set(l, (n.get(l) ?? 0) + 1);
  let terbaik = cadangan;
  let maks = 0;
  for (const [l, k] of n) if (k > maks) [terbaik, maks] = [l, k];
  return terbaik;
}

export const SKEMA_DESAIN = `DesainKarakter = {"id": kebab-case (sama dengan id tokoh), "nama", "deskripsi", "kulit": hex, "rambut": hex, "gayaRambut": "acak"|"ikat"|"panjang"|"botak"|"kepang"|"sanggul"|"pendek", "jenggot"?: "tidak"|"panjang"|"tipis", "baju": hex, "bajuAksen": hex, "celana": hex, "sepatu": hex, "sabuk": hex, "ikatKepala"?: hex, "tutupKepala"?: ${TUTUP_KEPALA.filter((x) => x !== 'tidak').map((x) => `"${x}"`).join('|')}, "warnaTutup"?: hex, "pakaian"?: ${PAKAIAN.map((x) => `"${x}"`).join('|')}, "profesi"?: id profesi (${PROFESI.map((p) => p.id).join('|')}), "dasi"?: hex, "kacamata"?: hex, "lencana"?: hex, "gantungan"?: "stetoskop"|"kamera"|"peluit"|"kartu", "reflektif"?: boolean, "alat"?: id alat kerja (${ALAT.map((a) => a.id).join('|')}), "kalung"?: hex, "selendang"?: hex, "topeng"?: boolean, "tambalan"?: boolean, "mata": hex, "tinggi"?: 0.7..1.2, "tembus"?: boolean (roh/hantu), "jubahBesar"?: hex (jubah kebesaran raja/ratu/pangeran)}.
"senjata"?: id senjata adat, "adat"?: id suku.
Buat desain yang SESUAI tokoh, suku & zamannya (raja: mahkota + kain + kalung; patih: blangkon; prajurit: helm + zirah; ulama: sorban/peci + jubah; petani/nelayan: caping; putri/ratu: sanggul/mahkota + kain; polisi: seragam cokelat + topi-dinas; TNI: loreng + baret; dokter: jas-lab + stetoskop; kantoran: kemeja + dasi; kuli: rompi + helm-proyek; koki: celemek + topi-koki; ojol: jaket + helm-motor; penyihir: jubah + topi-penyihir + tongkat-sihir), dan beri warna berbeda tiap tokoh.`;
