// Operasi proyek: baca/tulis storyboard, desain karakter, props render, subtitle .srt.
import fs from 'node:fs';
import path from 'node:path';
import {PROYEK, PUSTAKA, bacaJson, folderProyek, tulisJson, pastikan} from './jalur';
import type {DesainKarakter, KataWaktu, PropsVideo, Storyboard} from '../shared/tipe';
import {normalisasi} from '../shared/storyboard';
import {susunProps, perkiraanKata, JEDA_AWAL, potongKata} from '../shared/waktu';
import {hashTTS} from './elevenlabs';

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
export function daftarDesainPustaka(): DesainKarakter[] {
  const dir = path.join(PUSTAKA, 'karakter');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => bacaJson<DesainKarakter>(path.join(dir, f)));
}

export function bacaDesain(nama: string, ids: string[]): Record<string, DesainKarakter> {
  const hasil: Record<string, DesainKarakter> = {};
  const dirProyek = path.join(folderProyek(nama), 'aset', 'karakter');
  for (const id of ids) {
    const lokal = path.join(dirProyek, `${id}.json`);
    const pustaka = path.join(PUSTAKA, 'karakter', `${id}.json`);
    if (fs.existsSync(lokal)) hasil[id] = bacaJson<DesainKarakter>(lokal);
    else if (fs.existsSync(pustaka)) hasil[id] = bacaJson<DesainKarakter>(pustaka);
  }
  return hasil;
}

export function idKarakterDipakai(sb: Storyboard): string[] {
  const s = new Set<string>(sb.karakter);
  for (const a of sb.adegan) for (const k of a.karakter) s.add(k.id);
  return [...s];
}

// ───────── Props untuk Remotion ─────────
export function siapkanProps(nama: string, baseUrl: string): PropsVideo {
  const dir = folderProyek(nama);
  const sb = bacaStoryboard(nama);
  const amplitudo = bacaJson<Record<string, number[]>>(path.join(dir, 'suara', 'amplitudo.json'), {});
  // Adegan yang narasi/voice-nya sudah diubah tetapi suaranya belum dibuat ulang → pakai perkiraan waktu
  // (tanpa audio lama) supaya teks subtitle & suara tidak pernah tidak cocok.
  const status = statusSuara(sb);
  for (const a of sb.adegan) {
    if (status[a.id] === 'usang') a.suara = undefined;
    if (!a.suara?.file || a.suara.perkiraan) delete amplitudo[a.id];
  }
  const musik = sb.musik.file && fs.existsSync(path.join(dir, sb.musik.file)) ? sb.musik.file : undefined;
  return susunProps({storyboard: sb, desain: bacaDesain(nama, idKarakterDipakai(sb)), baseUrl, amplitudo, musikFile: musik});
}

/** Status suara per adegan: 'ok' | 'usang' (narasi/voice berubah) | 'belum' | 'pratinjau'. */
export function statusSuara(sb: Storyboard): Record<string, 'ok' | 'usang' | 'belum' | 'pratinjau'> {
  const hasil: Record<string, 'ok' | 'usang' | 'belum' | 'pratinjau'> = {};
  for (const a of sb.adegan) {
    const h = hashTTS(a.narasi, voiceAdegan(sb, a), setelanTTS(sb));
    if (!a.suara) hasil[a.id] = 'belum';
    else if (a.suara.hash !== h) hasil[a.id] = 'usang';
    else if (a.suara.perkiraan) hasil[a.id] = 'pratinjau';
    else hasil[a.id] = 'ok';
  }
  return hasil;
}

export function setelanTTS(sb: Storyboard) {
  return {model: sb.model, ...sb.setelanSuara};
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
