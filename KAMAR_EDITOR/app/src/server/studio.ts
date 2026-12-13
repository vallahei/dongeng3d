// Dashboard "KAMAR EDITOR": server Express + Vite (mode middleware) di http://localhost:3000
import {muatEnv, catatanEnv} from '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import express from 'express';
import {createServer as createVite} from 'vite';
import react from '@vitejs/plugin-react';
import {APP, PROYEK, PUSTAKA, ROOT, folderProyek, tulisJson, bacaJson} from '../lib/jalur';
import {logError} from '../lib/log';
import * as el from '../lib/elevenlabs';
import {bacaStoryboard, daftarDesainPustaka, daftarProyek, eksporSubtitle, siapkanProps, simpanStoryboard, statusSuara} from '../lib/proyek';
import {buatVideo, generateSuara, generateSfx, siapkanMusik, type Log} from '../lib/pipeline';
import {renderProyek} from '../lib/render';
import {cekFfmpeg} from '../lib/audio';
import {svgKarakter, svgLatar} from '../lib/aset';
import {PRESET} from '../shared/preset';
import {AKSI, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PROPERTI, TRANSISI, WAKTU, type DesainKarakter, type JenisLatar, type Storyboard, type Waktu} from '../shared/tipe';
import {normalisasi} from '../shared/storyboard';

const PORT = Number(process.env.PORT || 3000);

// ───────────── Pekerjaan latar belakang (pipeline, suara, render) + log SSE ─────────────
interface Pekerjaan {
  id: string;
  jenis: string;
  proyek: string;
  status: 'jalan' | 'selesai' | 'gagal';
  log: Array<{pesan: string; jenis: string; waktu: number}>;
  progres: number;
  hasil?: unknown;
  pendengar: Set<express.Response>;
}
const kerja = new Map<string, Pekerjaan>();

function kirim(p: Pekerjaan, data: unknown) {
  for (const r of p.pendengar) r.write(`data: ${JSON.stringify(data)}\n\n`);
}

function mulaiPekerjaan(jenis: string, proyek: string, fn: (log: Log) => Promise<unknown>): Pekerjaan {
  for (const p of kerja.values()) if (p.proyek === proyek && p.status === 'jalan') throw new Error(`Proyek "${proyek}" masih memproses: ${p.jenis}`);
  const p: Pekerjaan = {id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, jenis, proyek, status: 'jalan', log: [], progres: 0, pendengar: new Set()};
  kerja.set(p.id, p);
  const log: Log = (pesan, j = 'info') => {
    if (j === 'progres') {
      const m = /(\d+)%/.exec(pesan);
      if (m) p.progres = Number(m[1]);
      kirim(p, {tipe: 'progres', progres: p.progres, pesan});
      return;
    }
    const baris = {pesan, jenis: j, waktu: Date.now()};
    p.log.push(baris);
    kirim(p, {tipe: 'log', ...baris});
  };
  fn(log)
    .then((hasil) => {
      p.status = 'selesai';
      p.hasil = hasil;
      p.progres = 100;
      kirim(p, {tipe: 'selesai', hasil});
    })
    .catch((e) => {
      logError(`studio ${jenis} ${proyek}`, e);
      p.status = 'gagal';
      const pesan = e instanceof Error ? e.message : String(e);
      p.log.push({pesan, jenis: 'error', waktu: Date.now()});
      kirim(p, {tipe: 'gagal', pesan});
    })
    .finally(() => {
      for (const r of p.pendengar) r.end();
      p.pendengar.clear();
    });
  return p;
}

function dataProyek(nama: string) {
  const sb = bacaStoryboard(nama);
  const dir = folderProyek(nama);
  const naskah = fs.existsSync(path.join(dir, 'naskah.md')) ? fs.readFileSync(path.join(dir, 'naskah.md'), 'utf8') : '';
  const berkas = (f: string) => {
    const p = path.join(dir, 'render', f);
    return fs.existsSync(p) ? {url: `/berkas/proyek/${encodeURIComponent(nama)}/render/${encodeURIComponent(f)}`, waktu: fs.statSync(p).mtimeMs} : null;
  };
  return {
    nama,
    storyboard: sb,
    statusSuara: statusSuara(sb),
    props: siapkanProps(nama, `/berkas/proyek/${encodeURIComponent(nama)}`),
    naskah,
    render: berkas(`${nama}.mp4`),
    renderCepat: berkas(`${nama}-pratinjau.mp4`),
    laporan: bacaJson(path.join(dir, 'render', 'laporan.json'), null),
    pekerjaan: [...kerja.values()].filter((p) => p.proyek === nama && p.status === 'jalan').map((p) => ({id: p.id, jenis: p.jenis})),
  };
}

function validNama(nama: string): string {
  const dir = folderProyek(nama);
  if (!fs.existsSync(path.join(dir, 'storyboard.json'))) throw Object.assign(new Error('Proyek tidak ditemukan'), {status: 404});
  return nama;
}

