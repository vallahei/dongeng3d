// Tipe data bersama: dipakai oleh pipeline (Node), komposisi Remotion, dan dashboard.

export const EKSPRESI = ['netral', 'senang', 'sedih', 'marah', 'terkejut', 'takut', 'tekad', 'licik', 'sakit'] as const;
export type Ekspresi = (typeof EKSPRESI)[number];

export const AKSI = [
  'diam',
  'bicara',
  'berjalan',
  'berlari',
  'menunjuk',
  'terkejut',
  'angkat-pedang',
  'menyerang',
  'siaga',
  'menunduk',
  'melompat',
  'meditasi',
  'jatuh',
  'duduk',
  'berjaga',
  'terikat',
  'berdoa',
  'melempar',
  'dilontarkan',
  'terbang',
  'tercebur',
  'memalu',
  'sholat',
  'mengaji',
  'bertasbih',
] as const;
export type Aksi = (typeof AKSI)[number];

export const GERAK_KAMERA = ['diam', 'zoom-in', 'zoom-out', 'pan-kiri', 'pan-kanan', 'naik', 'turun', 'guncang', 'zoom-guncang'] as const;
export type GerakKamera = (typeof GERAK_KAMERA)[number];

export const TRANSISI = ['potong', 'pudar', 'kilat', 'geser', 'zoom', 'gelap'] as const;
export type Transisi = (typeof TRANSISI)[number];

export const PARTIKEL = ['tidak-ada', 'debu', 'api', 'salju', 'cahaya', 'daun', 'hujan', 'kunang', 'energi'] as const;
export type Partikel = (typeof PARTIKEL)[number];

export const LATAR = ['desa', 'gua', 'hutan-bambu', 'puncak', 'istana', 'pantai', 'padang', 'candi', 'hutan-tropis', 'pegunungan', 'kota', 'sawah', 'sungai', 'pasar', 'rumah', 'kuburan', 'gurun', 'salju', 'kota-arab', 'kabah', 'istana-arab', 'perkemahan', 'kemah-gurun', 'langit', 'negeri-saba', 'istana-saba', 'istana-kaca', 'laut', 'masjid-jauh', 'masjid-dekat', 'masjid-dalam'] as const;
export type JenisLatar = (typeof LATAR)[number];

export const WAKTU = ['pagi', 'siang', 'sore', 'senja', 'malam'] as const;
export type Waktu = (typeof WAKTU)[number];

/** Keadaan cuaca adegan (digambar di atas latar apa pun). */
export const CUACA = ['cerah', 'terik', 'berawan', 'mendung', 'gerimis', 'hujan', 'badai', 'kabut'] as const;
export type Cuaca = (typeof CUACA)[number];

/** Kendaraan nyata & dongeng (digambar di remotion/efek/Kendaraan.tsx; data di shared/kendaraan.ts). */
export const KENDARAAN_ID = [
  'mobil', 'taksi', 'mobil-polisi', 'ambulans', 'angkot', 'bus', 'truk', 'pemadam', 'jip', 'tank', 'traktor',
  'motor', 'sepeda', 'becak', 'bajaj', 'delman', 'gerobak', 'kereta-api',
  'perahu', 'sampan', 'kapal', 'kapal-layar', 'speedboat', 'bahtera-nuh', 'bahtera-darat', 'bahtera-dibangun',
  'pesawat', 'helikopter', 'balon-udara', 'roket',
  'kuda', 'gajah', 'unta', 'kerbau',
  'karpet-terbang', 'naga', 'kereta-kencana', 'kereta-labu', 'sapu-terbang', 'garuda', 'kuda-bersayap', 'awan-terbang',
] as const;
export type JenisKendaraan = (typeof KENDARAAN_ID)[number];

export const PROPERTI = ['pedang-batu', 'pedang-tergeletak', 'api-unggun', 'gubuk-terbakar', 'cahaya-ilahi', 'singgasana', 'singgasana-balqis', 'payung-kebesaran', 'lapak', 'berhala-batu', 'berhala-emas', 'berhala-kayu', 'deretan-berhala', 'pohon-kurma', 'kemah', 'kemah-badui', 'batang-duduk', 'kobaran-api', 'kobaran-api-depan', 'berhala-kapak', 'berhala-hancur', 'puing-berhala', 'pelontar', 'paus', ...KENDARAAN_ID] as const;
export type JenisProperti = (typeof PROPERTI)[number];

