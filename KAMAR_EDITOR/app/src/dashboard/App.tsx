import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Player, type PlayerRef} from '@remotion/player';
import {VideoCerita} from '../remotion/VideoCerita';
import {hitungKamera} from '../remotion/Adegan';
import type {Kamera} from '../remotion/latar/Latar';
import type {Adegan, Storyboard} from '../shared/tipe';
import {QARI, QARI_BAWAAN, SURAH} from '../shared/quran';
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

const WARNA_LATAR: Record<string, string> = {desa: '#5f9c4a', gua: '#5b4f86', 'hutan-bambu': '#3f7d55', puncak: '#b0705a', istana: '#c9a441', pantai: '#3f8fc0', padang: '#b8a050', candi: '#8a8478', 'hutan-tropis': '#2f7a3a', pegunungan: '#5a7a8a', kota: '#7a88a8', sawah: '#8ccf4a', sungai: '#4aa0c8', pasar: '#d9a441', rumah: '#9a6a40', kuburan: '#4a4a5a', gurun: '#e8c080', salju: '#dfe8f4', 'kota-arab': '#c89a62', kabah: '#2a2a2a', 'istana-arab': '#8a1f24', perkemahan: '#d9822b', 'kemah-gurun': '#4a3a2e', langit: '#7cc0ee', 'negeri-saba': '#6aa048', 'istana-saba': '#127a54', 'istana-kaca': '#5fb8e0', laut: '#24709f', 'masjid-jauh': '#4f9a6a', 'masjid-dekat': '#1f8a5c', 'masjid-dalam': '#9a2430'};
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
  const [sampah, setSampah] = useState<Array<{id: string; nama: string; judul: string; dihapus: string; adegan: number}>>([]);
  const muatSampah = useCallback(() => api.arsip().then(setSampah).catch(() => {}), []);
  useEffect(() => {
    muatSampah();
  }, [muatSampah]);
  const hapusProyek = async (nama: string, judul: string) => {
    if (!confirm(`Hapus video "${judul}" dari Kamar Editor?\n\nYang dihapus hanya file videonya. Naskah, tokoh (pakaian & aksesoris), suara, SFX, musik, dan subtitle TETAP disimpan di 📦 Arsip (folder KAMAR_EDITOR/arsip) dan bisa dipulihkan kapan saja tanpa membuat suara ulang.`)) return;
    try {
      const h = await api.hapusProyek(nama);
      alert(`Video dihapus.\n\nData yang disimpan:\n• Naskah: naskah/${h.naskah}.md\n• ${h.suara} file suara + SFX + musik → ${h.ke}\n• Tokoh: ${h.tokohDisimpan ? `${h.tokohDisimpan} desain baru disalin ke Pustaka` : 'sudah ada di Pustaka'}`);
      if (aktif === nama) setAktif(null);
      await muatDaftar();
      muatSampah();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };
  const pulihkan = async (id: string) => {
    try {
      const h = await api.pulihkan(id);
      await muatDaftar();
      muatSampah();
      setAktif(h.nama);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    }
  };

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
    if (!aktif) {
      setData(null);
      setSb(null);
      return;
    }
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
  const [modeSeret, setModeSeret] = useState(false);
  const adeganSeret = adeganDiPutar >= 0 ? adeganDiPutar : pilih;

  const perluSuara = useMemo(() => {
    if (!sb || !data) return {ids: [] as string[], karakter: 0};
    const ids = sb.adegan.filter((a) => data.statusSuara[a.id] && data.statusSuara[a.id] !== 'ok').map((a) => a.id);
    return {ids, karakter: sb.adegan.filter((a) => ids.includes(a.id)).reduce((n, a) => n + a.narasi.length, 0)};
  }, [sb, data]);

  const geserAdegan = (i: number, arah: -1 | 1) => pindahAdegan(i, i + arah);
  /** Pindahkan adegan ke posisi mana pun (suara, tokoh & arahan ikut pindah karena terikat id adegan). */
  const pindahAdegan = (dari: number, ke: number) =>
    ubahSb((s) => {
      if (dari === ke || dari < 0 || ke < 0 || dari >= s.adegan.length || ke >= s.adegan.length) return s;
      const [a] = s.adegan.splice(dari, 1);
      s.adegan.splice(ke, 0, a);
      setPilih(ke);
      return s;
    });
  const [seret, setSeret] = useState<{dari: number; ke: number} | null>(null);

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

  // Duplikat: salinan persis (narasi, suara, SFX, tokoh, aksi, properti, kamera) tepat setelah adegan ini.
  const duplikatAdegan = (i: number) =>
    ubahSb((s) => {
      const asal = s.adegan[i];
      if (!asal) return s;
      s.adegan.splice(i + 1, 0, {...structuredClone(asal), id: `${asal.id.replace(/-salinan.*$/, '')}-salinan-${Date.now().toString(36)}`});
      setPilih(i + 1);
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
          <Chip ok={Boolean(status?.penulis)} label={status?.penulis === 'gemini' ? 'Gemini · aktif' : status?.penulis === 'claude' ? 'Claude · aktif' : status?.penulis === 'gratis' ? 'AI gratis · aktif' : 'Penulis lokal'} judul={status?.penulis ? `Naskah & arahan visual ditulis oleh ${status.penulis === 'gemini' ? 'Google Gemini' : status.penulis === 'claude' ? 'Claude' : 'AI gratis tanpa kunci (Ollama di komputer ini bila terpasang, atau Pollinations.ai lewat internet). Isi GEMINI_API_KEY agar lebih bagus.'}` : 'Isi GEMINI_API_KEY (gratis, aistudio.google.com/apikey) di .env agar AI yang menulis naskah'} />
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
            <div key={p.nama} className="baris-proyek">
              <button className={`item-proyek ${p.nama === aktif ? 'aktif' : ''}`} onClick={() => setAktif(p.nama)}>
                <div className="mini">{p.thumbnail ? <img src={`/berkas/proyek/${encodeURIComponent(p.nama)}/${p.thumbnail}?v=${p.diubah}`} alt="" /> : <span>🎞</span>}</div>
                <div>
                  <div className="nama">{p.judul}</div>
                  <div className="kecil">
                    {p.adegan} adegan {p.render ? '· ✔ dirender' : ''}
                  </div>
                </div>
              </button>
              <button className="hapus-proyek" title="Hapus video ini (data naskah, tokoh, suara, musik tetap disimpan di Arsip)" onClick={() => hapusProyek(p.nama, p.judul)}>
                🗑
              </button>
            </div>
          ))}
          {!daftar.length ? <div className="kosong">Belum ada proyek. Klik “Buat Video Baru”.</div> : null}
        </div>
        <details className="sampah" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && muatSampah()}>
          <summary title="Data video yang sudah dihapus (naskah, tokoh, suara, musik) — bisa dipulihkan">📦 Arsip data{sampah.length ? ` (${sampah.length})` : ''}</summary>
          {sampah.length ? (
            sampah.map((x) => (
              <div key={x.id} className="item-sampah">
                <div>
                  <div className="nama">{x.judul}</div>
                  <div className="kecil">{x.adegan} adegan · video dihapus {x.dihapus}</div>
                </div>
                <button className="tombol kecil" title="Kembalikan jadi proyek (suara lama ikut kembali; tinggal render ulang)" onClick={() => pulihkan(x.id)}>↩ Pulihkan</button>
              </div>
            ))
          ) : (
            <div className="kosong">Arsip kosong.</div>
          )}
        </details>
      </aside>

      <main className="tengah">
        {props && sb ? (
          <>
            <div className="panggung">
              <div className="bingkai-player" style={{aspectRatio: `${sb.lebar} / ${sb.tinggi}`}}>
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
                style={{width: '100%', height: '100%', borderRadius: 10, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.6)'}}
              />
              {modeSeret && sb.adegan[adeganSeret] ? (
                <SeretTokoh
                  adegan={sb.adegan[adeganSeret]}
                  kamera={props.adegan[adeganSeret] ? hitungKamera(sb.adegan[adeganSeret], Math.max(0, frame - props.adegan[adeganSeret].mulaiFrame), props.adegan[adeganSeret].durasiFrame, sb.adegan[adeganSeret].id) : {x: 0, y: 0, zoom: 1, putar: 0}}
                  lebar={sb.lebar}
                  tinggi={sb.tinggi}
                  ubah={(idx, x, y) => ubahSb((s) => ({...s, adegan: s.adegan.map((a, j) => (j === adeganSeret ? {...a, karakter: a.karakter.map((k, n) => (n === idx ? {...k, x, y, posisiManual: true} : k))} : a))}))}
                />
              ) : null}
              <button
                className={`tombol kecil tombol-seret ${modeSeret ? 'dipilih' : ''}`}
                title="Seret tokoh di layar untuk memindahkannya ke kiri/kanan dan ke atas/bawah"
                onClick={() => {
                  if (!modeSeret) {
                    player.current?.pause();
                    if (adeganDiPutar !== pilih) lompatKe(pilih);
                  }
                  setModeSeret(!modeSeret);
                }}
              >
                ✋ {modeSeret ? 'Selesai geser' : 'Geser tokoh'}
              </button>
              </div>
            </div>
            <div className="timeline">
              <div className="timeline-atas">
                <span>
                  Timeline · {sb.adegan.length} adegan · {(props.totalFrame / sb.fps).toFixed(1)} detik
                </span>
                <span className="aksi-timeline">
                  <button className="tombol kecil" onClick={() => geserAdegan(pilih, -1)} title="Pindah ke kiri">◀</button>
                  <button className="tombol kecil" onClick={() => geserAdegan(pilih, 1)} title="Pindah ke kanan">▶</button>
                  <select className="pindah-ke" value="" title="Pindahkan adegan terpilih ke urutan mana pun (atau seret klipnya)" onChange={(e) => e.target.value && pindahAdegan(pilih, Number(e.target.value) - 1)}>
                    <option value="">↔ Pindah ke…</option>
                    {sb.adegan.map((_, k) => (k === pilih ? null : <option key={k} value={k + 1}>{k === 0 ? 'Paling awal (1)' : k === sb.adegan.length - 1 ? `Paling akhir (${k + 1})` : `Urutan ${k + 1}`}</option>))}
                  </select>
                  <button className="tombol kecil" onClick={latarOtomatis} title="Pilih latar, waktu & cuaca setiap adegan dari narasinya">🎨 Latar otomatis</button>
                  <button className="tombol kecil" onClick={tambahAdegan}>＋ Adegan</button>
                  <button className="tombol kecil" title="Gandakan adegan terpilih (lengkap dengan suara, tokoh, aksi & properti)" onClick={() => duplikatAdegan(pilih)}>⧉ Duplikat</button>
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
                      className={`klip ${i === pilih ? 'dipilih' : ''} ${i === adeganDiPutar ? 'diputar' : ''} ${seret?.dari === i ? 'diseret' : ''} ${seret && seret.ke === i && seret.dari !== i ? (seret.dari < i ? 'sisip-kanan' : 'sisip-kiri') : ''}`}
                      style={{flexGrow: info.durasiFrame, borderTopColor: WARNA_LATAR[a.latar] ?? '#888'}}
                      onClick={() => lompatKe(i)}
                      title={`${a.narasi}\n\n(Seret untuk memindahkan adegan ini)`}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(i));
                        setSeret({dari: i, ke: i});
                      }}
                      onDragOver={(e) => {
                        if (!seret) return;
                        e.preventDefault();
                        if (seret.ke !== i) setSeret({...seret, ke: i});
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (seret) pindahAdegan(seret.dari, i);
                        setSeret(null);
                      }}
                      onDragEnd={() => setSeret(null)}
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
              ubahSb={ubahSb}
              generateSuara={() => jalankan(() => api.suara(data.nama, [adeganAktif.id]), 'suara', () => muatProyek(data.nama))}
            />
          ) : tab === 'suara' ? (
            <PanelSuara sb={sb} voices={voices} ubahSb={ubahSb} perlu={perluSuara} sibuk={sibuk} kuota={status?.kuota ?? null} generate={(sfx) => jalankan(() => api.suara(data.nama, perluSuara.ids, sfx), 'suara', () => muatProyek(data.nama))} />
          ) : tab === 'subtitle' ? (
            <PanelSubtitle sb={sb} meta={meta} ubahSb={ubahSb} sibuk={sibuk} buatMusik={() => jalankan(async () => {await api.simpan(data.nama, sb); return api.musik(data.nama);}, 'musik', () => muatProyek(data.nama))} />
          ) : tab === 'pustaka' ? (
            <PanelPustaka meta={meta} />
          ) : tab === 'render' ? (
            <PanelRender data={data} sb={sb ?? undefined} ubahSb={ubahSb} sibuk={sibuk} render={(cepat) => jalankan(() => api.render(data.nama, cepat), 'render', () => muatProyek(data.nama))} buka={() => api.bukaFolder(data.nama).then((r) => !r.ok && alert(`Buka manual: ${r.folder}`))}
              hapusVideo={() => {
                if (!confirm('Hapus file video (MP4) hasil render proyek ini?\nAdegan, suara, dan naskah TIDAK ikut terhapus — bisa dirender ulang kapan saja.')) return;
                api.hapusVideo(data.nama).then(() => muatProyek(data.nama)).then(() => muatDaftar()).catch((e) => setGalat(e.message));
              }}
              hapusProyek={() => hapusProyek(data.nama, data.storyboard.judul)}
            />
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
          mulaiQuran={(b) => {
            setModalBaru(false);
            jalankan(() => api.quranProyek(b), 'buat', async (p) => {
              await muatDaftar();
              if (p.tipe === 'selesai') {
                const l = p.hasil as {nama?: string};
                if (l?.nama) setAktif(l.nama);
              }
            });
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
  mulaiQuran: (b: {surah: number; dari: number; sampai: number; qari?: string; gaya?: string; nama?: string}) => void;
}> = ({meta, voices, status, tutup, keNaskah, mulai, mulaiQuran}) => {
  const [jenis, setJenis] = useState<'cerita' | 'quran'>('cerita');
  const [surah, setSurah] = useState(1);
  const [dari, setDari] = useState(1);
  const [sampai, setSampai] = useState(7);
  const [qari, setQari] = useState(QARI_BAWAAN);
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
        <div className="tombol-baris" style={{justifyContent: 'flex-start', marginBottom: 8}}>
          <button className={`tombol ${jenis === 'cerita' ? 'utama' : ''}`} onClick={() => setJenis('cerita')}>
            🎬 Dari ide cerita
          </button>
          <button className={`tombol ${jenis === 'quran' ? 'utama' : ''}`} onClick={() => setJenis('quran')}>
            📖 Lantunan ayat Al-Qur'an
          </button>
        </div>
        {jenis === 'quran' ? (
          <>
            <p className="catatan">
              Tiap ayat = satu adegan: murattal <b>qari asli</b> (bukan suara AI) + teks Arab + terjemahan Kemenag, dengan pemandangan alam yang tenang (tanpa tokoh) dan tanpa musik. Teks & rekaman diunduh otomatis (perlu internet, tidak memakai kredit ElevenLabs).
            </p>
            <label>
              Surah
              <select
                value={surah}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSurah(n);
                  setDari(1);
                  setSampai(Math.min(SURAH[n - 1].ayat, 10));
                }}
              >
                {SURAH.map((s) => (
                  <option key={s.nomor} value={s.nomor}>
                    {s.nomor}. {s.nama} ({s.ayat} ayat)
                  </option>
                ))}
              </select>
            </label>
            <div className="dua">
              <label>
                Dari ayat
                <input type="number" min={1} max={SURAH[surah - 1].ayat} value={dari} onChange={(e) => {
                  const v = Math.max(1, Math.min(SURAH[surah - 1].ayat, Number(e.target.value) || 1));
                  setDari(v);
                  if (sampai < v) setSampai(v);
                }} />
              </label>
              <label>
                Sampai ayat
                <input type="number" min={dari} max={SURAH[surah - 1].ayat} value={sampai} onChange={(e) => setSampai(Math.max(dari, Math.min(SURAH[surah - 1].ayat, Number(e.target.value) || dari)))} />
              </label>
            </div>
            <div className="dua">
              <label>
                Qari
                <select value={qari} onChange={(e) => setQari(e.target.value)}>
                  {QARI.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nama}
                    </option>
                  ))}
                </select>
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
              Judul / nama proyek (opsional)
              <input value={nama} onChange={(e) => setNama(e.target.value)} placeholder={`QS. ${SURAH[surah - 1].nama} : ${dari === sampai ? dari : `${dari}–${sampai}`}`} />
            </label>
            <p className="catatan">{sampai - dari + 1} ayat → {sampai - dari + 1} adegan. Setiap adegan tetap bisa diubah latar, waktu, properti, atau ditambah tokoh di Editor Adegan.</p>
            <div className="tombol-baris">
              <button className="tombol" onClick={tutup}>
                Batal
              </button>
              <button className="tombol utama" disabled={sampai - dari + 1 > 60} onClick={() => mulaiQuran({surah, dari, sampai, qari, gaya: gaya || undefined, nama: nama.trim() || undefined})}>
                📖 Buat Video Ayat
              </button>
            </div>
          </>
        ) : (
          <>
        <p className="catatan">
          Ingin membaca & mengatur naskahnya dulu (durasi bebas 30 detik–5 menit)?{' '}
          <a href="#naskah" onClick={(e) => (e.preventDefault(), keNaskah())}>
            Buka 📝 Penulis Naskah
          </a>
        </p>
        <label>
          Cukup ketik judul (atau ide cerita)
          <textarea rows={3} value={ide} onChange={(e) => setIde(e.target.value)} placeholder="Contoh: Polisi Jujur dan Ojol Misterius — atau — Pemuda desa menemukan pedang tua di gua" autoFocus />
        </label>
        <p className="catatan">
          Otomatis: naskah lengkap (disimpan di 📝 Penulis Naskah) → tokoh berpakaian sesuai perannya → suara tiap tokoh berbeda → emosi & mimik wajah per kalimat → musik sesuai suasana → <b>hook 3 detik pertama</b> (teks layar + hentakan suara) agar penonton penasaran.
        </p>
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
          {status?.penulis ? `Naskah & storyboard akan ditulis oleh ${status.penulis === 'gemini' ? 'Gemini' : status.penulis === 'claude' ? 'Claude' : 'AI gratis (tanpa kunci)'}.` : 'Belum ada kunci AI (GEMINI_API_KEY gratis / ANTHROPIC_API_KEY): naskah memakai penulis lokal (kerangka cerita). Anda tetap bisa mengedit setiap adegan setelahnya.'}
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
          </>
        )}
      </div>
    </div>
  );
};

