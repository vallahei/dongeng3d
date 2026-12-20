import type {GayaMusik} from '../shared/musik';
import type {Senjata} from '../shared/senjata';
import type {DesainKarakter, PropsVideo, Storyboard} from '../shared/tipe';
import type {PresetGaya} from '../shared/preset';
import type {Naskah} from '../shared/naskah';

export type StatusSuara = 'ok' | 'usang' | 'belum' | 'pratinjau';

export interface DataProyek {
  nama: string;
  storyboard: Storyboard;
  statusSuara: Record<string, StatusSuara>;
  props: PropsVideo;
  naskah: string;
  render: {url: string; waktu: number} | null;
  renderCepat?: {url: string; waktu: number} | null;
  laporan: Record<string, unknown> | null;
  pekerjaan: Array<{id: string; jenis: string}>;
}

export interface Meta {
  musik: GayaMusik[];
  senjata: Senjata[];
  adat: Array<{id: string; nama: string; daerah: string; senjata: string[]}>;
  preset: Record<string, PresetGaya>;
  latar: string[];
  waktu: string[];
  cuaca: string[];
  ekspresi: string[];
  aksi: string[];
  kamera: string[];
  transisi: string[];
  partikel: string[];
  properti: string[];
}

export interface Voice {
  voice_id: string;
  name: string;
  preview_url?: string;
  labels?: Record<string, string>;
  category?: string;
}

export interface Status {
  elevenlabs: boolean;
  catatanEnv?: string[];
  kuotaTakTerbaca?: boolean;
  kuota: {terpakai: number; batas: number; sisa: number; paket: string; reset?: string} | null;
  galatKuota: string | null;
  claude: boolean;
  gemini?: boolean;
  penulis?: 'gemini' | 'claude' | 'gratis' | null;
  ffmpeg: boolean;
  root: string;
}

export interface ItemNaskah {
  id: string;
  judul: string;
  durasi: number;
  detik: number;
  baris: number;
  sumber: Naskah['sumber'];
  diubah: string;
  proyek?: string;
}

export interface ItemProyek {
  nama: string;
  judul: string;
  adegan: number;
  render?: string;
  thumbnail?: string;
  diubah: string;
}

async function minta<T>(url: string, init?: RequestInit & {json?: unknown}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? {'Content-Type': 'application/json'} : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((j as {galat?: string}).galat ?? `HTTP ${res.status}`);
  return j as T;
}