export const TUTUP_KEPALA = [
  'tidak', 'mahkota', 'blangkon', 'caping', 'peci', 'sorban', 'helm', 'kerudung',
  // profesi modern & dongeng
  'helm-proyek', 'topi', 'baret', 'topi-dinas', 'topi-koki', 'helm-motor', 'topi-penyihir', 'topi-perawat', 'topi-lebar', 'helm-astronot', 'topi-toga',
  // Arab kuno / Timur Tengah
  'imamah', 'keffiyeh', 'cadar', 'sorban-raja',
  // panglima Islam: helm berlilit sorban (Ayyubi/Mamluk/Seljuk), sorban besar Utsmani
  'helm-sorban', 'sorban-utsmani',
] as const;
export type TutupKepala = (typeof TUTUP_KEPALA)[number];
export const PAKAIAN = ['baju', 'jubah', 'kain', 'zirah', 'kemeja', 'batik', 'jas', 'seragam', 'loreng', 'kaos', 'jaket', 'rompi', 'jas-lab', 'celemek', 'gamis', 'bisht', 'abaya'] as const;
/** Benda yang tergantung di leher/dada. */
export const GANTUNGAN = ['tidak', 'stetoskop', 'kamera', 'peluit', 'kartu'] as const;
export type JenisPakaian = (typeof PAKAIAN)[number];
export const GAYA_RAMBUT = ['acak', 'ikat', 'panjang', 'botak', 'kepang', 'sanggul', 'pendek', 'gondrong', 'keriting', 'kuncir', 'ikal', 'kepang-dua', 'cepak'] as const;
export type GayaRambut = (typeof GAYA_RAMBUT)[number];
export const JENGGOT = ['tidak', 'tipis', 'pendek', 'lebat', 'runcing', 'panjang'] as const;
export const KUMIS = ['tidak', 'tipis', 'tebal', 'melintang'] as const;

/** Desain karakter bersendi (disimpan di pustaka/karakter/*.json). */
export interface DesainKarakter {
  id: string;
  nama: string;
  deskripsi?: string;
  kulit: string;
  rambut: string;
  gayaRambut: GayaRambut;
  jenggot?: (typeof JENGGOT)[number];
  kumis?: (typeof KUMIS)[number];
  baju: string;
  bajuAksen: string;
  celana: string;
  sepatu: string;
  sabuk: string;
  ikatKepala?: string; // warna, kosong = tidak ada
  tutupKepala?: TutupKepala; // mahkota, blangkon, caping, dll.
  warnaTutup?: string; // warna tutup kepala (bawaan: emas / gelap)
  pakaian?: JenisPakaian; // bawaan 'baju'
  kalung?: string; // warna kalung/perhiasan, kosong = tidak ada
  selendang?: string; // warna selendang/sampur, kosong = tidak ada
  senjata?: string; // senjata adat bawaan tokoh (id di shared/senjata.ts)
  pinggang?: string; // senjata bersarung yang tersandang di pinggang (id di shared/senjata.ts)
  /** Tokoh yang tidak boleh digambar wujudnya (nabi, rasul, malaikat): tampil sebagai cahaya. */
  cahaya?: boolean;
  /** Tubuh digambar, tetapi wajah ditutup sinar bertuliskan teks Arab ini (mis. "نبي"); kosong = wajah biasa. */
  wajahCahaya?: string;
  adat?: string; // suku/budaya tokoh (id di shared/senjata.ts)
  topeng?: boolean; // penutup wajah bawah (bandit)
  tambalan?: boolean; // baju bertambal (miskin)
  mata: string;
  tinggi?: number; // skala relatif, 1 = normal
  tembus?: boolean; // roh/hantu: semi transparan & bercahaya
  suara?: string; // voice_id ElevenLabs bawaan untuk dialog
  profilSuara?: string; // gambaran suara dari naskah ("berat, berwibawa") — dipakai memilih voice otomatis
  jubahBesar?: string; // warna jubah kebesaran (raja/pangeran/ratu); '' = tanpa jubah
  profesi?: string; // id profesi (shared/profesi.ts): polisi, dokter, kuli-bangunan, …
  dasi?: string; // warna dasi
  lencana?: string; // warna lencana/emblem di dada
  kacamata?: string; // warna bingkai kacamata
  gantungan?: (typeof GANTUNGAN)[number]; // stetoskop, kamera, peluit, kartu identitas
  reflektif?: boolean; // garis pemantul cahaya (pemadam, petugas jalan)
  alat?: string; // alat kerja bawaan (id di shared/alat.ts) — dipegang otomatis saat bekerja
  /** Wujud tokoh selain manusia: 'burung' digambar sebagai burung (bisa terbang & membawa benda di paruh). */
  wujud?: 'burung';
  jenisBurung?: JenisBurung;
}

