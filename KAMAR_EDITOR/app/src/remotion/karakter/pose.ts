// Pose karakter bersendi. Sudut dalam derajat: 0 = lurus ke bawah, positif = ke arah hadap (depan).
import type {Aksi} from '../../shared/tipe';

export interface Lengan {
  bahu: number;
  siku: number; // relatif terhadap lengan atas
}
export interface Kaki {
  paha: number;
  lutut: number; // relatif terhadap paha
}
export interface Pose {
  depan: Lengan; // lengan yang dekat penonton (sisi hadap)
  belakang: Lengan;
  kakiDepan: Kaki;
  kakiBelakang: Kaki;
  badan: number; // kemiringan badan (derajat, + condong ke depan)
  kepala: number; // kemiringan kepala
  naik: number; // offset vertikal seluruh tubuh (negatif = naik)
  geser: number; // offset horizontal
  aura: number; // 0..1 cahaya di sekitar tubuh
  napas: number; // skala napas badan
  /** Titik tangan yang dituju (relatif pinggul, y ke bawah) → sudut lengan dihitung IK di akhir. */
  tanganDepan?: [number, number];
  tanganBelakang?: [number, number];
  /** 1 = siku menekuk ke bawah/belakang (bawaan), -1 = siku terangkat (sujud). */
  arahSiku?: number;
  /** -1..1 menoleh (salam ke kanan/kiri): kepala dipipihkan sedikit. */
  toleh?: number;
  /** Nama tahap gerakan (dipakai untuk tampilan tambahan, mis. jari telunjuk tasyahud). */
  tahap?: string;
}

// ───────── IK lengan: tangan menuju titik (relatif pinggul) ─────────
const RAD = Math.PI / 180;
const PANJANG_ATAS = 74;
const PANJANG_BAWAH = 66;
/** Bahu (relatif pinggul) setelah badan dimiringkan. */
export function posisiBahu(depan: boolean, badan: number, napas = 1): [number, number] {
  const x = depan ? 50 : -50;
  const y = -160 * napas;
  const c = Math.cos(badan * RAD);
  const s = Math.sin(badan * RAD);
  return [x * c - y * s, x * s + y * c];
}
function ik(bahu: [number, number], tujuan: [number, number], badan: number, arahSiku = 1): Lengan {
  const vx = tujuan[0] - bahu[0];
  const vy = tujuan[1] - bahu[1];
  const D = Math.min(PANJANG_ATAS + PANJANG_BAWAH - 0.5, Math.max(Math.abs(PANJANG_ATAS - PANJANG_BAWAH) + 2, Math.hypot(vx, vy)));
  const phi = Math.atan2(vx, vy) / RAD;
  const cosA = (PANJANG_ATAS ** 2 + D ** 2 - PANJANG_BAWAH ** 2) / (2 * PANJANG_ATAS * D);
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosA))) / RAD;
  // siku menekuk ke bawah/belakang (alami)
  const atas = phi - alpha * arahSiku;
  const ex = bahu[0] + Math.sin(atas * RAD) * PANJANG_ATAS;
  const ey = bahu[1] + Math.cos(atas * RAD) * PANJANG_ATAS;
  const bawah = Math.atan2(tujuan[0] - ex, tujuan[1] - ey) / RAD;
  let siku = bawah - atas;
  while (siku > 180) siku -= 360;
  while (siku < -180) siku += 360;
  // lengan digambar di dalam grup badan yang diputar searah jarum jam → sudut lokal = sudut dunia + badan
  return {bahu: atas + badan, siku};
}

