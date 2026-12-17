// Membaca deskripsi tokoh dari naskah ("Pakaian: jubah biru tua bersulam emas, celana putih.
// Aksesoris: mahkota emas, keris di pinggang, kalung mutiara") lalu menerapkannya ke desain karakter.
// Hanya yang DISEBUT yang diubah; sisanya tetap hasil rancangan otomatis.
import type {DesainKarakter, JenisPakaian, TutupKepala} from './tipe';
import {senjataDisebut} from './senjata';
import {alatDisebut} from './alat';
import {tebakProfesi, terapkanProfesi} from './profesi';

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
  const sama = d.tutupKepala === jenis && d.warnaTutup;
  d.tutupKepala = jenis;
  const c = w ?? (sama ? undefined : bawaan);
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
const aksenJadi = (jenis: JenisPakaian, bawaanAksen?: string) => (d: DesainKarakter, w: string | undefined) => {
  // rompi/celemek: warna yang disebut adalah warna rompi/celemeknya (di atas baju)
  d.pakaian = jenis;
  d.bajuAksen = w ?? bawaanAksen ?? d.bajuAksen;
};

const atasanDalam = (jenis: JenisPakaian) => (d: DesainKarakter, w: string | undefined, k: string) => {
  const luar = d.pakaian ?? 'baju';
  if (luar === 'jas' || luar === 'jas-lab') { if (w) d.bajuAksen = w; }
  else if (luar === 'rompi' || luar === 'celemek' || luar === 'jaket') { if (w) d.baju = w; }
  else pakaianJenis(jenis)(d, w, k);
};

