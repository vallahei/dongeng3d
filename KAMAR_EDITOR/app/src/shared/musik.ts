// Daftar gaya musik pengiring: suasana (santai, hangat, horor, perang, menegangkan, ...) dan
// alunan musik suku Nusantara. Semua musik DISUSUN OLEH KODE (sintesis) — orisinal & bebas royalti.

export type Instrumen =
  | 'kecapi' // petikan lembut
  | 'gamelan' // bilah logam (saron/bonang): nada logam berdengung
  | 'gong' // gong besar penanda siklus
  | 'angklung' // bambu digoyang (tremolo)
  | 'suling' // seruling bambu
  | 'sasando' // petikan berdenting panjang
  | 'sape' // petikan dawai Dayak yang terang
  | 'kolintang' // bilah kayu (marimba)
  | 'gambus' // petikan dawai rendah (oud)
  | 'sarune' // tiupan buluh (Batak)
  | 'talempong' // gong kecil berpencu (Minang)
  | 'pad' // lapisan akor lembut
  | 'dengung' // drone rendah gelap
  | 'piano'; // denting lembut

export type Drum = 'tidak' | 'taiko' | 'kendang' | 'tifa' | 'perang' | 'rapai' | 'marwas' | 'detak' | 'gondang';

export interface GayaMusik {
  id: string;
  nama: string;
  kelompok: 'suasana' | 'suku';
  deskripsi: string;
  adat?: string; // id adat (shared/senjata.ts) untuk musik suku
  skala: 'mayor' | 'minor' | 'pentatonik' | 'pentaMinor' | 'pelog' | 'slendro' | 'degung' | 'hijaz' | 'horor';
  tempo: number;
  instrumen: Instrumen[]; // [melodi utama, pengiring...]
  drum: Drum;
  /** 0..1 kepadatan nada melodi */
  padat: number;
  /** pola berulang (ostinato) seperti balungan gamelan */
  ostinato?: boolean;
}

