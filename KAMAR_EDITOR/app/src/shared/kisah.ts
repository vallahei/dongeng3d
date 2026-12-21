// Sutradara kisah: memperkaya adegan secara otomatis dari isi narasinya, tepat sebelum digambar
// (pratinjau & render), tanpa mengubah storyboard. Fokus kisah Nabi Ibrahim:
// api raksasa berasap, tubuh terikat di tengah api, prajurit melempar kayu bakar, pelontar (manjaniq),
// berhala dihancurkan dengan kapak, kapak dikalungkan di leher berhala terbesar, puing berhala, berdoa.
// Adegan dengan sutradaraOtomatis === false tidak disentuh.
import type {Adegan, DesainKarakter, JenisProperti, KarakterDiAdegan, PropertiDiAdegan} from './tipe';
import {perbaruiDesainNabi, tokohMalaikat, latarDariTeks} from './desainOtomatis';
import {pilihFiguran} from './figuran';

const RE = {
  api: /(dibakar|membakar|dilempar(kan)? ke (dalam )?(kobaran )?api|ke dalam (kobaran )?api|kobaran api|api (yang )?(sangat |begitu )?(besar|berkobar|menyala|raksasa|dahsyat|panas)|di tengah(-tengah)? (kobaran )?api|api (pun )?menjadi dingin|jadilah dingin|nyala api|lautan api|api unggun (raksasa|besar)|api membumbung|api berkobar)/,
  kayu: /(kayu bakar|mengumpulkan kayu|menumpuk kayu|menyalakan api|memperbesar (api|kobaran)|melempar(kan)? kayu|api (terus )?dinyalakan|membuat api|tumpukan kayu)/,
  hancur: /(menghancurkan|memecahkan|merobohkan|menghantam|memukul|menebas|mematahkan|menumbangkan).{0,50}(berhala|patung)|(berhala|patung).{0,40}(dihancurkan|hancur|dipecahkan|roboh|dirobohkan|ditebas|dipenggal)/,
  kapakLeher: /kapak.{0,60}(leher|digantung|dikalungkan|tergantung|menggantung)|(leher|dikalungkan|digantungkan|digantung).{0,60}kapak|(patung|berhala) (yang )?(paling )?besar.{0,90}kapak|kapak.{0,90}(patung|berhala) (yang )?(paling )?besar/,
  puing: /(puing|berkeping|berserakan|hancur berantakan|reruntuhan|pecahan (patung|berhala))/,
  lontar: /(manjaniq|manjanik|manjanieq|manjanie?k|pelontar|ketapel raksasa|dilontarkan|melontarkan|dilemparkan (dengan|memakai|menggunakan) (alat|mesin))/,
  doa: /(berdoa|berdo'a|bermunajat|menengadah|mengangkat (kedua )?tangan(nya)? (ke langit|berdoa|memohon)|ya allah|ya rabb|ya tuhan|hasbiyallah|hasbunallah|cukuplah allah|memohon (kepada|pada) allah|bertawakal|berserah diri)/,
  terikat: /(diikat|terikat|tangan(nya)? diikat|dibelenggu|dirantai)/,
  senyum: /(tersenyum|tenang|damai|selamat|tidak terluka|tak terluka|dingin|sejuk)/,
  nabi: /(ibrahim|nabi|khalilullah|kekasih allah|sang pemuda|pemuda itu)/,
};

/** Ibadah yang disebut di narasi → aksi tokoh (sholat lengkap, mengaji di depan rehal, bertasbih). */
export const RE_IBADAH = {
  sholat: /\b(sholat|shalat|salat|solat|sembahyang|bersujud|sujud|rukuk|ruku'?|bertakbir|takbiratul|mengimami|berjamaah|tahajj?ud|qiyamul lail)\b/,
  mengaji: /\b(mengaji|ngaji|tadarus|tilawah|membaca (al-?qur'?an|quran|mushaf|kitab suci|ayat)|melantunkan ayat|menghafal (al-?qur'?an|quran|ayat))/,
  bertasbih: /\b(bertasbih|tasbih|berzikir|berdzikir|zikir|dzikir|wirid|subhanallah|beristighfar|beristigfar|istighfar|istigfar)\b/,
};
export function aksiIbadah(teks: string): 'sholat' | 'mengaji' | 'bertasbih' | undefined {
  const s = teks.toLowerCase();
  return RE_IBADAH.sholat.test(s) ? 'sholat' : RE_IBADAH.mengaji.test(s) ? 'mengaji' : RE_IBADAH.bertasbih.test(s) ? 'bertasbih' : undefined;
}
const DIAM = ['diam', 'bicara', 'berdoa', 'duduk', 'menunduk', 'meditasi'];

/** Tokoh yang sedang diam di adegan ibadah ikut sholat/mengaji/bertasbih (berjamaah: semua menghadap kiblat yang sama). */
export function ibadahOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const jenis = aksiIbadah(a.narasi ?? '');
  if (!jenis || !a.karakter.length) return a;
  if (a.karakter.some((k) => k.aksi === jenis)) return a;
  const s = (a.narasi ?? '').toLowerCase();
  const bersama = /(berjamaah|bersama|mereka|semua|para|kaum|jamaah|makmum)/.test(s);
  const b: Adegan = {...a, karakter: a.karakter.map((k) => ({...k}))};
  // tokoh yang disebut namanya didahulukan
  const disebut = b.karakter.findIndex((k) => (desain[k.id]?.nama ?? '').toLowerCase().split(/\s+/).some((w) => w.length > 2 && s.includes(w)) && DIAM.includes(k.aksi));
  const pilih = bersama ? b.karakter.filter((k) => DIAM.includes(k.aksi)) : [b.karakter[disebut >= 0 ? disebut : b.karakter.findIndex((k) => DIAM.includes(k.aksi))]].filter(Boolean);
  for (const k of pilih) {
    Object.assign(k, {aksi: jenis, memegang: 'tidak', masuk: 'tidak', bicara: false});
    if (jenis === 'sholat') Object.assign(k, {duduk: undefined, naik: undefined});
  }
  if (jenis === 'sholat') {
    // badan memanjang ke depan saat sujud → beri ruang di depan tokoh
    if (pilih.length > 1) {
      // shaf: imam paling depan, makmum di belakang (agak jauh), semua menghadap arah yang sama
      const urut = [...pilih].sort((p, q) => q.x - p.x);
      urut.forEach((k, i) => Object.assign(k, {menghadap: 'kanan', x: Math.max(0.1, 0.5 - i * 0.37), y: Math.max(0.74, 0.88 - i * 0.05), skala: Math.min(k.skala ?? 1, 0.72) * (i ? 0.94 : 1)}));
    } else if (pilih[0]) {
      const k = pilih[0];
      if (k.menghadap === 'kiri') k.x = Math.max(k.x, 0.72);
      else k.x = Math.min(k.x, 0.28);
    }
    // jamaah tidak ditambah figuran penonton (kecuali diatur sendiri)
    if (!a.figuranManual) b.figuran = [];
    // salat berjamaah / di masjid → pindah ke ruang salat di dalam masjid
    if (/(masjid|mesjid|musala|musholla|mushola|surau|langgar|berjamaah|jamaah|makmum|mengimami)/.test(s) && ['desa', 'kota', 'kota-arab', 'masjid-dekat', 'masjid-jauh'].includes(b.latar)) b.latar = 'masjid-dalam';
  }
  return b;
}

const BERHALA: JenisProperti[] = ['berhala-batu', 'berhala-emas', 'berhala-kayu', 'deretan-berhala'];

const nabi = (d?: DesainKarakter) => {
  if (!d) return false;
  const n = perbaruiDesainNabi(d);
  return Boolean(n.wajahCahaya) && !tokohMalaikat(n.nama ?? '');
};

const batas = (x: number) => Math.min(0.92, Math.max(0.08, x));

// ───────── Burung (hudhud, merpati, …): terbang di atas awan & membawa benda di paruh ─────────
const RE_BURUNG = {
  terbang: /\b(terbang|mengepak|melayang|melesat|mengudara|mengangkasa)\b/,
  pergi: /(terbang|melesat|melayang)\s+(\S+\s+){0,2}?(ke|menuju|melintasi|mengarungi|pergi|kembali|jauh|tinggi|membawa|meninggalkan)\b|di atas awan|di angkasa|menembus awan/,
  bawa: /\b(membawa|mengantar(kan)?|mengirim(kan)?|menggigit|mematuk|menjatuhkan|memberikan)\s+(\S+\s+){0,3}?(surat|pesan|warkah|ranting|daun zaitun|bunga|kurma|cincin)/,
};
const BARANG: Record<string, string> = {surat: 'surat', pesan: 'surat', warkah: 'surat', ranting: 'ranting', 'daun zaitun': 'ranting', bunga: 'bunga', kurma: 'kurma', cincin: 'cincin'};

export function burungOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const s = (a.narasi ?? '').toLowerCase();
  const burung = Object.keys(desain).filter((id) => desain[id]?.wujud === 'burung');
  if (!burung.length) return a;
  const kata = (id: string) => (desain[id].nama ?? id).toLowerCase().replace(/[()]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && w !== 'burung');
  const disebut = burung.filter((id) => kata(id).some((w) => s.includes(w)) || (desain[id].jenisBurung === 'hudhud' && /hud\s*-?\s*hud/.test(s)));
  const diAdegan = a.karakter.filter((k) => burung.includes(k.id));
  const pakai = disebut.length ? disebut : diAdegan.map((k) => k.id);
  if (!pakai.length) return a;
  const terbang = RE_BURUNG.terbang.test(s);
  const mBawa = RE_BURUNG.bawa.exec(s);
  if (!terbang && !mBawa && !disebut.some((id) => !diAdegan.some((k) => k.id === id))) return a;
  const b: Adegan = {...a, karakter: a.karakter.map((k) => ({...k}))};
  for (const id of pakai) {
    let k = b.karakter.find((x) => x.id === id);
    if (!k) {
      k = {id, x: 0.62, y: 0.8, ekspresi: 'netral', aksi: 'diam', menghadap: 'kiri'} as KarakterDiAdegan;
      b.karakter.push(k);
    }
    if (terbang) k.aksi = 'terbang';
    if (mBawa && (!k.memegang || k.memegang === 'tidak')) k.memegang = BARANG[mBawa[mBawa.length - 1]] ?? 'surat';
    if (b.pembicara === id) k.bicara = true;
  }
  if (terbang && RE_BURUNG.pergi.test(s)) {
    // terbang jauh: burung saja, melintasi langit di atas awan
    b.latar = 'langit';
    b.karakter = b.karakter.filter((k) => pakai.includes(k.id));
    b.karakter.forEach((k, i) => Object.assign(k, {x: 0.56 + i * 0.2, y: 0.84 - i * 0.04, skala: Math.max(k.skala ?? 1, 1.6), menghadap: 'kanan', masuk: 'tidak', duduk: undefined}));
    b.properti = [];
    if (!a.figuranManual) b.figuran = [];
    if (!b.partikel || b.partikel === 'debu') b.partikel = 'tidak-ada';
  }
  return b;
}

