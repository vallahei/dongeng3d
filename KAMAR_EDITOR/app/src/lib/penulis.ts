// Penulis naskah & storyboard.
// 1) Bila ANTHROPIC_API_KEY ada → Claude menulis naskah + storyboard (JSON) sesuai skema Kamar Editor.
// 2) Bila tidak → penulis lokal berbasis kerangka cerita (gratis & offline, hasil lebih generik).
import Anthropic from '@anthropic-ai/sdk';
import type {DesainKarakter, Storyboard, Adegan} from '../shared/tipe';
import {AKSI, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PROPERTI, TRANSISI, WAKTU} from '../shared/tipe';
import {normalisasi, storyboardKosong} from '../shared/storyboard';
import {PRESET} from '../shared/preset';
import {logError} from './log';

export interface HasilPenulis {
  storyboard: Storyboard;
  naskah: string; // markdown
  desainBaru: DesainKarakter[];
  sumber: 'claude' | 'lokal';
}

// ───────────────────────── Claude ─────────────────────────
function promptSistem(pustaka: DesainKarakter[]): string {
  return `Kamu adalah penulis & sutradara video animasi cerita pendek vertikal (TikTok/Reels/Shorts) berbahasa Indonesia untuk aplikasi "Kamar Editor".
Tugas: dari sebuah ide, tulis cerita dramatis dengan HOOK sangat kuat di 3 detik pertama, lalu pecah menjadi 8–15 adegan. Total narasi 550–900 karakter (±45–70 detik). Kalimat pendek, emosional, mudah diucapkan TTS. Akhiri dengan ajakan mengikuti.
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
    "karakter": [{"id": string, "x": 0..1, "y"?: 0.6..0.95, "skala"?: 0.6..1.3, "ekspresi": ${JSON.stringify(EKSPRESI)}, "aksi": ${JSON.stringify(AKSI)}, "menghadap"?: "kanan"|"kiri", "memegang"?: "pedang"|"tidak", "bicara"?: boolean, "masuk"?: "kiri"|"kanan"|"tidak"}],
    "properti"?: [{"jenis": ${JSON.stringify(PROPERTI)}, "x": 0..1, "y"?: 0..1, "skala"?: number}],
    "kamera": {"gerak": ${JSON.stringify(GERAK_KAMERA)}, "kekuatan"?: 0.5..1.5},
    "transisi": ${JSON.stringify(TRANSISI)},
    "partikel": ${JSON.stringify(PARTIKEL)},
    "sfx"?: [{"prompt": deskripsi efek suara singkat dalam bahasa Inggris, "pada": detik dari awal adegan, "durasi": 0.5..5, "volume": 0..1}]
  }],
  "thumbnail": {"adegan": indeks adegan paling dramatis, "teks": judul pendek yang memancing klik}
}

Aturan visual: maksimal 2 tokoh per adegan; tokoh yang bicara diberi "bicara": true; variasikan gerak kamera & transisi; pakai "kilat" untuk momen kejutan, "guncang" untuk aksi; partikel sesuai suasana. SFX hanya untuk momen penting (maks 6 di seluruh video).

DesainKarakter = {"id": kebab-case, "nama", "deskripsi", "kulit": hex, "rambut": hex, "gayaRambut": "acak"|"ikat"|"panjang"|"botak"|"kepang", "jenggot"?: "tidak"|"panjang"|"tipis", "baju": hex, "bajuAksen": hex, "celana": hex, "sepatu": hex, "sabuk": hex, "ikatKepala"?: hex, "topeng"?: boolean, "tambalan"?: boolean, "mata": hex, "tembus"?: boolean (roh/hantu)}.

Tokoh yang sudah ada di pustaka (pakai ulang bila cocok supaya konsisten antar video):
${pustaka.map((d) => `- ${d.id}: ${d.nama} — ${d.deskripsi ?? ''}`).join('\n')}`;
}

function ambilJson(teks: string): unknown {
  const a = teks.indexOf('{');
  const b = teks.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Balasan Claude tidak berisi JSON');
  return JSON.parse(teks.slice(a, b + 1));
}

