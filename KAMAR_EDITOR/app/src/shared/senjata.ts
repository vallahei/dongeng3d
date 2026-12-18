// Daftar senjata adat Nusantara, dikelompokkan per suku/budaya.
// Dipakai oleh: perancang karakter (senjata bawaan tokoh), sutradara otomatis (tokoh memegang
// senjata yang disebut naskah), editor adegan & tab Pustaka (daftar per adat), dan prompt Claude.

/** Bentuk gambar (setiap senjata digambar dengan salah satu bentuk ini, warnanya bisa beda). */
export type BentukSenjata =
  | 'pedang'
  | 'keris'
  | 'kujang'
  | 'golok'
  | 'mandau'
  | 'badik'
  | 'rencong'
  | 'celurit'
  | 'kerambit'
  | 'tombak'
  | 'trisula'
  | 'busur'
  | 'sumpit'
  | 'kapak'
  | 'perisai'
  | 'klewang'
  | 'piso'
  | 'saif'
  | 'dzulfiqar';

export interface Senjata {
  id: string;
  nama: string;
  bentuk: BentukSenjata;
  keterangan: string;
  /** warna bilah, gagang, hiasan */
  warna?: {bilah?: string; gagang?: string; hiasan?: string};
}

export interface Adat {
  id: string;
  nama: string; // nama suku/budaya
  daerah: string;
  senjata: string[]; // id senjata, urutan = paling khas dulu
  /** kata di naskah yang menandai cerita dari adat ini */
  kunci: RegExp;
}