// ───────── Negeri Saba, istana Ratu Balqis & istana kaca Nabi Sulaiman ─────────
const LATAR_UMUM = ['istana', 'istana-arab', 'kota-arab', 'kota', 'desa', 'rumah', 'candi', 'pasar', 'gurun', 'sawah', 'padang', 'kabah'];
const RE_SINGGASANA_BALQIS =
  /(memindahkan(nya)?|dipindahkan|didatangkan|mendatangkan|membawa(kan|nya)?|dibawa)\b[^.]{0,60}(singgasana|takhta|tahta)|(singgasana|takhta|tahta)[^.]{0,60}(dipindahkan|didatangkan|dibawa|tiba|terletak|berada)|sekejap mata|kedipan mata|sebelum (matamu|mata(mu)? )?berkedip|(singgasana|takhta)(ku|nya)?[^.]{0,40}(mirip|serupa|seperti|sama)|(inikah|seperti inikah|seakan-akan|seolah) [^.]{0,20}singgasana|singgasana(ku|nya)? (ratu )?(balqis|bilqis)|(singgasana|takhta)(ku|nya)?[^.]{0,30}(ada di sini|di sini|berada di)/;
export function sabaOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  if (a.latar === 'langit' || a.latar === 'negeri-saba') return a;
  const s = (a.narasi ?? '').toLowerCase();
  const lain = latarDariTeks(s);
  let b = a;
  // lantai kaca di atas sungai: Balqis menyangka air
  if (lain === 'istana-kaca' && (LATAR_UMUM.includes(a.latar) || a.latar === 'istana-saba')) b = {...b, latar: 'istana-kaca'};
  else if (/(istana|hadapan|menghadap|negeri|kerajaan|kepada)\s+(nabi\s+|raja\s+)?sulaiman/.test(s)) b = a.latar === 'istana-saba' ? {...b, latar: 'istana-arab'} : b;
  else if (LATAR_UMUM.includes(a.latar)) {
    if (lain === 'istana-saba' || ((a.latar === 'istana' || a.latar === 'istana-arab') && lain === 'negeri-saba')) b = {...b, latar: 'istana-saba'};
    else if (lain === 'negeri-saba') b = {...b, latar: 'negeri-saba'};
  }
  // tamu di istana Sulaiman / di lantai kaca: Balqis berdiri; Sulaiman yang bersemayam
  if (b.latar !== 'istana-saba' && b.latar !== 'negeri-saba') {
    const nama = (id: string) => desain[id]?.nama ?? '';
    const iB = b.karakter.findIndex((k) => /balqis|bilqis/i.test(nama(k.id)));
    const iS = b.karakter.findIndex((k) => /sulaiman|solomon/i.test(nama(k.id)));
    if (iB >= 0 && (iS >= 0 || b.latar === 'istana-kaca') && !b.karakter[iB].duduk) {
      b = {...b, karakter: b.karakter.map((k, i) => (i === iB ? {...k, duduk: 'berdiri'} : i === iS && !k.duduk && b.latar !== 'istana-kaca' ? {...k, duduk: 'singgasana'} : k))};
    }
  }
  // singgasana Balqis dipindahkan ke istana Sulaiman / dikenali Balqis
  const adaBalqis = Object.values(desain).some((d) => /balqis|bilqis/i.test(d?.nama ?? '')) || /balqis|bilqis|saba/.test(s);
  const props = b.properti ?? [];
  if (adaBalqis && b.latar !== 'istana-saba' && RE_SINGGASANA_BALQIS.test(s) && !props.some((p) => p.jenis === 'singgasana-balqis' || p.jenis === 'singgasana')) {
    // di sisi yang berlawanan dengan Sulaiman (yang bersemayam) / tokoh utama; tokoh di sisi itu bergeser
    const acuan = b.karakter.find((k) => k.duduk === 'singgasana') ?? b.karakter.find((k) => /sulaiman|solomon/i.test(desain[k.id]?.nama ?? '')) ?? b.karakter[0];
    const x = !acuan || acuan.x >= 0.5 ? 0.24 : 0.76;
    b = {
      ...b,
      karakter: b.karakter.map((k) => (k !== acuan && Math.abs(k.x - x) < 0.2 ? {...k, x: x < 0.5 ? 0.42 : 0.58} : k)),
      properti: [...props, {jenis: 'singgasana-balqis', x, y: 0.84, skala: 0.5}],
    };
  }
  return b;
}

