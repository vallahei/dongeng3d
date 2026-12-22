// Penulis Naskah: tulis / tempel / edit naskah dengan durasi yang bisa diatur, lalu jadikan video Kamar Editor.
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {api, type ItemNaskah, type Meta, type PesanAliran, type Status, type Voice} from './api';
import {
  DURASI_MAKS,
  DURASI_MIN,
  KARAKTER_PER_DETIK,
  JENIS_INSPIRASI,
  NADA,
  detikBaris,
  estimasiNaskah,
  fmtDurasi,
  fmtJam,
  idBaris,
  naskahKeTeks,
  rencanaDurasi,
  slugTokoh,
  statusDurasi,
  type BarisNaskah,
  type Naskah,
} from '../shared/naskah';
import {promptUntukGemini} from '../shared/promptGemini';
import {EMOSI} from '../shared/emosi';
import {QARI, QARI_BAWAAN, SURAH, cariRujukanAyat, labelAyat, namaSurah, urlMurattal, type RujukanAyat} from '../shared/quran';

type Jalankan = (mulai: () => Promise<{pekerjaan: string}>, jenis: string, setelah?: (p: PesanAliran) => void) => Promise<void>;

const PILIHAN_CEPAT = [30, 45, 60, 90, 120, 180, 240, 300];
const LABEL_STATUS = {kurang: 'kurang', pas: 'pas', lebih: 'kelebihan'} as const;

