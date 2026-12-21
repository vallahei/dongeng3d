// Operasi proyek: baca/tulis storyboard, desain karakter, props render, subtitle .srt.
import fs from 'node:fs';
import {hashAyat, potongTerjemah} from '../shared/quran';
import path from 'node:path';
import {PROYEK, PUSTAKA, bacaJson, folderProyek, tulisJson, pastikan} from './jalur';
import type {DesainKarakter, KataWaktu, PropsVideo, Storyboard} from '../shared/tipe';
import {ID_TOKOH_DIGANTI, normalisasi} from '../shared/storyboard';
import {susunProps, perkiraanKata, JEDA_AWAL, potongKata} from '../shared/waktu';
import {hashTTS} from './elevenlabs';
import {infoEmosi, setelanEmosi, tebakEmosiBaris} from '../shared/emosi';
import {perbaruiDesainNabi} from '../shared/desainOtomatis';

export function fileStoryboard(nama: string) {
  return path.join(folderProyek(nama), 'storyboard.json');
}

export function bacaStoryboard(nama: string): Storyboard {
  return normalisasi(bacaJson<Storyboard>(fileStoryboard(nama)));
}

export function simpanStoryboard(nama: string, sb: Storyboard) {
  tulisJson(fileStoryboard(nama), normalisasi(sb));
}

export function daftarProyek(): Array<{nama: string; judul: string; adegan: number; render?: string; diubah: string; thumbnail?: string}> {
  if (!fs.existsSync(PROYEK)) return [];
  return fs
    .readdirSync(PROYEK, {withFileTypes: true})
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(PROYEK, d.name, 'storyboard.json')))
    .map((d) => {
      const f = path.join(PROYEK, d.name, 'storyboard.json');
      const sb = bacaJson<Partial<Storyboard>>(f, {});
      const mp4 = path.join(PROYEK, d.name, 'render', `${d.name}.mp4`);
      const th = path.join(PROYEK, d.name, 'render', 'thumbnail.png');
      return {
        nama: d.name,
        judul: sb.judul ?? d.name,
        adegan: sb.adegan?.length ?? 0,
        render: fs.existsSync(mp4) ? `render/${d.name}.mp4` : undefined,
        thumbnail: fs.existsSync(th) ? 'render/thumbnail.png' : undefined,
        diubah: fs.statSync(f).mtime.toISOString(),
      };
    })
    .sort((a, b) => b.diubah.localeCompare(a.diubah));
}

// ───────── Desain karakter (pustaka + salinan proyek) ─────────
/** Hapus tokoh pustaka lama yang sudah diganti ("Nabi (cahaya)"); video yang memakainya otomatis memakai penggantinya. */
export function bersihkanPustakaLama() {
  for (const id of Object.keys(ID_TOKOH_DIGANTI)) {
    for (const ext of ['json', 'svg']) {
      const f = path.join(PUSTAKA, 'karakter', `${id}.${ext}`);
      try {
        if (fs.existsSync(f)) fs.rmSync(f, {force: true});
      } catch {
        /* abaikan */
      }
    }
  }
}

export function daftarDesainPustaka(): DesainKarakter[] {
  const dir = path.join(PUSTAKA, 'karakter');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !ID_TOKOH_DIGANTI[f.slice(0, -5)])
    .map((f) => perbaruiDesainNabi(bacaJson<DesainKarakter>(path.join(dir, f))));
}

export function bacaDesain(nama: string, ids: string[]): Record<string, DesainKarakter> {
  const hasil: Record<string, DesainKarakter> = {};
  const dirProyek = path.join(folderProyek(nama), 'aset', 'karakter');
  for (const id of ids) {
    if (ID_TOKOH_DIGANTI[id]) continue;
    const lokal = path.join(dirProyek, `${id}.json`);
    const pustaka = path.join(PUSTAKA, 'karakter', `${id}.json`);
    if (fs.existsSync(lokal)) hasil[id] = perbaruiDesainNabi(bacaJson<DesainKarakter>(lokal));
    else if (fs.existsSync(pustaka)) hasil[id] = perbaruiDesainNabi(bacaJson<DesainKarakter>(pustaka));
  }
  return hasil;
}

