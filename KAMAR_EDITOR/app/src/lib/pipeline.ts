// Pipeline "satu perintah = satu video jadi":
// naskah → storyboard → suara (ElevenLabs) → SFX (ElevenLabs) → aset → musik → subtitle → render → laporan.
import fs from 'node:fs';
import path from 'node:path';
import {PROYEK, PUSTAKA, ROOT, folderProyek, siapkanFolderProyek, slug, tulisJson, bacaJson} from './jalur';
import {logError, logKeputusan} from './log';
import * as el from './elevenlabs';
import {susunHook, susunMusik} from './musik';
import {MUSIK_PER_ID, pilihMusikOtomatis} from '../shared/musik';
import {tebakAdat} from '../shared/senjata';
import {amplitudoPerFrame, cekFfmpeg, CARA_INSTAL_FFMPEG, durasiAudio} from './audio';
import {naskahKeStoryboard, simpanNaskah, tulisNaskah} from './naskah';
import {naskahKeMarkdown} from '../shared/naskah';
import {jenisHook} from '../shared/hook';
import {FILE_HOOK, bacaDesain, bacaStoryboard, eksporSubtitle, idKarakterDipakai, siapkanProps, simpanStoryboard, setelanTTS, voiceAdegan} from './proyek';
import {eksporAsetProyek} from './aset';
import {castingSuara} from './castingSuara';
import {renderProyek} from './render';
import {ambilPreset} from '../shared/preset';
import {perkiraanKata} from '../shared/waktu';
import {hashAyat, perkiraanDurasiAyat} from '../shared/quran';
import {ambilAyat, unduhMurattal} from './quran';
import type {Adegan, DesainKarakter, JenisLatar, Storyboard, Waktu} from '../shared/tipe';

export type Log = (pesan: string, jenis?: 'info' | 'ok' | 'peringatan' | 'error' | 'progres') => void;

export const logKonsol: Log = (p, j = 'info') => {
  const ikon = {info: '•', ok: '✔', peringatan: '⚠', error: '✖', progres: '…'}[j];
  if (j === 'progres') process.stdout.write(`\r${ikon} ${p}   `);
  else console.log(`${ikon} ${p}`);
};

export interface OpsiBuat {
  ide: string;
  nama?: string;
  gaya?: string;
  voiceNarator?: string;
  tanpaSuara?: boolean;
  tanpaSfx?: boolean;
  tanpaRender?: boolean;
  /** Target durasi video dalam detik (bawaan 60). */
  durasi?: number;
  /** Storyboard yang sudah jadi (mis. dari Penulis Naskah) → langkah menulis cerita dilewati. */
  storyboardAwal?: {storyboard: Storyboard; naskah: string; desainBaru?: DesainKarakter[]; sumber: string};
  log?: Log;
}

export interface Laporan {
  nama: string;
  folder: string;
  video?: string;
  thumbnail?: string;
  srt?: string;
  durasi: number;
  karakterTts: number;
  kreditSfx: number;
  adeganTanpaSuara: number;
  catatan: string[];
}

const rel = (p: string) => path.relative(ROOT, p);

// ───────────────────────── Suara ─────────────────────────
export interface HasilSuara {
  karakter: number;
  pratinjau: number;
  catatan: string[];
}

function suaraPerkiraan(sb: Storyboard, a: Adegan, hash: string): NonNullable<Adegan['suara']> {
  if (a.ayat) return {durasi: perkiraanDurasiAyat(a.ayat.arab), hash, kata: [], perkiraan: true};
  const kata = perkiraanKata(a.narasi, sb.setelanSuara.speed);
  return {durasi: kata.length ? kata[kata.length - 1].akhir : 0, hash, kata, perkiraan: true};
}