export const SENJATA: Senjata[] = [
  {id: 'pedang', nama: 'Pedang pusaka', bentuk: 'pedang', keterangan: 'Pedang lurus bercahaya (bawaan Kamar Editor).'},
  {id: 'keris', nama: 'Keris', bentuk: 'keris', keterangan: 'Belati berlekuk (luk) pusaka Jawa, Bali, Madura, Melayu & Bugis.', warna: {gagang: '#6a3a1a', hiasan: '#e0b245'}},
  {id: 'tombak', nama: 'Tombak', bentuk: 'tombak', keterangan: 'Tombak bermata keris, senjata prajurit kerajaan.', warna: {gagang: '#7a4a2a'}},
  {id: 'kujang', nama: 'Kujang', bentuk: 'kujang', keterangan: 'Senjata pusaka Sunda berbentuk melengkung dengan lubang dan gerigi.'},
  {id: 'golok', nama: 'Golok', bentuk: 'golok', keterangan: 'Parang pendek bermata lebar (Sunda, Betawi, Banten).'},
  {id: 'golok-betawi', nama: 'Golok Betawi (Sorenan)', bentuk: 'golok', keterangan: 'Golok khas jawara Betawi, disandang di pinggang.', warna: {gagang: '#3a2418', hiasan: '#c9963d'}},
  {id: 'celurit', nama: 'Celurit', bentuk: 'celurit', keterangan: 'Senjata melengkung seperti bulan sabit khas Madura.'},
  {id: 'rencong', nama: 'Rencong', bentuk: 'rencong', keterangan: 'Belati berbentuk huruf L, lambang keberanian Aceh.', warna: {gagang: '#e8dcc0', hiasan: '#e0b245'}},
  {id: 'siwah', nama: 'Siwah', bentuk: 'rencong', keterangan: 'Belati bangsawan Aceh berhias emas.', warna: {gagang: '#e0b245', hiasan: '#d6324a'}},
  {id: 'kerambit', nama: 'Kerambit', bentuk: 'kerambit', keterangan: 'Pisau kecil melengkung seperti cakar harimau (Minangkabau).'},
  {id: 'karih', nama: 'Karih', bentuk: 'keris', keterangan: 'Keris khas Minangkabau, dipakai di pinggang.', warna: {gagang: '#3a2418', hiasan: '#e0b245'}},
  {id: 'piso-surit', nama: 'Piso Surit', bentuk: 'piso', keterangan: 'Pisau panjang adat Batak Karo.', warna: {gagang: '#3a2418', hiasan: '#c0392b'}},
  {id: 'piso-gaja-dompak', nama: 'Piso Gaja Dompak', bentuk: 'piso', keterangan: 'Pusaka raja Batak berhulu ukiran gajah.', warna: {gagang: '#6a4a2a', hiasan: '#e8dcc0'}},
  {id: 'hujur', nama: 'Hujur', bentuk: 'tombak', keterangan: 'Tombak adat Batak.', warna: {gagang: '#5a3a1a'}},
  {id: 'mandau', nama: 'Mandau', bentuk: 'mandau', keterangan: 'Parang panjang berukir, hulu tanduk berhias bulu (Dayak).', warna: {gagang: '#e8dcc0', hiasan: '#c0392b'}},
  {id: 'sumpit', nama: 'Sumpit', bentuk: 'sumpit', keterangan: 'Tabung tiup panjang untuk melontar anak sumpit (Dayak).'},
  {id: 'talawang', nama: 'Talawang', bentuk: 'perisai', keterangan: 'Perisai kayu panjang bermotif Dayak.', warna: {bilah: '#e8dcc0', hiasan: '#c0392b'}},
  {id: 'badik', nama: 'Badik', bentuk: 'badik', keterangan: 'Pisau pendek bermata satu, lambang harga diri Bugis-Makassar.', warna: {gagang: '#5a3a1a', hiasan: '#e0b245'}},
  {id: 'tappi', nama: 'Tappi', bentuk: 'keris', keterangan: 'Keris khas Bugis.', warna: {gagang: '#3a2418', hiasan: '#e0b245'}},
  {id: 'la-bo', nama: "La'bo'", bentuk: 'klewang', keterangan: 'Parang adat Toraja.'},
  {id: 'keris-bali', nama: 'Keris Bali', bentuk: 'keris', keterangan: 'Keris berhulu ukiran emas & permata (Bali).', warna: {gagang: '#e0b245', hiasan: '#d6324a'}},
  {id: 'tombak-bali', nama: 'Tombak Bali', bentuk: 'trisula', keterangan: 'Tombak upacara bermata tiga/berhias (Bali).'},
  {id: 'klewang', nama: 'Klewang', bentuk: 'klewang', keterangan: 'Pedang bermata satu yang melebar di ujung (Aceh, Maluku, Sulawesi).'},
  {id: 'parang-salawaku', nama: 'Parang Salawaku', bentuk: 'klewang', keterangan: 'Parang panjang tarian perang Maluku.'},
  {id: 'salawaku', nama: 'Salawaku', bentuk: 'perisai', keterangan: 'Perisai sempit berhias kerang (Maluku).', warna: {bilah: '#5a2e1a', hiasan: '#f3efe4'}},
  {id: 'busur-panah', nama: 'Busur & Panah', bentuk: 'busur', keterangan: 'Senjata berburu & perang (Papua dan banyak suku).'},
  {id: 'kapak-batu', nama: 'Kapak Batu', bentuk: 'kapak', keterangan: 'Kapak batu tradisional Papua.'},
  {id: 'tombak-papua', nama: 'Tombak Papua', bentuk: 'tombak', keterangan: 'Tombak kayu panjang suku-suku Papua.', warna: {gagang: '#6a4a2a'}},
  {id: 'pedang-jenawi', nama: 'Pedang Jenawi', bentuk: 'pedang', keterangan: 'Pedang panjang panglima Melayu (Riau).', warna: {bilah: '#dfe6ee'}},
  {id: 'beladau', nama: 'Beladau', bentuk: 'badik', keterangan: 'Belati melengkung Melayu Riau.'},
  {id: 'terapang', nama: 'Terapang', bentuk: 'keris', keterangan: 'Senjata pusaka Lampung serupa keris lurus.'},
  {id: 'payan', nama: 'Payan', bentuk: 'tombak', keterangan: 'Tombak adat Lampung.'},
  {id: 'tombak-trisula', nama: 'Trisula', bentuk: 'trisula', keterangan: 'Tombak bermata tiga (Palembang/Sriwijaya, Jawa).'},
  {id: 'kudi', nama: 'Kudi', bentuk: 'kujang', keterangan: 'Senjata melengkung Banyumas, kerabat kujang.'},
  {id: 'sundu', nama: 'Sundu', bentuk: 'keris', keterangan: 'Keris lurus khas Nusa Tenggara (Bima, Sumbawa, Timor).'},
  {id: 'mandau-banjar', nama: 'Parang Bungkul', bentuk: 'golok', keterangan: 'Parang pendek Banjar (Kalimantan Selatan).'},
  {id: 'pedang-arab', nama: 'Pedang Arab (Saif)', bentuk: 'saif', keterangan: 'Pedang melengkung bangsa Arab, disandang di pinggang.', warna: {gagang: '#3a2418', hiasan: '#e0b245'}},
  {id: 'pedang-raja-arab', nama: 'Pedang raja Arab', bentuk: 'saif', keterangan: 'Pedang melengkung berhulu emas bertatah permata.', warna: {gagang: '#e0b245', hiasan: '#c0392b'}},
  {id: 'dzulfiqar', nama: 'Dzulfiqar', bentuk: 'dzulfiqar', keterangan: 'Pedang bermata bercabang dua milik Ali bin Abi Thalib.', warna: {gagang: '#2a1a12', hiasan: '#e0b245'}},
  {id: 'pedang-utsmani', nama: 'Kilij (pedang Utsmani)', bentuk: 'saif', keterangan: 'Pedang melengkung pasukan Utsmani & Mamluk.', warna: {gagang: '#1e1e22', hiasan: '#e0b245'}},
  {id: 'khanjar', nama: 'Khanjar', bentuk: 'badik', keterangan: 'Belati melengkung Arab, diselipkan di ikat pinggang.', warna: {gagang: '#e8dcc0', hiasan: '#c9a441'}},
  {id: 'tombak-arab', nama: 'Tombak Arab', bentuk: 'tombak', keterangan: 'Tombak panjang pasukan berkuda & penjaga.', warna: {gagang: '#7a5a32'}},
  {id: 'perisai-arab', nama: 'Perisai kulit', bentuk: 'perisai', keterangan: 'Perisai kulit unta berbingkai.', warna: {bilah: '#8a5a32', hiasan: '#c9a441'}},
  {id: 'balato', nama: 'Balato', bentuk: 'pedang', keterangan: 'Pedang prajurit Nias berhulu kepala binatang.', warna: {bilah: '#cfd6de', gagang: '#5a3a1a'}},
];