export const ID_HUDHUD = 'arab-burung-hudhud';

export function idKarakterDipakai(sb: Storyboard): string[] {
  const s = new Set<string>(sb.karakter);
  for (const a of sb.adegan) for (const k of a.karakter) s.add(k.id);
  // burung hudhud disebut di narasi tetapi belum jadi tokoh → ambil dari pustaka agar bisa tampil
  if (sb.adegan.some((a) => /hud\s*-?\s*hud/i.test(a.narasi ?? '')) && ![...s].some((id) => /hud-?hud|burung/i.test(id))) s.add(ID_HUDHUD);
  return [...s];
}

// ───────── Props untuk Remotion ─────────
export const FILE_HOOK = 'musik/hook.mp3';
export function siapkanProps(nama: string, baseUrl: string, fps?: number): PropsVideo {
  const dir = folderProyek(nama);
  const sb = bacaStoryboard(nama);
  if (fps) sb.fps = fps;
  const amplitudo = bacaJson<Record<string, number[]>>(path.join(dir, 'suara', 'amplitudo.json'), {});
  // Adegan yang narasi/voice-nya sudah diubah tetapi suaranya belum dibuat ulang → pakai perkiraan waktu
  // (tanpa audio lama) supaya teks subtitle & suara tidak pernah tidak cocok.
  const status = statusSuara(sb, nama);
  // adegan hasil duplikat memakai file suara yang sama → pakai juga data gerak mulutnya
  const ampPerFile = new Map(sb.adegan.filter((a) => a.suara?.file && amplitudo[a.id]).map((a) => [a.suara!.file!, amplitudo[a.id]]));
  for (const a of sb.adegan) if (!amplitudo[a.id] && a.suara?.file && ampPerFile.has(a.suara.file)) amplitudo[a.id] = ampPerFile.get(a.suara.file)!;
  for (const a of sb.adegan) {
    if (status[a.id] === 'usang') a.suara = undefined;
    if (!a.suara?.file || a.suara.perkiraan) delete amplitudo[a.id];
  }
  const musik = sb.musik.file && fs.existsSync(path.join(dir, sb.musik.file)) ? sb.musik.file : undefined;
  const hook = sb.hook && fs.existsSync(path.join(dir, FILE_HOOK)) ? FILE_HOOK : undefined;
  return susunProps({storyboard: sb, desain: bacaDesain(nama, idKarakterDipakai(sb)), baseUrl, amplitudo, musikFile: musik, hookFile: hook});
}

/** Status suara per adegan: 'ok' | 'usang' (narasi/voice berubah) | 'belum' | 'pratinjau'. */
export function statusSuara(sb: Storyboard, nama?: string): Record<string, 'ok' | 'usang' | 'belum' | 'pratinjau'> {
  const hasil: Record<string, 'ok' | 'usang' | 'belum' | 'pratinjau'> = {};
  // Desain proyek (aset/karakter) didahulukan — sama dengan yang dipakai saat membuat suara.
  const desain = nama ? bacaDesain(nama, idKarakterDipakai(sb)) : undefined;
  for (const a of sb.adegan) {
    const h = a.ayat ? hashAyat(a.ayat.surah, a.ayat.ayat, sb.qari) : hashTTS(a.narasi, voiceAdegan(sb, a, desain), setelanTTS(sb, a));
    if (!a.suara) hasil[a.id] = 'belum';
    else if (a.suara.hash !== h) hasil[a.id] = 'usang';
    else if (a.suara.perkiraan) hasil[a.id] = 'pratinjau';
    else hasil[a.id] = 'ok';
  }
  return hasil;
}