/** Lapisan di atas pratinjau: tokoh bisa diseret ke kiri/kanan dan ke atas/bawah.
 *  Tokoh dicari langsung dari gambar yang tampil (elemen ber-atribut data-tokoh), jadi selalu tepat walau kamera zoom/geser. */
function SeretTokoh({adegan, kamera, ubah}: {adegan: Adegan; kamera: Kamera; lebar: number; tinggi: number; ubah: (idx: number, x: number, y: number) => void}) {
  const ref = useRef<HTMLDivElement>(null);
  const [, setDetak] = useState(0);
  const [seret, setSeret] = useState<{idx: number; id: string; x0: number; y0: number; px: number; py: number; dx: number; dy: number} | null>(null);
  // perbarui kotak penanda saat gambar pratinjau berubah
  useEffect(() => {
    const t = setInterval(() => setDetak((d) => d + 1), 400);
    return () => clearInterval(t);
  }, []);
  const z = kamera.zoom || 1;
  const kotakTokoh = (): Array<{id: string; idx: number; x: number; y: number; w: number; h: number}> => {
    const lapis = ref.current;
    const induk = lapis?.parentElement;
    if (!lapis || !induk) return [];
    const r = lapis.getBoundingClientRect();
    const hasil: Array<{id: string; idx: number; x: number; y: number; w: number; h: number}> = [];
    const sudah = new Set<string>();
    induk.querySelectorAll<SVGGElement>('[data-tokoh]').forEach((el) => {
      const id = el.getAttribute('data-tokoh') ?? '';
      const idx = adegan.karakter.findIndex((k) => k.id === id);
      if (idx < 0 || sudah.has(id)) return;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return;
      sudah.add(id);
      hasil.push({id, idx, x: (b.left - r.left) / r.width, y: (b.top - r.top) / r.height, w: b.width / r.width, h: b.height / r.height});
    });
    return hasil;
  };
  const titik = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height};
  };
  const turun = (e: React.PointerEvent) => {
    const p = titik(e);
    let pilih: ReturnType<typeof kotakTokoh>[number] | undefined;
    let jarak = Infinity;
    for (const b of kotakTokoh()) {
      const dx = Math.max(b.x - p.x, 0, p.x - (b.x + b.w));
      const dy = Math.max(b.y - p.y, 0, p.y - (b.y + b.h));
      const d = Math.hypot(dx, dy);
      if (d < jarak) {
        jarak = d;
        pilih = b;
      }
    }
    if (!pilih || jarak > 0.08) return;
    const k = adegan.karakter[pilih.idx];
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setSeret({idx: pilih.idx, id: pilih.id, x0: k.x, y0: k.y ?? 0.86, px: p.x, py: p.y, dx: 0, dy: 0});
  };
  const gerak = (e: React.PointerEvent) => {
    if (!seret) return;
    const p = titik(e);
    setSeret({...seret, dx: p.x - seret.px, dy: p.y - seret.py});
  };
  const lepas = () => {
    if (seret && (Math.abs(seret.dx) > 0.002 || Math.abs(seret.dy) > 0.002)) {
      const x = Math.round(Math.min(1.1, Math.max(-0.1, seret.x0 + seret.dx / z)) * 100) / 100;
      const y = Math.round(Math.min(1.1, Math.max(0.15, seret.y0 + seret.dy / z)) * 100) / 100;
      ubah(seret.idx, x, y);
    }
    setSeret(null);
  };
  return (
    <div ref={ref} className="lapis-seret" onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}>
      {kotakTokoh().map((b) => {
        const aktif = seret?.id === b.id;
        const x = b.x + (aktif ? seret.dx : 0);
        const y = b.y + (aktif ? seret.dy : 0);
        return (
          <div key={b.id} className={`kotak-tokoh ${aktif ? 'aktif' : ''}`} style={{left: `${x * 100}%`, top: `${y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%`}}>
            <span>{b.idx + 1}</span>
          </div>
        );
      })}
      <div className="petunjuk-seret">Seret tokoh: kiri/kanan &amp; atas/bawah</div>
    </div>
  );
}
