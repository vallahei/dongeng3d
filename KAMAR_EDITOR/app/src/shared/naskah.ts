// Penulis Naskah: tipe & fungsi murni (dipakai server, CLI, dan dashboard).
import type {Adegan, AyatAdegan} from './tipe';
import {labelAyat, perkiraanDurasiAyat} from './quran';

/** ±13,5 karakter narasi per detik video (termasuk jeda antaradegan; diukur dari render 2 menit). */
export const KARAKTER_PER_DETIK = 13.5;
export const DURASI_MIN = 30;
export const DURASI_MAKS = 300;

export interface RencanaDurasi {
  detik: number;
  adeganMin: number;
  adeganMaks: number;
  karakterMin: number;
  karakterMaks: number;
  sfxMaks: number;
}

export function rencanaDurasi(detik = 60): RencanaDurasi {
  const d = Math.min(DURASI_MAKS, Math.max(DURASI_MIN, Math.round(detik)));
  const adegan = d / 4.6;
  return {
    detik: d,
    adeganMin: Math.max(Math.min(8, Math.floor(adegan)), Math.floor(adegan * 0.85)),
    adeganMaks: Math.max(Math.min(12, Math.ceil(adegan * 1.3)), Math.ceil(adegan * 1.15)),
    karakterMin: Math.round(d * KARAKTER_PER_DETIK * 0.97),
    karakterMaks: Math.round(d * KARAKTER_PER_DETIK * 1.12),
    sfxMaks: Math.max(4, Math.round((d / 60) * 5)),
  };
}

/** "1 menit 30 detik", "45 detik", "2 menit". */
export function fmtDurasi(detik: number): string {
  const d = Math.max(0, Math.round(detik));
  const m = Math.floor(d / 60);
  const s = d % 60;
  if (!m) return `${s} detik`;
  return s ? `${m} menit ${s} detik` : `${m} menit`;
}

/** "1:05" */
export const fmtJam = (detik: number) => {
  const d = Math.max(0, Math.round(detik));
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
};

export interface TokohNaskah {
  id: string; // kebab-case; sama dengan id di pustaka/karakter bila tokohnya sudah ada
  nama: string;
  peran?: string; // "tokoh utama", "guru", "penjahat", ...
  deskripsi?: string; // penampilan (dipakai untuk membuat desain karakter baru)
  suara?: string; // gambaran suara: "berat, berwibawa", "lembut", "serak tua" (untuk memilih voice ElevenLabs)
}

export interface BarisNaskah {
  id: string;
  pembicara: string; // 'narator' atau id tokoh
  teks: string; // kalimat yang diucapkan TTS
  catatan?: string; // arahan sutradara singkat (tempat/suasana/aksi) — tidak diucapkan
  emosi?: string; // cara bicara: marah, sedih, berbisik, tegas, … (tidak diucapkan)
  /** Arahan visual siap pakai (dari penulis lokal / video asal). Dipakai saat naskah dijadikan video. */
  visual?: Partial<Adegan>;
  /** Baris ini = lantunan satu ayat Al-Qur'an (murattal qari asli, bukan suara AI). teks = terjemahannya. */
  ayat?: AyatAdegan;
}

export interface Naskah {
  versi: 1;
  id: string;
  judul: string;
  ide: string;
  gaya: string; // id preset
  durasi: number; // target detik
  nada?: string;
  /** teks layar pemikat 3 detik pertama (maks ±8 kata) */
  hook?: string;
  /** id gaya musik (shared/musik.ts) yang disarankan penulis; kosong = otomatis */
  musik?: string;
  /** qari pelantun baris ayat (id di shared/quran.ts QARI); kosong = qari bawaan */
  qari?: string;
  tokoh: TokohNaskah[];
  baris: BarisNaskah[];
  sumber: 'gemini' | 'claude' | 'gratis' | 'lokal' | 'manual';
  dibuat: string;
  diubah: string;
  proyek?: string; // nama proyek video terakhir yang dibuat dari naskah ini
  riset?: RisetNaskah; // bahan dari "Cari Inspirasi Otomatis"
  /** Catatan untuk pengguna bila naskah mungkin tidak setia pada judul (mis. AI tidak bisa dipakai). */
  peringatan?: string;
}

export interface SumberRiset {
  judul: string;
  url: string;
}

