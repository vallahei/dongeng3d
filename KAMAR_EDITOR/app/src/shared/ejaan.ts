// Pembetul ejaan untuk judul/tema/ide yang diketik pengguna.
// Tujuan: salah ketik, singkatan chat & ejaan tidak baku tetap dipahami (oleh pencarian, penulis lokal & AI).
// Hanya memperbaiki ejaan — kata & urutannya tetap sama.

/** Bentuk tidak baku / salah ketik → bentuk baku. Kunci huruf kecil tanpa tanda baca. */
const KAMUS: Record<string, string> = {
  // singkatan chat
  yg: 'yang', dgn: 'dengan', dg: 'dengan', dr: 'dari', utk: 'untuk', untk: 'untuk', tdk: 'tidak', gk: 'tidak', gak: 'tidak', ga: 'tidak', nggak: 'tidak', ngga: 'tidak', enggak: 'tidak',
  jd: 'jadi', jdi: 'jadi', sm: 'sama', kpd: 'kepada', krn: 'karena', karna: 'karena', krna: 'karena', sdh: 'sudah', udah: 'sudah', udh: 'sudah', blm: 'belum', bs: 'bisa', bsa: 'bisa',
  org: 'orang', orng: 'orang', hrs: 'harus', lg: 'lagi', aja: 'saja', aj: 'saja', tp: 'tapi', tpi: 'tapi', dlm: 'dalam', dl: 'dulu', sblm: 'sebelum', stlh: 'setelah', sesudh: 'sesudah',
  bgt: 'banget', bngt: 'banget', klo: 'kalau', kalo: 'kalau', kl: 'kalau', gimana: 'bagaimana', gmn: 'bagaimana', knp: 'kenapa', napa: 'kenapa', spt: 'seperti', kyk: 'seperti', kayak: 'seperti',
  pd: 'pada', thd: 'terhadap', trhdp: 'terhadap', jg: 'juga', jga: 'juga', skrg: 'sekarang', skg: 'sekarang', sy: 'saya', aq: 'aku', kmu: 'kamu',   bkn: 'bukan', msh: 'masih', mrk: 'mereka', mreka: 'mereka', sll: 'selalu', slalu: 'selalu', tsb: 'tersebut', ttg: 'tentang', tntg: 'tentang', ttng: 'tentang', bwt: 'buat', bt: 'buat',
  // ejaan tidak baku yang umum
  jaman: 'zaman', lansung: 'langsung', langsng: 'langsung', praktek: 'praktik', resiko: 'risiko', nasehat: 'nasihat', hakekat: 'hakikat', ijin: 'izin', rejeki: 'rezeki', rizki: 'rezeki', rizky: 'rezeki',
  silahkan: 'silakan', apotik: 'apotek', karir: 'karier', kwalitas: 'kualitas', propinsi: 'provinsi', sekedar: 'sekadar', antri: 'antre', sorga: 'surga', syurga: 'surga', jaket: 'jaket', kerajan: 'kerajaan',
  kraton: 'keraton', pahlawan2: 'pahlawan-pahlawan', hutang: 'utang', ijasah: 'ijazah', sistim: 'sistem', tehnik: 'teknik', tekhnik: 'teknik', obyek: 'objek', subyek: 'subjek', jadual: 'jadwal', rubah: 'ubah',
  merubah: 'mengubah', dirubah: 'diubah', perduli: 'peduli', pebruari: 'februari', nopember: 'november', hirarki: 'hierarki', atlit: 'atlet', analisa: 'analisis', aktifitas: 'aktivitas', kreatifitas: 'kreativitas',
  ihlas: 'ikhlas', ikhlash: 'ikhlas', sabar: 'sabar', tawakal: 'tawakal', taubat: 'tobat', mesjid: 'masjid', mesigit: 'masjid', sembahyang: 'sembahyang', sholat: 'salat', solat: 'salat', shalat: 'salat',
  puasa: 'puasa', ramadhan: 'Ramadan', romadhon: 'Ramadan', ramadon: 'Ramadan', lebaran: 'Lebaran', idul: 'Idul', fitri: 'Fitri', adha: 'Adha', qurban: 'kurban', korban: 'korban', jakat: 'zakat', sodaqoh: 'sedekah', sodakoh: 'sedekah', shodaqoh: 'sedekah', sedekah: 'sedekah',
  doa: 'doa', alloh: 'Allah', allah: 'Allah', tuhan: 'Tuhan', mukjijat: 'mukjizat', mujizat: 'mukjizat', mujijat: 'mukjizat', mukjisat: 'mukjizat', mukzijat: 'mukjizat', mukjizat: 'mukjizat',
  karomah: 'karamah', keramat: 'keramat', wahyu: 'wahyu', rosul: 'rasul', rosulullah: 'Rasulullah', rasullullah: 'Rasulullah', rosululloh: 'Rasulullah', rasululloh: 'Rasulullah', rasulullah: 'Rasulullah', rasul: 'rasul',
  malekat: 'malaikat', malaekat: 'malaikat', jibrail: 'Jibril', jibril: 'Jibril', mikail: 'Mikail', israfil: 'Israfil', izrail: 'Izrail', syaitan: 'setan', syetan: 'setan', setan: 'setan', jin: 'jin',
  firaun: 'Firaun', firaon: 'Firaun', pharaoh: 'Firaun', namrut: 'Namrud', namrudz: 'Namrud', namrud: 'Namrud', qorun: 'Qarun', karun: 'Qarun', haman: 'Haman', jalut: 'Jalut', abrahah: 'Abrahah',
  kabah: 'Kakbah', kaabah: 'Kakbah', kakbah: 'Kakbah', mekah: 'Makkah', mekkah: 'Makkah', makah: 'Makkah', madinah: 'Madinah', medinah: 'Madinah', yatsrib: 'Yatsrib', yerusalem: 'Yerusalem', yerussalem: 'Yerusalem',
  palestin: 'Palestina', mesir: 'Mesir', babilonia: 'Babilonia', babilon: 'Babilonia', syam: 'Syam', persia: 'Persia', romawi: 'Romawi', rumawi: 'Romawi', konstantinopel: 'Konstantinopel', konstantinopal: 'Konstantinopel',
  uhut: 'Uhud', uhud: 'Uhud', handak: 'Khandaq', khandak: 'Khandaq', khondaq: 'Khandaq', badr: 'Badar', badar: 'Badar', hunain: 'Hunain', khunain: 'Hunain', tabuk: 'Tabuk', haibar: 'Khaibar', khaibar: 'Khaibar', khoibar: 'Khaibar',
  yarmuk: 'Yarmuk', kadisiah: 'Qadisiyah', qodisiyah: 'Qadisiyah', qadisiyah: 'Qadisiyah', hijroh: 'hijrah', hijrah: 'hijrah', mikraj: "Mikraj", miraj: 'Mikraj', isra: 'Isra', fathu: 'Fathu', fathul: 'Fathul',
  alquran: 'Al-Qur’an', quran: 'Al-Qur’an', alqur: 'Al-Qur’an', kitab: 'kitab', taurat: 'Taurat', injil: 'Injil', zabur: 'Zabur',
  // nabi & tokoh
  ibrohim: 'Ibrahim', ibrahim: 'Ibrahim', ismail: 'Ismail', ismael: 'Ismail', ishak: 'Ishaq', ishaq: 'Ishaq', yakub: 'Yakub', yaqub: 'Yakub', yaqup: 'Yakub', yusup: 'Yusuf', yusuf: 'Yusuf', yusub: 'Yusuf',
  sulaeman: 'Sulaiman', sulaiman: 'Sulaiman', solaiman: 'Sulaiman', sulayman: 'Sulaiman', daut: 'Daud', dawud: 'Daud', daud: 'Daud', ayub: 'Ayub', ayyub: 'Ayub', yunus: 'Yunus', yunis: 'Yunus', idris: 'Idris',
  hud: 'Hud', sholeh: 'Saleh', soleh: 'Saleh', shaleh: 'Saleh', saleh: 'Saleh', luth: 'Luth', lut: 'Luth', syuaib: 'Syuaib', suaib: 'Syuaib', syuib: 'Syuaib', harun: 'Harun', musa: 'Musa', isa: 'Isa', nuh: 'Nuh', adam: 'Adam',
  zulkifli: 'Zulkifli', dzulkifli: 'Zulkifli', ilyas: 'Ilyas', ilyasa: 'Ilyasa', alyasa: 'Ilyasa', zakaria: 'Zakaria', zakariya: 'Zakaria', zakariyya: 'Zakaria', yahya: 'Yahya', muhamad: 'Muhammad', mohammad: 'Muhammad', mohamad: 'Muhammad', muhammad: 'Muhammad', mhd: 'Muhammad',   khidir: 'Khidir', hidir: 'Khidir', khidr: 'Khidir', lukman: 'Luqman', luqman: 'Luqman', zulkarnain: 'Zulkarnain', dzulqarnain: 'Zulkarnain', dzulkarnain: 'Zulkarnain', maryam: 'Maryam', mariam: 'Maryam', siti: 'Siti',
  sarah: 'Sarah', asiyah: 'Asiyah', asiah: 'Asiyah', khodijah: 'Khadijah', hadijah: 'Khadijah', khadijah: 'Khadijah', aisah: 'Aisyah', aishah: 'Aisyah', aisyah: 'Aisyah', fatimah: 'Fatimah', fatima: 'Fatimah',
  hamza: 'Hamzah', hamzah: 'Hamzah', bilal: 'Bilal', usman: 'Utsman', ustman: 'Utsman', utsman: 'Utsman', usaman: 'Utsman', umar: 'Umar', abubakar: 'Abu Bakar', khatab: 'Khattab', khattab: 'Khattab', hattab: 'Khattab',
  tholib: 'Thalib', tolib: 'Thalib', thalib: 'Thalib', walid: 'Walid', kholid: 'Khalid', holid: 'Khalid', khalid: 'Khalid', sholahuddin: 'Salahuddin', salahudin: 'Salahuddin', shalahuddin: 'Salahuddin', alfatih: 'Al-Fatih',
  ashabul: 'Ashabul', ashhabul: 'Ashabul', kahfi: 'Kahfi', kahfy: 'Kahfi', ababil: 'Ababil', abraha: 'Abrahah', habil: 'Habil', qabil: 'Qabil', kabil: 'Qabil',
  // cerita & dongeng
  kancil: 'kancil', buaya: 'buaya', kerbau: 'kerbau', kucing: 'kucing', kelinci: 'kelinci', kura2: 'kura-kura', kupu2: 'kupu-kupu', laba2: 'laba-laba', ular: 'ular', harimau: 'harimau', macan: 'macan',
  legenda: 'legenda', lagenda: 'legenda', legend: 'legenda', dongen: 'dongeng', dongeng: 'dongeng', hikayat: 'hikayat', hikayad: 'hikayat', mitos: 'mitos', misteri: 'misteri', mistery: 'misteri', misterius: 'misterius',
  kerajaan: 'kerajaan', kerjaan: 'kerajaan', keraajan: 'kerajaan', pangeran: 'pangeran', pangeren: 'pangeran', putri: 'putri', puteri: 'putri', permaisuri: 'permaisuri', raja: 'raja', ratu: 'ratu', patih: 'patih', prajurit: 'prajurit', perajurit: 'prajurit',
  pendekar: 'pendekar', pendeka: 'pendekar', silat: 'silat', pusaka: 'pusaka', keris: 'keris', kris: 'keris', tombak: 'tombak', panah: 'panah', pedang: 'pedang', pedan: 'pedang', perang: 'perang', perrang: 'perang', pertempuran: 'pertempuran',
  hantu: 'hantu', kuntilanak: 'kuntilanak', pocong: 'pocong', genderuwo: 'genderuwo', gendruwo: 'genderuwo', tuyul: 'tuyul', wewe: 'wewe', siluman: 'siluman', silumen: 'siluman',
  gunung: 'gunung', gunug: 'gunung', danau: 'danau', danaw: 'danau', sungai: 'sungai', sungei: 'sungai', hutan: 'hutan', huta: 'hutan', laut: 'laut', pantai: 'pantai', desa: 'desa', kampung: 'kampung', kampong: 'kampung', istana: 'istana', isatana: 'istana',
  petani: 'petani', nelayan: 'nelayan', pedagang: 'pedagang', saudagar: 'saudagar', sodagar: 'saudagar', yatim: 'yatim', piatu: 'piatu', miskin: 'miskin', kaya: 'kaya', serakah: 'serakah', sombong: 'sombong', kesombongan: 'kesombongan', kesombonga: 'kesombongan',
  durhaka: 'durhaka', durhako: 'durhaka', malin: 'Malin', kundang: 'Kundang', sangkuriang: 'Sangkuriang', sangkuring: 'Sangkuriang', roro: 'Roro', jonggrang: 'Jonggrang', jongrang: 'Jonggrang', bandung: 'Bandung', bondowoso: 'Bondowoso',
  toba: 'Toba', tangkuban: 'Tangkuban', perahu: 'perahu', parahu: 'perahu', timun: 'timun', gajah: 'gajah', mada: 'Mada', majapahit: 'Majapahit', mojopahit: 'Majapahit', sriwijaya: 'Sriwijaya', sriwijoyo: 'Sriwijaya',
  diponegoro: 'Diponegoro', diponogoro: 'Diponegoro', kartini: 'Kartini', soekarno: 'Soekarno', sukarno: 'Soekarno', hatta: 'Hatta', pattimura: 'Pattimura', patimura: 'Pattimura', cut: 'Cut', nyak: 'Nyak', dhien: 'Dhien', dien: 'Dhien',
  kemerdekaan: 'kemerdekaan', kemerdekan: 'kemerdekaan', merdeka: 'merdeka', penjajah: 'penjajah', penjajahan: 'penjajahan', belanda: 'Belanda', jepang: 'Jepang', indonesia: 'Indonesia', nusantara: 'Nusantara', nusantra: 'Nusantara',
  keajaiban: 'keajaiban', ajaib: 'ajaib', petualangan: 'petualangan', petulangan: 'petualangan', persahabatan: 'persahabatan', persahabtan: 'persahabatan', kejujuran: 'kejujuran', kejujura: 'kejujuran',
  keberanian: 'keberanian', keberanan: 'keberanian', perjuangan: 'perjuangan', perjungan: 'perjuangan', keteguhan: 'keteguhan', kesabaran: 'kesabaran', pengorbanan: 'pengorbanan', pengorbana: 'pengorbanan', balas: 'balas', dendam: 'dendam',
  kisah: 'kisah', kisa: 'kisah', kissah: 'kisah', cerita: 'cerita', crita: 'cerita', certa: 'cerita', ceritra: 'cerita', sejarah: 'sejarah', sejara: 'sejarah', sajarah: 'sejarah', asal: 'asal', usul: 'usul', asalusul: 'asal-usul',
};

