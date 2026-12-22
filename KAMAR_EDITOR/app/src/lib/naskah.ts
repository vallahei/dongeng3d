// Penulis Naskah (sisi Node): simpan/baca naskah, tulis dengan Claude atau penulis lokal,
// sesuaikan durasi, lalu ubah naskah menjadi storyboard Kamar Editor (arahan visual).
import {aksiIbadah} from '../shared/kisah';
import {ALAT} from '../shared/alat';
import {KENDARAAN_ID} from '../shared/tipe';
import fs from 'node:fs';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import {CACHE, PUSTAKA, ROOT, bacaJson, pastikan, slug, tulisJson} from './jalur';
import {logError} from './log';
import {adaAI, denganMesin, mesinAI, namaAI, tanyaAI, urutanMesin, type PesanAI} from './ai';
import {ambilJson, tebakGenre, tulisLokal} from './penulis';
import {daftarDesainPustaka} from './proyek';
import {ejaan, tokohIslamDalam, tokohIslamDisebut} from '../shared/tokohIslam';
import {ATURAN_EJAAN, betulkanEjaan, jarak1} from '../shared/ejaan';
import {ID_TOKOH_DIGANTI} from '../shared/storyboard';
import {PRESET} from '../shared/preset';
import {GAYA_MUSIK, MUSIK_PER_ID} from '../shared/musik';
import {SKEMA_DESAIN, latarDariTeks, rancangKarakter, senjataVarianAdat} from '../shared/desainOtomatis';
import {keadaanBerikut, latarAwal, latarZaman} from '../shared/suasana';
import {dudukOtomatis, pilihFiguran} from '../shared/figuran';
import {terapkanDeskripsi} from '../shared/busana';
import {EMOSI, bacaEmosi, infoEmosi, tebakEmosiBaris} from '../shared/emosi';
import {emosiHook, jenisHook, pasangHook} from '../shared/hook';
import {SENJATA, daftarSenjataTeks, senjataDisebut, tebakAdat} from '../shared/senjata';
import {normalisasi, storyboardKosong} from '../shared/storyboard';
import {AKSI, CUACA, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PERAN_FIGURAN, PROPERTI, TRANSISI, WAKTU} from '../shared/tipe';
import type {Adegan, Aksi, Cuaca, DesainKarakter, Ekspresi, GerakKamera, JenisLatar, JenisProperti, KarakterDiAdegan, Partikel, SfxAdegan, Storyboard, Transisi, Waktu} from '../shared/tipe';
import {ATURAN_ISLAM, KALIMAT_NON_ISLAM, temaIslami} from '../shared/sudutIslam';
import {QARI, QARI_BAWAAN, SURAH} from '../shared/quran';
import {ambilAyat} from './quran';
import {
  DURASI_MIN,
  KARAKTER_PER_DETIK,
  estimasiNaskah,
  fmtDurasi,
  idBaris,
  naskahKeMarkdown,
  rencanaDurasi,
  slugTokoh,
  type BarisNaskah,
  type Naskah,
  type RencanaDurasi,
  type TokohNaskah,
} from '../shared/naskah';

export const FOLDER_NASKAH = path.join(ROOT, 'naskah');
type Log = (pesan: string, jenis?: 'info' | 'ok' | 'peringatan' | 'error' | 'progres') => void;

// ───────────────────────── Penyimpanan ─────────────────────────
function fileNaskah(id: string, ext = 'json'): string {
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(id)) throw Object.assign(new Error('Id naskah tidak valid'), {status: 400});
  return path.join(FOLDER_NASKAH, `${id}.${ext}`);
}

export function adaNaskah(id: string): boolean {
  try {
    return fs.existsSync(fileNaskah(id));
  } catch {
    return false;
  }
}

export function idNaskahBaru(judul: string): string {
  const dasar = slug(judul || 'naskah').slice(0, 40) || 'naskah';
  let id = dasar;
  for (let i = 2; adaNaskah(id); i++) id = `${dasar}-${i}`;
  return id;
}

export function daftarNaskah() {
  if (!fs.existsSync(FOLDER_NASKAH)) return [];
  return fs
    .readdirSync(FOLDER_NASKAH)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const n = bacaJson<Naskah | null>(path.join(FOLDER_NASKAH, f), null);
      if (!n) return null;
      const e = estimasiNaskah(n);
      return {id: n.id, judul: n.judul, durasi: n.durasi, detik: Math.round(e.detik), baris: n.baris.length, sumber: n.sumber, diubah: n.diubah, proyek: n.proyek};
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.diubah.localeCompare(a.diubah));
}

export function bacaNaskah(id: string): Naskah {
  const f = fileNaskah(id);
  if (!fs.existsSync(f)) throw Object.assign(new Error('Naskah tidak ditemukan'), {status: 404});
  return normalisasiNaskah(bacaJson<Naskah>(f));
}

export function simpanNaskah(n: Naskah): Naskah {
  const rapi = normalisasiNaskah({...n, diubah: new Date().toISOString()});
  tulisJson(fileNaskah(rapi.id), rapi);
  fs.writeFileSync(fileNaskah(rapi.id, 'md'), naskahKeMarkdown(rapi));
  return rapi;
}

/** Naskah tidak benar-benar dihapus: dipindah ke cache/naskah-terhapus (bisa dikembalikan manual). */
export function hapusNaskah(id: string) {
  const sampah = pastikan(path.join(CACHE, 'naskah-terhapus'));
  for (const ext of ['json', 'md']) {
    const f = fileNaskah(id, ext);
    if (fs.existsSync(f)) fs.renameSync(f, path.join(sampah, `${id}-${Date.now()}.${ext}`));
  }
}

/** Pastikan naskah proyek ada di folder naskah/ (dipakai sebelum video dihapus). Mengembalikan id naskah. */
export function amankanNaskahProyek(nama: string, sb: Storyboard): string {
  const ada = daftarNaskah().find((x) => x.proyek === nama);
  if (ada) return ada.id;
  const n = simpanNaskah(
    normalisasiNaskah({
      judul: sb.judul,
      ide: sb.ide,
      gaya: sb.gaya,
      durasi: Math.round(sb.adegan.reduce((t, a) => t + a.narasi.length, 0) / KARAKTER_PER_DETIK) || 60,
      tokoh: sb.karakter.map((id) => {
        const d = bacaJson<DesainKarakter | null>(path.join(PUSTAKA, 'karakter', `${id}.json`), null);
        return {id, nama: d?.nama ?? id, deskripsi: d?.deskripsi};
      }),
      baris: storyboardKeBaris(sb),
      sumber: 'manual',
      proyek: nama,
    }),
  );
  return n.id;
}