type PoseInti = Pick<Pose, 'kakiDepan' | 'kakiBelakang' | 'badan' | 'kepala' | 'naik' | 'geser'> & {tD: [number, number]; tB: [number, number]; toleh?: number; siku?: number};
const campurAngka = (a: number, b: number, k: number) => a + (b - a) * k;
function campur(a: PoseInti, b: PoseInti, k: number): PoseInti {
  const kk = (x: Kaki, y: Kaki): Kaki => ({paha: campurAngka(x.paha, y.paha, k), lutut: campurAngka(x.lutut, y.lutut, k)});
  const tt = (x: [number, number], y: [number, number]): [number, number] => [campurAngka(x[0], y[0], k), campurAngka(x[1], y[1], k)];
  return {
    kakiDepan: kk(a.kakiDepan, b.kakiDepan),
    kakiBelakang: kk(a.kakiBelakang, b.kakiBelakang),
    badan: campurAngka(a.badan, b.badan, k),
    kepala: campurAngka(a.kepala, b.kepala, k),
    naik: campurAngka(a.naik, b.naik, k),
    geser: campurAngka(a.geser, b.geser, k),
    tD: tt(a.tD, b.tD),
    tB: tt(a.tB, b.tB),
    toleh: campurAngka(a.toleh ?? 0, b.toleh ?? 0, k),
    siku: campurAngka(a.siku ?? 1, b.siku ?? 1, k),
  };
}

// Pose kunci sholat (menghadap kanan; tangan relatif pinggul). Tanah = 150 - naik di bawah pinggul.
const SHOLAT: Record<string, PoseInti> = {
  berdiri: {kakiDepan: {paha: 2, lutut: 0}, kakiBelakang: {paha: -2, lutut: 0}, badan: 0, kepala: 6, naik: 0, geser: 0, tD: [56, -24], tB: [-44, -24]},
  takbir: {kakiDepan: {paha: 2, lutut: 0}, kakiBelakang: {paha: -2, lutut: 0}, badan: 0, kepala: 2, naik: 0, geser: 0, tD: [148, -250], tB: [-112, -255]},
  sedekap: {kakiDepan: {paha: 2, lutut: 0}, kakiBelakang: {paha: -2, lutut: 0}, badan: 1, kepala: 10, naik: 0, geser: 0, tD: [26, -104], tB: [10, -110]},
  rukuk: {kakiDepan: {paha: -6, lutut: 4}, kakiBelakang: {paha: -10, lutut: 6}, badan: 86, kepala: -4, naik: 4, geser: -22, tD: [22, 70], tB: [6, 72]},
  itidal: {kakiDepan: {paha: 2, lutut: 0}, kakiBelakang: {paha: -2, lutut: 0}, badan: 0, kepala: 4, naik: 0, geser: 0, tD: [56, -24], tB: [-44, -24]},
  berlutut: {kakiDepan: {paha: 4, lutut: -94}, kakiBelakang: {paha: 0, lutut: -90}, badan: 22, kepala: 8, naik: 56, geser: 0, tD: [96, 70], tB: [70, 70]},
  sujud: {kakiDepan: {paha: 14, lutut: -104}, kakiBelakang: {paha: 10, lutut: -100}, badan: 93, kepala: -10, naik: 58, geser: 0, tD: [258, 76], tB: [236, 76], siku: -1},
  duduk: {kakiDepan: {paha: 90, lutut: -178}, kakiBelakang: {paha: 86, lutut: -174}, badan: 2, kepala: 6, naik: 128, geser: 0, tD: [82, -30], tB: [64, -30]},
  tasyahud: {kakiDepan: {paha: 90, lutut: -178}, kakiBelakang: {paha: 86, lutut: -174}, badan: 2, kepala: 6, naik: 128, geser: 0, tD: [90, -40], tB: [64, -30]},
  salamKanan: {kakiDepan: {paha: 90, lutut: -178}, kakiBelakang: {paha: 86, lutut: -174}, badan: 2, kepala: 2, naik: 128, geser: 0, tD: [82, -30], tB: [64, -30], toleh: 1},
  salamKiri: {kakiDepan: {paha: 90, lutut: -178}, kakiBelakang: {paha: 86, lutut: -174}, badan: 2, kepala: 2, naik: 128, geser: 0, tD: [82, -30], tB: [64, -30], toleh: -1},
};
/** Urutan satu rakaat lengkap sampai salam: [detik mulai, pose]. Antar pose dihaluskan. */
export const URUTAN_SHOLAT: Array<[number, keyof typeof SHOLAT]> = [
  [0, 'berdiri'], [0.5, 'berdiri'], [1.2, 'takbir'], [1.9, 'takbir'], [2.6, 'sedekap'], [5.4, 'sedekap'],
  [5.9, 'takbir'], [6.3, 'takbir'], [7.1, 'rukuk'], [8.9, 'rukuk'],
  [9.6, 'takbir'], [10.0, 'takbir'], [10.6, 'itidal'], [11.6, 'itidal'],
  [12.3, 'berlutut'], [13.0, 'sujud'], [14.9, 'sujud'],
  [15.8, 'duduk'], [17.2, 'duduk'],
  [18.1, 'sujud'], [20.0, 'sujud'],
  [20.9, 'tasyahud'], [23.6, 'tasyahud'],
  [24.3, 'salamKanan'], [25.2, 'salamKanan'], [25.9, 'salamKiri'], [26.8, 'salamKiri'], [27.4, 'duduk'], [28.6, 'duduk'],
];
export const DURASI_SHOLAT = 28.6;