export const JENIS_BURUNG = ['hudhud', 'merpati', 'gagak', 'elang', 'nuri'] as const;
export type JenisBurung = (typeof JENIS_BURUNG)[number];

export interface KarakterDiAdegan {
  id: string;
  x: number; // 0..1 posisi horizontal
  y?: number; // 0..1 posisi kaki (bawaan 0.86)
  skala?: number; // bawaan 1
  ekspresi: Ekspresi;
  aksi: Aksi;
  menghadap?: 'kanan' | 'kiri' | 'depan' | 'belakang';
  memegang?: string; // 'tidak', 'pedang', id senjata adat (shared/senjata.ts) atau id alat kerja (shared/alat.ts)
  /** Menaiki kendaraan / tunggangan (id di shared/kendaraan.ts). */
  naik?: string;
  bicara?: boolean; // gerak mulut mengikuti audio adegan
  masuk?: 'kiri' | 'kanan' | 'tidak'; // berjalan masuk dari tepi
  /** Posisi duduk: di singgasana (digambar otomatis di belakang tokoh), di kursi biasa, atau bersila di lantai. */
  duduk?: 'singgasana' | 'kursi' | 'lantai' | 'berdiri'; // 'berdiri' = paksa berdiri (sutradara otomatis tidak mendudukkannya)
  /** Posisi/ukuran diatur sendiri oleh user (slider atau diseret di layar) → sutradara otomatis tidak memindahkannya. */
  posisiManual?: boolean;
}

/** Peran figuran (pemeran latar): digambar otomatis lebih kecil di belakang tokoh utama. */
export const PERAN_FIGURAN = ['pengawal', 'dayang', 'pasukan', 'pejabat', 'warga', 'pedagang', 'petani', 'santri', 'penonton', 'perkemah', 'penyulut'] as const;
export type PeranFiguran = (typeof PERAN_FIGURAN)[number];

export interface FiguranDiAdegan {
  peran: PeranFiguran;
  jumlah?: number; // bawaan sesuai peran
  /** Atur posisi kelompok figuran ini (diisi dari Editor Adegan → Panggung). */
  geserX?: number; // geser kiri(-)/kanan(+), satuan lebar layar
  geserY?: number; // mundur(-)/maju(+), satuan tinggi layar
  renggang?: number; // jarak antar-orang: <1 rapat, >1 renggang (bawaan 1)
  hadap?: 'kanan' | 'kiri'; // paksa arah hadap (kosong = otomatis)
}

export interface PropertiDiAdegan {
  jenis: JenisProperti;
  x: number;
  y?: number; // 0..1 posisi alas (bawaan 0.8)
  skala?: number; // bawaan 1
  balik?: boolean; // cerminkan (hadap kiri)
  depan?: boolean; // digambar di depan tokoh
}

export interface SfxAdegan {
  prompt: string; // deskripsi bahasa Inggris untuk ElevenLabs Sound Effects
  pada?: number; // detik dari awal adegan
  durasi?: number; // detik (0.5–22), kosong = otomatis
  volume?: number; // 0..1
  file?: string; // diisi pipeline: sfx/xxx.mp3
}

export interface KataWaktu {
  teks: string;
  mulai: number; // detik relatif terhadap awal audio adegan
  akhir: number;
}

export interface SuaraAdegan {
  file?: string; // relatif terhadap folder proyek, mis. suara/adegan-01.mp3
  durasi: number; // detik
  hash: string; // hash teks+voice+setelan → untuk tahu kapan perlu generate ulang
  kata: KataWaktu[];
  perkiraan?: boolean; // true = belum ada audio asli (mode pratinjau tanpa suara)
}

/** Ayat Al-Qur'an yang dilantunkan pada adegan (murattal qari asli menggantikan narasi TTS). */
export interface AyatAdegan {
  surah: number; // 1..114
  ayat: number;
  arab?: string; // teks Arab (rasm Utsmani)
  terjemah?: string; // terjemahan Indonesia (Kemenag)
}