/** Setelan TTS untuk satu adegan: setelan proyek + nuansa emosi adegan (bila ada). */
export function setelanTTS(sb: Storyboard, a?: Pick<Storyboard['adegan'][number], 'emosi'> & Partial<Pick<Storyboard['adegan'][number], 'narasi' | 'pembicara'>>) {
  const v3 = sb.model === 'eleven_v3';
  // v3: baris tanpa emosi ditebak dari kalimatnya, agar nada mengikuti situasi (bukan datar seperti robot)
  const emosi = a?.emosi || (v3 && a?.narasi ? tebakEmosiBaris(a.narasi, Boolean(a.pembicara && a.pembicara !== 'narator')) : undefined);
  const s = setelanEmosi({model: sb.model, ...sb.setelanSuara}, emosi);
  // v3: emosi juga diberikan lewat tag suasana (lebih halus & alami daripada sekadar angka)
  const tag = v3 ? infoEmosi(emosi)?.tag : undefined;
  return tag ? {...s, tag} : s;
}

export function voiceAdegan(sb: Storyboard, a: Storyboard['adegan'][number], desain?: Record<string, DesainKarakter>): string {
  if (a.voiceId) return a.voiceId;
  if (a.pembicara && a.pembicara !== 'narator') {
    const d = desain?.[a.pembicara] ?? bacaJsonAman(path.join(PUSTAKA, 'karakter', `${a.pembicara}.json`));
    if (d?.suara) return d.suara;
  }
  return sb.voiceNarator;
}

function bacaJsonAman(f: string): DesainKarakter | undefined {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return undefined;
  }
}