const R = (s: string) => new RegExp(`\\b(${s})`, 'i');

export const ADAT: Adat[] = [
  {id: 'jawa', nama: 'Jawa', daerah: 'Jawa Tengah, Jawa Timur, Yogyakarta', senjata: ['keris', 'tombak', 'tombak-trisula', 'kudi'], kunci: R('jawa|majapahit|mataram|singasari|singhasari|kediri|daha|kahuripan|demak|pajang|kraton|keraton|yogyakarta|surakarta|solo|blitar|ponorogo|gajah mada|hayam wuruk|ken arok|diponegoro|sunan|wali songo|walisongo|roro jonggrang|prambanan|borobudur|jaka tarub|jaka tingkir|banyumas|baru klinthing|rawa pening|ajisaka|aji saka')},
  {id: 'sunda', nama: 'Sunda', daerah: 'Jawa Barat & Banten', senjata: ['kujang', 'golok', 'tombak'], kunci: R('sunda|pajajaran|padjadjaran|siliwangi|galuh|tarumanagara|bubat|dyah pitaloka|sangkuriang|dayang sumbi|tangkuban|parahyangan|priangan|bandung|banten|lutung kasarung|mundinglaya')},
  {id: 'betawi', nama: 'Betawi', daerah: 'Jakarta', senjata: ['golok-betawi', 'golok'], kunci: R('betawi|batavia|jakarta|pitung|jampang|jawara|ondel|condet|si manis jembatan')},
  {id: 'madura', nama: 'Madura', daerah: 'Pulau Madura', senjata: ['celurit', 'keris'], kunci: R('madura|sumenep|bangkalan|pamekasan|sampang|carok|trunojoyo|sakera')},
  {id: 'bali', nama: 'Bali', daerah: 'Bali', senjata: ['keris-bali', 'tombak-bali', 'tombak'], kunci: R('bali|puputan|klungkung|gianyar|buleleng|tabanan|ngurah rai|dewi danu|leak|barong|rangda|kebo iwa|mayadenawa|calon arang')},
  {id: 'aceh', nama: 'Aceh', daerah: 'Aceh', senjata: ['rencong', 'siwah', 'klewang'], kunci: R('aceh|cut nyak|teuku|teungku|iskandar muda|samudera pasai|samudra pasai|malahayati|meurah|serambi mekah|gayo')},
  {id: 'minangkabau', nama: 'Minangkabau', daerah: 'Sumatera Barat', senjata: ['karih', 'kerambit', 'tombak'], kunci: R('minang|minangkabau|padang|pagaruyung|bukittinggi|malin kundang|datuk|bundo kanduang|imam bonjol|rumah gadang|sabai nan aluih|cindua mato')},
  {id: 'batak', nama: 'Batak', daerah: 'Sumatera Utara', senjata: ['piso-gaja-dompak', 'piso-surit', 'hujur'], kunci: R('batak|toba|samosir|karo|mandailing|simalungun|sisingamangaraja|si singamangaraja|danau toba|sigale-gale|sigale gale|tapanuli')},
  {id: 'melayu', nama: 'Melayu', daerah: 'Riau, Kepulauan Riau, Jambi', senjata: ['pedang-jenawi', 'keris', 'beladau'], kunci: R('melayu|riau|siak|lingga|jambi|hang tuah|hang jebat|tun teja|bintan|temasek|malaka|melaka|lancang kuning|putri pandan')},
  {id: 'palembang', nama: 'Palembang', daerah: 'Sumatera Selatan', senjata: ['tombak-trisula', 'keris'], kunci: R('palembang|sriwijaya|musi|si pahit lidah|bukit siguntang|dapunta')},
  {id: 'lampung', nama: 'Lampung', daerah: 'Lampung', senjata: ['terapang', 'payan'], kunci: R('lampung|radin inten|skala brak')},
  {id: 'dayak', nama: 'Dayak', daerah: 'Kalimantan', senjata: ['mandau', 'sumpit', 'talawang'], kunci: R('dayak|kalimantan|borneo|kapuas|kahayan|ngaju|iban|kenyah|tambun bungai|mahakam|kutai')},
  {id: 'banjar', nama: 'Banjar', daerah: 'Kalimantan Selatan', senjata: ['mandau-banjar', 'keris'], kunci: R('banjar|banjarmasin|martapura|pangeran antasari|lambung mangkurat|putri junjung buih')},
  {id: 'bugis', nama: 'Bugis–Makassar', daerah: 'Sulawesi Selatan', senjata: ['badik', 'tappi', 'klewang'], kunci: R('bugis|makassar|gowa|tallo|bone|sultan hasanuddin|arung palakka|sawerigading|la galigo|pinisi|wajo|luwu')},
  {id: 'toraja', nama: 'Toraja', daerah: 'Sulawesi Selatan', senjata: ['la-bo', 'tombak'], kunci: R('toraja|tongkonan|rambu solo')},
  {id: 'maluku', nama: 'Maluku', daerah: 'Maluku & Maluku Utara', senjata: ['parang-salawaku', 'salawaku', 'klewang'], kunci: R('maluku|ambon|ternate|tidore|banda|pattimura|kapitan|seram|halmahera|cakalele|christina martha')},
  {id: 'papua', nama: 'Papua', daerah: 'Papua', senjata: ['busur-panah', 'kapak-batu', 'tombak-papua'], kunci: R('papua|irian|asmat|dani|baliem|wamena|sentani|jayapura|biak|honai|cenderawasih|cendrawasih|koteka')},
  {id: 'nias', nama: 'Nias', daerah: 'Pulau Nias', senjata: ['balato', 'tombak'], kunci: R('nias|lompat batu|hombo batu|fahombo')},
  {id: 'arab', nama: 'Arab kuno', daerah: 'Jazirah Arab (Makkah, Madinah, Thaif)', senjata: ['pedang-arab', 'tombak-arab', 'khanjar', 'perisai-arab', 'dzulfiqar', 'pedang-utsmani', 'busur-panah'], kunci: R("arab|salahuddin|shalahuddin|saladin|qutuz|al-?fatih|tariq bin ziyad|tharik bin ziyad|sa'?a?d bin abi|amr bin|abu ubaidah|zubair bin|usamah bin|mush'?ab bin|konstantinopel|andalus|yarmuk|qadisiyah|badar|uhud|khandaq|hittin|ain jalut|perang salib|tentara salib|mamluk|utsmani|ottoman|baibars|alp arslan|nuruddin zanki|kaum muslimin|pasukan muslim|panglima islam|mekah|mekkah|makkah|madinah|yatsrib|thaif|taif|quraisy|quraiys|jahiliyah|jahiliah|badui|kabilah|ka'?bah|kakbah|berhala|hubal|al-?lata?\\b|uzza|manat|abrahah|abu jahal|abu lahab|abu sufyan|abu thalib|abu bakar|umar bin|ali bin|bilal|hamzah|khalid bin|utsman|hijrah|nabi|rasul|rasulullah|sahabat|unta|gurun|syam|yaman|habasyah|namrud|firaun|fir'aun|bani israil")},
  {id: 'nusa-tenggara', nama: 'Nusa Tenggara', daerah: 'NTB & NTT (Sasak, Bima, Sumba, Timor, Flores)', senjata: ['sundu', 'keris', 'tombak'], kunci: R('lombok|sasak|bima|sumbawa|sumba|flores|timor|kupang|rinjani|putri mandalika|mandalika|komodo|pasola|manggarai')},
];

