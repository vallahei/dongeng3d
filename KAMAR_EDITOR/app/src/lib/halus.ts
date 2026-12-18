// Gerak lebih realistis setelah render: 60 fps, motion blur, dan penyisipan frame dengan AI (RIFE).
// Semua gratis & berjalan di komputer sendiri:
//  - 'halus'     : animasi dirender langsung 60 fps (gerak 2× lebih mulus, tepat tanpa tebakan).
//  - 'sinematik' : 60 fps + motion blur (FFmpeg tmix) — gerak cepat tampak kabur alami seperti kamera sungguhan.
//  - 'ai'        : render 30 fps lalu AI RIFE (rife-ncnn-vulkan, MIT) menyisipkan frame di antaranya → 60 fps + motion blur.
//                  Butuh kartu grafis yang mendukung Vulkan (hampir semua laptop/PC sejak ±2016). Diunduh otomatis sekali (±430 MB).
//                  Bila RIFE tidak bisa jalan, dipakai penyisipan frame FFmpeg (minterpolate) yang berjalan di CPU.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {cariAlat} from './alat';
import {CACHE, ROOT, pastikan} from './jalur';
import type {ModeGerak} from '../shared/tipe';

export const GERAK_BAWAAN: ModeGerak = 'sinematik';

export function fpsUntukGerak(mode: ModeGerak): number {
  return mode === 'halus' || mode === 'sinematik' ? 60 : 30;
}

export const perluPasca = (mode: ModeGerak) => mode === 'sinematik' || mode === 'ai';

const BLUR = "tmix=frames=2:weights='1 1'";
const ENKODE = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

function jalankan(cmd: string, args: string[], log?: (s: string) => void, env?: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((ok, gagal) => {
    const p = spawn(cmd, args, {env: env ?? process.env, windowsHide: true});
    let ekor = '';
    let terakhir = 0;
    const baca = (b: Buffer) => {
      ekor = (ekor + b.toString()).slice(-2000);
      const m = /frame=\s*(\d+)/.exec(b.toString());
      if (m && log && Date.now() - terakhir > 4000) {
        terakhir = Date.now();
        log(`  … frame ${m[1]}`);
      }
    };
    p.stdout.on('data', baca);
    p.stderr.on('data', baca);
    p.on('error', gagal);
    p.on('close', (kode) => (kode === 0 ? ok() : gagal(new Error(`${path.basename(cmd)} gagal (kode ${kode}): ${ekor.trim().split('\n').slice(-3).join(' | ')}`))));
  });
}

// ───────────── RIFE (AI penyisip frame) ─────────────
const FOLDER_RIFE = path.join(ROOT, 'alat', 'rife');
const VERSI_RIFE = '20221029';
const exeRife = process.platform === 'win32' ? 'rife-ncnn-vulkan.exe' : 'rife-ncnn-vulkan';

function urlRife(): string | null {
  const os = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : process.platform === 'linux' ? 'ubuntu' : null;
  return os ? `https://github.com/nihui/rife-ncnn-vulkan/releases/download/${VERSI_RIFE}/rife-ncnn-vulkan-${VERSI_RIFE}-${os}.zip` : null;
}

function cariBerkas(dir: string, nama: string, dalam = 3): string | null {
  if (!fs.existsSync(dir)) return null;
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isFile() && e.name === nama) return p;
    if (e.isDirectory() && dalam > 0) {
      const r = cariBerkas(p, nama, dalam - 1);
      if (r) return r;
    }
  }
  return null;
}

export function cariRife(): {exe: string; model: string} | null {
  const exe = process.env.KAMAR_RIFE && fs.existsSync(process.env.KAMAR_RIFE) ? process.env.KAMAR_RIFE : cariBerkas(FOLDER_RIFE, exeRife);
  if (!exe) return null;
  const dir = path.dirname(exe);
  const model = ['rife-v4.6', 'rife-v4', 'rife-v2.4'].map((m) => path.join(dir, m)).find((m) => fs.existsSync(m));
  return model ? {exe, model} : null;
}