/** Generate suara untuk adegan yang belum punya/berubah. ids = batasi ke adegan tertentu. */
export async function generateSuara(nama: string, opsi: {ids?: string[]; tanpaSuara?: boolean; log?: Log} = {}): Promise<HasilSuara> {
  const log = opsi.log ?? logKonsol;
  const dir = folderProyek(nama);
  const sb = bacaStoryboard(nama);
  const desain = bacaDesain(nama, idKarakterDipakai(sb));
  // Tokoh berdialog tanpa voice sendiri → pilih voice ElevenLabs yang cocok (disimpan di desain tokoh).
  try {
    await castingSuara(nama, sb, desain, (s) => log(s));
  } catch (e) {
    logError(`casting suara ${nama}`, e);
  }
  const ampFile = path.join(dir, 'suara', 'amplitudo.json');
  const amplitudo = bacaJson<Record<string, number[]>>(ampFile, {});
  const catatan: string[] = [];
  let karakter = 0;
  let pratinjau = 0;

  // Adegan ayat Al-Qur'an → murattal qari asli (diunduh, bukan TTS).
  const ayatTarget = sb.adegan.filter((a) => a.ayat && (!opsi.ids || opsi.ids.includes(a.id)));
  for (const [i, a] of ayatTarget.entries()) {
    const ay = a.ayat!;
    const hash = hashAyat(ay.surah, ay.ayat, sb.qari);
    if (a.suara && a.suara.hash === hash && !a.suara.perkiraan && a.suara.file && fs.existsSync(path.join(dir, a.suara.file)) && ay.arab) continue;
    try {
      if (!ay.arab || !ay.terjemah) {
        const t = await ambilAyat(ay.surah, ay.ayat);
        ay.arab = ay.arab || t.arab;
        ay.terjemah = ay.terjemah || t.terjemah;
        if (!a.narasi.trim()) a.narasi = t.terjemah;
      }
      log(`Murattal ${i + 1}/${ayatTarget.length} (${a.id}, QS ${ay.surah}:${ay.ayat})`, 'progres');
      const src = await unduhMurattal(ay.surah, ay.ayat, sb.qari);
      const file = `suara/${a.id}.mp3`;
      fs.copyFileSync(src, path.join(dir, file));
      const durasi = await durasiAudio(path.join(dir, file));
      amplitudo[a.id] = await amplitudoPerFrame(path.join(dir, file), sb.fps);
      a.suara = {file, durasi, hash, kata: []};
    } catch (e) {
      logError(`murattal ${nama}/${a.id}`, e);
      catatan.push(`Adegan ${a.id}: murattal QS ${ay.surah}:${ay.ayat} belum bisa diunduh — ${e instanceof Error ? e.message : e}`);
      a.suara = suaraPerkiraan(sb, a, hash);
      delete amplitudo[a.id];
    }
  }
  if (ayatTarget.length) process.stdout.write?.('\n');

  const target = sb.adegan.filter((a) => !a.ayat && (!opsi.ids || opsi.ids.includes(a.id)) && a.narasi.trim());
  const rencana = target.map((a) => {
    const voice = voiceAdegan(sb, a, desain);
    const setelan = setelanTTS(sb, a);
    const hash = el.hashTTS(a.narasi, voice, setelan);
    const sudahOk = a.suara && a.suara.hash === hash && !a.suara.perkiraan && a.suara.file && fs.existsSync(path.join(dir, a.suara.file));
    return {a, voice, hash, setelan, perlu: !sudahOk, dariCache: el.sudahDiCache(hash)};
  });
  const perlu = rencana.filter((r) => r.perlu);
  const biaya = perlu.filter((r) => !r.dariCache).reduce((n, r) => n + r.a.narasi.trim().length, 0);
  log(`Suara: ${rencana.length - perlu.length} adegan sudah siap, ${perlu.length} perlu dibuat (${perlu.length - perlu.filter((r) => !r.dariCache).length} dari cache). Perkiraan pemakaian ElevenLabs: ${biaya} karakter.`);

  let bolehApi = !opsi.tanpaSuara;
  if (opsi.tanpaSuara) {
    catatan.push('Mode --tanpa-suara: narasi tidak dibuat, waktu subtitle memakai perkiraan.');
  } else if (biaya > 0) {
    if (!el.adaKey()) {
      bolehApi = false;
      catatan.push(el.PESAN.TANPA_KEY);
    } else {
      try {
        const k = await el.kuota();
        log(`Kuota ElevenLabs: sisa ${k.sisa} dari ${k.batas} karakter (paket ${k.paket}${k.reset ? `, terisi ulang ${k.reset}` : ''}).`);
        if (k.sisa < biaya) {
          bolehApi = false;
          catatan.push(`Kuota ElevenLabs tidak cukup: butuh ${biaya} karakter, sisa ${k.sisa}${k.reset ? ` (terisi ulang ${k.reset})` : ''}. Video dibuat dalam MODE PRATINJAU TANPA SUARA. Setelah kuota cukup, jalankan lagi perintah yang sama — hanya suara yang dibuat ulang.`);
        }
      } catch (e) {
        if (e instanceof el.ElevenLabsError && e.kode === 'IZIN_KURANG') {
          // Key tanpa izin "User: Read" tidak bisa membaca kuota, tapi tetap boleh membuat suara.
          log('Sisa kuota tidak bisa dibaca (key tanpa izin User → Read). Suara tetap dibuat.');
        } else if (e instanceof el.ElevenLabsError) {
          bolehApi = false;
          catatan.push(e.message);
        } else throw e;
      }
    }
  }

  for (const [i, r] of perlu.entries()) {
    const a = r.a;
    if (bolehApi || r.dariCache) {
      try {
        log(`Narasi ${i + 1}/${perlu.length} (${a.id}, ${a.narasi.length} karakter)`, 'progres');
        const h = await el.tts(a.narasi, r.voice, r.setelan);
        karakter += h.karakterTerpakai;
        const file = `suara/${a.id}.mp3`;
        fs.copyFileSync(h.fileMp3, path.join(dir, file));
        const durasi = await durasiAudio(path.join(dir, file));
        amplitudo[a.id] = await amplitudoPerFrame(path.join(dir, file), sb.fps);
        a.suara = {file, durasi: Math.max(durasi, h.durasi), hash: r.hash, kata: h.kata};
        continue;
      } catch (e) {
        logError(`tts ${nama}/${a.id}`, e);
        if (e instanceof el.ElevenLabsError) {
          catatan.push(`Adegan ${a.id}: ${e.message}`);
          if (['KUOTA_HABIS', 'KEY_SALAH', 'TANPA_KEY', 'JARINGAN', 'LIMIT', 'IZIN_KURANG'].includes(e.kode)) bolehApi = false;
        } else catatan.push(`Adegan ${a.id}: ${e instanceof Error ? e.message : e}`);
      }
    }
    a.suara = suaraPerkiraan(sb, a, r.hash);
    delete amplitudo[a.id];
    pratinjau++;
  }
  if (perlu.length) process.stdout.write?.('\n');
  // Adegan yang tidak tersentuh tetapi belum punya suara sama sekali → beri perkiraan.
  for (const a of sb.adegan) if (!a.suara) a.suara = suaraPerkiraan(sb, a, '');
  tulisJson(ampFile, amplitudo);
  tulisJson(path.join(dir, 'suara', 'timestamps.json'), Object.fromEntries(sb.adegan.map((a) => [a.id, {file: a.suara?.file, durasi: a.suara?.durasi, perkiraan: Boolean(a.suara?.perkiraan), kata: a.suara?.kata}])));
  simpanStoryboard(nama, sb);
  const totalPratinjau = sb.adegan.filter((a) => a.suara?.perkiraan).length;
  if (karakter) log(`Narasi selesai. ${karakter} karakter ElevenLabs terpakai (tercatat di log/biaya-elevenlabs.log).`, 'ok');
  if (totalPratinjau) log(`${totalPratinjau} adegan masih tanpa suara (mode pratinjau).`, 'peringatan');
  return {karakter, pratinjau: totalPratinjau, catatan};
}