export const SENJATA_PER_ID: Record<string, Senjata> = Object.fromEntries(SENJATA.map((s) => [s.id, s]));
export const ADAT_PER_ID: Record<string, Adat> = Object.fromEntries(ADAT.map((a) => [a.id, a]));

/** Adat/budaya yang paling cocok dengan teks cerita (undefined bila tidak ada petunjuk). */
export function tebakAdat(teks: string): Adat | undefined {
  let terbaik: Adat | undefined;
  let maks = 0;
  for (const a of ADAT) {
    const g = new RegExp(a.kunci.source, 'gi');
    const n = (teks.match(g) ?? []).length;
    if (n > maks) [terbaik, maks] = [a, n];
  }
  return terbaik;
}

/** Senjata yang namanya disebut di sebuah kalimat (mis. "menghunus kerisnya"). */
export function senjataDisebut(s: string): string | undefined {
  const t = s.toLowerCase();
  const pola: Array<[RegExp, string]> = [
    [/piso gaja dompak/, 'piso-gaja-dompak'],
    [/piso surit|\bpiso\b/, 'piso-surit'],
    [/parang salawaku/, 'parang-salawaku'],
    [/salawaku/, 'salawaku'],
    [/pedang jenawi|jenawi/, 'pedang-jenawi'],
    [/\b(keris|kris|karih|tappi|sundu)/, 'keris'],
    [/\bkujang/, 'kujang'],
    [/\bkudi\b/, 'kudi'],
    [/\b(celurit|clurit|arit)/, 'celurit'],
    [/\b(rencong|rincong)/, 'rencong'],
    [/\bsiwah/, 'siwah'],
    [/\b(kerambit|karambit)/, 'kerambit'],
    [/\bmandau/, 'mandau'],
    [/\bsumpit/, 'sumpit'],
    [/\btalawang|\bperisai|\btameng/, 'talawang'],
    [/\bbadik/, 'badik'],
    [/\bbeladau/, 'beladau'],
    [/\b(golok|parang|bedog)/, 'golok'],
    [/\bklewang|\bkelewang/, 'klewang'],
    [/\btrisula/, 'tombak-trisula'],
    [/\b(tombak|lembing|hujur|payan)/, 'tombak'],
    [/\b(busur|panah|memanah)/, 'busur-panah'],
    [/\bkapak/, 'kapak-batu'],
    [/\bterapang/, 'terapang'],
    [/\bbalato/, 'balato'],
    [/\bkhanjar|\bjambiya/, 'khanjar'],
    [/\b(dzulfiqar|zulfiqar|dzul ?fiqar)/, 'dzulfiqar'],
    [/\b(kilij|pedang utsmani|pedang turki)/, 'pedang-utsmani'],
    [/\b(saif|pedang arab|pedang melengkung|pedang bengkok|scimitar)/, 'pedang-arab'],
    [/\bpedang/, 'pedang'],
  ];
  return pola.find(([re]) => re.test(t))?.[1];
}

