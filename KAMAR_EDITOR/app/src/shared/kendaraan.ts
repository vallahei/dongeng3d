// Kendaraan & tunggangan: nyata (mobil, motor, kapal, pesawat, …) dan dongeng (karpet terbang, naga, kereta kencana, …).
// Digambar di remotion/efek/Kendaraan.tsx. Tokoh bisa menaikinya (KarakterDiAdegan.naik) atau kendaraan
// muncul sebagai properti yang diparkir/melintas. Sutradara otomatis membacanya dari narasi.
import type {Adegan, DesainKarakter, JenisKendaraan} from './tipe';

export interface Kendaraan {
  id: JenisKendaraan;
  nama: string;
  jenis: 'darat' | 'air' | 'udara' | 'hewan' | 'dongeng';
  /** kata benda di naskah (alternasi regex) */
  kata: string;
  /** titik pinggul penumpang (koordinat kendaraan, tanah = y 0, depan = +x) */
  kursi: [number, number];
  /** cara duduk penumpang: di kursi/pelana, atau bersila (perahu, karpet) */
  duduk: 'kursi' | 'lantai';
  /** skala penumpang relatif kendaraan (kecil untuk kendaraan tertutup) */
  penumpang: number;
  /** skala kendaraan relatif tokoh agar muat di layar */
  skala: number;
  /** tinggi melayang (kendaraan udara/dongeng terbang) */
  terbang?: number;
  /** butuh air di bawahnya */
  air?: boolean;
}