async function tulisDenganClaude(ide: string, gaya: string | undefined, pustaka: DesainKarakter[]): Promise<HasilPenulis> {
  const client = new Anthropic();
  const stream = client.messages.stream({
    model: process.env.KAMAR_MODEL_CLAUDE || 'claude-opus-5-5',
    max_tokens: 32000,
    thinking: {type: 'adaptive'},
    output_config: {effort: 'medium'},
    system: promptSistem(pustaka),
    messages: [{role: 'user', content: `Ide cerita: ${ide}\n${gaya ? `Gaya yang diminta: ${gaya}` : 'Pilih gaya yang paling cocok.'}`}],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('Claude menolak menulis cerita ini. Coba ide lain.');
  const teks = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  const j = ambilJson(teks) as Partial<Storyboard> & {desainBaru?: DesainKarakter[]};
  const desainBaru = (j.desainBaru ?? []).filter((d) => d && d.id);
  const sb = normalisasi({...storyboardKosong(j.judul ?? ide, ide, gaya ?? j.gaya), ...j, ide, gaya: gaya ?? j.gaya});
  sb.karakter = [...new Set(sb.adegan.flatMap((a) => a.karakter.map((k) => k.id)))];
  return {storyboard: sb, naskah: naskahDariStoryboard(sb), desainBaru, sumber: 'claude'};
}

// ───────────────────────── Penulis lokal ─────────────────────────
function tebakGenre(ide: string): 'kultivasi' | 'horor-ringan' | 'dongeng-anak' | 'kartun-flat' {
  const s = ide.toLowerCase();
  if (/(pedang|pendekar|silat|kultivasi|sekte|naga|dewa|jurus|kerajaan|ksatria)/.test(s)) return 'kultivasi';
  if (/(hantu|horor|seram|angker|kuntilanak|pocong|arwah|misteri|gaib)/.test(s)) return 'horor-ringan';
  if (/(anak|dongeng|kancil|kelinci|peri|hewan|putri)/.test(s)) return 'dongeng-anak';
  return 'kartun-flat';
}

/** Pisahkan "subjek" dan "predikat" secara sederhana dari kalimat ide. */
function urai(ide: string): {subjek: string; predikat: string} {
  const kata = ide.trim().replace(/[.!?]+$/, '').split(/\s+/);
  const i = kata.findIndex((k, n) => n > 0 && /^(me|mem|men|meng|meny|ber|ter|di|jadi|pergi|ingin|harus)[a-z]{2,}/i.test(k));
  if (i <= 0) return {subjek: 'seorang pemuda', predikat: ide.trim().replace(/[.!?]+$/, '')};
  return {subjek: kata.slice(0, i).join(' ').toLowerCase(), predikat: kata.slice(i).join(' ')};
}

function tulisLokal(ide: string, gayaDiminta?: string): HasilPenulis {
  const gaya = gayaDiminta && PRESET[gayaDiminta] ? gayaDiminta : tebakGenre(ide);
  const {subjek, predikat} = urai(ide);
  const pred1 = predikat.split(/\s+dan\s+/i)[0];
  const s = ide.toLowerCase();
  const tempat = /gua|goa/.test(s) ? 'gua' : /hutan|bambu/.test(s) ? 'hutan-bambu' : /gunung|puncak|langit/.test(s) ? 'puncak' : 'desa';
  const horor = gaya === 'horor-ringan';
  const pedang = /pedang|senjata|pusaka/.test(s);
  const pro = 'raka';
  const mentor = 'kakek-roh';
  const musuh = 'bandit';
  const Subjek = subjek.charAt(0).toUpperCase() + subjek.slice(1);
  const A = (x: Partial<Adegan>): Partial<Adegan> => x;
  const adegan: Partial<Adegan>[] = [
    A({narasi: `Tak ada yang menyangka... ${subjek} ini akan mengubah takdirnya selamanya.`, latar: 'desa', waktu: 'pagi', karakter: [{id: pro, x: 0.5, ekspresi: 'sedih', aksi: 'menunduk'}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'kilat', partikel: 'debu', sfx: [{prompt: 'deep cinematic boom hit', pada: 0, durasi: 2, volume: 0.7}]}),
    A({narasi: `Inilah kisah ${subjek}. Hidupnya sederhana, tapi hatinya penuh mimpi.`, latar: 'desa', waktu: 'siang', karakter: [{id: pro, x: 0.55, ekspresi: 'netral', aksi: 'berjalan', masuk: 'kiri'}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan'}, transisi: 'geser', partikel: 'debu'}),
    A({narasi: `Sampai suatu hari, takdir menuntunnya ke tempat yang tak pernah ia bayangkan.`, latar: tempat === 'desa' ? 'hutan-bambu' : tempat, waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'takut', aksi: 'terkejut'}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'pudar', partikel: horor ? 'kunang' : 'daun'}),
    A({narasi: `Di sanalah ia ${pred1}.`, latar: tempat, waktu: tempat === 'gua' ? 'malam' : 'senja', karakter: [{id: pro, x: 0.25, ekspresi: 'terkejut', aksi: 'terkejut', skala: 0.9}] as Adegan['karakter'], properti: pedang ? [{jenis: 'pedang-batu', x: 0.68, y: 0.84}] : [{jenis: 'cahaya-ilahi', x: 0.68, y: 0.88}], kamera: {gerak: 'zoom-in'}, transisi: 'gelap', partikel: 'cahaya', sfx: [{prompt: 'mystical shimmering magical hum', pada: 0.3, durasi: 3, volume: 0.6}]}),
    A({narasi: `"Apakah ini... jawaban dari semua doaku?"`, pembicara: pro, latar: tempat, waktu: tempat === 'gua' ? 'malam' : 'senja', karakter: [{id: pro, x: 0.45, ekspresi: 'netral', aksi: 'menunjuk', bicara: true}] as Adegan['karakter'], kamera: {gerak: 'pan-kanan', kekuatan: 0.6}, transisi: 'potong', partikel: 'cahaya'}),
    A({narasi: `"Hanya hati yang tulus yang pantas menerimanya, anak muda."`, pembicara: mentor, latar: tempat, waktu: 'malam', karakter: [{id: mentor, x: 0.55, y: 0.8, ekspresi: 'senang', aksi: 'bicara', menghadap: 'kiri', bicara: true}] as Adegan['karakter'], properti: [{jenis: 'cahaya-ilahi', x: 0.55, y: 0.9}], kamera: {gerak: 'zoom-out'}, transisi: 'kilat', partikel: 'energi'}),
    A({narasi: `Namun bahaya datang. ${horor ? 'Sosok gelap' : 'Musuh'} mengincar semua yang ia sayangi.`, latar: 'desa', waktu: 'malam', karakter: [{id: musuh, x: 0.6, ekspresi: 'licik', aksi: 'menunjuk', menghadap: 'kiri'}] as Adegan['karakter'], properti: [{jenis: 'gubuk-terbakar', x: 0.2, y: 0.8}], kamera: {gerak: 'pan-kiri'}, transisi: 'gelap', partikel: 'api', sfx: [{prompt: 'village raid at night, fire crackling', pada: 0, durasi: 3, volume: 0.6}]}),
    A({narasi: `Kali ini ia tidak lari. Ia berdiri... dan melawan!`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.3, ekspresi: 'tekad', aksi: 'siaga', memegang: pedang ? 'pedang' : 'tidak', skala: 0.9}, {id: musuh, x: 0.74, ekspresi: 'terkejut', aksi: 'terkejut', menghadap: 'kiri', skala: 0.9}] as Adegan['karakter'], kamera: {gerak: 'zoom-in'}, transisi: 'geser', partikel: 'api'}),
    A({narasi: `Satu serangan penuh keberanian... dan kegelapan pun sirna!`, latar: 'desa', waktu: 'malam', karakter: [{id: pro, x: 0.32, ekspresi: 'marah', aksi: 'menyerang', memegang: pedang ? 'pedang' : 'tidak', skala: 0.9}, {id: musuh, x: 0.78, ekspresi: 'takut', aksi: 'berlari', skala: 0.85}] as Adegan['karakter'], kamera: {gerak: 'guncang'}, transisi: 'kilat', partikel: 'energi', sfx: [{prompt: 'powerful sword slash whoosh', pada: 0.3, durasi: 1.5, volume: 0.9}]}),
    A({narasi: `Dan begitulah, ${subjek} ${predikat}. Ikuti untuk kisah selanjutnya!`, latar: 'puncak', waktu: 'senja', karakter: [{id: pro, x: 0.5, ekspresi: 'senang', aksi: pedang ? 'angkat-pedang' : 'bicara', memegang: pedang ? 'pedang' : 'tidak'}] as Adegan['karakter'], kamera: {gerak: 'zoom-out'}, transisi: 'pudar', partikel: 'cahaya', durasiTambahan: 0.8}),
  ];
  const judul = Subjek.split(' ').slice(0, 5).join(' ');
  const sb = normalisasi({...storyboardKosong(judul, ide, gaya), adegan: adegan as Adegan[], karakter: [pro, mentor, musuh], thumbnail: {adegan: 7, teks: judul}});
  return {storyboard: sb, naskah: naskahDariStoryboard(sb), desainBaru: [], sumber: 'lokal'};
}

export function naskahDariStoryboard(sb: Storyboard): string {
  const baris = sb.adegan.map((a, i) => `${i + 1}. ${a.pembicara !== 'narator' ? `**${a.pembicara.toUpperCase()}:** ` : ''}${a.narasi}`);
  return `# ${sb.judul}\n\n**Ide:** ${sb.ide}\n**Gaya:** ${PRESET[sb.gaya]?.nama ?? sb.gaya} · 9:16\n\n## Naskah narasi\n\n${baris.join('\n')}\n`;
}

export async function tulisCerita(ide: string, gaya: string | undefined, pustaka: DesainKarakter[], log: (s: string) => void): Promise<HasilPenulis> {
  if ((process.env.ANTHROPIC_API_KEY ?? '').trim()) {
    try {
      log('Claude sedang menulis naskah & storyboard...');
      return await tulisDenganClaude(ide, gaya, pustaka);
    } catch (e) {
      logError('penulis claude', e);
      log(`Claude tidak bisa dipakai (${e instanceof Error ? e.message : e}). Beralih ke penulis lokal.`);
    }
  } else {
    log('ANTHROPIC_API_KEY kosong → memakai penulis lokal (kerangka cerita). Isi kunci di .env agar Claude yang menulis.');
  }
  return tulisLokal(ide, gaya);
}
