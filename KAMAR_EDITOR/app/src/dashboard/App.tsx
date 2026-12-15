import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Player, type PlayerRef} from '@remotion/player';
import {VideoCerita} from '../remotion/VideoCerita';
import type {Adegan, Storyboard} from '../shared/tipe';
import {api, ikutiPekerjaan, type DataProyek, type ItemProyek, type Meta, type Status, type Voice, type PesanAliran} from './api';
import {EditorAdegan} from './EditorAdegan';
import {PanelSuara, PanelSubtitle, PanelPustaka, PanelRender} from './Panel';
import {RuangNaskah} from './RuangNaskah';
import {aturSuasana} from '../shared/suasana';

type Tab = 'adegan' | 'suara' | 'subtitle' | 'pustaka' | 'render';

export interface LogBaris {
  pesan: string;
  jenis: string;
}

export interface StatePekerjaan {
  id: string;
  jenis: string;
  log: LogBaris[];
  progres: number;
  status: 'jalan' | 'selesai' | 'gagal';
}

const WARNA_LATAR: Record<string, string> = {desa: '#5f9c4a', gua: '#5b4f86', 'hutan-bambu': '#3f7d55', puncak: '#b0705a', istana: '#c9a441', pantai: '#3f8fc0', padang: '#b8a050', candi: '#8a8478', 'hutan-tropis': '#2f7a3a', pegunungan: '#5a7a8a', kota: '#7a88a8', sawah: '#8ccf4a', sungai: '#4aa0c8', pasar: '#d9a441', rumah: '#9a6a40', kuburan: '#4a4a5a', gurun: '#e8c080', salju: '#dfe8f4'};
const LABEL_STATUS: Record<string, string> = {ok: 'Suara siap', pratinjau: 'Belum bersuara (pratinjau)', usang: 'Narasi berubah — perlu generate ulang', belum: 'Belum ada suara'};