/** Senjata bawaan seorang tokoh: dari adat ceritanya & perannya. */
export function senjataTokoh(arketipe: string, adat: Adat | undefined): string | undefined {
  const a = adat ?? ADAT_PER_ID.jawa;
  const [utama, kedua, ketiga] = a.senjata;
  const tombak = a.senjata.find((id) => ['tombak', 'trisula'].includes(SENJATA_PER_ID[id]?.bentuk));
  switch (arketipe) {
    case 'raja':
    case 'ratu':
    case 'pangeran':
    case 'patih':
    case 'saudagar':
      return utama;
    case 'prajurit':
      return a.id === 'papua' ? 'busur-panah' : tombak ?? utama;
    case 'pendekar':
    case 'penjahat':
      return kedua && SENJATA_PER_ID[kedua]?.bentuk !== 'perisai' ? kedua : utama;
    case 'petani':
    case 'nelayan':
      return a.senjata.find((id) => ['golok', 'celurit', 'mandau', 'badik', 'klewang', 'kerambit'].includes(SENJATA_PER_ID[id]?.bentuk)) ?? ketiga ?? utama;
    default:
      return undefined; // rakyat, ulama, pertapa, roh: tidak bersenjata bawaan
  }
}

/** Teks daftar untuk prompt Claude. */
export function daftarSenjataTeks(): string {
  return ADAT.map((a) => `${a.nama}: ${a.senjata.map((id) => `${id} (${SENJATA_PER_ID[id]?.nama})`).join(', ')}`).join('\n');
}
