// Alat kerja yang bisa digenggam tokoh (cangkul, palu, laptop, mikrofon, tongkat sihir, …).
// Digambar di remotion/efek/Alat.tsx lewat slot "memegang" yang sama dengan senjata:
// pegangan di titik (0,0), badan alat mengarah ke +y.
import type {Adegan, DesainKarakter, KarakterDiAdegan} from './tipe';

export interface AlatKerja {
  id: string;
  nama: string;
  /** kata benda yang menyebut alat */
  kunci: RegExp;
  /** kata kerja yang menandakan alat itu sedang dipakai */
  kerja?: RegExp;
  kelompok: 'tani & laut' | 'bangunan & bengkel' | 'kantor & sekolah' | 'rumah & dapur' | 'kesehatan' | 'media & seni' | 'keamanan & darurat' | 'dongeng' | 'lain-lain';
}

const B = (s: string) => new RegExp(`\\b(${s})\\b`, 'i');

export const ALAT: AlatKerja[] = [
  {id: 'cangkul', nama: 'Cangkul', kelompok: 'tani & laut', kunci: B('cangkul|pacul'), kerja: B('mencangkul|macul|menggarap (sawah|ladang|tanah)|menggemburkan')},
  {id: 'sabit', nama: 'Sabit / arit', kelompok: 'tani & laut', kunci: B('sabit|arit'), kerja: B('menyabit|mengarit|memotong rumput|menyiangi|menuai')},
  {id: 'keranjang', nama: 'Keranjang / bakul', kelompok: 'tani & laut', kunci: B('keranjang|bakul|tenggok|bronjong'), kerja: B('memetik|memanen|berbelanja')},
  {id: 'pikulan', nama: 'Pikulan', kelompok: 'tani & laut', kunci: B('pikulan|tanggungan'), kerja: B('memikul|dipikul|berjualan keliling')},
  {id: 'jala', nama: 'Jala / jaring', kelompok: 'tani & laut', kunci: B('jala|jaring|pukat'), kerja: B('menjala|menebar jala|menjaring|melaut')},
  {id: 'pancing', nama: 'Pancing', kelompok: 'tani & laut', kunci: B('pancing|pancingan|joran|kail'), kerja: B('memancing|mancing')},
  {id: 'dayung', nama: 'Dayung', kelompok: 'tani & laut', kunci: B('dayung'), kerja: B('mendayung')},
  {id: 'tongkat', nama: 'Tongkat', kelompok: 'tani & laut', kunci: B('tongkat|tongkat kayu|galah'), kerja: B('menggembala|bertongkat|tertatih')},
  {id: 'kapak-kayu', nama: 'Kapak penebang', kelompok: 'tani & laut', kunci: B('kapak penebang|kampak|beliung'), kerja: B('menebang|membelah kayu|mencari kayu bakar')},
  {id: 'palu', nama: 'Palu', kelompok: 'bangunan & bengkel', kunci: B('palu|martil|godam|palu hakim'), kerja: B('memalu|memaku|menempa|mengetuk palu')},
  {id: 'sekop', nama: 'Sekop', kelompok: 'bangunan & bengkel', kunci: B('sekop|skop|serok'), kerja: B('menyekop|menggali|mengaduk semen|mengaduk adukan|menimbun')},
  {id: 'gergaji', nama: 'Gergaji', kelompok: 'bangunan & bengkel', kunci: B('gergaji'), kerja: B('menggergaji|memotong kayu')},
  {id: 'kunci-inggris', nama: 'Kunci inggris', kelompok: 'bangunan & bengkel', kunci: B('kunci inggris|kunci pas|perkakas'), kerja: B('memperbaiki (mesin|motor|mobil|pipa)|membetulkan|menyervis|servis|bengkel')},
  {id: 'obeng', nama: 'Obeng', kelompok: 'bangunan & bengkel', kunci: B('obeng'), kerja: B('membongkar|merakit')},
  {id: 'kuas', nama: 'Kuas', kelompok: 'media & seni', kunci: B('kuas|kanvas'), kerja: B('melukis|mengecat|mewarnai')},
  {id: 'laptop', nama: 'Laptop', kelompok: 'kantor & sekolah', kunci: B('laptop|komputer|notebook'), kerja: B('mengetik|ngoding|memprogram|coding|bekerja di depan layar|rapat daring|rapat online')},
  {id: 'ponsel', nama: 'Ponsel', kelompok: 'kantor & sekolah', kunci: B('ponsel|hp|handphone|telepon genggam|gawai|smartphone'), kerja: B('menelepon|menelpon|ditelepon|menerima telepon|mengirim pesan|berswafoto|selfie')},
  {id: 'surat', nama: 'Surat / gulungan pesan', kelompok: 'lain-lain', kunci: B('surat|warkah|nawala|gulungan surat|gulungan pesan|pesan tertulis'), kerja: B('membawa (surat|pesan|warkah)|mengirim(kan)? (surat|pesan)|mengantar(kan)? (surat|pesan)|membaca surat|menulis surat|menerima surat')},
  {id: 'ranting', nama: 'Ranting daun (zaitun)', kelompok: 'lain-lain', kunci: B('ranting|dahan zaitun|ranting zaitun|daun zaitun')},
  {id: 'bunga', nama: 'Bunga', kelompok: 'lain-lain', kunci: B('setangkai bunga|sekuntum bunga|bunga mawar|membawa bunga|memetik bunga')},
  {id: 'kurma', nama: 'Buah kurma', kelompok: 'lain-lain', kunci: B('sebutir kurma|buah kurma|membawa kurma')},
  {id: 'cincin', nama: 'Cincin', kelompok: 'lain-lain', kunci: B('cincin')},
  {id: 'map', nama: 'Map / berkas', kelompok: 'kantor & sekolah', kunci: B('map|berkas|dokumen|laporan|proposal|arsip'), kerja: B('menandatangani|memeriksa berkas|mengurus surat|rapat')},
  {id: 'tas-kerja', nama: 'Tas kerja / koper', kelompok: 'kantor & sekolah', kunci: B('tas kerja|koper|tas jinjing|tas kantor'), kerja: B('berangkat kerja|pulang kerja|bepergian')},
  {id: 'buku', nama: 'Buku', kelompok: 'kantor & sekolah', kunci: B('buku|kitab|al-quran|alquran|lontar|catatan'), kerja: B('membaca|mengaji|belajar|mengajar|menulis')},
  {id: 'mikrofon', nama: 'Mikrofon', kelompok: 'media & seni', kunci: B('mikrofon|mic|mik'), kerja: B('bernyanyi|menyanyi|berpidato|siaran|wawancara|mewawancarai|melaporkan langsung|berorasi')},
  {id: 'kamera', nama: 'Kamera', kelompok: 'media & seni', kunci: B('kamera'), kerja: B('memotret|memfoto|merekam|syuting|mendokumentasikan')},
  {id: 'gitar', nama: 'Gitar', kelompok: 'media & seni', kunci: B('gitar|ukulele|kecapi'), kerja: B('mengamen|bermain gitar|memetik gitar')},
  {id: 'seruling', nama: 'Seruling', kelompok: 'media & seni', kunci: B('seruling|suling'), kerja: B('meniup seruling|bersuling')},
  {id: 'wajan', nama: 'Wajan & sutil', kelompok: 'rumah & dapur', kunci: B('wajan|penggorengan|sutil|spatula|panci'), kerja: B('memasak|menggoreng|menumis|masak')},
  {id: 'nampan', nama: 'Nampan', kelompok: 'rumah & dapur', kunci: B('nampan|baki'), kerja: B('menyajikan|menghidangkan|mengantar makanan|melayani tamu')},
  {id: 'sapu', nama: 'Sapu', kelompok: 'rumah & dapur', kunci: B('sapu|sapu lidi'), kerja: B('menyapu|bersih-bersih|membersihkan halaman')},
  {id: 'ember', nama: 'Ember', kelompok: 'rumah & dapur', kunci: B('ember|timba|kendi|gentong'), kerja: B('menimba|mengambil air|mengangkut air|mengepel|menyiram')},
  {id: 'gunting', nama: 'Gunting', kelompok: 'rumah & dapur', kunci: B('gunting'), kerja: B('menggunting|memotong rambut|mencukur')},
  {id: 'suntik', nama: 'Jarum suntik', kelompok: 'kesehatan', kunci: B('suntikan|jarum suntik|vaksin'), kerja: B('menyuntik|memvaksin|mengobati')},
  {id: 'payung', nama: 'Payung', kelompok: 'lain-lain', kunci: B('payung'), kerja: B('berpayung|memayungi')},
  {id: 'senter', nama: 'Senter', kelompok: 'keamanan & darurat', kunci: B('senter|lampu senter'), kerja: B('menyenter|menyorot|berpatroli malam|meronda')},
  {id: 'obor', nama: 'Obor', kelompok: 'keamanan & darurat', kunci: B('obor|suluh'), kerja: B('menerangi jalan')},
  {id: 'lentera', nama: 'Lentera', kelompok: 'keamanan & darurat', kunci: B('lentera|pelita|lampu minyak|lampion|teplok')},
  {id: 'pentungan', nama: 'Pentungan', kelompok: 'keamanan & darurat', kunci: B('pentungan|tongkat polisi|tongkat satpam'), kerja: B('berjaga|berpatroli|menertibkan')},
  {id: 'peluit', nama: 'Peluit', kelompok: 'keamanan & darurat', kunci: B('peluit|pluit'), kerja: B('meniup peluit|mengatur lalu lintas|menyemprit')},
  {id: 'selang', nama: 'Selang pemadam', kelompok: 'keamanan & darurat', kunci: B('selang|selang air'), kerja: B('memadamkan|menyemprotkan air|menyemprot')},
  {id: 'senapan', nama: 'Senapan', kelompok: 'keamanan & darurat', kunci: B('senapan|bedil|senjata api|laras panjang|pistol'), kerja: B('menembak|membidik|ditembak')},
  {id: 'bendera', nama: 'Bendera', kelompok: 'lain-lain', kunci: B('bendera|panji|umbul-umbul|merah putih'), kerja: B('mengibarkan|mengibar|upacara')},
  {id: 'tongkat-sihir', nama: 'Tongkat sihir', kelompok: 'dongeng', kunci: B('tongkat sihir|tongkat ajaib|tongkat peri'), kerja: B('menyihir|merapal mantra|mantra|menyulap|disihir')},
  {id: 'lampu-ajaib', nama: 'Lampu ajaib', kelompok: 'dongeng', kunci: B('lampu ajaib|lampu aladin|pelita ajaib'), kerja: B('menggosok lampu')},
  {id: 'cermin-ajaib', nama: 'Cermin ajaib', kelompok: 'dongeng', kunci: B('cermin ajaib|cermin'), kerja: B('bercermin')},
  {id: 'tongkat-gembala', nama: 'Tongkat gembala', kelompok: 'tani & laut', kunci: B('tongkat gembala|cemeti|pecut|cambuk'), kerja: B('menggiring|mencambuk')},
];