export const App: React.FC = () => {
  const [mode, setModeState] = useState<'studio' | 'naskah'>(() => (location.hash === '#naskah' ? 'naskah' : 'studio'));
  const setMode = useCallback((m: 'studio' | 'naskah') => {
    setModeState(m);
    history.replaceState(null, '', m === 'naskah' ? '#naskah' : location.pathname);
  }, []);
  useEffect(() => {
    const h = () => setModeState(location.hash === '#naskah' ? 'naskah' : 'studio');
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  const [status, setStatus] = useState<Status | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [daftar, setDaftar] = useState<ItemProyek[]>([]);
  const [aktif, setAktif] = useState<string | null>(null);
  const [data, setData] = useState<DataProyek | null>(null);
  const [sb, setSb] = useState<Storyboard | null>(null);
  const [pilih, setPilih] = useState(0);
  const [tab, setTab] = useState<Tab>('adegan');
  const [modalBaru, setModalBaru] = useState(false);
  const [pekerjaan, setPekerjaan] = useState<StatePekerjaan | null>(null);
  const [menyimpan, setMenyimpan] = useState<'tersimpan' | 'menyimpan' | 'galat'>('tersimpan');
  const [galat, setGalat] = useState<string | null>(null);
  const [frame, setFrame] = useState(0);
  const player = useRef<PlayerRef>(null);
  const timerSimpan = useRef<ReturnType<typeof setTimeout> | null>(null);

  const muatStatus = useCallback(() => api.status().then(setStatus).catch(() => {}), []);
  const muatDaftar = useCallback(() => api.daftar().then(setDaftar).catch((e) => setGalat(e.message)), []);

  useEffect(() => {
    muatStatus();
    muatDaftar();
    api.meta().then(setMeta);
  }, [muatStatus, muatDaftar]);

  // Selama kunci ElevenLabs belum terbaca / belum valid, cek ulang tiap 5 detik (edit .env tanpa restart).
  const elOk = Boolean(status?.elevenlabs && (status.kuota || status.kuotaTakTerbaca));
  useEffect(() => {
    if (elOk) return;
    const t = setInterval(muatStatus, 5000);
    return () => clearInterval(t);
  }, [elOk, muatStatus]);
  useEffect(() => {
    if (status?.elevenlabs && voices.length === 0) api.voices().then(setVoices).catch((e) => setGalat(`Daftar voice ElevenLabs gagal dimuat: ${e.message}`));
  }, [status?.elevenlabs, voices.length]);

  useEffect(() => {
    if (!aktif && daftar.length) setAktif(daftar[0].nama);
  }, [daftar, aktif]);

  const muatProyek = useCallback(async (nama: string) => {
    const d = await api.proyek(nama);
    setData(d);
    setSb(d.storyboard);
    return d;
  }, []);

  useEffect(() => {
    if (!aktif) return;
    setPilih(0);
    muatProyek(aktif).catch((e) => setGalat(e.message));
  }, [aktif, muatProyek]);

  // Simpan otomatis (debounce) setiap storyboard diubah.
  const ubahSb = useCallback(
    (fn: (s: Storyboard) => Storyboard) => {
      setSb((lama) => {
        if (!lama || !aktif) return lama;
        const baru = fn(structuredClone(lama));
        setMenyimpan('menyimpan');
        if (timerSimpan.current) clearTimeout(timerSimpan.current);
        timerSimpan.current = setTimeout(() => {
          api
            .simpan(aktif, baru)
            .then((d) => {
              setData(d);
              setMenyimpan('tersimpan');
            })
            .catch((e) => {
              setMenyimpan('galat');
              setGalat(e.message);
            });
        }, 650);
        return baru;
      });
    },
    [aktif],
  );

  const jalankan = useCallback(
    async (mulai: () => Promise<{pekerjaan: string}>, jenis: string, setelah?: (p: PesanAliran) => void) => {
      try {
        const {pekerjaan: id} = await mulai();
        setPekerjaan({id, jenis, log: [], progres: 0, status: 'jalan'});
        ikutiPekerjaan(id, (p) => {
          setPekerjaan((s) => {
            if (!s || s.id !== id) return s;
            if (p.tipe === 'log') return {...s, log: [...s.log, {pesan: p.pesan ?? '', jenis: p.jenis ?? 'info'}]};
            if (p.tipe === 'progres') return {...s, progres: p.progres ?? s.progres};
            if (p.tipe === 'selesai') return {...s, status: 'selesai', progres: 100};
            return {...s, status: 'gagal', log: [...s.log, {pesan: p.pesan ?? 'Gagal', jenis: 'error'}]};
          });
          if (p.tipe === 'selesai' || p.tipe === 'gagal') {
            muatStatus();
            muatDaftar();
            setelah?.(p);
          }
        });
      } catch (e) {
        setGalat(e instanceof Error ? e.message : String(e));
      }
    },
    [muatStatus, muatDaftar],
  );

  const props = data?.props;
  const adeganAktif = sb?.adegan[pilih];

  const lompatKe = (i: number) => {
    setPilih(i);
    const info = props?.adegan[i];
    if (info) player.current?.seekTo(info.mulaiFrame + 2);
  };

  useEffect(() => {
    const p = player.current;
    if (!p) return;
    const h = (e: {detail: {frame: number}}) => setFrame(e.detail.frame);
    p.addEventListener('frameupdate', h);
    return () => p.removeEventListener('frameupdate', h);
  }, [props]);

  const adeganDiPutar = props ? props.adegan.findIndex((a) => frame >= a.mulaiFrame && frame < a.mulaiFrame + a.durasiFrame) : -1;

  const perluSuara = useMemo(() => {
    if (!sb || !data) return {ids: [] as string[], karakter: 0};
    const ids = sb.adegan.filter((a) => data.statusSuara[a.id] && data.statusSuara[a.id] !== 'ok').map((a) => a.id);
    return {ids, karakter: sb.adegan.filter((a) => ids.includes(a.id)).reduce((n, a) => n + a.narasi.length, 0)};
  }, [sb, data]);

  const geserAdegan = (i: number, arah: -1 | 1) =>
    ubahSb((s) => {
      const j = i + arah;
      if (j < 0 || j >= s.adegan.length) return s;
      [s.adegan[i], s.adegan[j]] = [s.adegan[j], s.adegan[i]];
      setPilih(j);
      return s;
    });

  const latarOtomatis = () => {
    if (!sb) return;
    if (!confirm('Atur ulang latar, waktu & cuaca SEMUA adegan dari isi narasinya?\n(Narasi, suara, tokoh & musik tidak berubah.)')) return;
    const hasil = aturSuasana(sb.judul, sb.adegan.map((a) => a.narasi.replace(/^"|"$/g, '')), sb.gaya === 'horor-ringan');
    ubahSb((s) => {
      s.adegan.forEach((a, i) => {
        const k = hasil[i];
        a.latar = k.latar;
        a.waktu = k.waktu;
        a.cuaca = k.cuaca === 'cerah' ? undefined : k.cuaca;
      });
      return s;
    });
    const jenis = [...new Set(hasil.map((k) => k.latar))];
    alert(`Selesai. Latar yang dipakai: ${jenis.join(', ')}.\nCek pratinjau, lalu Render ulang.`);
  };

  const tambahAdegan = () =>
    ubahSb((s) => {
      const dasar: Adegan = adeganAktif
        ? {...structuredClone(adeganAktif), id: `adegan-${Date.now().toString(36)}`, narasi: 'Narasi baru...', suara: undefined, sfx: []}
        : {id: `adegan-${Date.now().toString(36)}`, narasi: 'Narasi baru...', pembicara: 'narator', latar: 'desa', waktu: 'siang', karakter: [], kamera: {gerak: 'zoom-in'}, transisi: 'pudar', partikel: 'debu'};
      s.adegan.splice(pilih + 1, 0, dasar);
      setPilih(pilih + 1);
      return s;
    });

  const hapusAdegan = (i: number) => {
    if (!sb || sb.adegan.length <= 1) return;
    if (!confirm(`Hapus adegan ${i + 1}?`)) return;
    ubahSb((s) => {
      s.adegan.splice(i, 1);
      setPilih(Math.max(0, i - 1));
      return s;
    });
  };

  const sibuk = pekerjaan?.status === 'jalan';

  return (
    <div className="kerangka">
      <header className="atas">
        <div className="logo">
          <span className="lampu" /> KAMAR <b>EDITOR</b>
        </div>
        <nav className="mode">
          <button className={mode === 'studio' ? 'aktif' : ''} onClick={() => setMode('studio')}>
            🎬 Studio Video
          </button>
          <button className={mode === 'naskah' ? 'aktif' : ''} onClick={() => setMode('naskah')}>
            📝 Penulis Naskah
          </button>
          <a className="tombol-panduan" href="/panduan" target="_blank" rel="noreferrer" title="Panduan lengkap: cara pakai, kamus kata kunci, senjata, musik, solusi masalah">
            📖 Panduan
          </a>
        </nav>
        <div className="chips">
          <Chip ok={elOk} label={status?.kuota ? `ElevenLabs · sisa ${status.kuota.sisa.toLocaleString('id')} karakter` : status?.kuotaTakTerbaca ? 'ElevenLabs · siap' : status?.elevenlabs ? 'ElevenLabs · kunci bermasalah' : 'ElevenLabs · isi .env'} judul={status?.galatKuota ?? (status?.kuota?.reset ? `Kuota terisi ulang ${status.kuota.reset}` : '')} />
          <Chip ok={Boolean(status?.claude)} label={status?.claude ? 'Claude · aktif' : 'Penulis lokal'} judul={status?.claude ? 'Naskah ditulis oleh Claude' : 'Isi ANTHROPIC_API_KEY di .env agar Claude yang menulis naskah'} />
          <Chip ok={Boolean(status?.ffmpeg)} label={status?.ffmpeg ? 'FFmpeg siap' : 'FFmpeg belum terpasang'} />
        </div>
        <div className="simpan">{mode === 'naskah' ? (menyimpan === 'tersimpan' ? '● tersimpan' : menyimpan === 'menyimpan' ? '○ menyimpan…' : '✕ gagal menyimpan') : aktif ? (menyimpan === 'tersimpan' ? '● tersimpan' : menyimpan === 'menyimpan' ? '○ menyimpan…' : '✕ gagal menyimpan') : ''}</div>
      </header>

      {status && (!status.elevenlabs || status.galatKuota || status.catatanEnv?.length) ? (
        <div className="banner-env">
          {!status.elevenlabs ? (
            <div>
              ⚠ Kunci ElevenLabs belum terbaca. Buka <code>{status.root + (status.root.includes('\\') ? '\\' : '/') + '.env'}</code> dengan Notepad, isi baris <code>ELEVENLABS_API_KEY=sk_…</code>, lalu simpan (Ctrl+S). Halaman ini mengecek ulang otomatis.
            </div>
          ) : null}
          {status.elevenlabs && status.galatKuota ? <div>⚠ {status.galatKuota}</div> : null}
          {(status.catatanEnv ?? []).map((c) => (
            <div key={c}>ℹ {c}</div>
          ))}
        </div>
      ) : null}

      {mode === 'naskah' ? (
        meta ? (
          <RuangNaskah
            meta={meta}
            status={status}
            voices={voices}
            sibuk={sibuk}
            jalankan={jalankan}
            setGalat={setGalat}
            setMenyimpan={setMenyimpan}
            keStudio={(nama) => {
              setMode('studio');
              muatDaftar();
              if (nama === aktif) muatProyek(nama).catch(() => {});
              setAktif(nama);
            }}
            panelPekerjaan={pekerjaan ? <PanelPekerjaan p={pekerjaan} tutup={() => setPekerjaan(null)} /> : null}
          />
        ) : null
      ) : (
        <>
      <aside className="kiri">
        <button className="tombol utama penuh" onClick={() => setModalBaru(true)} disabled={sibuk}>
          ＋ Buat Video Baru
        </button>
        <div className="judul-bagian">Proyek</div>
        <div className="daftar-proyek">
          {daftar.map((p) => (
            <button key={p.nama} className={`item-proyek ${p.nama === aktif ? 'aktif' : ''}`} onClick={() => setAktif(p.nama)}>
              <div className="mini">{p.thumbnail ? <img src={`/berkas/proyek/${encodeURIComponent(p.nama)}/${p.thumbnail}?v=${p.diubah}`} alt="" /> : <span>🎞</span>}</div>
              <div>
                <div className="nama">{p.judul}</div>
                <div className="kecil">
                  {p.adegan} adegan {p.render ? '· ✔ dirender' : ''}
                </div>
              </div>
            </button>
          ))}
          {!daftar.length ? <div className="kosong">Belum ada proyek. Klik “Buat Video Baru”.</div> : null}
        </div>
      </aside>

      <main className="tengah">
        {props && sb ? (
          <>
            <div className="panggung">
              <Player
                ref={player}
                component={VideoCerita}
                inputProps={props}
                durationInFrames={Math.max(1, props.totalFrame)}
                compositionWidth={sb.lebar}
                compositionHeight={sb.tinggi}
                fps={sb.fps}
                controls
                clickToPlay
                acknowledgeRemotionLicense
                style={{height: '100%', aspectRatio: `${sb.lebar} / ${sb.tinggi}`, borderRadius: 10, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.6)'}}
              />
            </div>
            <div className="timeline">
              <div className="timeline-atas">
                <span>
                  Timeline · {sb.adegan.length} adegan · {(props.totalFrame / sb.fps).toFixed(1)} detik
                </span>
                <span className="aksi-timeline">
                  <button className="tombol kecil" onClick={() => geserAdegan(pilih, -1)} title="Pindah ke kiri">◀</button>
                  <button className="tombol kecil" onClick={() => geserAdegan(pilih, 1)} title="Pindah ke kanan">▶</button>
                  <button className="tombol kecil" onClick={latarOtomatis} title="Pilih latar, waktu & cuaca setiap adegan dari narasinya">🎨 Latar otomatis</button>
                  <button className="tombol kecil" onClick={tambahAdegan}>＋ Adegan</button>
                  <button className="tombol kecil bahaya" onClick={() => hapusAdegan(pilih)}>Hapus</button>
                </span>
              </div>
              <div className="jalur">
                {props.adegan.map((info, i) => {
                  const a = sb.adegan[i];
                  if (!a) return null;
                  const st = data?.statusSuara[a.id] ?? 'belum';
                  return (
                    <button
                      key={info.id}
                      className={`klip ${i === pilih ? 'dipilih' : ''} ${i === adeganDiPutar ? 'diputar' : ''}`}
                      style={{flexGrow: info.durasiFrame, borderTopColor: WARNA_LATAR[a.latar] ?? '#888'}}
                      onClick={() => lompatKe(i)}
                      title={a.narasi}
                    >
                      <div className="klip-atas">
                        <b>{i + 1}</b>
                        <span className={`titik ${st}`} title={LABEL_STATUS[st]} />
                        <span className="dur">{(info.durasiFrame / sb.fps).toFixed(1)}s</span>
                      </div>
                      <div className="klip-teks">{a.narasi}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="kosong besar">{aktif ? 'Memuat proyek…' : 'Pilih atau buat proyek.'}</div>
        )}
      </main>

      <section className="kanan">
        <nav className="tab">
          {(
            [
              ['adegan', 'Adegan'],
              ['suara', 'Suara'],
              ['subtitle', 'Subtitle & Gaya'],
              ['pustaka', 'Pustaka'],
              ['render', 'Render'],
            ] as Array<[Tab, string]>
          ).map(([k, l]) => (
            <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </nav>
        <div className="isi-tab">
          {!sb || !meta || !data ? null : tab === 'adegan' && adeganAktif ? (
            <EditorAdegan
              key={adeganAktif.id}
              nomor={pilih + 1}
              adegan={adeganAktif}
              sb={sb}
              meta={meta}
              voices={voices}
              status={data.statusSuara[adeganAktif.id]}
              sibuk={sibuk}
              desain={props?.desain}
              ubah={(fn) => ubahSb((s) => ({...s, adegan: s.adegan.map((a, i) => (i === pilih ? fn(a) : a))}))}
              generateSuara={() => jalankan(() => api.suara(data.nama, [adeganAktif.id]), 'suara', () => muatProyek(data.nama))}
            />
          ) : tab === 'suara' ? (
            <PanelSuara sb={sb} voices={voices} ubahSb={ubahSb} perlu={perluSuara} sibuk={sibuk} kuota={status?.kuota ?? null} generate={(sfx) => jalankan(() => api.suara(data.nama, perluSuara.ids, sfx), 'suara', () => muatProyek(data.nama))} />
          ) : tab === 'subtitle' ? (
            <PanelSubtitle sb={sb} meta={meta} ubahSb={ubahSb} sibuk={sibuk} buatMusik={() => jalankan(async () => {await api.simpan(data.nama, sb); return api.musik(data.nama);}, 'musik', () => muatProyek(data.nama))} />
          ) : tab === 'pustaka' ? (
            <PanelPustaka meta={meta} />
          ) : tab === 'render' ? (
            <PanelRender data={data} sibuk={sibuk} render={(cepat) => jalankan(() => api.render(data.nama, cepat), 'render', () => muatProyek(data.nama))} buka={() => api.bukaFolder(data.nama).then((r) => !r.ok && alert(`Buka manual: ${r.folder}`))} />
          ) : null}
        </div>
        {pekerjaan ? <PanelPekerjaan p={pekerjaan} tutup={() => setPekerjaan(null)} /> : null}
      </section>

        </>
      )}

      {modalBaru && meta ? (
        <ModalBaru
          meta={meta}
          voices={voices}
          status={status}
          tutup={() => setModalBaru(false)}
          keNaskah={() => {
            setModalBaru(false);
            setMode('naskah');
          }}
          mulai={(b) => {
            setModalBaru(false);
            jalankan(() => api.buat(b), 'buat', async (p) => {
              await muatDaftar();
              if (p.tipe === 'selesai') {
                const l = p.hasil as {nama?: string};
                if (l?.nama) setAktif(l.nama);
              }
            });
          }}
        />
      ) : null}
      {galat ? (
        <div className="toast" onClick={() => setGalat(null)}>
          ⚠ {galat}
        </div>
      ) : null}
    </div>
  );
};

const Chip: React.FC<{ok: boolean; label: string; judul?: string}> = ({ok, label, judul}) => (
  <span className={`chip ${ok ? 'ok' : 'tidak'}`} title={judul}>
    {label}
  </span>
);

const PanelPekerjaan: React.FC<{p: StatePekerjaan; tutup: () => void}> = ({p, tutup}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo(0, ref.current.scrollHeight);
  }, [p.log.length]);
  const nama = {buat: 'Membuat video', suara: 'Generate suara', render: 'Render video', naskah: 'Menulis naskah', inspirasi: 'Cari inspirasi & tulis naskah', sesuaikan: 'Menyesuaikan durasi naskah', musik: 'Menyusun musik'}[p.jenis] ?? p.jenis;
  return (
    <div className={`pekerjaan ${p.status}`}>
      <div className="pekerjaan-atas">
        <b>
          {p.status === 'jalan' ? '⏳' : p.status === 'selesai' ? '✔' : '✖'} {nama}
        </b>
        {p.status !== 'jalan' ? (
          <button className="tombol kecil" onClick={tutup}>
            Tutup
          </button>
        ) : null}
      </div>
      {p.status === 'jalan' && p.progres > 0 ? (
        <div className="bar">
          <div style={{width: `${p.progres}%`}} />
        </div>
      ) : null}
      <div className="log" ref={ref}>
        {p.log.map((l, i) => (
          <div key={i} className={`baris ${l.jenis}`}>
            {l.pesan}
          </div>
        ))}
      </div>
    </div>
  );
};

const ModalBaru: React.FC<{
  meta: Meta;
  voices: Voice[];
  status: Status | null;
  tutup: () => void;
  keNaskah: () => void;
  mulai: (b: {ide: string; nama?: string; gaya?: string; voice?: string; tanpaSuara?: boolean; durasi?: number}) => void;
}> = ({meta, voices, status, tutup, keNaskah, mulai}) => {
  const [ide, setIde] = useState('');
  const [nama, setNama] = useState('');
  const [gaya, setGaya] = useState('');
  const [voice, setVoice] = useState('');
  const [tanpaSuara, setTanpaSuara] = useState(false);
  const [durasi, setDurasi] = useState(60);
  const perkiraanKredit = Math.round(durasi * 13.5);
  return (
    <div className="latar-modal" onClick={tutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Buat Video Baru</h2>
        <p className="catatan">
          Ingin membaca & mengatur naskahnya dulu (durasi bebas 30 detik–5 menit)?{' '}
          <a href="#naskah" onClick={(e) => (e.preventDefault(), keNaskah())}>
            Buka 📝 Penulis Naskah
          </a>
        </p>
        <label>
          Ide cerita / judul
          <textarea rows={3} value={ide} onChange={(e) => setIde(e.target.value)} placeholder="Contoh: Pemuda desa miskin menemukan pedang tua di gua dan menjadi pendekar" autoFocus />
        </label>
        <div className="dua">
          <label>
            Nama proyek (opsional)
            <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="otomatis dari ide" />
          </label>
          <label>
            Gaya
            <select value={gaya} onChange={(e) => setGaya(e.target.value)}>
              <option value="">Otomatis</option>
              {Object.values(meta.preset).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Durasi target
          <select value={durasi} onChange={(e) => setDurasi(Number(e.target.value))}>
            <option value={60}>±1 menit (10–15 adegan)</option>
            <option value={120}>±2 menit (22–30 adegan)</option>
            <option value={180}>±3 menit (33–45 adegan)</option>
          </select>
        </label>
        <label>
          Voice narator
          <select value={voice} onChange={(e) => setVoice(e.target.value)}>
            <option value="">Bawaan (George — Storyteller)</option>
            {voices.map((v) => (
              <option key={v.voice_id} value={v.voice_id}>
                {v.name} {v.category && v.category !== 'premade' ? `(${v.category})` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="centang">
          <input type="checkbox" checked={tanpaSuara} onChange={(e) => setTanpaSuara(e.target.checked)} /> Tanpa suara dulu (hemat kredit — bisa generate suara nanti)
        </label>
        <p className="catatan">
          {status?.claude ? 'Naskah & storyboard akan ditulis oleh Claude.' : 'ANTHROPIC_API_KEY kosong: naskah memakai penulis lokal (kerangka cerita). Anda tetap bisa mengedit setiap adegan setelahnya.'}
          {` Perkiraan narasi: ±${perkiraanKredit.toLocaleString('id')} kredit ElevenLabs`}
          {status?.kuota ? ` (sisa kuota ${status.kuota.sisa.toLocaleString('id')}${status.kuota.sisa < perkiraanKredit ? ' — TIDAK CUKUP, video akan dibuat tanpa suara dulu' : ''}).` : '.'}
          {durasi > 60 ? ' Video panjang butuh waktu render lebih lama (±4 menit per menit video).' : ''}
        </p>
        <div className="tombol-baris">
          <button className="tombol" onClick={tutup}>
            Batal
          </button>
          <button className="tombol utama" disabled={!ide.trim()} onClick={() => mulai({ide, nama: nama || undefined, gaya: gaya || undefined, voice: voice || undefined, tanpaSuara, durasi})}>
            🎬 Jalankan Pipeline
          </button>
        </div>
      </div>
    </div>
  );
};