const BARANG: Barang[] = [
  // ── busana profesi / modern (lebih spesifik dulu) ──
  {re: /jas (putih|dokter|lab|laboratorium)|jas lab|snelli/, terap: (d, w) => Object.assign(d, {pakaian: 'jas-lab', baju: w && w !== '#f2f2ee' ? w : '#fbfbf8'})},
  {re: /jas almamater|jaket almamater|\bjaket\b|\bhoodie\b|\bsweter\b|\bsweater\b|jas hujan|\bparka\b/, terap: pakaianJenis('jaket')},
  {re: /\bjas\b|\bblazer\b|\bsetelan\b|\btuksedo\b|\btuxedo\b|\btoga\b/, terap: pakaianJenis('jas')},
  {re: /\bloreng\b|\bkamuflase\b|\bdoreng\b|seragam (tentara|tni|militer)/, terap: (d, w) => Object.assign(d, {pakaian: 'loreng', baju: w ?? '#5a6b3a'})},
  {re: /kemeja batik|baju batik|\bbatik\b(?! tulis)/, terap: (d, w, k) => {
    if (/\b(jarik|sarung|kain panjang|kebaya|beskap)\b/.test(k)) return pakaianJenis('kain')(d, w, k);
    d.pakaian = 'batik';
    if (w) d.baju = w;
  }},
  {re: /\bseragam\b|\bwearpack\b|\bcoverall\b/, terap: pakaianJenis('seragam')},
  {re: /\brompi\b|\bvest\b/, terap: aksenJadi('rompi', '#e86a1a')},
  {re: /\bcelemek\b|\bapron\b|\bclemek\b/, terap: aksenJadi('celemek', '#f2f2ee')},
  {re: /\bkemeja\b|\bhem\b|\bblus\b|\bblouse\b/, terap: atasanDalam('kemeja')},
  {re: /\bkaos\b|\bkaus\b|\bt-shirt\b|\bjersey\b|\bjersei\b/, terap: atasanDalam('kaos')},
  {re: /helm (proyek|kuning|safety|keselamatan|pemadam)|safety helmet/, terap: tutup('helm-proyek', '#f2c14e')},
  {re: /helm (motor|ojol|ojek|full ?face|teropong)/, terap: tutup('helm-motor', '#1f9a4a')},
  {re: /helm astronot|baju astronot|helm kaca/, terap: tutup('helm-astronot')},
  {re: /\bbaret\b/, terap: tutup('baret', '#7a1f2b')},
  {re: /topi (polisi|dinas|pilot|satpam|tentara|militer|petugas|upacara|komando)|\bpet polisi\b/, terap: tutup('topi-dinas', '#4a3220')},
  {re: /topi (koki|chef|juru masak)/, terap: tutup('topi-koki', '#fbfbf8')},
  {re: /topi (penyihir|sihir|runcing|kerucut|tukang sihir)/, terap: tutup('topi-penyihir', '#2a1f4a')},
  {re: /topi perawat|topi suster/, terap: tutup('topi-perawat', '#fbfbf8')},
  {re: /topi (toga|wisuda)/, terap: tutup('topi-toga', '#1e1e22')},
  {re: /topi (koboi|cowboy|lebar|laken|fedora|bajak laut|petualang)/, terap: tutup('topi-lebar', '#8a5a32')},
  // ── busana Arab / Timur Tengah ──
  {re: /\bbisht\b|\bmisylah\b|jubah luar|jubah (berlis|bersulam|bertepi) emas|jubah (pembesar|bangsawan|kebesaran) arab/, terap: (d, w, k) => {
    d.pakaian = 'bisht';
    if (w) d.baju = w;
    const aksen = /(berlis|bersulam|bertepi|berhias|lis|bordir)\s+([a-z -]+)/.exec(k);
    d.bajuAksen = (aksen ? warnaDi(aksen[2]) : undefined) ?? '#f2c14e';
    if (!/^#(e|f|d)/i.test(d.celana)) d.celana = '#efe6d2';
  }},
  {re: /\babaya\b|\babaaya\b|\bburqa\b|\bburka\b/, terap: (d, w, k) => {
    pakaianJenis('abaya')(d, w ?? '#1e1e24', k);
    if (/\bburqa\b|\bburka\b/.test(k)) Object.assign(d, {tutupKepala: 'cadar', warnaTutup: w ?? '#1e1e22'});
  }},
  {re: /\bgamis\b|\bthawb\b|\bthobe\b|\bdishdasha\b|\bqamis\b|\bkamis\b/, terap: (d, w, k) => {
    // gamis di bawah bisht = baju dalam
    if (d.pakaian === 'bisht') { if (w) d.celana = w; }
    else pakaianJenis('gamis')(d, w, k);
  }},
  {re: /\bcadar\b|\bniqab\b|\bnikab\b|bercadar/, terap: tutup('cadar', '#1e1e22')},
  {re: /keffiyeh|kafiyeh|kaffiyeh|kufiyah|ghutrah|ghutra|shemagh|syimagh|sorban kain|kain kepala|\bigal\b|\bagal\b/, terap: tutup('keffiyeh', '#f3efe4')},
  {re: /sorban (raja|bertahta|berpermata|besar|kebesaran)|serban (raja|besar)/, terap: tutup('sorban-raja', '#f3efe4')},
  {re: /\bimamah\b|\bimamah\b|sorban (lilit|berekor|berjuntai|melilit)|\bammamah\b/, terap: tutup('imamah', '#f3efe4')},
  // ── busana tradisional / kerajaan ──
  {re: /jubah kebesaran|jubah raja|jubah panjang di punggung|mantel|jubah berekor|\bcape\b|\bcloak\b/, terap: (d, w) => (d.jubahBesar = w ?? d.jubahBesar ?? '#5a1424')},
  {re: /ikat kepala|\biket\b|\budeng\b|destar|totopong|bandana/, terap: (d, w) => (d.ikatKepala = w ?? '#c0392b')},
  {re: /\bmahkota\b|\bcrown\b|\btiara\b/, terap: tutup('mahkota', '#f2c14e')},
  {re: /\bblangkon\b/, terap: tutup('blangkon', '#4a2f22')},
  {re: /\bcaping\b|topi bambu|topi petani|topi nelayan/, terap: tutup('caping', '#c9a45a')},
  {re: /\btopi\b|\bcap\b|\bpet\b|\bkupluk\b|\bbeanie\b/, terap: tutup('topi', '#c0392b')},
  {re: /\bpeci\b|\bkopiah\b|\bsongkok\b/, terap: tutup('peci', '#1e1e22')},
  {re: /\bsorban\b|\bsurban\b|\bturban\b|\bserban\b/, terap: tutup('sorban', '#f2f2ee')},
  {re: /\bhelm\b|topi baja|ketopong|\bhelmet\b/, terap: tutup('helm', '#9aa3ad')},
  {re: /kerudung|jilbab|\bhijab\b|tudung kepala/, terap: tutup('kerudung', '#f2f2ee')},
  {re: /selendang|sampur|\bsyal\b|\bscarf\b/, terap: (d, w) => (d.selendang = w ?? '#f2c14e')},
  {re: /kalung|perhiasan|\bmanik|\bmutiara|\bnecklace\b/, terap: (d, w, k) => (d.kalung = w ?? (/mutiara/.test(k) ? '#f2f2ee' : '#f2c14e'))},
  {re: /ikat pinggang|\bsabuk\b|\bstagen\b|\bbelt\b/, terap: (d, w) => w && (d.sabuk = w)},
  {re: /\bsepatu\b|\bsandal\b|terompah|selop|\bboots?\b/, terap: (d, w) => w && (d.sepatu = w)},
  {re: /\bzirah\b|baju besi|baju perang|\barmor\b/, terap: pakaianJenis('zirah')},
  {re: /\bjubah\b|\brobe\b/, terap: pakaianJenis('jubah')},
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
  // Profesi yang disebut di deskripsi ("polisi lalu lintas", "dokter muda") → seragamnya dulu, lalu detail di bawah menimpanya.
  const profesi = tebakProfesi(teks);
  if (profesi && d.profesi !== profesi.id) {
    let n = 7;
    for (const c of d.id) n = (n * 31 + c.charCodeAt(0)) % 9973;
    const r = () => ((n = (n * 48271) % 2147483647) % 1000) / 1000;
    const perempuan = ['panjang', 'sanggul', 'kepang', 'kepang-dua', 'ikal'].includes(d.gayaRambut) || d.tutupKepala === 'kerudung' || d.tutupKepala === 'cadar';
    terapkanProfesi(d, profesi, {perempuan, tua: d.jenggot === 'panjang', anak: (d.tinggi ?? 1) < 0.85, r, teks});
  }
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
      else if (/kepang dua|dikepang dua|dua kepang/.test(r)) d.gayaRambut = 'kepang-dua';
      else if (/keriting|kribo|kriting/.test(r)) d.gayaRambut = 'keriting';
      else if (/ikal|bergelombang|berombak/.test(r)) d.gayaRambut = 'ikal';
      else if (/kuncir|ekor kuda/.test(r)) d.gayaRambut = 'kuncir';
      else if (/gondrong|sebahu/.test(r)) d.gayaRambut = 'gondrong';
      else if (/cepak|plontos|tipis sekali/.test(r)) d.gayaRambut = 'cepak';
      else if (/sanggul|konde/.test(r)) d.gayaRambut = 'sanggul';
      else if (/kepang/.test(r)) d.gayaRambut = 'kepang';
      else if (/diikat|ikat/.test(r)) d.gayaRambut = 'ikat';
      else if (/panjang|terurai/.test(r)) d.gayaRambut = 'panjang';
      else if (/pendek|rapi/.test(r)) d.gayaRambut = 'pendek';
      else if (/acak|berantakan|kusut|liar/.test(r)) d.gayaRambut = 'acak';
      const w = /uban|beruban/.test(r) ? '#d8d8d4' : warnaDi(r);
      if (w) d.rambut = w === '#f2f2ee' ? '#e8e6e0' : w;
    } else if (/\b(botak|gundul|kepala plontos)\b/.test(isi)) d.gayaRambut = 'botak';
    else if (/\b(sanggul|konde)\b/.test(isi)) d.gayaRambut = 'sanggul';
    // jenggot / kumis
    if (/klimis|dicukur bersih/.test(isi)) Object.assign(d, {jenggot: 'tidak', kumis: 'tidak'});
    else {
      if (/tanpa (jenggot|janggut)/.test(isi)) d.jenggot = 'tidak';
      else if (/(jenggot|janggut)\s*(panjang|putih|menjuntai)|berjenggot panjang/.test(isi)) d.jenggot = 'panjang';
      else if (/(jenggot|janggut)\s*(lebat|tebal|hitam lebat)|brewok|berewok|cambang/.test(isi)) d.jenggot = 'lebat';
      else if (/(jenggot|janggut)\s*(runcing|lancip|kambing|tajam)|jenggot kambing/.test(isi)) d.jenggot = 'runcing';
      else if (/(jenggot|janggut)\s*(pendek|rapi|tipis rapi)/.test(isi)) d.jenggot = 'pendek';
      else if (/jenggot|janggut/.test(isi)) d.jenggot = d.jenggot && d.jenggot !== 'tidak' ? d.jenggot : 'tipis';
      if (/tanpa kumis/.test(isi)) d.kumis = 'tidak';
      else if (/kumis\s*(melintang|baplang|panjang|melengkung|lancip)/.test(isi)) d.kumis = 'melintang';
      else if (/kumis\s*(tipis|kecil)/.test(isi)) d.kumis = 'tipis';
      else if (/kumis|berkumis/.test(isi)) d.kumis = 'tebal';
    }
    // kulit
    const kulit = /kulit\s*([a-z ]+)/.exec(isi);
    if (kulit) {
      const kk = kulit[1];
      const w = /sawo matang/.test(kk) ? '#c68a5a' : /gelap|hitam|legam|cokelat|coklat/.test(kk) ? '#9a6640' : /pucat/.test(kk) ? '#ead8c8' : /putih|langsat|terang/.test(kk) ? '#f1c79e' : undefined;
      if (w) d.kulit = w;
    }
    if (/\b(topeng|penutup wajah|masker|bertopeng)\b/.test(isi) && d.tutupKepala !== 'cadar') d.topeng = true;
    if (/\b(lusuh|compang|bertambal|tambalan|robek|sobek|kumal)\b/.test(isi)) d.tambalan = true;
    if (/\b(mewah|megah|indah|baru|bersih)\b/.test(isi) && /\b(baju|pakaian|busana|jubah|kebaya)\b/.test(isi)) d.tambalan = false;
    if (/bertubuh (tinggi|besar|kekar)|tinggi besar|badan besar|raksasa/.test(isi)) d.tinggi = 1.08;
    if (/bertubuh (kecil|mungil|pendek)|badan kecil/.test(isi)) d.tinggi = 0.85;
    if (/\b(tembus pandang|transparan|bercahaya|melayang|arwah|hantu)\b/.test(isi)) d.tembus = true;
  }
  if (/\b(beruban|rambut putih|renta)\b/.test(tampil) && !/rambut\s*(hitam|cokelat|coklat|merah)/.test(tampil)) d.rambut = '#d8d8d4';
  // aksesori yang bisa disebut di klausa mana pun (tidak bersaing dengan barang utama)
  const dasi = /\b(berdasi|dasi)\b\s*([a-z -]*)/.exec(tampil);
  if (dasi) d.dasi = warnaDi(dasi[2]) ?? d.dasi ?? '#1f4a8a';
  if (/tanpa dasi/.test(tampil)) delete d.dasi;
  const kaca = /\b(berkacamata|kacamata)\b\s*([a-z -]*)/.exec(tampil);
  if (kaca) d.kacamata = /hitam|gelap|riben/.test(kaca[2]) ? '#111114' : warnaDi(kaca[2]) ?? '#2a2a2e';
  if (/stetoskop/.test(tampil)) d.gantungan = 'stetoskop';
  else if (/kamera (di leher|menggantung|tergantung)|kalung kamera|menyandang kamera/.test(tampil)) d.gantungan = 'kamera';
  else if (/\bpeluit\b|\bpluit\b/.test(tampil)) d.gantungan = 'peluit';
  else if (/id card|kartu (nama|identitas|pegawai|pers)|tanda pengenal|name ?tag|tali lanyard|lanyard/.test(tampil)) d.gantungan = 'kartu';
  const lencana = /\b(lencana|emblem|tanda pangkat|bintang di dada|badge)\b\s*([a-z -]*)/.exec(tampil);
  if (lencana) d.lencana = warnaDi(lencana[2]) ?? '#f2c14e';
  if (/tampil sebagai cahaya|berwujud cahaya|wujudnya tidak digambar|hanya (berupa )?cahaya/.test(tampil)) d.cahaya = true;
  if (/pemantul|reflektor|reflektif|scotlight|scotchlite/.test(tampil)) d.reflektif = true;
  // senjata di pinggang ("pedang di pinggang", "menyandang pedang", "khanjar terselip di ikat pinggang")
  const pinggang = /([a-z' -]{0,40}?)\s*(di pinggang|terselip di (ikat )?pinggang|tersandang di pinggang|bersarung di pinggang)|menyandang ([a-z' -]{0,30})|menyelipkan ([a-z' -]{0,30})/.exec(tampil);
  const idPinggang = pinggang ? senjataDisebut(pinggang[1] || pinggang[4] || pinggang[5] || '') : undefined;
  if (idPinggang) d.pinggang = d.adat === 'arab' && idPinggang === 'pedang' ? 'pedang-arab' : idPinggang;
  const senjata = senjataDisebut(tampil.replace(pinggang?.[0] ?? '#', ' '));
  if (senjata) d.senjata = senjata;
  const alat = alatDisebut(tampil);
  if (alat && !senjata) d.alat = alat;
  const sesudah = JSON.stringify(d);
  if (sebelum !== sesudah) {
    const a = JSON.parse(sebelum) as Record<string, unknown>;
    for (const [k, v] of Object.entries(d)) if (JSON.stringify(a[k]) !== JSON.stringify(v)) diubah.push(k);
  }
  return {desain: d, diubah};
}