export interface RisetNaskah {
  mesin: 'claude-web' | 'gemini-web' | 'wikipedia';
  tema?: string;
  jenis?: string;
  judul: string;
  ringkasan: string;
  sumber: SumberRiset[];
}

/** Jenis cerita untuk "Cari Inspirasi Otomatis" (kunci = kata pencarian tambahan). */
export const JENIS_INSPIRASI: Record<string, {label: string; kunci: string}> = {
  'cerita-rakyat': {label: 'Cerita rakyat & legenda Nusantara', kunci: 'cerita rakyat legenda'},
  misteri: {label: 'Misteri, mitos & kisah seram', kunci: 'legenda misteri mitos'},
  fabel: {label: 'Fabel / dongeng hewan', kunci: 'fabel dongeng hewan'},
  sejarah: {label: 'Kisah sejarah & tokoh', kunci: 'kisah sejarah tokoh'},
  inspiratif: {label: 'Kisah nyata inspiratif', kunci: 'kisah nyata inspiratif'},
  mitologi: {label: 'Mitologi & fantasi dunia', kunci: 'mitologi'},
};

export const NADA = ['dramatis', 'menegangkan', 'lucu', 'menyentuh', 'misterius', 'epik', 'santai'] as const;

export const idBaris = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Panjang teks yang benar-benar diucapkan (tanpa tanda kutip & spasi berlebih). */
export const panjangUcapan = (teks: string) => teks.replace(/\s+/g, ' ').trim().length;

/** Lama satu baris (detik). Baris ayat = lama bacaan murattal (tartil), bukan panjang terjemahannya. */
export const detikBaris = (teks: string, ayat?: AyatAdegan) => (ayat ? perkiraanDurasiAyat(ayat.arab) + 0.6 : panjangUcapan(teks) / KARAKTER_PER_DETIK);

/** karakter = yang dibacakan suara AI (baris ayat tidak memakai kuota ElevenLabs); detik = perkiraan panjang video. */
export function estimasiNaskah(n: Pick<Naskah, 'baris'>): {karakter: number; detik: number; dialog: number} {
  const karakter = n.baris.reduce((x, b) => x + (b.ayat ? 0 : panjangUcapan(b.teks)), 0);
  const detikAyat = n.baris.reduce((x, b) => x + (b.ayat ? detikBaris(b.teks, b.ayat) : 0), 0);
  return {karakter, detik: karakter / KARAKTER_PER_DETIK + detikAyat, dialog: n.baris.filter((b) => b.pembicara !== 'narator').length};
}

export type StatusDurasi = 'kurang' | 'pas' | 'lebih';

/** Pas = dalam -10%…+12% dari target. */
export function statusDurasi(detik: number, target: number): StatusDurasi {
  if (detik < target * 0.9) return 'kurang';
  if (detik > target * 1.12) return 'lebih';
  return 'pas';
}

export function namaPembicara(n: Pick<Naskah, 'tokoh'>, id: string): string {
  if (id === 'narator') return 'Narator';
  return n.tokoh.find((t) => t.id === id)?.nama ?? id;
}

export const slugTokoh = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'tokoh';