async function pasangRife(log: (s: string) => void): Promise<{exe: string; model: string} | null> {
  const ada = cariRife();
  if (ada) return ada;
  const url = urlRife();
  if (!url) return null;
  const zip = path.join(pastikan(path.join(CACHE, 'unduhan')), `rife-${VERSI_RIFE}.zip`);
  if (!fs.existsSync(zip)) {
    log('Mengunduh AI penghalus gerak RIFE (sekali saja, ±430 MB)…');
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`Unduh RIFE gagal (HTTP ${res.status})`);
    const total = Number(res.headers.get('content-length') || 0);
    const sementara = zip + '.sebagian';
    const tulis = fs.createWriteStream(sementara);
    let n = 0;
    let lapor = 0;
    for await (const potong of res.body as unknown as AsyncIterable<Uint8Array>) {
      n += potong.length;
      if (!tulis.write(potong)) await new Promise((r) => tulis.once('drain', r));
      if (total && n / total - lapor >= 0.1) {
        lapor = n / total;
        log(`  … unduh RIFE ${Math.round(lapor * 100)}%`);
      }
    }
    await new Promise<void>((r, j) => tulis.end((e?: Error | null) => (e ? j(e) : r())));
    fs.renameSync(sementara, zip);
  }
  log('Memasang RIFE…');
  pastikan(FOLDER_RIFE);
  if (process.platform === 'win32') {
    await jalankan('powershell', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${FOLDER_RIFE}' -Force`]);
  } else {
    await jalankan('unzip', ['-o', '-q', zip, '-d', FOLDER_RIFE]);
  }
  const r = cariRife();
  if (r && process.platform !== 'win32') fs.chmodSync(r.exe, 0o755);
  if (r) fs.rmSync(zip, {force: true});
  return r;
}

async function denganRife(mentah: string, keluaran: string, log: (s: string) => void): Promise<void> {
  const alat = cariAlat();
  if (!alat) throw new Error('FFmpeg tidak ditemukan');
  const rife = await pasangRife(log);
  if (!rife) throw new Error('RIFE tidak tersedia untuk sistem ini');
  const kerja = pastikan(path.join(CACHE, 'rife', String(Date.now())));
  const masuk = pastikan(path.join(kerja, 'masuk'));
  const keluar = pastikan(path.join(kerja, 'keluar'));
  try {
    log('AI RIFE: memecah video menjadi gambar…');
    await jalankan(alat.ffmpeg, ['-y', '-v', 'error', '-stats', '-i', mentah, '-qscale:v', '2', path.join(masuk, '%08d.jpg')], log, alat.env);
    const jumlah = fs.readdirSync(masuk).length;
    log(`AI RIFE: menyisipkan gerakan di antara ${jumlah} frame (memakai kartu grafis)…`);
    await jalankan(rife.exe, ['-i', masuk, '-o', keluar, '-m', rife.model, '-f', '%08d.jpg'], undefined);
    const hasil = fs.readdirSync(keluar).length;
    if (hasil < jumlah * 1.8) throw new Error(`RIFE hanya menghasilkan ${hasil} frame`);
    log('AI RIFE: menyatukan kembali video 60 fps + motion blur…');
    await jalankan(
      alat.ffmpeg,
      ['-y', '-v', 'error', '-stats', '-framerate', '60', '-i', path.join(keluar, '%08d.jpg'), '-i', mentah, '-map', '0:v', '-map', '1:a?', '-vf', BLUR, ...ENKODE, '-c:a', 'copy', '-shortest', keluaran],
      log,
      alat.env,
    );
  } finally {
    fs.rmSync(kerja, {recursive: true, force: true});
  }
}

/**
 * Olah video mentah hasil Remotion sesuai mode gerak. Mengembalikan keterangan singkat untuk log/laporan.
 * Bila langkah AI gagal, otomatis memakai cara berikutnya; video tidak pernah hilang.
 */
export async function pascaGerak(mentah: string, keluaran: string, mode: ModeGerak, log: (s: string) => void): Promise<string> {
  const alat = cariAlat();
  const ganti = () => fs.renameSync(mentah, keluaran);
  if (!perluPasca(mode) || !alat) {
    ganti();
    return mode === 'halus' ? '60 fps' : '30 fps';
  }
  try {
    if (mode === 'ai') {
      try {
        await denganRife(mentah, keluaran, log);
        return '60 fps (AI RIFE) + motion blur';
      } catch (e) {
        log(`AI RIFE tidak bisa dipakai (${(e as Error).message}). Memakai penyisip frame FFmpeg di CPU (jauh lebih lambat: ±30 detik per 1 detik video)…`, );
        await jalankan(alat.ffmpeg, ['-y', '-v', 'error', '-stats', '-i', mentah, '-vf', `minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,${BLUR}`, ...ENKODE, '-c:a', 'copy', keluaran], log, alat.env);
        return '60 fps (penyisip frame FFmpeg) + motion blur';
      }
    }
    log('Menambahkan motion blur sinematik…');
    await jalankan(alat.ffmpeg, ['-y', '-v', 'error', '-stats', '-i', mentah, '-vf', BLUR, ...ENKODE, '-c:a', 'copy', keluaran], log, alat.env);
    return '60 fps + motion blur';
  } catch (e) {
    log(`Penghalusan gerak gagal (${(e as Error).message}); video disimpan tanpa penghalusan.`);
    fs.rmSync(keluaran, {force: true});
    ganti();
    return `${fpsUntukGerak(mode)} fps`;
  } finally {
    fs.rmSync(mentah, {force: true});
  }
}