// ───────── Subtitle ─────────
function srtWaktu(d: number): string {
  const ms = Math.max(0, Math.round(d * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}

export function eksporSubtitle(nama: string): {srt: string; json: string} {
  const dir = folderProyek(nama);
  const props = siapkanProps(nama, '');
  const sb = props.storyboard;
  const fps = sb.fps;
  const semua: Array<KataWaktu & {adegan: string}> = [];
  const baris: string[] = [];
  let no = 1;
  props.adegan.forEach((info) => {
    const dasar = (info.mulaiFrame + info.offsetAudioFrame) / fps;
    if (info.ayat) {
      const akhir = (info.mulaiFrame + info.durasiFrame) / fps;
      const bagian = potongTerjemah(info.ayat.terjemah);
      const panjang = (akhir - dasar) / Math.max(1, bagian.length);
      bagian.forEach((b, i) => baris.push(`${no++}\n${srtWaktu(dasar + i * panjang)} --> ${srtWaktu(dasar + (i + 1) * panjang - 0.05)}\n${i === 0 ? `${info.ayat!.label} — ` : ''}${b}\n`));
      return;
    }
    const kata = info.kata.length ? info.kata : perkiraanKata('', 1);
    for (const k of kata) semua.push({teks: k.teks, mulai: +(dasar + k.mulai).toFixed(3), akhir: +(dasar + k.akhir).toFixed(3), adegan: info.id});
    for (const p of potongKata(kata, sb.subtitle.kataPerBaris)) {
      baris.push(`${no++}\n${srtWaktu(dasar + p.mulai)} --> ${srtWaktu(dasar + p.akhir + 0.15)}\n${p.kata.map((k) => k.teks).join(' ')}\n`);
    }
  });
  const srt = path.join(pastikan(path.join(dir, 'subtitle')), `${nama}.srt`);
  const json = path.join(dir, 'subtitle', 'kata.json');
  fs.writeFileSync(srt, baris.join('\n'));
  tulisJson(json, {fps, jedaAwal: JEDA_AWAL, kata: semua});
  return {srt, json};
}

// ───────── Hapus video, data tetap disimpan (arsip/) ─────────
// Yang dihapus HANYA file video (MP4). Naskah, tokoh & aksesorisnya, suara narator/tokoh, SFX, musik,
// subtitle, dan storyboard dipindah ke KAMAR_EDITOR/arsip/ dan bisa dipulihkan kapan saja tanpa
// membuat ulang suara (tidak memakai kredit ElevenLabs lagi).
export const ARSIP = path.join(PROYEK, '..', 'arsip');

function pindahFolder(dari: string, ke: string) {
  try {
    fs.renameSync(dari, ke);
  } catch {
    // Windows kadang mengunci folder (mis. sedang dibuka Explorer) → salin lalu hapus.
    fs.cpSync(dari, ke, {recursive: true});
    fs.rmSync(dari, {recursive: true, force: true});
  }
}

/** Salin desain tokoh proyek (pakaian, aksesoris, senjata, suara) ke pustaka bila belum ada. */
function amankanTokoh(nama: string): number {
  const dir = path.join(folderProyek(nama), 'aset', 'karakter');
  if (!fs.existsSync(dir)) return 0;
  const tujuan = pastikan(path.join(PUSTAKA, 'karakter'));
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const ke = path.join(tujuan, f);
    if (!fs.existsSync(ke)) (fs.copyFileSync(path.join(dir, f), ke), n++);
  }
  return n;
}

export interface HasilHapusVideo {
  ke: string;
  videoDihapus: number;
  tokohDisimpan: number;
  suara: number;
}

/** Hapus video proyek dari Kamar Editor; semua datanya diarsipkan (tidak dihapus). */
export function hapusProyek(nama: string): HasilHapusVideo {
  const asal = folderProyek(nama);
  if (!fs.existsSync(asal)) throw new Error(`Proyek "${nama}" tidak ditemukan.`);
  // Simpan salinan tampilan semua tokoh yang dipakai ke dalam data video, agar tampilannya tetap utuh
  // walau tokoh itu kelak diubah/dihapus dari pustaka.
  try {
    const sb = bacaStoryboard(nama);
    const dirAset = pastikan(path.join(asal, 'aset', 'karakter'));
    for (const [id, d] of Object.entries(bacaDesain(nama, idKarakterDipakai(sb)))) {
      const f = path.join(dirAset, `${id}.json`);
      if (!fs.existsSync(f)) tulisJson(f, d);
    }
  } catch {
    /* storyboard rusak: tetap arsipkan apa adanya */
  }
  const tokohDisimpan = amankanTokoh(nama);
  const {dihapus} = hapusFileVideo(nama);
  const dirSuara = path.join(asal, 'suara');
  const suara = fs.existsSync(dirSuara) ? fs.readdirSync(dirSuara).filter((f) => f.endsWith('.mp3')).length : 0;
  pastikan(ARSIP);
  const cap = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const ke = path.join(ARSIP, `${nama}__${cap}`);
  pindahFolder(asal, ke);
  return {ke: path.relative(path.join(PROYEK, '..'), ke), videoDihapus: dihapus, tokohDisimpan, suara};
}

export function daftarArsip(): Array<{id: string; nama: string; judul: string; dihapus: string; adegan: number}> {
  if (!fs.existsSync(ARSIP)) return [];
  return fs
    .readdirSync(ARSIP, {withFileTypes: true})
    .filter((d) => d.isDirectory())
    .map((d) => {
      const sb = bacaJson<Partial<Storyboard>>(path.join(ARSIP, d.name, 'storyboard.json'), {});
      const [nama, cap = ''] = d.name.split('__');
      return {id: d.name, nama, judul: sb.judul ?? nama, adegan: sb.adegan?.length ?? 0, dihapus: cap.replace(/T(\d\d)-(\d\d)-(\d\d)$/, ' $1:$2')};
    })
    .sort((a, b) => b.id.localeCompare(a.id));
}

/** Kembalikan proyek dari arsip (nama diberi akhiran bila sudah dipakai). Suara lama ikut kembali. */
export function pulihkanProyek(id: string): {nama: string} {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) throw new Error('Item arsip tidak valid');
  const asal = path.join(ARSIP, id);
  if (!fs.existsSync(asal)) throw new Error('Item arsip tidak ditemukan');
  const dasar = id.split('__')[0];
  let nama = dasar;
  for (let i = 2; fs.existsSync(path.join(PROYEK, nama)); i++) nama = `${dasar}-${i}`;
  pindahFolder(asal, folderProyek(nama));
  return {nama};
}

/** Hapus hanya file video hasil render (proyek & naskahnya tetap). */
export function hapusFileVideo(nama: string): {dihapus: number} {
  const r = path.join(folderProyek(nama), 'render');
  if (!fs.existsSync(r)) return {dihapus: 0};
  let dihapus = 0;
  for (const f of fs.readdirSync(r)) if (/\.(mp4|webm|mov)$/i.test(f)) (fs.rmSync(path.join(r, f), {force: true}), dihapus++);
  return {dihapus};
}