export const ALAT_PER_ID: Record<string, AlatKerja> = Object.fromEntries(ALAT.map((a) => [a.id, a]));

/** Alat yang paling awal disebut (kata kerja diutamakan karena berarti sedang dipakai). */
export function alatDisebut(teks: string, denganBenda = true): string | undefined {
  let terbaik: {id: string; i: number; n: number} | undefined;
  for (const a of ALAT) {
    for (const re of denganBenda ? [a.kerja, a.kunci] : [a.kerja]) {
      const m = re?.exec(teks);
      if (m && (!terbaik || m.index < terbaik.i || (m.index === terbaik.i && m[0].length > terbaik.n))) terbaik = {id: a.id, i: m.index, n: m[0].length};
    }
  }
  return terbaik?.id;
}

/** Kata umum yang berarti tokoh sedang menjalankan pekerjaannya → pegang alat bawaan profesinya. */
const BEKERJA = /\b(bekerja|kerja|bertugas|sedang bertugas|menjalankan tugas|berdinas|berjualan|melayani|memeriksa|mengajar|berpatroli|berjaga|lembur|sibuk)\b/i;
const MENGANGGUR = /\b(beristirahat|tidur|pulang|libur|makan|duduk santai)\b/i;

/**
 * Sutradara otomatis: alat apa yang digenggam tiap tokoh di adegan ini.
 * - tokoh yang sudah memegang sesuatu tidak diubah;
 * - kata kerja/benda alat di narasi → dipegang tokoh yang disebut paling dekat sebelumnya (atau tokoh pertama);
 * - kata "bekerja/bertugas/…" → tiap tokoh memegang alat bawaan profesinya.
 */