export const GAYA_MUSIK: GayaMusik[] = [
  // ── Suasana ──
  {id: 'santai', nama: 'Santai', kelompok: 'suasana', deskripsi: 'Petikan lembut & akor hangat, cocok untuk pembuka atau cerita ringan.', skala: 'pentatonik', tempo: 84, instrumen: ['kecapi', 'pad'], drum: 'tidak', padat: 0.5},
  {id: 'hangat', nama: 'Hangat', kelompok: 'suasana', deskripsi: 'Denting piano & akor mayor yang menenangkan — kisah keluarga, persahabatan.', skala: 'mayor', tempo: 76, instrumen: ['piano', 'pad'], drum: 'tidak', padat: 0.45},
  {id: 'ceria', nama: 'Ceria', kelompok: 'suasana', deskripsi: 'Kolintang riang bertempo cepat — dongeng anak & humor.', skala: 'mayor', tempo: 112, instrumen: ['kolintang', 'pad'], drum: 'kendang', padat: 0.7},
  {id: 'sedih', nama: 'Sedih', kelompok: 'suasana', deskripsi: 'Suling pelan di atas akor minor — perpisahan, kehilangan.', skala: 'minor', tempo: 62, instrumen: ['suling', 'pad'], drum: 'tidak', padat: 0.3},
  {id: 'misteri', nama: 'Misteri', kelompok: 'suasana', deskripsi: 'Dengung rendah & denting jarang — teka-teki, legenda gaib.', skala: 'pentaMinor', tempo: 66, instrumen: ['sasando', 'dengung'], drum: 'tidak', padat: 0.3},
  {id: 'horor', nama: 'Horor', kelompok: 'suasana', deskripsi: 'Nada sumbang, dengung gelap, & detak jantung — kisah seram.', skala: 'horor', tempo: 58, instrumen: ['piano', 'dengung'], drum: 'detak', padat: 0.22},
  {id: 'menegangkan', nama: 'Menegangkan', kelompok: 'suasana', deskripsi: 'Ostinato cepat & detak yang terus mendesak — kejar-kejaran, ketegangan.', skala: 'minor', tempo: 120, instrumen: ['kecapi', 'dengung'], drum: 'detak', padat: 0.8, ostinato: true},
  {id: 'perang', nama: 'Perang', kelompok: 'suasana', deskripsi: 'Genderang perang bertalu & tiupan heroik — pertempuran, kerajaan.', skala: 'minor', tempo: 104, instrumen: ['sarune', 'pad'], drum: 'perang', padat: 0.55},
  {id: 'epik', nama: 'Epik', kelompok: 'suasana', deskripsi: 'Taiko megah & akor luas — kebangkitan pahlawan, klimaks.', skala: 'pentaMinor', tempo: 80, instrumen: ['kecapi', 'pad'], drum: 'taiko', padat: 0.5},
  {id: 'petualangan', nama: 'Petualangan', kelompok: 'suasana', deskripsi: 'Petikan bersemangat & kendang — perjalanan, pencarian.', skala: 'pentatonik', tempo: 100, instrumen: ['sape', 'pad'], drum: 'kendang', padat: 0.6},
  // ── Suku / budaya ──
  {id: 'gamelan-jawa', nama: 'Gamelan Jawa', kelompok: 'suku', adat: 'jawa', deskripsi: 'Saron & bonang berlaras pelog, gong penanda siklus, kendang pelan.', skala: 'pelog', tempo: 70, instrumen: ['gamelan', 'gong'], drum: 'kendang', padat: 0.75, ostinato: true},
  {id: 'gamelan-slendro', nama: 'Gamelan Slendro', kelompok: 'suku', adat: 'jawa', deskripsi: 'Laras slendro yang lembut & sendu — wayang, kisah keraton.', skala: 'slendro', tempo: 64, instrumen: ['gamelan', 'suling', 'gong'], drum: 'kendang', padat: 0.6, ostinato: true},
  {id: 'gamelan-bali', nama: 'Gamelan Bali', kelompok: 'suku', adat: 'bali', deskripsi: 'Kotekan cepat berkilau, laras pelog, gong & kendang Bali.', skala: 'pelog', tempo: 128, instrumen: ['gamelan', 'gong'], drum: 'kendang', padat: 0.95, ostinato: true},
  {id: 'degung-sunda', nama: 'Degung Sunda', kelompok: 'suku', adat: 'sunda', deskripsi: 'Suling & kecapi laras degung yang mengalun damai.', skala: 'degung', tempo: 72, instrumen: ['suling', 'kecapi', 'gong'], drum: 'tidak', padat: 0.45},
  {id: 'angklung', nama: 'Angklung Sunda', kelompok: 'suku', adat: 'sunda', deskripsi: 'Getar bambu angklung yang riang.', skala: 'mayor', tempo: 96, instrumen: ['angklung', 'pad'], drum: 'kendang', padat: 0.55},
  {id: 'gambang-kromong', nama: 'Gambang Kromong Betawi', kelompok: 'suku', adat: 'betawi', deskripsi: 'Bilah gambang & kendang Betawi yang lincah.', skala: 'pentatonik', tempo: 108, instrumen: ['kolintang', 'suling'], drum: 'kendang', padat: 0.7},
  {id: 'saronen-madura', nama: 'Saronen Madura', kelompok: 'suku', adat: 'madura', deskripsi: 'Tiupan saronen nyaring & kendang semangat.', skala: 'pelog', tempo: 116, instrumen: ['sarune', 'gamelan'], drum: 'kendang', padat: 0.7},
  {id: 'talempong-minang', nama: 'Talempong Minang', kelompok: 'suku', adat: 'minangkabau', deskripsi: 'Gong kecil talempong bersahutan & saluang.', skala: 'pentatonik', tempo: 104, instrumen: ['talempong', 'suling'], drum: 'gondang', padat: 0.75, ostinato: true},
  {id: 'gondang-batak', nama: 'Gondang Batak', kelompok: 'suku', adat: 'batak', deskripsi: 'Taganing bertalu & sarune Batak yang melengking.', skala: 'mayor', tempo: 110, instrumen: ['sarune', 'gong'], drum: 'gondang', padat: 0.6},
  {id: 'gurun-arab', nama: 'Gurun Arab (Hijaz)', kelompok: 'suku', adat: 'arab', deskripsi: 'Petikan gambus/oud bertangga nada hijaz, tiupan ney & tepukan rebana — kisah para nabi, negeri Arab kuno.', skala: 'hijaz', tempo: 88, instrumen: ['gambus', 'suling', 'pad'], drum: 'marwas', padat: 0.55},
  {id: 'renungan-arab', nama: 'Renungan Hijaz', kelompok: 'suku', adat: 'arab', deskripsi: 'Oud pelan & dengung lembut bertangga hijaz, tanpa gendang — hikmah, doa, wahyu.', skala: 'hijaz', tempo: 62, instrumen: ['gambus', 'pad'], drum: 'tidak', padat: 0.32},
  {id: 'zapin-melayu', nama: 'Zapin Melayu', kelompok: 'suku', adat: 'melayu', deskripsi: 'Petikan gambus & tepukan marwas bernuansa Melayu.', skala: 'hijaz', tempo: 100, instrumen: ['gambus', 'pad'], drum: 'marwas', padat: 0.6},
  {id: 'rapai-aceh', nama: 'Rapai Aceh', kelompok: 'suku', adat: 'aceh', deskripsi: 'Rebana rapai menghentak & serune kalee.', skala: 'hijaz', tempo: 112, instrumen: ['sarune', 'dengung'], drum: 'rapai', padat: 0.5},
  {id: 'sape-dayak', nama: 'Sape Dayak', kelompok: 'suku', adat: 'dayak', deskripsi: 'Petikan sape berulang yang menghipnotis, alam Kalimantan.', skala: 'pentatonik', tempo: 92, instrumen: ['sape', 'dengung'], drum: 'tidak', padat: 0.7, ostinato: true},
  {id: 'kecapi-bugis', nama: 'Kecapi Bugis–Makassar', kelompok: 'suku', adat: 'bugis', deskripsi: 'Kecapi perahu & gendang Makassar.', skala: 'pentaMinor', tempo: 96, instrumen: ['kecapi', 'suling'], drum: 'kendang', padat: 0.6},
  {id: 'kolintang-minahasa', nama: 'Kolintang Minahasa', kelompok: 'suku', deskripsi: 'Bilah kayu kolintang yang hangat & merdu (Sulawesi Utara).', skala: 'mayor', tempo: 98, instrumen: ['kolintang', 'pad'], drum: 'tidak', padat: 0.65},
  {id: 'tifa-maluku', nama: 'Tifa Maluku', kelompok: 'suku', adat: 'maluku', deskripsi: 'Tifa bertalu & totobuang — tarian cakalele.', skala: 'pentatonik', tempo: 118, instrumen: ['talempong', 'pad'], drum: 'tifa', padat: 0.55},
  {id: 'tifa-papua', nama: 'Tifa Papua', kelompok: 'suku', adat: 'papua', deskripsi: 'Tifa & nyanyian bersahut khas Papua.', skala: 'pentatonik', tempo: 108, instrumen: ['suling', 'dengung'], drum: 'tifa', padat: 0.45},
  {id: 'sasando-ntt', nama: 'Sasando Rote', kelompok: 'suku', adat: 'nusa-tenggara', deskripsi: 'Denting sasando yang lembut seperti harpa (NTT).', skala: 'mayor', tempo: 80, instrumen: ['sasando', 'pad'], drum: 'tidak', padat: 0.55},
  {id: 'gendang-beleq', nama: 'Gendang Beleq Lombok', kelompok: 'suku', adat: 'nusa-tenggara', deskripsi: 'Gendang besar Sasak & gong yang gagah.', skala: 'pelog', tempo: 100, instrumen: ['gamelan', 'gong'], drum: 'perang', padat: 0.5},
  {id: 'batanghari-sembilan', nama: 'Batanghari Sembilan', kelompok: 'suku', adat: 'palembang', deskripsi: 'Petikan gitar tunggal Sumatera Selatan yang sendu.', skala: 'minor', tempo: 74, instrumen: ['gambus', 'pad'], drum: 'tidak', padat: 0.45},
  {id: 'cetik-lampung', nama: 'Cetik Lampung', kelompok: 'suku', adat: 'lampung', deskripsi: 'Gamolan bambu Lampung yang bergemericik.', skala: 'pentatonik', tempo: 104, instrumen: ['kolintang', 'gong'], drum: 'kendang', padat: 0.75, ostinato: true},
  {id: 'pa-pompang-toraja', nama: 'Pa’pompang Toraja', kelompok: 'suku', adat: 'toraja', deskripsi: 'Suling bambu ansambel Toraja yang khidmat.', skala: 'pentatonik', tempo: 76, instrumen: ['suling', 'pad'], drum: 'tidak', padat: 0.45},
  {id: 'faritia-nias', nama: 'Faritia Nias', kelompok: 'suku', adat: 'nias', deskripsi: 'Gong & gendang Nias yang membakar semangat.', skala: 'pentaMinor', tempo: 110, instrumen: ['talempong', 'gong'], drum: 'perang', padat: 0.5},
  {id: 'panting-banjar', nama: 'Panting Banjar', kelompok: 'suku', adat: 'banjar', deskripsi: 'Petikan panting & babun khas Banjar.', skala: 'pentatonik', tempo: 104, instrumen: ['gambus', 'kecapi'], drum: 'marwas', padat: 0.65},
];