export interface Adegan {
  id: string;
  /** Diisi = adegan ini melantunkan ayat Al-Qur'an (bukan narasi TTS). */
  ayat?: AyatAdegan;
  narasi: string;
  pembicara: string; // 'narator' atau id karakter
  voiceId?: string; // override voice untuk adegan ini
  /** Emosi cara bicara (marah, sedih, berbisik, …) → ekspresi wajah & nada suara ElevenLabs. */
  emosi?: string;
  latar: JenisLatar;
  waktu: Waktu;
  cuaca?: Cuaca; // default 'cerah'
  karakter: KarakterDiAdegan[];
  properti?: PropertiDiAdegan[];
  /** Pemeran latar (pengawal, dayang, pasukan, warga, ...). Kosong/tidak diisi = sutradara otomatis memilih dari naskah; [] = tanpa figuran. */
  figuran?: FiguranDiAdegan[];
  /** true = figuran diatur sendiri di Editor Adegan; sutradara kisah otomatis tidak mengubahnya. */
  figuranManual?: boolean;
  /** false = jangan tambahkan figuran/singgasana otomatis untuk adegan ini. */
  sutradaraOtomatis?: boolean;
  /** Ukuran isi panggung (bawaan 1): figuran, singgasana/kursi, dan latar belakang (perbesar = tampak lebih dekat). */
  skalaFiguran?: number;
  /** Benda di adegan (figuran satu-satu, benda latar seperti rumah/pohon/kemah, properti otomatis) yang dipindah/diperbesar/dihapus
   *  langsung di layar pratinjau. Kunci = data-pilih benda; dx/dy dalam satuan gambar (px kanvas lokal). */
  atur?: Record<string, AturBenda>;
  skalaSinggasana?: number;
  skalaLatar?: number;
  kamera: {gerak: GerakKamera; kekuatan?: number};
  transisi: Transisi;
  partikel: Partikel;
  sfx?: SfxAdegan[];
  durasiTambahan?: number; // detik ekstra setelah narasi selesai
  suara?: SuaraAdegan;
}

export interface GayaSubtitle {
  font: string;
  ukuran: number; // px pada kanvas 1080 lebar
  warna: string;
  warnaSorot: string;
  warnaGaris: string;
  posisiY: number; // 0..1 dari atas
  sorotKata: boolean;
  kataPerBaris: number;
  hurufBesar: boolean;
}

/** Cara menghaluskan gerak saat render final. */
export type ModeGerak = 'standar' | 'halus' | 'sinematik' | 'ai';
export const MODE_GERAK: readonly ModeGerak[] = ['standar', 'halus', 'sinematik', 'ai'];

export interface Storyboard {
  versi: 1;
  judul: string;
  ide: string;
  gaya: string; // id preset
  fps: number;
  /** Penghalus gerak saat render final (bawaan 'sinematik' = 60 fps + motion blur). */
  gerak?: ModeGerak;
  lebar: number;
  tinggi: number;
  bahasa: string;
  model: string; // model TTS ElevenLabs
  voiceNarator: string;
  setelanSuara: {stability: number; similarity_boost: number; style: number; speed: number};
  karakter: string[]; // id desain karakter (pustaka)
  subtitle: GayaSubtitle;
  musik: {file?: string; volume: number; ducking: number; gaya?: string /* id di shared/musik.ts, kosong = otomatis */; dibuat?: string /* gaya yang dipakai untuk latar.mp3 */; hookDibuat?: string /* suasana musik/hook.mp3 */};
  thumbnail: {adegan: number; teks?: string};
  /** Teks layar pemikat di 3 detik pertama (kosong = hanya judul, seperti proyek lama). */
  hook?: string;
  /** Qari untuk adegan ayat Al-Qur'an (id folder everyayah.com, lihat shared/quran.ts). */
  qari?: string;
  adegan: Adegan[];
}

/** Props yang dikirim ke komposisi Remotion (hasil siapkanProps). */
export type PropsVideo = {
  storyboard: Storyboard;
  desain: Record<string, DesainKarakter>;
  baseUrl: string; // prefix URL untuk berkas proyek
  adegan: Array<{
    id: string;
    mulaiFrame: number;
    durasiFrame: number;
    offsetAudioFrame: number;
    audioSrc?: string;
    amplitudo: number[]; // per frame (relatif awal audio), 0..1
    kata: KataWaktu[];
    sfx: Array<{src: string; mulaiFrame: number; volume: number}>;
    ayat?: {arab: string; terjemah: string; label: string};
  }>;
  musikSrc?: string;
  musikGain: number[]; // per frame seluruh video (sudah termasuk ducking)
  hookSrc?: string; // hentakan suara pembuka (musik/hook.mp3)
  totalFrame: number;
};

export interface AturBenda {
  dx?: number;
  dy?: number;
  /** pengali ukuran (bawaan 1) */
  s?: number;
  hapus?: boolean;
}
