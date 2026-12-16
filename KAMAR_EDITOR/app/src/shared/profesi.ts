// Pakaian & perlengkapan per profesi: kantoran, PNS, TNI, POLRI, satpam, dokter, perawat, guru, pelajar,
// kuli bangunan, petani, nelayan, koki, sopir/ojol, pilot, pemadam, montir, wartawan, penyihir, dst.
// Dipakai rancangKarakter (setelah arketipe) — profesi yang disebut di peran/deskripsi tokoh menentukan
// seragam, tutup kepala, aksesori, dan alat kerja bawaannya.
import type {DesainKarakter} from './tipe';

export interface KonteksProfesi {
  perempuan: boolean;
  tua: boolean;
  anak: boolean;
  r: () => number;
  /** teks peran/deskripsi tokoh (untuk varian: polisi lalu lintas, office boy, …) */
  teks: string;
}

export interface Profesi {
  id: string;
  nama: string;
  kelompok: 'kantor & pemerintahan' | 'keamanan & militer' | 'kesehatan' | 'pendidikan' | 'lapangan & bangunan' | 'tani, laut & pasar' | 'transportasi' | 'jasa & seni' | 'dongeng';
  kunci: RegExp;
  /** ringkasan busana untuk panduan */
  busana: string;
  terap: (d: DesainKarakter, k: KonteksProfesi) => void;
}

const B = (s: string) => new RegExp(`\\b(${s})\\b`, 'i');
const pilih = <T,>(xs: readonly T[], r: () => number): T => xs[Math.floor(r() * xs.length) % xs.length];
const CELANA_GELAP = ['#1e1e22', '#2a2f3a', '#3a3a3e', '#2a3242'];
const SEPATU_HITAM = '#141416';

/** Lepas atribut kerajaan/tradisional agar busana profesi tidak bercampur mahkota & selendang. */
function polos(d: DesainKarakter) {
  for (const k of ['kalung', 'selendang', 'ikatKepala', 'tambalan', 'jubahBesar', 'topeng'] as const) delete d[k];
  d.jubahBesar = '';
  delete d.tutupKepala;
  delete d.warnaTutup;
  if (d.gayaRambut === 'acak' || d.gayaRambut === 'ikat') d.gayaRambut = 'pendek';
}

const kerudungOpsional = (d: DesainKarakter, k: KonteksProfesi, warna: string) => {
  if (k.perempuan && k.r() < 0.45) Object.assign(d, {tutupKepala: 'kerudung', warnaTutup: warna});
};

