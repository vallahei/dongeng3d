// Tokoh sejarah Islam yang dikenal luas: khulafaur rasyidin, sahabat & shahabiyah, panglima, tabi'in,
// imam mazhab & ulama, ilmuwan, khalifah & sultan (Umayyah, Abbasiyah, Andalusia, Ayyubiyah, Mamluk,
// Seljuk, Utsmani), Wali Songo & tokoh Islam Nusantara.
// Dikenali dari nama di naskah (lihat rancangKarakter) dan diekspor ke pustaka/karakter/islam-*.json.
// Penampilan mengikuti zamannya (pakaian, tutup kepala, senjata) — perkiraan artistik, bukan potret.
// Nabi, rasul & malaikat TIDAK ada di sini: mereka selalu tampil sebagai cahaya.
// Ummahatul mukminin, putri-putri & cucu Nabi juga tampil sebagai cahaya (adab yang umum dipegang);
// bisa diubah di Pustaka lewat centang "Tampil sebagai cahaya".
import type {DesainKarakter} from './tipe';

export type GayaIslam =
  | 'khalifah' // khulafaur rasyidin: gamis sederhana, imamah, jubah luar
  | 'sahabat'
  | 'panglima' // zaman sahabat & tabi'in: baju besi, imamah
  | 'shahabiyah'
  | 'ahlul-bait' // tampil sebagai cahaya
  | 'ulama'
  | 'sufi'
  | 'ilmuwan'
  | 'khalifah-dinasti' // Umayyah, Abbasiyah, Andalusia, Mughal: bisht & sorban raja
  | 'sultan-perang' // Ayyubiyah, Zanki, Seljuk, Mamluk: baju besi, helm berlilit sorban
  | 'utsmani' // sultan Utsmani: kaftan & sorban besar
  | 'perempuan-istana'
  | 'wali' // Wali Songo
  | 'raja-nusantara'
  | 'pejuang-nusantara'
  | 'ulama-nusantara';

export interface TokohIslam {
  id: string; // id pustaka: islam-<slug>
  nama: string;
  kelompok: string;
  ket: string;
  gaya: GayaIslam;
  /** Nama lain yang juga dikenali di naskah. */
  alias?: string[];
  /** Nama satu kata (Umar, Ali, Khadijah) — dikenali hanya pada cerita zaman Arab. */
  namaPendek?: string[];
  perempuan?: boolean;
  adat?: string;
  d?: Partial<DesainKarakter>;
}

const K = {
  rasyidin: 'Khulafaur Rasyidin',
  ahlulBait: 'Ahlul Bait & Ummahatul Mukminin',
  panglima: 'Panglima zaman sahabat',
  sahabat: 'Sahabat Nabi',
  shahabiyah: 'Shahabiyah (sahabat perempuan)',
  tabiin: "Tabi'in & Bani Umayyah",
  abbasiyah: 'Bani Abbasiyah',
  ulama: 'Imam mazhab & ulama',
  ilmuwan: 'Ilmuwan & penjelajah Muslim',
  andalus: 'Andalusia & Maghrib',
  perangSalib: 'Ayyubiyah, Zanki, Seljuk & Mamluk',
  utsmani: 'Turki Utsmani',
  dunia: 'Pemimpin & pejuang Muslim dunia',
  walisongo: 'Wali Songo',
  nusantara: 'Tokoh Islam Nusantara',
} as const;
export const KELOMPOK_ISLAM: string[] = Object.values(K);

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

type Isi = Omit<TokohIslam, 'id' | 'kelompok'>;
const kel = (kelompok: string, daftar: Isi[]): TokohIslam[] => daftar.map((t) => ({...t, kelompok, id: `islam-${slug(t.nama)}`}));

const ZIRAH = {pakaian: 'zirah', celana: '#d8c8a8', sepatu: '#6b4a2e', sabuk: '#5a3a22'} as const;