// ───────────────────────── SFX ─────────────────────────
export async function generateSfx(nama: string, opsi: {log?: Log; tanpaApi?: boolean} = {}): Promise<{kredit: number; catatan: string[]}> {
  const log = opsi.log ?? logKonsol;
  const dir = folderProyek(nama);
  const sb = bacaStoryboard(nama);
  const catatan: string[] = [];
  let kredit = 0;
  const semua = sb.adegan.flatMap((a) => (a.sfx ?? []).map((s) => ({a, s})));
  const perlu = semua.filter(({s}) => !s.file || !fs.existsSync(path.join(dir, s.file)));
  if (!perlu.length) return {kredit, catatan};
  const biaya = perlu.filter(({s}) => !el.sfxDiCache(el.hashSfx(s.prompt, s.durasi))).reduce((n, {s}) => n + el.perkiraanBiayaSfx(s.durasi), 0);
  log(`SFX: ${perlu.length} efek suara perlu dibuat. Perkiraan ±${biaya} kredit ElevenLabs.`);
  let bolehApi = !opsi.tanpaApi && el.adaKey();
  for (const {a, s} of perlu) {
    const h = el.hashSfx(s.prompt, s.durasi);
    if (!bolehApi && !el.sfxDiCache(h)) continue;
    try {
      const r = await el.sfx(s.prompt, s.durasi);
      kredit += r.biaya;
      const file = `sfx/${h}.mp3`;
      fs.copyFileSync(r.fileMp3, path.join(dir, file));
      s.file = file;
    } catch (e) {
      logError(`sfx ${nama}/${a.id}`, e);
      if (e instanceof el.ElevenLabsError) {
        catatan.push(`SFX dilewati: ${e.message}`);
        bolehApi = false;
      } else catatan.push(`SFX "${s.prompt}" gagal: ${e instanceof Error ? e.message : e}`);
    }
  }
  simpanStoryboard(nama, sb);
  const jadi = semua.filter(({s}) => s.file).length;
  log(`SFX siap: ${jadi}/${semua.length}.`, jadi === semua.length ? 'ok' : 'peringatan');
  return {kredit, catatan};
}

