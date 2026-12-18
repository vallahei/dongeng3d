// Penulis naskah & storyboard.
// 1) Bila ANTHROPIC_API_KEY ada → Claude menulis naskah + storyboard (JSON) sesuai skema Kamar Editor.
// 2) Bila tidak → penulis lokal berbasis kerangka cerita (gratis & offline, hasil lebih generik).
import {ALAT} from '../shared/alat';
import {KENDARAAN_ID} from '../shared/tipe';
import type {DesainKarakter, Storyboard, Adegan} from '../shared/tipe';
import {SKEMA_DESAIN, rancangKarakter, senjataVarianAdat, slugNama} from '../shared/desainOtomatis';
import {SENJATA, senjataDisebut, tebakAdat} from '../shared/senjata';
import {tebakProfesi} from '../shared/profesi';
import {AKSI, CUACA, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PERAN_FIGURAN, PROPERTI, TRANSISI, WAKTU} from '../shared/tipe';
import {normalisasi, storyboardKosong} from '../shared/storyboard';
import {PRESET} from '../shared/preset';
import {logError} from './log';
import {denganMesin, mesinAI, namaAI, tanyaAI, urutanMesin, type PesanAI} from './ai';
import {ATURAN_EJAAN, betulkanEjaan} from '../shared/ejaan';
import {KARAKTER_PER_DETIK, rencanaDurasi, type RencanaDurasi} from '../shared/naskah';

export interface HasilPenulis {
  storyboard: Storyboard;
  naskah: string; // markdown
  desainBaru: DesainKarakter[];
  sumber: 'gemini' | 'claude' | 'gratis' | 'lokal';
}

// ───────────────────────── Target durasi ─────────────────────────
export {KARAKTER_PER_DETIK, rencanaDurasi, type RencanaDurasi};
export const DURASI_PILIHAN = [60, 120, 180] as const;

const fmtDurasi = (d: number) => (d % 60 === 0 ? `${d / 60} menit` : d > 60 ? `${Math.floor(d / 60)} menit ${d % 60} detik` : `${d} detik`);

// ───────────────────────── Claude ─────────────────────────
function aturanNarasi(r: RencanaDurasi): string {
  const panjang = r.detik > 75;
  return `TARGET DURASI: ±${fmtDurasi(r.detik)}. Ini WAJIB dipenuhi karena durasi video = panjang narasi yang diucapkan TTS (±${KARAKTER_PER_DETIK} karakter per detik).
- Jumlah adegan: ${r.adeganMin}–${r.adeganMaks}.
- Total karakter SEMUA narasi (gabungan seluruh adegan, termasuk dialog): ${r.karakterMin}–${r.karakterMaks} karakter. Hitung sebelum menjawab; jangan kurang.
- Per adegan 1–2 kalimat (±40–90 karakter), satu momen visual per adegan.
- HOOK sangat kuat di 3 detik pertama (adegan 1), kalimat pendek, emosional, mudah diucapkan TTS. Akhiri dengan ajakan mengikuti.
${
  panjang
    ? `- Karena videonya panjang, susun alur lengkap supaya penonton bertahan sampai akhir:
  1) Hook + pertanyaan besar (±5%), 2) pengenalan tokoh & dunia (±15%), 3) masalah muncul (±15%),
  4) konflik bertingkat — minimal 2 rintangan yang makin berat, boleh kilas balik atau rahasia terungkap (±35%),
  5) klimaks (±15%), 6) penyelesaian + kail untuk episode berikutnya (±15%).
- Taruh mini-cliffhanger atau kejutan kecil kira-kira setiap 30 detik supaya penonton tidak menggeser video.
- Variasikan latar & waktu antarbagian (jangan semua adegan di latar yang sama) dan seimbangkan narasi dengan dialog tokoh.`
    : ''
}`;
}

