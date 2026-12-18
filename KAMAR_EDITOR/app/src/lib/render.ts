// Render video & thumbnail dengan Remotion (React → MP4 H.264 + AAC).
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import type {AddressInfo} from 'node:net';
import {cariBrowser} from './alat';
import express from 'express';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {APP, CACHE, PROYEK, folderProyek, pastikan} from './jalur';
import {bacaStoryboard, siapkanProps} from './proyek';
import {GERAK_BAWAAN, fpsUntukGerak, pascaGerak, perluPasca} from './halus';
import type {ModeGerak} from '../shared/tipe';

let bundleCache: {url: string; waktu: number} | null = null;

export async function buatBundle(onLog?: (s: string) => void): Promise<string> {
  // Bundle disimpan di cache/ dan dipakai ulang selama proses berjalan (mis. dashboard).
  if (bundleCache && Date.now() - bundleCache.waktu < 10 * 60_000 && fs.existsSync(bundleCache.url)) return bundleCache.url;
  onLog?.('Menyiapkan bundle animasi (Remotion)...');
  const outDir = path.join(pastikan(path.join(CACHE, 'remotion')), 'bundle');
  fs.rmSync(outDir, {recursive: true, force: true});
  const url = await bundle({entryPoint: path.join(APP, 'src', 'remotion', 'index.ts'), outDir, publicDir: path.join(APP, 'public-remotion')});
  bundleCache = {url, waktu: Date.now()};
  return url;
}

/** Server statis sementara agar Remotion bisa mengambil file audio proyek. */
async function serverBerkas(): Promise<{base: string; tutup: () => Promise<void>}> {
  const app = express();
  app.use('/proyek', express.static(PROYEK));
  const srv = http.createServer(app);
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', () => r()));
  const port = (srv.address() as AddressInfo).port;
  return {base: `http://127.0.0.1:${port}`, tutup: () => new Promise((r) => srv.close(() => r()))};
}

function bisaDengar(port: number, host: string): Promise<boolean> {
  return new Promise((r) => {
    const s = net.createServer();
    s.unref();
    s.once('error', () => r(false));
    s.listen({port, host, exclusive: true}, () => s.close(() => r(true)));
  });
}

/**
 * Port kosong untuk server internal Remotion. Tanpa ini Remotion memilih port mulai 3000 dan membuka
 * http://localhost:PORT — di Windows, port 3000 milik dashboard (IPv6) bisa dianggap kosong oleh
 * Remotion (IPv4), sehingga render "nyasar" ke halaman dashboard.
 */
async function portRender(): Promise<number> {
  const adaIPv6 = await bisaDengar(0, '::1');
  for (let i = 0; i < 20; i++) {
    const p = await new Promise<number>((r, j) => {
      const s = net.createServer();
      s.once('error', j);
      s.listen({port: 0, host: '127.0.0.1'}, () => {
        const port = (s.address() as AddressInfo).port;
        s.close(() => r(port));
      });
    });
    const studio = Number(process.env.PORT || 3000);
    if (p === studio || p === studio + 1) continue;
    if ((await bisaDengar(p, '127.0.0.1')) && (!adaIPv6 || (await bisaDengar(p, '::1')))) return p;
  }
  return 3500 + Math.floor(Math.random() * 400);
}

async function opsiBrowser(): Promise<{browserExecutable?: string; chromeMode?: 'headless-shell' | 'chrome-for-testing'; port: number}> {
  const b = cariBrowser();
  const port = await portRender();
  return b.path ? {browserExecutable: b.path, chromeMode: b.chromeMode, port} : {port};
}

export interface OpsiRender {
  onProgress?: (persen: number) => void;
  onLog?: (s: string) => void;
  /** Render pratinjau 540×960 (±2× lebih cepat), disimpan sebagai <nama>-pratinjau.mp4. */
  cepat?: boolean;
  /** Render sebagian saja (untuk tes cepat): [frameAwal, frameAkhir] */
  rentang?: [number, number];
  keluaran?: string;
  denganThumbnail?: boolean;
  /** Penghalus gerak; bawaan dari storyboard (sb.gerak) atau 'sinematik'. Render cepat/sebagian selalu 'standar'. */
  gerak?: ModeGerak;
}