export const TOKOH_ISLAM: TokohIslam[] = [
  ...kel(K.rasyidin, [
    {nama: 'Abu Bakar ash-Shiddiq', namaPendek: ['Abu Bakar', 'Abu Bakr'], alias: ['abu bakar', 'abu bakr', 'abu bakar as-siddiq'], gaya: 'khalifah', ket: 'Khalifah pertama, sahabat terdekat Nabi: berperawakan kurus, berjenggot, lembut namun teguh.', d: {jenggot: 'lebat', kumis: 'tipis', kulit: '#c0906a', rambut: '#e8e6e0', baju: '#e8dcc0', warnaTutup: '#f3efe4', jubahBesar: '#8a6a44', tinggi: 0.98}},
    {nama: 'Umar bin Khattab', namaPendek: ['Umar'], alias: ['umar al-faruq'], gaya: 'khalifah', ket: 'Khalifah kedua, Al-Faruq: tinggi besar, berjenggot lebat, gamis sederhana bertambal, imamah putih.', d: {baju: '#c9b48a', bajuAksen: '#8a7450', celana: '#b8a070', tambalan: true, warnaTutup: '#f3efe4', jenggot: 'lebat', kumis: 'tebal', gayaRambut: 'cepak', kulit: '#b07a52', rambut: '#2a1a12', tinggi: 1.12, pinggang: 'pedang-arab', jubahBesar: '#6b4e36'}},
    {nama: 'Utsman bin Affan', namaPendek: ['Utsman', 'Usman'], alias: ['usman bin affan', 'dzun nurain', 'dzunnurain'], gaya: 'khalifah', ket: 'Khalifah ketiga, Dzun Nurain: dermawan, berwajah tampan, berjenggot rapi, pakaian bersih.', d: {baju: '#f3efe4', bajuAksen: '#c9b48a', warnaTutup: '#f3efe4', jenggot: 'lebat', kumis: 'tipis', kulit: '#c8966a', rambut: '#3a2418', jubahBesar: '#3a5a4a'}},
    {nama: 'Ali bin Abi Thalib', namaPendek: ['Ali'], alias: ['sayyidina ali', 'asadullah'], gaya: 'panglima', ket: 'Khalifah keempat, Singa Allah: baju besi, imamah hitam, pedang Dzulfiqar.', d: {baju: '#8a8f96', bajuAksen: '#4a4f56', warnaTutup: '#1e1e22', jenggot: 'lebat', kumis: 'tebal', gayaRambut: 'pendek', kulit: '#a87250', rambut: '#1a1210', senjata: 'dzulfiqar', jubahBesar: '#1f3a2e'}},
  ]),
  ...kel(K.ahlulBait, [
    {nama: 'Khadijah binti Khuwailid', namaPendek: ['Khadijah'], alias: ['siti khadijah', 'khadijah al-kubra'], gaya: 'ahlul-bait', perempuan: true, ket: 'Istri pertama Nabi, saudagar mulia Makkah (tampil sebagai cahaya).'},
    {nama: 'Aisyah binti Abu Bakar', namaPendek: ['Aisyah'], alias: ['siti aisyah', 'aisyah ummul mukminin'], gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin, ahli ilmu & periwayat hadits (tampil sebagai cahaya).'},
    {nama: 'Hafshah binti Umar', namaPendek: ['Hafshah', 'Hafsah'], gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin, penjaga mushaf pertama (tampil sebagai cahaya).'},
    {nama: "Saudah binti Zam'ah", gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin (tampil sebagai cahaya).'},
    {nama: 'Ummu Salamah', alias: ['hindun binti abi umayyah'], gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin yang bijaksana (tampil sebagai cahaya).'},
    {nama: 'Zainab binti Jahsy', gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin yang dermawan (tampil sebagai cahaya).'},
    {nama: 'Juwairiyah binti al-Harits', gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin dari Bani Musthaliq (tampil sebagai cahaya).'},
    {nama: 'Shafiyyah binti Huyay', gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin (tampil sebagai cahaya).'},
    {nama: 'Maimunah binti al-Harits', gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin (tampil sebagai cahaya).'},
    {nama: 'Ummu Habibah', alias: ['ramlah binti abi sufyan'], gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin (tampil sebagai cahaya).'},
    {nama: 'Zainab binti Khuzaimah', alias: ['ummul masakin'], gaya: 'ahlul-bait', perempuan: true, ket: 'Ummul mukminin, ibu orang-orang miskin (tampil sebagai cahaya).'},
    {nama: 'Mariyah al-Qibthiyah', gaya: 'ahlul-bait', perempuan: true, ket: 'Ibu dari Ibrahim putra Nabi (tampil sebagai cahaya).'},
    {nama: 'Fatimah az-Zahra', namaPendek: ['Fatimah'], alias: ['fatimah binti muhammad', 'sayyidah fatimah'], gaya: 'ahlul-bait', perempuan: true, ket: 'Putri Nabi, istri Ali bin Abi Thalib (tampil sebagai cahaya).'},
    {nama: 'Zainab binti Muhammad', gaya: 'ahlul-bait', perempuan: true, ket: 'Putri sulung Nabi (tampil sebagai cahaya).'},
    {nama: 'Ruqayyah binti Muhammad', gaya: 'ahlul-bait', perempuan: true, ket: 'Putri Nabi, istri Utsman bin Affan (tampil sebagai cahaya).'},
    {nama: 'Ummu Kultsum binti Muhammad', gaya: 'ahlul-bait', perempuan: true, ket: 'Putri Nabi, istri Utsman bin Affan (tampil sebagai cahaya).'},
    {nama: 'Hasan bin Ali', namaPendek: ['Hasan'], alias: ['al-hasan bin ali'], gaya: 'ahlul-bait', ket: 'Cucu Nabi, pemuda penghulu surga (tampil sebagai cahaya).'},
    {nama: 'Husain bin Ali', namaPendek: ['Husain', 'Husein'], alias: ['al-husain bin ali', 'husein bin ali'], gaya: 'ahlul-bait', ket: 'Cucu Nabi, syahid di Karbala (tampil sebagai cahaya).'},
  ]),
  ...kel(K.panglima, [
    {nama: 'Hamzah bin Abdul Muthalib', namaPendek: ['Hamzah'], alias: ['sayyidina hamzah', 'singa padang pasir'], gaya: 'panglima', ket: 'Singa Allah, paman Nabi, syahid di Uhud: tegap, baju besi, imamah, pedang.', d: {warnaTutup: '#6b4e36', jenggot: 'lebat', kumis: 'tebal', kulit: '#9a6440', tinggi: 1.1}},
    {nama: 'Khalid bin Walid', namaPendek: ['Khalid'], alias: ['khalid saifullah', 'pedang allah'], gaya: 'panglima', ket: 'Saifullah (Pedang Allah): panglima berkuda tak terkalahkan, helm berlilit sorban merah, jubah merah.', d: {baju: '#9aa0a8', bajuAksen: '#5a5f66', tutupKepala: 'helm-sorban', warnaTutup: '#9a2a2a', jenggot: 'lebat', kumis: 'tebal', kulit: '#a06a44', pinggang: 'khanjar', jubahBesar: '#8a1f24', tinggi: 1.1}},
    {nama: "Sa'ad bin Abi Waqqas", alias: ['saad bin abi waqqash', 'sa‘ad bin abi waqqas'], gaya: 'panglima', ket: 'Pemanah ulung, panglima Qadisiyah: baju besi, imamah, busur & panah, pedang di pinggang.', d: {baju: '#8d8670', warnaTutup: '#e8dcc0', jenggot: 'pendek', kumis: 'tipis', gayaRambut: 'keriting', senjata: 'busur-panah', pinggang: 'pedang-arab'}},
    {nama: 'Amr bin Ash', alias: ['amru bin ash', "amr bin al-'ash", 'amr ibn al-as'], gaya: 'panglima', ket: 'Penakluk Mesir yang cerdik: baju besi, keffiyeh, jubah coklat.', d: {tutupKepala: 'keffiyeh', warnaTutup: '#e8dcc0', jenggot: 'runcing', kumis: 'melintang', jubahBesar: '#6b4a2e'}},
    {nama: 'Abu Ubaidah bin Jarrah', namaPendek: ['Abu Ubaidah'], alias: ['abu ubaidah'], gaya: 'panglima', ket: 'Kepercayaan umat, panglima Syam: tinggi kurus, baju besi, imamah putih.', d: {jenggot: 'tipis', kumis: 'tipis', kulit: '#b88a60', tinggi: 1.1}},
    {nama: 'Zubair bin Awwam', namaPendek: ['Zubair'], gaya: 'panglima', ket: 'Hawari (penolong) Nabi: imamah kuning seperti di Perang Badar, baju besi.', d: {warnaTutup: '#e0b245', jenggot: 'pendek'}},
    {nama: 'Thalhah bin Ubaidillah', namaPendek: ['Thalhah'], gaya: 'panglima', ket: 'Perisai Nabi di Uhud: baju besi, imamah, tangan berbalut luka perang.', d: {warnaTutup: '#2d6a4f', jenggot: 'pendek'}},
    {nama: "Mush'ab bin Umair", alias: ['mushab bin umair'], gaya: 'panglima', ket: 'Duta Islam pertama ke Madinah, pembawa panji di Uhud.', d: {alat: 'bendera', pakaian: 'gamis', baju: '#efe6d2', jenggot: 'tipis', kumis: 'tipis', warnaTutup: '#f3efe4'}},
    {nama: 'Jafar bin Abi Thalib', alias: ["ja'far bin abi thalib", 'jafar ath-thayyar'], gaya: 'panglima', ket: "Ja'far ath-Thayyar, panglima Mu'tah pembawa panji.", d: {alat: 'bendera', jenggot: 'pendek', warnaTutup: '#1e1e22'}},
    {nama: 'Zaid bin Haritsah', gaya: 'panglima', ket: "Panglima pertama di Perang Mu'tah, anak angkat Nabi: kulit gelap.", d: {kulit: '#7a4a2e', jenggot: 'pendek'}},
    {nama: 'Abdullah bin Rawahah', gaya: 'panglima', ket: "Penyair & panglima ketiga di Mu'tah.", d: {jenggot: 'pendek', warnaTutup: '#e8dcc0'}},
    {nama: 'Usamah bin Zaid', namaPendek: ['Usamah'], gaya: 'panglima', ket: 'Panglima termuda: pemuda berkulit gelap, baju besi, imamah putih.', d: {kulit: '#6a4028', jenggot: 'tipis', kumis: 'tipis', senjata: 'tombak-arab'}},
    {nama: "Qa'qa' bin Amr", alias: ['qaqa bin amr'], gaya: 'panglima', ket: 'Pahlawan Qadisiyah & Yarmuk yang perkasa.', d: {tutupKepala: 'helm-sorban', warnaTutup: '#e8dcc0', jenggot: 'lebat', tinggi: 1.08}},
    {nama: 'Miqdad bin Aswad', gaya: 'panglima', ket: 'Penunggang kuda pertama dalam Islam (Perang Badar).', d: {kulit: '#8a5a3a', jenggot: 'lebat'}},
    {nama: 'Mutsanna bin Haritsah', alias: ['al-mutsanna'], gaya: 'panglima', ket: 'Panglima penakluk Irak.', d: {tutupKepala: 'keffiyeh', jenggot: 'pendek'}},
    {nama: "Nu'man bin Muqarrin", alias: ['numan bin muqarrin'], gaya: 'panglima', ket: 'Panglima Perang Nahawand.', d: {jenggot: 'lebat'}},
    {nama: 'Syurahbil bin Hasanah', gaya: 'panglima', ket: 'Panglima penakluk Syam.', d: {jenggot: 'pendek'}},
    {nama: 'Ikrimah bin Abi Jahl', gaya: 'panglima', ket: 'Putra Abu Jahal yang masuk Islam, syahid di Yarmuk.', d: {jenggot: 'pendek', kumis: 'tebal', tutupKepala: 'keffiyeh'}},
    {nama: 'Dhirar bin Azwar', alias: ['dirar bin azwar'], gaya: 'panglima', ket: 'Pendekar berkuda tanpa baju besi di Perang Ajnadin.', d: {pakaian: 'gamis', baju: '#6b4e36', jenggot: 'pendek', gayaRambut: 'gondrong'}},
    {nama: 'Abu Dujanah', gaya: 'panglima', ket: 'Pendekar Uhud berikat kepala merah, memegang pedang Nabi.', d: {tutupKepala: 'tidak', ikatKepala: '#c0392b', gayaRambut: 'keriting', jenggot: 'pendek'}},
    {nama: 'Al-Bara bin Malik', gaya: 'panglima', ket: 'Pemberani yang dilempar ke dalam benteng di Perang Yamamah.', d: {jenggot: 'pendek', gayaRambut: 'acak'}},
    {nama: 'Uqbah bin Nafi', gaya: 'panglima', ket: 'Penakluk Afrika Utara, pendiri kota Kairouan.', d: {tutupKepala: 'helm-sorban', warnaTutup: '#f3efe4', jenggot: 'lebat'}},
  ]),
  ...kel(K.sahabat, [
    {nama: 'Bilal bin Rabah', namaPendek: ['Bilal'], gaya: 'sahabat', ket: "Muadzin pertama, bekas budak dari Habasyah yang teguh: kulit gelap, suara merdu.", d: {kulit: '#5a3420', rambut: '#141210', gayaRambut: 'keriting', jenggot: 'pendek', tutupKepala: 'imamah', warnaTutup: '#f3efe4', baju: '#e2d4b4', tinggi: 1.06}},
    {nama: 'Abdurrahman bin Auf', gaya: 'sahabat', ket: 'Saudagar kaya yang sangat dermawan.', d: {pakaian: 'bisht', baju: '#4a3020', bajuAksen: '#d9a441', jenggot: 'lebat', kalung: undefined}},
    {nama: 'Salman al-Farisi', namaPendek: ['Salman'], alias: ['salman al farisi'], gaya: 'sahabat', ket: 'Pencari kebenaran dari Persia, pengusul strategi parit (Khandaq).', d: {kulit: '#d0a07a', jenggot: 'lebat', kumis: 'tebal', tutupKepala: 'sorban', warnaTutup: '#c9b48a', baju: '#8a7a62'}},
    {nama: 'Abu Hurairah', namaPendek: ['Abu Hurairah'], gaya: 'sahabat', ket: 'Periwayat hadits terbanyak, penyayang kucing.', d: {jenggot: 'pendek', baju: '#efe6d2', alat: 'buku'}},
    {nama: "Abdullah bin Mas'ud", alias: ['ibnu masud', 'ibnu mas‘ud'], gaya: 'sahabat', ket: 'Ahli Al-Qur’an bertubuh kecil kurus.', d: {tinggi: 0.86, jenggot: 'pendek', alat: 'buku'}},
    {nama: "Mu'adz bin Jabal", namaPendek: ['Muadz'], alias: ['muadz bin jabal'], gaya: 'sahabat', ket: 'Sahabat paling paham halal-haram, utusan ke Yaman.', d: {jenggot: 'tipis', kulit: '#c8966a', alat: 'buku'}},
    {nama: "Ubay bin Ka'ab", alias: ['ubay bin kaab'], gaya: 'sahabat', ket: 'Penghulu para qari (ahli bacaan Al-Qur’an).', d: {jenggot: 'lebat', rambut: '#e8e6e0', alat: 'buku'}},
    {nama: 'Zaid bin Tsabit', gaya: 'sahabat', ket: 'Penulis wahyu & pengumpul mushaf Al-Qur’an.', d: {jenggot: 'tipis', alat: 'buku'}},
    {nama: 'Abu Dzar al-Ghifari', namaPendek: ['Abu Dzar'], gaya: 'sahabat', ket: 'Sahabat zuhud yang lantang membela kaum miskin.', d: {tambalan: true, baju: '#8a7a62', jenggot: 'lebat', kulit: '#8a5a3a'}},
    {nama: 'Ammar bin Yasir', namaPendek: ['Ammar'], gaya: 'sahabat', ket: 'Putra keluarga syahid pertama, teguh di bawah siksaan.', d: {jenggot: 'pendek', kulit: '#8a5a3a', tambalan: true}},
    {nama: 'Yasir bin Amir', gaya: 'sahabat', ket: 'Ayah Ammar, syahid di masa awal dakwah.', d: {jenggot: 'panjang', rambut: '#e8e6e0', tambalan: true}},
    {nama: 'Abdullah bin Abbas', alias: ['ibnu abbas'], gaya: 'sahabat', ket: 'Turjumanul Qur’an, ahli tafsir.', d: {jenggot: 'pendek', alat: 'buku'}},
    {nama: 'Abdullah bin Umar', alias: ['ibnu umar'], gaya: 'sahabat', ket: 'Putra Umar, sangat teliti meneladani sunnah.', d: {jenggot: 'lebat', kumis: 'tipis', tinggi: 1.06}},
    {nama: 'Anas bin Malik', gaya: 'sahabat', ket: 'Pelayan Nabi sejak kecil, periwayat hadits.', d: {jenggot: 'pendek'}},
    {nama: "Abu Musa al-Asy'ari", alias: ['abu musa al-asyari'], gaya: 'sahabat', ket: 'Sahabat dari Yaman bersuara merdu, gubernur Bashrah.', d: {jenggot: 'tipis'}},
    {nama: 'Said bin Zaid', gaya: 'sahabat', ket: 'Salah satu sepuluh sahabat yang dijamin surga.', d: {jenggot: 'pendek'}},
    {nama: "Sa'ad bin Mu'adz", alias: ['saad bin muadz'], gaya: 'sahabat', ket: 'Pemimpin kaum Anshar (Aus), syahid setelah Khandaq.', d: {jenggot: 'lebat', tinggi: 1.08}},
    {nama: 'Abu Ayyub al-Anshari', gaya: 'sahabat', ket: 'Tuan rumah Nabi di Madinah, wafat di depan Konstantinopel.', d: {jenggot: 'panjang', rambut: '#e8e6e0'}},
    {nama: 'Hudzaifah bin al-Yaman', alias: ['hudzaifah al-yaman'], gaya: 'sahabat', ket: 'Pemegang rahasia Nabi, pengintai di Perang Khandaq.', d: {jenggot: 'pendek', tutupKepala: 'keffiyeh'}},
    {nama: 'Khabbab bin Arats', gaya: 'sahabat', ket: 'Pandai besi yang disiksa karena imannya.', d: {jenggot: 'pendek', tambalan: true, alat: 'palu'}},
    {nama: 'Shuhaib ar-Rumi', gaya: 'sahabat', ket: 'Sahabat berkulit kemerahan yang meninggalkan hartanya demi hijrah.', d: {kulit: '#e0a882', rambut: '#8a4a2a', jenggot: 'pendek'}},
    {nama: 'Abbas bin Abdul Muthalib', namaPendek: ['Abbas'], gaya: 'sahabat', ket: 'Paman Nabi, pengurus air zamzam.', d: {pakaian: 'bisht', baju: '#3a2a20', bajuAksen: '#c9a441', jenggot: 'lebat', rambut: '#e8e6e0'}},
    {nama: 'Hassan bin Tsabit', gaya: 'sahabat', ket: 'Penyair Nabi.', d: {jenggot: 'panjang', rambut: '#e8e6e0'}},
    {nama: "Utsman bin Mazh'un", alias: ['utsman bin mazhun'], gaya: 'sahabat', ket: 'Sahabat ahli ibadah yang zuhud.', d: {jenggot: 'pendek', tambalan: true}},
    {nama: 'Abu Darda', gaya: 'sahabat', ket: 'Ahli hikmah, hakim di Damaskus.', d: {jenggot: 'lebat', alat: 'buku'}},
    {nama: 'Abdullah bin Zubair', gaya: 'sahabat', ket: 'Bayi pertama kaum Muhajirin di Madinah, pemimpin Makkah.', d: {jenggot: 'tipis'}},
    {nama: 'Abu Thalhah al-Anshari', gaya: 'sahabat', ket: 'Pemanah Anshar yang dermawan.', d: {jenggot: 'pendek', senjata: 'busur-panah'}},
    {nama: 'Abdullah bin Ummi Maktum', gaya: 'sahabat', ket: 'Muadzin Nabi yang tunanetra.', d: {jenggot: 'lebat', alat: 'tongkat'}},
    {nama: 'Wahsyi bin Harb', namaPendek: ['Wahsyi'], gaya: 'sahabat', ket: 'Pelempar tombak dari Habasyah yang kemudian bertaubat.', d: {kulit: '#4a2c1a', gayaRambut: 'keriting', jenggot: 'pendek', senjata: 'tombak-arab'}},
  ]),
  ...kel(K.shahabiyah, [
    {nama: 'Sumayyah binti Khayyat', namaPendek: ['Sumayyah'], gaya: 'shahabiyah', perempuan: true, ket: 'Syahidah pertama dalam Islam.', d: {baju: '#4a3a2e', tambalan: true}},
    {nama: 'Asma binti Abu Bakar', alias: ['dzatun nithaqain'], gaya: 'shahabiyah', perempuan: true, ket: 'Dzatun Nithaqain, pengantar bekal saat hijrah.', d: {baju: '#3a2a3e'}},
    {nama: "Nusaibah binti Ka'ab", namaPendek: ['Nusaibah'], alias: ['ummu umarah', 'ummu ammarah'], gaya: 'shahabiyah', perempuan: true, ket: 'Ummu Umarah, pejuang perempuan pelindung Nabi di Uhud.', d: {senjata: 'pedang-arab', baju: '#5a3a2a'}},
    {nama: 'Khaulah binti Azwar', alias: ['khawlah binti al-azwar'], gaya: 'shahabiyah', perempuan: true, ket: 'Ksatria perempuan berkuda di Perang Ajnadin & Yarmuk.', d: {pakaian: 'zirah', baju: '#8a8f96', bajuAksen: '#4a4f56', celana: '#2a2a2e', tutupKepala: 'cadar', warnaTutup: '#1e1e22', senjata: 'pedang-arab', jubahBesar: '#1e1e22'}},
    {nama: 'Ummu Sulaim', alias: ['rumaisha binti milhan'], gaya: 'shahabiyah', perempuan: true, ket: 'Ibu Anas bin Malik, berani & bijak.', d: {baju: '#24323e'}},
    {nama: 'Rufaidah al-Aslamiyah', gaya: 'shahabiyah', perempuan: true, ket: 'Perawat pertama dalam Islam, merawat korban perang.', d: {baju: '#e8e2d4', warnaTutup: '#f3efe4', alat: 'nampan'}},
    {nama: 'Asy-Syifa binti Abdullah', gaya: 'shahabiyah', perempuan: true, ket: 'Guru baca-tulis & pengawas pasar Madinah.', d: {alat: 'buku', baju: '#4a3a5a'}},
    {nama: 'Ummu Aiman', alias: ['barakah binti tsa\'labah'], gaya: 'shahabiyah', perempuan: true, ket: 'Pengasuh Nabi sejak kecil, berkulit gelap dari Habasyah.', d: {kulit: '#5a3420', baju: '#6b4a3a'}},
    {nama: 'Al-Khansa', alias: ['tumadhir binti amr'], gaya: 'shahabiyah', perempuan: true, ket: 'Penyair perempuan, ibu empat syuhada Qadisiyah.', d: {baju: '#1e1e24'}},
    {nama: 'Halimah as-Sadiyah', namaPendek: ['Halimah'], alias: ["halimah as-sa'diyah", 'halimatus sadiyah'], gaya: 'shahabiyah', perempuan: true, ket: 'Ibu susu Nabi dari Bani Sa’ad.', d: {baju: '#6b4a3a', warnaTutup: '#e8dcc0'}},
    {nama: 'Shafiyyah binti Abdul Muthalib', gaya: 'shahabiyah', perempuan: true, ket: 'Bibi Nabi yang pemberani di Perang Khandaq.', d: {baju: '#3a2a2e', alat: 'tongkat'}},
    {nama: 'Ummu Kultsum binti Uqbah', gaya: 'shahabiyah', perempuan: true, ket: 'Hijrah seorang diri dari Makkah ke Madinah.', d: {baju: '#2e2a3a'}},
  ]),
  ...kel(K.tabiin, [
    {nama: 'Umar bin Abdul Aziz', alias: ['umar ii'], gaya: 'khalifah', ket: 'Khalifah Umayyah yang adil & zuhud, disebut khalifah rasyidin kelima.', d: {baju: '#efe6d2', jenggot: 'tipis', kumis: 'tipis', tambalan: true, jubahBesar: '#5f6e7a'}},
    {nama: 'Muawiyah bin Abi Sufyan', alias: ["mu'awiyah"], gaya: 'khalifah-dinasti', ket: 'Pendiri Daulah Umayyah di Damaskus.', d: {baju: '#f3efe4', bajuAksen: '#d9a441', jenggot: 'pendek', kumis: 'tebal', jubahBesar: '#f3efe4'}},
    {nama: 'Abdul Malik bin Marwan', gaya: 'khalifah-dinasti', ket: 'Khalifah Umayyah pembangun Kubah Batu (Qubbat ash-Shakhrah).', d: {jenggot: 'lebat', baju: '#f3efe4'}},
    {nama: 'Al-Walid bin Abdul Malik', gaya: 'khalifah-dinasti', ket: 'Khalifah Umayyah di masa penaklukan Andalusia & Sindh.', d: {jenggot: 'pendek'}},
    {nama: 'Hasan al-Bashri', gaya: 'ulama', ket: "Tabi'in agung, ahli zuhud dari Bashrah.", d: {jenggot: 'panjang'}},
    {nama: 'Said bin Musayyib', gaya: 'ulama', ket: "Penghulu tabi'in di Madinah.", d: {jenggot: 'lebat'}},
    {nama: 'Uwais al-Qarni', gaya: 'sufi', ket: "Tabi'in dari Yaman yang berbakti kepada ibunya, dikenal penduduk langit.", d: {tambalan: true, kulit: '#8a5a3a', jenggot: 'pendek'}},
    {nama: 'Muhammad bin Sirin', alias: ['ibnu sirin'], gaya: 'ulama', ket: "Tabi'in ahli ta'bir mimpi dari Bashrah.", d: {jenggot: 'lebat'}},
    {nama: 'Musa bin Nushair', gaya: 'panglima', ket: 'Gubernur Afrika Utara, penakluk Andalusia bersama Tariq.', d: {jenggot: 'panjang', rambut: '#e8e6e0', jubahBesar: '#5a1424'}},
    {nama: 'Tariq bin Ziyad', alias: ['thariq bin ziyad', 'tharik bin ziyad', 'tarik bin ziyad'], gaya: 'panglima', ket: 'Penakluk Andalusia (bangsa Berber) yang membakar kapal-kapalnya: baju besi, imamah biru tua, jubah putih.', d: {warnaTutup: '#1f3a5a', jenggot: 'pendek', kumis: 'tebal', kulit: '#a06a44', jubahBesar: '#e8e2d4'}},
    {nama: 'Muhammad bin Qasim', gaya: 'panglima', ket: 'Panglima muda (17 tahun) penakluk Sindh.', d: {tutupKepala: 'helm-sorban', warnaTutup: '#f3efe4', jenggot: 'tipis', kumis: 'tipis', kulit: '#b07a52'}},
    {nama: 'Qutaibah bin Muslim', gaya: 'panglima', ket: 'Penakluk Asia Tengah (Bukhara & Samarkand).', d: {tutupKepala: 'helm-sorban', warnaTutup: '#e8dcc0', jenggot: 'lebat'}},
    {nama: 'Maslamah bin Abdul Malik', gaya: 'panglima', ket: 'Panglima Umayyah pengepung Konstantinopel.', d: {tutupKepala: 'helm-sorban', warnaTutup: '#f3efe4', jenggot: 'pendek', jubahBesar: '#f3efe4'}},
  ]),
  ...kel(K.abbasiyah, [
    {nama: "Abu Ja'far al-Manshur", alias: ['khalifah al-manshur'], gaya: 'khalifah-dinasti', ket: 'Khalifah Abbasiyah pendiri kota Baghdad.', d: {baju: '#1e1e22', bajuAksen: '#d9a441', warnaTutup: '#1e1e22', jenggot: 'lebat'}},
    {nama: 'Harun ar-Rasyid', alias: ['harun al-rasyid', 'harun al-rashid'], gaya: 'khalifah-dinasti', ket: 'Khalifah Abbasiyah masa keemasan Baghdad.', d: {baju: '#1e1e22', bajuAksen: '#d9a441', warnaTutup: '#1e1e22', jenggot: 'pendek', kumis: 'tebal'}},
    {nama: "Al-Ma'mun", alias: ['al-mamun'], gaya: 'khalifah-dinasti', ket: 'Khalifah Abbasiyah pendiri Baitul Hikmah.', d: {baju: '#1e1e22', bajuAksen: '#d9a441', warnaTutup: '#1e1e22', jenggot: 'pendek', alat: 'buku'}},
    {nama: "Al-Mu'tashim", alias: ['al-mutashim', 'al-mutasim'], gaya: 'sultan-perang', ket: 'Khalifah Abbasiyah yang membela seorang muslimah dengan menaklukkan Amorium.', d: {jenggot: 'lebat', jubahBesar: '#1e1e22'}},
    {nama: 'Zubaidah binti Jafar', alias: ['zubaidah binti ja\'far'], gaya: 'perempuan-istana', perempuan: true, ket: 'Permaisuri Harun ar-Rasyid, pembangun saluran air jamaah haji (Ain Zubaidah).'},
  ]),
  ...kel(K.ulama, [
    {nama: 'Abu Hanifah', alias: ["nu'man bin tsabit", 'imam hanafi', 'imam abu hanifah'], gaya: 'ulama', ket: 'Imam mazhab Hanafi dari Kufah, juga pedagang kain.', d: {jenggot: 'lebat', kulit: '#c8966a'}},
    {nama: 'Malik bin Anas', alias: ['imam malik'], gaya: 'ulama', ket: 'Imam mazhab Maliki, penyusun Al-Muwaththa’ di Madinah: berpakaian putih bersih.', d: {baju: '#f6f3ea', jenggot: 'panjang', rambut: '#e8e6e0', tinggi: 1.08}},
    {nama: "Muhammad bin Idris asy-Syafi'i", alias: ["imam syafi'i", 'imam syafii', "asy-syafi'i", 'imam asy-syafii'], gaya: 'ulama', ket: "Imam mazhab Syafi'i, penyusun Ar-Risalah.", d: {jenggot: 'lebat', kulit: '#b88a60'}},
    {nama: 'Ahmad bin Hanbal', alias: ['imam ahmad', 'imam hambali', 'imam hanbali'], gaya: 'ulama', ket: 'Imam mazhab Hanbali yang teguh saat ujian (mihnah).', d: {jenggot: 'lebat', baju: '#c9b48a', tambalan: true}},
    {nama: 'Imam al-Bukhari', alias: ['al-bukhari', 'muhammad bin ismail al-bukhari'], gaya: 'ulama', ket: 'Penyusun kitab Shahih al-Bukhari.', d: {jenggot: 'lebat', kulit: '#d0a07a', alat: 'buku'}},
    {nama: 'Imam Muslim', alias: ['muslim bin al-hajjaj'], gaya: 'ulama', ket: 'Penyusun kitab Shahih Muslim.', d: {jenggot: 'lebat', alat: 'buku'}},
    {nama: 'Abu Dawud as-Sijistani', alias: ['abu dawud'], gaya: 'ulama', ket: 'Penyusun kitab Sunan Abu Dawud.', d: {alat: 'buku'}},
    {nama: 'Imam at-Tirmidzi', alias: ['at-tirmidzi'], gaya: 'ulama', ket: 'Penyusun kitab Sunan at-Tirmidzi.', d: {alat: 'buku'}},
    {nama: "Imam an-Nasa'i", alias: ['an-nasai'], gaya: 'ulama', ket: "Penyusun kitab Sunan an-Nasa'i.", d: {alat: 'buku'}},
    {nama: 'Ibnu Majah', gaya: 'ulama', ket: 'Penyusun kitab Sunan Ibnu Majah.', d: {alat: 'buku'}},
    {nama: 'Ibnu Jarir ath-Thabari', alias: ['ath-thabari', 'at-tabari'], gaya: 'ulama', ket: 'Ahli tafsir & sejarah.', d: {alat: 'buku'}},
    {nama: 'Imam al-Ghazali', alias: ['al-ghazali', 'hujjatul islam'], gaya: 'ulama', ket: 'Hujjatul Islam, penulis Ihya’ Ulumiddin.', d: {jenggot: 'lebat', alat: 'buku'}},
    {nama: 'Ibnu Taimiyah', alias: ['ibnu taimiyyah', 'ibn taymiyyah'], gaya: 'ulama', ket: 'Syaikhul Islam dari Damaskus.', d: {jenggot: 'lebat'}},
    {nama: 'Ibnu Qayyim al-Jauziyah', alias: ['ibnul qayyim'], gaya: 'ulama', ket: 'Murid Ibnu Taimiyah, penulis Zadul Ma’ad.', d: {alat: 'buku'}},
    {nama: 'Ibnu Katsir', alias: ['ibn kathir'], gaya: 'ulama', ket: 'Ahli tafsir & sejarah, penulis Al-Bidayah wan Nihayah.', d: {alat: 'buku'}},
    {nama: 'Imam an-Nawawi', alias: ['an-nawawi'], gaya: 'ulama', ket: 'Penulis Riyadhus Shalihin & Arba’in.', d: {jenggot: 'tipis', alat: 'buku', tambalan: true}},
    {nama: 'Ibnu Hajar al-Asqalani', gaya: 'ulama', ket: 'Penulis Fathul Bari, syarah Shahih al-Bukhari.', d: {alat: 'buku'}},
    {nama: 'Jalaluddin as-Suyuthi', alias: ['as-suyuthi', 'as-suyuti'], gaya: 'ulama', ket: 'Ulama Mesir yang sangat produktif menulis.', d: {alat: 'buku'}},
    {nama: 'Imam al-Qurthubi', alias: ['al-qurthubi'], gaya: 'ulama', ket: 'Ahli tafsir dari Cordoba.', d: {alat: 'buku'}},
    {nama: 'Sufyan ats-Tsauri', gaya: 'ulama', ket: 'Amirul mukminin dalam hadits.', d: {}},
    {nama: 'Al-Auzai', alias: ["al-awza'i", 'al-auza’i'], gaya: 'ulama', ket: 'Imam penduduk Syam.', d: {}},
    {nama: 'Al-Laits bin Saad', alias: ["al-laits bin sa'ad"], gaya: 'ulama', ket: 'Imam penduduk Mesir.', d: {}},
    {nama: 'Syaikh Abdul Qadir al-Jailani', alias: ['abdul qadir jailani', 'abdul qadir al-jilani'], gaya: 'sufi', ket: 'Ulama & guru tasawuf dari Baghdad.', d: {jenggot: 'panjang', warnaTutup: '#2d6a4f'}},
    {nama: 'Rabiah al-Adawiyah', alias: ["rabi'ah al-adawiyah"], gaya: 'shahabiyah', perempuan: true, ket: 'Sufi perempuan dari Bashrah, guru cinta Ilahi.', d: {tambalan: true, baju: '#6b4a3a'}},
    {nama: 'Jalaluddin Rumi', alias: ['maulana rumi', 'maulana jalaluddin rumi'], gaya: 'sufi', ket: 'Penyair sufi dari Konya, penulis Matsnawi.', d: {warnaTutup: '#a88a5e', jenggot: 'lebat'}},
    {nama: 'Junaid al-Baghdadi', gaya: 'sufi', ket: 'Penghulu kaum sufi dari Baghdad.', d: {}},
    {nama: 'Ibnu Arabi', alias: ['ibn arabi'], gaya: 'sufi', ket: 'Sufi besar dari Murcia, Andalusia.', d: {}},
    {nama: 'Ibnu Hazm', gaya: 'ulama', ket: 'Ulama & pemikir dari Cordoba.', d: {alat: 'buku'}},
  ]),
  ...kel(K.ilmuwan, [
    {nama: 'Al-Khawarizmi', alias: ['muhammad bin musa al-khawarizmi'], gaya: 'ilmuwan', ket: 'Bapak aljabar & algoritma, ilmuwan Baitul Hikmah.', d: {alat: 'buku'}},
    {nama: 'Ibnu Sina', alias: ['avicenna'], gaya: 'ilmuwan', ket: 'Bapak kedokteran modern, penulis Al-Qanun fi ath-Thibb.', d: {baju: '#2d4a6a', alat: 'buku'}},
    {nama: 'Ar-Razi', alias: ['abu bakar ar-razi', 'rhazes'], gaya: 'ilmuwan', ket: 'Dokter & ahli kimia, pembeda cacar dan campak.', d: {baju: '#4a3020'}},
    {nama: 'Al-Biruni', gaya: 'ilmuwan', ket: 'Ahli astronomi, geografi & matematika.', d: {}},
    {nama: 'Al-Kindi', gaya: 'ilmuwan', ket: 'Filsuf Arab pertama, ahli kriptografi.', d: {alat: 'buku'}},
    {nama: 'Al-Farabi', gaya: 'ilmuwan', ket: 'Filsuf & ahli musik, Guru Kedua.', d: {}},
    {nama: 'Ibnu al-Haitsam', alias: ['ibnu haitsam', 'alhazen'], gaya: 'ilmuwan', ket: 'Bapak optika & metode ilmiah.', d: {alat: 'lentera'}},
    {nama: 'Jabir bin Hayyan', gaya: 'ilmuwan', ket: 'Bapak kimia.', d: {}},
    {nama: 'Al-Jazari', gaya: 'ilmuwan', ket: 'Insinyur penemu mesin & jam gajah.', d: {alat: 'kunci-inggris'}},
    {nama: 'Az-Zahrawi', alias: ['abulcasis'], gaya: 'ilmuwan', ket: 'Bapak ilmu bedah dari Cordoba.', d: {}},
    {nama: 'Ibnu Khaldun', gaya: 'ilmuwan', ket: 'Bapak sosiologi & historiografi, penulis Muqaddimah.', d: {alat: 'buku'}},
    {nama: 'Ibnu Batutah', alias: ['ibnu battuta', 'ibn battuta'], gaya: 'ilmuwan', ket: 'Penjelajah dunia dari Maroko.', d: {tutupKepala: 'keffiyeh', alat: 'tongkat'}},
    {nama: 'Al-Idrisi', gaya: 'ilmuwan', ket: 'Ahli geografi pembuat peta dunia.', d: {alat: 'map'}},
    {nama: 'Umar Khayyam', gaya: 'ilmuwan', ket: 'Ahli matematika, astronomi & penyair Persia.', d: {}},
    {nama: 'Ibnu an-Nafis', alias: ['ibnu nafis'], gaya: 'ilmuwan', ket: 'Penemu peredaran darah kecil.', d: {}},
    {nama: 'Al-Battani', gaya: 'ilmuwan', ket: 'Ahli astronomi & trigonometri.', d: {}},
    {nama: 'Nashiruddin ath-Thusi', alias: ['nasiruddin at-tusi'], gaya: 'ilmuwan', ket: 'Ahli astronomi, pendiri observatorium Maragha.', d: {}},
    {nama: 'Abbas bin Firnas', gaya: 'ilmuwan', ket: 'Perintis penerbangan dari Andalusia.', d: {}},
    {nama: 'Ibnu Rusyd', alias: ['averroes'], gaya: 'ilmuwan', ket: 'Filsuf, dokter & hakim dari Cordoba.', d: {alat: 'buku'}},
    {nama: 'Fatimah al-Fihri', gaya: 'perempuan-istana', perempuan: true, ket: 'Pendiri Universitas Al-Qarawiyyin di Fez.', d: {alat: 'buku'}},
    {nama: 'Maryam al-Ijliya', alias: ['mariam al-asturlabi'], gaya: 'perempuan-istana', perempuan: true, ket: 'Pembuat astrolab dari Aleppo.'},
    {nama: 'Piri Reis', gaya: 'utsmani', ket: 'Laksamana & kartografer Utsmani.', d: {alat: 'map', pakaian: 'jubah'}},
    {nama: 'Mimar Sinan', gaya: 'utsmani', ket: 'Arsitek agung Utsmani.', d: {pakaian: 'jubah', alat: 'map'}},
    {nama: 'Ulugh Beg', gaya: 'khalifah-dinasti', ket: 'Sultan-astronom Samarkand.', d: {}},
  ]),
  ...kel(K.andalus, [
    {nama: 'Abdurrahman ad-Dakhil', alias: ['abdurrahman i', 'rajawali quraisy'], gaya: 'khalifah-dinasti', ket: 'Rajawali Quraisy, pendiri Umayyah Andalusia di Cordoba.', d: {baju: '#f3efe4', jenggot: 'pendek', senjata: 'pedang-arab'}},
    {nama: 'Abdurrahman an-Nashir', alias: ['abdurrahman iii'], gaya: 'khalifah-dinasti', ket: 'Khalifah Cordoba di puncak kejayaan Andalusia.', d: {}},
    {nama: 'Al-Manshur bin Abi Amir', alias: ['almanzor'], gaya: 'sultan-perang', ket: 'Panglima & penguasa Andalusia yang tak pernah kalah.', d: {}},
    {nama: 'Yusuf bin Tasyfin', gaya: 'sultan-perang', ket: 'Pemimpin Murabithun, pemenang Perang Zallaqah.', d: {tutupKepala: 'cadar', warnaTutup: '#1f3a5a', kulit: '#9a6440'}},
    {nama: 'Abdul Qadir al-Jazairi', gaya: 'sultan-perang', ket: 'Ulama-pejuang Aljazair melawan penjajah Prancis.', d: {tutupKepala: 'keffiyeh', warnaTutup: '#f3efe4', pakaian: 'bisht', baju: '#e8e2d4'}},
    {nama: 'Umar Mukhtar', alias: ['omar mukhtar', 'singa padang pasir libya'], gaya: 'sultan-perang', ket: 'Singa Padang Pasir, pejuang Libya melawan penjajah Italia.', d: {pakaian: 'gamis', baju: '#e8e2d4', tutupKepala: 'imamah', warnaTutup: '#f3efe4', jenggot: 'lebat', rambut: '#e8e6e0', senjata: 'tidak', kacamata: '#2a2a2e'}},
  ]),
  ...kel(K.perangSalib, [
    {nama: 'Imaduddin Zanki', gaya: 'sultan-perang', ket: 'Penakluk Edessa, ayah Nuruddin.', d: {}},
    {nama: 'Nuruddin Zanki', alias: ['nuruddin mahmud zanki'], gaya: 'sultan-perang', ket: 'Sultan pejuang Syam yang adil, guru Salahuddin: jubah biru.', d: {warnaTutup: '#e8dcc0', jubahBesar: '#1f3a6a'}},
    {nama: 'Salahuddin al-Ayyubi', alias: ['shalahuddin al-ayyubi', 'saladin', 'salah ad-din', 'shalahuddin', 'salahuddin'], gaya: 'sultan-perang', ket: 'Pembebas Baitul Maqdis (Perang Hittin): helm berlilit sorban putih, baju besi, jubah hijau.', d: {warnaTutup: '#f6f3ea', jenggot: 'lebat', kumis: 'tebal', kulit: '#c08a60', rambut: '#1a1210', pinggang: 'khanjar', jubahBesar: '#1f5a3a', tinggi: 1.05}},
    {nama: 'Asaduddin Syirkuh', gaya: 'sultan-perang', ket: 'Paman Salahuddin, penakluk Mesir.', d: {jenggot: 'lebat', tinggi: 0.92}},
    {nama: 'Al-Adil Saifuddin', alias: ['sultan al-adil'], gaya: 'sultan-perang', ket: 'Saudara Salahuddin, sultan Ayyubiyah.', d: {}},
    {nama: 'Saifuddin Qutuz', alias: ['qutuz', 'quthuz'], gaya: 'sultan-perang', ket: 'Sultan Mamluk pemenang Ain Jalut melawan Mongol: helm berlilit sorban kuning, jubah merah.', d: {baju: '#b09a5a', warnaTutup: '#e0b245', jenggot: 'pendek', kumis: 'melintang', kulit: '#c8966a', senjata: 'pedang-utsmani', pinggang: 'khanjar', jubahBesar: '#8a1f24'}},
    {nama: 'Baibars', alias: ['zahir baibars', 'baybars'], gaya: 'sultan-perang', ket: 'Panglima Mamluk bermata biru, pahlawan Ain Jalut.', d: {jenggot: 'pendek', kumis: 'melintang', kulit: '#d8a47a', mata: '#3f7fb0', senjata: 'pedang-utsmani', jubahBesar: '#14324a'}},
    {nama: 'Qalawun', gaya: 'sultan-perang', ket: 'Sultan Mamluk pengusir tentara salib.', d: {}},
    {nama: 'Syajarat ad-Durr', alias: ['shajar al-durr'], gaya: 'perempuan-istana', perempuan: true, ket: 'Sultanah Mesir yang memimpin di masa Perang Salib Ketujuh.'},
    {nama: 'Tughril Beg', gaya: 'sultan-perang', ket: 'Pendiri Kesultanan Seljuk.', d: {kumis: 'melintang', jenggot: 'tipis'}},
    {nama: 'Alp Arslan', gaya: 'sultan-perang', ket: 'Sultan Seljuk pemenang Manzikert: kumis melintang panjang.', d: {jenggot: 'tidak', kumis: 'melintang', kulit: '#d8a47a', senjata: 'busur-panah', pinggang: 'pedang-utsmani', jubahBesar: '#5a1424'}},
    {nama: 'Malik Syah', alias: ['maliksyah'], gaya: 'sultan-perang', ket: 'Sultan Seljuk di puncak kejayaan.', d: {}},
    {nama: 'Nizamul Mulk', gaya: 'khalifah-dinasti', ket: 'Wazir Seljuk pendiri madrasah Nizamiyah.', d: {alat: 'buku', tutupKepala: 'imamah'}},
  ]),
  ...kel(K.utsmani, [
    {nama: 'Ertugrul Ghazi', alias: ['ertugrul'], gaya: 'sultan-perang', ket: 'Ayah Utsman, pemimpin kabilah Kayi.', d: {tutupKepala: 'helm-sorban', warnaTutup: '#c9a45a', kumis: 'tebal', jenggot: 'pendek'}},
    {nama: 'Utsman Ghazi', alias: ['osman i', 'osman ghazi', 'utsman i'], gaya: 'sultan-perang', ket: 'Pendiri Kesultanan Utsmani.', d: {kumis: 'tebal', jenggot: 'lebat'}},
    {nama: 'Orhan Ghazi', gaya: 'utsmani', ket: 'Sultan Utsmani kedua, penakluk Bursa.', d: {}},
    {nama: 'Murad I', alias: ['sultan murad i'], gaya: 'utsmani', ket: 'Sultan Utsmani, syahid di Kosovo.', d: {}},
    {nama: 'Bayezid I', alias: ['beyazid yildirim', 'bayazid'], gaya: 'utsmani', ket: 'Yildirim (Sang Halilintar).', d: {}},
    {nama: 'Murad II', alias: ['sultan murad ii'], gaya: 'utsmani', ket: 'Ayah Muhammad al-Fatih.', d: {jenggot: 'lebat'}},
    {nama: 'Muhammad al-Fatih', alias: ['sultan al-fatih', 'mehmed ii', 'sultan mehmed', 'muhammad ii', 'penakluk konstantinopel'], gaya: 'utsmani', ket: 'Sultan Utsmani penakluk Konstantinopel: sorban besar putih berkopiah merah, kaftan bersulam emas, pedang kilij.', d: {baju: '#8a1f24', bajuAksen: '#e0b245', celana: '#2d6a4f', jenggot: 'pendek', kumis: 'tebal', kulit: '#d8a47a', rambut: '#3a2418', jubahBesar: '#2d6a4f'}},
    {nama: 'Selim I', alias: ['yavuz selim'], gaya: 'utsmani', ket: 'Sultan Utsmani penakluk Mesir & Syam.', d: {jenggot: 'tidak', kumis: 'melintang'}},
    {nama: 'Sulaiman al-Qanuni', alias: ['suleiman the magnificent', 'sulaiman agung', 'sultan sulaiman'], gaya: 'utsmani', ket: 'Sultan pembuat undang-undang di puncak kejayaan Utsmani.', d: {jenggot: 'pendek'}},
    {nama: 'Khairuddin Barbarossa', alias: ['hayreddin barbarossa', 'laksamana barbarossa'], gaya: 'utsmani', ket: 'Laksamana Utsmani berjanggut merah.', d: {rambut: '#a8401c', jenggot: 'lebat', pakaian: 'zirah', baju: '#9aa0a8', senjata: 'pedang-utsmani'}},
    {nama: 'Abdul Hamid II', gaya: 'utsmani', ket: 'Sultan Utsmani yang menolak menjual tanah Palestina.', d: {tutupKepala: 'peci', warnaTutup: '#b3262e', pakaian: 'jas', baju: '#1e1e22', jenggot: 'lebat'}},
  ]),
  ...kel(K.dunia, [
    {nama: 'Mahmud al-Ghaznawi', alias: ['mahmud ghazni'], gaya: 'sultan-perang', ket: 'Sultan Ghaznawiyah penakluk India.', d: {}},
    {nama: 'Zahiruddin Babur', alias: ['babur'], gaya: 'khalifah-dinasti', ket: 'Pendiri Kesultanan Mughal.', d: {}},
    {nama: 'Aurangzeb', alias: ['alamgir'], gaya: 'khalifah-dinasti', ket: 'Kaisar Mughal yang saleh.', d: {jenggot: 'panjang', rambut: '#e8e6e0'}},
    {nama: 'Tipu Sultan', gaya: 'sultan-perang', ket: 'Harimau Mysore, pejuang melawan Inggris.', d: {tutupKepala: 'sorban-raja', warnaTutup: '#c0392b', kumis: 'tebal', jenggot: 'tidak'}},
    {nama: 'Imam Syamil', alias: ['imam shamil'], gaya: 'sultan-perang', ket: 'Pemimpin perlawanan Kaukasus.', d: {tutupKepala: 'imamah', warnaTutup: '#f3efe4', jenggot: 'lebat', rambut: '#c0602a'}},
  ]),
  ...kel(K.walisongo, [
    {nama: 'Maulana Malik Ibrahim', alias: ['sunan gresik'], gaya: 'wali', ket: 'Sunan Gresik, wali tertua.', d: {jenggot: 'panjang', rambut: '#e8e6e0'}},
    {nama: 'Sunan Ampel', alias: ['raden rahmat'], gaya: 'wali', ket: 'Raden Rahmat, guru para wali di Surabaya.', d: {jenggot: 'lebat'}},
    {nama: 'Sunan Giri', alias: ['raden paku'], gaya: 'wali', ket: 'Raden Paku, pendiri pesantren Giri Kedaton.', d: {}},
    {nama: 'Sunan Bonang', alias: ['raden makdum ibrahim'], gaya: 'wali', ket: 'Berdakwah lewat gamelan bonang & tembang.', d: {alat: 'seruling'}},
    {nama: 'Sunan Drajat', alias: ['raden qasim'], gaya: 'wali', ket: 'Wali yang dikenal dermawan kepada fakir miskin.', d: {}},
    {nama: 'Sunan Kudus', alias: ['sunan kudus ja\'far shadiq'], gaya: 'wali', ket: "Ja'far Shadiq, wali ahli fikih & panglima Demak.", d: {pinggang: 'keris'}},
    {nama: 'Sunan Kalijaga', alias: ['raden said', 'raden sahid'], gaya: 'wali', ket: 'Raden Said, berdakwah lewat wayang & budaya Jawa: berbusana Jawa gelap, blangkon.', d: {pakaian: 'jubah', baju: '#1e1e22', tutupKepala: 'blangkon', warnaTutup: '#3a2418', jenggot: 'tipis', pinggang: 'keris'}},
    {nama: 'Sunan Muria', alias: ['raden umar said'], gaya: 'wali', ket: 'Berdakwah di pedesaan lereng Gunung Muria.', d: {tutupKepala: 'blangkon', warnaTutup: '#3a2418'}},
    {nama: 'Sunan Gunung Jati', alias: ['syarif hidayatullah'], gaya: 'wali', ket: 'Syarif Hidayatullah, pendiri Kesultanan Cirebon & Banten.', adat: 'sunda', d: {pakaian: 'bisht', baju: '#2d6a4f', bajuAksen: '#d9a441'}},
  ]),
  ...kel(K.nusantara, [
    {nama: 'Raden Patah', gaya: 'raja-nusantara', ket: 'Sultan pertama Demak.', adat: 'jawa', d: {tutupKepala: 'sorban', warnaTutup: '#f3efe4'}},
    {nama: 'Sultan Agung', alias: ['sultan agung hanyokrokusumo'], gaya: 'raja-nusantara', ket: 'Raja Mataram yang menyerang VOC di Batavia.', adat: 'jawa'},
    {nama: 'Sultan Ageng Tirtayasa', gaya: 'raja-nusantara', ket: 'Sultan Banten penentang VOC.', adat: 'sunda', d: {tutupKepala: 'sorban', warnaTutup: '#f3efe4'}},
    {nama: 'Fatahillah', alias: ['fadhilah khan'], gaya: 'pejuang-nusantara', ket: 'Pengusir Portugis dari Sunda Kelapa (Jayakarta).', adat: 'sunda', d: {tutupKepala: 'sorban', warnaTutup: '#f3efe4', jenggot: 'lebat'}},
    {nama: 'Sultan Iskandar Muda', gaya: 'raja-nusantara', ket: 'Sultan Aceh Darussalam di puncak kejayaan.', adat: 'aceh', d: {tutupKepala: 'sorban-raja', warnaTutup: '#e0b245'}},
    {nama: 'Laksamana Malahayati', alias: ['keumalahayati', 'malahayati'], gaya: 'pejuang-nusantara', perempuan: true, ket: 'Laksamana perempuan Aceh, pemimpin pasukan Inong Balee.', adat: 'aceh'},
    {nama: 'Teuku Umar', gaya: 'pejuang-nusantara', ket: 'Pahlawan Aceh melawan Belanda.', adat: 'aceh', d: {tutupKepala: 'peci', warnaTutup: '#1e1e22', kumis: 'tebal'}},
    {nama: 'Cut Nyak Dhien', alias: ['cut nyak dien'], gaya: 'pejuang-nusantara', perempuan: true, ket: 'Pahlawan perempuan Aceh.', adat: 'aceh'},
    {nama: 'Cut Nyak Meutia', alias: ['cut meutia'], gaya: 'pejuang-nusantara', perempuan: true, ket: 'Pahlawan perempuan Aceh.', adat: 'aceh'},
    {nama: 'Teungku Chik di Tiro', alias: ['chik di tiro'], gaya: 'ulama-nusantara', ket: 'Ulama & panglima perang Aceh.', adat: 'aceh', d: {senjata: 'rencong'}},
    {nama: 'Pangeran Diponegoro', alias: ['diponegoro'], gaya: 'pejuang-nusantara', ket: 'Pemimpin Perang Jawa: jubah & sorban putih, keris di pinggang.', adat: 'jawa', d: {pakaian: 'jubah', baju: '#f3efe4', tutupKepala: 'sorban', warnaTutup: '#f3efe4', selendang: '#2d6a4f', pinggang: 'keris', jenggot: 'tipis'}},
    {nama: 'Tuanku Imam Bonjol', alias: ['imam bonjol'], gaya: 'ulama-nusantara', ket: 'Ulama & pemimpin Perang Padri.', adat: 'minangkabau', d: {jenggot: 'lebat', senjata: 'pedang-arab'}},
    {nama: 'Tuanku Tambusai', gaya: 'ulama-nusantara', ket: 'Pejuang Padri dari Riau.', adat: 'melayu', d: {}},
    {nama: 'Sultan Hasanuddin', alias: ['ayam jantan dari timur'], gaya: 'raja-nusantara', ket: 'Ayam Jantan dari Timur, Sultan Gowa.', adat: 'bugis', d: {tutupKepala: 'peci', warnaTutup: '#e0b245'}},
    {nama: 'Sultan Baabullah', gaya: 'raja-nusantara', ket: 'Sultan Ternate pengusir Portugis.', adat: 'maluku'},
    {nama: 'Sultan Nuku', gaya: 'raja-nusantara', ket: 'Sultan Tidore, Jou Barakati.', adat: 'maluku'},
    {nama: 'Pangeran Antasari', gaya: 'pejuang-nusantara', ket: 'Pemimpin Perang Banjar.', adat: 'banjar', d: {tutupKepala: 'sorban', warnaTutup: '#f3efe4'}},
    {nama: 'Syekh Yusuf al-Makassari', alias: ['syekh yusuf'], gaya: 'ulama-nusantara', ket: 'Ulama & pejuang dari Gowa yang dibuang hingga Afrika Selatan.', adat: 'bugis'},
    {nama: 'Hamzah Fansuri', gaya: 'ulama-nusantara', ket: 'Penyair sufi Melayu dari Barus.', adat: 'melayu'},
    {nama: 'Nuruddin ar-Raniri', gaya: 'ulama-nusantara', ket: 'Ulama & mufti Kesultanan Aceh.', adat: 'aceh', d: {alat: 'buku'}},
    {nama: 'Syekh Arsyad al-Banjari', alias: ['arsyad al-banjari'], gaya: 'ulama-nusantara', ket: 'Penulis kitab Sabilal Muhtadin.', adat: 'banjar', d: {alat: 'buku'}},
    {nama: 'Syekh Nawawi al-Bantani', alias: ['nawawi al-bantani'], gaya: 'ulama-nusantara', ket: 'Imam Masjidil Haram dari Banten.', adat: 'sunda', d: {alat: 'buku', jenggot: 'panjang'}},
    {nama: "KH Hasyim Asy'ari", alias: ['hasyim asyari', "hadratussyaikh hasyim asy'ari"], gaya: 'ulama-nusantara', ket: 'Pendiri Nahdlatul Ulama, pencetus Resolusi Jihad.', adat: 'jawa', d: {jenggot: 'tipis'}},
    {nama: 'KH Ahmad Dahlan', alias: ['ahmad dahlan'], gaya: 'ulama-nusantara', ket: 'Pendiri Muhammadiyah.', adat: 'jawa', d: {pakaian: 'jas', baju: '#2a2a2e', jenggot: 'tipis'}},
    {nama: 'Buya Hamka', alias: ['hamka', 'haji abdul malik karim amrullah'], gaya: 'ulama-nusantara', ket: 'Ulama & sastrawan, penulis Tafsir Al-Azhar.', adat: 'minangkabau', d: {tutupKepala: 'peci', warnaTutup: '#1e1e22', pakaian: 'jas', baju: '#3a3a3e', kacamata: '#2a2a2e', jenggot: 'tidak'}},
    {nama: 'KH Zainal Mustafa', gaya: 'ulama-nusantara', ket: 'Ulama pejuang Tasikmalaya melawan Jepang.', adat: 'sunda'},
  ]),
];

/**
 * Ejaan disamakan agar "Ummar bin Khatab", "Ali bin Abu Tholib", "Saifuddin Qutus", "Muhammad Alfatih",
 * "Sa'ad bin Abi Waqqash" tetap dikenali: huruf rangkap, kh/th/dh/dz/sy/sh/ts/q/z, tanda petik, bin/ibn/ibnu.
 */
export function ejaan(s: string): string {
  return ` ${s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’‘`ʻʼ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/ (iii|ii|iv|i)(?= |$)/g, (_, r: string) => ` ${({i: 1, ii: 2, iii: 3, iv: 4} as Record<string, number>)[r]}`)
    .replace(/kh/g, 'k')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/dz/g, 'z')
    .replace(/sy|sh/g, 's')
    .replace(/ts/g, 's')
    .replace(/dj/g, 'j')
    .replace(/oe/g, 'u')
    .replace(/q/g, 'k')
    .replace(/z/g, 's')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\b(ibnu|ibn)\b/g, 'bin')
    .trim()} `;
}
const SANDANG = /^(al|as|an|ad|at|ar|az|el)$/;
/** Nama → pola regex atas teks yang sudah dieja-ulang. Nama >1 kata: huruf hidup longgar (tholib = thalib). */
function polaNama(nama: string): string {
  const kata = ejaan(nama).trim().split(' ');
  const longgar = kata.filter((k) => !SANDANG.test(k)).length > 1;
  const bagian: string[] = [];
  for (let i = 0; i < kata.length; i++) {
    const k = kata[i];
    if (SANDANG.test(k) && i + 1 < kata.length) {
      // "al fatih" / "alfatih" / "fatih"
      const isi = polaKata(kata[++i], longgar);
      bagian.push(`(?:(?:al|as|an|ad|at|ar|el) ?)?${isi}`);
    } else bagian.push(polaKata(k, longgar));
  }
  return bagian.join(' ');
}
function polaKata(k: string, longgar: boolean): string {
  if (k === 'bin') return '(?:bin|binti)';
  if (!longgar) return k;
  return k.replace(/[aiueo]/g, '[aiueo]');
}
const KUNCI = TOKOH_ISLAM.map((t) => ({t, re: new RegExp(` (?:${[t.nama, ...(t.alias ?? [])].map(polaNama).join('|')}) `)}));
const PENDEK = new Map<string, TokohIslam>();
for (const t of TOKOH_ISLAM) for (const n of t.namaPendek ?? []) PENDEK.set(ejaan(n).trim(), t);

/** Hubungan yang berarti tokoh lain (mis. "putri Umar bin Khattab"), bukan tokoh itu sendiri. */
const HUBUNGAN = / (putra|putri|anak|cucu|istri|isteri|suami|ayah|ibu|paman|bibi|saudara|adik|kakak|keponakan|sahabat|teman|murid|guru|pengawal|pelayan|budak|utusan|musuh|lawan|pembunuh|pasukan|prajurit|tentara|ajudan|sekretaris|juru tulis) /;

/** Tokoh sejarah Islam di teks bebas (mis. kalimat naskah), bila ada. */
export function tokohIslam(teks: string): TokohIslam | undefined {
  // nama terpanjang yang cocok menang ("Aisyah binti Abu Bakar" bukan "Abu Bakar")
  const e = ejaan(teks);
  let hasil: TokohIslam | undefined;
  let panjang = 0;
  for (const k of KUNCI) {
    const m = k.re.exec(e);
    if (m && m[0].length > panjang) [hasil, panjang] = [k.t, m[0].length];
  }
  return hasil;
}

/** Semua tokoh sejarah Islam yang disebut di teks (untuk daftar pustaka di prompt AI). */
export function tokohIslamDalam(teks: string): TokohIslam[] {
  const e = ejaan(teks);
  return KUNCI.filter((k) => k.re.test(e)).map((k) => k.t);
}

/**
 * Tokoh sejarah Islam yang DIPERANKAN karakter: dari namanya, lalu dari klausa pertama perannya
 * (bukan bila perannya hanya menyebut hubungan, mis. "putri Umar bin Khattab").
 * Nama pendek (Umar, Ali, Khadijah, Bilal, …) hanya berlaku pada cerita zaman Arab.
 */
export function tokohIslamDisebut(nama: string, peran = '', zamanArab = false): TokohIslam | undefined {
  const dariNama = tokohIslam(nama);
  if (dariNama) return dariNama;
  const inti = ejaan(nama).replace(/ (sayidina|sayidah|sayid|sahabat|sultan|imam|sykh|syekh|seh|sekh|sunan|kh|buya|tuanku|teuku|panglima|kalifah|khalifah|amirul mukminin) /g, ' ').trim();
  if (zamanArab && PENDEK.has(inti)) return PENDEK.get(inti);
  const klausa = ejaan(peran.split(/[,.;(]/)[0] ?? '');
  if (klausa.trim() && !HUBUNGAN.test(klausa)) return tokohIslam(klausa);
  return undefined;
}

export const TOKOH_ISLAM_PER_ID: Record<string, TokohIslam> = Object.fromEntries(TOKOH_ISLAM.map((t) => [t.id, t]));
