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
}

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
    case 'diam':
      break;
    case 'bicara': {
      const g = Math.sin(t * 3.1 + fase);
      p.depan = {bahu: 30 + g * 14, siku: 55 + Math.sin(t * 4.3) * 15};
      p.belakang = {bahu: -8 + Math.max(0, -g) * -10, siku: -15};
      p.kepala = Math.sin(t * 2.6) * 4;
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
  if (duduk && !['berjalan', 'berlari', 'melompat', 'jatuh', 'meditasi'].includes(aksi)) {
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
    if (aksi === 'duduk' || aksi === 'diam') {
      // tangan bertumpu di sandaran / pangkuan, dagu terangkat (wibawa)
      p.depan = {bahu: 38, siku: 52};
      p.belakang = {bahu: 30, siku: 40};
      p.kepala = -3 + Math.sin(t * 1.1 + fase) * 1.5;
    }
  }
  return p;
}