export const PROFESI: Profesi[] = [
  // ───── keamanan & militer ─────
  {
    id: 'tni', nama: 'TNI / tentara', kelompok: 'keamanan & militer', busana: 'seragam loreng hijau, baret, sepatu bot, senapan',
    kunci: B('tni|abri|kopassus|kostrad|marinir|paskhas|tentara nasional|prajurit tni|sersan|kopral|letnan|kapten tni|mayor tni|kolonel|brigjen|tentara modern|loreng|angkatan darat|angkatan laut|angkatan udara|komando'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'loreng', baju: '#5a6b3a', bajuAksen: '#2a3a1a', celana: '#4a5530', sepatu: SEPATU_HITAM, sabuk: '#2a2a2a', tutupKepala: 'baret', warnaTutup: pilih(['#7a1f2b', '#2d5a2a', '#1a2a5a'], k.r), lencana: '#f2c14e', alat: 'senapan', gayaRambut: 'pendek'});
    },
  },
  {
    id: 'polisi', nama: 'POLRI / polisi', kelompok: 'keamanan & militer', busana: 'seragam cokelat, topi dinas, lencana, pentungan/peluit',
    kunci: B('polri|polisi|polwan|brimob|bripka|brigadir|aiptu|kapolsek|kapolres|kapolda|reserse|detektif|penyidik|sabhara|polantas|polisi lalu lintas'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'seragam', baju: '#6b4a2e', bajuAksen: '#2a2a2a', celana: '#3a2a1e', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', tutupKepala: 'topi-dinas', warnaTutup: '#4a3220', lencana: '#f2c14e', gantungan: 'peluit', alat: 'pentungan', gayaRambut: k.perempuan ? 'sanggul' : 'pendek'});
      if (/lalu lintas|polantas/i.test(k.teks)) d.reflektif = true;
    },
  },
  {
    id: 'satpam', nama: 'Satpam / hansip', kelompok: 'keamanan & militer', busana: 'seragam biru dongker/krem, topi dinas, pentungan, senter',
    kunci: B('satpam|security|sekuriti|penjaga keamanan|hansip|linmas|penjaga malam|petugas keamanan|peronda|ronda'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'seragam', baju: '#1f2f5a', bajuAksen: '#f2c14e', celana: '#1a1f2e', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', tutupKepala: 'topi-dinas', warnaTutup: '#1a2550', lencana: '#c0c6cc', alat: 'pentungan', gantungan: 'peluit'});
    },
  },
  {
    id: 'pemadam', nama: 'Pemadam kebakaran', kelompok: 'keamanan & militer', busana: 'jaket tebal bergaris pemantul, helm kuning, selang',
    kunci: B('pemadam kebakaran|pemadam|damkar|petugas pemadam|regu pemadam|firefighter'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'jaket', baju: '#2a3a5a', bajuAksen: '#e8c547', celana: '#2a3a5a', sepatu: SEPATU_HITAM, tutupKepala: 'helm-proyek', warnaTutup: '#e8c547', reflektif: true, alat: 'selang'});
    },
  },
  {
    id: 'tim-sar', nama: 'Tim SAR / relawan', kelompok: 'keamanan & militer', busana: 'kaos & rompi oranye, helm, senter',
    kunci: B('tim sar|basarnas|relawan bencana|regu penolong'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'rompi', baju: '#2a2a2e', bajuAksen: '#e86a1a', celana: '#2a2f3a', sepatu: SEPATU_HITAM, tutupKepala: 'helm-proyek', warnaTutup: '#e86a1a', alat: 'senter'});
    },
  },
  // ───── kantor & pemerintahan ─────
  {
    id: 'pejabat', nama: 'Pejabat / direktur / bos', kelompok: 'kantor & pemerintahan', busana: 'jas, kemeja putih, dasi, tas kerja',
    kunci: B('direktur|ceo|bos besar|presiden direktur|manajer|manager|pengusaha|konglomerat|bankir|eksekutif|anggota dewan|dpr|menteri modern|wali kota|walikota|gubernur|presiden'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'jas', baju: pilih(['#1e1e22', '#1a2550', '#3a3a42', '#2a2f3a'], k.r), bajuAksen: '#c0392b', celana: d.baju, sepatu: SEPATU_HITAM, dasi: pilih(['#c0392b', '#1f4a8a', '#7a1f2b', '#2d6a4f'], k.r), alat: 'tas-kerja', gayaRambut: k.perempuan ? 'sanggul' : 'pendek'});
      d.celana = d.baju;
      if (!k.perempuan && k.r() < 0.4) Object.assign(d, {tutupKepala: 'peci', warnaTutup: '#1e1e22'});
      if (k.tua) d.kacamata = '#2a2a2e';
    },
  },
  {
    id: 'kantoran', nama: 'Karyawan kantoran', kelompok: 'kantor & pemerintahan', busana: 'kemeja rapi, dasi, celana bahan, laptop/map',
    kunci: B('karyawan|pegawai kantor|pegawai swasta|kantoran|orang kantoran|staf|staff|sekretaris|akuntan|kasir bank|teller|marketing|sales|admin|resepsionis|pekerja kantor|budak korporat|office boy|ob'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: pilih(['#f4f4f0', '#a8c8e8', '#e8e8f0', '#c8d8e8', '#f0e0e8'], k.r), celana: pilih(CELANA_GELAP, k.r), sepatu: SEPATU_HITAM, sabuk: '#1e1e22', alat: pilih(['laptop', 'map', 'tas-kerja'] as const, k.r), gantungan: 'kartu'});
      if (!k.perempuan) d.dasi = pilih(['#1f4a8a', '#7a1f2b', '#2a2a2e', '#2d6a4f'], k.r);
      if (/office boy|\bob\b/i.test(k.teks)) Object.assign(d, {dasi: undefined, alat: 'nampan'});
      kerudungOpsional(d, k, pilih(['#a07a8a', '#4a6a8a', '#e8dcc0'], k.r));
      if (k.r() < 0.3) d.kacamata = '#2a2a2e';
    },
  },
  {
    id: 'pns', nama: 'PNS / ASN', kelompok: 'kantor & pemerintahan', busana: 'seragam khaki, lencana Korpri, peci, map',
    kunci: B('pns|asn|aparatur sipil|pegawai negeri|abdi negara|lurah|camat|kepala desa|kades|perangkat desa|sekdes|pak rt|pak rw|ketua rt|ketua rw|honorer|pegawai kelurahan|pegawai pemda'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'seragam', baju: '#b8a47a', bajuAksen: '#8a7a52', celana: '#5a4a32', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', lencana: '#2f6ab0', alat: 'map', gantungan: 'kartu'});
      if (!k.perempuan && k.r() < 0.6) Object.assign(d, {tutupKepala: 'peci', warnaTutup: '#1e1e22'});
      kerudungOpsional(d, k, '#8a7a52');
    },
  },
  {
    id: 'hakim', nama: 'Hakim / jaksa / pengacara', kelompok: 'kantor & pemerintahan', busana: 'toga hitam, kemeja putih, palu',
    kunci: B('hakim|jaksa|pengacara|advokat|notaris|penuntut umum|panitera'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'jas', baju: '#1e1e22', bajuAksen: '#d62a2a', celana: '#1e1e22', sepatu: SEPATU_HITAM, dasi: '#f2f2ee', alat: /hakim/i.test(k.teks) ? 'palu' : 'map', kacamata: k.r() < 0.5 ? '#2a2a2e' : undefined});
    },
  },
  // ───── kesehatan ─────
  {
    id: 'dokter', nama: 'Dokter', kelompok: 'kesehatan', busana: 'jas putih dokter, stetoskop, kemeja biru',
    kunci: B('dokter|dokter gigi|dokter hewan|spesialis|ahli bedah|psikiater|apoteker'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'jas-lab', baju: '#fbfbf8', bajuAksen: pilih(['#7ab0e0', '#a8d8c8', '#e8e8f0'], k.r), celana: pilih(CELANA_GELAP, k.r), sepatu: SEPATU_HITAM, gantungan: 'stetoskop', alat: 'suntik'});
      if (k.r() < 0.4) d.kacamata = '#2a2a2e';
      kerudungOpsional(d, k, '#fbfbf8');
    },
  },
  {
    id: 'perawat', nama: 'Perawat / bidan', kelompok: 'kesehatan', busana: 'seragam putih/biru muda, topi perawat',
    kunci: B('perawat|suster|bidan|mantri|nakes|tenaga kesehatan|petugas puskesmas'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'seragam', baju: pilih(['#f4f4f0', '#a8d0e8'], k.r), bajuAksen: '#f4f4f0', celana: '#f4f4f0', sepatu: '#f2f2ee', sabuk: '#d8d8d4', gantungan: 'kartu', alat: 'suntik'});
      if (k.perempuan && k.r() < 0.5) Object.assign(d, {tutupKepala: 'kerudung', warnaTutup: '#f4f4f0'});
      else Object.assign(d, {tutupKepala: 'topi-perawat'});
    },
  },
  // ───── pendidikan ─────
  {
    id: 'guru', nama: 'Guru / dosen', kelompok: 'pendidikan', busana: 'kemeja batik/rapi, kacamata, buku',
    kunci: B('dosen|pengajar|guru (sekolah|kelas|sd|smp|sma|smk|honorer|matematika|bahasa|agama|olahraga|bk|ngaji)|wali kelas|(pak|bu|ibu|bapak) guru|kepala sekolah|profesor|rektor'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: pilih(['batik', 'kemeja'] as const, k.r), baju: pilih(['#7a4a2a', '#2f5a7a', '#5a3a6a', '#f4f4f0'], k.r), bajuAksen: pilih(['#e0b245', '#f2ead8', '#c97b2a'], k.r), celana: pilih(CELANA_GELAP, k.r), sepatu: SEPATU_HITAM, sabuk: '#1e1e22', alat: 'buku'});
      if (k.tua || k.r() < 0.45) d.kacamata = '#4a3a2a';
      kerudungOpsional(d, k, pilih(['#5a3a6a', '#2f5a7a', '#e8dcc0'], k.r));
      if (/profesor|rektor|wisuda/i.test(k.teks)) Object.assign(d, {tutupKepala: 'topi-toga'});
    },
  },
  {
    id: 'pelajar-sd', nama: 'Murid SD', kelompok: 'pendidikan', busana: 'kemeja putih, celana/rok merah, topi merah, dasi merah',
    kunci: B('murid sd|siswa sd|siswi sd|anak sd|sekolah dasar|kelas (1|2|3|4|5|6|satu|dua|tiga|empat|lima|enam) sd'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: '#f8f8f4', celana: '#c0302a', dasi: '#c0302a', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', tutupKepala: 'topi', warnaTutup: '#c0302a', bajuAksen: '#f8f8f4', alat: 'buku', tinggi: 0.78});
    },
  },
  {
    id: 'pelajar-smp', nama: 'Siswa SMP', kelompok: 'pendidikan', busana: 'kemeja putih, celana/rok biru dongker, dasi biru',
    kunci: B('smp|siswa smp|siswi smp|anak smp|sekolah menengah pertama'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: '#f8f8f4', celana: '#1a2550', dasi: '#1a2550', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', alat: 'buku', tinggi: 0.86});
      kerudungOpsional(d, k, '#f8f8f4');
    },
  },
  {
    id: 'pelajar-sma', nama: 'Siswa SMA / pelajar', kelompok: 'pendidikan', busana: 'kemeja putih, celana/rok abu-abu, dasi abu',
    kunci: B('sma|smk|siswa|siswi|pelajar|anak sekolah|murid sekolah|osis|anak sma'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: '#f8f8f4', celana: '#7a7f86', dasi: '#7a7f86', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', alat: 'buku', tinggi: 0.94});
      kerudungOpsional(d, k, '#f8f8f4');
    },
  },
  {
    id: 'mahasiswa', nama: 'Mahasiswa', kelompok: 'pendidikan', busana: 'jaket almamater / kaos, ransel, laptop',
    kunci: B('mahasiswa|mahasiswi|anak kuliah|kuliah|wisudawan|sarjana'),
    terap: (d, k) => {
      polos(d);
      const almamater = k.r() < 0.5;
      Object.assign(d, {pakaian: almamater ? 'jaket' : 'kaos', baju: almamater ? pilih(['#1f3a7a', '#e8c547', '#7a1f2b', '#2d6a4f'], k.r) : pilih(['#3a3a42', '#c0392b', '#2f5a9a', '#f4f4f0'], k.r), bajuAksen: '#f2c14e', celana: pilih(['#2a3a5a', '#3a3a42'], k.r), sepatu: '#f2f2ee', alat: 'laptop'});
      if (/wisuda|sarjana/i.test(k.teks)) Object.assign(d, {pakaian: 'jas', baju: '#1e1e22', tutupKepala: 'topi-toga'});
      kerudungOpsional(d, k, pilih(['#a07a8a', '#4a6a8a', '#1e1e22'], k.r));
    },
  },
  // ───── lapangan & bangunan ─────
  {
    id: 'kuli-bangunan', nama: 'Kuli / tukang bangunan', kelompok: 'lapangan & bangunan', busana: 'kaos, rompi oranye, helm proyek kuning, sekop/palu',
    kunci: B('kuli|kuli bangunan|tukang bangunan|buruh bangunan|pekerja proyek|tukang batu|tukang semen|kuli panggul|kuli angkut|buruh pelabuhan|pekerja konstruksi'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'rompi', baju: pilih(['#5a6068', '#2f5a9a', '#8a2a2a', '#3a3a42'], k.r), bajuAksen: '#e86a1a', celana: pilih(['#2a3a5a', '#3a3a3e'], k.r), sepatu: '#3a2618', tutupKepala: 'helm-proyek', warnaTutup: '#f2c14e', alat: pilih(['sekop', 'palu'] as const, k.r), jenggot: k.perempuan ? 'tidak' : k.r() < 0.5 ? 'tipis' : d.jenggot});
    },
  },
  {
    id: 'mandor', nama: 'Mandor / insinyur / arsitek', kelompok: 'lapangan & bangunan', busana: 'kemeja, helm proyek putih, map gambar',
    kunci: B('mandor|insinyur|engineer|arsitek|pengawas proyek|kontraktor|teknik sipil'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: pilih(['#a8c8e8', '#f4f4f0', '#c8b48a'], k.r), celana: pilih(CELANA_GELAP, k.r), sepatu: '#3a2618', sabuk: '#1e1e22', tutupKepala: 'helm-proyek', warnaTutup: '#f8f8f4', reflektif: false, alat: 'map', gantungan: 'kartu'});
    },
  },
  {
    id: 'montir', nama: 'Montir / mekanik', kelompok: 'lapangan & bangunan', busana: 'wearpack biru, topi, kunci inggris',
    kunci: B('montir|mekanik|teknisi|tukang servis|tukang bengkel|bengkel|tukang las|tukang listrik|tukang ledeng'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'seragam', baju: '#2a4a7a', bajuAksen: '#e86a1a', celana: '#2a4a7a', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', tutupKepala: k.r() < 0.5 ? 'topi' : undefined, warnaTutup: '#e86a1a', alat: pilih(['kunci-inggris', 'obeng'] as const, k.r)});
    },
  },
  {
    id: 'tukang-kayu', nama: 'Tukang kayu', kelompok: 'lapangan & bangunan', busana: 'kaos, celemek kulit, gergaji/palu',
    kunci: B('tukang kayu|undagi|pengrajin kayu|pemahat|tukang mebel|penebang kayu|penebang|pencari kayu'),
    terap: (d, k) => {
      polos(d);
      const tebang = /penebang|pencari kayu/i.test(k.teks);
      Object.assign(d, {pakaian: tebang ? 'baju' : 'celemek', baju: pilih(['#6b7a4a', '#8a6a4a', '#5a6068'], k.r), bajuAksen: '#8a5a32', celana: '#3a2a1a', alat: tebang ? 'kapak-kayu' : pilih(['gergaji', 'palu'] as const, k.r)});
    },
  },
  {
    id: 'petugas-kebersihan', nama: 'Petugas kebersihan / tukang sapu', kelompok: 'lapangan & bangunan', busana: 'rompi oranye bergaris, topi, sapu',
    kunci: B('tukang sapu|petugas kebersihan|penyapu jalan|pasukan oranye|cleaning service|pemulung|tukang sampah|petugas sampah'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'rompi', baju: '#e86a1a', bajuAksen: '#e86a1a', celana: '#e86a1a', sepatu: SEPATU_HITAM, tutupKepala: 'topi', warnaTutup: '#e86a1a', alat: 'sapu'});
    },
  },
  // ───── tani, laut & pasar ─────
  {
    id: 'petani', nama: 'Petani', kelompok: 'tani, laut & pasar', busana: 'caping, baju lusuh, celana digulung, cangkul/sabit',
    kunci: B('petani|pak tani|buruh tani|peladang|penggarap sawah|pekebun|tukang kebun'),
    terap: (d, k) => {
      Object.assign(d, {tutupKepala: 'caping', warnaTutup: '#d9b46a', alat: pilih(['cangkul', 'sabit', 'cangkul'] as const, k.r)});
      if (/kebun|tukang kebun/i.test(k.teks)) d.alat = 'sabit';
    },
  },
  {
    id: 'peternak', nama: 'Peternak / penggembala', kelompok: 'tani, laut & pasar', busana: 'topi lebar, tongkat gembala',
    kunci: B('peternak|penggembala|gembala|koboi|cowboy|pengembala'),
    terap: (d, k) => Object.assign(d, /koboi|cowboy|peternak/i.test(k.teks) ? {tutupKepala: 'topi-lebar', warnaTutup: '#8a5a32', alat: 'tongkat-gembala'} : {tutupKepala: 'caping', warnaTutup: '#d9b46a', alat: 'tongkat-gembala'}),
  },
  {
    id: 'nelayan', nama: 'Nelayan', kelompok: 'tani, laut & pasar', busana: 'caping/topi, kaos, jala/pancing',
    kunci: B('nelayan|pemancing|penjala|anak laut|pelaut|awak kapal'),
    terap: (d, k) => {
      Object.assign(d, {tutupKepala: k.r() < 0.6 ? 'caping' : 'topi', warnaTutup: '#c9a45a', alat: pilih(['jala', 'pancing'] as const, k.r)});
      if (/pemancing/i.test(k.teks)) d.alat = 'pancing';
    },
  },
  {
    id: 'pedagang', nama: 'Pedagang / penjual', kelompok: 'tani, laut & pasar', busana: 'kaos, celemek, keranjang/pikulan',
    kunci: B('pedagang kaki lima|pkl|penjual|tukang bakso|tukang sayur|tukang jamu|mbok jamu|tukang roti|tukang es|tukang gorengan|penjaja|pedagang asongan|pedagang keliling|pemilik warung|tukang parkir|juru parkir'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'celemek', baju: pilih(['#c0623a', '#3a7a5a', '#4a6a9a', '#f4f4f0'], k.r), bajuAksen: pilih(['#2f5a9a', '#2d6a4f', '#8a2a2a'], k.r), celana: pilih(CELANA_GELAP, k.r), alat: pilih(['keranjang', 'pikulan'] as const, k.r)});
      if (/parkir/i.test(k.teks)) Object.assign(d, {pakaian: 'rompi', bajuAksen: '#e86a1a', alat: 'peluit', tutupKepala: 'topi', warnaTutup: '#e86a1a'});
      if (/jamu/i.test(k.teks)) Object.assign(d, {pakaian: 'kain', alat: 'keranjang'});
      kerudungOpsional(d, k, pilih(['#d07a9a', '#5a8aa0', '#e0c070'], k.r));
    },
  },
  {
    id: 'koki', nama: 'Koki / juru masak', kelompok: 'tani, laut & pasar', busana: 'baju koki putih, topi koki, celemek, wajan',
    kunci: B('koki|chef|juru masak|tukang masak|pemasak|pembuat roti|baker'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'celemek', baju: '#fbfbf8', bajuAksen: '#2a2a2e', celana: '#2a2a2e', sepatu: SEPATU_HITAM, tutupKepala: 'topi-koki', alat: 'wajan'});
    },
  },
  {
    id: 'pelayan', nama: 'Pelayan / pramusaji', kelompok: 'tani, laut & pasar', busana: 'kemeja putih, rompi/celemek hitam, nampan',
    kunci: B('pelayan restoran|pramusaji|waiter|waitress|barista|pelayan kafe|pelayan warung'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'kemeja', baju: '#fbfbf8', celana: '#1e1e22', dasi: '#1e1e22', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', alat: 'nampan'});
    },
  },
  // ───── transportasi ─────
  {
    id: 'ojol', nama: 'Ojek / ojol / kurir', kelompok: 'transportasi', busana: 'jaket hijau, helm motor, ponsel',
    kunci: B('ojol|ojek|ojek online|tukang ojek|kurir|driver ojol|pengantar paket|abang ojol|pengemudi ojek'),
    terap: (d, k) => {
      polos(d);
      const w = pilih(['#1f9a4a', '#1f9a4a', '#e86a1a', '#d62a2a'], k.r);
      Object.assign(d, {pakaian: 'jaket', baju: w, bajuAksen: '#f2f2ee', celana: '#2a3a5a', sepatu: SEPATU_HITAM, tutupKepala: 'helm-motor', warnaTutup: w, alat: 'ponsel'});
    },
  },
  {
    id: 'sopir', nama: 'Sopir / supir', kelompok: 'transportasi', busana: 'kemeja/kaos, topi, kunci mobil',
    kunci: B('sopir|supir|pengemudi|driver|sopir angkot|sopir bus|sopir truk|sopir taksi|masinis|kenek|kondektur|tukang becak|penarik becak|kusir'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: pilih(['kemeja', 'kaos'] as const, k.r), baju: pilih(['#4a6a9a', '#f4f4f0', '#8a6a4a', '#3a7a5a'], k.r), celana: pilih(CELANA_GELAP, k.r), sepatu: '#3a2618', sabuk: '#1e1e22', tutupKepala: k.r() < 0.5 ? 'topi' : undefined, warnaTutup: '#2a3a5a'});
      if (/kusir|becak/i.test(k.teks)) Object.assign(d, {pakaian: 'baju', tutupKepala: 'caping', warnaTutup: '#d9b46a'});
    },
  },
  {
    id: 'pilot', nama: 'Pilot / pramugari', kelompok: 'transportasi', busana: 'seragam putih, dasi hitam, topi dinas, tanda pangkat emas',
    kunci: B('pilot|kopilot|pramugari|pramugara|kapten pesawat|awak kabin|nakhoda kapal modern'),
    terap: (d, k) => {
      polos(d);
      if (/pramugari|pramugara|awak kabin/i.test(k.teks)) Object.assign(d, {pakaian: 'jas', baju: '#1a2f5a', bajuAksen: '#d62a2a', celana: '#1a2f5a', sepatu: SEPATU_HITAM, selendang: '#d62a2a', dasi: k.perempuan ? undefined : '#d62a2a', gayaRambut: k.perempuan ? 'sanggul' : 'pendek'});
      else Object.assign(d, {pakaian: 'seragam', baju: '#fbfbf8', bajuAksen: '#e0b245', celana: '#1a2550', sepatu: SEPATU_HITAM, sabuk: '#1e1e22', dasi: '#1e1e22', tutupKepala: 'topi-dinas', warnaTutup: '#1a2550', lencana: '#e0b245', kacamata: k.r() < 0.3 ? '#2a2a2e' : undefined});
    },
  },
  {
    id: 'astronot', nama: 'Astronot', kelompok: 'transportasi', busana: 'baju antariksa putih, helm kaca',
    kunci: B('astronot|antariksawan|kosmonot|penjelajah luar angkasa'),
    terap: (d) => {
      polos(d);
      Object.assign(d, {pakaian: 'jaket', baju: '#f0f0f4', bajuAksen: '#d62a2a', celana: '#f0f0f4', sepatu: '#c0c6cc', tutupKepala: 'helm-astronot', lencana: '#2f6ab0'});
    },
  },
  // ───── jasa & seni ─────
  {
    id: 'wartawan', nama: 'Wartawan / reporter / youtuber', kelompok: 'jasa & seni', busana: 'kemeja/rompi khaki, kamera, mikrofon',
    kunci: B('wartawan|jurnalis|reporter|pembawa berita|presenter|youtuber|vlogger|konten kreator|kreator konten|influencer|fotografer|kameramen|juru kamera'),
    terap: (d, k) => {
      polos(d);
      const foto = /fotografer|kameramen|juru kamera/i.test(k.teks);
      Object.assign(d, {pakaian: foto ? 'rompi' : 'kemeja', baju: pilih(['#f4f4f0', '#a8c8e8', '#3a3a42'], k.r), bajuAksen: '#b8a47a', celana: pilih(CELANA_GELAP, k.r), sepatu: SEPATU_HITAM, sabuk: '#1e1e22', gantungan: foto ? 'kamera' : 'kartu', alat: foto ? 'kamera' : /youtuber|vlogger|influencer|kreator/i.test(k.teks) ? 'ponsel' : 'mikrofon'});
    },
  },
  {
    id: 'programmer', nama: 'Programmer / gamer', kelompok: 'jasa & seni', busana: 'kaos/hoodie, kacamata, laptop',
    kunci: B('programmer|developer|pengembang aplikasi|hacker|peretas|gamer|anak it|desainer grafis|startup'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: pilih(['kaos', 'jaket'] as const, k.r), baju: pilih(['#2a2a2e', '#3a3a42', '#1f3a5a', '#4a2a5a'], k.r), bajuAksen: pilih(['#3fa7d6', '#2ecc71', '#e86a1a'], k.r), celana: '#2a3a5a', sepatu: '#f2f2ee', kacamata: '#1e1e22', alat: 'laptop'});
    },
  },
  {
    id: 'musisi', nama: 'Penyanyi / musisi / pengamen', kelompok: 'jasa & seni', busana: 'kaos/jaket, gitar atau mikrofon',
    kunci: B('penyanyi|biduan|musisi|gitaris|pengamen|band|rocker|dalang|sinden|pemain musik|penari'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: pilih(['kaos', 'jaket', 'kemeja'] as const, k.r), baju: pilih(['#1e1e22', '#7a1f2b', '#2f5a9a', '#e8c547'], k.r), bajuAksen: '#f2c14e', celana: '#1e1e22', alat: /pengamen|gitaris|musisi/i.test(k.teks) ? 'gitar' : 'mikrofon'});
      if (/dalang|sinden|penari/i.test(k.teks)) Object.assign(d, {pakaian: 'kain', baju: '#2a2a2e', bajuAksen: '#e0b245', alat: undefined, tutupKepala: k.perempuan ? undefined : 'blangkon', gayaRambut: k.perempuan ? 'sanggul' : 'pendek'});
    },
  },
  {
    id: 'pelukis', nama: 'Pelukis / seniman', kelompok: 'jasa & seni', busana: 'celemek bernoda cat, baret, kuas',
    kunci: B('pelukis|seniman|perupa|pematung|tukang cat'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'celemek', baju: pilih(['#f4f4f0', '#3a3a42', '#c0623a'], k.r), bajuAksen: '#d8cfae', celana: '#2a3a5a', tutupKepala: 'baret', warnaTutup: pilih(['#1e1e22', '#c0392b'], k.r), alat: 'kuas'});
    },
  },
  {
    id: 'tukang-cukur', nama: 'Tukang cukur / penjahit', kelompok: 'jasa & seni', busana: 'kemeja, celemek, gunting',
    kunci: B('tukang cukur|pemangkas rambut|barber|penjahit|tukang jahit|penata rambut'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'celemek', baju: pilih(['#f4f4f0', '#a8c8e8'], k.r), bajuAksen: '#1e1e22', celana: '#2a2a2e', alat: 'gunting'});
    },
  },
  {
    id: 'atlet', nama: 'Atlet / pemain bola', kelompok: 'jasa & seni', busana: 'kaos jersey, celana olahraga',
    kunci: B('atlet|pemain bola|pesepak bola|pemain sepak bola|pelari|petinju|pemain badminton|olahragawan|kiper|striker|wasit|pelatih'),
    terap: (d, k) => {
      polos(d);
      const w = pilih(['#d62a2a', '#2f5a9a', '#f2c14e', '#2d6a4f'], k.r);
      Object.assign(d, {pakaian: 'kaos', baju: w, bajuAksen: '#f2f2ee', celana: w, sepatu: '#f2f2ee'});
      if (/wasit|pelatih/i.test(k.teks)) Object.assign(d, {baju: '#1e1e22', celana: '#1e1e22', gantungan: 'peluit', alat: 'peluit'});
    },
  },
  {
    id: 'pemuka-agama', nama: 'Pendeta / biksu / pastor', kelompok: 'jasa & seni', busana: 'jubah sesuai agama',
    kunci: B('pendeta|pastor|romo|biksu|bhikkhu|pedanda|pemangku|suster gereja|biarawati'),
    terap: (d, k) => {
      polos(d);
      if (/biksu|bhikkhu/i.test(k.teks)) Object.assign(d, {pakaian: 'jubah', baju: '#e07a2a', gayaRambut: 'botak'});
      else if (/pedanda|pemangku/i.test(k.teks)) Object.assign(d, {pakaian: 'jubah', baju: '#f4f4f0', ikatKepala: '#f4f4f0'});
      else if (/biarawati|suster gereja/i.test(k.teks)) Object.assign(d, {pakaian: 'jubah', baju: '#1e1e22', tutupKepala: 'kerudung', warnaTutup: '#1e1e22'});
      else Object.assign(d, {pakaian: 'jubah', baju: '#1e1e22', alat: 'buku'});
    },
  },
  // ───── dongeng ─────
  {
    id: 'penyihir', nama: 'Penyihir / nenek sihir', kelompok: 'dongeng', busana: 'jubah gelap, topi penyihir runcing, tongkat sihir',
    kunci: B('penyihir|tukang sihir|ahli sihir|nenek sihir|wizard|witch|dukun sihir|tukang tenung'),
    terap: (d, k) => {
      polos(d);
      Object.assign(d, {pakaian: 'jubah', baju: pilih(['#2a1f4a', '#1e1e22', '#3a1a3a', '#1f3a2a'], k.r), bajuAksen: '#f2c14e', tutupKepala: 'topi-penyihir', warnaTutup: pilih(['#2a1f4a', '#1e1e22', '#3a1a3a'], k.r), alat: 'tongkat-sihir'});
      if (k.tua && !k.perempuan) d.jenggot = 'panjang';
    },
  },
  {
    id: 'peri', nama: 'Peri / ibu peri', kelompok: 'dongeng', busana: 'gaun berkilau, tembus cahaya, tongkat sihir',
    kunci: B('ibu peri|peri baik|peri hutan|peri gigi|fairy'),
    terap: (d) => Object.assign(d, {alat: 'tongkat-sihir', tembus: true}),
  },
  {
    id: 'bajak-laut', nama: 'Bajak laut', kelompok: 'dongeng', busana: 'topi lebar hitam, ikat kepala, teropong/pedang',
    kunci: B('bajak laut|perompak|lanun|kapten bajak laut|pirate'),
    terap: (d) => Object.assign(d, {tutupKepala: 'topi-lebar', warnaTutup: '#1e1e22', jenggot: d.jenggot === 'tidak' ? 'tipis' : d.jenggot, senjata: d.senjata ?? 'pedang'}),
  },
  {
    id: 'jin', nama: 'Jin lampu', kelompok: 'dongeng', busana: 'tembus cahaya biru, sorban, lampu ajaib',
    kunci: B('jin lampu|jin ajaib|genie'),
    terap: (d) => Object.assign(d, {tembus: true, kulit: '#7ab0e0', tutupKepala: 'sorban', warnaTutup: '#c0392b', alat: 'lampu-ajaib'}),
  },
  {
    id: 'pengembara', nama: 'Pengembara / petualang', kelompok: 'dongeng', busana: 'topi lebar, baju lusuh, tongkat, obor/lentera',
    kunci: B('petualang|penjelajah|pengembara'),
    terap: (d, k) => Object.assign(d, {tutupKepala: k.r() < 0.6 ? 'topi-lebar' : d.tutupKepala, warnaTutup: '#6b4226', alat: pilih(['tongkat', 'lentera'] as const, k.r)}),
  },
];