// ───────────────────────── Musik ─────────────────────────
export async function siapkanMusik(nama: string, log: Log = logKonsol, paksa = false): Promise<string> {
  const dir = folderProyek(nama);
  const sb = bacaStoryboard(nama);
  const dirMusik = path.join(dir, 'musik');
  const milikUser = fs.readdirSync(dirMusik).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f) && f !== 'latar.mp3' && f !== 'hook.mp3');
  if (milikUser.length) {
    sb.musik.file = `musik/${milikUser[0]}`;
    log(`Musik latar: memakai file Anda "${milikUser[0]}" (bebas royalti, ditaruh di folder musik/).`);
  } else {
    const props = siapkanProps(nama, '');
    const detik = props.totalFrame / sb.fps;
    const file = path.join(dirMusik, 'latar.mp3');
    const lama = sb.musik.file === 'musik/latar.mp3' && fs.existsSync(file) ? await durasiAudio(file) : 0;
    const teks = [sb.judul, sb.ide, ...sb.adegan.map((a) => a.narasi)].join(' ');
    const gaya = (sb.musik.gaya && MUSIK_PER_ID[sb.musik.gaya]) || pilihMusikOtomatis(teks, sb.gaya, tebakAdat(teks)?.id);
    if (paksa || Math.abs(lama - (detik + 1)) > 1.5 || sb.musik.dibuat !== gaya.id) {
      log(`Musik latar: menyusun musik orisinal "${gaya.nama}" ${detik.toFixed(0)} detik (${sb.musik.gaya ? 'pilihan Anda' : 'dipilih otomatis dari isi cerita'})...`);
      await susunMusik(file, detik, gaya, nama.length * 31 + 7);
      sb.musik.dibuat = gaya.id;
    }
    sb.musik.file = 'musik/latar.mp3';
  }
  // Hentakan pembuka untuk hook (gratis, disintesis sendiri).
  if (sb.hook) {
    const jenis = jenisHook(sb);
    const fileHook = path.join(dir, FILE_HOOK);
    if (paksa || !fs.existsSync(fileHook) || sb.musik.hookDibuat !== jenis) {
      await susunHook(fileHook, jenis, nama.length * 17 + 3);
      sb.musik.hookDibuat = jenis;
      log(`Hook pembuka: hentakan suara "${jenis}" + teks layar "${sb.hook}".`);
    }
  }
  simpanStoryboard(nama, sb);
  return sb.musik.file!;
}