export const api = {
  status: () => minta<Status>('/api/status'),
  meta: () => minta<Meta>('/api/meta'),
  voices: () => minta<Voice[]>('/api/voices'),
  daftar: () => minta<ItemProyek[]>('/api/proyek'),
  proyek: (n: string) => minta<DataProyek>(`/api/proyek/${encodeURIComponent(n)}`),
  simpan: (n: string, sb: Storyboard) => minta<DataProyek>(`/api/proyek/${encodeURIComponent(n)}/storyboard`, {method: 'PUT', json: sb}),
  quranProyek: (b: {surah: number; dari: number; sampai: number; qari?: string; gaya?: string; nama?: string}) => minta<{pekerjaan: string; nama: string}>('/api/quran/proyek', {method: 'POST', json: b}),
  quranAyat: (s: number, a: number) => minta<{surah: number; ayat: number; arab: string; terjemah: string; namaSurah: string}>(`/api/quran/ayat/${s}/${a}`),
  buat: (b: {ide: string; nama?: string; gaya?: string; voice?: string; tanpaSuara?: boolean; durasi?: number}) => minta<{pekerjaan: string}>('/api/proyek', {method: 'POST', json: b}),
  suara: (n: string, ids?: string[], sfx = false) => minta<{pekerjaan: string}>(`/api/proyek/${encodeURIComponent(n)}/suara`, {method: 'POST', json: {ids, sfx}}),
  musik: (n: string) => minta<{pekerjaan: string}>(`/api/proyek/${encodeURIComponent(n)}/musik`, {method: 'POST', json: {}}),
  render: (n: string, cepat = false) => minta<{pekerjaan: string}>(`/api/proyek/${encodeURIComponent(n)}/render`, {method: 'POST', json: {cepat}}),
  bukaFolder: (n: string) => minta<{ok: boolean; folder: string}>(`/api/proyek/${encodeURIComponent(n)}/buka-folder`, {method: 'POST', json: {}}),
  hapusProyek: (n: string) => minta<{ok: boolean; ke: string; naskah: string; videoDihapus: number; tokohDisimpan: number; suara: number}>(`/api/proyek/${encodeURIComponent(n)}`, {method: 'DELETE'}),
  hapusVideo: (n: string) => minta<{ok: boolean; dihapus: number}>(`/api/proyek/${encodeURIComponent(n)}/video`, {method: 'DELETE'}),
  arsip: () => minta<Array<{id: string; nama: string; judul: string; dihapus: string; adegan: number}>>('/api/arsip'),
  pulihkan: (id: string) => minta<{ok: boolean; nama: string}>(`/api/arsip/${encodeURIComponent(id)}/pulihkan`, {method: 'POST', json: {}}),
  pustaka: () => minta<{karakter: DesainKarakter[]}>('/api/pustaka'),
  daftarNaskah: () => minta<ItemNaskah[]>('/api/naskah'),
  naskah: (id: string) => minta<Naskah>(`/api/naskah/${encodeURIComponent(id)}`),
  simpanNaskah: (n: Naskah) => minta<Naskah>(`/api/naskah/${encodeURIComponent(n.id)}`, {method: 'PUT', json: n}),
  hapusNaskah: (id: string) => minta<{ok: boolean}>(`/api/naskah/${encodeURIComponent(id)}`, {method: 'DELETE'}),
  tulisNaskah: (b: {ide: string; gaya?: string; durasi: number; nada?: string; tokoh?: string; catatan?: string}) => minta<{pekerjaan: string}>('/api/naskah/tulis', {method: 'POST', json: b}),
  inspirasi: (b: {tema?: string; jenis?: string; durasi: number; gaya?: string; nada?: string; catatan?: string; video?: {tanpaSuara?: boolean; render?: boolean; voice?: string} | null}) =>
    minta<{pekerjaan: string}>('/api/naskah/inspirasi', {method: 'POST', json: b}),
  imporNaskah: (b: {teks: string; judul?: string; durasi?: number; gaya?: string}) => minta<Naskah>('/api/naskah/impor', {method: 'POST', json: b}),
  naskahKosong: (b: {judul?: string; durasi: number; gaya?: string}) => minta<Naskah>('/api/naskah/kosong', {method: 'POST', json: b}),
  sesuaikanNaskah: (id: string, durasi: number) => minta<{pekerjaan: string}>(`/api/naskah/${encodeURIComponent(id)}/sesuaikan`, {method: 'POST', json: {durasi}}),
  naskahKeVideo: (id: string, b: {voice?: string; tanpaSuara?: boolean; render?: boolean}) => minta<{pekerjaan: string; nama: string}>(`/api/naskah/${encodeURIComponent(id)}/video`, {method: 'POST', json: b}),
  simpanKarakter: (d: DesainKarakter) => minta<DesainKarakter>(`/api/pustaka/karakter/${d.id}`, {method: 'PUT', json: d}),
};

export interface PesanAliran {
  tipe: 'log' | 'progres' | 'selesai' | 'gagal';
  pesan?: string;
  jenis?: string;
  progres?: number;
  hasil?: unknown;
}

export function ikutiPekerjaan(id: string, onPesan: (p: PesanAliran) => void): () => void {
  const es = new EventSource(`/api/pekerjaan/${id}/aliran`);
  es.onmessage = (e) => {
    const p = JSON.parse(e.data) as PesanAliran;
    onPesan(p);
    if (p.tipe === 'selesai' || p.tipe === 'gagal') es.close();
  };
  es.onerror = () => es.close();
  return () => es.close();
}