function promptSistem(pustaka: DesainKarakter[], r: RencanaDurasi): string {
  return `Kamu adalah penulis & sutradara video animasi cerita vertikal (TikTok/Reels/Shorts) berbahasa Indonesia untuk aplikasi "Kamar Editor".
Tugas: dari sebuah ide, tulis cerita dramatis lalu pecah menjadi adegan-adegan. Cerita harus persis tentang ide/judul pengguna.
${ATURAN_EJAAN}
${aturanNarasi(r)}
Dialog tokoh ditulis sebagai adegan tersendiri dengan narasi dalam tanda kutip dan "pembicara" = id tokoh.

Balas HANYA dengan satu objek JSON (tanpa teks lain) berbentuk:
{
  "judul": string (maks 6 kata),
  "gaya": salah satu ${JSON.stringify(Object.keys(PRESET))},
  "desainBaru": [DesainKarakter...]   // hanya bila tokoh pustaka tidak cocok; boleh []
  "adegan": [{
    "narasi": string,
    "pembicara": "narator" | id tokoh,
    "latar": ${JSON.stringify(LATAR)},
    "waktu": ${JSON.stringify(WAKTU)},
    "cuaca"?: ${JSON.stringify(CUACA)} (default "cerah"; hujan/badai untuk suasana sedih/tegang/horor, terik untuk siang panas, kabut untuk misteri),
    "karakter": [{"id": string, "x": 0..1, "y"?: 0.6..0.95, "skala"?: 0.6..1.3, "ekspresi": ${JSON.stringify(EKSPRESI)}, "aksi": ${JSON.stringify(AKSI)}, "menghadap"?: "kanan"|"kiri", "memegang"?: "tidak"|"pedang"|id senjata adat (${SENJATA.map((x) => x.id).join('|')})|id alat kerja (${ALAT.map((x) => x.id).join('|')}), "naik"?: id kendaraan/tunggangan (${KENDARAAN_ID.join('|')}), "bicara"?: boolean, "masuk"?: "kiri"|"kanan"|"tidak", "duduk"?: "singgasana"|"kursi"|"lantai"|"berdiri"}],
    "figuran"?: [{"peran": ${JSON.stringify(PERAN_FIGURAN)}, "jumlah"?: 1..12}] (pemeran latar; JANGAN diisi bila ragu — kosong = dipilih otomatis dari narasi),
    "properti"?: [{"jenis": ${JSON.stringify(PROPERTI)}, "x": 0..1, "y"?: 0..1, "skala"?: number}],
    "kamera": {"gerak": ${JSON.stringify(GERAK_KAMERA)}, "kekuatan"?: 0.5..1.5},
    "transisi": ${JSON.stringify(TRANSISI)},
    "partikel": ${JSON.stringify(PARTIKEL)},
    "sfx"?: [{"prompt": deskripsi efek suara singkat dalam bahasa Inggris, "pada": detik dari awal adegan, "durasi": 0.5..5, "volume": 0..1}]
  }],
  "thumbnail": {"adegan": indeks adegan paling dramatis, "teks": judul pendek yang memancing klik}
}

Aturan visual: maksimal 2 tokoh utama per adegan (pengawal, dayang, pasukan, warga cukup lewat "figuran" — raja/ratu di istana otomatis duduk di singgasana dengan pengawal & dayang); tokoh yang bicara diberi "bicara": true; variasikan gerak kamera & transisi; pakai "kilat" untuk momen kejutan, "guncang" untuk aksi; partikel sesuai suasana. SFX hanya untuk momen penting (maks ${r.sfxMaks} di seluruh video).

${SKEMA_DESAIN}
Untuk setiap cerita baru, rancang tokoh-tokohnya sendiri lewat desainBaru (tiru penampilan, pakaian & aksesoris tokoh dalam cerita); pakai id pustaka hanya bila tokohnya memang sama.

Tokoh yang sudah ada di pustaka (pakai ulang bila cocok supaya konsisten antar video):
${pustaka.map((d) => `- ${d.id}: ${d.nama} — ${d.deskripsi ?? ''}`).join('\n')}`;
}

export function ambilJson(teks: string): unknown {
  const a = teks.indexOf('{');
  const b = teks.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Balasan AI tidak berisi JSON');
  return JSON.parse(teks.slice(a, b + 1));
}

const totalNarasi = (j: {adegan?: Array<{narasi?: string}>}) => (j.adegan ?? []).reduce((n, a) => n + (a.narasi ?? '').length, 0);

async function tulisDenganClaude(ide: string, gaya: string | undefined, pustaka: DesainKarakter[], r: RencanaDurasi, log: (s: string) => void): Promise<HasilPenulis> {
  const system = promptSistem(pustaka, r);
  const nama = namaAI();
  const messages: PesanAI[] = [
    {role: 'user', content: `Ide cerita: ${ide}\nTarget durasi: ±${fmtDurasi(r.detik)} (${r.karakterMin}–${r.karakterMaks} karakter narasi, ${r.adeganMin}–${r.adeganMaks} adegan).\n${gaya ? `Gaya yang diminta: ${gaya}` : 'Pilih gaya yang paling cocok.'}`},
  ];
  let j: (Partial<Storyboard> & {desainBaru?: DesainKarakter[]}) | null = null;
  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    const teks = await tanyaAI(system, messages, {json: true});
    j = ambilJson(teks) as Partial<Storyboard> & {desainBaru?: DesainKarakter[]};
    const n = totalNarasi(j);
    const nAdegan = j.adegan?.length ?? 0;
    if (n >= r.karakterMin * 0.85 || percobaan === 2) {
      log(`Naskah ${nama}: ${nAdegan} adegan, ${n} karakter narasi (±${Math.round(n / KARAKTER_PER_DETIK)} detik).`);
      break;
    }
    log(`Naskah ${nama} terlalu pendek (${n} karakter, target ${r.karakterMin}–${r.karakterMaks}). Meminta ${nama} memperpanjang...`);
    messages.push({role: 'assistant', content: teks});
    messages.push({
      role: 'user',
      content: `Total narasimu baru ${n} karakter dalam ${nAdegan} adegan, padahal target ${r.karakterMin}–${r.karakterMaks} karakter dan ${r.adeganMin}–${r.adeganMaks} adegan (±${fmtDurasi(r.detik)}). Kembangkan ceritanya — tambah adegan konflik, rintangan, dialog, dan kejutan — lalu balas lagi dengan SATU objek JSON lengkap (bukan potongan).`,
    });
  }
  if (!j) throw new Error(`Balasan ${nama} kosong`);
  const desainBaru = (j.desainBaru ?? []).filter((d) => d && d.id);
  const sb = normalisasi({...storyboardKosong(j.judul ?? ide, ide, gaya ?? j.gaya), ...j, ide, gaya: gaya ?? j.gaya});
  sb.karakter = [...new Set(sb.adegan.flatMap((a) => a.karakter.map((k) => k.id)))];
  return {storyboard: sb, naskah: naskahDariStoryboard(sb), desainBaru, sumber: mesinAI() ?? 'claude'};
}

