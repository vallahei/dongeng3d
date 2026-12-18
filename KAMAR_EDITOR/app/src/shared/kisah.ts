// Sutradara kisah: memperkaya adegan secara otomatis dari isi narasinya, tepat sebelum digambar
// (pratinjau & render), tanpa mengubah storyboard. Fokus kisah Nabi Ibrahim:
// api raksasa berasap, tubuh terikat di tengah api, prajurit melempar kayu bakar, pelontar (manjaniq),
// berhala dihancurkan dengan kapak, kapak dikalungkan di leher berhala terbesar, puing berhala, berdoa.
// Adegan dengan sutradaraOtomatis === false tidak disentuh.
import type {Adegan, DesainKarakter, JenisProperti, KarakterDiAdegan, PropertiDiAdegan} from './tipe';
import {perbaruiDesainNabi, tokohMalaikat} from './desainOtomatis';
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

const BERHALA: JenisProperti[] = ['berhala-batu', 'berhala-emas', 'berhala-kayu', 'deretan-berhala'];

const nabi = (d?: DesainKarakter) => {
  if (!d) return false;
  const n = perbaruiDesainNabi(d);
  return Boolean(n.wajahCahaya) && !tokohMalaikat(n.nama ?? '');
};

const batas = (x: number) => Math.min(0.92, Math.max(0.08, x));

export function kisahOtomatis(a: Adegan, desain: Record<string, DesainKarakter>): Adegan {
  const s = (a.narasi ?? '').toLowerCase();
  const cocok = {
    api: RE.api.test(s),
    kayu: RE.kayu.test(s),
    hancur: RE.hancur.test(s),
    kapakLeher: RE.kapakLeher.test(s),
    puing: RE.puing.test(s),
    lontar: RE.lontar.test(s),
    doa: RE.doa.test(s),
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
    // berhala yang dihancurkan cukup besar (setinggi orang dewasa atau lebih)
    for (const p of prop) if (p.jenis === 'berhala-hancur') p.skala = Math.max(p.skala ?? 1, p === sasaran ? 2 : 1.6);
    if (Math.abs(sasaran.x - n.x) < 0.4) {
      if (Math.abs(sasaran.x - 0.5) < 0.15) sasaran.x = n.x <= 0.5 ? 0.68 : 0.32;
      n.x = batas(sasaran.x + (sasaran.x > 0.5 ? -0.42 : 0.42));
    }
    b.figuran = []; // di kuil berhala yang sepi
    b.partikel = 'debu';
  }

  if (cocok.kapakLeher) {
    // berhala terbesar dengan kapak tergantung di lehernya
    const besar = prop.find((p) => p.jenis === 'berhala-emas') ?? prop.find((p) => p.jenis === 'deretan-berhala') ?? prop.find((p) => BERHALA.includes(p.jenis));
    if (besar) Object.assign(besar, {jenis: 'berhala-kapak', skala: Math.max(besar.skala ?? 1, 1.9)});
    else prop.push({jenis: 'berhala-kapak', x: (n?.x ?? 0.5) < 0.5 ? 0.7 : 0.3, y: 0.86, skala: 1.9});
    b.figuran = [];
    if (!cocok.hancur && !prop.some((p) => p.jenis === 'puing-berhala')) {
      const kx = prop.find((p) => p.jenis === 'berhala-kapak')!.x;
      prop.push({jenis: 'puing-berhala', x: batas(kx < 0.5 ? kx + 0.38 : kx - 0.38), y: 0.88, skala: 0.8});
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
  return b;
}