export const PROFESI_PER_ID: Record<string, Profesi> = Object.fromEntries(PROFESI.map((p) => [p.id, p]));

/** Profesi yang disebut di teks (paling sering disebut; seri → yang paling awal di daftar). */
export function tebakProfesi(teks: string): Profesi | undefined {
  let terbaik: Profesi | undefined;
  let maks = 0;
  for (const p of PROFESI) {
    const n = (teks.match(new RegExp(p.kunci.source, 'gi')) ?? []).length;
    if (n > maks) [terbaik, maks] = [p, n];
  }
  return terbaik;
}

const PENANDA = /\b(seorang|sebagai|adalah|menjadi|jadi|profesinya|pekerjaannya|bekerja di|si|sang|pak|bu|bapak|ibu|mas|mbak)\s+((?:[\w-]+\s+){0,2}[\w-]+)/gi;

/** Profesi dari kalimat naskah: hanya bila ditandai ("seorang polisi", "bekerja sebagai kuli"). */
export function profesiDariKonteks(konteks: string): Profesi | undefined {
  const potongan = [...konteks.matchAll(PENANDA)].map((m) => m[0]).join(' . ');
  return potongan ? tebakProfesi(potongan) : undefined;
}

/** Terapkan busana profesi ke desain (dipanggil setelah arketipe). */
export function terapkanProfesi(d: DesainKarakter, p: Profesi, k: KonteksProfesi) {
  p.terap(d, k);
  d.profesi = p.id;
  if (d.tutupKepala === undefined) delete d.tutupKepala;
  for (const key of Object.keys(d) as Array<keyof DesainKarakter>) if (d[key] === undefined) delete d[key];
}
