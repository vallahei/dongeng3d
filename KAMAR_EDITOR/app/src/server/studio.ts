// Dashboard "KAMAR EDITOR": server Express + Vite (mode middleware) di http://localhost:3000
import {muatEnv, catatanEnv} from '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import express from 'express';
import {createServer as createVite} from 'vite';
import react from '@vitejs/plugin-react';
import {APP, CACHE, PROYEK, PUSTAKA, ROOT, folderProyek, pastikan, tulisJson, bacaJson} from '../lib/jalur';
import {logError, logKeputusan} from '../lib/log';
import {adaGemini, cekKunciGemini} from '../lib/gemini';
import {mesinAI} from '../lib/ai';
import * as el from '../lib/elevenlabs';
import {bacaStoryboard, bersihkanPustakaLama, daftarDesainPustaka, daftarProyek, daftarArsip, eksporSubtitle, hapusFileVideo, hapusProyek, pulihkanProyek, siapkanProps, simpanStoryboard, statusSuara} from '../lib/proyek';
import {buatVideo, generateSuara, generateSfx, siapkanMusik, type Log} from '../lib/pipeline';
import {renderProyek} from '../lib/render';
import {cekFfmpeg} from '../lib/audio';
import {svgKarakter, svgLatar, svgProperti, svgSenjata} from '../lib/aset';
import {susunMusik} from '../lib/musik';
import {GAYA_MUSIK, MUSIK_PER_ID} from '../shared/musik';
import {ADAT, SENJATA, SENJATA_PER_ID} from '../shared/senjata';
import {PRESET} from '../shared/preset';
import {AKSI, CUACA, EKSPRESI, GERAK_KAMERA, LATAR, PARTIKEL, PROPERTI, TRANSISI, WAKTU, type DesainKarakter, type JenisLatar, type Storyboard, type Waktu} from '../shared/tipe';
import {normalisasi} from '../shared/storyboard';
import {slug} from '../lib/jalur';
import {bacaNaskah, daftarNaskah, amankanNaskahProyek, hapusNaskah, naskahKeStoryboard, normalisasiNaskah, sesuaikanDurasi, simpanNaskah, tulisNaskah} from '../lib/naskah';
import {naskahKeMarkdown, naskahKeTeks, uraiTeksNaskah, type Naskah} from '../shared/naskah';
import {cariInspirasiDanTulis} from '../lib/inspirasi';
import {siapkanPort} from './port';
import {ambilAyat, storyboardAyat, unduhMurattal} from '../lib/quran';
import {QARI, SURAH} from '../shared/quran';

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
    statusSuara: statusSuara(sb, nama),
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
      let geminiOk = adaGemini();
      if (geminiOk) {
        const g = await cekKunciGemini();
        geminiOk = g.ok;
        if (!g.ok) catatan.push(`${g.pesan ?? 'GEMINI_API_KEY ditolak Google.'} Tempel kuncinya apa adanya (jangan ditambah huruf apa pun) di baris GEMINI_API_KEY=.`);
      }
      return {elevenlabs: el.adaKey(), catatanEnv: catatan, kuotaTakTerbaca, kuota, galatKuota, claude: Boolean((process.env.ANTHROPIC_API_KEY ?? '').trim()), gemini: geminiOk, penulis: mesinAI(), ffmpeg: cekFfmpeg().ada, root: ROOT};
    }),
  );
  api.get('/meta', bungkus(() => ({musik: GAYA_MUSIK, senjata: SENJATA, adat: ADAT.map(({kunci: _k, ...a}) => a), preset: PRESET, latar: LATAR, waktu: WAKTU, cuaca: CUACA, ekspresi: EKSPRESI, aksi: AKSI, kamera: GERAK_KAMERA, transisi: TRANSISI, partikel: PARTIKEL, properti: PROPERTI})));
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
  const sedangDikerjakan = (nama: string) => [...kerja.values()].some((p) => p.proyek === nama && p.status === 'jalan');
  api.delete(
    '/proyek/:nama',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      if (sedangDikerjakan(nama)) throw new Error('Proyek ini sedang diproses (suara/render). Tunggu selesai dulu.');
      const naskah = amankanNaskahProyek(nama, bacaStoryboard(nama));
      const h = hapusProyek(nama);
      logKeputusan(`Video ${nama} dihapus dari Kamar Editor; datanya (naskah ${naskah}, tokoh, suara, SFX, musik, subtitle) diarsipkan di ${h.ke}.`);
      return {ok: true, naskah, ...h};
    }),
  );
  api.delete(
    '/proyek/:nama/video',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      if (sedangDikerjakan(nama)) throw new Error('Proyek ini sedang diproses. Tunggu selesai dulu.');
      return {ok: true, ...hapusFileVideo(nama)};
    }),
  );
  api.get('/arsip', bungkus(() => daftarArsip()));
  api.post('/arsip/:id/pulihkan', bungkus((req) => ({ok: true, ...pulihkanProyek(String(req.params.id))})));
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
      masuk.musik.dibuat = lama.musik.dibuat;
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
    '/proyek/:nama/musik',
    bungkus((req) => {
      const nama = validNama(req.params.nama);
      const p = mulaiPekerjaan('musik', nama, async (log) => {
        await siapkanMusik(nama, log, true);
        return {ok: true};
      });
      return {pekerjaan: p.id};
    }),
  );
  // Contoh 20 detik tiap gaya musik (dibuat sekali, disimpan di cache/musik-contoh/)
  api.get('/musik/contoh/:id.mp3', async (req, res) => {
    const g = MUSIK_PER_ID[req.params.id];
    if (!g) return res.status(404).end();
    try {
      const f = path.join(pastikan(path.join(CACHE, 'musik-contoh')), `${g.id}.mp3`);
      if (!fs.existsSync(f)) await susunMusik(f, 20, g, 11);
      res.type('audio/mpeg').sendFile(f);
    } catch (e) {
      res.status(500).send(String(e));
    }
  });
  api.get('/pustaka/senjata/:id.svg', (req, res) => {
    if (!SENJATA_PER_ID[req.params.id]) return res.status(404).end();
    res.type('image/svg+xml').send(svgSenjata(req.params.id));
  });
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
  // ───────────── Penulis Naskah ─────────────
  api.get('/naskah', bungkus(() => daftarNaskah()));
  api.post(
    '/naskah/tulis',
    bungkus((req) => {
      const {ide, gaya, durasi, nada, tokoh, catatan} = req.body ?? {};
      if (!ide || typeof ide !== 'string' || !ide.trim()) throw new Error('Isi ide cerita terlebih dahulu.');
      const p = mulaiPekerjaan('naskah', `naskah:${Date.now()}`, async (log) => {
        const n = await tulisNaskah({ide, gaya: gaya || undefined, durasi: Number(durasi) || 60, nada: nada || undefined, tokoh: tokoh || undefined, catatan: catatan || undefined}, log);
        return {id: n.id};
      });
      return {pekerjaan: p.id};
    }),
  );
  api.post(
    '/naskah/impor',
    bungkus((req) => {
      const {teks, judul, durasi, gaya} = req.body ?? {};
      if (typeof teks !== 'string' || !teks.trim()) throw new Error('Tempel teks naskahnya dulu.');
      const u = uraiTeksNaskah(teks);
      if (!u.baris.length) throw new Error('Tidak ada kalimat yang bisa dibaca dari teks itu.');
      const j = (typeof judul === 'string' && judul.trim()) || u.judul || u.baris[0].teks.split(/\s+/).slice(0, 6).join(' ');
      return simpanNaskah(normalisasiNaskah({judul: j, ide: u.ide || j, hook: u.hook, musik: u.musik, gaya, durasi: Number(durasi) || Math.max(30, Math.round(u.baris.reduce((x, b) => x + b.teks.length, 0) / 13.5 / 15) * 15), tokoh: u.tokoh, baris: u.baris, sumber: 'manual'}));
    }),
  );
  api.post(
    '/naskah/kosong',
    bungkus((req) => {
      const judul = (typeof req.body?.judul === 'string' && req.body.judul.trim()) || 'Naskah Baru';
      return simpanNaskah(normalisasiNaskah({judul, ide: judul, durasi: Number(req.body?.durasi) || 60, gaya: req.body?.gaya, baris: [{id: '', pembicara: 'narator', teks: ''}], sumber: 'manual'}));
    }),
  );
  api.get('/naskah/:id', bungkus((req) => bacaNaskah(req.params.id)));
  api.put(
    '/naskah/:id',
    bungkus((req) => {
      bacaNaskah(req.params.id); // harus sudah ada
      return simpanNaskah({...(req.body as Naskah), id: req.params.id});
    }),
  );
  api.delete('/naskah/:id', bungkus((req) => (hapusNaskah(req.params.id), {ok: true})));
  api.post(
    '/naskah/:id/sesuaikan',
    bungkus((req) => {
      const id = bacaNaskah(req.params.id).id;
      const target = Number(req.body?.durasi);
      const p = mulaiPekerjaan('sesuaikan', `naskah:${id}`, async (log) => {
        const n = await sesuaikanDurasi(id, target || bacaNaskah(id).durasi, log);
        return {id: n.id};
      });
      return {pekerjaan: p.id};
    }),
  );
  api.get('/naskah/:id/unduh.:ext', (req, res) => {
    try {
      const n = bacaNaskah(req.params.id);
      const md = req.params.ext === 'md';
      res.setHeader('Content-Disposition', `attachment; filename="${n.id}.${md ? 'md' : 'txt'}"`);
      res.type(md ? 'text/markdown' : 'text/plain').send(md ? naskahKeMarkdown(n) : naskahKeTeks(n));
    } catch (e) {
      res.status((e as {status?: number}).status ?? 400).send(e instanceof Error ? e.message : String(e));
    }
  });
  const namaProyekBaru = (judul: string) => {
    const dasar = slug(judul);
    let nama = dasar;
    for (let i = 2; fs.existsSync(path.join(folderProyek(nama), 'storyboard.json')); i++) nama = `${dasar}-${i}`;
    return nama;
  };
  async function videoDariNaskah(n: Naskah, nama: string, b: {voice?: string; tanpaSuara?: boolean; render?: boolean}, log: Log) {
    log(`Naskah "${n.judul}" → proyek video "${nama}"`);
    const arahan = await naskahKeStoryboard(n, log);
    if (b.voice) arahan.storyboard.voiceNarator = String(b.voice);
    const laporan = await buatVideo({
      ide: n.ide || n.judul,
      nama,
      tanpaSuara: Boolean(b.tanpaSuara),
      tanpaRender: !b.render,
      storyboardAwal: {storyboard: arahan.storyboard, naskah: naskahKeMarkdown(n), desainBaru: arahan.desainBaru, sumber: arahan.sumber},
      log,
    });
    simpanNaskah({...bacaNaskah(n.id), proyek: laporan.nama});
    if (!b.render) log('Proyek siap. Cek di Studio Video, lalu klik Render.', 'ok');
    return laporan;
  }
  // ───── Ayat Al-Qur'an (teks + terjemahan + murattal qari asli) ─────
  api.get('/quran/surah', bungkus(() => ({surah: SURAH, qari: QARI})));
  api.get('/quran/ayat/:s/:a', bungkus((req) => ambilAyat(Number(req.params.s), Number(req.params.a))));
  // Murattal satu ayat (diunduh sekali ke cache/quran/audio, lalu diputar dari sini) — untuk tombol "Dengar qari".
  api.get(
    '/quran/murattal/:s/:a',
    bungkus(async (req, res) => {
      const file = await unduhMurattal(Number(req.params.s), Number(req.params.a), typeof req.query.qari === 'string' ? req.query.qari : undefined);
      res.type('audio/mpeg').sendFile(file);
    }),
  );
  api.post(
    '/quran/proyek',
    bungkus((req) => {
      const b = req.body ?? {};
      const surah = Math.round(Number(b.surah));
      const s = SURAH[surah - 1];
      if (!s) throw new Error('Pilih surah terlebih dahulu.');
      const dari = Math.max(1, Math.min(s.ayat, Math.round(Number(b.dari) || 1)));
      const sampai = Math.max(dari, Math.min(s.ayat, Math.round(Number(b.sampai) || dari)));
      if (sampai - dari + 1 > 60) throw new Error('Maksimal 60 ayat per video. Perkecil rentang ayatnya.');
      const judulAwal = (typeof b.nama === 'string' && b.nama.trim()) || `QS ${s.nama} ${dari === sampai ? dari : `${dari}-${sampai}`}`;
      const nama = namaProyekBaru(judulAwal);
      const p = mulaiPekerjaan('buat', nama, async (log) => {
        log(`Mengambil ${sampai - dari + 1} ayat QS. ${s.nama} (${dari}–${sampai}) beserta terjemahannya…`);
        const sb = await storyboardAyat({surah, dari, sampai, qari: b.qari, gaya: b.gaya, judul: typeof b.nama === 'string' ? b.nama : undefined});
        const naskah = [`# ${sb.judul}`, '', ...sb.adegan.map((a) => `**${a.ayat!.surah}:${a.ayat!.ayat}** ${a.ayat!.arab}\n\n_${a.ayat!.terjemah}_\n`)].join('\n');
        return buatVideo({ide: sb.ide, nama, tanpaSfx: true, tanpaRender: !b.render, storyboardAwal: {storyboard: sb, naskah, sumber: 'quran'}, log});
      });
      return {pekerjaan: p.id, nama};
    }),
  );
  api.post(
    '/naskah/:id/video',
    bungkus((req) => {
      const n = bacaNaskah(req.params.id);
      if (!n.baris.some((b) => b.teks.trim())) throw new Error('Naskah masih kosong.');
      const nama = namaProyekBaru((typeof req.body?.nama === 'string' && req.body.nama.trim()) || n.judul);
      const p = mulaiPekerjaan('buat', nama, (log) => videoDariNaskah(n, nama, req.body ?? {}, log));
      return {pekerjaan: p.id, nama};
    }),
  );
  api.post(
    '/naskah/inspirasi',
    bungkus((req) => {
      const {tema, jenis, durasi, gaya, nada, catatan, video} = req.body ?? {};
      const p = mulaiPekerjaan('inspirasi', `naskah:${Date.now()}`, async (log) => {
        const n = await cariInspirasiDanTulis({tema: tema || undefined, jenis: jenis || undefined, durasi: Number(durasi) || 60, gaya: gaya || undefined, nada: nada || undefined, catatan: catatan || undefined}, log);
        if (!video) return {id: n.id};
        const laporan = await videoDariNaskah(n, namaProyekBaru(n.judul), video, log);
        return {id: n.id, nama: laporan.nama};
      });
      return {pekerjaan: p.id};
    }),
  );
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
  api.get('/pustaka/properti/:jenis.svg', (req, res) => {
    if (!(PROPERTI as readonly string[]).includes(req.params.jenis)) return res.status(404).end();
    res.type('image/svg+xml').send(svgProperti(req.params.jenis));
  });
  api.get('/pustaka/latar/:jenis/:waktu.svg', (req, res) => {
    if (!LATAR.includes(req.params.jenis as JenisLatar) || !WAKTU.includes(req.params.waktu as Waktu)) return res.status(404).end();
    res.type('image/svg+xml').send(svgLatar(req.params.jenis as JenisLatar, req.params.waktu as Waktu));
  });
  app.use('/api', api);
  app.get('/panduan', async (_req, res) => {
    const f = path.join(ROOT, 'PANDUAN.html');
    if (!fs.existsSync(f)) await import('../cli/panduan');
    res.sendFile(f);
  });
  app.use('/berkas/proyek', express.static(PROYEK, {fallthrough: false}));

  const {port: PORT_AKTIF, hmr} = await siapkanPort(PORT);
  const vite = await createVite({
    configFile: false,
    root: path.join(APP, 'src', 'dashboard'),
    plugins: [react()],
    cacheDir: path.join(ROOT, 'cache', 'vite'),
    server: {middlewareMode: true, hmr: {port: hmr}},
    appType: 'spa',
    logLevel: 'warn',
  });
  app.use(vite.middlewares);

  bersihkanPustakaLama();
  const srv = app.listen(PORT_AKTIF, () => {
    const url = `http://localhost:${PORT_AKTIF}`;
    console.log(`\n🎬 KAMAR EDITOR siap di  ${url}\n   (biarkan jendela ini terbuka; tekan Ctrl+C untuk berhenti)\n`);
    const halaman = (process.env.BUKA_HALAMAN ?? '').replace(/[^a-z-]/g, '');
    if (halaman) console.log(`   Penulis Naskah:  ${url}/#${halaman}\n`);
    if (process.env.BUKA_BROWSER === '1') bukaBrowser(halaman ? `${url}/#${halaman}` : url);
  });
  srv.on('error', (e: NodeJS.ErrnoException) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`✖ Port ${PORT_AKTIF} sedang dipakai program lain. Tutup semua jendela hitam Kamar Editor, lalu jalankan MULAI.bat lagi.`);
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