// ───────────────────────── Penulis lokal ─────────────────────────
export function tebakGenre(ide: string): 'kultivasi' | 'horor-ringan' | 'dongeng-anak' | 'kartun-flat' {
  const s = ide.toLowerCase();
  if (/(pedang|pendekar|silat|kultivasi|sekte|naga|dewa|jurus|kerajaan|ksatria)/.test(s)) return 'kultivasi';
  if (/(hantu|horor|seram|angker|kuntilanak|pocong|arwah|misteri|gaib|ketuk|tengah malam|pukul (tiga|tiga pagi|dua belas)|jam (3|tiga|12)|bayangan|kuburan|makam|teror)/.test(s)) return 'horor-ringan';
  if (/(anak|dongeng|kancil|kelinci|peri|hewan|putri)/.test(s)) return 'dongeng-anak';
  return 'kartun-flat';
}

/** Pisahkan "subjek" dan "predikat" secara sederhana dari kalimat ide. */
function urai(ide: string): {subjek: string; predikat: string} {
  const kata = ide.trim().replace(/[.!?]+$/, '').split(/\s+/);
  const i = kata.findIndex((k, n) => n > 0 && /^(me|mem|men|meng|meny|ber|ter|di|jadi|pergi|ingin|harus)[a-z]{2,}/i.test(k));
  if (i <= 0) {
    // Ide berupa judul (tanpa kata kerja): tokoh utama = bagian pertama judul ("Nabi Ibrahim dan Raja Namrud" → "Nabi Ibrahim").
    const e = entitasJudul(ide);
    return {subjek: e.utama && e.utama.split(/\s+/).length <= 5 ? e.utama : 'seorang pemuda', predikat: ''};
  }
  const sub = kata.slice(0, i);
  // Nama diri ("Khalid bin Walid", "Raja Namrud") dipertahankan huruf besarnya.
  const namaDiri = sub.slice(1).some((k) => /^[A-Z]/.test(k)) || (sub.length === 1 && /^[A-Z]/.test(sub[0]) && !/^(seorang|seekor|sebuah|si|sang)$/i.test(sub[0]));
  return {subjek: namaDiri ? sub.join(' ') : sub.join(' ').toLowerCase(), predikat: kata.slice(i).join(' ')};
}

