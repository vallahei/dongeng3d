import React from 'react';
import type {Adegan, DesainKarakter, KarakterDiAdegan, Storyboard} from '../shared/tipe';
import {PERAN_FIGURAN} from '../shared/tipe';
import {EMOSI} from '../shared/emosi';
import {ALAT} from '../shared/alat';
import {KENDARAAN} from '../shared/kendaraan';
import {kisahOtomatis} from '../shared/kisah';
import {JUMLAH_BAWAAN, NAMA_FIGURAN, dudukOtomatis, pilihFiguran, ringkasFiguran} from '../shared/figuran';
import type {Meta, StatusSuara, Voice} from './api';
import {GambarTokoh, GantiTokoh, PilihTokoh, usePustaka} from './PilihTokoh';
import {api} from './api';
import {QARI, QARI_BAWAAN, SURAH, labelAyat} from '../shared/quran';

/** Pasang ayat Al-Qur'an pada adegan: murattal qari asli + teks Arab & terjemahan di layar. */
const BagianAyat: React.FC<{a: Adegan; sb: Storyboard; ubah: (fn: (a: Adegan) => Adegan) => void; ubahSb: (fn: (s: Storyboard) => Storyboard) => void}> = ({a, sb, ubah, ubahSb}) => {
  const [surah, setSurah] = React.useState(a.ayat?.surah ?? 1);
  const [ayat, setAyat] = React.useState(a.ayat?.ayat ?? 1);
  const [proses, setProses] = React.useState(false);
  const [galat, setGalat] = React.useState('');
  const pasang = async () => {
    setProses(true);
    setGalat('');
    try {
      const t = await api.quranAyat(surah, ayat);
      ubah((x) => ({...x, ayat: {surah, ayat, arab: t.arab, terjemah: t.terjemah}, narasi: t.terjemah, suara: undefined}));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    } finally {
      setProses(false);
    }
  };
  const maks = SURAH[surah - 1]?.ayat ?? 1;
  return (
    <details className="bagian-ayat" open={Boolean(a.ayat)}>
      <summary>📖 Ayat Al-Qur'an {a.ayat ? `— ${labelAyat(a.ayat.surah, a.ayat.ayat)}` : '(opsional)'}</summary>
      {a.ayat?.arab ? (
        <p dir="rtl" lang="ar" style={{fontFamily: "'Amiri','Traditional Arabic','Segoe UI',serif", fontSize: 24, lineHeight: 1.8, margin: '6px 0'}}>
          {a.ayat.arab}
        </p>
      ) : null}
      <div className="dua">
        <label>
          Surah
          <select value={surah} onChange={(e) => (setSurah(Number(e.target.value)), setAyat(1))}>
            {SURAH.map((s) => (
              <option key={s.nomor} value={s.nomor}>
                {s.nomor}. {s.nama}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ayat (1–{maks})
          <input type="number" min={1} max={maks} value={ayat} onChange={(e) => setAyat(Math.max(1, Math.min(maks, Number(e.target.value) || 1)))} />
        </label>
      </div>
      <label>
        Qari (untuk semua adegan ayat di video ini)
        <select value={sb.qari ?? QARI_BAWAAN} onChange={(e) => ubahSb((s) => ({...s, qari: e.target.value}))}>
          {QARI.map((q) => (
            <option key={q.id} value={q.id}>
              {q.nama}
            </option>
          ))}
        </select>
      </label>
      <div className="tombol-baris" style={{justifyContent: 'flex-start'}}>
        <button className="tombol kecil utama" disabled={proses} onClick={pasang}>
          {proses ? 'Mengambil ayat…' : a.ayat ? '↻ Ganti ayat' : '📖 Pasang ayat'}
        </button>
        {a.ayat ? (
          <button className="tombol kecil" onClick={() => ubah((x) => ({...x, ayat: undefined, suara: undefined}))}>
            Lepas ayat (kembali ke narasi biasa)
          </button>
        ) : null}
      </div>
      {galat ? <p className="catatan" style={{color: '#e66'}}>{galat}</p> : null}
      <p className="catatan">
        Adegan berayat dilantunkan murattal qari asli (bukan suara AI, tidak memakai kredit ElevenLabs); layar menampilkan teks Arab, terjemahan, dan nama surah. Musik otomatis senyap saat ayat dibaca. Setelah memasang ayat klik “Unduh Murattal”.
      </p>
    </details>
  );
};

const LABEL: Record<string, string> = {
  ok: '✔ Suara siap & sinkron',
  pratinjau: '◌ Belum bersuara (mode pratinjau)',
  usang: '⟳ Narasi/voice berubah — generate ulang',
  belum: '◌ Belum ada suara',
};

const NAMA_WAKTU: Record<string, string> = {pagi: '🌅 pagi', siang: '☀️ siang', sore: '🌇 sore', senja: '🌆 senja (matahari terbenam)', malam: '🌙 malam'};
const NAMA_DUDUK: Record<string, string> = {singgasana: '👑 duduk di singgasana', kursi: '🪑 duduk di kursi', lantai: '🧘 duduk bersila', berdiri: '🧍 berdiri'};
const NAMA_CUACA: Record<string, string> = {cerah: '☀️ cerah', terik: '🔥 terik / panas menyengat', berawan: '⛅ berawan', mendung: '☁️ mendung', gerimis: '🌦 gerimis', hujan: '🌧 hujan', badai: '⛈ badai petir', kabut: '🌫 berkabut'};

const NAMA_AKSI: Record<string, string> = {sholat: '🕌 sholat (takbir → rukuk → sujud → salam)', mengaji: '📖 mengaji (bersila, rehal & mushaf)', bertasbih: '📿 bertasbih / berzikir', memalu: '🔨 memalu / menukang (memegang palu)'};
const NAMA_PROPERTI: Record<string, string> = {singgasana: 'singgasana (raja)', 'singgasana-balqis': 'singgasana Ratu Balqis (zamrud & berlian)', 'bahtera-nuh': 'bahtera Nabi Nuh — berlayar (kayu)', 'bahtera-darat': 'bahtera Nabi Nuh — di darat (titian hewan)', 'bahtera-dibangun': 'bahtera Nabi Nuh — sedang dirakit', kapal: 'kapal (modern)'};

export const Pilih: React.FC<{nilai: string; opsi: string[]; ubah: (v: string) => void; label?: string; kosong?: string; nama?: Record<string, string>}> = ({nilai, opsi, ubah, label, kosong, nama}) => (
  <label>
    {label}
    <select value={nilai} onChange={(e) => ubah(e.target.value)}>
      {kosong !== undefined ? <option value="">{kosong}</option> : null}
      {opsi.map((o) => (
        <option key={o} value={o}>
          {nama?.[o] ?? o}
        </option>
      ))}
    </select>
  </label>
);

export const Geser: React.FC<{label: string; nilai: number; min: number; maks: number; langkah?: number; ubah: (v: number) => void}> = ({label, nilai, min, maks, langkah = 0.01, ubah}) => (
  <label className="geser">
    <span>
      {label} <em>{Number.isInteger(langkah) ? nilai : nilai.toFixed(2)}</em>
    </span>
    <input type="range" min={min} max={maks} step={langkah} value={nilai} onChange={(e) => ubah(Number(e.target.value))} />
  </label>
);

export const EditorAdegan: React.FC<{
  nomor: number;
  adegan: Adegan;
  sb: Storyboard;
  meta: Meta;
  voices: Voice[];
  status?: StatusSuara;
  sibuk: boolean;
  desain?: Record<string, DesainKarakter>;
  ubah: (fn: (a: Adegan) => Adegan) => void;
  ubahSb: (fn: (s: Storyboard) => Storyboard) => void;
  generateSuara: () => void;
}> = ({nomor, adegan: a, sb, meta, voices, status = 'belum', sibuk, desain = {}, ubah, ubahSb, generateSuara}) => {
  const pustaka = usePustaka();
  // Tokoh dari pustaka yang belum ada di video ini ikut didaftarkan ke storyboard.
  const pakaiTokoh = (i: number, id: string) =>
    ubahSb((s) => ({
      ...s,
      karakter: s.karakter.includes(id) ? s.karakter : [...s.karakter, id],
      adegan: s.adegan.map((x) => (x.id === a.id ? {...x, karakter: x.karakter.map((k, j) => (j === i ? {...k, id} : k))} : x)),
    }));
  const set = <K extends keyof Adegan>(k: K, v: Adegan[K]) => ubah((x) => ({...x, [k]: v}));
  const setK = (i: number, patch: Partial<KarakterDiAdegan>) => ubah((x) => ({...x, karakter: x.karakter.map((k, j) => (j === i ? {...k, ...patch} : k))}));
  const setP = (i: number, patch: Partial<NonNullable<Adegan['properti']>[number]>) => ubah((x) => ({...x, properti: (x.properti ?? []).map((p, j) => (j === i ? {...p, ...patch} : p))}));
  const tokoh = sb.karakter;
  const modePanggung = a.sutradaraOtomatis === false ? 'mati' : a.figuran ? 'atur' : 'otomatis';
  // daftar figuran yang dipilih sutradara (termasuk sutradara kisah, mis. prajurit pelempar kayu)
  const figuranOtomatis = (a.sutradaraOtomatis !== false ? kisahOtomatis({...a, figuran: undefined, figuranManual: undefined}, desain).figuran : undefined) ?? pilihFiguran(a, desain);
  const dudukAuto = dudukOtomatis(a, desain);
  const jumlahFiguran = (peran: string) => a.figuran?.find((f) => f.peran === peran)?.jumlah ?? (a.figuran?.some((f) => f.peran === peran) ? JUMLAH_BAWAAN[peran as keyof typeof JUMLAH_BAWAAN] : 0);
  const setJumlah = (peran: (typeof PERAN_FIGURAN)[number], n: number) =>
    ubah((x) => ({...x, figuranManual: true, figuran: [...(x.figuran ?? []).filter((f) => f.peran !== peran), ...(n > 0 ? [{...(x.figuran?.find((f) => f.peran === peran) ?? {}), peran, jumlah: n}] : [])]}));
  const setFig = (peran: string, patch: Partial<NonNullable<Adegan['figuran']>[number]>) =>
    ubah((x) => ({...x, figuranManual: true, figuran: (x.figuran ?? []).map((f) => (f.peran === peran ? {...f, ...patch} : f))}));
  return (
    <div className="editor">
      <h3>Adegan {nomor}</h3>
      <BagianAyat a={a} sb={sb} ubah={ubah} ubahSb={ubahSb} />
      <label>
        {a.ayat ? 'Terjemahan ayat (tampil di layar)' : 'Narasi / dialog'}
        <textarea rows={4} value={a.narasi} onChange={(e) => (a.ayat ? ubah((x) => ({...x, narasi: e.target.value, ayat: x.ayat ? {...x.ayat, terjemah: e.target.value} : x.ayat})) : set('narasi', e.target.value))} />
      </label>
      <div className={`status-suara ${status}`}>
        <span>{LABEL[status]}</span>
        <button className="tombol kecil utama" disabled={sibuk || status === 'ok' || (!a.narasi.trim() && !a.ayat)} onClick={generateSuara} title="Hanya adegan ini yang dikirim ke ElevenLabs">
          {a.ayat ? '📖 Unduh Murattal (gratis)' : `🎙 Generate Ulang Suara (${a.narasi.trim().length} karakter)`}
        </button>
      </div>
      <div className="dua">
        <Pilih label="Pembicara" nilai={a.pembicara} opsi={['narator', ...new Set([...tokoh, ...a.karakter.map((k) => k.id)])]} nama={Object.fromEntries(Object.entries(desain).map(([id, d]) => [id, d.nama]))} ubah={(v) => set('pembicara', v)} />
        <label>
          Voice khusus
          <select value={a.voiceId ?? ''} onChange={(e) => set('voiceId', e.target.value || undefined)}>
            <option value="">Otomatis</option>
            {voices.map((v) => (
              <option key={v.voice_id} value={v.voice_id}>
                {v.name.split(' - ')[0]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Emosi / cara bicara
        <select value={a.emosi ?? ''} onChange={(e) => set('emosi', e.target.value || undefined)} title="Mengubah ekspresi wajah pembicara & nada suara ElevenLabs (perlu generate ulang suara)">
          <option value="">Biasa</option>
          {Object.entries(EMOSI).map(([k, e]) => (
            <option key={k} value={k}>
              {e.label}
            </option>
          ))}
          {a.emosi && !EMOSI[a.emosi] ? <option value={a.emosi}>{a.emosi}</option> : null}
        </select>
      </label>
      <div className="dua">
        <Pilih label="Latar" nilai={a.latar} opsi={meta.latar} ubah={(v) => set('latar', v as Adegan['latar'])} />
        <Pilih label="Waktu" nilai={a.waktu} opsi={meta.waktu} nama={NAMA_WAKTU} ubah={(v) => set('waktu', v as Adegan['waktu'])} />
      </div>
      <Pilih label="Cuaca / keadaan" nilai={a.cuaca ?? 'cerah'} opsi={meta.cuaca} nama={NAMA_CUACA} ubah={(v) => set('cuaca', v === 'cerah' ? undefined : (v as Adegan['cuaca']))} />
      <div className="dua">
        <Pilih label="Gerak kamera" nilai={a.kamera.gerak} opsi={meta.kamera} ubah={(v) => set('kamera', {...a.kamera, gerak: v as Adegan['kamera']['gerak']})} />
        <Geser label="Kekuatan" nilai={a.kamera.kekuatan ?? 1} min={0} maks={2} ubah={(v) => set('kamera', {...a.kamera, kekuatan: v})} />
      </div>
      <div className="dua">
        <Pilih label="Transisi masuk" nilai={a.transisi} opsi={meta.transisi} ubah={(v) => set('transisi', v as Adegan['transisi'])} />
        <Pilih label="Partikel" nilai={a.partikel} opsi={meta.partikel} ubah={(v) => set('partikel', v as Adegan['partikel'])} />
      </div>
      <Geser label="Durasi tambahan (detik)" nilai={a.durasiTambahan ?? 0} min={0} maks={5} langkah={0.1} ubah={(v) => set('durasiTambahan', v || undefined)} />

      <div className="judul-bagian">🎬 Panggung (figuran, singgasana &amp; latar)</div>
      <div className="kartu">
        <label>
          Isi panggung
          <select
            value={modePanggung}
            onChange={(e) => {
              const m = e.target.value;
              ubah((x) => ({
                ...x,
                sutradaraOtomatis: m === 'mati' ? false : undefined,
                figuran: m === 'atur' ? (x.figuran ?? figuranOtomatis.map((f) => ({...f, jumlah: f.jumlah ?? JUMLAH_BAWAAN[f.peran]}))) : m === 'mati' ? [] : undefined,
                figuranManual: m === 'atur' ? true : undefined,
              }));
            }}
          >
            <option value="otomatis">🤖 Otomatis dari naskah (disarankan)</option>
            <option value="atur">✋ Atur sendiri</option>
            <option value="mati">🚫 Tanpa figuran &amp; tanpa duduk otomatis</option>
          </select>
        </label>
        {modePanggung === 'otomatis' ? (
          <p className="kecil">
            Sutradara memilih: <b>{ringkasFiguran(figuranOtomatis)}</b>
            {dudukAuto.some(Boolean) ? (
              <>
                {' '}· duduk:{' '}
                <b>
                  {a.karakter
                    .map((k, i) => (dudukAuto[i] ? `${desain[k.id]?.nama ?? k.id} (${dudukAuto[i]})` : ''))
                    .filter(Boolean)
                    .join(', ')}
                </b>
              </>
            ) : null}
            . Raja/ratu di istana otomatis duduk di singgasana; kata seperti “pasukan”, “warga”, “dayang”, “santri”, “pasar” di narasi menambah pemeran latar.
          </p>
        ) : modePanggung === 'atur' ? (
          <>
          <div className="grid-figuran">
            {PERAN_FIGURAN.map((p) => (
              <label key={p} className="geser">
                <span>
                  {NAMA_FIGURAN[p]} <em>{jumlahFiguran(p)}</em>
                </span>
                <input type="range" min={0} max={12} step={1} value={jumlahFiguran(p)} onChange={(e) => setJumlah(p, Number(e.target.value))} />
              </label>
            ))}
          </div>
          {a.figuran?.some((f) => jumlahFiguran(f.peran) > 0) ? (
          <div className="posisi-figuran">
            <div className="kecil"><b>Posisi figuran</b> — atur tiap kelompok, pratinjau langsung berubah:</div>
            {a.figuran
              .filter((f) => jumlahFiguran(f.peran) > 0)
              .map((f) => (
                <div key={f.peran} className="kartu-figuran">
                  <div className="dua">
                    <b>{NAMA_FIGURAN[f.peran]}</b>
                    <select value={f.hadap ?? ''} onChange={(e) => setFig(f.peran, {hadap: (e.target.value || undefined) as 'kanan' | 'kiri' | undefined})}>
                      <option value="">Hadap: otomatis</option>
                      <option value="kanan">Hadap kanan →</option>
                      <option value="kiri">← Hadap kiri</option>
                    </select>
                  </div>
                  <Geser label="Geser ← kiri · kanan →" nilai={f.geserX ?? 0} min={-0.6} maks={0.6} ubah={(v) => setFig(f.peran, {geserX: v === 0 ? undefined : v})} />
                  <Geser label="Mundur (jauh) · maju (dekat)" nilai={f.geserY ?? 0} min={-0.2} maks={0.1} ubah={(v) => setFig(f.peran, {geserY: v === 0 ? undefined : v})} />
                  <Geser label="Rapat · renggang" nilai={f.renggang ?? 1} min={0.2} maks={2.5} langkah={0.05} ubah={(v) => setFig(f.peran, {renggang: v === 1 ? undefined : v})} />
                  <button type="button" onClick={() => setFig(f.peran, {geserX: undefined, geserY: undefined, renggang: undefined, hadap: undefined})}>↺ Posisi otomatis</button>
                </div>
              ))}
          </div>
          ) : null}
          </>
        ) : (
          <p className="kecil">Hanya tokoh utama yang tampil.</p>
        )}
        <div className="dua">
          {modePanggung !== 'mati' ? (
            <Geser label="Ukuran figuran" nilai={a.skalaFiguran ?? 1} min={0.3} maks={2} ubah={(v) => set('skalaFiguran', v === 1 ? undefined : v)} />
          ) : null}
        </div>
        <Geser label="Ukuran latar (besar = bangunan & pohon tampak dekat, kecil = tampak jauh)" nilai={a.skalaLatar ?? 1} min={0.6} maks={2.5} ubah={(v) => set('skalaLatar', v === 1 ? undefined : v)} />
        {(a.skalaFiguran ?? 1) !== 1 || (a.skalaLatar ?? 1) !== 1 ? (
          <button className="tombol kecil" onClick={() => ubah((x) => ({...x, skalaFiguran: undefined, skalaSinggasana: undefined, skalaLatar: undefined}))}>
            ↺ Kembalikan ukuran panggung
          </button>
        ) : null}
      </div>

      <GantiTokoh sb={sb} desain={desain} pustaka={pustaka} awal={a.karakter[0]?.id} ubahSb={ubahSb} />
      <div className="judul-bagian">
        Karakter
        <button className="tombol kecil" disabled={!tokoh.length} onClick={() => set('karakter', [...a.karakter, {id: tokoh[0], x: 0.5, ekspresi: 'netral', aksi: 'diam'}])}>
          ＋ Tambah
        </button>
      </div>
      {a.karakter.map((k, i) => (
        <div className="kartu" key={i}>
          <div className="dua">
            <div className="pilih-tokoh">
              <GambarTokoh id={k.id} />
              <PilihTokoh label="Tokoh" nilai={k.id} sb={sb} desain={desain} pustaka={pustaka} ubah={(v) => pakaiTokoh(i, v)} />
            </div>
            <Pilih label="Ekspresi" nilai={k.ekspresi} opsi={meta.ekspresi} ubah={(v) => setK(i, {ekspresi: v as KarakterDiAdegan['ekspresi']})} />
          </div>
          <div className="dua">
            <Pilih label="Aksi" nilai={k.aksi} opsi={meta.aksi} nama={NAMA_AKSI} ubah={(v) => setK(i, {aksi: v as KarakterDiAdegan['aksi']})} />
            <Pilih label="Masuk dari" nilai={k.masuk ?? 'tidak'} opsi={['tidak', 'kiri', 'kanan']} ubah={(v) => setK(i, {masuk: v as KarakterDiAdegan['masuk']})} />
          </div>
          <div className="dua">
            <Geser label="Posisi X" nilai={k.x} min={0} maks={1} ubah={(v) => setK(i, {x: v, posisiManual: true})} />
            <Geser label="Ukuran (besar/kecil)" nilai={k.skala ?? 1} min={0.2} maks={2.5} ubah={(v) => setK(i, {skala: v, posisiManual: true})} />
          </div>
          <Geser label="Posisi Y — naik/turun (kecil = ke atas, besar = ke bawah)" nilai={k.y ?? 0.86} min={0.15} maks={1.1} ubah={(v) => setK(i, {y: v, posisiManual: true})} />
          {k.posisiManual ? (
            <div className="catatan-kecil">
              📌 Posisi diatur sendiri (sutradara otomatis tidak memindahkannya).{' '}
              <button className="tombol kecil" onClick={() => setK(i, {posisiManual: undefined})}>Kembalikan ke otomatis</button>
            </div>
          ) : null}
          <div className="dua">
            <PilihSenjata meta={meta} nilai={k.memegang ?? 'tidak'} ubah={(v) => setK(i, {memegang: v})} />
            <Pilih
              label="Posisi tubuh"
              nilai={k.duduk ?? ''}
              kosong={`Otomatis${dudukAuto[i] && !k.duduk ? ` (${NAMA_DUDUK[dudukAuto[i] as string]})` : ''}`}
              opsi={['singgasana', 'kursi', 'lantai', 'berdiri']}
              nama={NAMA_DUDUK}
              ubah={(v) => setK(i, {duduk: (v || undefined) as KarakterDiAdegan['duduk']})}
            />
          </div>
          <label>
            Naik kendaraan / tunggangan
            <select value={k.naik ?? ''} onChange={(e) => setK(i, {naik: e.target.value || undefined})}>
              <option value="">Tidak (atau otomatis dari narasi)</option>
              {(['darat', 'air', 'udara', 'hewan', 'dongeng'] as const).map((j) => (
                <optgroup key={j} label={j === 'dongeng' ? 'Dongeng / ajaib' : j === 'hewan' ? 'Hewan tunggangan' : `Kendaraan ${j}`}>
                  {KENDARAAN.filter((x) => x.jenis === j).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nama}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="baris-centang">
            <label className="centang">
              <input type="checkbox" checked={k.menghadap === 'kiri'} onChange={(e) => setK(i, {menghadap: e.target.checked ? 'kiri' : 'kanan'})} /> Hadap kiri
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(k.bicara)} onChange={(e) => setK(i, {bicara: e.target.checked})} /> Gerak mulut
            </label>
            <button className="tombol kecil bahaya" onClick={() => set('karakter', a.karakter.filter((_, j) => j !== i))}>
              ✕
            </button>
          </div>
        </div>
      ))}

      <div className="judul-bagian">
        Properti
        <button className="tombol kecil" onClick={() => set('properti', [...(a.properti ?? []), {jenis: 'api-unggun', x: 0.5}])}>
          ＋ Tambah
        </button>
      </div>
      {(a.properti ?? []).map((p, i) => (
        <div className="kartu" key={i}>
          <div className="dua">
            <Pilih label="Jenis" nilai={p.jenis} opsi={meta.properti} nama={NAMA_PROPERTI} ubah={(v) => setP(i, {jenis: v as typeof p.jenis})} />
            <Geser label="Posisi X" nilai={p.x} min={-0.2} maks={1.2} ubah={(v) => setP(i, {x: v})} />
          </div>
          <div className="dua">
            <Geser label="Ukuran (besar/kecil)" nilai={p.skala ?? 1} min={0.1} maks={4} ubah={(v) => setP(i, {skala: v})} />
            <Geser label="Posisi Y (naik/turun)" nilai={p.y ?? 0.8} min={0.3} maks={1.1} ubah={(v) => setP(i, {y: v})} />
          </div>
          <div className="baris-centang">
            <label className="centang">
              <input type="checkbox" checked={Boolean(p.balik)} onChange={(e) => setP(i, {balik: e.target.checked || undefined})} /> Cerminkan
            </label>
            <label className="centang" title="Properti digambar di depan tokoh (mis. semak, meja di latar depan)">
              <input type="checkbox" checked={Boolean(p.depan)} onChange={(e) => setP(i, {depan: e.target.checked || undefined})} /> Di depan tokoh
            </label>
            <button className="tombol kecil" onClick={() => setP(i, {skala: undefined, y: undefined})}>
              ↺ Ukuran asli
            </button>
            <button className="tombol kecil bahaya" onClick={() => set('properti', (a.properti ?? []).filter((_, j) => j !== i))}>
              Hapus properti
            </button>
          </div>
        </div>
      ))}

      <div className="judul-bagian">
        Efek suara (ElevenLabs)
        <button className="tombol kecil" onClick={() => set('sfx', [...(a.sfx ?? []), {prompt: 'sword clash', pada: 0, durasi: 1.5, volume: 0.8}])}>
          ＋ Tambah
        </button>
      </div>
      {(a.sfx ?? []).map((s, i) => (
        <div className="kartu" key={i}>
          <label>
            Deskripsi (bahasa Inggris) {s.file ? <em className="hijau">✔ sudah dibuat</em> : <em>belum dibuat</em>}
            <input value={s.prompt} onChange={(e) => set('sfx', (a.sfx ?? []).map((x, j) => (j === i ? {...x, prompt: e.target.value, file: undefined} : x)))} />
          </label>
          <div className="dua">
            <Geser label="Mulai (detik)" nilai={s.pada ?? 0} min={0} maks={10} langkah={0.1} ubah={(v) => set('sfx', (a.sfx ?? []).map((x, j) => (j === i ? {...x, pada: v} : x)))} />
            <Geser label="Volume" nilai={s.volume ?? 0.8} min={0} maks={1} ubah={(v) => set('sfx', (a.sfx ?? []).map((x, j) => (j === i ? {...x, volume: v} : x)))} />
          </div>
          <button className="tombol kecil bahaya" onClick={() => set('sfx', (a.sfx ?? []).filter((_, j) => j !== i))}>
            Hapus SFX
          </button>
        </div>
      ))}
    </div>
  );
};

/** Pilihan senjata yang dipegang, dikelompokkan per suku/adat. */
export const PilihSenjata: React.FC<{meta: Meta; nilai: string; ubah: (v: string) => void; label?: string; kosong?: string}> = ({meta, nilai, ubah, label = 'Memegang senjata / alat', kosong = 'Tidak memegang'}) => {
  const nama = (id: string) => meta.senjata.find((s) => s.id === id)?.nama ?? id;
  return (
    <label>
      {label}
      <select value={nilai} onChange={(e) => ubah(e.target.value)}>
        <option value="tidak">{kosong}</option>
        <option value="pedang">Pedang pusaka (bercahaya)</option>
        {meta.adat.map((a) => (
          <optgroup key={a.id} label={`${a.nama} — ${a.daerah}`}>
            {a.senjata.map((id) => (
              <option key={`${a.id}-${id}`} value={id}>
                {nama(id)}
              </option>
            ))}
          </optgroup>
        ))}
        {Array.from(new Set(ALAT.map((x) => x.kelompok))).map((kel) => (
          <optgroup key={kel} label={`🛠 Alat kerja — ${kel}`}>
            {ALAT.filter((x) => x.kelompok === kel).map((x) => (
              <option key={x.id} value={x.id}>
                {x.nama}
              </option>
            ))}
          </optgroup>
        ))}
        <optgroup label="Lainnya">
          {meta.senjata
            .filter((s) => s.id !== 'pedang' && !meta.adat.some((a) => a.senjata.includes(s.id)))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
        </optgroup>
      </select>
    </label>
  );
};