function bukaFolder(dir: string): boolean {
  const cmd = process.platform === 'win32' ? 'explorer' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  try {
    const p = spawn(cmd, [dir], {detached: true, stdio: 'ignore'});
    p.on('error', () => {});
    p.unref();
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const app = express();
  app.use(express.json({limit: '5mb'}));
  const api = express.Router();
  const bungkus =
    (fn: (req: express.Request, res: express.Response) => unknown) =>
    async (req: express.Request, res: express.Response) => {
      try {
        const hasil = await fn(req, res);
        if (!res.headersSent) res.json(hasil ?? {ok: true});
      } catch (e) {
        const status = (e as {status?: number}).status ?? (e instanceof el.ElevenLabsError ? 502 : 400);
        if (!(e instanceof el.ElevenLabsError)) logError(`api ${req.method} ${req.path}`, e);
        res.status(status).json({galat: e instanceof Error ? e.message : String(e), kode: e instanceof el.ElevenLabsError ? e.kode : undefined});
      }
    };

  api.get(
    '/status',
    bungkus(async () => {
      muatEnv(); // .env yang baru diedit langsung terbaca tanpa restart
      let kuota: el.InfoKuota | null = null;
      let galatKuota: string | null = null;
      let kuotaTakTerbaca = false;
      const catatan = [...catatanEnv];
      if (el.adaKey()) {
        try {
          kuota = await el.kuota();
        } catch (e) {
          if (e instanceof el.ElevenLabsError && e.kode === 'IZIN_KURANG') {
            kuotaTakTerbaca = true;
            catatan.push('Sisa kuota tidak bisa ditampilkan karena API key tidak punya izin "User → Read". Suara tetap bisa dibuat. Agar kuota tampil: elevenlabs.io → API Keys → edit key → User: Read.');
          } else galatKuota = e instanceof Error ? e.message : String(e);
        }
      }
      return {elevenlabs: el.adaKey(), catatanEnv: catatan, kuotaTakTerbaca, kuota, galatKuota, claude: Boolean((process.env.ANTHROPIC_API_KEY ?? '').trim()), ffmpeg: cekFfmpeg().ada, root: ROOT};
    }),
  );
  api.get('/meta', bungkus(() => ({preset: PRESET, latar: LATAR, waktu: WAKTU, ekspresi: EKSPRESI, aksi: AKSI, kamera: GERAK_KAMERA, transisi: TRANSISI, partikel: PARTIKEL, properti: PROPERTI})));
  api.get('/voices', bungkus(async (req) => el.daftarVoice(req.query.segar === '1')));
  api.get('/proyek', bungkus(() => daftarProyek()));
  api.post(
    '/proyek',
    bungkus((req) => {
      const {ide, nama, gaya, voice, tanpaSuara, durasi} = req.body ?? {};
      if (!ide || typeof ide !== 'string') throw new Error('Isi ide cerita terlebih dahulu.');
      const n = (nama && String(nama)) || ide;
      const p = mulaiPekerjaan('buat', n, (log) => buatVideo({ide, nama: n, gaya, voiceNarator: voice, tanpaSuara: Boolean(tanpaSuara), durasi: Number(durasi) || 60, log}));
      return {pekerjaan: p.id};
    }),
  );
  api.get('/proyek/:nama', bungkus((req) => dataProyek(validNama(req.params.nama))));
  api.put(
    '/proyek/:nama/storyboard',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      const masuk = normalisasi(req.body as Storyboard);
      // Pertahankan data suara yang dikelola server
      const lama = bacaStoryboard(nama);
      const peta = new Map(lama.adegan.map((a) => [a.id, a]));
      for (const a of masuk.adegan) {
        const l = peta.get(a.id);
        if (l?.suara) a.suara = l.suara;
        if (l?.sfx) for (const s of a.sfx ?? []) s.file = s.file ?? l.sfx.find((x) => x.prompt === s.prompt && x.durasi === s.durasi)?.file;
      }
      masuk.musik.file = lama.musik.file;
      simpanStoryboard(nama, masuk);
      return dataProyek(nama);
    }),
  );
  api.post(
    '/proyek/:nama/suara',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      const ids: string[] | undefined = Array.isArray(req.body?.ids) ? req.body.ids : undefined;
      const p = mulaiPekerjaan('suara', nama, async (log) => {
        const r = await generateSuara(nama, {ids, log});
        if (req.body?.sfx) await generateSfx(nama, {log});
        await siapkanMusik(nama, log);
        eksporSubtitle(nama);
        for (const c of r.catatan) log(c, 'peringatan');
        return r;
      });
      return {pekerjaan: p.id};
    }),
  );
  api.post(
    '/proyek/:nama/render',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      const p = mulaiPekerjaan('render', nama, async (log) => {
        await siapkanMusik(nama, log);
        eksporSubtitle(nama);
        const cepat = Boolean(req.body?.cepat);
        if (cepat) log('Mode cepat: 540×960 untuk cek alur (bukan hasil final).');
        const r = await renderProyek(nama, {cepat, onLog: (s) => log(s), onProgress: (x) => log(`Render ${x}%`, 'progres')});
        log(`Video siap: ${path.relative(ROOT, r.video)} (${r.durasi.toFixed(1)} detik)`, 'ok');
        return {video: path.relative(ROOT, r.video), thumbnail: r.thumbnail && path.relative(ROOT, r.thumbnail)};
      });
      return {pekerjaan: p.id};
    }),
  );
  api.post(
    '/proyek/:nama/buka-folder',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      const dir = path.join(folderProyek(nama), req.body?.sub === 'proyek' ? '' : 'render');
      return {ok: bukaFolder(dir), folder: path.relative(ROOT, dir)};
    }),
  );
  api.get('/pekerjaan/:id', bungkus((req) => {
    const p = kerja.get(req.params.id);
    if (!p) throw Object.assign(new Error('Pekerjaan tidak ditemukan'), {status: 404});
    return {id: p.id, jenis: p.jenis, proyek: p.proyek, status: p.status, log: p.log, progres: p.progres, hasil: p.hasil};
  }));
  api.get('/pekerjaan/:id/aliran', (req, res) => {
    const p = kerja.get(req.params.id);
    if (!p) return res.status(404).end();
    res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
    for (const b of p.log) res.write(`data: ${JSON.stringify({tipe: 'log', ...b})}\n\n`);
    if (p.status !== 'jalan') {
      res.write(`data: ${JSON.stringify(p.status === 'selesai' ? {tipe: 'selesai', hasil: p.hasil} : {tipe: 'gagal', pesan: p.log.at(-1)?.pesan})}\n\n`);
      return res.end();
    }
    p.pendengar.add(res);
    req.on('close', () => p.pendengar.delete(res));
  });
  // Pustaka
  api.get('/pustaka', bungkus(() => ({karakter: daftarDesainPustaka()})));
  api.put(
    '/pustaka/karakter/:id',
    bungkus((req) => {
      const id = String(req.params.id).replace(/[^a-z0-9-]/gi, '');
      const d = {...(req.body as DesainKarakter), id};
      tulisJson(path.join(PUSTAKA, 'karakter', `${id}.json`), d);
      return d;
    }),
  );
  api.get('/pustaka/karakter/:id.svg', (req, res) => {
    const d = daftarDesainPustaka().find((x) => x.id === req.params.id);
    if (!d) return res.status(404).end();
    res.type('image/svg+xml').send(svgKarakter(d));
  });
  api.get('/pustaka/latar/:jenis/:waktu.svg', (req, res) => {
    if (!LATAR.includes(req.params.jenis as JenisLatar) || !WAKTU.includes(req.params.waktu as Waktu)) return res.status(404).end();
    res.type('image/svg+xml').send(svgLatar(req.params.jenis as JenisLatar, req.params.waktu as Waktu));
  });
  app.use('/api', api);
  app.use('/berkas/proyek', express.static(PROYEK, {fallthrough: false}));

  const vite = await createVite({
    configFile: false,
    root: path.join(APP, 'src', 'dashboard'),
    plugins: [react()],
    cacheDir: path.join(ROOT, 'cache', 'vite'),
    server: {middlewareMode: true, hmr: {port: PORT + 1}},
    appType: 'spa',
    logLevel: 'warn',
  });
  app.use(vite.middlewares);

  const srv = app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`\n🎬 KAMAR EDITOR siap di  ${url}\n   (biarkan jendela ini terbuka; tekan Ctrl+C untuk berhenti)\n`);
    if (process.env.BUKA_BROWSER === '1') bukaBrowser(url);
  });
  srv.on('error', (e: NodeJS.ErrnoException) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`✖ Port ${PORT} sedang dipakai program lain (mungkin Kamar Editor sudah terbuka di jendela lain).`);
      console.error(`  Buka http://localhost:${PORT} di browser, atau isi PORT=3005 di file .env lalu jalankan lagi.`);
      if (process.env.BUKA_BROWSER === '1') bukaBrowser(`http://localhost:${PORT}`);
    } else console.error('✖ Dashboard gagal dijalankan:', e.message);
    process.exit(1);
  });
}

function bukaBrowser(url: string) {
  const [cmd, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try {
    const p = spawn(cmd as string, args as string[], {detached: true, stdio: 'ignore', windowsHide: true});
    p.on('error', () => {});
    p.unref();
  } catch {
    /* tidak apa-apa: user bisa membuka alamatnya sendiri */
  }
}

main().catch((e) => {
  logError('studio', e);
  console.error('✖ Dashboard gagal dijalankan:', e instanceof Error ? e.message : e);
  process.exit(1);
});