// ───────── Nabi Yunus: terjun ke laut, setengah badan di air, ditelan ikan paus ─────────
const RE_LAUT = {
  cebur: /(menyentuh (permukaan )?air|tercebur|terjun ke|terjun dari|melompat ke (laut|air|dalam laut)|melompat dari kapal|menceburkan diri|dilempar(kan)? ke (laut|air|tengah laut)|terlempar ke laut|jatuh ke (laut|air)|dibuang ke laut|ditenggelamkan|dilemparkan dari kapal|terapung|timbul tenggelam)/,
  paus: /(ikan paus|\bpaus\b|ikan (yang )?(sangat )?(besar|raksasa|nun)|\bnun\b)/,
  telan: /(menelan|ditelan|telan|melahap|dilahap|disambar|menyambar)/,
  dalam: /(dalam perut|perut ikan|perut paus|di dasar laut)/,
};
export function lautOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const s = (a.narasi ?? '').toLowerCase();
  // "bahtera itu terapung" = kapalnya yang mengapung, bukan tokoh yang tercebur
  const cebur = RE_LAUT.cebur.test(s.replace(/(kapal|bahtera|perahu)[^.]{0,40}(terapung|mengapung|timbul tenggelam)/g, ''));
  const paus = RE_LAUT.paus.test(s);
  const telan = paus && RE_LAUT.telan.test(s);
  if (RE_LAUT.dalam.test(s) && !cebur && !telan) return a;
  if (!cebur && !paus) return a;
  if (!cebur && !telan && !['pantai', 'laut'].includes(a.latar)) return a;
  const b: Adegan = {...a, karakter: a.karakter.map((k) => ({...k})), properti: [...(a.properti ?? [])]};
  if (cebur || telan) {
    const nama = (id: string) => desain[id]?.nama ?? '';
    let tokoh = b.karakter.find((k) => /yunus|dzun ?nun|zun ?nun/i.test(nama(k.id))) ?? b.karakter.find((k) => k.id !== 'narator');
    if (!tokoh) {
      const id = Object.keys(desain).find((x) => /yunus/i.test(nama(x)));
      if (id) tokoh = {id, x: 0.3, y: 0.88, ekspresi: 'takut', aksi: 'tercebur'} as KarakterDiAdegan;
    }
    b.latar = 'laut';
    if (tokoh) {
      Object.assign(tokoh, {aksi: 'tercebur', x: 0.3, y: 0.88, menghadap: 'kanan', masuk: 'tidak', duduk: undefined, naik: undefined, memegang: 'tidak'});
      if (!tokoh.ekspresi || tokoh.ekspresi === 'netral' || tokoh.ekspresi === 'senang') tokoh.ekspresi = 'takut';
      b.karakter = [tokoh];
    }
    if (!a.figuranManual) b.figuran = [];
    if (!b.properti!.some((p) => p.jenis === 'kapal-layar' || p.jenis === 'kapal')) b.properti!.push({jenis: 'kapal-layar', x: 0.1, y: 0.7, skala: 0.45});
  }
  if (paus && !b.properti!.some((p) => p.jenis === 'paus')) b.properti!.push({jenis: 'paus', x: 0.7, y: 0.8, skala: 1});
  return b;
}