export const MUSIK_PER_ID: Record<string, GayaMusik> = Object.fromEntries(GAYA_MUSIK.map((m) => [m.id, m]));

/** Pilih musik otomatis: suasana cerita (horor/perang/sedih/…) lalu budaya cerita. */
/** Kata di naskah yang mengarahkan pilihan musik suasana otomatis: [id musik, pola, bobot]. */
export const KATA_MUSIK: Array<[string, RegExp, number]> = [
  ['horor', /hantu|arwah|seram|horor|kuntilanak|pocong|gaib|kuburan|makam|merinding|teror|jeritan/g, 2],
  ['perang', /perang|pertempuran|bertempur|pasukan|menyerbu|prajurit|menaklukkan|panglima|serangan|medan/g, 2],
  ['menegangkan', /kejar|mengejar|kabur|tegang|bahaya|terancam|detik|nyaris|lari/g, 1],
  ['sedih', /sedih|menangis|air mata|meninggal|wafat|kehilangan|pilu|kutuk|dikutuk|durhaka/g, 1],
  ['misteri', /misteri|rahasia|teka-teki|legenda|konon|asal-usul|tersembunyi/g, 1],
  ['hangat', /ibu|keluarga|sahabat|cinta|kasih|rumah|rindu|pulang/g, 0.7],
  ['ceria', /lucu|tertawa|riang|gembira|kancil|dongeng|bermain/g, 1],
  ['epik', /pahlawan|pusaka|sakti|kerajaan|raja|sumpah|takdir|bangkit/g, 1],
];

