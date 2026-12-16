// Membaca deskripsi tokoh dari naskah ("Pakaian: jubah biru tua bersulam emas, celana putih.
// Aksesoris: mahkota emas, keris di pinggang, kalung mutiara") lalu menerapkannya ke desain karakter.
// Hanya yang DISEBUT yang diubah; sisanya tetap hasil rancangan otomatis.
import type {DesainKarakter, JenisPakaian, TutupKepala} from './tipe';
import {senjataDisebut} from './senjata';

/** Kata warna → hex. Urutan: frasa panjang dulu ("biru tua" sebelum "biru"). */
const WARNA: Array<[string, string]> = [
  ['merah marun', '#7a1f2b'],
  ['merah tua', '#8a1f1f'],
  ['merah muda', '#e07aa0'],
  ['merah darah', '#8a1010'],
  ['biru tua', '#1a2f5a'],
  ['biru gelap', '#1a2f5a'],
  ['biru dongker', '#1a2550'],
  ['biru laut', '#1f4a8a'],
  ['biru muda', '#6aa0d0'],
  ['biru langit', '#7ab0e0'],
  ['hijau tua', '#1f4a2f'],
  ['hijau lumut', '#4a5a2a'],
  ['hijau muda', '#6aa84f'],
  ['cokelat tua', '#4a2c17'],
  ['coklat tua', '#4a2c17'],
  ['cokelat muda', '#a07a52'],
  ['coklat muda', '#a07a52'],
  ['kuning langsat', '#f1c79e'],
  ['abu-abu', '#8a8f96'],
  ['sawo matang', '#c68a5a'],
  ['keemasan', '#f2c14e'],
  ['keperakan', '#c0c6cc'],
  ['kehitaman', '#2a2a2e'],
  ['kemerahan', '#b0402e'],
  ['marun', '#7a1f2b'],
  ['merah', '#c0392b'],
  ['pink', '#e07aa0'],
  ['jingga', '#e07a2a'],
  ['oranye', '#e07a2a'],
  ['oren', '#e07a2a'],
  ['kuning', '#e8c547'],
  ['emas', '#f2c14e'],
  ['hijau', '#2d6a4f'],
  ['tosca', '#2a9a8a'],
  ['toska', '#2a9a8a'],
  ['biru', '#2f5a9a'],
  ['nila', '#2a3a7a'],
  ['navy', '#1a2550'],
  ['ungu', '#5a2a7a'],
  ['lembayung', '#7a4a8a'],
  ['cokelat', '#6b4226'],
  ['coklat', '#6b4226'],
  ['krem', '#e8dcc0'],
  ['gading', '#efe4c8'],
  ['putih', '#f2f2ee'],
  ['hitam', '#1e1e22'],
  ['abu', '#8a8f96'],
  ['kelabu', '#8a8f96'],
  ['perak', '#c0c6cc'],
  ['red', '#c0392b'],
  ['blue', '#2f5a9a'],
  ['green', '#2d6a4f'],
  ['gold', '#f2c14e'],
  ['golden', '#f2c14e'],
  ['white', '#f2f2ee'],
  ['black', '#1e1e22'],
  ['purple', '#5a2a7a'],
  ['yellow', '#e8c547'],
  ['brown', '#6b4226'],
  ['silver', '#c0c6cc'],
];

/** Cari warna pertama di teks (setelah posisi `dari`). */
function warnaDi(teks: string, dari = 0): string | undefined {
  const t = teks.slice(dari);
  let terbaik: {i: number; hex: string; p: number} | undefined;
  for (const [kata, hex] of WARNA) {
    const m = new RegExp(`(^|[^a-z])${kata.replace(/-/g, '\\-')}(?![a-z])`).exec(t);
    if (m) {
      const i = m.index + m[1].length;
      if (!terbaik || i < terbaik.i || (i === terbaik.i && kata.length > terbaik.p)) terbaik = {i, hex, p: kata.length};
    }
  }
  return terbaik?.hex;
}

interface Barang {
  re: RegExp;
  terap: (d: DesainKarakter, warna: string | undefined, klausa: string) => void;
}

const tutup = (jenis: TutupKepala, bawaan?: string) => (d: DesainKarakter, w: string | undefined) => {
  d.tutupKepala = jenis;
  const c = w ?? bawaan;
  if (c) d.warnaTutup = c;
};

const pakaianJenis = (jenis: JenisPakaian) => (d: DesainKarakter, w: string | undefined, k: string) => {
  d.pakaian = jenis;
  if (w) d.baju = w;
  const aksen = /(bersulam|sulaman|berhias|bermotif|motif|bergaris|bertepi|lis|list|renda|bordir)\s+([a-z -]+)/.exec(k);
  const wa = aksen ? warnaDi(aksen[2]) : undefined;
  if (wa) d.bajuAksen = wa;
};