// ───────── Menukang: merakit kapal/bahtera/rumah → tokoh sendiri yang memegang & mengayunkan palu ─────────
const RE_TUKANG = /\b(merakit|membangun|membuat|mengerjakan|menyusun|memaku|memalu|menukang|bertukang)\b[^.?!]{0,40}\b(kapal|bahtera|perahu|rumah|kandang|pagar|papan|kayu|gubuk|pondok)\b|\b(memaku|memalu|menukang|bertukang)\b/;
export function tukangOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const s = (a.narasi ?? '').toLowerCase();
  if (!RE_TUKANG.test(s) || !a.karakter.length) return a;
  if (a.karakter.some((k) => k.aksi === 'memalu')) return a;
  const b: Adegan = {...a, karakter: a.karakter.map((k) => ({...k}))};
  const nama = (id: string) => (desain[id]?.nama ?? '').toLowerCase();
  let i = b.karakter.findIndex((k) => nama(k.id).split(/\s+/).some((w) => w.length > 2 && s.includes(w)) && DIAM.includes(k.aksi));
  if (i < 0) i = b.karakter.findIndex((k) => /\bnuh\b/.test(nama(k.id)) && DIAM.includes(k.aksi));
  if (i < 0) i = b.karakter.findIndex((k) => DIAM.includes(k.aksi));
  if (i < 0) return a;
  const k = b.karakter[i];
  Object.assign(k, {aksi: 'memalu', memegang: 'palu', duduk: undefined, naik: undefined, bicara: false, masuk: 'tidak'});
  // berdiri tepat di lambung bahtera sehingga palunya mengenai papan; manusia jauh lebih kecil dari bahtera raksasa
  if (/\b(kapal|bahtera|perahu)\b/.test(s)) Object.assign(k, {x: 0.3, y: 0.83, menghadap: 'kanan', skala: Math.min(k.skala ?? 1, 0.3)});
  return b;
}

