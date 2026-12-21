// Sutradara otomatis untuk "isi panggung": pemeran latar (pengawal, dayang, pasukan, warga, ...),
// singgasana & posisi duduk — dipilih dari narasi, latar, dan siapa tokohnya (raja, pangeran, ...).
// Fungsi murni & deterministik: dipakai saat render (Remotion), di dashboard, dan di pipeline.
import type {Adegan, Aksi, DesainKarakter, Ekspresi, FiguranDiAdegan, KarakterDiAdegan, PeranFiguran} from './tipe';
import {rancangKarakter, tebakArketipe, type Arketipe} from './desainOtomatis';
import {PROFESI_PER_ID} from './profesi';
import {ADAT_PER_ID} from './senjata';

export const NAMA_FIGURAN: Record<PeranFiguran, string> = {
  pengawal: 'Pengawal / prajurit jaga',
  dayang: 'Dayang / abdi istana',
  pasukan: 'Pasukan perang',
  pejabat: 'Para menteri / pejabat',
  warga: 'Warga / rakyat',
  pedagang: 'Pedagang',
  petani: 'Petani',
  santri: 'Santri / murid (bersila)',
  penonton: 'Kerumunan penonton',
  perkemah: 'Perkemah (duduk di depan kemah)',
  penyulut: 'Prajurit penyulut api (melempar kayu bakar)',
};

export const JUMLAH_BAWAAN: Record<PeranFiguran, number> = {pengawal: 2, dayang: 2, pasukan: 6, pejabat: 3, warga: 4, pedagang: 2, petani: 3, santri: 4, penonton: 5, perkemah: 4, penyulut: 4};

const ARKETIPE_DIKENAL = new Set(['raja', 'ratu', 'pangeran', 'putri', 'patih', 'prajurit', 'pendekar', 'ulama', 'pertapa', 'petani', 'nelayan', 'saudagar', 'penjahat', 'roh', 'rakyat']);