const tanpaKutip = (t: string) => t.trim().replace(/^["“”']+|["“”']+$/g, '').trim();

function rapikanRiset(r: unknown): Naskah['riset'] {
  if (!r || typeof r !== 'object') return undefined;
  const x = r as NonNullable<Naskah['riset']>;
  const sumber = (Array.isArray(x.sumber) ? x.sumber : [])
    .filter((s) => s && typeof s.url === 'string' && /^https?:\/\//.test(s.url))
    .map((s) => ({judul: String(s.judul || s.url).slice(0, 160), url: s.url}))
    .slice(0, 10);
  return {mesin: x.mesin === 'wikipedia' || x.mesin === 'gemini-web' ? x.mesin : 'claude-web', tema: x.tema || undefined, jenis: x.jenis || undefined, judul: String(x.judul ?? ''), ringkasan: String(x.ringkasan ?? ''), sumber};
}

/** "gamelan-jawa" / "Gamelan Jawa" / "gamelan jawa" → id gaya musik yang dikenal. */
function rapikanAyatBaris(v: unknown): BarisNaskah['ayat'] {
  if (!v || typeof v !== 'object') return undefined;
  const a = v as {surah?: unknown; ayat?: unknown; arab?: unknown; terjemah?: unknown};
  const surah = Math.round(Number(a.surah));
  const s = SURAH[surah - 1];
  const ayat = Math.round(Number(a.ayat));
  if (!s || !(ayat >= 1 && ayat <= s.ayat)) return undefined;
  return {surah, ayat, arab: typeof a.arab === 'string' ? a.arab.slice(0, 4000) : undefined, terjemah: typeof a.terjemah === 'string' ? a.terjemah.slice(0, 4000) : undefined};
}

function cariMusik(m?: unknown): string | undefined {
  const t = (m ?? '').toString().trim().toLowerCase();
  if (!t) return undefined;
  if (MUSIK_PER_ID[t]) return t;
  const g = GAYA_MUSIK.find((x) => x.nama.toLowerCase() === t || x.id === t.replace(/\s+/g, '-'));
  return g?.id;
}

export function normalisasiNaskah(input: Partial<Naskah>): Naskah {
  const kini = new Date().toISOString();
  const tokoh: TokohNaskah[] = [];
  for (const t of input.tokoh ?? []) {
    if (!t || !(t.nama || t.id)) continue;
    const idMentah = slugTokoh(t.id || t.nama);
    const id = ID_TOKOH_DIGANTI[idMentah] ?? idMentah;
    if (id === 'narator' || tokoh.some((x) => x.id === id)) continue;
    tokoh.push({id, nama: (t.nama || t.id).toString().trim(), peran: t.peran?.toString().trim() || undefined, deskripsi: t.deskripsi?.toString().trim() || undefined, suara: t.suara?.toString().trim().slice(0, 120) || undefined});
  }
  const ids = new Set<string>();
  const baris: BarisNaskah[] = [];
  for (const b of input.baris ?? []) {
    if (!b || typeof b.teks !== 'string') continue;
    let id = (b.id ?? '').toString() || idBaris();
    while (ids.has(id)) id = idBaris();
    ids.add(id);
    let pembicara = (b.pembicara ?? 'narator').toString().trim() || 'narator';
    pembicara = ID_TOKOH_DIGANTI[pembicara] ?? pembicara;
    if (/^(narator|narasi|narrator)$/i.test(pembicara)) pembicara = 'narator';
    if (pembicara !== 'narator') {
      const cocok = tokoh.find((t) => t.id === pembicara || t.id === slugTokoh(pembicara) || t.nama.toLowerCase() === pembicara.toLowerCase());
      if (cocok) pembicara = cocok.id;
      else {
        const baru = {id: slugTokoh(pembicara), nama: pembicara.charAt(0).toUpperCase() + pembicara.slice(1)};
        tokoh.push(baru);
        pembicara = baru.id;
      }
    }
    baris.push({
      id,
      pembicara,
      teks: pembicara === 'narator' ? b.teks.trim() : tanpaKutip(b.teks),
      catatan: b.catatan?.toString().trim() || undefined,
      emosi: b.emosi?.toString().trim().slice(0, 40) || undefined,
      visual: b.visual && typeof b.visual === 'object' ? b.visual : undefined,
      ayat: rapikanAyatBaris(b.ayat),
    });
  }
  const judul = (input.judul ?? '').toString().trim() || 'Naskah Tanpa Judul';
  return {
    versi: 1,
    id: input.id && /^[a-z0-9][a-z0-9-]{0,80}$/.test(input.id) ? input.id : idNaskahBaru(judul),
    judul,
    ide: (input.ide ?? '').toString().trim(),
    gaya: input.gaya && PRESET[input.gaya] ? input.gaya : tebakGenre(`${input.ide ?? ''} ${judul}`),
    durasi: rencanaDurasi(Number(input.durasi) || 60).detik,
    nada: input.nada?.toString().trim() || undefined,
    hook: input.hook?.toString().replace(/["“”]/g, '').trim().slice(0, 90) || undefined,
    musik: cariMusik(input.musik),
    qari: typeof input.qari === 'string' && QARI.some((q) => q.id === input.qari) ? input.qari : undefined,
    tokoh,
    baris,
    sumber: input.sumber === 'claude' || input.sumber === 'gemini' || input.sumber === 'gratis' || input.sumber === 'lokal' ? input.sumber : 'manual',
    dibuat: input.dibuat || kini,
    diubah: input.diubah || kini,
    proyek: input.proyek || undefined,
    riset: rapikanRiset(input.riset),
    peringatan: input.peringatan?.toString().trim().slice(0, 400) || undefined,
  };
}

// ───────────────────────── Claude ─────────────────────────
export const adaClaude = () => Boolean((process.env.ANTHROPIC_API_KEY ?? '').trim());
export {adaAI, namaAI};

export async function tanyaClaude(system: string, messages: Anthropic.MessageParam[]): Promise<Anthropic.Message> {
  const client = new Anthropic();
  const stream = client.messages.stream({
    model: process.env.KAMAR_MODEL_CLAUDE || 'claude-opus-5-5',
    max_tokens: 64000,
    thinking: {type: 'adaptive'},
    output_config: {effort: 'medium'},
    system,
    messages,
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('Claude menolak permintaan ini. Coba ubah ide atau isi naskahnya.');
  return msg;
}

export const teksBalasan = (m: Anthropic.Message) => m.content.map((b) => (b.type === 'text' ? b.text : '')).join('');

export const DUNIA_VISUAL = `Dunia visual Kamar Editor (animasi 2D, karakter bersendi) TERBATAS pada:
- Latar: desa, gua, hutan-bambu, hutan-tropis, puncak (di atas awan), pegunungan (lembah/gunung berapi), istana, pantai, sungai (air terjun), sawah, padang (medan perang), candi, kota, pasar, rumah (dalam ruangan), kuburan, gurun, salju, kota-arab (Makkah/Madinah kuno: rumah tanah liat, kurma, sumur), kabah (Ka'bah di lembah Makkah), istana-arab (balairung raja Arab penyembah berhala), perkemahan (tenda-tenda, api unggun, orang duduk di depan kemah), kemah-gurun (kemah bulu hitam kafilah/Badui, unta, api unggun), langit (di atas awan — untuk adegan terbang: burung, karpet terbang, kuda bersayap), negeri-saba (negeri Saba/Yaman kuno: bendungan Ma'rib, kebun bertingkat, rumah menara), istana-saba (istana Ratu Balqis: singgasana zamrud hijau bertabur berlian), laut (laut lepas/tengah samudra, gelombang tinggi saat badai), istana-kaca (istana Nabi Sulaiman berlantai kaca, di bawahnya sungai & ikan — Balqis menyangka air), masjid-jauh (masjid tampak dari kejauhan di atas bukit), masjid-dekat (halaman/depan masjid: gerbang, kubah, menara, tempat wudu, beduk), masjid-dalam (ruang salat di dalam masjid: mihrab, mimbar, karpet bershaf — untuk salat berjamaah, mengaji, iktikaf). Waktu: pagi, siang, sore, senja, malam. Cuaca: cerah, terik, berawan, mendung, gerimis, hujan, badai (petir), kabut — sebutkan di catatan bila penting.
- Properti: pedang tertancap di batu, pedang tergeletak, api unggun, gubuk terbakar, cahaya ilahi/ajaib, singgasana, singgasana Ratu Balqis (zamrud & berlian), lapak, berhala (batu/emas/kayu/deretan berhala), berhala berkalung kapak, berhala hancur, puing berhala, kobaran api besar berasap tebal, pelontar (manjaniq), ikan paus raksasa (paus), pohon kurma.
- Aksi khusus: memalu (menukang dengan palu di tangan, mis. merakit bahtera), terikat (tubuh terikat tali), berdoa (menengadahkan tangan), melempar (melempar kayu ke api), dilontarkan (dilempar pelontar ke api), tercebur (melompat dari kapal lalu setengah badan di air; bila ada paus, ditelan); sholat (gerakan sholat lengkap di atas sajadah: takbir, sedekap, rukuk, i'tidal, sujud, duduk, tasyahud, salam); mengaji (bersila membaca mushaf di atas rehal); bertasbih (bersila berzikir memutar tasbih); menyerang + memegang kapak = menghancurkan berhala.
- Kisah para nabi (zaman Arab kuno): busana gamis, bisht (jubah luar berlis emas), abaya, imamah/sorban, keffiyeh dengan igal, cadar, sorban raja bertahta permata; pedang Arab (saif) di pinggang, khanjar, tombak. WAJAH NABI & RASUL TIDAK DIGAMBAR — tubuhnya tampil, wajahnya ditutup sinar bertuliskan نبي (deskripsi: "wajah ditutup sinar bertuliskan نبي"). MALAIKAT tampil sebagai cahaya terang tanpa wujud (deskripsi: "tampil sebagai cahaya"). Suara mereka tetap terdengar. Tokoh lain (raja penyembah berhala, pembesar Quraisy, sahabat, warga) digambar biasa.
- Zaman bebas: kerajaan, dongeng, maupun modern. Profesi modern punya seragam sendiri (polisi, TNI, satpam, pemadam, dokter, perawat, guru, murid, PNS, karyawan kantoran, direktur, kuli bangunan, montir, petani, nelayan, pedagang, koki, ojol, sopir, pilot, astronot, wartawan, programmer, dll.).
- Kendaraan yang bisa dinaiki: ${KENDARAAN_ID.join(', ')}. Tulis "naik/mengendarai/menunggangi …" agar tokoh tampak menaikinya.
- Alat kerja yang bisa dipegang: ${ALAT.map((a) => a.id).join(', ')}.
- Figuran (warga, pengawal, dayang, pasukan, pedagang, penonton) muncul otomatis bila disebut.
- Ekspresi tokoh: ${EKSPRESI.join(', ')}. Gerakan: ${AKSI.join(', ')}.
- Efek partikel: ${PARTIKEL.filter((p) => p !== 'tidak-ada').join(', ')}.
Tulis cerita yang adegannya bisa digambarkan dengan unsur-unsur itu (hindari monster raksasa & adegan ratusan orang yang harus terlihat satu per satu).`;

function aturanDurasi(r: RencanaDurasi): string {
  const panjang = r.detik > 75;
  return `TARGET DURASI: ±${fmtDurasi(r.detik)}. Durasi video = panjang teks yang diucapkan TTS (±${KARAKTER_PER_DETIK} karakter per detik), jadi panjang naskah WAJIB tepat:
- Jumlah baris (= adegan): ${r.adeganMin}–${r.adeganMaks}.
- Total karakter seluruh "teks" (narasi + dialog): ${r.karakterMin}–${r.karakterMaks}. Hitung sebelum menjawab.
- Satu baris = satu momen visual, 1–2 kalimat (±40–90 karakter).
- Baris 1 adalah HOOK 3 detik pertama (maks ±12 kata): HARUS membuat penonton berhenti menggulir. Pakai salah satu teknik: pertanyaan yang mengusik ("Kenapa tak ada yang berani membuka pintu itu?"), pernyataan mengejutkan, cuplikan momen paling menegangkan dari klimaks (mulai dari tengah aksi), rahasia/larangan ("Jangan pernah…"), atau taruhan nyawa/waktu. JANGAN dibuka dengan "Pada zaman dahulu", "Alkisah", "Halo", atau perkenalan. Jawaban hook baru terungkap di akhir.
- Baris terakhir: penutup + ajakan mengikuti.${
    panjang
      ? `
- Alur: hook (±5%) → pengenalan tokoh & dunia (±15%) → masalah (±15%) → konflik bertingkat, minimal 2 rintangan yang makin berat (±35%) → klimaks (±15%) → penyelesaian + kail episode berikutnya (±15%).
- Taruh kejutan kecil / mini-cliffhanger kira-kira tiap 30 detik. Variasikan latar & waktu antarbagian, seimbangkan narasi dan dialog.`
      : ''
  }`;
}

const ATURAN_TTS = `Aturan teks (dibacakan ElevenLabs TTS bahasa Indonesia):
- Kalimat pendek, mudah diucapkan, tanpa emoji, tanpa simbol, tanpa singkatan; tulis angka dengan huruf.
- Pakai "..." untuk jeda dramatis dan "!" untuk penekanan (jangan berlebihan).
- Dialog tokoh ditulis sebagai baris tersendiri dengan "pembicara" = id tokoh, TANPA tanda kutip dan tanpa nama di depan.
- "catatan" = arahan sutradara singkat yang TIDAK diucapkan: tempat · waktu · cuaca (bila tidak cerah) · siapa terlihat & apa yang dilakukan (mis. "gua · malam · Raka terkejut melihat pedang bercahaya", "desa · sore · hujan · Sari berlari pulang").`;

function bentukJson(): string {
  return `Balas HANYA dengan satu objek JSON (tanpa teks lain):
{
  "judul": string (maks 6 kata, memancing klik),
  "gaya": salah satu ${JSON.stringify(Object.keys(PRESET))},
  "hook": teks layar besar di 3 detik pertama, maks 7 kata, memancing penasaran (boleh berbeda dari baris 1, mis. "DIA TIDAK PERNAH PULANG LAGI"),
  "musik": salah satu id musik pengiring yang paling cocok dengan suasana & budaya cerita: ${GAYA_MUSIK.map((g) => g.id).join(', ')},
  "tokoh": [{"id": kebab-case, "nama": string, "peran": string singkat yang menyebut profesi/kedudukan (mis. "polisi lalu lintas", "dokter puskesmas", "raja Majapahit", "nelayan tua"), "deskripsi": "Pakaian: … WAJIB sesuai peran & zaman cerita (warna & jenis: seragam polisi/loreng TNI/jas putih dokter/kemeja & dasi/rompi oranye & helm proyek/kaos/jaket/batik/jubah/kebaya/beskap/zirah/sarung…). Aksesoris: … (topi dinas/baret/helm/caping/kacamata/stetoskop/kalung/mahkota/blangkon/peci/sorban/imamah/keffiyeh/cadar/selendang/senjata adat/pedang di pinggang/alat kerja…). Ciri: usia, rambut (pendek/cepak/gondrong/keriting/ikal/kuncir/kepang dua/sanggul), jenggot (tipis/pendek/lebat/runcing/panjang), kumis (tipis/tebal/melintang). Nabi/rasul: tulis \"wajah ditutup sinar bertuliskan نبي\". Malaikat: tulis \"tampil sebagai cahaya\".", "suara": "gambaran suara: berat/lembut/serak/tegas/ceria, muda/tua, laki-laki/perempuan"}],
  "baris": [{"pembicara": "narator" | id tokoh, "teks": string, "catatan": string, "emosi": salah satu ${JSON.stringify(Object.keys(EMOSI))} atau "" bila biasa}]
}
Isi "emosi" pada SETIAP baris yang punya rasa (dialog marah, bisikan, tangisan, ketakutan, tawa, narasi mencekam/misterius) — termasuk baris hook. Emosi mengatur nada suara ElevenLabs & ekspresi wajah tokoh.`;
}

/** Daftar pustaka untuk prompt AI. Ratusan tokoh sejarah Islam (islam-*) hanya dicantumkan bila disebut di cerita. */
function daftarPustaka(pustaka: DesainKarakter[], teks = ''): string {
  const disebut = new Set(tokohIslamDalam(teks).map((t) => t.id));
  return pustaka
    .filter((d) => !d.id.startsWith('islam-') || disebut.has(d.id))
    .map((d) => `- ${d.id}: ${d.nama} — ${d.deskripsi ?? ''}`).join('\n');
}

export interface OpsiTulisNaskah {
  ide: string;
  gaya?: string;
  durasi?: number;
  nada?: string;
  tokoh?: string; // permintaan bebas: "Raka dan neneknya", dst.
  catatan?: string; // keinginan tambahan
  bahan?: string; // bahan riset (Cari Inspirasi): diceritakan ulang, bukan disalin
  judulTetap?: string; // judul pengguna yang harus dipakai apa adanya
}

function hasilKeNaskah(j: Partial<Naskah> & {baris?: Array<Partial<BarisNaskah>>}, o: OpsiTulisNaskah, r: RencanaDurasi, sumber: Naskah['sumber']): Naskah {
  return normalisasiNaskah({
    judul: j.judul || o.ide.slice(0, 50),
    ide: o.ide,
    gaya: o.gaya || j.gaya,
    durasi: r.detik,
    nada: o.nada,
    hook: j.hook,
    musik: j.musik,
    tokoh: j.tokoh,
    baris: (j.baris ?? []) as BarisNaskah[],
    sumber,
  });
}

// ───────────────────────── Setia pada judul ─────────────────────────
const KATA_SAMBUNG = new Set('yang dan di ke dari si sang para kisah cerita tentang sebuah seorang seekor sebuah dengan untuk pada dalam oleh atau ini itu adalah akan bagi tak tidak jadi menjadi saat ketika hari kala dulu nan nya pun lah kah juga the of and a'.split(' '));
/** Kata isi dari judul (tanpa kata sambung): "Kucing yang Takut Hujan" → kucing, takut, hujan. */
export function kataJudul(judul: string): string[] {
  return [...new Set(ejaan(judul).trim().split(' ').filter((k) => k.length >= 3 && !KATA_SAMBUNG.has(k) && !/^\d+$/.test(k)))];
}
/** Bagian kata judul yang benar-benar muncul di naskah (0..1). */
export function kesetiaanJudul(judul: string, teks: string): {skor: number; hilang: string[]} {
  const kata = kataJudul(betulkanEjaan(judul));
  if (!kata.length) return {skor: 1, hilang: []};
  const isi = ejaan(teks);
  const kataIsi = new Set(isi.trim().split(' '));
  // ada bila muncul utuh/berimbuhan, atau beda 1 huruf (salah ketik) pada kata panjang
  const ada = (k: string) => isi.includes(k.length > 5 ? k.slice(0, -1) : k) || (k.length >= 5 && [...kataIsi].some((w) => w.length >= 4 && jarak1(k, w)));
  const hilang = kata.filter((k) => !ada(k));
  return {skor: (kata.length - hilang.length) / kata.length, hilang};
}
const teksNaskahJ = (j: {judul?: string; hook?: string; baris?: Array<{teks?: string}>}) => [j.hook ?? '', ...(j.baris ?? []).map((b) => b.teks ?? '')].join(' ');

const ATURAN_JUDUL = `ATURAN PALING PENTING — SETIA PADA JUDUL/IDE PENGGUNA:
- Cerita HARUS persis tentang judul/ide yang diketik pengguna. Jangan mengganti tokoh, tempat, peristiwa, atau tema dengan yang lain.
- Bila judul menyebut kisah yang sudah dikenal (kisah nabi, sejarah Islam, sejarah Indonesia/dunia, legenda, cerita rakyat, dongeng, fabel, asal-usul), ceritakan ULANG kisah ASLI itu dengan setia: tokoh-tokoh aslinya (nama persis), tempat aslinya, urutan peristiwa penting, dan akhir yang sebenarnya. Jangan mengarang alur lain, jangan menambah tokoh fiktif utama, jangan menukar akhir ceritanya.
- Bila judul adalah cerita baru, setiap unsur di judul (tokoh, hewan, benda, tempat, sifat, peristiwa) wajib menjadi inti cerita — bukan sekadar disebut sekali.
- Tokoh utama dalam judul harus disebut namanya di baris-baris awal, dan hook harus langsung tentang judul.
- "judul" di JSON = judul yang diketik pengguna, tanpa diubah.`;

const totalTeks = (j: {baris?: Array<{teks?: string}>}) => (j.baris ?? []).reduce((n, b) => n + (b.teks ?? '').length, 0);

/** Minta AI (Gemini/Claude), lalu minta perbaikan bila panjangnya meleset jauh dari target. */
async function claudeSampaiPas(system: string, pesan: string, r: RencanaDurasi, log: Log): Promise<Partial<Naskah> & {baris?: Array<Partial<BarisNaskah>>}> {
  const messages: PesanAI[] = [{role: 'user', content: pesan}];
  const nama = namaAI();
  let j: (Partial<Naskah> & {baris?: Array<Partial<BarisNaskah>>}) | null = null;
  for (let coba = 1; coba <= 3; coba++) {
    const balasan = await tanyaAI(system, messages, {json: true});
    j = ambilJson(balasan) as Partial<Naskah> & {baris?: Array<Partial<BarisNaskah>>};
    const n = totalTeks(j);
    const nb = j.baris?.length ?? 0;
    const kurang = n < r.karakterMin * 0.92;
    const lebih = n > r.karakterMaks * 1.08;
    log(`${nama}: ${nb} baris, ${n} karakter (±${fmtDurasi(n / KARAKTER_PER_DETIK)}).`);
    if ((!kurang && !lebih) || coba === 3) break;
    log(kurang ? `Masih terlalu pendek → meminta ${nama} mengembangkan cerita…` : `Terlalu panjang → meminta ${nama} merampingkan…`, 'peringatan');
    messages.push({role: 'assistant', content: balasan});
    messages.push({
      role: 'user',
      content: kurang
        ? `Total teksmu baru ${n} karakter dalam ${nb} baris, padahal target ${r.karakterMin}–${r.karakterMaks} karakter (${r.adeganMin}–${r.adeganMaks} baris, ±${fmtDurasi(r.detik)}). Kembangkan — tambah rintangan, dialog, kejutan, dan detail emosi — lalu balas lagi dengan SATU objek JSON lengkap.`
        : `Total teksmu ${n} karakter dalam ${nb} baris, melebihi target ${r.karakterMin}–${r.karakterMaks} karakter (±${fmtDurasi(r.detik)}). Ringkas — gabungkan atau buang adegan yang kurang penting, pertahankan hook, klimaks, dan penutup — lalu balas lagi dengan SATU objek JSON lengkap.`,
    });
  }
  if (!j) throw new Error(`Balasan ${nama} kosong`);
  return j;
}

export async function tulisDenganClaude(o: OpsiTulisNaskah, r: RencanaDurasi, log: Log): Promise<Naskah> {
  const pustaka = daftarDesainPustaka();
  const system = `Kamu adalah penulis naskah video cerita vertikal (TikTok/Reels/Shorts) berbahasa Indonesia untuk aplikasi "Kamar Editor".
Naskahmu akan diubah otomatis menjadi video animasi: setiap baris menjadi satu adegan bersuara (ElevenLabs) dengan subtitle.

${aturanDurasi(r)}

${ATURAN_TTS}

${DUNIA_VISUAL}

${ATURAN_JUDUL}

${ATURAN_EJAAN}
${temaIslami(o.ide, o.catatan, o.tokoh) ? `\n${ATURAN_ISLAM}\n- Bila bahan/rujukan memuat versi Alkitab, Tanakh, atau agama lain, ABAIKAN bagian itu.\n` : ''}
Tokoh: maksimal 4. Pakai ulang tokoh pustaka bila cocok (pakai id-nya persis) supaya tampilannya konsisten antar video:
${daftarPustaka(pustaka, [o.ide, o.tokoh, o.catatan, o.bahan].join(' '))}
Tokoh baru boleh dibuat (id kebab-case baru + deskripsi penampilan).

${bentukJson()}`;
  const pesan = [
    `Ide cerita: ${o.ide}`,
    o.ide.trim().split(/\s+/).length <= 12
      ? `Ide di atas adalah JUDUL. Tulis cerita yang PERSIS tentang "${o.ide}" — bila itu kisah yang dikenal, ceritakan kisah aslinya dengan setia (tokoh, tempat & peristiwa asli); bila cerita baru, semua unsur judul menjadi inti cerita. Tentukan tokoh (beserta profesi/kedudukan & pakaiannya), tempat, konflik, dan akhir.`
      : 'Ikuti ide di atas dengan setia: semua tokoh, tempat & peristiwa yang disebut harus ada di cerita.',
    `Target durasi: ±${fmtDurasi(r.detik)} (${r.karakterMin}–${r.karakterMaks} karakter, ${r.adeganMin}–${r.adeganMaks} baris).`,
    o.gaya && PRESET[o.gaya] ? `Gaya: ${PRESET[o.gaya].nama} (${o.gaya}).` : 'Gaya: pilih yang paling cocok.',
    o.nada ? `Nada cerita: ${o.nada}.` : '',
    o.tokoh ? `Tokoh yang diinginkan: ${o.tokoh}.` : '',
    o.catatan ? `Permintaan tambahan: ${o.catatan}` : '',
    o.bahan
      ? `\nBAHAN RISET / RUJUKAN tentang judul ini. Ikuti fakta, tokoh & urutan peristiwanya. Ceritakan ulang dengan kata-katamu sendiri — JANGAN menyalin kalimat sumber. Pertahankan inti kisah & tokoh-tokohnya, boleh disederhanakan/diadaptasi agar cocok dengan dunia visual dan durasi:\n${o.bahan}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
  log(`${namaAI()} sedang menulis naskah (target ±${fmtDurasi(r.detik)})…`);
  let j = await claudeSampaiPas(system, pesan, r, log);
  // Periksa: apakah isi naskah benar-benar tentang judul? Bila menyimpang, minta tulis ulang (maks 2×).
  for (let coba = 1; coba <= 2; coba++) {
    const cek = kesetiaanJudul(o.ide, teksNaskahJ(j));
    if (cek.skor >= 0.75) break;
    log(`Naskah menyimpang dari judul (tidak membahas: ${cek.hilang.join(', ')}) → meminta ${namaAI()} menulis ulang sesuai judul…`, 'peringatan');
    const ulang = `${pesan}\n\nPERINGATAN: naskah sebelumnya MENYIMPANG dari judul "${o.ide}" — kata/unsur ini tidak dibahas sama sekali: ${cek.hilang.join(', ')}. Tulis ulang dari awal: ceritanya harus persis tentang "${o.ide}" dan semua unsur itu menjadi inti cerita.`;
    const j2 = await claudeSampaiPas(system, ulang, r, log);
    if (kesetiaanJudul(o.ide, teksNaskahJ(j2)).skor >= cek.skor) j = j2;
  }
  const n = hasilKeNaskah(j, o, r, mesinAI() ?? 'claude');
  // Judul yang diketik pengguna dipakai apa adanya.
  if (!o.bahan || o.judulTetap) n.judul = (o.judulTetap ?? o.ide).trim().slice(0, 120) || n.judul;
  if (!n.baris.length) throw new Error(`Balasan ${namaAI()} tidak berisi baris naskah`);
  // Kisah Islami: buang baris yang masih menyebut versi Alkitab/Tanakh/agama lain.
  if (temaIslami(o.ide, o.catatan, n.judul)) {
    const sebelum = n.baris.length;
    n.baris = n.baris.filter((b) => !KALIMAT_NON_ISLAM.test(`${b.teks} ${b.catatan ?? ''}`));
    if (n.baris.length < sebelum) log(`${sebelum - n.baris.length} baris yang menyebut versi Alkitab/agama lain dibuang (sudut pandang Islam).`, 'peringatan');
    if (!n.baris.length) throw new Error(`Naskah ${namaAI()} tidak sesuai sudut pandang Islam`);
  }
  return n;
}

// ───────────────────────── Penulis lokal ─────────────────────────
function storyboardKeBaris(sb: Storyboard): BarisNaskah[] {
  return sb.adegan.map((a) => {
    const {id: _id, narasi, pembicara, suara: _s, ...visual} = a;
    return {id: idBaris(), pembicara, teks: pembicara === 'narator' ? narasi : tanpaKutip(narasi), catatan: `${a.latar} · ${a.waktu}${a.cuaca ? ` · ${a.cuaca}` : ''}`, visual};
  });
}

function tulisLokalNaskah(o: OpsiTulisNaskah, r: RencanaDurasi): Naskah {
  const h = tulisLokal(o.ide, o.gaya, r);
  // Tokoh yang dirancang khusus untuk cerita ini langsung masuk pustaka (dipakai saat jadi video).
  for (const d of h.desainBaru) {
    const f = path.join(PUSTAKA, 'karakter', `${d.id}.json`);
    if (!fs.existsSync(f)) tulisJson(f, d);
  }
  const pustaka = [...daftarDesainPustaka(), ...h.desainBaru];
  const urutan = ['tokoh utama', 'roh / guru misterius', 'penjahat'];
  const peran: Record<string, string> = Object.fromEntries(h.desainBaru.map((d, i) => [d.id, urutan[i] ?? 'tokoh']));
  const dipakai = [...new Set(h.storyboard.adegan.flatMap((a) => [a.pembicara, ...a.karakter.map((k) => k.id)]).filter((x) => x !== 'narator'))];
  return normalisasiNaskah({
    judul: h.storyboard.judul,
    ide: o.ide,
    gaya: h.storyboard.gaya,
    durasi: r.detik,
    nada: o.nada,
    tokoh: dipakai.map((id) => ({id, nama: pustaka.find((d) => d.id === id)?.nama ?? id, peran: peran[id]})),
    baris: storyboardKeBaris(h.storyboard),
    sumber: 'lokal',
  });
}

export async function tulisNaskah(o: OpsiTulisNaskah, log: Log): Promise<Naskah> {
  const mentah = o.ide.trim().replace(/^(judul|ide|cerita|title)\s*[:\-–]\s*/i, '').replace(/^["'“”]+|["'“”]+$/g, '').trim();
  // Salah ketik / singkatan / ejaan tidak baku dibetulkan dulu ("mukjijat jaman nabi muhamad" → "mukjizat zaman nabi Muhammad").
  const ide = betulkanEjaan(mentah) || mentah;
  if (ide !== mentah) log(`Ejaan dibetulkan: "${mentah}" → "${ide}"`);
  if (!ide) throw new Error('Isi ide cerita terlebih dahulu.');
  o = {...o, ide};
  const r = rencanaDurasi(o.durasi ?? 60);
  const {bahanUntukJudul, naskahDariBahan} = await import('./inspirasi');
  // Kisah yang dikenal (nabi, sejarah, legenda, …): ambil rujukan dari Wikipedia agar alurnya setia pada kisah aslinya.
  let rujukan: Awaited<ReturnType<typeof bahanUntukJudul>> = null;
  if (!o.bahan) {
    try {
      rujukan = await bahanUntukJudul(ide, log);
    } catch (e) {
      logError('rujukan wikipedia', e);
    }
  }
  let n: Naskah | null = null;
  const galat: string[] = [];
  const mesin = urutanMesin();
  for (const m of mesin) {
    try {
      const bahan = o.bahan ?? (rujukan ? [`Judul rujukan: ${rujukan.judul}`, `Ringkasan: ${rujukan.ringkasan}`, `Alur/isi:\n${rujukan.alur.slice(0, 40).map((x, i) => `${i + 1}. ${x}`).join('\n')}`].join('\n') : undefined);
      n = await denganMesin(m, () => tulisDenganClaude({...o, bahan, judulTetap: ide}, r, log));
      if (rujukan) n.riset = {mesin: rujukan.mesin, judul: rujukan.judul, ringkasan: rujukan.ringkasan, sumber: rujukan.sumber};
      break;
    } catch (e) {
      logError(`penulis naskah ${m}`, e);
      const pesan = (e instanceof Error ? e.message : String(e)).replace(/[.\s]+$/, '');
      galat.push(`${namaAI(m)}: ${pesan}`);
      log(`${namaAI(m)} tidak bisa dipakai (${pesan}).`, 'peringatan');
    }
  }
  if (!mesin.length) log('Belum ada kunci AI. Isi GEMINI_API_KEY (gratis) atau ANTHROPIC_API_KEY di .env agar AI yang menulis naskah sesuai judul.', 'peringatan');
  if (!n && rujukan) {
    n = naskahDariBahan(rujukan, {gaya: o.gaya, nada: o.nada}, r);
    n.judul = ide;
    n.peringatan = `Naskah disusun dari artikel Wikipedia "${rujukan.judul}" tanpa AI${galat.length ? ` (${galat.join('; ')})` : ''}. Isinya sesuai kisah aslinya, tetapi hanya narator. Rapikan kalimatnya, atau perbaiki kunci AI lalu tulis ulang.`;
    log('Naskah disusun dari bahan Wikipedia (sesuai judul, narator saja).', 'peringatan');
  }
  if (!n) {
    n = tulisLokalNaskah(o, r);
    n.judul = ide;
    n.peringatan = `⚠ Naskah ini dibuat PENULIS LOKAL (kerangka cerita umum) karena ${galat.length ? `AI gagal: ${galat.join('; ')}` : 'belum ada kunci AI di .env'}. Isinya BELUM tentu sesuai judul. Pastikan internet tersambung (AI gratis cadangan butuh internet, kecuali Ollama terpasang) atau isi GEMINI_API_KEY (gratis) di .env, lalu klik tulis ulang.`;
    const e = estimasiNaskah(n);
    log(`Penulis lokal: ${n.baris.length} baris, ${e.karakter} karakter (±${fmtDurasi(e.detik)}).`);
    log(n.peringatan, 'peringatan');
  }
  // Nama file naskah mengikuti judul yang diketik pengguna.
  n.id = idNaskahBaru(ide);
  const cek = kesetiaanJudul(ide, [n.hook ?? '', ...n.baris.map((x) => x.teks)].join(' '));
  if (cek.skor < 0.75 && !n.peringatan) n.peringatan = `Periksa: naskah belum banyak membahas ${cek.hilang.join(', ')} dari judul. Klik tulis ulang bila kurang sesuai.`;
  const simpan = simpanNaskah(n);
  log(`Naskah tersimpan: naskah/${simpan.id}.md`, 'ok');
  return simpan;
}

// ───────────────────────── Sesuaikan durasi ─────────────────────────
export async function sesuaikanDurasi(id: string, target: number, log: Log): Promise<Naskah> {
  const semua = bacaNaskah(id);
  // Baris ayat Al-Qur'an tidak boleh diubah/dibuang AI: disisihkan dulu, lalu dikembalikan ke tempatnya.
  const kelompokAyat: Array<{setelah?: string; urut: number; baris: BarisNaskah[]}> = [];
  semua.baris.forEach((b, i) => {
    if (!b.ayat) return;
    const sebelum = [...semua.baris.slice(0, i)].reverse().find((x) => !x.ayat);
    const akhir = kelompokAyat[kelompokAyat.length - 1];
    if (akhir && akhir.setelah === sebelum?.id && semua.baris[i - 1]?.ayat) akhir.baris.push(b);
    else kelompokAyat.push({setelah: sebelum?.id, urut: semua.baris.slice(0, i).filter((x) => !x.ayat).length / Math.max(1, semua.baris.filter((x) => !x.ayat).length), baris: [b]});
  });
  const detikAyat = estimasiNaskah(semua).detik - estimasiNaskah({baris: semua.baris.filter((b) => !b.ayat)}).detik;
  const n: Naskah = {...semua, baris: semua.baris.filter((b) => !b.ayat)};
  if (kelompokAyat.length) log(`${kelompokAyat.reduce((x, k) => x + k.baris.length, 0)} baris ayat Al-Qur'an (±${Math.round(detikAyat)} dtk) dipertahankan apa adanya; yang disesuaikan hanya narasi & dialog.`);
  const r = rencanaDurasi(Math.max(DURASI_MIN, target - detikAyat));
  n.durasi = r.detik;
  const awal = estimasiNaskah(n);
  log(`Naskah sekarang ±${fmtDurasi(awal.detik)}, target ±${fmtDurasi(r.detik)}.`);
  let hasil: Naskah | null = null;
  if (adaAI()) {
    try {
      hasil = await sesuaikanDenganClaude(n, r, log);
    } catch (e) {
      logError('sesuaikan naskah ai', e);
      log(`${namaAI()} tidak bisa dipakai (${e instanceof Error ? e.message : e}). Memakai cara lokal.`, 'peringatan');
    }
  }
  if (!hasil) hasil = awal.detik > r.detik * 1.05 ? persingkatLokal(n, r, log) : perpanjangLokal(n, r, log);
  // kembalikan baris ayat: setelah baris jangkarnya (bila masih ada), atau di posisi sebandingnya
  for (const k of kelompokAyat) {
    const j = k.setelah ? hasil.baris.findIndex((b) => b.id === k.setelah) : -1;
    const pos = k.setelah === undefined ? 0 : j >= 0 ? j + 1 : Math.round(k.urut * hasil.baris.length);
    hasil.baris.splice(pos, 0, ...k.baris);
  }
  hasil.durasi = rencanaDurasi(target).detik;
  const akhir = estimasiNaskah(hasil);
  log(`Hasil: ${hasil.baris.length} baris, ±${fmtDurasi(akhir.detik)}.`, 'ok');
  return simpanNaskah(hasil);
}

async function sesuaikanDenganClaude(n: Naskah, r: RencanaDurasi, log: Log): Promise<Naskah> {
  const awal = estimasiNaskah(n);
  const arah = awal.detik < r.detik ? 'PERPANJANG' : 'PERSINGKAT';
  const system = `Kamu adalah editor naskah video cerita vertikal berbahasa Indonesia untuk aplikasi "Kamar Editor".
Tugasmu: ${arah} naskah yang diberikan agar pas dengan target durasi, tanpa mengubah inti cerita dan gaya bahasanya.
${arah === 'PERPANJANG' ? '- Pertahankan baris yang sudah ada sebisa mungkin (boleh diperhalus); tambahkan adegan baru: rintangan, dialog, kilas balik, kejutan, detail emosi.' : '- Pertahankan hook, titik balik penting, klimaks, dan penutup. Gabungkan atau buang adegan yang kurang penting, ringkas kalimat yang bertele-tele.'}
- Tokoh yang sudah ada tetap memakai id yang sama.

${aturanDurasi(r)}

${ATURAN_TTS}

${DUNIA_VISUAL}

${bentukJson()}`;
  const pesan = `Naskah sekarang (±${fmtDurasi(awal.detik)}, ${awal.karakter} karakter):\n${JSON.stringify({judul: n.judul, gaya: n.gaya, tokoh: n.tokoh, baris: n.baris.map(({pembicara, teks, catatan, emosi}) => ({pembicara, teks, catatan, emosi}))}, null, 1)}\n\n${arah} menjadi ±${fmtDurasi(r.detik)} (${r.karakterMin}–${r.karakterMaks} karakter, ${r.adeganMin}–${r.adeganMaks} baris).`;
  log(`${namaAI()} sedang ${arah === 'PERPANJANG' ? 'memperpanjang' : 'mempersingkat'} naskah…`);
  const j = await claudeSampaiPas(system, pesan, r, log);
  const baru = hasilKeNaskah(j, {ide: n.ide, gaya: n.gaya, nada: n.nada}, r, n.sumber === 'manual' ? 'manual' : mesinAI() ?? 'claude');
  if (!baru.baris.length) throw new Error(`Balasan ${namaAI()} tidak berisi baris naskah`);
  // Pertahankan identitas naskah & arahan visual untuk baris yang teksnya tidak berubah.
  const lama = new Map(n.baris.map((b) => [b.teks, b]));
  for (const b of baru.baris) {
    const l = lama.get(b.teks);
    if (l && l.pembicara === b.pembicara) {
      b.id = l.id;
      b.visual = l.visual;
    }
  }
  return {...baru, id: n.id, judul: baru.judul || n.judul, dibuat: n.dibuat, proyek: n.proyek, tokoh: [...n.tokoh, ...baru.tokoh.filter((t) => !n.tokoh.some((x) => x.id === t.id))]};
}

/** Buang baris dari bagian tengah (bukan hook 2 baris awal & penutup 2 baris akhir), utamakan narasi. */
function persingkatLokal(n: Naskah, r: RencanaDurasi, log: Log): Naskah {
  const baris = [...n.baris];
  const batas = r.detik * 1.05 * KARAKTER_PER_DETIK;
  let total = estimasiNaskah(n).karakter;
  let dibuang = 0;
  while (total > batas && baris.length > 6) {
    const tengah = baris.slice(2, -2);
    if (!tengah.length) break;
    // pilih baris tengah yang tersebar merata: ambil yang di sekitar 1/3, 2/3, ... dengan narasi lebih dulu
    const kandidat = tengah.filter((b) => b.pembicara === 'narator');
    const pool = kandidat.length > tengah.length / 3 ? kandidat : tengah;
    const pilih = pool[Math.floor(((dibuang * 0.618) % 1) * pool.length)];
    baris.splice(baris.indexOf(pilih), 1);
    total -= pilih.teks.length;
    dibuang++;
  }
  log(`Cara lokal: ${dibuang} baris dibuang dari bagian tengah cerita. Baca ulang alurnya agar tetap nyambung.`, 'peringatan');
  return {...n, baris};
}

/** Sisipkan adegan tambahan dari kerangka penulis lokal, tanpa menghapus editan yang sudah ada. */
function perpanjangLokal(n: Naskah, r: RencanaDurasi, log: Log): Naskah {
  if (n.sumber !== 'lokal') {
    log('Memperpanjang otomatis naskah ini butuh AI (isi GEMINI_API_KEY gratis atau ANTHROPIC_API_KEY di .env). Untuk sekarang, tambah baris sendiri dengan tombol "+ Baris".', 'peringatan');
    return n;
  }
  const kerangka = storyboardKeBaris(tulisLokal(n.ide || n.judul, n.gaya, r).storyboard);
  const ada = new Set(n.baris.map((b) => b.teks));
  const baris = [...n.baris];
  let total = estimasiNaskah(n).karakter;
  let tambah = 0;
  let posisiTerakhir = Math.max(0, baris.length - 2);
  kerangka.forEach((k, i) => {
    if (ada.has(k.teks)) {
      const idx = baris.findIndex((b) => b.teks === k.teks);
      if (idx >= 0) posisiTerakhir = idx + 1;
      return;
    }
    if (total >= r.karakterMin) return;
    // tanpa jangkar: sisipkan secara proporsional (jangan setelah penutup)
    const pos = Math.min(posisiTerakhir || Math.round((i / kerangka.length) * baris.length), Math.max(1, baris.length - 1));
    baris.splice(pos, 0, k);
    posisiTerakhir = pos + 1;
    total += k.teks.length;
    tambah++;
  });
  if (!tambah) log('Penulis lokal tidak punya adegan tambahan lagi untuk cerita ini. Tambah baris sendiri, atau isi GEMINI_API_KEY (gratis) agar AI yang memperpanjang.', 'peringatan');
  else log(`Cara lokal: ${tambah} adegan tambahan disisipkan dari kerangka cerita. Edit agar sesuai ceritamu.`, 'peringatan');
  const tokoh = [...n.tokoh];
  for (const b of baris) if (b.pembicara !== 'narator' && !tokoh.some((t) => t.id === b.pembicara)) tokoh.push({id: b.pembicara, nama: b.pembicara});
  return {...n, baris, tokoh};
}

// ───────────────────────── Naskah → storyboard ─────────────────────────
export interface HasilArahan {
  storyboard: Storyboard;
  desainBaru: DesainKarakter[];
  sumber: 'gemini' | 'claude' | 'gratis' | 'lokal';
}

const GELAR = 'teuku|teungku|tengku|tuanku|daeng|andi|opu|karaeng|raja|ratu|prabu|patih|mahapatih|putri|puteri|pangeran|sang|sunan|syekh|kyai|kiai|nyai|nyi|ki|mbok|resi|empu|mpu|adipati|tumenggung|raden|dewi|dewa|sultan|baginda|panglima|senopati|pendekar|kakek|nenek|si|pak|bu|ibu|ayah|tuan|datuk|dayang|permaisuri|begawan|eyang|mbah|haji|bapak';
const NAMA_BERGELAR = /^(teuku|teungku|tengku|tuanku|daeng|andi|raden|sunan|syekh|ki|nyi|nyai|empu|mpu|dewi|cut|opu|karaeng|datuk|si|sultan)$/i;
const PENANDA_TEMPAT = new Set(['di', 'ke', 'dari', 'kerajaan', 'desa', 'kota', 'pulau', 'gunung', 'danau', 'sungai', 'negeri', 'wilayah', 'daerah', 'tanah', 'kampung', 'istana', 'candi', 'laut', 'selat', 'teluk', 'bukit', 'hutan', 'pantai', 'kabupaten', 'provinsi', 'kesultanan', 'kadipaten', 'bernama']);
const BUKAN_NAMA = new Set(['Ia', 'Dia', 'Mereka', 'Namun', 'Tetapi', 'Tapi', 'Lalu', 'Kemudian', 'Setelah', 'Sejak', 'Pada', 'Saat', 'Ketika', 'Di', 'Dari', 'Dengan', 'Dan', 'Ini', 'Itu', 'Konon', 'Suatu', 'Akhirnya', 'Sementara', 'Meski', 'Walau', 'Karena', 'Sebab', 'Kini', 'Sekarang', 'Hingga', 'Sampai', 'Tak', 'Tidak', 'Bahkan', 'Justru', 'Inilah', 'Itulah', 'Jadi', 'Maka', 'Apa', 'Siapa', 'Kenapa', 'Mengapa', 'Bagaimana', 'Pernah', 'Ternyata', 'Ikuti', 'Jangan', 'Menurut', 'Selain', 'Sebagai', 'Dalam', 'Tahun', 'Masehi', 'Hari', 'Malam', 'Pagi', 'Sore', 'Semua', 'Seorang', 'Para', 'Sang', 'Si', 'Kisah', 'Cerita', 'Legenda', 'Sejarah', 'Bagi', 'Oleh', 'Untuk', 'Agar', 'Supaya', 'Jika', 'Kalau', 'Begitu', 'Yang', 'Tuhan', 'Allah', 'Belanda', 'Indonesia', 'Jawa', 'Sumatra', 'Bali', 'Kalimantan', 'Sulawesi', 'Nusantara', 'Hindu', 'Buddha', 'Islam']);

interface TokohTemuan {
  nama: string;
  petunjuk: string;
  jumlah: number;
}

/**
 * Cari tokoh yang disebut di narasi (untuk naskah yang hanya berisi narator, mis. kisah sejarah):
 * nama berhuruf kapital yang muncul berulang, terutama yang diawali gelar ("Patih Gajah Mada").
 */
export function temukanTokohNarasi(n: Naskah): TokohTemuan[] {
  const temuan = new Map<string, {nama: string; skor: number; jumlah: number; petunjuk: string[]}>();
  const teks = n.baris.map((b) => b.teks);
  const reNama = /([A-Z][a-zà-ÿ'’-]+(?:\s+[A-Z][a-zà-ÿ'’-]+){0,2})/g;
  for (const kalimat of teks) {
    for (const m of kalimat.matchAll(reNama)) {
      let nama = m[1];
      const awal = m.index ?? 0;
      const sebelum = kalimat.slice(0, awal).trim().split(/\s+/).slice(-3);
      const kataSebelum = (sebelum[sebelum.length - 1] ?? '').toLowerCase().replace(/[^a-z]/g, '');
      const sesudah = kalimat.slice(awal + nama.length).trim().split(/\s+/).slice(0, 5).join(' ').toLowerCase();
      // gelar yang ikut tertangkap ("Patih Gajah Mada") → pisahkan
      const kata = nama.split(/\s+/);
      let gelar = new RegExp(`^(${GELAR})$`, 'i').test(kataSebelum) ? kataSebelum : '';
      while (kata.length > 1 && new RegExp(`^(${GELAR})$`, 'i').test(kata[0])) {
        gelar = kata[0].toLowerCase();
        if (NAMA_BERGELAR.test(kata[0])) break; // "Teuku Umar", "Raden Wijaya": gelar bagian dari nama
        kata.shift();
      }
      nama = kata.join(' ');
      if (kata.length === 1 && (BUKAN_NAMA.has(nama) || nama.length < 3)) continue;
      if (BUKAN_NAMA.has(kata[0]) && kata.length > 1) continue;
      if (senjataDisebut(kata[0])) continue; // "Pedang tua itu…", "Keris Mpu Gandring" bukan tokoh
      if (PENANDA_TEMPAT.has(kataSebelum) && !gelar) continue;
      const awalKalimat = awal === 0 || /[.!?"“]\s*$/.test(kalimat.slice(0, awal));
      let skor = gelar ? 3 : 0;
      if (/^(me|ber|ter|di[a-z]|pun\b|adalah|ialah|yang|sang|lalu|segera|tak|tidak|akhirnya|kembali|pergi|menjadi|bersumpah|tewas|wafat|murka|marah|mangkat|lahir|hidup|dibunuh|berkata)/.test(sesudah)) skor += 1;
      if (!awalKalimat) skor += 0.5;
      const kunci = nama.toLowerCase();
      const e = temuan.get(kunci) ?? {nama, skor: 0, jumlah: 0, petunjuk: []};
      e.skor += skor;
      e.jumlah++;
      e.petunjuk.push(`${gelar} ${gelar} ${gelar} ${sebelum.join(' ')} ${sesudah}`);
      temuan.set(kunci, e);
    }
  }
  // Nama dari judul ("Kisah Malin Kundang") diberi bobot ekstra bila juga muncul di narasi.
  const dariJudul = n.judul.replace(/^(kisah|legenda|asal[- ]usul|cerita|hikayat|sejarah|misteri|mitos|dongeng|riwayat|perjalanan|sumpah|kutukan)\s+/i, '').toLowerCase();
  for (const [k, e] of temuan) if (dariJudul.includes(k)) e.skor += 3;
  return [...temuan.values()]
    // bergelar & disebut sekali ("Sunan Kalijaga") cukup; tanpa gelar harus disebut ≥2× sebagai pelaku
    .filter((e) => (e.skor >= 2.5 && (e.jumlah >= 2 || e.skor >= 3.5)) || (e.jumlah >= 2 && e.skor >= 2))
    .sort((a, b) => b.skor - a.skor)
    .slice(0, 4)
    .map((e) => ({nama: e.nama, jumlah: e.jumlah, petunjuk: e.petunjuk.join(' | ')}));
}

/** Kalimat yang menyebut tokoh — dipakai sebagai petunjuk penampilan (peran, pakaian, zaman). */
function konteksTokoh(n: Naskah, nama: string): string {
  const k = nama.toLowerCase();
  return n.baris
    .filter((b) => b.teks.toLowerCase().includes(k) || b.pembicara === slugTokoh(nama))
    .map((b) => `${b.teks} ${b.catatan ?? ''}`)
    .join(' ')
    .slice(0, 600);
}

interface PetaTokoh {
  peta: Record<string, string>; // id tokoh naskah → id desain
  tokoh: TokohNaskah[]; // tokoh naskah + tokoh yang ditemukan di narasi
  desainBaru: DesainKarakter[];
}

/**
 * Siapkan desain untuk setiap tokoh: pakai desain pustaka bila id/namanya sudah ada,
 * selain itu RANCANG desain baru dari peran, deskripsi & kalimat naskah (pakaian, tutup kepala, aksesoris).
 */
function siapkanTokoh(n: Naskah, pustaka: DesainKarakter[], desainDariLuar: DesainKarakter[] = []): PetaTokoh {
  const semua = new Map(pustaka.map((d) => [d.id, d]));
  for (const d of desainDariLuar) semua.set(d.id, d);
  const desainBaru: DesainKarakter[] = [...desainDariLuar];
  const tokoh: TokohNaskah[] = [...n.tokoh];
  // tokoh yang hanya disebut narator
  const terdaftar = new Set(tokoh.flatMap((t) => [t.id, t.nama.toLowerCase()]));
  for (const t of temukanTokohNarasi(n)) {
    const id = slugTokoh(t.nama);
    if (terdaftar.has(id) || terdaftar.has(t.nama.toLowerCase()) || tokoh.some((x) => x.nama.toLowerCase().includes(t.nama.toLowerCase()))) continue;
    tokoh.push({id, nama: t.nama, deskripsi: t.petunjuk.slice(0, 300)});
    terdaftar.add(id);
  }
  const adat = tebakAdat([n.judul, n.ide, ...n.baris.map((b) => b.teks)].join(' '));
  const peta: Record<string, string> = {};
  for (const t of tokoh) {
    const id = slugTokoh(t.id || t.nama);
    const sejarah = tokohIslamDisebut(t.nama, t.peran ?? '', adat?.id === 'arab');
    const cocok = semua.get(t.id) ?? semua.get(id) ?? pustaka.find((d) => d.nama.toLowerCase() === t.nama.toLowerCase()) ?? (sejarah ? semua.get(sejarah.id) : undefined);
    if (cocok) {
      peta[t.id] = cocok.id;
      // Naskah menyebut pakaian/aksesoris/suara khusus → salinan desain untuk proyek ini (pustaka tidak diubah).
      const h = terapkanDeskripsi(cocok, t.deskripsi);
      const suara = t.suara && t.suara !== cocok.profilSuara ? t.suara : undefined;
      if (h.diubah.length || suara) {
        const d = {...h.desain, ...(suara ? {profilSuara: suara} : {})};
        const i = desainBaru.findIndex((x) => x.id === d.id);
        if (i >= 0) desainBaru[i] = d;
        else desainBaru.push(d);
        semua.set(d.id, d);
      }
      continue;
    }
    const dasar = rancangKarakter(t.nama, `${t.peran ?? ''} ${t.deskripsi ?? ''}`, id, konteksTokoh(n, t.nama), adat);
    const d = {...terapkanDeskripsi(dasar, t.deskripsi).desain, ...(t.suara ? {profilSuara: t.suara} : {})};
    if (t.deskripsi) d.deskripsi = `${t.peran ? `${t.peran}. ` : ''}${t.deskripsi}`.slice(0, 400);
    desainBaru.push(d);
    semua.set(d.id, d);
    peta[t.id] = d.id;
  }
  return {peta, tokoh, desainBaru};
}

/** Pemeran utama untuk naskah tanpa tokoh bernama: dirancang dari judul & ide cerita. */
function pemeranUtama(n: Naskah): DesainKarakter {
  const teks = `${n.judul} ${n.ide} ${n.baris.slice(0, 6).map((b) => b.teks).join(' ')}`;
  return rancangKarakter(`Tokoh ${n.judul}`.slice(0, 40), teks, `pemeran-${slugTokoh(n.judul)}`.slice(0, 48), '', tebakAdat(teks));
}

const ada = (s: string, re: RegExp) => re.test(s);
const KATA_UMUM = new Set(['ketua', 'kakek', 'nenek', 'pak', 'bu', 'sang', 'si', 'tuan', 'nyonya', 'kak', 'adik', 'paman', 'bibi', 'raja', 'putri', 'pangeran']);
/** Kata yang menandai seorang tokoh disebut dalam narasi ("Kakek Roh" → "kakek roh", "roh"). */
const sebutan = (t: TokohNaskah) => {
  const nama = t.nama.toLowerCase().replace(/[^a-z0-9à-ÿ ]/g, ' ').trim();
  const kata = nama.split(/\s+/).filter((k) => k.length >= 3 && !KATA_UMUM.has(k));
  return [...new Set([nama, ...kata])].filter(Boolean);
};

function arahLokal(n: Naskah, pustaka: DesainKarakter[], log: Log, desainDariLuar: DesainKarakter[] = []): HasilArahan {
  const gaya = n.gaya || tebakGenre(n.ide);
  const horor = gaya === 'horor-ringan';
  const r = rencanaDurasi(n.durasi);
  const siap = siapkanTokoh(n, pustaka, desainDariLuar);
  const {peta} = siap;
  n = {...n, tokoh: siap.tokoh};
  const desainBaru = [...siap.desainBaru];
  // urutkan tokoh menurut seberapa sering tampil/berbicara/disebut → tokoh pertama = protagonis
  const bobot = (t: TokohNaskah) =>
    n.baris.filter((b) => b.pembicara === t.id).length * 2 + n.baris.filter((b) => sebutan(t).some((k) => b.teks.toLowerCase().includes(k))).length;
  const tokohTerlihat = n.tokoh.filter((t) => bobot(t) > 0).sort((a, b) => bobot(b) - bobot(a));
  let protagonis = peta[tokohTerlihat[0]?.id ?? ''];
  if (!protagonis) {
    const d = pemeranUtama(n);
    if (!desainBaru.some((x) => x.id === d.id) && !pustaka.some((x) => x.id === d.id)) desainBaru.push(d);
    protagonis = d.id;
  }
  const semuaDesain = [...pustaka, ...desainBaru];
  if (desainBaru.length) log(`Karakter baru dirancang dari naskah: ${desainBaru.map((d) => `${d.nama} (${d.deskripsi?.replace(/^Dirancang otomatis \(|\)\.$/g, '') ?? ''})`).join(', ')}.`, 'ok');

  const semuaTeks = [n.judul, n.ide, ...n.baris.map((b) => `${b.teks} ${b.catatan ?? ''}`)];
  const adatCerita = tebakAdat(semuaTeks.join(' '));
  let latar: JenisLatar = latarAwal(`${n.judul} ${n.ide}`, semuaTeks, adatCerita?.id);
  let waktu: Waktu = horor ? 'malam' : 'pagi';
  let cuaca: Cuaca = 'cerah';
  let pegangPedang = false;
  if (adatCerita) log(`Budaya cerita terdeteksi: ${adatCerita.nama} → senjata adat: ${adatCerita.senjata.map((x) => SENJATA.find((y) => y.id === x)?.nama ?? x).join(', ')}.`);
  const senjataDipegang: Record<string, string> = {}; // senjata yang sudah disebut/dicabut tokoh
  const senjataDari = (id: string) => senjataDipegang[id] ?? semuaDesain.find((d) => d.id === id)?.senjata ?? (pegangPedang ? 'pedang' : undefined);
  let sfxDipakai = 0;
  const kameraPutar: GerakKamera[] = ['zoom-in', 'pan-kanan', 'zoom-out', 'pan-kiri', 'naik'];
  const transisiPutar: Transisi[] = ['pudar', 'geser', 'pudar', 'potong'];
  let thumb = -1;

  const adegan: Partial<Adegan>[] = n.baris.map((b, i) => {
    const dialog = b.pembicara !== 'narator';
    const idTampil = dialog ? peta[b.pembicara] ?? protagonis : protagonis;
    const narasi = dialog ? `"${b.teks}"` : b.teks;
    // Arahan visual yang sudah ada (penulis lokal / video asal) dipakai apa adanya bila masih cocok.
    // Latar/waktu/cuaca yang disebut teks tetap menang atas arahan kerangka.
    if (b.visual && (!dialog || b.visual.karakter?.some((k) => k.id === idTampil))) {
      const v = keadaanBerikut(`${b.teks} ${b.catatan ?? ''}`, {latar, waktu, cuaca}, adatCerita?.id);
      latar = v.dariTeks.latar ? v.latar : latarZaman((b.visual.latar as JenisLatar) ?? v.latar, adatCerita?.id);
      waktu = v.dariTeks.waktu ? v.waktu : (b.visual.waktu as Waktu) ?? v.waktu;
      cuaca = v.dariTeks.cuaca ? v.cuaca : (b.visual.cuaca as Cuaca) ?? v.cuaca;
      return {...b.visual, latar, waktu, cuaca: cuaca === 'cerah' ? undefined : cuaca, narasi, pembicara: dialog ? idTampil : 'narator'};
    }
    const s = `${b.teks} ${b.catatan ?? ''}`.toLowerCase();
    const latarLama = latar;
    ({latar, waktu, cuaca} = keadaanBerikut(s, {latar, waktu, cuaca}, adatCerita?.id));

    let ekspresi: Ekspresi = horor ? 'takut' : 'netral';
    if (ada(s, /\b(takut|ketakutan|ngeri|gemetar|seram|merinding|panik)\b/)) ekspresi = 'takut';
    else if (ada(s, /\b(marah|geram|murka|benci|kesal)\b/)) ekspresi = 'marah';
    else if (ada(s, /tiba-tiba|terkejut|kaget|ternyata|tak percaya|astaga/)) ekspresi = 'terkejut';
    else if (ada(s, /sedih|menangis|air mata|kehilangan|rindu|pilu/)) ekspresi = 'sedih';
    else if (ada(s, /\b(senang|bahagia|tertawa|gembira|bersorak|tersenyum|bangga)\b/)) ekspresi = 'senang';
    else if (ada(s, /tekad|berjanji|bangkit|menyerah|berani|akan kubuktikan|harus/)) ekspresi = 'tekad';
    else if (ada(s, /licik|seringai|menyeringai|tipu/)) ekspresi = 'licik';
    else if (ada(s, /sakit|terluka|remuk|berdarah|lemas/)) ekspresi = 'sakit';

    if (dialog && ekspresi === (horor ? 'takut' : 'netral') && /!/.test(b.teks)) ekspresi = idTampil === protagonis ? 'tekad' : /(jahat|musuh|bandit|penjahat)/.test(`${idTampil} ${n.tokoh.find((t) => t.id === b.pembicara)?.peran ?? ''}`) ? 'marah' : 'tekad';
    if (ada(s, /pedang/)) pegangPedang = true;
    const senjataKalimat = senjataDisebut(s);
    let aksi: Aksi = dialog ? 'bicara' : 'diam';
    if (ada(s, /menyerang|tebas|menebas|memukul|bertarung|melawan|serangan|duel/)) aksi = 'menyerang';
    else if (ada(s, /berlari|kabur|lari|mengejar/)) aksi = 'berlari';
    else if (ada(s, /terjatuh|jatuh|terperosok|tersungkur/)) aksi = 'jatuh';
    else if (ada(s, /melompat|lompat/)) aksi = 'melompat';
    else if (aksiIbadah(s)) aksi = aksiIbadah(s)!;
    else if (/\b(memaku|memalu|menukang|bertukang|merakit (kapal|bahtera|perahu|rumah))\b/.test(s)) aksi = 'memalu';
    else if (ada(s, /bersemedi|meditasi|bertapa/)) aksi = 'meditasi';
    else if (ada(s, /mengangkat (pedang|keris|tombak|senjata|kujang|mandau|badik|rencong|golok|celurit)|mencabut|menghunus|menggenggam gagang|menarik(nya)? sekuat|mengacungkan/)) aksi = 'angkat-pedang';
    else if (ada(s, /siaga|bersiap|menghadang|berlatih/)) aksi = 'siaga';
    else if (ada(s, /berjaga|menjaga (gerbang|pintu|istana|benteng)|berdiri tegap/)) aksi = 'berjaga';
    else if (ada(s, /menunjuk|lihat itu|di sana/)) aksi = 'menunjuk';
    else if (ada(s, /menunduk|tertunduk|berlutut/)) aksi = 'menunduk';
    else if (!dialog && ada(s, /berjalan|melangkah|pergi|menuju|tiba di|datang/)) aksi = 'berjalan';
    else if (!dialog && ekspresi === 'terkejut') aksi = 'terkejut';
    const bersenjata = ['menyerang', 'siaga', 'angkat-pedang'].includes(aksi) || (Boolean(senjataKalimat) && !['jatuh', 'meditasi', 'menunduk'].includes(aksi));

    // Siapa yang tampil: pembicara; untuk narasi: tokoh yang disebut (maks 2), bawaan protagonis.
    const disebut = n.tokoh.filter((t) => sebutan(t).some((k) => new RegExp(`\\b${k}\\b`).test(s))).map((t) => peta[t.id]).filter(Boolean);
    const lain = disebut.filter((id) => id !== protagonis);
    // Narasi tentang orang banyak tanpa menyebut tokoh ("Pasar ramai", "Pasukan menyerbu") → panggung diisi figuran saja.
    const kerumunan =
      !dialog &&
      !disebut.length &&
      !/\b(ia|dia|beliau|kami|aku)\b|\w+nya\b/.test(s.replace(/\b(rupanya|tampaknya|ternyata|lainnya|semuanya|sebelumnya|selanjutnya|akhirnya|setelahnya|sekitarnya|biasanya)\b/g, '')) &&
      pilihFiguran({narasi: s, latar, waktu, karakter: []}, {}).some((f) => ['pasukan', 'warga', 'pedagang', 'petani', 'penonton', 'santri'].includes(f.peran));
    const tampil = dialog ? [idTampil] : kerumunan ? [] : lain.length ? [protagonis, ...lain].slice(0, 2) : [protagonis];
    if (senjataKalimat && tampil[0]) senjataDipegang[tampil[0]] = senjataVarianAdat(senjataKalimat, adatCerita);
    const pegangan = (id: string, k: number) => {
      if (k === 0 && bersenjata) return senjataDari(id) ?? (aksi === 'angkat-pedang' || aksi === 'menyerang' ? 'pedang' : 'tidak');
      // lawan dalam adegan pertarungan ikut memegang senjatanya
      if (k === 1 && aksi === 'menyerang' && semuaDesain.find((d) => d.id === id)?.senjata) return senjataDari(id) ?? 'tidak';
      return 'tidak';
    };
    const karakter: KarakterDiAdegan[] = tampil.map((id, k) => ({
      id,
      x: tampil.length === 1 ? 0.5 : k === 0 ? 0.3 : 0.72,
      skala: tampil.length === 2 ? 0.9 : undefined,
      y: semuaDesain.find((d) => d.id === id)?.tembus ? 0.8 : undefined,
      ekspresi: k === 0 ? ekspresi : aksi === 'menyerang' ? 'takut' : 'netral',
      aksi: k === 0 ? aksi : aksi === 'menyerang' ? (semuaDesain.find((d) => d.id === id)?.senjata ? 'siaga' : 'terkejut') : 'diam',
      menghadap: k === 1 || (id !== protagonis && tampil.length === 1) ? 'kiri' : 'kanan',
      memegang: pegangan(id, k),
      bicara: dialog,
      masuk: aksi === 'berjalan' && k === 0 ? 'kiri' : 'tidak',
    }));

    const kejut = ekspresi === 'terkejut' || ada(s, /tiba-tiba|mendadak/);
    let gerak: GerakKamera = kameraPutar[i % kameraPutar.length];
    if (i === 0) gerak = 'zoom-in';
    else if (aksi === 'menyerang' || aksi === 'berlari') gerak = 'guncang';
    else if (kejut) gerak = 'zoom-guncang';
    else if (dialog) gerak = 'zoom-in';
    if (i === n.baris.length - 1) gerak = 'zoom-out';

    let transisi: Transisi = transisiPutar[i % transisiPutar.length];
    if (kejut) transisi = 'kilat';
    else if (latar !== latarLama) transisi = waktu === 'malam' ? 'gelap' : 'pudar';
    else if (dialog) transisi = 'potong';

    let partikel: Partikel = 'tidak-ada';
    if (ada(s, /api|terbakar|kobaran|membara/)) partikel = 'api';
    else if (ada(s, /salju|dingin membeku/)) partikel = 'salju';
    else if (ada(s, /sihir|ajaib|jurus|energi|kekuatan|bercahaya|berpendar/)) partikel = 'energi';
    else if (latar === 'hutan-bambu' || latar === 'hutan-tropis') partikel = 'daun';
    else if (latar === 'gua') partikel = 'debu';
    else if (latar === 'salju') partikel = 'salju';
    else if (waktu === 'malam') partikel = 'kunang';
    else if (latar === 'puncak') partikel = 'cahaya';
    else partikel = 'debu';

    const properti: Array<{jenis: JenisProperti; x: number; y?: number}> = [];
    if (ada(s, /pedang.*(tertancap|batu)|(tertancap|batu).*pedang/)) properti.push({jenis: 'pedang-batu', x: tampil.length ? 0.72 : 0.5, y: 0.84});
    else if (ada(s, /terbakar|kebakaran|membakar/)) properti.push({jenis: 'gubuk-terbakar', x: 0.2, y: 0.8});
    else if (ada(s, /api unggun|perapian/)) properti.push({jenis: 'api-unggun', x: 0.22, y: 0.86});
    else if (ada(s, /berhala|patung (sesembahan|dewa|batu|emas|kayu)|sesembahan|menyembah patung|\bhubal\b|\bal-?lata?\b|\buzza\b|\bmanat\b|\bwadd\b|\bsuwa'?\b|\byaghuts\b|\bnasr\b/) && latar !== 'istana-arab')
      properti.push({jenis: /hubal|emas/.test(s) ? 'berhala-emas' : /kayu/.test(s) ? 'berhala-kayu' : /(menghancurkan|memecahkan|merobohkan|kapak|hancur).*(berhala|patung)|patung batu/.test(s) ? 'berhala-batu' : 'deretan-berhala', x: tampil.length ? 0.74 : 0.5, y: 0.84});
    else if (!dialog && ada(s, /cahaya (ilahi|suci|ajaib|terang)|dari (dalam )?cahaya|pintu cahaya|wahyu|turunlah (malaikat|jibril)/)) properti.push({jenis: 'cahaya-ilahi', x: 0.7, y: 0.88});
    if (properti.length && karakter[0] && tampil.length === 1) karakter[0].x = 0.32;

    const sfx: SfxAdegan[] = [];
    const sfxDari: Array<[RegExp, string]> = [
      [/ketuk|mengetuk|tok/, 'slow knocking on an old wooden door'],
      [/tebas|menebas|pedang beradu|denting/, 'powerful sword slash whoosh'],
      [/petir|guntur|kilat/, 'thunder crack, dramatic'],
      [/terbakar|kobaran|api/, 'fire crackling and burning wood'],
      [/jerit|teriak/, 'distant scream, echo'],
      [/langkah|derap/, 'footsteps approaching on dry ground'],
      [/hujan/, 'heavy rain ambience'],
      [/angin/, 'eerie wind howling'],
      [/bisik/, 'ghostly whisper'],
      [/ledakan|meledak/, 'explosion impact, cinematic'],
    ];
    if (sfxDipakai < r.sfxMaks) {
      const cocok = sfxDari.find(([re]) => re.test(s));
      const prompt = cocok?.[1] ?? (i === 0 ? (horor ? 'eerie low horror drone' : 'deep cinematic boom hit') : kejut && i % 3 === 0 ? 'dramatic cinematic hit' : undefined);
      if (prompt) {
        sfx.push({prompt, pada: 0.2, durasi: 2.5, volume: 0.7});
        sfxDipakai++;
      }
    }
    if (thumb < 0 && i > 1 && (aksi === 'menyerang' || ekspresi === 'terkejut')) thumb = i;
    return {
      narasi,
      pembicara: dialog ? idTampil : 'narator',
      latar,
      waktu,
      cuaca: cuaca === 'cerah' ? undefined : cuaca,
      karakter,
      properti,
      kamera: {gerak, kekuatan: dialog ? 0.7 : undefined},
      transisi,
      partikel,
      sfx,
      durasiTambahan: i === n.baris.length - 1 ? 0.8 : undefined,
    };
  });
  const sb = normalisasi({
    ...storyboardKosong(n.judul, n.ide || n.judul, gaya),
    adegan: adegan as Adegan[],
    thumbnail: {adegan: thumb >= 0 ? thumb : Math.floor(adegan.length * 0.6), teks: n.judul},
  });
  sb.karakter = [...new Set(sb.adegan.flatMap((a) => a.karakter.map((k) => k.id)))];
  const dipakai = new Set(sb.karakter);
  const petaDesain = Object.fromEntries(semuaDesain.map((d) => [d.id, d]));
  const nFiguran = sb.adegan.filter((a) => pilihFiguran(a, petaDesain).length).length;
  const nTakhta = sb.adegan.filter((a) => dudukOtomatis(a, petaDesain).includes('singgasana')).length;
  if (nFiguran || nTakhta) log(`Panggung diisi otomatis: ${nFiguran} adegan dengan figuran (pengawal/dayang/pasukan/warga…), ${nTakhta} adegan dengan singgasana.`, 'ok');
  return {storyboard: sb, desainBaru: desainBaru.filter((d) => dipakai.has(d.id)), sumber: 'lokal'};
}

async function arahDenganClaude(n: Naskah, pustaka: DesainKarakter[], log: Log): Promise<HasilArahan> {
  const r = rencanaDurasi(n.durasi);
  const system = `Kamu adalah sutradara animasi untuk aplikasi "Kamar Editor". Naskahnya SUDAH JADI; tugasmu hanya mengarahkan visual setiap baris.
Setiap baris naskah = satu adegan, urutan dan jumlahnya HARUS sama persis. Jangan menulis ulang teks.

Balas HANYA dengan satu objek JSON:
{
  "gaya": salah satu ${JSON.stringify(Object.keys(PRESET))},
  "desainBaru": [DesainKarakter...]  // hanya untuk tokoh yang belum ada di pustaka; boleh []
  "adegan": [{
    "no": nomor baris,
    "latar": ${JSON.stringify(LATAR)},
    "waktu": ${JSON.stringify(WAKTU)},
    "cuaca"?: ${JSON.stringify(CUACA)} (default "cerah"; pakai hujan/badai/kabut/terik bila naskah menyebutnya atau suasana menuntut),
    "karakter": [{"id": string, "x": 0..1, "y"?: 0.6..0.95, "skala"?: 0.6..1.3, "ekspresi": ${JSON.stringify(EKSPRESI)}, "aksi": ${JSON.stringify(AKSI)}, "menghadap"?: "kanan"|"kiri", "memegang"?: "tidak"|"pedang"|id senjata adat|id alat kerja (${ALAT.map((x) => x.id).join('|')}), "naik"?: id kendaraan/tunggangan (${KENDARAAN_ID.join('|')}), "bicara"?: boolean, "masuk"?: "kiri"|"kanan"|"tidak", "duduk"?: "singgasana"|"kursi"|"lantai"|"berdiri"}],
    "figuran"?: [{"peran": ${JSON.stringify(PERAN_FIGURAN)}, "jumlah"?: 1..12}] (pemeran latar; JANGAN diisi bila ragu — kosong = dipilih otomatis dari narasi),
    "properti"?: [{"jenis": ${JSON.stringify(PROPERTI)}, "x": 0..1, "y"?: 0..1}],
    "kamera": {"gerak": ${JSON.stringify(GERAK_KAMERA)}, "kekuatan"?: 0.5..1.5},
    "transisi": ${JSON.stringify(TRANSISI)},
    "partikel": ${JSON.stringify(PARTIKEL)},
    "sfx"?: [{"prompt": efek suara singkat bahasa Inggris, "pada": detik, "durasi": 0.5..5, "volume": 0..1}]
  }],
  "thumbnail": {"adegan": indeks (0-based) adegan paling dramatis, "teks": judul pendek memancing klik}
}

Senjata adat per suku (pakai yang sesuai budaya cerita; "memegang" diisi id-nya saat tokoh bertarung/menghunus/siaga):
${daftarSenjataTeks()}

Aturan: maksimal 2 tokoh utama per adegan (pengawal, dayang, pasukan, warga cukup lewat "figuran" — raja/ratu di istana otomatis duduk di singgasana dengan pengawal & dayang); tokoh yang berbicara harus tampil dengan "bicara": true; ikuti "catatan" sutradara bila ada; variasikan kamera & transisi ("kilat" untuk kejutan, "guncang" untuk aksi); SFX hanya momen penting (maks ${r.sfxMaks}).
${SKEMA_DESAIN}
WAJIB: setiap tokoh yang tampil (termasuk tokoh yang hanya disebut narator, mis. tokoh sejarah) harus punya desain — pakai id pustaka HANYA bila itu memang tokoh yang sama; selain itu buat desainBaru yang meniru penampilan tokoh dari naskah (pakaian, tutup kepala, aksesoris, usia, jenis kelamin). Jangan memakai karakter pustaka sebagai pengganti tokoh lain.

Desain karakter di pustaka (pakai id-nya bila tokohnya sama):
${daftarPustaka(pustaka, [n.judul, n.ide, JSON.stringify(n.tokoh), ...n.baris.map((b) => b.teks)].join(' '))}`;
  const pesan = `Judul: ${n.judul}\nIde: ${n.ide}\nGaya diminta: ${n.gaya}\nTokoh: ${JSON.stringify(n.tokoh)}\n\nNaskah:\n${n.baris
    .map((b, i) => `${i + 1}. [${b.pembicara}]${b.emosi ? ` (${b.emosi})` : ''} ${b.teks}${b.catatan ? `  {catatan: ${b.catatan}}` : ''}`)
    .join('\n')}`;
  log(`${namaAI()} sedang mengarahkan visual ${n.baris.length} adegan…`);
  const j = ambilJson(await tanyaAI(system, [{role: 'user', content: pesan}], {json: true})) as {gaya?: string; desainBaru?: DesainKarakter[]; adegan?: Array<Partial<Adegan> & {no?: number}>; thumbnail?: Storyboard['thumbnail']};
  const arahan = j.adegan ?? [];
  if (arahan.length !== n.baris.length) log(`${namaAI()} mengarahkan ${arahan.length} dari ${n.baris.length} adegan; sisanya diarahkan otomatis.`, 'peringatan');
  const desainBaru = (j.desainBaru ?? []).filter((d) => d && d.id).map((d) => ({...d, id: slugTokoh(d.id)}));
  // Tokoh yang tidak dirancang Claude dirancang otomatis dari naskah (tidak diganti karakter lain).
  const siap = siapkanTokoh(n, pustaka, desainBaru);
  const peta = siap.peta;
  const cadangan = arahLokal(n, pustaka, () => {}, siap.desainBaru);
  const semuaBaru = [...siap.desainBaru, ...cadangan.desainBaru.filter((d) => !siap.desainBaru.some((x) => x.id === d.id))];
  const dikenal = new Set([...pustaka.map((d) => d.id), ...semuaBaru.map((d) => d.id)]);
  const cariId = (id: string) => (dikenal.has(id) ? id : peta[id] ?? peta[slugTokoh(id)] ?? siap.tokoh.find((t) => t.nama.toLowerCase() === id.toLowerCase())?.id);
  const adegan = n.baris.map((b, i) => {
    const a = arahan.find((x) => x.no === i + 1) ?? arahan[i];
    if (!a) return cadangan.storyboard.adegan[i];
    const karakter = (a.karakter ?? []).map((k) => ({...k, id: cariId(k.id) ?? k.id})).filter((k) => dikenal.has(k.id));
    if (!karakter.length) karakter.push(...(cadangan.storyboard.adegan[i]?.karakter ?? []));
    const pembicara = b.pembicara === 'narator' ? 'narator' : cariId(b.pembicara) ?? 'narator';
    const {no: _no, ...sisa} = a;
    return {...sisa, karakter, narasi: b.pembicara === 'narator' ? b.teks : `"${b.teks}"`, pembicara} as Partial<Adegan>;
  });
  const gaya = n.gaya || (j.gaya && PRESET[j.gaya] ? j.gaya : tebakGenre(n.ide));
  const sb = normalisasi({...storyboardKosong(n.judul, n.ide || n.judul, gaya), adegan: adegan as Adegan[], thumbnail: {adegan: j.thumbnail?.adegan ?? 0, teks: j.thumbnail?.teks ?? n.judul}});
  sb.karakter = [...new Set(sb.adegan.flatMap((a) => a.karakter.map((k) => k.id)))];
  const dipakai = new Set(sb.karakter);
  return {storyboard: sb, desainBaru: semuaBaru.filter((d) => dipakai.has(d.id)), sumber: mesinAI() ?? 'claude'};
}

/** Baris ayat → adegan melantunkan ayat itu (murattal qari asli + teks Arab & terjemahan di layar, tanpa suara AI). */
async function pasangAyat(n: Naskah, h: HasilArahan, log: Log) {
  let jumlah = 0;
  for (const [i, a] of h.storyboard.adegan.entries()) {
    const b = n.baris[i];
    if (!b?.ayat) continue;
    let {arab, terjemah} = b.ayat;
    if (!arab || !terjemah) {
      try {
        const t = await ambilAyat(b.ayat.surah, b.ayat.ayat);
        arab = arab || t.arab;
        terjemah = terjemah || t.terjemah;
      } catch (e) {
        log(`Teks ayat ${b.ayat.surah}:${b.ayat.ayat} belum bisa diambil (${e instanceof Error ? e.message : e}); diambil lagi saat membuat suara.`, 'peringatan');
      }
    }
    a.ayat = {surah: b.ayat.surah, ayat: b.ayat.ayat, arab, terjemah};
    a.narasi = terjemah || b.teks;
    a.pembicara = 'narator';
    a.emosi = undefined;
    // saat ayat dilantunkan tokoh diam & khusyuk (tidak menggerakkan mulut)
    for (const k of a.karakter) {
      k.bicara = false;
      if (k.ekspresi === 'senang' || k.ekspresi === 'marah' || k.ekspresi === 'licik') k.ekspresi = 'netral';
    }
    jumlah++;
  }
  if (jumlah) log(`${jumlah} adegan melantunkan ayat Al-Qur'an (murattal qari asli, teks Arab + terjemahan Kemenag).`, 'ok');
}

/** Emosi tiap baris naskah → emosi adegan (nada suara) + ekspresi wajah pembicara. */
function terapkanEmosi(n: Naskah, h: HasilArahan, log: Log): HasilArahan {
  let jumlah = 0;
  h.storyboard.adegan.forEach((a, i) => {
    const b = n.baris[i];
    const k = bacaEmosi(b?.emosi);
    if (!k) return;
    a.emosi = k;
    jumlah++;
    const ek = infoEmosi(k)!.ekspresi;
    const narasiJelas = ['sedih', 'takut', 'terkejut', 'senang', 'marah', 'sakit'].includes(ek);
    for (const c of a.karakter) if (c.id === a.pembicara || (a.pembicara === 'narator' && a.karakter.length === 1 && narasiJelas)) c.ekspresi = ek;
  });
  if (jumlah) log(`Emosi dari naskah dipakai di ${jumlah} adegan (ekspresi wajah + nada suara ElevenLabs).`, 'ok');
  return h;
}

export async function naskahKeStoryboard(n: Naskah, log: Log): Promise<HasilArahan> {
  if (!n.baris.some((b) => b.teks.trim())) throw new Error('Naskah masih kosong.');
  n = {...n, baris: n.baris.filter((b) => b.teks.trim())};
  // Baris tanpa emosi → ditebak dari kata & tanda bacanya; baris pertama (hook) selalu bernada memikat.
  const jenis = jenisHook({gaya: n.gaya, judul: n.judul, ide: n.ide, adegan: n.baris.map((b) => ({narasi: b.teks}))});
  n.baris = n.baris.map((b, i) => (b.emosi || b.ayat ? b : {...b, emosi: tebakEmosiBaris(b.teks, b.pembicara !== 'narator') ?? (i === 0 ? emosiHook(jenis) : undefined)}));
  const h = terapkanEmosi(n, await arahkan(n, log), log);
  await pasangAyat(n, h, log);
  pasangHook(h.storyboard, n.hook);
  if (n.musik && MUSIK_PER_ID[n.musik] && !h.storyboard.musik.gaya) h.storyboard.musik.gaya = n.musik;
  if (n.baris.some((b) => b.ayat)) h.storyboard.qari = n.qari && QARI.some((q) => q.id === n.qari) ? n.qari : QARI_BAWAAN;
  log(`Hook pembuka: "${h.storyboard.hook ?? ''}" (teks layar + kamera mendekat + hentakan suara).`, 'ok');
  return h;
}

async function arahkan(n: Naskah, log: Log): Promise<HasilArahan> {
  const pustaka = daftarDesainPustaka();
  if (adaAI()) {
    try {
      return await arahDenganClaude(n, pustaka, log);
    } catch (e) {
      logError('arahan visual ai', e);
      log(`${namaAI()} tidak bisa dipakai untuk arahan visual (${e instanceof Error ? e.message : e}). Memakai sutradara otomatis.`, 'peringatan');
    }
  }
  log('Sutradara otomatis menyusun latar, ekspresi, kamera, transisi, dan efek dari isi naskah…');
  return arahLokal(n, pustaka, log);
}