// Urutan penting: yang lebih spesifik dulu.
const BARANG: Barang[] = [
  {re: /jubah kebesaran|jubah raja|jubah panjang di punggung|mantel|jubah berekor|\bcape\b|\bcloak\b/, terap: (d, w) => (d.jubahBesar = w ?? d.jubahBesar ?? '#5a1424')},
  {re: /ikat kepala|\biket\b|\budeng\b|destar|totopong|bandana/, terap: (d, w) => (d.ikatKepala = w ?? '#c0392b')},
  {re: /\bmahkota\b|\bcrown\b|\btiara\b/, terap: tutup('mahkota', '#f2c14e')},
  {re: /\bblangkon\b/, terap: tutup('blangkon', '#4a2f22')},
  {re: /\bcaping\b|topi bambu|topi petani/, terap: tutup('caping', '#c9a45a')},
  {re: /\bpeci\b|\bkopiah\b|\bsongkok\b/, terap: tutup('peci', '#1e1e22')},
  {re: /\bsorban\b|\bsurban\b|\bturban\b/, terap: tutup('sorban', '#f2f2ee')},
  {re: /\bhelm\b|topi baja|ketopong|\bhelmet\b/, terap: tutup('helm', '#9aa3ad')},
  {re: /kerudung|jilbab|\bhijab\b|tudung kepala/, terap: tutup('kerudung', '#f2f2ee')},
  {re: /selendang|sampur|\bsyal\b|\bscarf\b/, terap: (d, w) => (d.selendang = w ?? '#f2c14e')},
  {re: /kalung|perhiasan|\bmanik|\bmutiara|\bnecklace\b/, terap: (d, w, k) => (d.kalung = w ?? (/mutiara/.test(k) ? '#f2f2ee' : '#f2c14e'))},
  {re: /ikat pinggang|\bsabuk\b|\bstagen\b|\bbelt\b/, terap: (d, w) => w && (d.sabuk = w)},
  {re: /\bsepatu\b|\bsandal\b|terompah|selop|\bboots?\b/, terap: (d, w) => w && (d.sepatu = w)},
  {re: /\bzirah\b|baju besi|baju perang|\barmor\b/, terap: pakaianJenis('zirah')},
  {re: /\bjubah\b|\bgamis\b|\brobe\b/, terap: pakaianJenis('jubah')},
  {re: /\bkebaya\b|\bkemben\b|\bjarik\b|\bjarit\b|\bkain panjang\b|\bbatik\b|\bsarung\b|\bdodot\b|\bbeskap\b|\bsurjan\b/, terap: (d, w, k) => {
    // kebaya/beskap = atasan; jarik/sarung = bawahan bila disebut bersama atasan lain
    if (/\b(jarik|jarit|sarung|kain panjang)\b/.test(k) && !/\b(kebaya|beskap|surjan|kemben)\b/.test(k)) {
      d.pakaian = 'kain';
      if (w) d.celana = w;
      return;
    }
    pakaianJenis('kain')(d, w, k);
  }},
  {re: /\bcelana\b|\bpants\b|\btrousers\b/, terap: (d, w) => w && (d.celana = w)},
  {re: /\bbaju\b|\bkemeja\b|\batasan\b|\bpakaian\b|\bbusana\b|\btunik\b|\brompi\b|\bshirt\b/, terap: (d, w, k) => {
    if (w) d.baju = w;
    const aksen = /(bersulam|sulaman|berhias|bermotif|motif|bergaris|bertepi|lis|list|renda|bordir)\s+([a-z -]+)/.exec(k);
    const wa = aksen ? warnaDi(aksen[2]) : undefined;
    if (wa) d.bajuAksen = wa;
  }},
];

export interface HasilBusana {
  desain: DesainKarakter;
  diubah: string[];
}