export const KENDARAAN: Kendaraan[] = [
  {id: 'mobil', nama: 'Mobil', jenis: 'darat', kata: 'mobil|sedan|kendaraan pribadi|mobil pribadi', kursi: [10, -235], duduk: 'kursi', penumpang: 0.6, skala: 0.82},
  {id: 'taksi', nama: 'Taksi', jenis: 'darat', kata: 'taksi|taxi', kursi: [10, -235], duduk: 'kursi', penumpang: 0.6, skala: 0.82},
  {id: 'mobil-polisi', nama: 'Mobil polisi', jenis: 'darat', kata: 'mobil polisi|mobil patroli|mobil dinas polisi', kursi: [10, -235], duduk: 'kursi', penumpang: 0.6, skala: 0.82},
  {id: 'jip', nama: 'Jip', jenis: 'darat', kata: 'jip|jeep|mobil tentara|mobil dinas', kursi: [-10, -260], duduk: 'kursi', penumpang: 0.62, skala: 0.82},
  {id: 'ambulans', nama: 'Ambulans', jenis: 'darat', kata: 'ambulans|ambulance', kursi: [150, -290], duduk: 'kursi', penumpang: 0.6, skala: 0.78},
  {id: 'angkot', nama: 'Angkot', jenis: 'darat', kata: 'angkot|angkutan kota|mikrolet|oplet|bemo', kursi: [150, -290], duduk: 'kursi', penumpang: 0.6, skala: 0.78},
  {id: 'bus', nama: 'Bus', jenis: 'darat', kata: 'bus|bis|busway|transjakarta|bus sekolah', kursi: [270, -330], duduk: 'kursi', penumpang: 0.6, skala: 0.7},
  {id: 'truk', nama: 'Truk', jenis: 'darat', kata: 'truk|truck|lori|truk pasir|dump truk', kursi: [230, -330], duduk: 'kursi', penumpang: 0.6, skala: 0.72},
  {id: 'pemadam', nama: 'Mobil pemadam', jenis: 'darat', kata: 'mobil pemadam|truk pemadam|mobil damkar|damkar', kursi: [230, -330], duduk: 'kursi', penumpang: 0.6, skala: 0.72},
  {id: 'tank', nama: 'Tank', jenis: 'darat', kata: 'tank|panser|kendaraan lapis baja', kursi: [-20, -380], duduk: 'kursi', penumpang: 0.75, skala: 0.72},
  {id: 'traktor', nama: 'Traktor', jenis: 'darat', kata: 'traktor|mesin bajak|bajak sawah', kursi: [-60, -250], duduk: 'kursi', penumpang: 0.85, skala: 0.85},
  {id: 'motor', nama: 'Sepeda motor', jenis: 'darat', kata: 'motor|sepeda motor|ojek|ojol|vespa|skuter|motor gede|moge', kursi: [-40, -190], duduk: 'kursi', penumpang: 1, skala: 1},
  {id: 'sepeda', nama: 'Sepeda', jenis: 'darat', kata: 'sepeda|onthel|ontel|sepeda kayuh', kursi: [-70, -225], duduk: 'kursi', penumpang: 1, skala: 1},
  {id: 'becak', nama: 'Becak', jenis: 'darat', kata: 'becak|becak motor|bentor', kursi: [80, -200], duduk: 'kursi', penumpang: 0.85, skala: 0.85},
  {id: 'bajaj', nama: 'Bajaj', jenis: 'darat', kata: 'bajaj|bajai|bemo roda tiga|tuk-tuk|tuktuk', kursi: [40, -230], duduk: 'kursi', penumpang: 0.65, skala: 0.9},
  {id: 'delman', nama: 'Delman / andong', jenis: 'darat', kata: 'delman|andong|dokar|sado|kereta kuda|bendi|cidomo', kursi: [-140, -270], duduk: 'kursi', penumpang: 0.8, skala: 0.72},
  {id: 'gerobak', nama: 'Gerobak / pedati', jenis: 'darat', kata: 'gerobak|pedati|kereta lembu|cikar|kereta sapi', kursi: [-40, -190], duduk: 'lantai', penumpang: 0.85, skala: 0.85},
  {id: 'kereta-api', nama: 'Kereta api', jenis: 'darat', kata: 'kereta api|krl|commuter line|lokomotif|mrt|lrt|kereta cepat|whoosh', kursi: [230, -340], duduk: 'kursi', penumpang: 0.55, skala: 0.66},
  {id: 'perahu', nama: 'Perahu', jenis: 'air', kata: 'perahu|rakit|perahu kayu|jukung|kano|kayak', kursi: [0, -100], duduk: 'lantai', penumpang: 0.9, skala: 0.9, air: true},
  {id: 'sampan', nama: 'Sampan', jenis: 'air', kata: 'sampan|perahu dayung|biduk|getek', kursi: [-20, -90], duduk: 'lantai', penumpang: 0.9, skala: 0.9, air: true},
  {id: 'kapal', nama: 'Kapal', jenis: 'air', kata: 'kapal|kapal laut|kapal feri|feri|ferry|kapal pesiar|kapal nelayan|kapal motor', kursi: [120, -330], duduk: 'kursi', penumpang: 0.7, skala: 0.62, air: true},
  {id: 'kapal-layar', nama: 'Kapal layar / pinisi', jenis: 'air', kata: 'kapal layar|pinisi|phinisi|bahtera|jung|kapal bajak laut|perahu layar', kursi: [60, -250], duduk: 'kursi', penumpang: 0.72, skala: 0.62, air: true},
  {id: 'bahtera-nuh', nama: 'Bahtera Nabi Nuh (kayu, berlayar)', jenis: 'air', kata: "bahtera nabi nuh|bahtera nuh|kapal nabi nuh|kapal nuh|bahtera raksasa|kapal kayu raksasa", kursi: [-60, -370], duduk: 'kursi', penumpang: 0.5, skala: 0.6, air: true},
  {id: 'bahtera-darat', nama: 'Bahtera Nabi Nuh (di darat, titian hewan)', jenis: 'darat', kata: 'bahtera di darat|titian bahtera', kursi: [-520, -360], duduk: 'kursi', penumpang: 0.5, skala: 0.6},
  {id: 'bahtera-dibangun', nama: 'Bahtera sedang dirakit (kerangka kayu)', jenis: 'darat', kata: 'kerangka bahtera|kerangka kapal|rangka kapal', kursi: [-520, -420], duduk: 'kursi', penumpang: 0.5, skala: 0.6},
  {id: 'speedboat', nama: 'Speedboat', jenis: 'air', kata: 'speedboat|speed boat|perahu motor|kapal cepat', kursi: [-20, -150], duduk: 'kursi', penumpang: 0.85, skala: 0.85, air: true},
  {id: 'pesawat', nama: 'Pesawat', jenis: 'udara', kata: 'pesawat|pesawat terbang|kapal terbang|jet|pesawat jet|kapal udara', kursi: [320, -200], duduk: 'kursi', penumpang: 0.5, skala: 0.6, terbang: 380},
  {id: 'helikopter', nama: 'Helikopter', jenis: 'udara', kata: 'helikopter|heli|chopper', kursi: [60, -200], duduk: 'kursi', penumpang: 0.62, skala: 0.72, terbang: 320},
  {id: 'balon-udara', nama: 'Balon udara', jenis: 'udara', kata: 'balon udara|balon terbang', kursi: [0, -70], duduk: 'kursi', penumpang: 0.8, skala: 0.6, terbang: 300},
  {id: 'roket', nama: 'Roket', jenis: 'udara', kata: 'roket|pesawat luar angkasa|pesawat antariksa|kapsul antariksa', kursi: [0, -520], duduk: 'kursi', penumpang: 0.5, skala: 0.6, terbang: 260},
  {id: 'kuda', nama: 'Kuda', jenis: 'hewan', kata: 'kuda|kuda hitam|kuda putih|kuda perang', kursi: [-20, -420], duduk: 'kursi', penumpang: 1, skala: 0.9},
  {id: 'gajah', nama: 'Gajah', jenis: 'hewan', kata: 'gajah', kursi: [-40, -600], duduk: 'kursi', penumpang: 1, skala: 0.72},
  {id: 'unta', nama: 'Unta', jenis: 'hewan', kata: 'unta|onta', kursi: [-10, -470], duduk: 'kursi', penumpang: 1, skala: 0.78},
  {id: 'kerbau', nama: 'Kerbau / sapi', jenis: 'hewan', kata: 'kerbau|sapi|lembu|banteng', kursi: [-30, -365], duduk: 'kursi', penumpang: 1, skala: 0.9},
  {id: 'karpet-terbang', nama: 'Karpet terbang', jenis: 'dongeng', kata: 'karpet terbang|permadani terbang|karpet ajaib|permadani ajaib', kursi: [0, -125], duduk: 'lantai', penumpang: 1, skala: 0.95, terbang: 280},
  {id: 'naga', nama: 'Naga', jenis: 'dongeng', kata: 'naga|dragon', kursi: [-20, -265], duduk: 'kursi', penumpang: 0.9, skala: 0.72, terbang: 320},
  {id: 'kereta-kencana', nama: 'Kereta kencana', jenis: 'dongeng', kata: 'kereta kencana|kereta emas|kereta kerajaan|kereta raja', kursi: [-120, -300], duduk: 'kursi', penumpang: 0.72, skala: 0.62},
  {id: 'kereta-labu', nama: 'Kereta labu', jenis: 'dongeng', kata: 'kereta labu|labu ajaib|kereta cinderella', kursi: [-120, -300], duduk: 'kursi', penumpang: 0.72, skala: 0.62},
  {id: 'sapu-terbang', nama: 'Sapu terbang', jenis: 'dongeng', kata: 'sapu terbang|sapu ajaib', kursi: [-30, -175], duduk: 'kursi', penumpang: 1, skala: 1, terbang: 300},
  {id: 'garuda', nama: 'Garuda / burung raksasa', jenis: 'dongeng', kata: 'garuda|burung raksasa|rajawali raksasa|elang raksasa|burung garuda', kursi: [-20, -275], duduk: 'kursi', penumpang: 0.9, skala: 0.7, terbang: 330},
  {id: 'kuda-bersayap', nama: 'Kuda bersayap', jenis: 'dongeng', kata: 'kuda bersayap|kuda terbang|pegasus|sembrani|kuda sembrani', kursi: [-20, -420], duduk: 'kursi', penumpang: 1, skala: 0.8, terbang: 260},
  {id: 'awan-terbang', nama: 'Awan terbang', jenis: 'dongeng', kata: 'awan terbang|awan ajaib|awan kinton|naik awan', kursi: [0, -170], duduk: 'lantai', penumpang: 1, skala: 1, terbang: 280},
];