// ───────────────────────── Ekspor ─────────────────────────
export function naskahKeMarkdown(n: Naskah): string {
  const e = estimasiNaskah(n);
  const baris = n.baris.map((b, i) => {
    const sp = b.pembicara !== 'narator' ? `**${namaPembicara(n, b.pembicara).toUpperCase()}${b.emosi ? ` (${b.emosi})` : ''}:** ` : b.emosi ? `(${b.emosi}) ` : '';
    const cat = b.catatan ? `  \n   _[${b.catatan}]_` : '';
    if (b.ayat) return `${i + 1}. 📖 **${labelAyat(b.ayat.surah, b.ayat.ayat)}** ${b.ayat.arab ?? ''}  \n   _${b.teks}_`;
    return `${i + 1}. ${sp}${b.teks}${cat}`;
  });
  const tokoh = n.tokoh.map((t) => `- **${t.nama}**${t.peran ? ` — ${t.peran}` : ''}${t.deskripsi ? `. ${t.deskripsi}` : ''}${t.suara && !/suara\s*:/i.test(t.deskripsi ?? '') ? `. Suara: ${t.suara}` : ''}`);
  return `# ${n.judul}

**Ide:** ${n.ide}
**Target durasi:** ${fmtDurasi(n.durasi)} · **Perkiraan:** ${fmtDurasi(e.detik)} (${e.karakter.toLocaleString('id')} karakter, ${n.baris.length} adegan)${n.nada ? `\n**Nada:** ${n.nada}` : ''}${n.hook ? `\n**Hook layar:** ${n.hook}` : ''}${n.musik ? `\n**Musik:** ${n.musik}` : ''}

## Naskah narasi

${baris.join('\n')}
${tokoh.length ? `\n## Tokoh\n${tokoh.join('\n')}\n` : ''}${
    n.riset
      ? `\n## Sumber inspirasi\n${n.riset.ringkasan ? `${n.riset.ringkasan}\n\n` : ''}${n.riset.sumber.map((x) => `- [${x.judul}](${x.url})`).join('\n')}\n`
      : ''
  }`;
}

/** Teks polos untuk dibaca / teleprompter / ditempel ke aplikasi lain. */
export function naskahKeTeks(n: Naskah): string {
  return `${n.judul.toUpperCase()}\n\n${n.baris.map((b) => (b.ayat ? `[${labelAyat(b.ayat.surah, b.ayat.ayat)}] ${b.ayat.arab ?? ''}\n${b.teks}` : b.pembicara !== 'narator' ? `${namaPembicara(n, b.pembicara).toUpperCase()}: ${b.teks}` : b.teks)).join('\n\n')}\n`;
}

// ───────────────────────── Impor ─────────────────────────
/**
 * Ubah teks bebas menjadi baris naskah. Mengenali:
 *   "1. Narasi...", "- narasi", "RAKA: dialog", "**RAKA:** dialog", "[catatan]" / "_[catatan]_" di baris sendiri,
 *   judul "# Judul". Paragraf panjang dipecah per 1–2 kalimat.
 */
const BUKAN_TOKOH = /^(narator|narasi|narrator|naratorr|voice ?over|vo|catatan|adegan|scene|latar|setting|visual|sfx|musik|transisi|kamera)$/i;

/** Pisahkan "Pakaian: … Aksesoris: … Suara: …" dari deskripsi tokoh. */
function uraiTokoh(nama: string, sisa: string): Omit<TokohNaskah, 'id'> {
  const teks = sisa.replace(/\*\*/g, '').replace(/^[\s—–:-]+/, '').trim();
  const suara = /\bsuara(?:nya)?\s*[:=]\s*([^.;\n]+)/i.exec(teks)?.[1]?.trim();
  // peran = potongan pertama sebelum titik/koma/label "Pakaian:"
  const m = /^([^.,;]*?)(?:[.,;]\s+|\s+(?=(?:pakaian|busana|kostum|penampilan|aksesoris|ciri|usia|suara)\s*:)|$)([\s\S]*)$/i.exec(teks);
  const awal = (m?.[1] ?? '').trim();
  const labelAwal = /^(pakaian|busana|kostum|penampilan|aksesoris|ciri|usia|suara)\s*:/i.test(awal);
  const peran = labelAwal ? undefined : awal.replace(/^\((.*)\)$/, '$1') || undefined;
  const deskripsi = (labelAwal ? teks : (m?.[2] ?? '')).trim().replace(/\s+/g, ' ');
  return {nama: nama.trim(), peran: peran?.slice(0, 60), deskripsi: deskripsi || undefined, suara: suara || undefined};
}

/** Ambil arahan di depan teks: "[gua · malam]" → catatan, "(marah)" → emosi. Mengembalikan sisa teks. */
function arahanDepan(l: string): {teks: string; catatan?: string; emosi?: string} {
  let catatan: string | undefined;
  let emosi: string | undefined;
  for (let k = 0; k < 4; k++) {
    const c = /^[_*]*\[([^\]]+)\][_*]*\s*/.exec(l);
    if (c) {
      catatan = catatan ? `${catatan} · ${c[1].trim()}` : c[1].trim();
      l = l.slice(c[0].length);
      continue;
    }
    const e = /^[_*]*\(([^)]{1,60})\)[_*]*\s*/.exec(l);
    if (e) {
      emosi = emosi ?? e[1].trim();
      l = l.slice(e[0].length);
      continue;
    }
    break;
  }
  return {teks: l, catatan, emosi};
}

/** Buang arahan panggung di tengah teks ("(menghela napas)", "*tersenyum*") agar tidak dibacakan TTS. */
function bersihkanUcapan(t: string): {teks: string; arahan?: string} {
  let arahan: string | undefined;
  const teks = t
    .replace(/\s*[(\[]([^)\]]{1,60})[)\]]\s*/g, (_, x: string) => ((arahan = arahan ?? x.trim()), ' '))
    .replace(/(^|\s)[*_]([^*_]{2,60})[*_](?=\s|$|[.,!?])/g, (_, a: string, x: string) => ((arahan = arahan ?? x.trim()), a))
    .replace(/\*\*/g, '')
    .replace(/^["“”']+|["“”']+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return {teks, arahan};
}

/**
 * Urai naskah teks bebas / markdown (dari Gemini, ChatGPT, Claude, atau ketikan sendiri).
 * Dikenali: "# Judul", bagian "## Tokoh" (- **Nama** — peran. Pakaian: … Aksesoris: … Suara: …),
 * baris "NAMA: dialog", "NAMA (emosi): dialog", "**Nama** (emosi): dialog", "[tempat · waktu]" dan "(emosi)" di depan narasi.
 */
export function uraiTeksNaskah(teks: string): {judul?: string; ide?: string; hook?: string; musik?: string; tokoh: TokohNaskah[]; baris: BarisNaskah[]} {
  const tokoh = new Map<string, TokohNaskah>();
  const baris: BarisNaskah[] = [];
  let judul: string | undefined;
  let ide: string | undefined;
  let hook: string | undefined;
  let musik: string | undefined;
  let bagianTokoh = false;
  let catatanTunda: string | undefined;
  const cariId = (nama: string) => {
    const slug = slugTokoh(nama);
    return [...tokoh.keys()].find((k) => k === slug || slug.startsWith(`${k}-`) || k.startsWith(`${slug}-`)) ?? slug;
  };
  for (let l of teks.replace(/\r/g, '').split('\n')) {
    l = l.trim();
    if (!l || /^(-{3,}|\*{3,}|_{3,})$/.test(l)) continue;
    const h = /^#{1,6}\s+(.*)$/.exec(l);
    if (h) {
      const isi = h[1].replace(/\*\*/g, '').trim();
      if (!judul && /^#\s/.test(l)) judul = isi.replace(/^judul\s*:\s*/i, '');
      bagianTokoh = /tokoh|karakter|pemeran|characters?|cast/i.test(isi);
      continue;
    }
    const judulTebal = /^\*\*judul\s*:?\*\*\s*:?\s*(.+)$/i.exec(l);
    if (judulTebal) {
      judul = judul ?? judulTebal[1].replace(/\*\*/g, '').trim();
      continue;
    }
    if (bagianTokoh) {
      // "- **Raka** — tokoh utama. Pakaian: … Aksesoris: … Suara: …"  atau  "- Raka: tokoh utama, …"
      const t = /^(?:[-*•]|\d+[.)])\s*(?:\*\*(.+?)\*\*|([A-Za-zÀ-ÿ][\wÀ-ÿ .'-]{0,30}?)\s*(?=[—–:]))\s*(?:\(([^)]*)\))?\s*[—–:-]?\s*([\s\S]*)$/.exec(l);
      if (t) {
        const nama = (t[1] ?? t[2] ?? '').replace(/[:：]$/, '').trim();
        if (nama) {
          const id = cariId(nama);
          const info = uraiTokoh(nama, `${t[3] ? `${t[3]}. ` : ''}${t[4] ?? ''}`);
          const lama = tokoh.get(id);
          tokoh.set(id, {id, ...info, nama: lama?.nama ?? info.nama});
        }
      } else if (tokoh.size) {
        // baris lanjutan deskripsi tokoh terakhir ("  Pakaian: …")
        const akhir = [...tokoh.values()].pop()!;
        const tambahan = l.replace(/^[-*•]\s*/, '').replace(/\*\*/g, '');
        akhir.deskripsi = [akhir.deskripsi, tambahan].filter(Boolean).join('. ');
        const s = /\bsuara(?:nya)?\s*[:=]\s*([^.;\n]+)/i.exec(tambahan)?.[1]?.trim();
        if (s) akhir.suara = s;
      }
      continue;
    }
    const meta = /^\*\*(ide|gaya|hook[^*]*|target durasi|durasi|nada|genre|logline|musik)\s*:?\*\*\s*:?\s*(.*)$/i.exec(l);
    if (meta) {
      if (/^(ide|logline)/i.test(meta[1])) ide = meta[2].trim();
      else if (/^hook/i.test(meta[1])) hook = meta[2].replace(/\*\*/g, '').trim() || undefined;
      else if (/^musik/i.test(meta[1])) musik = meta[2].replace(/\*\*/g, '').trim() || undefined;
      continue;
    }
    // Baris arahan saja: "[gua · malam]" → catatan untuk baris berikutnya (format lama: baris sebelumnya).
    const cat = /^([_*]*)\[(.+)\][_*]*$/.exec(l);
    if (cat) {
      // "_[…]_" (format ekspor Kamar Editor) = catatan baris sebelumnya; "[…]" polos = judul adegan berikutnya.
      if (cat[1] && baris.length) baris[baris.length - 1].catatan = cat[2].trim();
      else catatanTunda = cat[2].trim();
      continue;
    }
    l = l.replace(/^(\d+[.)]|[-*•])\s+/, '');
    const depan = arahanDepan(l);
    l = depan.teks;
    let pembicara = 'narator';
    let emosi = depan.emosi;
    // NAMA: …  | NAMA (emosi): …  | **NAMA** (emosi): …  | **NAMA (emosi):** …
    const d = /^\*{0,2}([A-Za-zÀ-ÿ][\wÀ-ÿ .'-]{0,30}?)\*{0,2}\s*(?:\(([^)]{1,60})\))?\s*\*{0,2}\s*[:：]\s*\*{0,2}\s*([\s\S]+)$/.exec(l);
    if (d && d[1].trim().split(/\s+/).length <= 3 && !/^(catatan|note|sfx|musik|transisi|kamera|visual|latar|setting)$/i.test(d[1].trim())) {
      const nama = d[1].trim();
      emosi = d[2]?.trim() || emosi;
      if (!BUKAN_TOKOH.test(nama)) {
        const id = cariId(nama);
        if (!tokoh.has(id)) tokoh.set(id, {id, nama: nama.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase())});
        pembicara = id;
      }
      l = d[3].trim();
      const lagi = arahanDepan(l);
      l = lagi.teks;
      emosi = emosi ?? lagi.emosi;
      if (lagi.catatan) depan.catatan = depan.catatan ? `${depan.catatan} · ${lagi.catatan}` : lagi.catatan;
    } else if (d && /^(catatan|note|sfx|musik|transisi|kamera|visual|latar|setting)$/i.test(d[1].trim())) {
      // "Visual: …" / "Latar: …" → catatan sutradara, bukan teks yang diucapkan
      const isi = d[3].replace(/\*\*/g, '').trim();
      if (baris.length && !/^(sfx|musik)$/i.test(d[1].trim())) baris[baris.length - 1].catatan = [baris[baris.length - 1].catatan, isi].filter(Boolean).join(' · ');
      continue;
    }
    const bersih = bersihkanUcapan(l);
    l = bersih.teks;
    emosi = emosi ?? bersih.arahan;
    if (!l) continue;
    const catatan = [catatanTunda, depan.catatan].filter(Boolean).join(' · ') || undefined;
    catatanTunda = undefined;
    // pecah paragraf panjang narator menjadi potongan 1–2 kalimat (±90 karakter)
    const potong = pembicara === 'narator' && l.length > 140 ? pecahKalimat(l) : [l];
    potong.forEach((p, k) => baris.push({id: idBaris(), pembicara, teks: p, ...(k === 0 && catatan ? {catatan} : {}), ...(emosi ? {emosi: emosi.slice(0, 40)} : {})}));
  }
  // Catatan yang ditulis SETELAH baris terakhir (format lama) ditempel ke baris itu.
  if (catatanTunda && baris.length) baris[baris.length - 1].catatan = baris[baris.length - 1].catatan ?? catatanTunda;
  return {judul, ide, hook, musik, tokoh: [...tokoh.values()], baris};
}

function pecahKalimat(t: string): string[] {
  const kal = t.match(/[^.!?…]+(?:[.!?…]+["”']?|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];
  const hasil: string[] = [];
  let buf = '';
  for (const k of kal) {
    if (buf && (buf + ' ' + k).length > 100) {
      hasil.push(buf);
      buf = k;
    } else buf = buf ? `${buf} ${k}` : k;
  }
  if (buf) hasil.push(buf);
  return hasil;
}