export const RuangNaskah: React.FC<{
  meta: Meta;
  status: Status | null;
  voices: Voice[];
  sibuk: boolean;
  jalankan: Jalankan;
  keStudio: (nama: string) => void;
  setGalat: (s: string) => void;
  setMenyimpan: (s: 'tersimpan' | 'menyimpan' | 'galat') => void;
  panelPekerjaan: React.ReactNode;
}> = ({meta, status, voices, sibuk, jalankan, keStudio, setGalat, setMenyimpan, panelPekerjaan}) => {
  const [daftar, setDaftar] = useState<ItemNaskah[]>([]);
  const [aktif, setAktif] = useState<string | null>(null);
  const [n, setN] = useState<Naskah | null>(null);
  const [modal, setModal] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tunda = useRef<Naskah | null>(null);

  const muatDaftar = useCallback(() => api.daftarNaskah().then((d) => (setDaftar(d), d)), []);
  useEffect(() => {
    muatDaftar().then((d) => setAktif((a) => a ?? d[0]?.id ?? null)).catch((e) => setGalat(e.message));
  }, [muatDaftar, setGalat]);

  const simpanSekarang = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const x = tunda.current;
    tunda.current = null;
    if (!x) return;
    try {
      await api.simpanNaskah(x);
      setMenyimpan('tersimpan');
      muatDaftar();
    } catch (e) {
      setMenyimpan('galat');
      setGalat(e instanceof Error ? e.message : String(e));
    }
  }, [muatDaftar, setGalat, setMenyimpan]);

  const muat = useCallback(
    async (id: string) => {
      await simpanSekarang();
      const x = await api.naskah(id);
      setN(x);
      setAktif(id);
      return x;
    },
    [simpanSekarang],
  );
  useEffect(() => {
    if (aktif && aktif !== n?.id) muat(aktif).catch((e) => setGalat(e.message));
  }, [aktif, n?.id, muat, setGalat]);
  useEffect(() => () => void simpanSekarang(), [simpanSekarang]);

  const nRef = useRef<Naskah | null>(null);
  nRef.current = n;
  const ubah = useCallback(
    (fn: (x: Naskah) => Naskah) => {
      const lama = nRef.current;
      if (!lama) return;
      const baru = fn(structuredClone(lama));
      nRef.current = baru;
      setN(baru);
      tunda.current = baru;
      setMenyimpan('menyimpan');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(simpanSekarang, 700);
    },
    [simpanSekarang, setMenyimpan],
  );

  const ubahBaris = (i: number, fn: (b: BarisNaskah) => BarisNaskah) => ubah((x) => ({...x, baris: x.baris.map((b, k) => (k === i ? fn(b) : b))}));
  const sisip = (i: number, pembicara = 'narator') =>
    ubah((x) => {
      x.baris.splice(i, 0, {id: idBaris(), pembicara, teks: ''});
      setTimeout(() => document.querySelector<HTMLTextAreaElement>(`[data-baris="${i}"]`)?.focus(), 30);
      return x;
    });
  const geser = (i: number, arah: -1 | 1) =>
    ubah((x) => {
      const j = i + arah;
      if (j >= 0 && j < x.baris.length) [x.baris[i], x.baris[j]] = [x.baris[j], x.baris[i]];
      return x;
    });
  const pindahKe = (i: number, ke: number) =>
    ubah((x) => {
      if (ke < 0 || ke >= x.baris.length || ke === i) return x;
      const baris = [...x.baris];
      const [b] = baris.splice(i, 1);
      baris.splice(ke, 0, b);
      return {...x, baris};
    });
  const hapus = (i: number) => ubah((x) => ({...x, baris: x.baris.filter((_, k) => k !== i)}));
  // Sisipkan ayat Al-Qur'an (satu baris per ayat) — teks Arab & terjemahan diambil dari server, suaranya murattal qari asli.
  const [ambilAyat, setAmbilAyat] = useState<string | null>(null);
  const sisipAyat = async (i: number, daftar: RujukanAyat[]) => {
    const total = daftar.reduce((x, r) => x + r.sampai - r.dari + 1, 0);
    if (total > 12 && !confirm(`Akan menyisipkan ${total} ayat (${daftar.map((r) => r.label).join(', ')}).\n\nSetiap ayat dilantunkan qari ±6–20 detik, jadi video bisa bertambah ±${Math.round(total * 10)} detik. Lanjutkan?\n\n(Bisa dihapus satu per satu setelahnya.)`)) return;
    const baru: BarisNaskah[] = [];
    try {
      let k = 0;
      for (const r of daftar)
        for (let a = r.dari; a <= r.sampai; a++) {
          setAmbilAyat(`Mengambil ayat ${++k}/${total}…`);
          const t = await api.quranAyat(r.surah, a);
          baru.push({id: idBaris(), pembicara: 'narator', teks: t.terjemah, ayat: {surah: r.surah, ayat: a, arab: t.arab, terjemah: t.terjemah}});
        }
    } catch (e) {
      setGalat(`Ayat belum bisa diambil (periksa internet): ${e instanceof Error ? e.message : e}`);
    } finally {
      setAmbilAyat(null);
    }
    if (baru.length) ubah((x) => ({...x, baris: [...x.baris.slice(0, i), ...baru, ...x.baris.slice(i)]}));
  };
  const [formAyat, setFormAyat] = useState<{surah: number; dari: number; sampai: number} | null>(null);

  const est = useMemo(() => (n ? estimasiNaskah(n) : {karakter: 0, detik: 0, dialog: 0}), [n]);
  const mulaiBaris = useMemo(() => {
    let t = 0;
    return (n?.baris ?? []).map((b) => {
      const m = t;
      t += detikBaris(b.teks, b.ayat);
      return m;
    });
  }, [n]);

  const setelahTulis = async (p: PesanAliran) => {
    await muatDaftar();
    const id = (p.hasil as {id?: string} | undefined)?.id;
    const nama = (p.hasil as {nama?: string} | undefined)?.nama;
    if (p.tipe === 'selesai' && nama) return keStudio(nama);
    if (p.tipe === 'selesai' && id) {
      setN(null);
      setAktif(id);
    }
  };

  const sedangSesuaikan = sibuk;
  const r = n ? rencanaDurasi(n.durasi) : null;
  const st = n ? statusDurasi(est.detik, n.durasi) : 'pas';
  const kurangKarakter = r ? Math.max(0, Math.round(n!.durasi * KARAKTER_PER_DETIK - est.karakter)) : 0;

  return (
    <>
      <aside className="kiri">
        <button className="tombol utama penuh" onClick={() => setModal(true)} disabled={sibuk}>
          ＋ Naskah Baru
        </button>
        <div className="judul-bagian">Naskah</div>
        <div className="daftar-proyek">
          {daftar.map((d) => {
            const s = statusDurasi(d.detik, d.durasi);
            return (
              <div key={d.id} className="baris-proyek">
              <button className={`item-proyek ${d.id === aktif ? 'aktif' : ''}`} onClick={() => setAktif(d.id)}>
                <div className="mini">
                  <span>📝</span>
                </div>
                <div>
                  <div className="nama">{d.judul}</div>
                  <div className="kecil">
                    <span className={`dot-durasi ${s}`} /> {fmtJam(d.detik)} / {fmtJam(d.durasi)} · {d.baris} baris
                  </div>
                </div>
              </button>
              <button
                className="hapus-proyek"
                title="Hapus naskah ini (dipindah ke cache/naskah-terhapus, masih bisa dikembalikan)"
                disabled={sibuk}
                onClick={async () => {
                  if (!confirm(`Hapus naskah "${d.judul}"?\n\nNaskah dipindah ke folder cache/naskah-terhapus (tidak hilang permanen). Video yang sudah dibuat dari naskah ini tidak ikut terhapus.`)) return;
                  if (d.id === aktif) {
                    tunda.current = null;
                    setN(null);
                  }
                  await api.hapusNaskah(d.id);
                  const baru = await muatDaftar();
                  if (d.id === aktif) setAktif(baru[0]?.id ?? null);
                }}
              >
                🗑
              </button>
              </div>
            );
          })}
          {!daftar.length ? <div className="kosong">Belum ada naskah. Klik “Naskah Baru”.</div> : null}
        </div>
      </aside>

      <main className="tengah naskah-tengah">
        {n ? (
          <div className="lembar">
            <input className="judul-naskah" value={n.judul} onChange={(e) => ubah((x) => ({...x, judul: e.target.value}))} placeholder="Judul" disabled={sedangSesuaikan} />
            {n.peringatan ? (
              <div className="kotak-info awas">
                {n.peringatan}{' '}
                <button className="tombol kecil" onClick={() => jalankan(() => api.tulisNaskah({ide: n.judul, gaya: n.gaya, durasi: n.durasi, nada: n.nada}), 'naskah', setelahTulis)}>
                  ✍ Tulis ulang sesuai judul
                </button>
              </div>
            ) : null}
            <div className="baris-info">
              <label>
                Ide / premis
                <input value={n.ide} onChange={(e) => ubah((x) => ({...x, ide: e.target.value}))} disabled={sedangSesuaikan} />
              </label>
              <label>
                Gaya
                <select value={n.gaya} onChange={(e) => ubah((x) => ({...x, gaya: e.target.value}))} disabled={sedangSesuaikan}>
                  {Object.values(meta.preset).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <EditorTokoh n={n} ubah={ubah} kunci={sedangSesuaikan} />

            <div className="daftar-baris">
              {n.baris.map((b, i) => (
                <React.Fragment key={b.id}>
                  {b.ayat ? (
                    <div className="kartu-baris ayat" id={`baris-${i}`}>
                      <div className="kb-kiri">
                        <b>{i + 1}</b>
                        <span className="kb-waktu" title="Mulai di detik ke-">
                          {fmtJam(mulaiBaris[i])}
                        </span>
                      </div>
                      <div className="kb-isi">
                        <div className="kb-atas">
                          <span className="label-ayat">📖 {labelAyat(b.ayat.surah, b.ayat.ayat)}</span>
                          <TombolDengar surah={b.ayat.surah} ayat={b.ayat.ayat} qari={n.qari} />
                          <span className="kecil">suara qari {QARI.find((q) => q.id === (n.qari || QARI_BAWAAN))?.nama} · tanpa kuota ElevenLabs</span>
                          <span className="kb-detik">±{detikBaris(b.teks, b.ayat).toFixed(1)} dtk</span>
                          <span className="kb-aksi">
                            <button className="tombol kecil" title="Naik" onClick={() => geser(i, -1)} disabled={sedangSesuaikan || i === 0}>
                              ↑
                            </button>
                            <button className="tombol kecil" title="Turun" onClick={() => geser(i, 1)} disabled={sedangSesuaikan || i === n.baris.length - 1}>
                              ↓
                            </button>
                            <button className="tombol kecil bahaya" title="Hapus ayat ini" onClick={() => hapus(i)} disabled={sedangSesuaikan}>
                              ✕
                            </button>
                          </span>
                        </div>
                        <p className="teks-arab" dir="rtl" lang="ar">
                          {b.ayat.arab}
                        </p>
                        <p className="terjemah-ayat">“{b.teks}”</p>
                      </div>
                    </div>
                  ) : (
                    <div className={`kartu-baris ${b.pembicara !== 'narator' ? 'dialog' : ''}`} id={`baris-${i}`}>
                      <div className="kb-kiri">
                        <b>{i + 1}</b>
                        <span className="kb-waktu" title="Mulai di detik ke-">
                          {fmtJam(mulaiBaris[i])}
                        </span>
                      </div>
                      <div className="kb-isi">
                        <div className="kb-atas">
                          <select value={b.pembicara} onChange={(e) => ubahBaris(i, (x) => ({...x, pembicara: e.target.value}))} disabled={sedangSesuaikan}>
                            <option value="narator">🎙 Narator</option>
                            {n.tokoh.map((t) => (
                              <option key={t.id} value={t.id}>
                                💬 {t.nama}
                              </option>
                            ))}
                          </select>
                          <select className="kb-emosi" value={b.emosi ?? ''} title="Emosi / cara bicara → nada suara & ekspresi wajah" onChange={(e) => ubahBaris(i, (x) => ({...x, emosi: e.target.value || undefined}))} disabled={sedangSesuaikan}>
                            <option value="">😐 biasa</option>
                            {Object.entries(EMOSI).map(([k, e]) => (
                              <option key={k} value={k}>
                                {e.label}
                              </option>
                            ))}
                            {b.emosi && !EMOSI[b.emosi] ? <option value={b.emosi}>{b.emosi}</option> : null}
                          </select>
                          <span className={`kb-detik ${b.teks.length > 130 ? 'panjang' : ''}`} title={`${b.teks.length} karakter`}>
                            ±{detikBaris(b.teks).toFixed(1)} dtk
                          </span>
                          <span className="kb-aksi">
                            <button className="tombol kecil" title="Naik" onClick={() => geser(i, -1)} disabled={sedangSesuaikan || i === 0}>
                              ↑
                            </button>
                            <button className="tombol kecil" title="Turun" onClick={() => geser(i, 1)} disabled={sedangSesuaikan || i === n.baris.length - 1}>
                              ↓
                            </button>
                            <select className="pindah-ke" value="" title="Pindahkan baris (adegan) ini ke urutan mana pun" disabled={sedangSesuaikan} onChange={(e) => e.target.value && pindahKe(i, Number(e.target.value) - 1)}>
                              <option value="">↔</option>
                              {n.baris.map((_, k) => (k === i ? null : <option key={k} value={k + 1}>ke {k + 1}</option>))}
                            </select>
                            <button className="tombol kecil bahaya" title="Hapus baris" onClick={() => hapus(i)} disabled={sedangSesuaikan}>
                              ✕
                            </button>
                          </span>
                        </div>
                        <TeksOtomatis
                          data-baris={i}
                          value={b.teks}
                          disabled={sedangSesuaikan}
                          placeholder={b.pembicara === 'narator' ? 'Tulis narasi (1–2 kalimat)…' : 'Tulis dialog tanpa tanda kutip…'}
                          onChange={(v) => ubahBaris(i, (x) => ({...x, teks: v}))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                              e.preventDefault();
                              sisip(i + 1, b.pembicara);
                            }
                          }}
                        />
                        <input
                          className="kb-catatan"
                          value={b.catatan ?? ''}
                          disabled={sedangSesuaikan}
                          placeholder="arahan visual (opsional, tidak dibacakan) — mis. gua · malam · Raka terkejut"
                          onChange={(e) => ubahBaris(i, (x) => ({...x, catatan: e.target.value || undefined}))}
                        />
                        <RujukanDiBaris teks={b.teks} sibuk={sedangSesuaikan || Boolean(ambilAyat)} sisipkan={(d) => sisipAyat(i + 1, d)} />
                      </div>
                    </div>
                  )}
                  <button className="sisip" onClick={() => sisip(i + 1)} disabled={sedangSesuaikan} title="Sisipkan baris di sini">
                    ＋
                  </button>
                </React.Fragment>
              ))}
            </div>
            <div className="tombol-baris">
              <button className="tombol" onClick={() => sisip(n.baris.length)} disabled={sedangSesuaikan}>
                ＋ Baris narasi
              </button>
              {n.tokoh.length ? (
                <button className="tombol" onClick={() => sisip(n.baris.length, n.tokoh[0].id)} disabled={sedangSesuaikan}>
                  ＋ Dialog
                </button>
              ) : null}
              <button className="tombol" onClick={() => setFormAyat(formAyat ? null : {surah: 1, dari: 1, sampai: 1})} disabled={sedangSesuaikan || Boolean(ambilAyat)}>
                📖 Ayat Al-Qur'an
              </button>
              {n.baris.some((b) => b.ayat) || formAyat ? (
                <label className="pilih-qari" title="Qari yang melantunkan semua ayat di naskah ini">
                  🎧 Qari
                  <select value={n.qari || QARI_BAWAAN} disabled={sedangSesuaikan} onChange={(e) => ubah((x) => ({...x, qari: e.target.value === QARI_BAWAAN ? undefined : e.target.value}))}>
                    {QARI.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.nama}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <span className="kecil">{ambilAyat ?? 'Tips: Ctrl+Enter di kotak teks = baris baru di bawahnya.'}</span>
            </div>
            {formAyat ? (
              <div className="form-ayat">
                <label>
                  Surah
                  <select
                    value={formAyat.surah}
                    onChange={(e) => {
                      const surah = Number(e.target.value);
                      setFormAyat({surah, dari: 1, sampai: 1});
                    }}
                  >
                    {SURAH.map((x) => (
                      <option key={x.nomor} value={x.nomor}>
                        {x.nomor}. {x.nama} ({x.ayat} ayat)
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Dari ayat
                  <input type="number" min={1} max={SURAH[formAyat.surah - 1].ayat} value={formAyat.dari} onChange={(e) => {
                    const dari = Math.max(1, Math.min(SURAH[formAyat.surah - 1].ayat, Number(e.target.value) || 1));
                    setFormAyat({...formAyat, dari, sampai: Math.max(dari, formAyat.sampai)});
                  }} />
                </label>
                <label>
                  Sampai
                  <input type="number" min={formAyat.dari} max={SURAH[formAyat.surah - 1].ayat} value={formAyat.sampai} onChange={(e) => setFormAyat({...formAyat, sampai: Math.max(formAyat.dari, Math.min(SURAH[formAyat.surah - 1].ayat, Number(e.target.value) || formAyat.dari))})} />
                </label>
                <button
                  className="tombol utama"
                  disabled={Boolean(ambilAyat)}
                  onClick={async () => {
                    const f = formAyat;
                    await sisipAyat(n.baris.length, [{surah: f.surah, dari: f.dari, sampai: f.sampai, label: `QS. ${namaSurah(f.surah)} : ${f.dari === f.sampai ? f.dari : `${f.dari}–${f.sampai}`}`}]);
                    setFormAyat(null);
                  }}
                >
                  Sisipkan di akhir naskah
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="kosong besar">{daftar.length ? 'Memuat naskah…' : 'Klik “＋ Naskah Baru” untuk mulai menulis.'}</div>
        )}
      </main>

      <section className="kanan">
        <div className="isi-tab">
          {n && r ? (
            <>
              <div className={`kartu durasi ${st}`}>
                <div className="durasi-angka">
                  <span>{fmtJam(est.detik)}</span>
                  <small>/ target {fmtJam(n.durasi)}</small>
                  <em className={st}>{LABEL_STATUS[st]}</em>
                </div>
                <div className="durasi-bar">
                  <div className="isi" style={{width: `${Math.min(100, (est.detik / (n.durasi * 1.25)) * 100)}%`}} />
                  <div className="target" style={{left: `${100 / 1.25}%`}} />
                </div>
                <div className="kecil">
                  {st === 'kurang'
                    ? `Kurang ±${fmtDurasi(n.durasi - est.detik)} — tambah ±${kurangKarakter.toLocaleString('id')} karakter (±${Math.max(1, Math.round(kurangKarakter / 70))} baris).`
                    : st === 'lebih'
                      ? `Lebih ±${fmtDurasi(est.detik - n.durasi)} dari target — ringkas atau buang beberapa baris.`
                      : 'Panjang naskah sudah pas dengan target.'}
                </div>
                <label className="geser">
                  <span>
                    Target durasi: <em>{fmtDurasi(n.durasi)}</em>
                  </span>
                  <input type="range" min={DURASI_MIN} max={DURASI_MAKS} step={15} value={n.durasi} disabled={sedangSesuaikan} onChange={(e) => ubah((x) => ({...x, durasi: Number(e.target.value)}))} />
                </label>
                <div className="pilih-cepat">
                  {PILIHAN_CEPAT.map((d) => (
                    <button key={d} className={`tombol kecil ${n.durasi === d ? 'dipilih' : ''}`} disabled={sedangSesuaikan} onClick={() => ubah((x) => ({...x, durasi: d}))}>
                      {d < 60 ? `${d}d` : `${d / 60}m`.replace('.5m', '½m')}
                    </button>
                  ))}
                </div>
                <button
                  className="tombol utama"
                  disabled={sibuk || st === 'pas'}
                  onClick={async () => {
                    await simpanSekarang();
                    jalankan(() => api.sesuaikanNaskah(n.id, n.durasi), 'sesuaikan', async () => {
                      await muatDaftar();
                      setN(null);
                    });
                  }}
                >
                  ✨ {st === 'lebih' ? 'Persingkat' : 'Perpanjang'} otomatis ke {fmtJam(n.durasi)}
                </button>
                <div className="kecil">
                  {status?.penulis
                    ? `${status.penulis === "gemini" ? "Gemini" : "Claude"} akan menulis ulang naskah sampai pas dengan target, mempertahankan inti cerita.`
                    : st === 'lebih'
                      ? 'Tanpa AI: baris dari bagian tengah cerita akan dibuang. Baca ulang setelahnya.'
                      : 'Tanpa AI: hanya naskah buatan penulis lokal yang bisa diperpanjang otomatis.'}
                </div>
              </div>

              {n.riset ? (
                <div className="kartu riset">
                  <b>🔎 Sumber inspirasi</b>
                  <div className="kecil">
                    {n.riset.mesin === 'claude-web' ? 'Dicari Claude di internet' : n.riset.mesin === 'gemini-web' ? 'Dicari Gemini di Google' : 'Dari Wikipedia bahasa Indonesia'}
                    {n.riset.tema ? ` · tema “${n.riset.tema}”` : ' · tema dipilih otomatis'}
                  </div>
                  {n.riset.ringkasan ? <div className="ringkasan-riset">{n.riset.ringkasan}</div> : null}
                  <ul className="daftar-sumber">
                    {n.riset.sumber.map((x) => (
                      <li key={x.url}>
                        <a href={x.url} target="_blank" rel="noreferrer noopener">
                          {x.judul}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <div className="kecil">Naskah diceritakan ulang dari sumber di atas. Cek kembali fakta & hak cipta sebelum diunggah.</div>
                </div>
              ) : null}

              <PetaNaskah n={n} />

              <div className="kartu">
                <b>Ringkasan</b>
                <div className="statistik">
                  <span>
                    <em>{n.baris.length}</em> adegan
                  </span>
                  <span>
                    <em>{est.karakter.toLocaleString('id')}</em> karakter
                  </span>
                  <span>
                    <em>{est.dialog}</em> dialog
                  </span>
                </div>
                <div className="kecil">
                  Saran untuk {fmtDurasi(n.durasi)}: {r.adeganMin}–{r.adeganMaks} adegan, {r.karakterMin.toLocaleString('id')}–{r.karakterMaks.toLocaleString('id')} karakter.
                  <br />
                  Biaya suara ±{est.karakter.toLocaleString('id')} kredit ElevenLabs
                  {status?.kuota ? ` (sisa ${status.kuota.sisa.toLocaleString('id')}${status.kuota.sisa < est.karakter ? ' — tidak cukup' : ''})` : ''}.
                </div>
              </div>

              <div className="kartu">
                <b>Simpan & bagikan</b>
                <div className="tombol-baris">
                  <button
                    className="tombol kecil"
                    onClick={() =>
                      navigator.clipboard
                        .writeText(naskahKeTeks(n))
                        .then(() => alert('Teks naskah disalin.'))
                        .catch(() => setGalat('Gagal menyalin ke clipboard.'))
                    }
                  >
                    📋 Salin teks
                  </button>
                  <a className="tombol kecil" href={`/api/naskah/${n.id}/unduh.md`} onClick={() => void simpanSekarang()}>
                    ⬇ .md
                  </a>
                  <a className="tombol kecil" href={`/api/naskah/${n.id}/unduh.txt`} onClick={() => void simpanSekarang()}>
                    ⬇ .txt
                  </a>
                  <button
                    className="tombol kecil bahaya"
                    disabled={sibuk}
                    onClick={async () => {
                      if (!confirm(`Hapus naskah "${n.judul}"?`)) return;
                      tunda.current = null;
                      await api.hapusNaskah(n.id);
                      setN(null);
                      const d = await muatDaftar();
                      setAktif(d[0]?.id ?? null);
                    }}
                  >
                    Hapus
                  </button>
                </div>
                <div className="kecil">Tersimpan otomatis di folder naskah/{n.id}.md</div>
              </div>

              <KartuJadikanVideo
                n={n}
                status={status}
                voices={voices}
                sibuk={sibuk}
                est={est.karakter}
                mulai={async (b) => {
                  await simpanSekarang();
                  jalankan(() => api.naskahKeVideo(n.id, b), 'buat', async (p) => {
                    await muatDaftar();
                    const nama = (p.hasil as {nama?: string} | undefined)?.nama;
                    if (p.tipe === 'selesai' && nama) keStudio(nama);
                  });
                }}
              />
            </>
          ) : null}
        </div>
        {panelPekerjaan}
      </section>

      {modal ? (
        <ModalNaskahBaru
          meta={meta}
          status={status}
          tutup={() => setModal(false)}
          tulis={(b) => {
            setModal(false);
            jalankan(() => api.tulisNaskah(b), 'naskah', setelahTulis);
          }}
          inspirasi={(b) => {
            setModal(false);
            jalankan(() => api.inspirasi(b), 'inspirasi', setelahTulis);
          }}
          buatLangsung={async (pr) => {
            try {
              const x = await pr;
              setModal(false);
              await muatDaftar();
              setN(x);
              setAktif(x.id);
            } catch (e) {
              setGalat(e instanceof Error ? e.message : String(e));
            }
          }}
        />
      ) : null}
    </>
  );
};

// ───────────────────────── Komponen kecil ─────────────────────────
const TeksOtomatis: React.FC<{
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLTextAreaElement>;
  placeholder?: string;
  disabled?: boolean;
  'data-baris'?: number;
}> = ({value, onChange, ...rest}) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} rows={1} className="kb-teks" value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
};

const EditorTokoh: React.FC<{n: Naskah; ubah: (fn: (x: Naskah) => Naskah) => void; kunci: boolean}> = ({n, ubah, kunci}) => {
  const [buka, setBuka] = useState(false);
  return (
    <div className="tokoh-naskah">
      <div className="tokoh-chips">
        <span className="kecil">Tokoh:</span>
        {n.tokoh.map((t) => (
          <span key={t.id} className="chip-tokoh" title={[t.peran, t.deskripsi].filter(Boolean).join(' — ')}>
            {t.nama}
            {t.peran ? <small> · {t.peran}</small> : null}
          </span>
        ))}
        <button className="tombol kecil" onClick={() => setBuka(!buka)} disabled={kunci}>
          {buka ? 'Tutup' : n.tokoh.length ? 'Ubah tokoh' : '＋ Tokoh'}
        </button>
      </div>
      {buka ? (
        <div className="kartu">
          {n.tokoh.map((t, i) => (
            <div key={t.id} className="tiga">
              <input value={t.nama} placeholder="Nama" onChange={(e) => ubah((x) => ({...x, tokoh: x.tokoh.map((y, k) => (k === i ? {...y, nama: e.target.value} : y))}))} />
              <input value={t.peran ?? ''} placeholder="Peran (tokoh utama, guru, penjahat…)" onChange={(e) => ubah((x) => ({...x, tokoh: x.tokoh.map((y, k) => (k === i ? {...y, peran: e.target.value} : y))}))} />
              <div className="tombol-baris">
                <input style={{flex: 2, minWidth: 0}} value={t.deskripsi ?? ''} placeholder="Pakaian & aksesoris, mis. jubah biru tua, mahkota emas, keris" title="Warna & jenis pakaian, tutup kepala, perhiasan, senjata, rambut, jenggot — diterapkan ke tokoh saat jadi video" onChange={(e) => ubah((x) => ({...x, tokoh: x.tokoh.map((y, k) => (k === i ? {...y, deskripsi: e.target.value} : y))}))} />
                <input style={{flex: 1, minWidth: 0}} value={t.suara ?? ''} placeholder="Suara: berat, lembut…" title="Gambaran suara — dipakai memilih voice ElevenLabs otomatis untuk dialog tokoh ini" onChange={(e) => ubah((x) => ({...x, tokoh: x.tokoh.map((y, k) => (k === i ? {...y, suara: e.target.value || undefined} : y))}))} />
                <button
                  className="tombol kecil bahaya"
                  title="Hapus tokoh (dialognya menjadi narasi)"
                  onClick={() => ubah((x) => ({...x, tokoh: x.tokoh.filter((y) => y.id !== t.id), baris: x.baris.map((b) => (b.pembicara === t.id ? {...b, pembicara: 'narator'} : b))}))}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
          <button
            className="tombol kecil"
            onClick={() => {
              const nama = prompt('Nama tokoh baru:');
              if (!nama?.trim()) return;
              let id = slugTokoh(nama);
              while (n.tokoh.some((t) => t.id === id) || id === 'narator') id += '-2';
              ubah((x) => ({...x, tokoh: [...x.tokoh, {id, nama: nama.trim()}]}));
            }}
          >
            ＋ Tambah tokoh
          </button>
          <div className="kecil">Tokoh dengan id sama seperti di Pustaka (mis. raka, kakek-roh, bandit) memakai desain dan voice yang sudah ada. Tokoh lain dibuatkan desain otomatis saat dijadikan video. Pakaian/aksesoris yang ditulis di sini dipakai di video ini; suara dipakai untuk memilih voice dialognya.</div>
        </div>
      ) : null}
    </div>
  );
};

const PetaNaskah: React.FC<{n: Naskah}> = ({n}) => {
  const total = Math.max(1, estimasiNaskah(n).detik);
  return (
    <div className="kartu">
      <b>Peta alur</b>
      <div className="peta">
        {n.baris.map((b, i) => (
          <button
            key={b.id}
            className={`peta-blok ${b.ayat ? 'ayat' : ''} ${b.pembicara !== 'narator' ? 'dialog' : ''} ${!b.teks.trim() ? 'kosong' : ''}`}
            style={{flexGrow: Math.max(0.3, detikBaris(b.teks, b.ayat))}}
            title={`${i + 1}. ${b.teks}`}
            onClick={() => document.getElementById(`baris-${i}`)?.scrollIntoView({behavior: 'smooth', block: 'center'})}
          />
        ))}
      </div>
      <div className="peta-skala">
        <span>0:00</span>
        <span>{fmtJam(total / 2)}</span>
        <span>{fmtJam(total)}</span>
      </div>
      <div className="kecil">
        <span className="kotak-warna narasi" /> narasi <span className="kotak-warna dialog" /> dialog · klik blok untuk melompat ke barisnya.
      </div>
    </div>
  );
};

const KartuJadikanVideo: React.FC<{
  n: Naskah;
  status: Status | null;
  voices: Voice[];
  sibuk: boolean;
  est: number;
  mulai: (b: {voice?: string; tanpaSuara?: boolean; render?: boolean}) => void;
}> = ({n, status, voices, sibuk, est, mulai}) => {
  const [voice, setVoice] = useState('');
  const [tanpaSuara, setTanpaSuara] = useState(!status?.elevenlabs);
  const [render, setRender] = useState(false);
  const kosong = !n.baris.some((b) => b.teks.trim());
  return (
    <div className="kartu jadikan">
      <b>🎬 Jadikan Video</b>
      <label>
        Voice narator
        <select value={voice} onChange={(e) => setVoice(e.target.value)}>
          <option value="">Bawaan (George — Storyteller)</option>
          {voices.map((v) => (
            <option key={v.voice_id} value={v.voice_id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      <label className="centang">
        <input type="checkbox" checked={tanpaSuara} onChange={(e) => setTanpaSuara(e.target.checked)} /> Tanpa suara dulu (hemat kredit)
      </label>
      <label className="centang">
        <input type="checkbox" checked={render} onChange={(e) => setRender(e.target.checked)} /> Langsung render MP4 (lebih lama)
      </label>
      <button className="tombol utama" disabled={sibuk || kosong} onClick={() => mulai({voice: voice || undefined, tanpaSuara, render})}>
        🎬 Kirim ke Studio Video
      </button>
      <div className="kecil">
        {status?.penulis ? `${status.penulis === "gemini" ? "Gemini" : "Claude"} menyusun arahan visual (latar, ekspresi, kamera, efek) untuk setiap baris.` : 'Sutradara otomatis menyusun latar, ekspresi, kamera, dan efek dari isi naskah & catatan arahan.'} Teks naskah dipakai persis apa adanya.
        {!tanpaSuara && status?.kuota && status.kuota.sisa < est ? ' ⚠ Sisa kuota ElevenLabs tidak cukup untuk seluruh narasi.' : ''}
        {n.proyek ? ` Video terakhir dari naskah ini: proyek “${n.proyek}”.` : ''}
      </div>
    </div>
  );
};

const ModalNaskahBaru: React.FC<{
  meta: Meta;
  status: Status | null;
  tutup: () => void;
  tulis: (b: {ide: string; gaya?: string; durasi: number; nada?: string; tokoh?: string; catatan?: string}) => void;
  inspirasi: (b: {tema?: string; jenis?: string; durasi: number; gaya?: string; nada?: string; catatan?: string; video?: {tanpaSuara?: boolean; render?: boolean} | null}) => void;
  buatLangsung: (p: Promise<Naskah>) => void;
}> = ({meta, status, tutup, tulis, inspirasi, buatLangsung}) => {
  const [mode, setMode] = useState<'cari' | 'ide' | 'tempel' | 'kosong'>('cari');
  const [tema, setTema] = useState('');
  const [jenis, setJenis] = useState('cerita-rakyat');
  const [jadiVideo, setJadiVideo] = useState(false);
  const [tanpaSuara, setTanpaSuara] = useState(!status?.elevenlabs);
  const [ide, setIde] = useState('');
  const [gaya, setGaya] = useState('');
  const [durasi, setDurasi] = useState(60);
  const [nada, setNada] = useState('');
  const [tokoh, setTokoh] = useState('');
  const [catatan, setCatatan] = useState('');
  const [teks, setTeks] = useState('');
  const [disalin, setDisalin] = useState(false);
  const [judul, setJudul] = useState('');
  const r = rencanaDurasi(durasi);
  return (
    <div className="latar-modal" onClick={tutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Naskah Baru</h2>
        <nav className="tab">
          {(
            [
              ['cari', '🔎 Cari inspirasi'],
              ['ide', '✨ Dari ide'],
              ['tempel', '📋 Tempel naskah'],
              ['kosong', '✍ Mulai kosong'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className={mode === k ? 'aktif' : ''} onClick={() => setMode(k)}>
              {l}
            </button>
          ))}
        </nav>
        {mode === 'cari' ? (
          <>
            <label>
              Tema / kata kunci (opsional)
              <input value={tema} onChange={(e) => setTema(e.target.value)} placeholder="kosongkan = dipilihkan otomatis · mis. legenda danau, siluman harimau, Malin Kundang" autoFocus />
            </label>
            <div className="dua">
              <label>
                Jenis cerita
                <select value={jenis} onChange={(e) => setJenis(e.target.value)}>
                  {Object.entries(JENIS_INSPIRASI).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Gaya video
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
            <PilihDurasi durasi={durasi} setDurasi={setDurasi} />
            <div className="dua">
              <label>
                Nada
                <select value={nada} onChange={(e) => setNada(e.target.value)}>
                  <option value="">Bebas</option>
                  {NADA.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Permintaan lain (opsional)
                <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. untuk anak-anak, akhir mengejutkan" />
              </label>
            </div>
            <label className="centang">
              <input type="checkbox" checked={jadiVideo} onChange={(e) => setJadiVideo(e.target.checked)} /> Setelah naskah jadi, langsung buatkan proyek videonya
            </label>
            {jadiVideo ? (
              <label className="centang">
                <input type="checkbox" checked={tanpaSuara} onChange={(e) => setTanpaSuara(e.target.checked)} /> Tanpa suara dulu (hemat kredit ElevenLabs)
              </label>
            ) : null}
            <p className="catatan">
              {status?.penulis === 'gemini'
                ? 'Gemini akan mencari di Google, lalu menulis naskah sepanjang target (gratis dengan kunci AI Studio). ±1–2 menit.'
                : status?.claude
                  ? 'Claude akan mencari di internet (web search), membaca beberapa sumber, lalu menulis naskah sepanjang target. ±1–3 menit. Ada biaya pencarian kecil di akun Anthropic.'
                  : 'Tanpa kunci AI: bahan dicari di Wikipedia bahasa Indonesia (gratis), lalu kalimatnya disusun menjadi naskah narator. Isi GEMINI_API_KEY (gratis) agar riset memakai Google & naskahnya ditulis ulang dengan dramatis.'}{' '}
              Sumber yang dipakai dicantumkan di naskah.
            </p>
            <div className="tombol-baris">
              <button className="tombol" onClick={tutup}>
                Batal
              </button>
              <button
                className="tombol utama"
                onClick={() => inspirasi({tema: tema || undefined, jenis, durasi, gaya: gaya || undefined, nada: nada || undefined, catatan: catatan || undefined, video: jadiVideo ? {tanpaSuara} : null})}
              >
                🔎 Cari & Tulis Otomatis
              </button>
            </div>
          </>
        ) : mode === 'ide' ? (
          <>
            <label>
              Ide cerita / judul
              <textarea rows={3} value={ide} onChange={(e) => setIde(e.target.value)} placeholder="Contoh: Anak penjual kayu menemukan gua berisi naga kecil yang terluka" autoFocus />
            </label>
            <div className="dua">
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
              <label>
                Nada
                <select value={nada} onChange={(e) => setNada(e.target.value)}>
                  <option value="">Bebas</option>
                  {NADA.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <PilihDurasi durasi={durasi} setDurasi={setDurasi} />
            <div className="dua">
              <label>
                Tokoh (opsional)
                <input value={tokoh} onChange={(e) => setTokoh(e.target.value)} placeholder="mis. Raka & kakek roh" />
              </label>
              <label>
                Permintaan lain (opsional)
                <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="mis. akhir yang mengejutkan" />
              </label>
            </div>
            <p className="catatan">
              Target {r.adeganMin}–{r.adeganMaks} adegan, ±{r.karakterMin.toLocaleString('id')}–{r.karakterMaks.toLocaleString('id')} karakter.{' '}
              {status?.penulis ? `Naskah ditulis oleh ${status.penulis === "gemini" ? "Gemini" : "Claude"} (±1–2 menit).` : 'Belum ada kunci AI (isi GEMINI_API_KEY gratis di .env): memakai penulis lokal (kerangka cerita, maksimal ±2 menit). Anda tetap bisa mengedit setiap baris.'}
            </p>
            <div className="tombol-baris">
              <button className="tombol" onClick={tutup}>
                Batal
              </button>
              <button className="tombol utama" disabled={!ide.trim()} onClick={() => tulis({ide, gaya: gaya || undefined, durasi, nada: nada || undefined, tokoh: tokoh || undefined, catatan: catatan || undefined})}>
                ✨ Tulis Naskah
              </button>
            </div>
          </>
        ) : mode === 'tempel' ? (
          <>
            <div className="kotak-info">
              <div>
                <b>Naskah dari Google Gemini (gratis, tanpa kunci):</b> isi ide &amp; durasi, klik <i>Salin prompt</i>, buka{' '}
                <a href="https://gemini.google.com/app" target="_blank" rel="noreferrer">
                  gemini.google.com
                </a>
                , tempel (Ctrl+V) &amp; kirim, lalu salin jawaban Gemini ke kotak di bawah. Pakaian, aksesoris, suara, emosi &amp; latar tiap tokoh dibaca otomatis.
              </div>
              <div className="tombol-baris">
                <input value={ide} onChange={(e) => setIde(e.target.value)} placeholder="Ide cerita untuk Gemini, mis. pangeran yang diusir dari istana" style={{flex: 1}} />
                <select value={durasi} onChange={(e) => setDurasi(Number(e.target.value))}>
                  {[30, 45, 60, 90, 120, 180, 240, 300].map((d) => (
                    <option key={d} value={d}>
                      {fmtDurasi(d)}
                    </option>
                  ))}
                </select>
                <button
                  className="tombol"
                  onClick={async () => {
                    const p = promptUntukGemini({ide, durasi, nada: nada || undefined});
                    try {
                      await navigator.clipboard.writeText(p);
                      setDisalin(true);
                      setTimeout(() => setDisalin(false), 2500);
                    } catch {
                      setTeks(p);
                      alert('Clipboard tidak bisa diakses. Prompt ditaruh di kotak teks — salin manual (Ctrl+A, Ctrl+C), lalu hapus setelah jawaban Gemini ditempel.');
                    }
                  }}
                >
                  {disalin ? '✔ Tersalin' : '📋 Salin prompt untuk Gemini'}
                </button>
              </div>
            </div>
            <label>
              Judul (opsional)
              <input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="otomatis dari baris pertama" />
            </label>
            <label>
              Teks naskah
              <textarea
                rows={10}
                value={teks}
                onChange={(e) => setTeks(e.target.value)}
                autoFocus
                placeholder={'Tempel jawaban Gemini di sini, atau tulis sendiri. Satu baris = satu adegan.\n\n## Tokoh\n- **Raka** — pemuda miskin. Pakaian: baju cokelat bertambal. Aksesoris: ikat kepala merah. Suara: muda, tegas.\n\n## Naskah\n1. [gua · malam] (misterius) Di dasar gua, sebilah pedang bersinar...\n2. RAKA (berbisik): Pedang... siapa yang meninggalkanmu di sini?'}
              />
            </label>
            <p className="catatan">
              ±{fmtDurasi(teks.replace(/\s+/g, ' ').length / KARAKTER_PER_DETIK)} · Paragraf panjang dipecah otomatis per 1–2 kalimat. Dikenali: NAMA (emosi): dialog · [tempat · waktu] · (emosi) · bagian ## Tokoh (Pakaian/Aksesoris/Suara) · format naskah.md Kamar Editor.
            </p>
            <div className="tombol-baris">
              <button className="tombol" onClick={tutup}>
                Batal
              </button>
              <button className="tombol utama" disabled={!teks.trim()} onClick={() => buatLangsung(api.imporNaskah({teks, judul: judul || undefined}))}>
                📋 Buat dari Teks
              </button>
            </div>
          </>
        ) : (
          <>
            <label>
              Judul
              <input value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Naskah Baru" autoFocus />
            </label>
            <PilihDurasi durasi={durasi} setDurasi={setDurasi} />
            <div className="tombol-baris">
              <button className="tombol" onClick={tutup}>
                Batal
              </button>
              <button className="tombol utama" onClick={() => buatLangsung(api.naskahKosong({judul: judul || undefined, durasi}))}>
                ✍ Mulai Menulis
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const PilihDurasi: React.FC<{durasi: number; setDurasi: (d: number) => void}> = ({durasi, setDurasi}) => (
  <label className="geser">
    <span>
      Durasi target: <em>{fmtDurasi(durasi)}</em>
    </span>
    <input type="range" min={DURASI_MIN} max={DURASI_MAKS} step={15} value={durasi} onChange={(e) => setDurasi(Number(e.target.value))} />
    <span className="pilih-cepat">
      {PILIHAN_CEPAT.map((d) => (
        <button key={d} type="button" className={`tombol kecil ${durasi === d ? 'dipilih' : ''}`} onClick={() => setDurasi(d)}>
          {d < 60 ? `${d}d` : `${d / 60}m`.replace('.5m', '½m')}
        </button>
      ))}
    </span>
  </label>
);

/** Rujukan ayat yang disebut di baris naskah (mis. "Hud: 69-83") → tombol untuk menyisipkan ayatnya sebagai lantunan. */
const RujukanDiBaris: React.FC<{teks: string; sibuk: boolean; sisipkan: (d: RujukanAyat[]) => void}> = ({teks, sibuk, sisipkan}) => {
  const rujukan = useMemo(() => cariRujukanAyat(teks), [teks]);
  if (!rujukan.length) return null;
  return (
    <div className="rujukan-ayat">
      <span>📖 Ayat disebut di baris ini — sisipkan lantunannya di bawah:</span>
      {rujukan.map((r) => (
        <button key={r.label} className="tombol kecil" disabled={sibuk} onClick={() => sisipkan([r])} title={`${r.sampai - r.dari + 1} ayat`}>
          ＋ {r.label}
        </button>
      ))}
      {rujukan.length > 1 ? (
        <button className="tombol kecil" disabled={sibuk} onClick={() => sisipkan(rujukan)}>
          ＋ Semua ({rujukan.reduce((x, r) => x + r.sampai - r.dari + 1, 0)} ayat)
        </button>
      ) : null}
    </div>
  );
};

/** Dengarkan lantunan qari untuk satu ayat langsung di Penulis Naskah. */
const TombolDengar: React.FC<{surah: number; ayat: number; qari?: string}> = ({surah, ayat, qari}) => {
  const [main, setMain] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  return (
    <button
      className="tombol kecil"
      title="Dengarkan lantunan qari ayat ini"
      onClick={() => {
        if (main) {
          audio.current?.pause();
          setMain(false);
          return;
        }
        audio.current?.pause();
        const a = new Audio(urlMurattal(surah, ayat, qari));
        audio.current = a;
        a.onended = () => setMain(false);
        a.onerror = () => setMain(false);
        a.play().then(() => setMain(true), () => setMain(false));
      }}
    >
      {main ? '⏸ Berhenti' : '▶ Dengar qari'}
    </button>
  );
};