// ───────────────────────── Pipeline penuh ─────────────────────────
export async function buatVideo(o: OpsiBuat): Promise<Laporan> {
  // "Judul: ketukan di pukul tiga" → "ketukan di pukul tiga"
  const ideAsli = o.ide;
  o = {...o, ide: o.ide.trim().replace(/^(judul|ide|cerita|title)\s*[:\-–]\s*/i, '').replace(/^["'“”]+|["'“”]+$/g, '').trim() || o.ide};
  if (o.nama === ideAsli) o.nama = o.ide;
  const log = o.log ?? logKonsol;
  const ff = cekFfmpeg();
  if (!ff.ada) throw new Error(CARA_INSTAL_FFMPEG);
  const nama = slug(o.nama ?? o.ide);
  const dir = siapkanFolderProyek(nama);
  const catatan: string[] = [];
  log(`Proyek: ${rel(dir)}`);

  // 1–2. Naskah & storyboard
  if (fs.existsSync(path.join(dir, 'storyboard.json'))) {
    log('storyboard.json sudah ada → dipakai ulang (hapus file itu untuk menulis ulang cerita).');
  } else {
    let hasil: {storyboard: Storyboard; naskah: string; desainBaru: DesainKarakter[]; sumber: string};
    if (o.storyboardAwal) hasil = {storyboard: o.storyboardAwal.storyboard, naskah: o.storyboardAwal.naskah, desainBaru: o.storyboardAwal.desainBaru ?? [], sumber: o.storyboardAwal.sumber};
    else {
      // Cukup judul/ide: tulis naskah lengkap (tokoh + pakaian sesuai peran, suara, emosi, hook),
      // simpan ke naskah/ agar bisa diedit di Penulis Naskah, lalu jadikan storyboard.
      const n = await tulisNaskah({ide: o.ide, gaya: o.gaya, durasi: o.durasi ?? 60}, log);
      const arahan = await naskahKeStoryboard(n, log);
      simpanNaskah({...n, proyek: nama});
      hasil = {storyboard: arahan.storyboard, naskah: naskahKeMarkdown(n), desainBaru: arahan.desainBaru ?? [], sumber: n.sumber};
    }
    if (o.voiceNarator) hasil.storyboard.voiceNarator = o.voiceNarator;
    for (const d of hasil.desainBaru) {
      const f = path.join(PUSTAKA, 'karakter', `${d.id}.json`);
      if (!fs.existsSync(f)) {
        tulisJson(f, d);
        log(`Karakter baru disimpan ke pustaka: ${d.nama} (${d.id})`);
      } else log(`Penampilan ${d.nama} di video ini mengikuti naskah (pakaian/aksesoris/suara khusus).`);
      // Salinan proyek: pakaian, aksesoris & suara persis seperti di naskah ini.
      tulisJson(path.join(dir, 'aset', 'karakter', `${d.id}.json`), d);
    }
    fs.writeFileSync(path.join(dir, 'naskah.md'), hasil.naskah);
    simpanStoryboard(nama, hasil.storyboard);
    log(`Naskah (${hasil.sumber === 'quran' ? "ayat Al-Qur'an" : o.storyboardAwal ? 'dari Penulis Naskah' : hasil.sumber === 'claude' ? 'ditulis Claude' : hasil.sumber === 'gemini' ? 'ditulis Gemini' : hasil.sumber === 'gratis' ? 'ditulis AI gratis' : 'penulis lokal'}): ${hasil.storyboard.adegan.length} adegan → naskah.md, storyboard.json`, 'ok');
    logKeputusan(`Proyek ${nama}: naskah ditulis oleh ${hasil.sumber}.`);
  }
  let sb = bacaStoryboard(nama);

  // 5. Aset visual (SVG) — karakter & latar
  const ids = idKarakterDipakai(sb);
  const desain = bacaDesain(nama, ids);
  const hilang = ids.filter((id) => !desain[id]);
  if (hilang.length) catatan.push(`Desain karakter tidak ditemukan di pustaka: ${hilang.join(', ')} (tidak akan tampil).`);
  const latar = [...new Set(sb.adegan.map((a) => `${a.latar}|${a.waktu}`))].map((s) => s.split('|') as [JenisLatar, Waktu]);
  const aset = eksporAsetProyek(dir, Object.values(desain), latar);
  log(`Aset visual: ${aset.length} file SVG di aset/ (${Object.keys(desain).length} karakter, ${latar.length} latar).`, 'ok');

  // 3. Suara
  const suara = await generateSuara(nama, {tanpaSuara: o.tanpaSuara, log});
  catatan.push(...suara.catatan);

  // 4. SFX
  const sfx = await generateSfx(nama, {log, tanpaApi: o.tanpaSfx || o.tanpaSuara});
  catatan.push(...sfx.catatan);

  // 8. Musik
  await siapkanMusik(nama, log);

  // 7. Subtitle
  const sub = eksporSubtitle(nama);
  log(`Subtitle: ${rel(sub.srt)} + kata.json`, 'ok');

  sb = bacaStoryboard(nama);
  const props = siapkanProps(nama, '');
  const durasi = props.totalFrame / sb.fps;
  const laporan: Laporan = {
    nama,
    folder: dir,
    durasi,
    karakterTts: suara.karakter,
    kreditSfx: sfx.kredit,
    adeganTanpaSuara: suara.pratinjau,
    catatan,
    srt: sub.srt,
  };

  // 9. Render
  if (!o.tanpaRender) {
    const mulai = Date.now();
    const r = await renderProyek(nama, {onLog: (s) => log(s), onProgress: (p) => log(`Render ${p}%`, 'progres')});
    process.stdout.write?.('\n');
    laporan.video = r.video;
    laporan.thumbnail = r.thumbnail;
    log(`Render selesai dalam ${((Date.now() - mulai) / 1000).toFixed(0)} detik.`, 'ok');
  }
  tulisJson(path.join(dir, 'render', 'laporan.json'), {...laporan, folder: rel(dir), video: laporan.video && rel(laporan.video), thumbnail: laporan.thumbnail && rel(laporan.thumbnail), srt: laporan.srt && rel(laporan.srt), dibuat: new Date().toISOString()});
  return laporan;
}

export function cetakLaporan(l: Laporan, log: Log = logKonsol) {
  console.log('\n──────────── LAPORAN KAMAR EDITOR ────────────');
  console.log(`Proyek     : ${l.nama}`);
  console.log(`Folder     : ${rel(l.folder)}`);
  if (l.video) console.log(`Video      : ${rel(l.video)}`);
  if (l.thumbnail) console.log(`Thumbnail  : ${rel(l.thumbnail)}`);
  if (l.srt) console.log(`Subtitle   : ${rel(l.srt)}`);
  console.log(`Durasi     : ${l.durasi.toFixed(1)} detik`);
  console.log(`ElevenLabs : ${l.karakterTts} karakter TTS, ±${l.kreditSfx} kredit SFX (log/biaya-elevenlabs.log)`);
  if (l.adeganTanpaSuara) console.log(`Perhatian  : ${l.adeganTanpaSuara} adegan belum bersuara (mode pratinjau).`);
  for (const c of [...new Set(l.catatan)]) log(c, 'peringatan');
  console.log('──────────────────────────────────────────────\n');
}

export {PROYEK};