const kapital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Pecah judul menjadi tokoh utama, lawan (setelah "dan/melawan/vs") dan tempat (setelah "di"). */
export function entitasJudul(ide: string): {utama?: string; lawan?: string; tempat?: string} {
  const t = ide.trim().replace(/[.!?"“”]+$/g, '').replace(/^(kisah|cerita|legenda|dongeng|hikayat|sejarah|perjuangan|perjalanan|petualangan)\s+/i, '');
  const [inti, tempat] = t.split(/\s+di\s+/i);
  const bagian = (inti ?? '').split(/\s+(?:dan|&|vs\.?|versus|melawan)\s+|[,:;]/i).map((x) => x.trim()).filter(Boolean);
  return {utama: bagian[0], lawan: bagian[1] && bagian[1].split(/\s+/).length <= 5 ? bagian[1] : undefined, tempat: tempat?.trim() || undefined};
}

/**
 * Perpanjang kerangka lokal sampai mendekati target durasi: ambil adegan dari "bank" sisipan
 * (bergiliran) lalu sisipkan pada posisi alurnya masing-masing.
 */
function perpanjang(dasar: Partial<Adegan>[], sisip: Array<{sebelum: number; bank: Partial<Adegan>[]}>, r: RencanaDurasi): Partial<Adegan>[] {
  const panjang = (xs: Partial<Adegan>[]) => xs.reduce((n, a) => n + (a.narasi ?? '').length, 0);
  const ambil = sisip.map(() => 0);
  let total = panjang(dasar);
  let jumlah = dasar.length;
  let ada = true;
  while (ada && total < r.karakterMin && jumlah < r.adeganMaks) {
    ada = false;
    for (let i = 0; i < sisip.length && total < r.karakterMin && jumlah < r.adeganMaks; i++) {
      const b = sisip[i].bank[ambil[i]];
      if (!b) continue;
      ambil[i]++;
      total += (b.narasi ?? '').length;
      jumlah++;
      ada = true;
    }
  }
  const hasil: Partial<Adegan>[] = [];
  dasar.forEach((a, idx) => {
    sisip.forEach((x, i) => {
      if (x.sebelum === idx) hasil.push(...x.bank.slice(0, ambil[i]));
    });
    hasil.push(a);
  });
  return hasil;
}

/** Kerangka horor ringan 10 adegan yang benar-benar memakai ide sebagai pusat cerita. */
function tulisHororLokal(ide: string, gaya: string, r: RencanaDurasi): HasilPenulis {
  const topik = ide.trim().replace(/[.!?]+$/, '');
  const t = topik.toLowerCase();
  const ketuk = /ketuk/.test(t);
  const pro = 'raka';
  const hantu = 'kakek-roh';
  const K = (x: Partial<Adegan>): Partial<Adegan> => x;
  const dasar: Partial<Adegan>[] = [
    K({narasi: `Jangan pernah abaikan ${t}... karena malam itu, semuanya berubah.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'diam'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'gelap', partikel: 'kunang', sfx: [{prompt: 'eerie low horror drone with distant wind', pada: 0, durasi: 3, volume: 0.6}]}),
    K({narasi: `Raka tinggal sendirian di ujung desa. Malamnya selalu sunyi... sampai malam ini.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.55, ekspresi: 'netral', aksi: 'berjalan', masuk: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'pudar', partikel: 'kunang'}),
    K({narasi: ketuk ? `Tok... tok... tok... Pelan, tepat ketika jam menunjukkan pukul tiga.` : `Lalu terdengar sesuatu. Pelan... tapi semakin dekat.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'terkejut', aksi: 'terkejut'}] as Adegan['karakter'], kamera: {gerak: 'guncang', kekuatan: 0.6}, transisi: 'potong', partikel: 'tidak-ada', sfx: [{prompt: ketuk ? 'three slow knocks on an old wooden door at night' : 'creepy footsteps on dry leaves at night', pada: 0.2, durasi: 3, volume: 0.9}]}),
    K({narasi: `"Si... siapa di luar?"`, pembicara: pro, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.45, ekspresi: 'takut', aksi: 'bicara', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in', kekuatan: 0.7}, transisi: 'potong', partikel: 'tidak-ada'}),
    K({narasi: `Tak ada jawaban. Hanya angin... dan bayangan yang bergerak di antara bambu.`, latar: 'hutan-bambu', waktu: 'malam', karakter: [{id: pro, x: 0.35, ekspresi: 'takut', aksi: 'menunduk', skala: 0.9}] as Adegan['karakter'], kamera: {gerak: 'pan-kiri'}, transisi: 'gelap', partikel: 'daun', sfx: [{prompt: 'wind rustling through bamboo forest at night, creepy', pada: 0, durasi: 4, volume: 0.6}]}),
    K({narasi: `Lalu ia melihatnya. Sosok pucat melayang... menatapnya tanpa berkedip.`, latar: 'hutan-bambu', waktu: 'malam', karakter: [{id: pro, x: 0.25, ekspresi: 'takut', aksi: 'terkejut', skala: 0.85}, {id: hantu, x: 0.68, y: 0.8, ekspresi: 'netral', aksi: 'diam', menghadap: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'zoom-guncang'}, transisi: 'kilat', partikel: 'kunang', sfx: [{prompt: 'ghostly whisper and horror sting', pada: 0.2, durasi: 2, volume: 0.8}]}),
    K({narasi: `"Akhirnya... ada yang mendengarku."`, pembicara: hantu, latar: 'hutan-bambu', waktu: 'malam', karakter: [{id: hantu, x: 0.55, y: 0.8, ekspresi: 'sedih', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'cahaya'}),
    K({narasi: `Raka berlari sekuat tenaga. Tapi suara itu... terus mengikutinya.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'berlari'}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'geser', partikel: 'daun', sfx: [{prompt: 'running footsteps and heavy breathing in panic', pada: 0, durasi: 3, volume: 0.8}]}),
    K({narasi: `Saat fajar tiba, semuanya hilang. Tapi di pintunya... ada bekas tangan yang belum kering.`, latar: 'desa', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'terkejut', aksi: 'menunjuk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'debu'}),
    K({narasi: `Jadi kalau malam ini kamu mendengar ${t}... jangan dibuka. Ikuti untuk kisah selanjutnya!`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'menunjuk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'gelap', partikel: 'kunang', durasiTambahan: 0.8}),
  ];
  const malam = (narasi: string, x: Partial<Adegan> = {}): Partial<Adegan> => K({narasi, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'diam'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'kunang', ...x});
  const bank: Partial<Adegan>[] = [
    K({narasi: `Esok paginya, Raka bertanya pada para tetangga. Tak seorang pun mau menjawab.`, latar: 'desa', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'bicara'}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'pudar', partikel: 'debu'}),
    K({narasi: `Hanya seorang nenek tua yang berbisik: sudah tiga orang menghilang karena ${t}.`, latar: 'desa', waktu: 'siang', karakter: [{id: pro, x: 0.5, ekspresi: 'terkejut', aksi: 'terkejut'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'potong', partikel: 'debu'}),
    malam(`Malam kedua, suara itu kembali. Kali ini lebih keras... dan lebih dekat.`, {kamera: {gerak: 'guncang', kekuatan: 0.6}, sfx: [{prompt: ketuk ? 'loud knocking on wooden door, horror' : 'creepy whisper in the dark', pada: 0.2, durasi: 3, volume: 0.9}]}),
    malam(`"Aku tidak takut! Tunjukkan dirimu!"`, {pembicara: pro, karakter: [{id: pro, x: 0.5, ekspresi: 'tekad', aksi: 'siaga', bicara: true}] as Adegan['karakter']}),
    malam(`Lampu pelita padam. Dalam gelap, sesuatu yang dingin menyentuh pundaknya.`, {kamera: {gerak: 'zoom-guncang'}, transisi: 'kilat', partikel: 'tidak-ada', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'terkejut'}] as Adegan['karakter']}),
    K({narasi: `Paginya, Raka menemukan jejak kaki basah yang mengarah ke hutan bambu.`, latar: 'hutan-bambu', waktu: 'pagi', karakter: [{id: pro, x: 0.4, ekspresi: 'netral', aksi: 'menunduk'}] as Adegan['karakter'], kamera: {gerak: 'pan-kiri'}, transisi: 'geser', partikel: 'daun'}),
    K({narasi: `Ia mengikutinya, meski setiap langkah terasa semakin berat.`, latar: 'hutan-bambu', waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'berjalan', masuk: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'pudar', partikel: 'daun'}),
    K({narasi: `Di ujung jejak, ada sebuah gua yang tak pernah ia lihat seumur hidupnya.`, latar: 'gua', waktu: 'malam', karakter: [{id: pro, x: 0.35, ekspresi: 'terkejut', aksi: 'terkejut', skala: 0.85}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'gelap', partikel: 'debu', sfx: [{prompt: 'cave ambience with dripping water, ominous', pada: 0, durasi: 4, volume: 0.6}]}),
    K({narasi: `Di dinding gua terukir nama-nama... dan nama terakhir adalah namanya sendiri.`, latar: 'gua', waktu: 'malam', karakter: [{id: pro, x: 0.45, ekspresi: 'takut', aksi: 'menunjuk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-guncang'}, transisi: 'kilat', partikel: 'cahaya'}),
    K({narasi: `"Bukan aku yang memanggilmu, Nak. Kau yang mendengarku."`, pembicara: hantu, latar: 'gua', waktu: 'malam', karakter: [{id: hantu, x: 0.55, y: 0.8, ekspresi: 'sedih', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'cahaya'}),
    K({narasi: `Ternyata sosok itu tidak ingin menakutinya... ia ingin memperingatkannya.`, latar: 'gua', waktu: 'malam', karakter: [{id: pro, x: 0.3, ekspresi: 'terkejut', aksi: 'diam', skala: 0.9}, {id: hantu, x: 0.7, y: 0.8, ekspresi: 'sedih', aksi: 'diam', menghadap: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'potong', partikel: 'cahaya'}),
    K({narasi: `"Sebelum malam ketiga, tutup semua pintu... dan jangan pernah menjawab."`, pembicara: hantu, latar: 'gua', waktu: 'malam', karakter: [{id: hantu, x: 0.5, y: 0.8, ekspresi: 'netral', aksi: 'menunjuk', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in', kekuatan: 0.7}, transisi: 'potong', partikel: 'kunang'}),
    malam(`Malam ketiga tiba. Raka duduk diam, menahan napas, menunggu.`, {karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'menunduk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in', kekuatan: 0.5}}),
    malam(`Lalu... sebuah suara memanggil namanya. Suara ibunya, yang sudah lama tiada.`, {kamera: {gerak: 'guncang'}, transisi: 'kilat', karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'terkejut'}] as Adegan['karakter'], sfx: [{prompt: 'distant female voice calling a name, echo, eerie', pada: 0.3, durasi: 3, volume: 0.7}]}),
    malam(`Tangannya gemetar di gagang pintu. Satu tarikan lagi... dan semuanya berakhir.`, {karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'menunjuk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-guncang'}}),
    malam(`Ia melepaskan pintu itu. Di luar, terdengar jeritan panjang... lalu sunyi.`, {kamera: {gerak: 'guncang'}, transisi: 'gelap', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'terkejut'}] as Adegan['karakter'], sfx: [{prompt: 'long ghostly scream fading into silence', pada: 0.4, durasi: 3, volume: 0.8}]}),
  ];
  const adegan = perpanjang(dasar, [{sebelum: dasar.length - 2, bank}], r);
  const judul = kapital(topik.split(/\s+/).slice(0, 6).join(' '));
  const sb = normalisasi({...storyboardKosong(judul, ide, gaya), adegan: adegan as Adegan[], karakter: [pro, hantu], thumbnail: {adegan: Math.max(0, adegan.indexOf(dasar[5])), teks: judul}});
  const desainBaru = tokohKhusus(sb, ide, {[pro]: ['Raka', 'pemuda desa', 'raka'], [hantu]: ['Sosok Arwah', 'hantu arwah tua', 'arwah']});
  return {storyboard: sb, naskah: naskahDariStoryboard(sb), desainBaru, sumber: 'lokal'};
}


/** Ganti tokoh kerangka (raka/kakek-roh/bandit) dengan tokoh yang dirancang khusus untuk ide ini. */
function tokohKhusus(sb: Storyboard, ide: string, peran: Record<string, [string, string, string?]>): DesainKarakter[] {
  const dasar = slugNama(sb.judul).slice(0, 28);
  const adat = tebakAdat(ide);
  const disebut = senjataDisebut(ide);
  const baru: DesainKarakter[] = [];
  const peta: Record<string, string> = {};
  // Judul menyebut profesi/peran ("Polisi Jujur dan Ojol Misterius", "Dokter vs Penyihir") → tokoh kerangka
  // diganti peran itu, supaya pakaian & namanya sesuai judul walau ditulis penulis lokal.
  const kunciPeran = Object.keys(peran);
  const bagian = ide
    .split(/\s+(?:dan|&|vs\.?|versus|melawan|bersama|dengan|si)\s+|[,:;]/i)
    .map((x) => x.trim().replace(/[.!?"“”]+$/g, ''))
    .filter((x) => x && x.split(/\s+/).length <= 5 && tebakProfesi(x));
  const JAHAT = /maling|pencuri|penjahat|perampok|begal|bandit|musuh|preman|koruptor|jahat|penculik/i;
  bagian.slice(0, 2).forEach((b, i) => {
    const sasaran = i === 0 ? kunciPeran[0] : JAHAT.test(b) ? kunciPeran[kunciPeran.length - 1] : kunciPeran[1] ?? kunciPeran[0];
    if (!sasaran || (i > 0 && sasaran === kunciPeran[0])) return;
    const nama = kapital(b.split(/\s+/).slice(0, 3).join(' '));
    const lama = peran[sasaran];
    peran[sasaran] = [nama, i === 0 ? b : `${b}, ${lama[1]}`, lama[2]];
  });
  const namaUtamaLama = 'Raka';
  for (const [lama, [nama, petunjuk, kunci]] of Object.entries(peran)) {
    // ide cerita hanya dipakai sebagai konteks cadangan (agar guru/musuh tidak ikut menjadi "putri", dst.)
    const d = rancangKarakter(nama, petunjuk, `${dasar}-${kunci ?? slugNama(nama).slice(0, 18)}`, lama === 'raka' ? ide : '', adat);
    baru.push(d);
    peta[lama] = d.id;
  }
  for (const a of sb.adegan) {
    for (const k of a.karakter) {
      k.id = peta[k.id] ?? k.id;
      // pedang kerangka → senjata yang disebut di ide / senjata adat tokoh
      if (k.memegang === 'pedang' && (adat || disebut)) k.memegang = disebut ? senjataVarianAdat(disebut, adat) : baru.find((d) => d.id === k.id)?.senjata ?? 'pedang';
    }
    a.pembicara = peta[a.pembicara] ?? a.pembicara;
  }
  sb.karakter = sb.karakter.map((id) => peta[id] ?? id);
  // Narasi kerangka horor menyebut "Raka" → pakai nama tokoh utama yang baru.
  const utama = baru[0]?.nama;
  if (utama && utama !== namaUtamaLama) for (const a of sb.adegan) a.narasi = a.narasi.replace(/\bRaka\b/g, utama);
  return baru;
}

export function tulisLokal(ide: string, gayaDiminta: string | undefined, r: RencanaDurasi): HasilPenulis {
  const gaya = gayaDiminta && PRESET[gayaDiminta] ? gayaDiminta : tebakGenre(ide);
  if (gaya === 'horor-ringan') return tulisHororLokal(ide, gaya, r);
  const {subjek, predikat} = urai(ide);
  const topik = ide.trim().replace(/[.!?]+$/, '');
  const pred1 = predikat.split(/\s+dan\s+/i)[0];
  // Ide berupa judul/topik (tanpa kata kerja) → narasi memakai frasa "kisah <topik>".
  const s = ide.toLowerCase();
  const tempat = /gua|goa/.test(s) ? 'gua' : /hutan|bambu/.test(s) ? 'hutan-bambu' : /gunung|puncak|langit/.test(s) ? 'puncak' : 'desa';
  const horor = gaya === 'horor-ringan';
  const pedang = /pedang|senjata|pusaka|keris|kujang|tombak|mandau|badik|rencong|golok|celurit|kerambit|klewang|trisula|panah/.test(s);
  const pro = 'raka';
  const mentor = 'kakek-roh';
  const musuh = 'bandit';
  const Subjek = subjek.charAt(0).toUpperCase() + subjek.slice(1);
  const ej = entitasJudul(ide);
  const lawan = !predikat && ej.lawan ? kapital(ej.lawan) : '';
  const umum = /^(seorang|seekor|sebuah|si|sang)\s/i.test(subjek);
  const A = (x: Partial<Adegan>): Partial<Adegan> => x;
  const dasar: Partial<Adegan>[] = [
    A({narasi: `Tak ada yang menyangka... ${umum ? `${subjek} ini` : Subjek} akan mengubah takdirnya selamanya.`, latar: 'desa', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'menunduk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'kilat', partikel: 'debu', sfx: [{prompt: 'deep cinematic boom hit', pada: 0, durasi: 2, volume: 0.7}]}),
    A({narasi: `Inilah kisah ${subjek}. Hidupnya sederhana, tapi hatinya penuh mimpi.`, latar: 'desa', waktu: 'siang', karakter: [{id: pro, x: 0.55, ekspresi: 'netral', aksi: 'berjalan', masuk: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'geser', partikel: 'debu'}),
    A({narasi: `Sampai suatu hari, takdir menuntunnya ke tempat yang tak pernah ia bayangkan.`, latar: tempat === 'desa' ? 'hutan-bambu' : tempat, waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'terkejut'}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'pudar', partikel: horor ? 'kunang' : 'daun'}),
    A({narasi: predikat ? `Di sanalah ia ${pred1}.` : `Di sanalah kisah "${topik.toLowerCase()}" dimulai.`, latar: tempat, waktu: tempat === 'gua' ? 'malam' : 'senja', karakter: [{id: pro, x: 0.25, ekspresi: 'terkejut', aksi: 'terkejut', skala: 0.9}] as Adegan['karakter'], properti: pedang ? [{jenis: 'pedang-batu', x: 0.68, y: 0.84}] : [{jenis: 'cahaya-ilahi', x: 0.68, y: 0.88}], kamera: {gerak: 'zoom-in'}, transisi: 'gelap', partikel: 'cahaya', sfx: [{prompt: 'mystical shimmering magical hum', pada: 0.3, durasi: 3, volume: 0.6}]}),
    A({narasi: `"Apakah ini... jawaban dari semua doaku?"`, pembicara: pro, latar: tempat, waktu: tempat === 'gua' ? 'malam' : 'senja', karakter: [{id: pro, x: 0.45, ekspresi: 'netral', aksi: 'menunjuk', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan', kekuatan: 0.6}, transisi: 'potong', partikel: 'cahaya'}),
    A({narasi: `"Hanya hati yang tulus yang pantas menerimanya, anak muda."`, pembicara: mentor, latar: tempat, waktu: 'malam', karakter: [{id: mentor, x: 0.55, y: 0.8, ekspresi: 'senang', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], properti: [{jenis: 'cahaya-ilahi', x: 0.55, y: 0.9}], kamera: {gerak: 'zoom-out'}, transisi: 'kilat', partikel: 'energi'}),
    A({narasi: `Namun bahaya datang. ${lawan || (horor ? 'Sosok gelap' : 'Musuh')} mengincar semua yang ia sayangi.`, latar: 'desa', waktu: 'malam', karakter: [{id: musuh, x: 0.6, ekspresi: 'licik', aksi: 'menunjuk', menghadap: 'kiri'}] as Adegan['karakter'], properti: [{jenis: 'gubuk-terbakar', x: 0.2, y: 0.8}], kamera: {gerak: 'pan-kiri'}, transisi: 'gelap', partikel: 'api', sfx: [{prompt: 'village raid at night, fire crackling', pada: 0, durasi: 3, volume: 0.6}]}),
    A({narasi: `Kali ini ia tidak lari. Ia berdiri... dan melawan!`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.3, ekspresi: 'tekad', aksi: 'siaga', memegang: pedang ? 'pedang' : 'tidak', skala: 0.9}, {id: musuh, x: 0.74, ekspresi: 'terkejut', aksi: 'terkejut', menghadap: 'kiri', skala: 0.9}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'geser', partikel: 'api'}),
    A({narasi: `Satu serangan penuh keberanian... dan kegelapan pun sirna!`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.32, ekspresi: 'marah', aksi: 'menyerang', memegang: pedang ? 'pedang' : 'tidak', skala: 0.9}, {id: musuh, x: 0.78, ekspresi: 'takut', aksi: 'berlari', skala: 0.85}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'kilat', partikel: 'energi', sfx: [{prompt: 'powerful sword slash whoosh', pada: 0.3, durasi: 1.5, volume: 0.9}]}),
    A({narasi: predikat ? `Dan begitulah, ${subjek} ${predikat}. Ikuti untuk kisah selanjutnya!` : `Itulah kisah "${topik.toLowerCase()}". Ikuti untuk kisah selanjutnya!`, latar: 'puncak', waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'senang', aksi: pedang ? 'angkat-pedang' : 'bicara', memegang: pedang ? 'pedang' : 'tidak'}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'pudar', partikel: 'cahaya', durasiTambahan: 0.8}),
  ];
  const pg = pedang ? 'pedang' : 'tidak';
  const latihan: Partial<Adegan>[] = [
    A({narasi: `Sejak hari itu, ia berlatih setiap pagi, jauh sebelum matahari terbit.`, latar: 'puncak', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'tekad', aksi: 'siaga', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'salju'}),
    A({narasi: `Tangannya lecet, tubuhnya remuk... tapi tekadnya tak pernah padam.`, latar: 'puncak', waktu: 'siang', karakter: [{id: pro, x: 0.5, ekspresi: 'sakit', aksi: 'menyerang', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'guncang', kekuatan: 0.6}, transisi: 'potong', partikel: 'debu'}),
    A({narasi: `"Lagi! Kekuatan sejati lahir dari seribu kegagalan."`, pembicara: mentor, latar: 'puncak', waktu: 'siang', karakter: [{id: mentor, x: 0.55, y: 0.8, ekspresi: 'tekad', aksi: 'menunjuk', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in', kekuatan: 0.7}, transisi: 'potong', partikel: 'energi'}),
    A({narasi: `Orang-orang desa masih menertawakannya. Mereka belum tahu apa yang sedang ia pelajari.`, latar: 'desa', waktu: 'siang', karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'berjalan', masuk: 'kanan'}] as Adegan['karakter'], kamera: {gerak: 'pan-kiri'}, transisi: 'geser', partikel: 'debu'}),
    A({narasi: `Suatu malam, ia bermimpi tentang api, jeritan, dan desa yang terbakar.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'terkejut'}] as Adegan['karakter'], properti: [{jenis: 'gubuk-terbakar', x: 0.22, y: 0.8}], kamera: {gerak: 'zoom-guncang'}, transisi: 'kilat', partikel: 'api'}),
    A({narasi: `"Itu bukan mimpi biasa, anak muda. Itu pertanda."`, pembicara: mentor, latar: tempat, waktu: 'malam', karakter: [{id: mentor, x: 0.55, y: 0.8, ekspresi: 'sedih', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'cahaya'}),
    A({narasi: `Ujian pertamanya datang: menembus hutan bambu di tengah malam tanpa obor.`, latar: 'hutan-bambu', waktu: 'malam', karakter: [{id: pro, x: 0.45, ekspresi: 'tekad', aksi: 'berjalan', masuk: 'kiri', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'gelap', partikel: 'kunang'}),
    A({narasi: `Bayangan bergerak cepat. Satu langkah salah, nyawanya jadi taruhannya.`, latar: 'hutan-bambu', waktu: 'malam', karakter: [{id: pro, x: 0.5, ekspresi: 'terkejut', aksi: 'siaga', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'kilat', partikel: 'daun', sfx: [{prompt: 'fast whoosh in bamboo forest, tense', pada: 0.3, durasi: 2, volume: 0.8}]}),
    A({narasi: `Ia berhasil keluar. Untuk pertama kalinya, ia percaya pada dirinya sendiri.`, latar: 'puncak', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'senang', aksi: pedang ? 'angkat-pedang' : 'bicara', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'pudar', partikel: 'cahaya'}),
    A({narasi: `Namun kabar buruk datang jauh lebih cepat dari dugaannya.`, latar: 'desa', waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'terkejut', aksi: 'terkejut'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'potong', partikel: 'debu'}),
  ];
  const klimaks: Partial<Adegan>[] = [
    A({narasi: `Tapi musuh belum menyerah. Ia kembali... dengan pasukan yang jauh lebih besar.`, latar: 'desa', waktu: 'malam', karakter: [{id: musuh, x: 0.55, ekspresi: 'marah', aksi: 'menunjuk', menghadap: 'kiri'}] as Adegan['karakter'], properti: [{jenis: 'api-unggun', x: 0.2, y: 0.85}], kamera: {gerak: 'pan-kiri'}, transisi: 'gelap', partikel: 'api'}),
    A({narasi: `"Kau pikir satu bocah bisa menghentikan kami?"`, pembicara: musuh, latar: 'desa', waktu: 'malam', karakter: [{id: musuh, x: 0.55, ekspresi: 'licik', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'potong', partikel: 'api'}),
    A({narasi: `"Aku bukan bocah yang dulu lagi."`, pembicara: pro, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.45, ekspresi: 'tekad', aksi: 'siaga', memegang: pg, bicara: true}] as Adegan['karakter'], kamera: {gerak: 'zoom-in', kekuatan: 1.2}, transisi: 'potong', partikel: 'energi'}),
    A({narasi: `Kali ini ia bertarung bukan untuk dirinya... tapi untuk semua orang yang ia cintai.`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.3, ekspresi: 'marah', aksi: 'menyerang', memegang: pg, skala: 0.9}, {id: musuh, x: 0.75, ekspresi: 'marah', aksi: 'siaga', menghadap: 'kiri', skala: 0.9}] as Adegan['karakter'], kamera: {gerak: 'zoom-guncang'}, transisi: 'kilat', partikel: 'energi', sfx: [{prompt: 'epic clash of swords with impact', pada: 0.4, durasi: 2, volume: 0.9}]}),
    A({narasi: `Seluruh desa menyaksikan... dan untuk pertama kalinya, mereka bersorak untuknya.`, latar: 'desa', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'senang', aksi: pedang ? 'angkat-pedang' : 'bicara', memegang: pg}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'pudar', partikel: 'cahaya'}),
  ];
  const adegan = perpanjang(dasar, [{sebelum: 6, bank: latihan}, {sebelum: dasar.length - 1, bank: klimaks}], r);
  const judul = predikat ? Subjek.split(' ').slice(0, 5).join(' ') : kapital(topik.split(/\s+/).slice(0, 6).join(' '));
  const sb = normalisasi({...storyboardKosong(judul, ide, gaya), adegan: adegan as Adegan[], karakter: [pro, mentor, musuh], thumbnail: {adegan: Math.max(0, adegan.indexOf(dasar[8])), teks: judul}});
  const desainBaru = tokohKhusus(sb, ide, {
    [pro]: [kapital(subjek.replace(/^(seorang|seekor|sebuah|si|sang)\s+/i, '')).slice(0, 40) || 'Tokoh Utama', subjek, 'utama'],
    [mentor]: ['Roh Guru', 'roh arwah kakek guru sakti', 'guru'],
    [musuh]: lawan ? [lawan.slice(0, 40), `${ej.lawan}, musuh`, 'musuh'] : ['Sang Musuh', 'penjahat musuh', 'musuh'],
  });
  return {storyboard: sb, naskah: naskahDariStoryboard(sb), desainBaru, sumber: 'lokal'};
}

export function naskahDariStoryboard(sb: Storyboard): string {
  const baris = sb.adegan.map((a, i) => `${i + 1}. ${a.pembicara !== 'narator' ? `**${a.pembicara.toUpperCase()}:** ` : ''}${a.narasi}`);
  return `# ${sb.judul}\n\n**Ide:** ${sb.ide}\n**Gaya:** ${PRESET[sb.gaya]?.nama ?? sb.gaya} · 9:16\n\n## Naskah narasi\n\n${baris.join('\n')}\n`;
}

export async function tulisCerita(ide: string, gaya: string | undefined, pustaka: DesainKarakter[], log: (s: string) => void, durasi = 60): Promise<HasilPenulis> {
  const r = rencanaDurasi(durasi);
  ide = betulkanEjaan(ide) || ide;
  const mesin = urutanMesin();
  for (const m of mesin) {
    try {
      log(`${namaAI(m)} sedang menulis naskah & storyboard (target ±${fmtDurasi(r.detik)}, ${r.adeganMin}–${r.adeganMaks} adegan)...`);
      return await denganMesin(m, () => tulisDenganClaude(ide, gaya, pustaka, r, log));
    } catch (e) {
      logError(`penulis ${m}`, e);
      log(`${namaAI(m)} tidak bisa dipakai (${e instanceof Error ? e.message : e}).`);
    }
  }
  log(mesin.length ? 'Semua AI gagal → memakai penulis lokal (kerangka cerita).' : 'Belum ada AI → memakai penulis lokal (kerangka cerita). Isi GEMINI_API_KEY (gratis) di .env agar AI yang menulis.');
  const h = tulisLokal(ide, gaya, r);
  const n = h.storyboard.adegan.reduce((x, a) => x + a.narasi.length, 0);
  log(`Penulis lokal: ${h.storyboard.adegan.length} adegan, ${n} karakter narasi (±${Math.round(n / KARAKTER_PER_DETIK)} detik).`);
  if (n < r.karakterMin * 0.85)
    log(`Catatan: penulis lokal hanya sanggup ±${Math.round(n / KARAKTER_PER_DETIK)} detik, belum ${fmtDurasi(r.detik)}. Isi ANTHROPIC_API_KEY di .env agar Claude menulis cerita sepanjang target, atau tambah adegan sendiri di timeline.`);
  return h;
}