export const KENDARAAN_PER_ID: Record<string, Kendaraan> = Object.fromEntries(KENDARAAN.map((k) => [k.id, k]));

/** Tinggi pinggul tokoh duduk dari telapak kakinya (lihat pose.ts: naik 75 kursi, 87 bersila; hipY -150). */
export const PINGGUL_DUDUK = {kursi: -75, lantai: -63} as const;

// Kata kerja menaiki. "terbang/berlayar dengan …", "pergi naik …", "mengendarai …".
const NAIK = 'naik|menaiki|mengendarai|mengemudikan|mengemudi|menyetir|menunggang|menunggangi|menumpang|menumpangi|mengayuh|membonceng|dibonceng|berkendara(?: dengan| naik)?|terbang (?:dengan|naik|menaiki|di atas|bersama)|berlayar (?:dengan|naik|menaiki)|melaju (?:dengan|naik)|duduk di atas|di atas punggung|di punggung';
const SATU_KATA: Array<[RegExp, JenisKendaraan]> = [
  [/\bbersepeda\b/, 'sepeda'],
  [/\b(bermotor|ngojek|mengojek)\b/, 'motor'],
  [/\b(berkuda|menunggang kuda)\b/, 'kuda'],
  [/\b(mendayung|berdayung)\b/, 'sampan'],
  [/\b(menerbangkan pesawat|lepas landas|mendarat)\b/, 'pesawat'],
];
const BERGERAK = /\b(melaju|ngebut|berangkat|pergi|pulang|menuju|berlayar|terbang|melintas|mengejar|dikejar|berkeliling|menyusuri|meluncur|mengayuh|berpacu|menembus|lepas landas)\b/;
const BERHENTI = /\b(parkir|diparkir|berhenti|mogok|turun dari|menunggu|terparkir|bersandar|berlabuh)\b/;