export function pilihMusikOtomatis(teks: string, gayaVisual: string, adat?: string): GayaMusik {
  const t = teks.toLowerCase();
  const hitung = (re: RegExp) => (t.match(re) ?? []).length;
  const skor: Record<string, number> = {};
  for (const [id, re, bobot] of KATA_MUSIK) skor[id] = hitung(re) * bobot;
  if (gayaVisual === 'horor-ringan') skor.horor += 6;
  if (gayaVisual === 'dongeng-anak') skor.ceria += 4;
  if (gayaVisual === 'kultivasi') skor.epik += 3;

  let suasana = 'santai';
  let maks = 2;
  for (const [k, v] of Object.entries(skor)) if (v > maks) [suasana, maks] = [k, v];
  // Cerita bernuansa budaya kuat (bukan horor/perang/menegangkan) → alunan musik sukunya.
  if (adat && !['horor', 'perang', 'menegangkan'].includes(suasana)) {
    const suku = adat === 'arab' && ['sedih', 'hangat', 'misteri'].includes(suasana) ? MUSIK_PER_ID['renungan-arab'] : GAYA_MUSIK.find((m) => m.adat === adat);
    if (suku) return suku;
  }
  return MUSIK_PER_ID[suasana] ?? MUSIK_PER_ID.santai;
}