/** Kata baku yang dikenal (untuk menebak salah ketik 1 huruf pada kata panjang). */
const KOSAKATA = [...new Set(Object.values(KAMUS).map((v) => v.toLowerCase()).filter((v) => /^[a-z]+$/.test(v) && v.length >= 6))];

/** Gelar singkat di belakang nama yang dibuang agar pencarian tidak kacau ("Musa AS", "Muhammad SAW"). */
const GELAR = /^(a\.?s\.?|s\.?a\.?w\.?|s\.?w\.?t\.?|r\.?a\.?|r\.?h\.?|q\.?s\.?|alaihissalam|shallallahu|radhiyallahu)$/i;

export function jarak1(a: string, b: string): boolean {
  if (a === b) return false;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < Math.min(la, lb) && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

function sesuaikanHuruf(asli: string, baku: string): string {
  if (/^[A-Z]/.test(baku)) return baku; // nama diri selalu berhuruf besar di depan
  if (asli === asli.toUpperCase() && asli.length > 1 && /[A-Z]/.test(asli)) return baku.toUpperCase();
  if (/^[A-Z]/.test(asli)) return baku.charAt(0).toUpperCase() + baku.slice(1);
  return baku;
}

/** Betulkan satu kata (atau kembalikan apa adanya). */
function betulkanKata(w: string, sebelum: string): string {
  // kata ulang berangka: "anak2" → "anak-anak"
  const ulang = /^([\p{L}]{2,})2$/u.exec(w);
  if (ulang && !(`${w.toLowerCase()}` in KAMUS)) return `${betulkanKata(ulang[1], sebelum)}-${betulkanKata(ulang[1], sebelum).toLowerCase()}`;
  const k = w.toLowerCase().replace(/['’`]/g, '');
  if (GELAR.test(w) && sebelum && (/^[A-Z]/.test(sebelum) || w === w.toUpperCase())) return '';
  const baku = KAMUS[k] ?? KAMUS[k.replace(/-/g, '')];
  if (baku) return sesuaikanHuruf(w, baku);
  // salah ketik 1 huruf pada kata panjang yang dikenal ("persahabtan" → "persahabatan")
  if (k.length >= 6 && /^[a-z]+$/.test(k) && !KOSAKATA.includes(k)) {
    const calon = KOSAKATA.filter((v) => jarak1(k, v));
    if (calon.length === 1) return sesuaikanHuruf(w, calon[0]);
  }
  return w;
}

/**
 * Betulkan ejaan teks pengguna: singkatan chat, ejaan tidak baku, salah ketik umum, nama nabi/tokoh/tempat.
 * "mukjijat perang badr jaman nabi muhamad saw" → "mukjizat perang Badar zaman nabi Muhammad".
 */
export function betulkanEjaan(teks: string): string {
  const potong = teks.split(/(\s+)/);
  let sebelum = '';
  const hasil = potong.map((bag) => {
    if (/^\s+$/.test(bag) || !bag) return bag;
    const m = /^([^\p{L}\d]*)([\p{L}\d'’`.-]*?)([^\p{L}\d]*)$/u.exec(bag);
    if (!m || !m[2]) return bag;
    const [, depan, inti, belakang] = m;
    // "al-quran", "isra-miraj": betulkan per bagian
    const baru = inti.includes('-') && !(inti.toLowerCase().replace(/-/g, '') in KAMUS) ? inti.split('-').map((x) => betulkanKata(x, sebelum)).join('-') : betulkanKata(inti, sebelum);
    sebelum = baru || sebelum;
    return baru ? `${depan}${baru}${belakang}` : depan + belakang;
  });
  return hasil.join('').replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

/** Aturan singkat untuk AI: judul mungkin salah ketik. */
export const ATURAN_EJAAN = `EJAAN: teks pengguna bisa berisi salah ketik, singkatan chat (yg, dgn, utk), ejaan tidak baku (jaman, mukjijat, sholat) atau ejaan nama yang beragam (Ibrohim, Sulaeman, Kholid). Pahami MAKSUDNYA seperti manusia memahami, lalu tulis semua nama & istilah dengan ejaan baku bahasa Indonesia. Jangan mengubah makna atau menambah unsur yang tidak diminta.`;