/** Sutradara kisah, tetapi posisi & ukuran tokoh yang diatur user sendiri (posisiManual) tidak diubah. */
export function kisahOtomatis(aMentah: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const b = kisahOtomatisInti(aMentah, desain);
  const manual = new Map(aMentah.karakter.filter((k) => k.posisiManual || k.menghadap === 'depan' || k.menghadap === 'belakang').map((k) => [k.id, k]));
  if (!manual.size) return b;
  return {...b, karakter: b.karakter.map((k) => {
    const m = manual.get(k.id);
    if (!m) return k;
    // arah depan/belakang pilihan user tidak diubah sutradara
    const arah = m.menghadap === 'depan' || m.menghadap === 'belakang' ? {menghadap: m.menghadap} : {};
    return m.posisiManual ? {...k, x: m.x, y: m.y, skala: m.skala, ...arah} : {...k, ...arah};
  })};
}

function kisahOtomatisInti(aMentah: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const a = tukangOtomatis(ibadahOtomatis(burungOtomatis(lautOtomatis(sabaOtomatis(aMentah, desain), desain), desain), desain), desain);
  const s = (a.narasi ?? '').toLowerCase();
  const cocok = {
    api: RE.api.test(s),
    kayu: RE.kayu.test(s),
    hancur: RE.hancur.test(s),
    kapakLeher: RE.kapakLeher.test(s),
    puing: RE.puing.test(s),
    lontar: RE.lontar.test(s),
    doa: RE.doa.test(s) && !aksiIbadah(s),
    terikat: RE.terikat.test(s),
  };
  if (!Object.values(cocok).some(Boolean)) return a;

  const b: Adegan = {...a, karakter: a.karakter.map((k) => ({...k})), properti: [...(a.properti ?? [])].map((p) => ({...p}))};
  const prop = b.properti!;
  const ada = (j: JenisProperti) => prop.find((p) => p.jenis === j);
  const tambah = (p: PropertiDiAdegan) => {
    if (!ada(p.jenis)) prop.push(p);
    return ada(p.jenis)!;
  };

  // Tokoh nabi di adegan ini; bila belum tampil tetapi disebut, diambil dari tokoh video.
  let n: KarakterDiAdegan | undefined = b.karakter.find((k) => nabi(desain[k.id]));
  const perluNabi = cocok.lontar || cocok.hancur || cocok.doa || ((cocok.api || cocok.terikat) && /(ibrahim|nabi)/.test(s) && !cocok.kayu);
  if (!n && perluNabi && RE.nabi.test(s)) {
    const ids = Object.keys(desain).filter((id) => nabi(desain[id]));
    const id = ids.find((x) => /ibrahim/i.test(desain[x].nama ?? '')) ?? ids[0];
    if (id) {
      n = {id, x: 0.5, y: 0.86, ekspresi: 'netral', aksi: 'diam'} as KarakterDiAdegan;
      b.karakter.unshift(n);
    }
  }
  const lain = b.karakter.filter((k) => k !== n);
  const minggir = (x: number) => {
    for (const k of lain) if (Math.abs(k.x - x) < 0.22) k.x = batas(x < 0.5 ? x + 0.34 : x - 0.34);
  };

  if (cocok.lontar && n) {
    // nabi diikat di mangkuk pelontar, dilontarkan ke tengah kobaran api
    tambah({jenis: 'pelontar', x: 0.44, y: 0.86, skala: 0.8});
    const api = tambah({jenis: 'kobaran-api', x: 0.78, y: 0.86, skala: 0.85});
    tambah({jenis: 'kobaran-api-depan', x: api.x, y: 0.9, depan: true});
    Object.assign(n, {aksi: 'dilontarkan', memegang: 'tidak', y: 0.84, ekspresi: RE.senyum.test(s) ? 'senang' : 'tekad', masuk: undefined});
    n.x = api.x;
    // tokoh lain (raja, prajurit) menyaksikan dari kejauhan di kiri
    lain.forEach((k, i) => Object.assign(k, {x: 0.07 + i * 0.08, y: 0.76, skala: 0.62, menghadap: 'kanan'}));
    b.figuran = [];
    b.partikel = 'api';
  } else if ((cocok.api || cocok.terikat) && n && !cocok.kayu) {
    // tubuh terikat di tengah kobaran api — tenang, tersenyum
    if (cocok.api) {
      const api = tambah({jenis: 'kobaran-api', x: 0.5, y: 0.88});
      tambah({jenis: 'kobaran-api-depan', x: api.x, y: 0.92, depan: true});
      n.x = api.x;
      n.y = 0.86;
      minggir(api.x);
      b.partikel = 'api';
    }
    Object.assign(n, {aksi: 'terikat', memegang: 'tidak', masuk: undefined, ekspresi: RE.senyum.test(s) || cocok.api ? 'senang' : 'tekad'});
  } else if (cocok.api || cocok.kayu) {
    // menyiapkan api: tumpukan kayu menyala besar, prajurit melempar kayu bakar, asap tebal membubung
    const api = tambah({jenis: 'kobaran-api', x: 0.5, y: 0.84, skala: lain.length || n ? 0.8 : 1});
    minggir(api.x);
    if (n && Math.abs(n.x - api.x) < 0.22) n.x = batas(api.x < 0.5 ? api.x + 0.34 : api.x - 0.34);
    const fig = (a.figuran ?? pilihFiguran(a, desain)).filter((f) => f.peran !== 'penyulut' && f.peran !== 'pasukan');
    b.figuran = [...fig, {peran: 'penyulut', jumlah: lain.length + (n ? 1 : 0) > 1 ? 2 : 4}];
    b.partikel = 'api';
  }

  if (cocok.hancur && n) {
    // menghancurkan berhala dengan kapak
    const lama = prop.filter((p) => BERHALA.includes(p.jenis));
    const target = n.x < 0.5 ? batas(n.x + 0.32) : batas(n.x - 0.32);
    for (const p of lama) p.jenis = p.jenis === 'deretan-berhala' ? 'puing-berhala' : 'berhala-hancur';
    if (!prop.some((p) => p.jenis === 'berhala-hancur')) prop.push({jenis: 'berhala-hancur', x: target, y: 0.86});
    const sasaran = prop.find((p) => p.jenis === 'berhala-hancur')!;
    Object.assign(n, {aksi: 'menyerang', memegang: 'kapak-kayu', menghadap: sasaran.x >= n.x ? 'kanan' : 'kiri', ekspresi: 'tekad'});
    // berhala yang dihancurkan jauh lebih besar dari tokoh (sekitar 1,5x tinggi orang)
    for (const p of prop) if (p.jenis === 'berhala-hancur') p.skala = p === sasaran ? Math.max(p.skala ?? 1, 3) : Math.min(p.skala ?? 1, 1.4);
    // beri ruang: berhala di satu sisi, nabi di sisi lain
    sasaran.x = n.x <= 0.5 ? 0.7 : 0.3;
    n.x = sasaran.x > 0.5 ? Math.min(n.x, 0.2) : Math.max(n.x, 0.8);
    n.menghadap = sasaran.x >= n.x ? 'kanan' : 'kiri';
    b.figuran = []; // di kuil berhala yang sepi
    b.partikel = 'debu';
  }

  if (cocok.kapakLeher) {
    // berhala terbesar dengan kapak tergantung di lehernya
    // kapak tergantung di leher berhala PALING BESAR; berhala lain lebih kecil di sekitarnya
    const calon = prop.filter((p) => BERHALA.includes(p.jenis));
    const besar = calon.find((p) => p.jenis === 'berhala-emas') ?? calon.sort((a, b) => (b.skala ?? 1) - (a.skala ?? 1))[0];
    if (besar) Object.assign(besar, {jenis: 'berhala-kapak'});
    else prop.push({jenis: 'berhala-kapak', x: (n?.x ?? 0.5) < 0.5 ? 0.68 : 0.32, y: 0.86});
    const raksasa = prop.find((p) => p.jenis === 'berhala-kapak')!;
    raksasa.skala = Math.max(raksasa.skala ?? 1, 3);
    raksasa.x = (n?.x ?? 0.3) <= 0.5 ? 0.64 : 0.36;
    for (const p of prop) if (p !== raksasa && (BERHALA.includes(p.jenis) || p.jenis === 'berhala-hancur' || p.jenis === 'puing-berhala')) p.skala = Math.min(p.skala ?? 1, 1.1);
    if (n) n.x = raksasa.x > 0.5 ? 0.2 : 0.8;
    b.figuran = [];
    if (!cocok.hancur && !prop.some((p) => p.jenis === 'puing-berhala')) {
      const kx = prop.find((p) => p.jenis === 'berhala-kapak')!.x;
      // patung-patung kecil yang sudah hancur di sekitar berhala raksasa
      prop.push({jenis: 'puing-berhala', x: batas(kx < 0.5 ? kx + 0.36 : kx - 0.3), y: 0.9, skala: 1.1});
      prop.push({jenis: 'puing-berhala', x: batas(kx < 0.5 ? kx - 0.3 : kx + 0.36), y: 0.92, skala: 0.9});
    }
    if (n && !cocok.hancur && ['diam', 'bicara'].includes(n.aksi)) n.memegang = 'tidak';
  }

  if (cocok.puing && !cocok.hancur) {
    const lama = prop.filter((p) => BERHALA.includes(p.jenis));
    for (const p of lama) p.jenis = 'puing-berhala';
    if (!lama.length && !prop.some((p) => p.jenis === 'puing-berhala')) prop.push({jenis: 'puing-berhala', x: (n?.x ?? 0.5) < 0.5 ? 0.7 : 0.3, y: 0.88});
  }

  if (cocok.doa && n && !['terikat', 'dilontarkan', 'menyerang'].includes(n.aksi)) {
    // berdoa kepada Allah dengan menengadahkan tangan
    Object.assign(n, {aksi: 'berdoa', memegang: 'tidak', ekspresi: 'netral', duduk: undefined});
    if (!ada('cahaya-ilahi')) prop.push({jenis: 'cahaya-ilahi', x: n.x, y: n.y ?? 0.86});
  }

  b.properti = prop;
  // figuran yang diatur sendiri oleh pengguna (Editor Adegan → Panggung → Atur sendiri) tidak diubah
  if (a.figuranManual && a.figuran !== undefined) b.figuran = a.figuran;
  return b;
}
