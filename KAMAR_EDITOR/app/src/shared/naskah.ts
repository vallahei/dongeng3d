// Penulis Naskah: tipe & fungsi murni (dipakai server, CLI, dan dashboard).
import type {Adegan} from './tipe';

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
}

export interface BarisNaskah {
  id: string;
  pembicara: string; // 'narator' atau id tokoh
  teks: string; // kalimat yang diucapkan TTS
  catatan?: string; // arahan sutradara singkat (tempat/suasana/aksi) — tidak diucapkan
  /** Arahan visual siap pakai (dari penulis lokal / video asal). Dipakai saat naskah dijadikan video. */
  visual?: Partial<Adegan>;
}

export interface Naskah {
  versi: 1;
  id: string;
  judul: string;
  ide: string;
  gaya: string; // id preset
  durasi: number; // target detik
  nada?: string;
  tokoh: TokohNaskah[];
  baris: BarisNaskah[];
  sumber: 'claude' | 'lokal' | 'manual';
  dibuat: string;
  diubah: string;
  proyek?: string; // nama proyek video terakhir yang dibuat dari naskah ini
  riset?: RisetNaskah; // bahan dari "Cari Inspirasi Otomatis"
}

export interface SumberRiset {
  judul: string;
  url: string;
}

export interface RisetNaskah {
  mesin: 'claude-web' | 'wikipedia';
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

export const detikBaris = (teks: string) => panjangUcapan(teks) / KARAKTER_PER_DETIK;

export function estimasiNaskah(n: Pick<Naskah, 'baris'>): {karakter: number; detik: number; dialog: number} {
  const karakter = n.baris.reduce((x, b) => x + panjangUcapan(b.teks), 0);
  return {karakter, detik: karakter / KARAKTER_PER_DETIK, dialog: n.baris.filter((b) => b.pembicara !== 'narator').length};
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
    const sp = b.pembicara !== 'narator' ? `**${namaPembicara(n, b.pembicara).toUpperCase()}:** ` : '';
    const cat = b.catatan ? `  \n   _[${b.catatan}]_` : '';
    return `${i + 1}. ${sp}${b.teks}${cat}`;
  });
  const tokoh = n.tokoh.map((t) => `- **${t.nama}**${t.peran ? ` — ${t.peran}` : ''}${t.deskripsi ? `. ${t.deskripsi}` : ''}`);
  return `# ${n.judul}

**Ide:** ${n.ide}
**Target durasi:** ${fmtDurasi(n.durasi)} · **Perkiraan:** ${fmtDurasi(e.detik)} (${e.karakter.toLocaleString('id')} karakter, ${n.baris.length} adegan)${n.nada ? `\n**Nada:** ${n.nada}` : ''}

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
  return `${n.judul.toUpperCase()}\n\n${n.baris.map((b) => (b.pembicara !== 'narator' ? `${namaPembicara(n, b.pembicara).toUpperCase()}: ${b.teks}` : b.teks)).join('\n\n')}\n`;
}

// ───────────────────────── Impor ─────────────────────────
/**
 * Ubah teks bebas menjadi baris naskah. Mengenali:
 *   "1. Narasi...", "- narasi", "RAKA: dialog", "**RAKA:** dialog", "[catatan]" / "_[catatan]_" di baris sendiri,
 *   judul "# Judul". Paragraf panjang dipecah per 1–2 kalimat.
 */
export function uraiTeksNaskah(teks: string): {judul?: string; ide?: string; tokoh: TokohNaskah[]; baris: BarisNaskah[]} {
  const tokoh = new Map<string, TokohNaskah>();
  const baris: BarisNaskah[] = [];
  let judul: string | undefined;
  let ide: string | undefined;
  let bagianTokoh = false;
  for (let l of teks.replace(/\r/g, '').split('\n')) {
    l = l.trim();
    if (!l) continue;
    const h = /^#{1,6}\s+(.*)$/.exec(l);
    if (h) {
      if (!judul && /^#\s/.test(l)) judul = h[1].trim();
      bagianTokoh = /tokoh|karakter|pemeran/i.test(h[1]);
      continue;
    }
    if (bagianTokoh) {
      // "- **Raka** — tokoh utama. Penampilan..." → peran/deskripsi tokoh
      const t = /^[-*•]\s*\*\*(.+?)\*\*\s*[—–-]?\s*(.*)$/.exec(l);
      if (t) {
        const slug = slugTokoh(t[1]);
        const id = [...tokoh.keys()].find((k) => k === slug || slug.startsWith(`${k}-`) || k.startsWith(`${slug}-`)) ?? slug;
        const [peran, ...desk] = t[2].replace(/\s*\(.*?\)\s*/g, ' ').split(/[,.]\s+/);
        const lama = tokoh.get(id);
        tokoh.set(id, {id, nama: lama?.nama ?? t[1].trim(), peran: peran?.trim() || undefined, deskripsi: desk.join(', ').trim() || undefined});
      }
      continue;
    }
    const meta = /^\*\*(ide|gaya|hook[^*]*|target durasi|nada)\s*:?\*\*\s*:?\s*(.*)$/i.exec(l);
    if (meta) {
      if (/^ide/i.test(meta[1])) ide = meta[2].trim();
      continue;
    }
    const cat = /^_?\[(.+)\]_?$/.exec(l);
    if (cat) {
      if (baris.length) baris[baris.length - 1].catatan = cat[1].trim();
      continue;
    }
    l = l.replace(/^(\d+[.)]|[-*•])\s+/, '');
    let pembicara = 'narator';
    const d = /^\*{0,2}([A-Za-zÀ-ÿ][\wÀ-ÿ .'-]{0,30}?)\s*:\*{0,2}\s+(.+)$/.exec(l);
    if (d && !/^(narator|narasi|narrator)$/i.test(d[1].trim()) && d[1].trim().split(/\s+/).length <= 3) {
      const nama = d[1].trim();
      const id = slugTokoh(nama);
      if (!tokoh.has(id)) tokoh.set(id, {id, nama: nama.toLowerCase().replace(/(^|\s)\S/g, (h) => h.toUpperCase())});
      pembicara = id;
      l = d[2].trim();
    } else if (d) l = d[2].trim();
    l = l.replace(/\*\*/g, '').trim();
    if (!l) continue;
    // pecah paragraf panjang narator menjadi potongan 1–2 kalimat (±90 karakter)
    const potong = pembicara === 'narator' && l.length > 140 ? pecahKalimat(l) : [l];
    for (const p of potong) baris.push({id: idBaris(), pembicara, teks: p});
  }
  return {judul, ide, tokoh: [...tokoh.values()], baris};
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