export async function renderProyek(nama: string, opsi: OpsiRender = {}): Promise<{video: string; thumbnail?: string; durasi: number}> {
  const dir = folderProyek(nama);
  const serveUrl = await buatBundle(opsi.onLog);
  const srv = await serverBerkas();
  try {
    const gerak: ModeGerak = opsi.cepat || opsi.rentang ? opsi.gerak ?? 'standar' : opsi.gerak ?? bacaStoryboard(nama).gerak ?? GERAK_BAWAAN;
    const props = siapkanProps(nama, `${srv.base}/proyek/${encodeURIComponent(nama)}`, fpsUntukGerak(gerak));
    const inputProps = props as unknown as Record<string, unknown>;
    const comp = await selectComposition({serveUrl, id: 'VideoCerita', inputProps, ...(await opsiBrowser())});
    const out = opsi.keluaran ?? path.join(pastikan(path.join(dir, 'render')), `${nama}${opsi.cepat ? '-pratinjau' : ''}.mp4`);
    const mentah = perluPasca(gerak) ? out.replace(/\.mp4$/i, '') + '-mentah.mp4' : out;
    opsi.onLog?.(`Merender ${comp.durationInFrames} frame (${(comp.durationInFrames / comp.fps).toFixed(1)} detik) → ${path.relative(path.dirname(PROYEK), out)}`);
    let terakhir = -1;
    await renderMedia({
      composition: comp,
      serveUrl,
      codec: 'h264',
      audioCodec: 'aac',
      audioBitrate: '192k',
      crf: 23,
      // 'veryfast' ±10% lebih cepat dari 'medium' dengan CRF yang sama (file sedikit lebih besar).
      x264Preset: 'veryfast',
      // Pakai semua inti CPU (bawaan Remotion hanya separuh).
      concurrency: Math.max(1, os.cpus().length),
      // Mode cepat: render 540×960 (±2× lebih cepat) untuk cek alur sebelum render final.
      ...(opsi.cepat ? {scale: 0.5} : {}),
      pixelFormat: 'yuv420p',
      outputLocation: mentah,
      inputProps,
      frameRange: opsi.rentang,
      timeoutInMilliseconds: 120_000,
      ...(await opsiBrowser()),
      onProgress: ({progress}) => {
        const p = Math.floor(progress * 100);
        if (p !== terakhir) {
          terakhir = p;
          opsi.onProgress?.(p);
        }
      },
    });
    if (mentah !== out) opsi.onLog?.(`Gerak: ${await pascaGerak(mentah, out, gerak, (x) => opsi.onLog?.(x))}`);
    else if (gerak === 'halus') opsi.onLog?.('Gerak: 60 fps');
    let thumbnail: string | undefined;
    if (opsi.denganThumbnail !== false && !opsi.cepat) {
      const kompThumb = await selectComposition({serveUrl, id: 'Thumbnail', inputProps, ...(await opsiBrowser())});
      thumbnail = path.join(dir, 'render', 'thumbnail.png');
      await renderStill({composition: kompThumb, serveUrl, output: thumbnail, inputProps, frame: 0, ...(await opsiBrowser())});
    }
    return {video: out, thumbnail, durasi: comp.durationInFrames / comp.fps};
  } finally {
    await srv.tutup();
  }
}

/** Render satu frame (PNG) untuk pratinjau/tes. */
export async function renderFrame(nama: string, frame: number, output: string): Promise<void> {
  const serveUrl = await buatBundle();
  const srv = await serverBerkas();
  try {
    const props = siapkanProps(nama, `${srv.base}/proyek/${encodeURIComponent(nama)}`);
    const inputProps = props as unknown as Record<string, unknown>;
    const comp = await selectComposition({serveUrl, id: 'VideoCerita', inputProps, ...(await opsiBrowser())});
    await renderStill({composition: comp, serveUrl, output, inputProps, frame: Math.min(frame, comp.durationInFrames - 1), ...(await opsiBrowser())});
  } finally {
    await srv.tutup();
  }
}
