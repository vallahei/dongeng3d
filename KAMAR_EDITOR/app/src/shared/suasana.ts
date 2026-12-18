// Pemilih suasana adegan (latar, waktu, cuaca) dari teks naskah/narasi.
// Dipakai sutradara otomatis (lib/naskah.ts) dan tombol "Latar otomatis" di dashboard.
import type {Cuaca, JenisLatar, Waktu} from './tipe';
import {latarDariTeks, latarDominan} from './desainOtomatis';
import {tebakAdat} from './senjata';

export interface Keadaan {
  latar: JenisLatar;
  waktu: Waktu;
  cuaca: Cuaca;
}

/** Urutan penting: yang pertama cocok dipakai. */
export const POLA_WAKTU: Array<[Waktu, RegExp]> = [
  ['sore', /\bsore\b|menjelang senja|\b(ashar|asar)\b/],
  ['malam', /malam|gelap|\bbulan purnama|cahaya bulan|tengah malam|pukul (dua|tiga|dua belas)|bintang-bintang/],
  ['senja', /senja|petang|matahari terbenam|magrib|maghrib|langit jingga/],
  ['pagi', /pagi|fajar|subuh|matahari terbit|keesokan harinya/],
  ['siang', /\bsiang\b|tengah hari/],
];

export const POLA_CUACA: Array<[Cuaca, RegExp]> = [
  ['cerah', /hujan (reda|berhenti)|langit (kembali )?cerah|cuaca cerah|pelangi/],
  ['badai', /badai|petir|guntur|halilintar|geledek|kilat menyambar|topan/],
  ['gerimis', /gerimis|rintik/],
  ['hujan', /hujan|kehujanan|diguyur|basah kuyup/],
  ['kabut', /kabut|berkabut|halimun/],
  ['mendung', /mendung|awan (gelap|hitam|kelabu)|langit kelabu/],
  ['terik', /terik|panas menyengat|kemarau|matahari membakar|gersang|kepanasan/],
  ['berawan', /berawan|awan berarak/],
];

/** Latar yang cocok dengan zaman/budaya cerita: di kisah Arab kuno (zaman para nabi) desa → kota Arab
 *  bertembok tanah, istana → balairung raja Arab, sawah/hutan → gurun, dst. */
export function latarZaman(latar: JenisLatar, adat?: string): JenisLatar {
  if (adat !== 'arab') return latar;
  const peta: Partial<Record<JenisLatar, JenisLatar>> = {
    desa: 'kota-arab',
    kota: 'kota-arab',
    pasar: 'kota-arab',
    istana: 'istana-arab',
    candi: 'istana-arab',
    sawah: 'gurun',
    'hutan-tropis': 'gurun',
    'hutan-bambu': 'gurun',
    pegunungan: 'gurun',
    perkemahan: 'kemah-gurun',
  };
  return peta[latar] ?? latar;
}

/** Keadaan adegan berikutnya: yang disebut teks dipakai, sisanya meneruskan adegan sebelumnya. */
export function keadaanBerikut(teks: string, lama: Keadaan, adat?: string): Keadaan & {dariTeks: {latar: boolean; waktu: boolean; cuaca: boolean}} {
  const s = teks.toLowerCase();
  const mentah = latarDariTeks(s);
  const latarTeks = mentah && latarZaman(mentah, adat);
  const latar = latarTeks ?? lama.latar;

  const sW = s.replace(/awan (gelap|hitam|kelabu)|langit (gelap|kelabu)|(ruang|kamar|gua|lorong)( yang)? gelap|kegelapan hati/g, '');
  const w = POLA_WAKTU.find(([, re]) => re.test(sW));
  let waktu: Waktu = w?.[0] ?? lama.waktu;
  const waktuTeks = Boolean(w);
  if (latar === 'gua' && waktu === 'siang') waktu = 'malam';

  const pindah = latar !== lama.latar && latar !== 'rumah' && lama.latar !== 'rumah';
  let cuaca: Cuaca = pindah ? 'cerah' : lama.cuaca;
  const c = POLA_CUACA.find(([, re]) => re.test(s));
  if (c) cuaca = c[0];
  const cuacaTeks = Boolean(c);
  if (cuaca === 'terik' && (waktu === 'malam' || waktu === 'senja')) cuaca = 'cerah';

  return {latar, waktu, cuaca, dariTeks: {latar: Boolean(latarTeks), waktu: waktuTeks, cuaca: cuacaTeks}};
}

/** Latar pembuka cerita: dari judul/ide, atau tempat yang paling sering disebut. */
export function latarAwal(judul: string, semuaTeks: string[], adat?: string): JenisLatar {
  return latarZaman(latarDariTeks(judul) ?? latarDominan(semuaTeks, 'desa'), adat);
}

/** Atur ulang latar, waktu & cuaca semua adegan sekaligus dari narasinya. */
export function aturSuasana(judul: string, narasi: string[], horor = false): Keadaan[] {
  const adat = tebakAdat([judul, ...narasi].join(' '))?.id;
  let k: Keadaan = {latar: latarAwal(judul, [judul, ...narasi], adat), waktu: horor ? 'malam' : 'pagi', cuaca: 'cerah'};
  return narasi.map((t) => {
    const b = keadaanBerikut(t, k, adat);
    k = {latar: b.latar, waktu: b.waktu, cuaca: b.cuaca};
    return k;
  });
}