/** Arketipe sebuah desain: dari catatan perancang otomatis, atau ditebak dari nama/deskripsi/busananya. */
export function arketipeDesain(d: DesainKarakter | undefined): Arketipe {
  if (!d) return 'rakyat';
  const m = /Dirancang otomatis \((\w+)/.exec(d.deskripsi ?? '');
  if (m && ARKETIPE_DIKENAL.has(m[1])) return m[1] as Arketipe;
  if (d.tembus) return 'roh';
  const a = tebakArketipe(`${d.nama} ${d.deskripsi ?? ''}`);
  if (a !== 'rakyat') return a;
  if (d.tutupKepala === 'mahkota') return d.gayaRambut === 'sanggul' || d.gayaRambut === 'panjang' ? 'putri' : 'raja';
  if (d.tutupKepala === 'helm' || d.pakaian === 'zirah') return 'prajurit';
  return 'rakyat';
}

const BANGSAWAN: Arketipe[] = ['raja', 'ratu', 'pangeran', 'putri'];
const PANGKAT: Partial<Record<Arketipe, number>> = {raja: 4, ratu: 3, pangeran: 2, putri: 1};

const RE = {
  sepi: /\b(sendiri|sendirian|seorang diri|sepi|sunyi|diam-diam|menyelinap|bersembunyi|bermimpi|mimpi|terasing|kesepian|termenung|merenung)\b/,
  kerajaan: /istana|keraton|kraton|kerajaan|singgasana|takhta|tahta|bertahta|baginda|paduka|sidang|paseban|balairung|pendopo|penobatan|dinobatkan/,
  perang: /perang|pertempuran|bertempur|pasukan|bala ?tentara|menyerbu|serbuan|laskar|armada|menaklukkan|ekspedisi|berperang|prajurit-prajurit|ribuan prajurit|para prajurit|medan laga|medan tempur|mengepung/,
  sidang: /sidang|para (menteri|pejabat|punggawa|bangsawan|adipati|patih)|menghadap|paseban|balairung|pertemuan agung|musyawarah|bermusyawarah|penobatan|dinobatkan|diangkat menjadi|sumpah/,
  pengawal: /pengawal|penjaga|hulubalang|bhayangkara|prajurit|tentara|serdadu|dikawal|mengawal/,
  dayang: /dayang|pelayan|abdi dalem|emban|inang|pembantu|para abdi/,
  warga: /warga|penduduk|rakyat|orang-orang|kerumunan|keramaian|ramai|orang kampung|seluruh desa|para tetua|gotong royong|masyarakat|orang banyak|berkumpul/,
  petani: /petani|menanam|panen|membajak|menuai|bercocok tanam|ladang/,
  santri: /santri|murid-murid|para murid|jamaah|jemaah|pengajian|pesantren|mengaji|berguru/,
  penonton: /penonton|bersorak|menyaksikan|sayembara|pertunjukan|arena|gelanggang|sorak-sorai|tepuk tangan/,
  pedagang: /pedagang|berdagang|dagangan|jual beli|saudagar-saudagar|pembeli/,
  bergerak: /berjalan|melangkah|berlari|tiba\b|datang|masuk|keluar|berdiri|bangkit|berlutut|bersujud|pergi|menyerang|melompat/,
  takhta: /singgasana|takhta|tahta|bertahta|bersemayam|duduk di atas/,
  bersila: /bersila|bersimpuh|duduk di (lantai|tikar|tanah)|lesehan/,
  duduk: /\bduduk\b|terduduk/,
  perkemah: /berkemah|perkemahan|di depan (kemah|tenda)|(mengelilingi|sekeliling|di sekitar|mengitari) api unggun|duduk (di dekat|di depan|dekat) api unggun/,
};

/** Figuran yang dipilih otomatis dari isi adegan. [] bila adegannya sepi/mencekam. */
export function pilihFiguran(a: Pick<Adegan, 'narasi' | 'latar' | 'waktu' | 'karakter'>, desain: Record<string, DesainKarakter>): FiguranDiAdegan[] {
  const s = (a.narasi ?? '').toLowerCase();
  const arketipe = (a.karakter ?? []).map((k) => arketipeDesain(desain[k.id]));
  if (arketipe.includes('roh')) return [];
  const hasil = new Map<PeranFiguran, number>();
  const tambah = (p: PeranFiguran, n = JUMLAH_BAWAAN[p]) => hasil.set(p, Math.max(hasil.get(p) ?? 0, n));
  const sepi = RE.sepi.test(s) || ['gua', 'kuburan', 'puncak', 'salju'].includes(a.latar);
  const perang = RE.perang.test(s);
  const bangsawan = arketipe.some((x) => BANGSAWAN.includes(x));
  const malam = a.waktu === 'malam';

  if (sepi && !perang) {
    // hanya figuran yang disebut jelas
    if (RE.dayang.test(s)) tambah('dayang');
    if (/pengawal|penjaga|dikawal/.test(s)) tambah('pengawal');
    return [...hasil].map(([peran, jumlah]) => ({peran, jumlah}));
  }
  const istana = a.latar === 'istana' || a.latar === 'istana-arab' || a.latar === 'istana-saba' || a.latar === 'istana-kaca';
  if (perang && !istana && a.latar !== 'rumah') tambah('pasukan', /ribuan|besar|seluruh|bala ?tentara|armada/.test(s) ? 8 : 6);
  if (istana) {
    tambah('pengawal');
    if (bangsawan || RE.takhta.test(s)) tambah('dayang');
    if (RE.sidang.test(s)) tambah('pejabat');
  } else if (RE.kerajaan.test(s) && bangsawan && a.latar !== 'rumah') tambah('pengawal');
  if (RE.pengawal.test(s) && !hasil.has('pasukan')) tambah('pengawal');
  if (RE.dayang.test(s)) tambah('dayang');
  if (bangsawan && !istana && a.latar !== 'rumah' && !perang) tambah('pengawal');
  if (a.latar === 'pasar' || (a.latar === 'kota-arab' && !malam && !perang)) {
    tambah('pedagang');
    tambah('warga', 3);
  }
  if (a.latar === 'kota' && !malam) tambah('warga', 3);
  if (RE.warga.test(s) && !istana) tambah('warga', malam ? 3 : 4);
  if ((a.latar === 'sawah' && !malam) || RE.petani.test(s)) tambah('petani');
  if (RE.santri.test(s)) tambah('santri');
  if (((a.latar === 'perkemahan' || a.latar === 'kemah-gurun') && !perang) || RE.perkemah.test(s)) tambah('perkemah', malam ? 4 : 3);
  if (RE.penonton.test(s)) tambah('penonton');
  if (RE.pedagang.test(s)) tambah('pedagang');
  return [...hasil].map(([peran, jumlah]) => ({peran, jumlah}));
}

/** Tokoh mana yang duduk (dan di mana). Hanya satu singgasana per adegan: untuk bangsawan berpangkat tertinggi. */
export type CaraDuduk = 'singgasana' | 'kursi' | 'lantai' | undefined;
const tanpaBerdiri = (xs: Array<KarakterDiAdegan['duduk']>): CaraDuduk[] => xs.map((x) => (x === 'berdiri' ? undefined : x));

export function dudukOtomatis(a: Pick<Adegan, 'narasi' | 'latar' | 'karakter'>, desain: Record<string, DesainKarakter>): CaraDuduk[] {
  return tanpaBerdiri(dudukOtomatisMentah(a, desain));
}

/** Pilihan duduk tanpa sutradara otomatis (hanya yang diatur manual). */
export const dudukManual = (a: Pick<Adegan, 'karakter'>): CaraDuduk[] => tanpaBerdiri(a.karakter.map((k) => k.duduk));

function dudukOtomatisMentah(a: Pick<Adegan, 'narasi' | 'latar' | 'karakter'>, desain: Record<string, DesainKarakter>): Array<KarakterDiAdegan['duduk']> {
  const s = (a.narasi ?? '').toLowerCase();
  const diam = (k: KarakterDiAdegan) => ['diam', 'bicara', 'menunjuk', 'duduk'].includes(k.aksi) && (!k.masuk || k.masuk === 'tidak');
  const hasil: Array<KarakterDiAdegan['duduk']> = a.karakter.map((k) => k.duduk);
  if (hasil.some(Boolean)) return hasil;
  const bergerak = RE.bergerak.test(s);
  // singgasana
  const takhtaDisebut = RE.takhta.test(s);
  if (((a.latar === 'istana' || a.latar === 'istana-arab' || a.latar === 'istana-saba' || a.latar === 'istana-kaca') && !bergerak) || takhtaDisebut) {
    let terbaik = -1;
    let pangkat = 0;
    a.karakter.forEach((k, i) => {
      const p = PANGKAT[arketipeDesain(desain[k.id])] ?? 0;
      if (diam(k) && p > pangkat) [terbaik, pangkat] = [i, p];
    });
    if (terbaik < 0 && takhtaDisebut && a.karakter[0] && diam(a.karakter[0])) terbaik = 0;
    // pangeran/putri hanya duduk di singgasana bila tidak ada raja/ratu dan latarnya istana
    if (terbaik >= 0) {
      hasil[terbaik] = 'singgasana';
      return hasil;
    }
  }
  if (RE.bersila.test(s) && a.karakter[0] && diam(a.karakter[0])) hasil[0] = 'lantai';
  else if (RE.duduk.test(s) && a.karakter[0] && diam(a.karakter[0])) hasil[0] = ['rumah', 'istana', 'istana-arab', 'istana-saba', 'istana-kaca', 'kota'].includes(a.latar) ? 'kursi' : 'lantai';
  return hasil;
}

// ───────── Penataan figuran di panggung ─────────
export interface FiguranTampil {
  kunci: string;
  peran: PeranFiguran;
  desain: DesainKarakter;
  x: number;
  y: number;
  skala: number;
  aksi: Aksi;
  ekspresi: Ekspresi;
  menghadap: 'kanan' | 'kiri';
  memegang?: string;
  duduk?: 'lantai';
  seed: number;
}

const cache = new Map<string, DesainKarakter>();
const PETUNJUK: Record<PeranFiguran, (i: number) => [string, string]> = {
  pengawal: () => ['Pengawal', 'prajurit pengawal istana'],
  pasukan: () => ['Prajurit', 'prajurit pasukan'],
  dayang: () => ['Dayang', 'dayang perempuan'],
  pejabat: () => ['Menteri', 'menteri bangsawan'],
  warga: (i) => (i % 2 ? ['Warga', 'warga perempuan'] : ['Warga', 'warga lelaki']),
  penonton: (i) => (i % 2 ? ['Penonton', 'warga perempuan'] : ['Penonton', 'warga lelaki']),
  pedagang: (i) => ['Pedagang', i % 2 ? 'pedagang perempuan' : 'pedagang'],
  petani: (i) => ['Petani', i % 3 === 1 ? 'petani perempuan' : 'petani'],
  santri: () => ['Santri', 'santri'],
  perkemah: (i) => (i % 2 ? ['Pengembara', 'perempuan pengembara'] : ['Pengembara', i % 4 === 2 ? 'kakek pengembara' : 'pemuda pengembara']),
  penyulut: () => ['Prajurit', 'prajurit pasukan raja'],
};

/** Figuran untuk cerita zaman sekarang (kota, kantor, tokoh berprofesi modern). */
const PETUNJUK_MODERN: Partial<Record<PeranFiguran, (i: number) => [string, string]>> = {
  pengawal: (i) => (i % 2 ? ['Polisi', 'polisi'] : ['Satpam', 'satpam']),
  pasukan: () => ['Tentara', 'tni tentara'],
  pejabat: (i) => ['Pejabat', i % 2 ? 'direktur perempuan' : 'direktur'],
  pedagang: (i) => ['Pedagang', i % 2 ? 'penjual perempuan' : 'pedagang kaki lima'],
  perkemah: (i) => ['Pramuka', i % 2 ? 'pramuka perempuan' : 'pramuka'],
  dayang: (i) => ['Staf', i % 2 ? 'staf karyawan perempuan' : 'sekretaris perempuan'],
};

/** Desain figuran: deterministik per peran, nomor & adat (selalu sama di setiap render). */
export function desainFiguran(peran: PeranFiguran, i: number, adat?: string, modern = false): DesainKarakter {
  const v = i % 5;
  const kunci = `${peran}-${v}-${adat ?? ''}-${modern ? 'm' : ''}`;
  const ada = cache.get(kunci);
  if (ada) return ada;
  const [nama, petunjuk] = modern && PETUNJUK_MODERN[peran] ? PETUNJUK_MODERN[peran]!(v) : PETUNJUK[peran](v);
  const d = rancangKarakter(nama, petunjuk, `figuran-${peran}-${v}`, '', adat ? ADAT_PER_ID[adat] : undefined);
  d.tinggi = 1;
  if (peran === 'dayang') Object.assign(d, {pakaian: 'kain', gayaRambut: 'sanggul', tutupKepala: undefined, selendang: ['#f6d27a', '#e07aa0', '#ffffff', '#8fcf8a', '#5fb0c9'][v], kalung: '#f2c14e', senjata: undefined});
  if (peran === 'petani') Object.assign(d, {tutupKepala: 'caping', warnaTutup: '#c9a45a'});
  if (peran === 'santri') Object.assign(d, {tutupKepala: 'peci', warnaTutup: '#1c1c22', jenggot: 'tidak', rambut: '#1a1210', pakaian: 'baju', baju: ['#f3efe4', '#e8e2d0', '#d9e4d0', '#cfe0ef', '#f3efe4'][v]});
  if (peran === 'pejabat') Object.assign(d, {pakaian: 'kain', senjata: undefined});
  if (peran === 'warga' || peran === 'penonton' || peran === 'pedagang' || peran === 'perkemah') d.senjata = undefined;
  if (adat === 'arab' && !modern) {
    // figuran zaman para nabi: gamis, abaya, imamah/keffiyeh
    if (peran === 'dayang') Object.assign(d, {pakaian: 'abaya', baju: ['#5a1424', '#3a1a4a', '#14324a', '#2a4a3a', '#4a3a2e'][v], bajuAksen: '#f2c14e', celana: '#2a2a2e', tutupKepala: v % 2 ? 'cadar' : 'kerudung', warnaTutup: ['#e8dcc0', '#1e1e22', '#7a1f3d', '#1e1e22', '#f3efe4'][v], selendang: undefined});
    if (peran === 'petani') Object.assign(d, {tutupKepala: 'keffiyeh', warnaTutup: '#e8dcc0'});
    if (peran === 'santri') Object.assign(d, {pakaian: 'gamis', baju: ['#f3efe4', '#efe6d2', '#e2d4b4', '#f3efe4', '#d8c8a8'][v], celana: '#d8c8a8', tutupKepala: 'imamah', warnaTutup: ['#f3efe4', '#1e1e22', '#2d6a4f', '#f3efe4', '#6b4e36'][v]});
    if (peran === 'pejabat') Object.assign(d, {pakaian: 'bisht', baju: ['#2a1a12', '#3a2a40', '#14324a', '#4a3020', '#2a2a2e'][v], bajuAksen: '#d9a441', celana: '#efe6d2'});
  }
  if (modern && (peran === 'warga' || peran === 'penonton' || peran === 'perkemah')) {
    // warga zaman sekarang: kaos / kemeja / jaket, tanpa atribut kerajaan
    for (const k of ['kalung', 'selendang', 'ikatKepala', 'tambalan', 'topeng', 'senjata'] as const) delete d[k];
    const perempuan = v % 2 === 1;
    Object.assign(d, {
      pakaian: (['kaos', 'kemeja', 'jaket', 'kaos', 'batik'] as const)[v],
      baju: ['#c0392b', '#a8c8e8', '#2a3a5a', '#e8c547', '#7a4a2a'][v],
      bajuAksen: ['#f2f2ee', '#2a2a2e', '#e8e8e0', '#2f5a9a', '#e0b245'][v],
      celana: ['#2a3a5a', '#3a3a3e', '#1e1e22', '#5a4a32', '#2a2f3a'][v],
      sepatu: ['#f2f2ee', '#141416', '#3a2618', '#f2f2ee', '#141416'][v],
      sabuk: '#1e1e22',
      tutupKepala: perempuan && v === 1 ? 'kerudung' : v === 3 ? 'topi' : undefined,
      warnaTutup: perempuan ? '#a07a8a' : '#2f5a9a',
    });
    if (!d.tutupKepala) delete d.tutupKepala;
  }
  cache.set(kunci, d);
  return d;
}

/** Hitung posisi, pose & senjata setiap figuran (koordinat 0..1 seperti tokoh utama). */
export function tataFiguran(
  a: Pick<Adegan, 'id' | 'karakter'> & {latar?: Adegan['latar']; properti?: Adegan['properti']},
  daftar: FiguranDiAdegan[],
  desain: Record<string, DesainKarakter>,
  duduk: CaraDuduk[] = [],
): FiguranTampil[] {
  const hasil: FiguranTampil[] = [];
  const latarArab = ['kota-arab', 'kabah', 'istana-arab', 'kemah-gurun', 'negeri-saba', 'istana-saba', 'istana-kaca'].includes(a.latar ?? '');
  const adat = a.karakter.map((k) => desain[k.id]?.adat).find(Boolean) ?? (latarArab ? 'arab' : undefined);
  const modern = a.latar === 'kota' || (!latarArab && adat !== 'arab' && a.karakter.some((k) => {
    const p = desain[k.id]?.profesi;
    return Boolean(p && PROFESI_PER_ID[p] && PROFESI_PER_ID[p].kelompok !== 'dongeng' && !['petani', 'nelayan', 'peternak'].includes(p));
  }));
  const iTakhta = duduk.indexOf('singgasana');
  const cx = iTakhta >= 0 ? a.karakter[iTakhta].x : 0.5;
  const arahUtama: 'kanan' | 'kiri' = a.karakter[0]?.menghadap === 'kiri' ? 'kiri' : 'kanan';
  const hadapTengah = (x: number, ke = cx): 'kanan' | 'kiri' => (x < ke ? 'kanan' : 'kiri');
  const xUtama = a.karakter.map((k) => k.x);
  let n = 0;
  const benih = (s: string) => {
    let h = 7;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973;
    return h;
  };
  const push = (peran: PeranFiguran, i: number, f: Omit<FiguranTampil, 'kunci' | 'peran' | 'desain' | 'seed'> & {desain?: DesainKarakter}) => {
    const d = f.desain ?? desainFiguran(peran, i, adat, modern);
    hasil.push({...f, kunci: `${peran}-${i}`, peran, desain: d, seed: benih(`${a.id}-${peran}-${i}`) + n++});
  };
  // sebar n titik di [a,b], menghindari tokoh utama
  const sebar = (jumlah: number, kiri: number, kanan: number, jarak = 0.11) => {
    const titik: number[] = [];
    const langkah = (kanan - kiri) / Math.max(1, jumlah - 1);
    for (let i = 0; i < jumlah; i++) {
      let x = jumlah === 1 ? (kiri + kanan) / 2 : kiri + langkah * i;
      const dekat = xUtama.find((u) => Math.abs(u - x) < jarak);
      if (dekat !== undefined) x = x < dekat ? dekat - jarak : dekat + jarak;
      titik.push(Math.min(0.97, Math.max(0.03, x)));
    }
    return titik;
  };

  for (const f of daftar) {
    const jumlah = Math.max(0, Math.min(12, f.jumlah ?? JUMLAH_BAWAAN[f.peran]));
    if (!jumlah) continue;
    switch (f.peran) {
      case 'pengawal': {
        const xs = jumlah === 1 ? [cx < 0.5 ? 0.88 : 0.12] : sebar(jumlah, 0.08, 0.92, 0.16);
        xs.forEach((x, i) => {
          const d = desainFiguran('pengawal', i, adat, modern);
          push('pengawal', i, {x, y: 0.8, skala: 0.8, aksi: 'berjaga', ekspresi: 'tekad', menghadap: hadapTengah(x), memegang: d.senjata ?? 'tombak'});
        });
        break;
      }
      case 'dayang': {
        for (let i = 0; i < jumlah; i++) {
          const sisi = i % 2 ? 1 : -1;
          const x = Math.min(0.95, Math.max(0.05, cx + sisi * (0.27 + Math.floor(i / 2) * 0.1)));
          push('dayang', i, {x, y: 0.82, skala: 0.72, aksi: 'menunduk', ekspresi: 'netral', menghadap: hadapTengah(x)});
        }
        break;
      }
      case 'pejabat': {
        // duduk bersila menghadap (sowan) di latar depan, di kiri-kanan, sambil menunduk hormat
        const xs = [0.1, 0.9, 0.24, 0.76, 0.38, 0.62];
        for (let i = 0; i < Math.min(jumlah, xs.length); i++) {
          const x = xs[i];
          if (xUtama.some((u) => Math.abs(u - x) < 0.1)) continue;
          push('pejabat', i, {x, y: 0.97, skala: 0.72, aksi: 'menunduk', ekspresi: 'netral', menghadap: hadapTengah(x), duduk: 'lantai'});
        }
        break;
      }
      case 'pasukan': {
        const belakang = Math.ceil(jumlah / 2);
        const depan = jumlah - belakang;
        sebar(belakang, 0.06, 0.94, 0.05).forEach((x, i) => {
          const d = desainFiguran('pasukan', i, adat, modern);
          push('pasukan', i, {x, y: 0.72, skala: 0.56, aksi: i % 3 === 1 ? 'angkat-pedang' : 'siaga', ekspresi: 'marah', menghadap: arahUtama, memegang: d.senjata ?? 'tombak'});
        });
        sebar(depan, 0.12, 0.88, 0.13).forEach((x, i) => {
          const d = desainFiguran('pasukan', i + 2, adat, modern);
          push('pasukan', i + belakang, {x, y: 0.77, skala: 0.66, aksi: 'siaga', ekspresi: 'tekad', menghadap: arahUtama, memegang: d.senjata ?? 'tombak', desain: d});
        });
        break;
      }
      case 'warga':
      case 'penonton':
      case 'pedagang': {
        const yDasar = f.peran === 'penonton' ? 0.73 : 0.77;
        const xs = f.peran === 'pedagang' ? (jumlah <= 2 ? [0.12, 0.88].slice(0, jumlah) : sebar(jumlah, 0.1, 0.9, 0.14)) : sebar(jumlah, 0.07, 0.93, 0.13);
        xs.forEach((x, i) => {
          const pasangan = i % 2 ? 'kiri' : 'kanan';
          const aksi: Aksi = f.peran === 'penonton' ? (i % 3 === 0 ? 'menunjuk' : 'bicara') : f.peran === 'pedagang' ? (i % 2 ? 'bicara' : 'diam') : (['diam', 'bicara', 'diam', 'menunjuk'] as Aksi[])[i % 4];
          push(f.peran, i, {
            x,
            y: yDasar + (i % 2) * 0.02,
            skala: 0.66 + (i % 2) * 0.05,
            aksi,
            ekspresi: f.peran === 'penonton' ? 'senang' : i % 3 === 0 ? 'senang' : 'netral',
            menghadap: f.peran === 'penonton' ? hadapTengah(x, 0.5) : pasangan,
          });
        });
        break;
      }
      case 'penyulut': {
        // prajurit di sekeliling api besar, bergantian melempar kayu bakar ke dalam kobaran
        const api = (a.properti ?? []).find((p) => p.jenis === 'kobaran-api' || p.jenis === 'api-unggun');
        const fx = api?.x ?? 0.5;
        const xs = [fx - 0.3, fx + 0.3, fx - 0.44, fx + 0.44, fx - 0.18, fx + 0.18].map((x) => Math.min(0.96, Math.max(0.04, x)));
        for (let i = 0; i < Math.min(jumlah, xs.length); i++) {
          const d = desainFiguran('penyulut', i, adat, modern);
          d.senjata = undefined;
          d.pinggang = undefined;
          push('penyulut', i, {x: xs[i], y: i < 2 ? 0.8 : 0.76, skala: i < 2 ? 0.7 : 0.6, aksi: 'melempar', ekspresi: i % 2 ? 'marah' : 'licik', menghadap: hadapTengah(xs[i], fx), desain: d});
        }
        break;
      }
      case 'petani': {
        sebar(jumlah, 0.08, 0.92, 0.14).forEach((x, i) => {
          push('petani', i, {x, y: 0.75 + (i % 2) * 0.02, skala: 0.62, aksi: i % 2 ? 'menunduk' : 'diam', ekspresi: 'netral', menghadap: i % 2 ? 'kiri' : 'kanan'});
        });
        break;
      }
      case 'perkemah': {
        // duduk bersila di depan kemah & mengelilingi api unggun (latar perkemahan: kemah di kiri-kanan, api di tengah)
        const titik: Array<[number, number, 'kanan' | 'kiri']> = [
          [0.15, 0.79, 'kanan'],
          [0.86, 0.79, 'kiri'],
          [0.33, 0.81, 'kanan'],
          [0.68, 0.81, 'kiri'],
          [0.04, 0.83, 'kanan'],
          [0.96, 0.83, 'kiri'],
          [0.24, 0.88, 'kanan'],
          [0.77, 0.88, 'kiri'],
        ];
        let i = 0;
        for (const [x, y, hadap] of titik) {
          if (i >= jumlah) break;
          if (xUtama.some((u) => Math.abs(u - x) < 0.08)) continue;
          push('perkemah', i, {x, y, skala: y > 0.86 ? 0.66 : 0.56, aksi: i % 3 === 1 ? 'bicara' : 'diam', ekspresi: i % 2 ? 'senang' : 'netral', menghadap: hadap, duduk: 'lantai'});
          i++;
        }
        break;
      }
      case 'santri': {
        sebar(jumlah, 0.1, 0.9, 0.12).forEach((x, i) => {
          push('santri', i, {x, y: 0.8, skala: 0.62, aksi: 'diam', ekspresi: 'netral', menghadap: hadapTengah(x, xUtama[0] ?? 0.5), duduk: 'lantai'});
        });
        break;
      }
    }
  }
  // tanpa tokoh utama: figuran maju ke depan & lebih besar agar panggung tidak kosong
  if (!a.karakter.length) for (const h of hasil) if (h.y < 0.86) Object.assign(h, {y: h.y + 0.07, skala: h.skala * 1.22});
  // posisi kelompok yang diatur pengguna (geser, maju/mundur, rapat/renggang, arah hadap)
  for (const f of daftar) {
    const grup = hasil.filter((h) => h.peran === f.peran);
    if (!grup.length || (f.geserX === undefined && f.geserY === undefined && f.renggang === undefined && !f.hadap)) continue;
    const tengah = grup.reduce((j, h) => j + h.x, 0) / grup.length;
    for (const h of grup) {
      const x = tengah + (h.x - tengah) * (f.renggang ?? 1) + (f.geserX ?? 0);
      const dy = f.geserY ?? 0;
      Object.assign(h, {
        x: Math.min(1.08, Math.max(-0.08, x)),
        y: Math.min(0.98, Math.max(0.6, h.y + dy)),
        skala: h.skala * Math.max(0.5, 1 + dy * 2.2), // maju = tampak lebih besar
        ...(f.hadap ? {menghadap: f.hadap} : {}),
      });
    }
  }
  // yang jauh (y kecil) digambar dulu
  return hasil.sort((p, q) => p.y - q.y);
}

/** Ringkasan satu baris untuk dashboard, mis. "Pengawal ×2, Dayang ×2". */
export function ringkasFiguran(daftar: FiguranDiAdegan[]): string {
  return daftar.length ? daftar.map((f) => `${NAMA_FIGURAN[f.peran].split(' /')[0]} ×${f.jumlah ?? JUMLAH_BAWAAN[f.peran]}`).join(', ') : 'tanpa figuran';
}