function poseSholat(t: number): PoseInti & {tahap: string} {
  const u = t % DURASI_SHOLAT;
  let i = 0;
  while (i < URUTAN_SHOLAT.length - 1 && URUTAN_SHOLAT[i + 1][0] <= u) i++;
  const [t0, a] = URUTAN_SHOLAT[i];
  const [t1, b] = URUTAN_SHOLAT[Math.min(URUTAN_SHOLAT.length - 1, i + 1)];
  const k = t1 > t0 ? mudah((u - t0) / (t1 - t0)) : 0;
  return {...campur(SHOLAT[a], SHOLAT[b], k), tahap: k < 0.5 ? a : b};
}

/** Gerak acak halus (jumlah gelombang tak sebanding) → tidak terasa berulang seperti mesin. Nilai ±1. */
const bising = (t: number, s: number) => Math.sin(t + s) * 0.5 + Math.sin(t * 1.73 + s * 2.1) * 0.3 + Math.sin(t * 2.91 + s * 0.7) * 0.2;
/** Sesekali melirik/menoleh lalu kembali (±1, kebanyakan 0). */
const lirik = (t: number, s: number) => {
  const u = (t * 0.17 + s * 0.31) % 1;
  return u < 0.12 ? Math.sin((u / 0.12) * Math.PI) * (Math.sin(s * 9 + Math.floor(t * 0.17 + s * 0.31)) > 0 ? 1 : -1) : 0;
};
const mudah = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export type CaraDuduk = 'singgasana' | 'kursi' | 'lantai';