const reKata = (kata: string) => new RegExp(`\\b(${kata})\\b`);

/** Kendaraan yang disebut sebagai benda (paling awal; frasa terpanjang menang). */
export function kendaraanDisebut(s: string): {id: JenisKendaraan; i: number} | undefined {
  let hasil: {id: JenisKendaraan; i: number; n: number} | undefined;
  for (const k of KENDARAAN) {
    const m = reKata(k.kata).exec(s);
    if (m && (!hasil || m.index < hasil.i || (m.index === hasil.i && m[0].length > hasil.n))) hasil = {id: k.id, i: m.index, n: m[0].length};
  }
  return hasil;
}

export interface RencanaKendaraan {
  naik: Array<string | undefined>;
  bergerak: boolean;
  /** kendaraan yang hanya tampil (diparkir/melintas), bukan dinaiki */
  properti?: {id: string; melintas: boolean};
}

/** Sutradara otomatis: siapa menaiki apa, dan kendaraan apa yang tampil di latar. */
export function kendaraanOtomatis(a: Pick<Adegan, 'narasi' | 'karakter'>, desain: Record<string, DesainKarakter>): RencanaKendaraan {
  const s = (a.narasi ?? '').toLowerCase();
  const naik: Array<string | undefined> = a.karakter.map((k) => k.naik);
  const sudah = naik.some(Boolean);
  const bergerak = BERGERAK.test(s) && !BERHENTI.test(s);
  if (sudah) return {naik, bergerak};
  // 1) "naik motor", "menunggang kuda putih", "terbang dengan karpet ajaib"
  let id: JenisKendaraan | undefined;
  let pos = -1;
  const mNaik = new RegExp(`\\b(${NAIK})\\b`, 'g');
  for (let m = mNaik.exec(s); m && !id; m = mNaik.exec(s)) {
    const sisa = s.slice(m.index + m[0].length, m.index + m[0].length + 60);
    const k = kendaraanDisebut(sisa);
    // kendaraan harus muncul dalam 4 kata setelah kata kerja
    if (k && sisa.slice(0, k.i).trim().split(/\s+/).filter(Boolean).length <= 4) [id, pos] = [k.id, m.index];
  }
  if (!id) for (const [re, k] of SATU_KATA) {
    const m = re.exec(s);
    if (m) [id, pos] = [k, m.index];
  }
  if (id) {
    const bebas = (i: number) => !['meditasi', 'jatuh', 'sholat', 'mengaji', 'bertasbih', 'melompat', 'memalu'].includes(a.karakter[i].aksi) && a.karakter[i].duduk !== 'singgasana';
    let pilih = -1;
    let jarak = Infinity;
    a.karakter.forEach((k, i) => {
      for (const w of (desain[k.id]?.nama ?? k.id).toLowerCase().split(/\s+/).filter((x) => x.length > 2)) {
        const p = s.lastIndexOf(w, pos);
        if (p >= 0 && pos - p < jarak && bebas(i)) [pilih, jarak] = [i, pos - p];
      }
    });
    if (pilih < 0) pilih = a.karakter.findIndex((_, i) => bebas(i));
    if (pilih >= 0) {
      naik[pilih] = id;
      return {naik, bergerak: bergerak || !BERHENTI.test(s)};
    }
  }
  // 2) kendaraan hanya disebut → tampil di latar (diparkir / melintas)
  const k = kendaraanDisebut(s);
  if (k) return {naik, bergerak: false, properti: {id: k.id, melintas: /\b(melaju|melintas|lewat|ngebut|berlalu|datang|tiba|menjauh|mendekat|terbang)\b/.test(s)}};
  return {naik, bergerak: false};
}