/** Terapkan deskripsi penampilan dari naskah ke salinan desain. */
export function terapkanDeskripsi(asal: DesainKarakter, deskripsi?: string): HasilBusana {
  const d: DesainKarakter = JSON.parse(JSON.stringify(asal));
  const diubah: string[] = [];
  const teks = (deskripsi ?? '').toLowerCase().replace(/\s+/g, ' ');
  if (!teks.trim()) return {desain: d, diubah};
  const sebelum = JSON.stringify(d);
  // Bagian "Suara: …" bukan penampilan.
  const tampil = teks.replace(/suara(nya)?\s*[:=][^.;]*/g, ' ');
  // Pecah per klausa: koma, titik, titik koma, "dan", "serta", "dengan".
  const klausa = tampil.split(/[.;,]|\bdan\b|\bserta\b|\bdengan\b|\bmemakai\b|\bmengenakan\b|\bmembawa\b/).map((k) => k.trim()).filter(Boolean);
  for (const k of klausa) {
    const isi = k.replace(/^(pakaian|busana|kostum|penampilan|aksesoris|aksesori|ciri|ciri-ciri|atribut|perlengkapan)\s*:\s*/, '');
    for (const b of BARANG) {
      const m = b.re.exec(isi);
      if (!m) continue;
      b.terap(d, warnaDi(isi, m.index + m[0].length) ?? warnaDi(isi.slice(0, m.index)), isi);
      break; // satu barang utama per klausa
    }
    // rambut
    const rambut = /rambut\s*([a-z -]*)/.exec(isi);
    if (rambut) {
      const r = rambut[1];
      if (/botak|gundul/.test(r)) d.gayaRambut = 'botak';
      else if (/sanggul|konde/.test(r)) d.gayaRambut = 'sanggul';
      else if (/kepang/.test(r)) d.gayaRambut = 'kepang';
      else if (/diikat|ikat|kuncir|ekor kuda/.test(r)) d.gayaRambut = 'ikat';
      else if (/panjang|terurai|gondrong/.test(r)) d.gayaRambut = 'panjang';
      else if (/pendek|cepak|rapi/.test(r)) d.gayaRambut = 'pendek';
      else if (/acak|berantakan|kusut|liar/.test(r)) d.gayaRambut = 'acak';
      const w = /uban|beruban/.test(r) ? '#d8d8d4' : warnaDi(r);
      if (w) d.rambut = w === '#f2f2ee' ? '#e8e6e0' : w;
    } else if (/\b(botak|gundul|kepala plontos)\b/.test(isi)) d.gayaRambut = 'botak';
    else if (/\b(sanggul|konde)\b/.test(isi)) d.gayaRambut = 'sanggul';
    // jenggot / kumis
    if (/tanpa (jenggot|janggut|kumis)|klimis|dicukur bersih/.test(isi)) d.jenggot = 'tidak';
    else if (/(jenggot|janggut)\s*(panjang|lebat|putih)|berjenggot panjang/.test(isi)) d.jenggot = 'panjang';
    else if (/jenggot|janggut|kumis|brewok|berewok|cambang/.test(isi)) d.jenggot = 'tipis';
    // kulit
    const kulit = /kulit\s*([a-z ]+)/.exec(isi);
    if (kulit) {
      const kk = kulit[1];
      const w = /sawo matang/.test(kk) ? '#c68a5a' : /gelap|hitam|legam|cokelat|coklat/.test(kk) ? '#9a6640' : /pucat/.test(kk) ? '#ead8c8' : /putih|langsat|terang/.test(kk) ? '#f1c79e' : undefined;
      if (w) d.kulit = w;
    }
    if (/\b(topeng|cadar|penutup wajah|masker|bercadar|bertopeng)\b/.test(isi)) d.topeng = true;
    if (/\b(lusuh|compang|bertambal|tambalan|robek|sobek|kumal)\b/.test(isi)) d.tambalan = true;
    if (/\b(mewah|megah|indah|baru|bersih)\b/.test(isi) && /\b(baju|pakaian|busana|jubah|kebaya)\b/.test(isi)) d.tambalan = false;
    if (/bertubuh (tinggi|besar|kekar)|tinggi besar|badan besar|raksasa/.test(isi)) d.tinggi = 1.08;
    if (/bertubuh (kecil|mungil|pendek)|badan kecil/.test(isi)) d.tinggi = 0.85;
    if (/\b(tembus pandang|transparan|bercahaya|melayang|arwah|hantu)\b/.test(isi)) d.tembus = true;
  }
  if (/\b(beruban|rambut putih|renta)\b/.test(tampil) && !/rambut\s*(hitam|cokelat|coklat|merah)/.test(tampil)) d.rambut = '#d8d8d4';
  const senjata = senjataDisebut(tampil);
  if (senjata) d.senjata = senjata;
  const sesudah = JSON.stringify(d);
  if (sebelum !== sesudah) {
    const a = JSON.parse(sebelum) as Record<string, unknown>;
    for (const [k, v] of Object.entries(d)) if (JSON.stringify(a[k]) !== JSON.stringify(v)) diubah.push(k);
  }
  return {desain: d, diubah};
}