export function hitungPose(aksi: Aksi, t: number, seed: number, duduk?: CaraDuduk): Pose {
  if (aksi === 'duduk' && !duduk) duduk = 'kursi';
  const fase = seed * 1.7;
  const napas = 1 + Math.sin(t * 2.4 + fase) * 0.012;
  const bob = Math.sin(t * 2.4 + fase) * 2;
  const p: Pose = {
    depan: {bahu: 10, siku: 10},
    belakang: {bahu: -10, siku: -10},
    kakiDepan: {paha: 4, lutut: 0},
    kakiBelakang: {paha: -4, lutut: 0},
    badan: 0,
    kepala: Math.sin(t * 1.3 + fase) * 2,
    naik: bob,
    geser: 0,
    aura: 0,
    napas,
  };
  switch (aksi) {
    case 'diam': {
      // diam yang hidup: berat badan berpindah pelan, lengan ikut napas, kepala sesekali menoleh/mengangguk
      const w = bising(t * 0.32, fase);
      p.kakiDepan = {paha: 4 + w * 3.5, lutut: -Math.max(0, -w) * 6};
      p.kakiBelakang = {paha: -4 + w * 3.5, lutut: -Math.max(0, w) * 6};
      p.badan = -w * 2.2 + bising(t * 0.5, fase + 5) * 1.2;
      const tarik = (napas - 1) * 160;
      p.depan = {bahu: 9 + tarik + bising(t * 0.55, fase + 1) * 4, siku: 14 + bising(t * 0.7, fase + 2) * 6};
      p.belakang = {bahu: -9 - tarik + bising(t * 0.5, fase + 3) * 4, siku: -14 + bising(t * 0.65, fase + 4) * 6};
      p.kepala = bising(t * 0.42, fase + 6) * 5 + lirik(t, fase) * 4;
      break;
    }
    case 'bicara': {
      // bicara dengan "ketukan" isyarat: tangan naik → bertahan sambil bergetar halus → turun; kadang dua tangan terbuka
      const P = 2.3;
      const u = (t + fase) / P;
      const n = Math.floor(u);
      const f = u - n;
      const acakKetuk = (k: number) => ((Math.sin(k * 12.9898 + fase * 78.233) * 43758.5453) % 1 + 1) % 1;
      const kuat = 0.55 + acakKetuk(n) * 0.45;
      const dua = acakKetuk(n + 31) > 0.62;
      const env = f < 0.3 ? mudah(f / 0.3) : f < 0.72 ? 1 : 1 - mudah((f - 0.72) / 0.28);
      const getar = bising(t * 2.2, fase + 2) * 6 * env;
      p.depan = {bahu: 14 + 46 * env * kuat + getar, siku: 22 + 62 * env * kuat + bising(t * 1.8, fase) * 8};
      p.belakang = dua ? {bahu: -12 - 40 * env * kuat - getar, siku: -20 - 50 * env * kuat} : {bahu: -9 + bising(t * 0.6, fase + 3) * 4, siku: -16};
      // angguk kecil di awal tiap ketukan + condong sedikit ke lawan bicara
      const angguk = f < 0.35 ? Math.sin((f / 0.35) * Math.PI) * 5 * kuat : 0;
      p.kepala = bising(t * 0.9, fase + 6) * 3.5 + angguk;
      p.badan = 2.5 * env * kuat + bising(t * 0.4, fase + 5) * 1.5;
      const w = bising(t * 0.3, fase + 7);
      p.kakiDepan = {paha: 4 + w * 3, lutut: -Math.max(0, -w) * 5};
      p.kakiBelakang = {paha: -4 + w * 3, lutut: -Math.max(0, w) * 5};
      break;
    }
    case 'berjalan': {
      const w = t * 7;
      const s = Math.sin(w);
      p.kakiDepan = {paha: 24 * s, lutut: -Math.max(0, Math.cos(w)) * 28};
      p.kakiBelakang = {paha: -24 * s, lutut: -Math.max(0, -Math.cos(w)) * 28};
      p.depan = {bahu: -22 * s, siku: 18};
      p.belakang = {bahu: 22 * s, siku: 18};
      p.naik = -Math.abs(Math.cos(w)) * 8;
      p.badan = 3;
      break;
    }
    case 'berlari': {
      const w = t * 12;
      const s = Math.sin(w);
      p.kakiDepan = {paha: 45 * s, lutut: -Math.max(0, Math.cos(w)) * 70 - 10};
      p.kakiBelakang = {paha: -45 * s, lutut: -Math.max(0, -Math.cos(w)) * 70 - 10};
      p.depan = {bahu: -50 * s, siku: 80};
      p.belakang = {bahu: 50 * s, siku: 80};
      p.naik = -Math.abs(Math.cos(w)) * 22;
      p.badan = 14;
      break;
    }
    case 'menunjuk': {
      const k = mudah(t / 0.45);
      p.depan = {bahu: 10 + 82 * k, siku: 10 - 12 * k};
      p.badan = 3 * k;
      break;
    }
    case 'terkejut': {
      const k = mudah(t / 0.25);
      const getar = Math.sin(t * 45) * 3 * Math.max(0, 1 - t);
      p.depan = {bahu: 10 + 125 * k, siku: 10 + 25 * k};
      p.belakang = {bahu: -10 - 125 * k, siku: -10 - 25 * k};
      p.badan = -8 * k;
      p.naik = -18 * Math.sin(Math.min(1, t / 0.35) * Math.PI) + bob;
      p.geser = getar - 14 * k;
      break;
    }
    case 'angkat-pedang': {
      const k = mudah(t / 0.7);
      p.depan = {bahu: 10 + 165 * k, siku: 10 - 10 * k};
      p.belakang = {bahu: -10 - 25 * k, siku: -30 * k};
      p.kakiDepan = {paha: 4 + 10 * k, lutut: 0};
      p.kakiBelakang = {paha: -4 - 10 * k, lutut: 0};
      p.badan = -4 * k;
      p.kepala = -6 * k;
      p.aura = k;
      break;
    }
    case 'menyerang': {
      const periode = 0.9;
      const u = (t % periode) / periode;
      const ayun = u < 0.35 ? mudah(u / 0.35) : 1 - mudah((u - 0.35) / 0.65) * 0.0;
      const ang = u < 0.35 ? 160 - 0 * ayun : 160 - 125 * mudah((u - 0.35) / 0.25);
      p.depan = {bahu: Math.max(35, ang), siku: 5};
      p.belakang = {bahu: -45, siku: -50};
      p.kakiDepan = {paha: 32, lutut: -22};
      p.kakiBelakang = {paha: -34, lutut: 12};
      p.badan = 10 + 8 * Math.sin(u * Math.PI);
      p.naik = 18;
      p.geser = 20 * Math.sin(u * Math.PI);
      p.aura = 0.4;
      break;
    }
    case 'siaga': {
      p.depan = {bahu: 55 + Math.sin(t * 2) * 4, siku: 55};
      p.belakang = {bahu: -40, siku: -75};
      p.kakiDepan = {paha: 22, lutut: -18};
      p.kakiBelakang = {paha: -22, lutut: 14};
      p.naik = 16 + bob;
      p.badan = 5;
      break;
    }
    case 'menunduk': {
      p.kepala = 16;
      p.badan = 8;
      p.depan = {bahu: 4, siku: 6};
      p.belakang = {bahu: -4, siku: -4};
      p.naik = 4 + bob * 0.5;
      break;
    }
    case 'melompat': {
      const periode = 1.1;
      const u = (t % periode) / periode;
      const tinggi = Math.sin(u * Math.PI);
      p.naik = -150 * tinggi;
      p.kakiDepan = {paha: 40 * tinggi, lutut: -70 * tinggi};
      p.kakiBelakang = {paha: -10 * tinggi, lutut: -40 * tinggi};
      p.depan = {bahu: 40 + 110 * tinggi, siku: 10};
      p.belakang = {bahu: -40 - 110 * tinggi, siku: -10};
      break;
    }
    case 'meditasi': {
      p.kakiDepan = {paha: 85, lutut: -150};
      p.kakiBelakang = {paha: -85, lutut: 150};
      p.depan = {bahu: 22, siku: 85};
      p.belakang = {bahu: -22, siku: -85};
      p.naik = 105 - 18 - Math.sin(t * 1.6) * 12;
      p.aura = 0.75 + Math.sin(t * 3) * 0.25;
      p.kepala = 0;
      break;
    }
    case 'berjaga': {
      // berdiri tegap memegang tombak/senjata tegak di sisi badan
      p.depan = {bahu: 24, siku: 146 + Math.sin(t * 1.2 + fase) * 2};
      p.belakang = {bahu: -6, siku: -8};
      p.kakiDepan = {paha: 7, lutut: 0};
      p.kakiBelakang = {paha: -7, lutut: 0};
      p.kepala = -2;
      p.naik = bob * 0.4;
      break;
    }
    case 'terikat':
    case 'dilontarkan': {
      // tangan terikat rapat di sisi badan, kaki rapat; kepala menengadah tenang
      p.depan = {bahu: 3, siku: 2};
      p.belakang = {bahu: -3, siku: -2};
      p.kakiDepan = {paha: 2, lutut: 0};
      p.kakiBelakang = {paha: -2, lutut: 0};
      p.kepala = -6 + Math.sin(t * 1.1 + fase) * 2;
      p.badan = Math.sin(t * 1.4 + fase) * 1.5;
      p.naik = bob * 0.3;
      break;
    }
    case 'berdoa': {
      // menengadahkan kedua tangan di depan dada/wajah, kepala sedikit mendongak
      const k = mudah(t / 0.6);
      p.depan = {bahu: 10 + 32 * k, siku: 10 + 92 * k + Math.sin(t * 1.5 + fase) * 2};
      p.belakang = {bahu: 8 + 22 * k, siku: 8 + 100 * k};
      p.kakiDepan = {paha: 3, lutut: 0};
      p.kakiBelakang = {paha: -3, lutut: 0};
      p.kepala = -12 * k;
      p.badan = -2 * k;
      p.aura = 0.35 * k + 0.1 * Math.sin(t * 2);
      p.naik = bob * 0.4;
      break;
    }
    case 'memalu': {
      // mengangkat palu → memukul cepat ke depan → tertahan sebentar (memaku papan), tangan belakang menahan paku
      const periode = 0.95;
      const u = ((t + fase * 0.37) % periode) / periode;
      let bahu: number;
      let siku: number;
      if (u < 0.55) {
        const k = mudah(u / 0.55);
        bahu = 55 + 85 * k;
        siku = 35 + 50 * k;
      } else if (u < 0.68) {
        const k = mudah((u - 0.55) / 0.13);
        bahu = 140 - 92 * k;
        siku = 85 - 55 * k;
      } else {
        const k = mudah((u - 0.68) / 0.32);
        bahu = 48 + 7 * k + Math.sin(k * Math.PI) * 3;
        siku = 30 + 5 * k;
      }
      p.depan = {bahu, siku};
      p.belakang = {bahu: 62, siku: 28};
      p.badan = u >= 0.55 && u < 0.75 ? 9 : 5;
      p.kepala = 6;
      p.kakiDepan = {paha: 14, lutut: -6};
      p.kakiBelakang = {paha: -12, lutut: 4};
      break;
    }
    case 'melempar': {
      // mengayun ke belakang lalu melempar ke depan (kayu bakar ke api), berulang
      const periode = 1.4;
      const u = ((t + fase * 0.3) % periode) / periode;
      let bahu: number;
      if (u < 0.45) bahu = 20 - 85 * mudah(u / 0.45);
      else if (u < 0.6) bahu = -65 + 215 * mudah((u - 0.45) / 0.15);
      else bahu = 150 - 100 * mudah((u - 0.6) / 0.4);
      p.depan = {bahu, siku: u < 0.45 ? 50 : 15};
      p.belakang = {bahu: -20 + (u > 0.45 && u < 0.7 ? -25 : 0), siku: -30};
      p.kakiDepan = {paha: 20, lutut: -10};
      p.kakiBelakang = {paha: -20, lutut: 8};
      p.badan = u < 0.45 ? -8 * mudah(u / 0.45) : u < 0.6 ? -8 + 24 * mudah((u - 0.45) / 0.15) : 16 - 16 * mudah((u - 0.6) / 0.4);
      p.naik = 10;
      break;
    }
    case 'tercebur': {
      // setengah badan di air: tangan menggapai-gapai bergantian
      const a = Math.sin(t * 5 + fase);
      p.depan = {bahu: 120 + 35 * a, siku: 30 + 20 * a};
      p.belakang = {bahu: -120 + 35 * a, siku: -30 + 20 * a};
      p.badan = 4 * a;
      p.kepala = -8 + 4 * Math.sin(t * 3 + fase);
      p.naik = Math.sin(t * 2.3 + fase) * 6;
      break;
    }
    case 'sholat': {
      const q = poseSholat(t);
      Object.assign(p, {kakiDepan: q.kakiDepan, kakiBelakang: q.kakiBelakang, badan: q.badan, kepala: q.kepala, naik: q.naik, geser: q.geser, tanganDepan: q.tD, tanganBelakang: q.tB, toleh: q.toleh, tahap: q.tahap, arahSiku: q.siku});
      p.napas = 1 + (napas - 1) * 0.5;
      break;
    }
    case 'mengaji': {
      // bersila di depan rehal, badan condong & berayun pelan, telunjuk menyusuri baris (kanan → kiri)
      const ayun = Math.sin(t * 1.7 + fase);
      p.kakiDepan = {paha: 85, lutut: -150};
      p.kakiBelakang = {paha: -85, lutut: 150};
      p.naik = 87;
      p.badan = 13 + ayun * 3;
      p.kepala = 14 + ayun * 2;
      const baris = (t * 0.55 + fase) % 1; // satu baris ±1,8 dtk
      p.tanganDepan = [192 - 70 * mudah(baris / 0.92), -84 + Math.floor((t * 0.55 + fase) % 5) * 7];
      p.tanganBelakang = [110, -6];
      p.tahap = 'mengaji';
      break;
    }
    case 'bertasbih': {
      // bersila, tangan kanan memutar butir tasbih di depan dada, tangan kiri di lutut
      const ayun = Math.sin(t * 1.3 + fase);
      p.kakiDepan = {paha: 85, lutut: -150};
      p.kakiBelakang = {paha: -85, lutut: 150};
      p.naik = 87;
      p.badan = 3 + ayun * 1.5;
      p.kepala = 10 + ayun * 2;
      const klik = (t * 1.8) % 1;
      p.tanganDepan = [92, -128 + (klik < 0.2 ? Math.sin((klik / 0.2) * Math.PI) * 4 : 0)];
      p.tanganBelakang = [78, -24];
      p.aura = 0.18 + 0.08 * Math.sin(t * 2);
      p.tahap = 'bertasbih';
      break;
    }
    case 'jatuh': {
      const k = mudah(t / 0.5);
      p.kakiDepan = {paha: 70 * k, lutut: -100 * k};
      p.kakiBelakang = {paha: -15 * k, lutut: 30 * k};
      p.badan = 22 * k;
      p.kepala = 14 * k;
      p.depan = {bahu: 25 * k, siku: 30 * k};
      p.belakang = {bahu: -5, siku: -10};
      p.naik = 62 * k;
      break;
    }
  }
  if (duduk && !['berjalan', 'berlari', 'melompat', 'jatuh', 'meditasi', 'sholat'].includes(aksi) && !(duduk === 'lantai' && (aksi === 'mengaji' || aksi === 'bertasbih'))) {
    if (duduk === 'lantai') {
      // bersila
      p.kakiDepan = {paha: 85, lutut: -150};
      p.kakiBelakang = {paha: -85, lutut: 150};
      p.naik = 87 + bob * 0.3;
    } else {
      // duduk tegak di kursi/singgasana: paha mendatar, betis tegak, telapak menapak lantai
      p.kakiDepan = {paha: 86, lutut: -84};
      p.kakiBelakang = {paha: 80, lutut: -76};
      p.naik = 75 + bob * 0.3;
    }
    p.geser = 0;
    p.badan = Math.max(-6, Math.min(8, p.badan));
    if ((aksi === 'mengaji' || aksi === 'bertasbih') && p.tanganDepan) {
      // duduk di kursi: mushaf/tasbih dipegang di depan dada
      p.badan = Math.min(p.badan, 6);
      if (aksi === 'mengaji') {
        p.tanganDepan = [118, -150];
        p.tanganBelakang = [96, -146];
      }
    }
    if (aksi === 'duduk' || aksi === 'diam') {
      // tangan bertumpu di sandaran / pangkuan, dagu terangkat (wibawa)
      p.depan = {bahu: 38, siku: 52};
      p.belakang = {bahu: 30, siku: 40};
      p.kepala = -3 + Math.sin(t * 1.1 + fase) * 1.5;
    }
  }
  if (p.tanganDepan) p.depan = ik(posisiBahu(true, p.badan), p.tanganDepan, p.badan, p.arahSiku);
  if (p.tanganBelakang) p.belakang = ik(posisiBahu(false, p.badan), p.tanganBelakang, p.badan, p.arahSiku);
  return p;
}