// ───────── Kapal sesuai zaman: kisah nabi / Arab kuno tidak memakai kapal modern ─────────
const KAPAL = ['kapal', 'kapal-layar', 'speedboat', 'bahtera-nuh', 'bahtera-darat', 'bahtera-dibangun'];
const LATAR_AIR = ['laut', 'pantai', 'sungai'];
const RE_RAKIT = /\b(merakit|membuat|membangun|mengerjakan|memaku|menebang|memotong kayu|menggergaji|menyusun papan|dibangun|dibuat|dirakit|belum selesai)\b/;

/** Kapal yang pantas untuk adegan: di kisah Nabi Nuh → bahtera kayu (dirakit / di darat / berlayar); kisah kuno lain → kapal layar kayu. */
export function kapalSesuaiZaman(id: string | undefined, a: Pick<Adegan, 'narasi' | 'karakter' | 'latar' | 'cuaca'>, desain: Record<string, DesainKarakter>): string | undefined {
  if (!id || !KAPAL.includes(id)) return id;
  const s = (a.narasi ?? '').toLowerCase();
  const tokoh = Object.values(desain);
  const nuh = /\bnuh\b|\bbahtera\b|air bah/.test(s) || tokoh.some((d) => /\bnuh\b/i.test(d?.nama ?? ''));
  if (nuh) {
    if (id.startsWith('bahtera-') && id !== 'bahtera-nuh') return id;
    if (RE_RAKIT.test(s) && !LATAR_AIR.includes(a.latar)) return 'bahtera-dibangun';
    if (LATAR_AIR.includes(a.latar) || a.cuaca === 'hujan' || a.cuaca === 'badai' || /\b(berlayar|terapung|mengapung|banjir|air bah|gelombang|ombak)\b/.test(s)) return 'bahtera-nuh';
    return 'bahtera-darat';
  }
  const kuno = tokoh.some((d) => d?.adat === 'arab' || Boolean(d?.wajahCahaya));
  if (kuno && (id === 'kapal' || id === 'speedboat')) return 'kapal-layar';
  return id;
}