export function alatOtomatis(a: Pick<Adegan, 'narasi' | 'karakter'>, desain: Record<string, DesainKarakter>): Array<string | undefined> {
  const s = (a.narasi ?? '').toLowerCase();
  const hasil: Array<string | undefined> = a.karakter.map((k) => (k.memegang && k.memegang !== 'tidak' ? k.memegang : undefined));
  const bebas = (k: KarakterDiAdegan, i: number) => !hasil[i] && !['meditasi', 'jatuh', 'sholat', 'mengaji', 'bertasbih'].includes(k.aksi);
  const id = alatDisebut(s);
  if (id) {
    // tokoh yang namanya disebut paling dekat sebelum kata alat
    const posAlat = Math.min(...[ALAT_PER_ID[id].kerja, ALAT_PER_ID[id].kunci].map((re) => re?.exec(s)?.index ?? Infinity));
    let pilih = -1;
    let jarak = Infinity;
    a.karakter.forEach((k, i) => {
      const nama = (desain[k.id]?.nama ?? k.id).toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      for (const w of nama) {
        const p = s.lastIndexOf(w, posAlat);
        if (p >= 0 && posAlat - p < jarak && bebas(k, i)) [pilih, jarak] = [i, posAlat - p];
      }
    });
    if (pilih < 0) pilih = a.karakter.findIndex((k, i) => bebas(k, i) && desain[k.id]?.alat === id);
    if (pilih < 0) pilih = a.karakter.findIndex(bebas);
    if (pilih >= 0) hasil[pilih] = id;
  }
  // "bekerja/bertugas/…": tokoh yang disebut di anak kalimat itu memegang alat profesinya
  for (const klausa of s.split(/[,.;!?]|\b(?:sementara|sedangkan|ketika|lalu|kemudian|tetapi|namun)\b/)) {
    if (!BEKERJA.test(klausa) || MENGANGGUR.test(klausa)) continue;
    const disebut = a.karakter.map((k) => (desain[k.id]?.nama ?? k.id).toLowerCase().split(/\s+/).some((w) => w.length > 2 && klausa.includes(w)));
    a.karakter.forEach((k, i) => {
      const bawaan = desain[k.id]?.alat;
      const kena = disebut[i] || (a.karakter.length === 1 && !disebut.some(Boolean));
      if (kena && bawaan && bebas(k, i) && !hasil.includes(bawaan)) hasil[i] = bawaan;
    });
  }
  return hasil;
}
