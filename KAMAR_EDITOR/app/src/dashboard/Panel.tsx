import React, {useEffect, useRef, useState} from 'react';
import type {DesainKarakter, Storyboard} from '../shared/tipe';
import {GAYA_RAMBUT, PAKAIAN, TUTUP_KEPALA} from '../shared/tipe';
import {api, type DataProyek, type Meta, type Status, type Voice} from './api';
import {Geser, Pilih} from './EditorAdegan';

type UbahSb = (fn: (s: Storyboard) => Storyboard) => void;

// ───────────────────────── Suara ─────────────────────────
export const PanelSuara: React.FC<{
  sb: Storyboard;
  voices: Voice[];
  ubahSb: UbahSb;
  perlu: {ids: string[]; karakter: number};
  sibuk: boolean;
  kuota: Status['kuota'];
  generate: (sfx: boolean) => void;
}> = ({sb, voices, ubahSb, perlu, sibuk, kuota, generate}) => {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [diputar, setDiputar] = useState<string | null>(null);
  const putar = (v: Voice) => {
    audio.current?.pause();
    if (diputar === v.voice_id || !v.preview_url) {
      setDiputar(null);
      return;
    }
    audio.current = new Audio(v.preview_url);
    audio.current.onended = () => setDiputar(null);
    audio.current.play();
    setDiputar(v.voice_id);
  };
  useEffect(() => () => audio.current?.pause(), []);
  const s = sb.setelanSuara;
  const setS = (k: keyof Storyboard['setelanSuara'], v: number) => ubahSb((x) => ({...x, setelanSuara: {...x.setelanSuara, [k]: v}}));
  const cukup = !kuota || kuota.sisa >= perlu.karakter;
  return (
    <div className="editor">
      <h3>Suara ElevenLabs</h3>
      <div className={`kotak-info ${cukup ? '' : 'awas'}`}>
        <div>
          <b>{perlu.ids.length}</b> adegan perlu suara · perkiraan <b>{perlu.karakter}</b> karakter
        </div>
        {kuota ? (
          <div>
            Sisa kuota: <b>{kuota.sisa.toLocaleString('id')}</b> / {kuota.batas.toLocaleString('id')} karakter{kuota.reset ? ` · terisi ulang ${kuota.reset}` : ''}
          </div>
        ) : null}
        {!cukup ? <div>Kuota tidak cukup untuk semua adegan. Generate per adegan dari tab “Adegan”, atau tunggu kuota terisi ulang.</div> : null}
        <div className="tombol-baris">
          <button className="tombol utama" disabled={sibuk || !perlu.ids.length} onClick={() => generate(false)}>
            🎙 Generate suara yang berubah
          </button>
          <button className="tombol" disabled={sibuk} onClick={() => generate(true)} title="Juga buat efek suara yang belum ada">
            + SFX
          </button>
        </div>
        <div className="kecil">Hasil di-cache: teks + voice + setelan yang sama tidak akan dibuat ulang (tidak memakai kredit).</div>
      </div>

      <Geser label="Stability" nilai={s.stability} min={0} maks={1} ubah={(v) => setS('stability', v)} />
      <Geser label="Similarity" nilai={s.similarity_boost} min={0} maks={1} ubah={(v) => setS('similarity_boost', v)} />
      <Geser label="Style (ekspresif)" nilai={s.style} min={0} maks={1} ubah={(v) => setS('style', v)} />
      <Geser label="Kecepatan" nilai={s.speed} min={0.7} maks={1.2} ubah={(v) => setS('speed', v)} />
      <p className="kecil">Mengubah setelan/voice membuat suara lama “usang” dan perlu digenerate ulang.</p>

      <div className="judul-bagian">Voice narator</div>
      <div className="daftar-voice">
        {voices.map((v) => (
          <div key={v.voice_id} className={`voice ${sb.voiceNarator === v.voice_id ? 'dipilih' : ''}`}>
            <button className="tombol kecil" onClick={() => putar(v)} disabled={!v.preview_url} title="Dengar contoh">
              {diputar === v.voice_id ? '■' : '▶'}
            </button>
            <div className="voice-nama" onClick={() => ubahSb((x) => ({...x, voiceNarator: v.voice_id}))}>
              <b>{v.name.split(' - ')[0]}</b>
              <span>
                {v.name.split(' - ')[1] ?? ''} {v.labels?.language ? `· ${v.labels.language}` : ''} {v.labels?.gender ? `· ${v.labels.gender}` : ''}
                {v.category && v.category !== 'premade' ? ` · ${v.category} (butuh paket berbayar)` : ''}
              </span>
            </div>
            {sb.voiceNarator === v.voice_id ? <span className="hijau">✔</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
};

// ───────────────────────── Subtitle & Gaya ─────────────────────────
const FONT = ['Baloo 2', 'Arial Black', 'Impact', 'Georgia', 'Verdana'];

export const PanelSubtitle: React.FC<{sb: Storyboard; meta: Meta; ubahSb: UbahSb}> = ({sb, meta, ubahSb}) => {
  const g = sb.subtitle;
  const set = <K extends keyof Storyboard['subtitle']>(k: K, v: Storyboard['subtitle'][K]) => ubahSb((x) => ({...x, subtitle: {...x.subtitle, [k]: v}}));
  return (
    <div className="editor">
      <h3>Gaya video</h3>
      <label>
        Judul (tampil di 3 detik pertama & thumbnail)
        <input value={sb.judul} onChange={(e) => ubahSb((x) => ({...x, judul: e.target.value}))} />
      </label>
      <label>
        Preset gaya
        <select value={sb.gaya} onChange={(e) => ubahSb((x) => ({...x, gaya: e.target.value, subtitle: {...x.subtitle, warnaSorot: meta.preset[e.target.value]?.subtitle.warnaSorot ?? x.subtitle.warnaSorot}}))}>
          {Object.values(meta.preset).map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
      </label>
      <p className="kecil">{meta.preset[sb.gaya]?.deskripsi}</p>
      <div className="dua">
        <Geser label="Volume musik" nilai={sb.musik.volume} min={0} maks={1} ubah={(v) => ubahSb((x) => ({...x, musik: {...x.musik, volume: v}}))} />
        <Geser label="Ducking saat narasi" nilai={sb.musik.ducking} min={0} maks={1} ubah={(v) => ubahSb((x) => ({...x, musik: {...x.musik, ducking: v}}))} />
      </div>
      <div className="dua">
        <label>
          Adegan thumbnail
          <select value={sb.thumbnail.adegan} onChange={(e) => ubahSb((x) => ({...x, thumbnail: {...x.thumbnail, adegan: Number(e.target.value)}}))}>
            {sb.adegan.map((a, i) => (
              <option key={a.id} value={i}>
                {i + 1}. {a.narasi.slice(0, 30)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Teks thumbnail
          <input value={sb.thumbnail.teks ?? ''} placeholder={sb.judul} onChange={(e) => ubahSb((x) => ({...x, thumbnail: {...x.thumbnail, teks: e.target.value}}))} />
        </label>
      </div>

      <h3>Subtitle</h3>
      <div className="pratinjau-sub" style={{fontFamily: `'${g.font}'`, fontSize: g.ukuran / 3, textTransform: g.hurufBesar ? 'uppercase' : 'none'}}>
        <span style={{color: g.warna, WebkitTextStroke: `${g.ukuran / 18}px ${g.warnaGaris}`, paintOrder: 'stroke fill'}}>kata </span>
        <span style={{color: g.sorotKata ? g.warnaSorot : g.warna, WebkitTextStroke: `${g.ukuran / 18}px ${g.warnaGaris}`, paintOrder: 'stroke fill'}}>aktif </span>
        <span style={{color: g.warna, WebkitTextStroke: `${g.ukuran / 18}px ${g.warnaGaris}`, paintOrder: 'stroke fill'}}>disorot</span>
      </div>
      <div className="dua">
        <Pilih label="Font" nilai={g.font} opsi={FONT} ubah={(v) => set('font', v)} />
        <Geser label="Ukuran" nilai={g.ukuran} min={40} maks={130} langkah={1} ubah={(v) => set('ukuran', v)} />
      </div>
      <div className="tiga">
        <label>
          Warna
          <input type="color" value={g.warna} onChange={(e) => set('warna', e.target.value)} />
        </label>
        <label>
          Sorotan
          <input type="color" value={g.warnaSorot} onChange={(e) => set('warnaSorot', e.target.value)} />
        </label>
        <label>
          Garis tepi
          <input type="color" value={g.warnaGaris} onChange={(e) => set('warnaGaris', e.target.value)} />
        </label>
      </div>
      <div className="dua">
        <Geser label="Posisi vertikal" nilai={g.posisiY} min={0.1} maks={0.92} ubah={(v) => set('posisiY', v)} />
        <Geser label="Kata per tampilan" nilai={g.kataPerBaris} min={1} maks={6} langkah={1} ubah={(v) => set('kataPerBaris', v)} />
      </div>
      <div className="baris-centang">
        <label className="centang">
          <input type="checkbox" checked={g.sorotKata} onChange={(e) => set('sorotKata', e.target.checked)} /> Sorot kata aktif
        </label>
        <label className="centang">
          <input type="checkbox" checked={g.hurufBesar} onChange={(e) => set('hurufBesar', e.target.checked)} /> HURUF BESAR
        </label>
      </div>
    </div>
  );
};

// ───────────────────────── Pustaka ─────────────────────────
const WARNA_KARAKTER: Array<[keyof DesainKarakter, string]> = [
  ['kulit', 'Kulit'],
  ['rambut', 'Rambut'],
  ['baju', 'Baju'],
  ['bajuAksen', 'Aksen'],
  ['celana', 'Celana'],
  ['sabuk', 'Sabuk'],
  ['sepatu', 'Sepatu'],
  ['mata', 'Mata'],
  ['warnaTutup', 'Tutup kepala'],
];

export const PanelPustaka: React.FC<{meta: Meta}> = ({meta}) => {
  const [karakter, setKarakter] = useState<DesainKarakter[]>([]);
  const [edit, setEdit] = useState<DesainKarakter | null>(null);
  const [versi, setVersi] = useState(0);
  useEffect(() => {
    api.pustaka().then((p) => setKarakter(p.karakter));
  }, [versi]);
  const simpan = async () => {
    if (!edit) return;
    await api.simpanKarakter(edit);
    setEdit(null);
    setVersi((v) => v + 1);
  };
  return (
    <div className="editor">
      <h3>Karakter</h3>
      <p className="kecil">Disimpan di pustaka/karakter/. Dipakai ulang antar video agar tokoh konsisten. Proyek menyimpan salinannya di aset/karakter/.</p>
      <div className="grid-pustaka">
        {karakter.map((k) => (
          <div key={k.id} className="kartu-pustaka" onClick={() => setEdit(structuredClone(k))}>
            <img src={`/api/pustaka/karakter/${k.id}.svg?v=${versi}`} alt={k.nama} />
            <b>{k.nama}</b>
            <span>{k.id}</span>
          </div>
        ))}
        <div className="kartu-pustaka tambah" onClick={() => setEdit({...karakter[0], id: `tokoh-${Date.now().toString(36)}`, nama: 'Tokoh Baru', deskripsi: ''})}>
          ＋<span>Karakter baru</span>
        </div>
      </div>
      {edit ? (
        <div className="kartu">
          <div className="dua">
            <label>
              ID
              <input value={edit.id} onChange={(e) => setEdit({...edit, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')})} />
            </label>
            <label>
              Nama
              <input value={edit.nama} onChange={(e) => setEdit({...edit, nama: e.target.value})} />
            </label>
          </div>
          <div className="dua">
            <Pilih label="Gaya rambut" nilai={edit.gayaRambut} opsi={[...GAYA_RAMBUT]} ubah={(v) => setEdit({...edit, gayaRambut: v as DesainKarakter['gayaRambut']})} />
            <Pilih label="Jenggot" nilai={edit.jenggot ?? 'tidak'} opsi={['tidak', 'tipis', 'panjang']} ubah={(v) => setEdit({...edit, jenggot: v as DesainKarakter['jenggot']})} />
          </div>
          <div className="dua">
            <Pilih label="Tutup kepala" nilai={edit.tutupKepala ?? 'tidak'} opsi={[...TUTUP_KEPALA]} ubah={(v) => setEdit({...edit, tutupKepala: v === 'tidak' ? undefined : (v as DesainKarakter['tutupKepala'])})} />
            <Pilih label="Pakaian" nilai={edit.pakaian ?? 'baju'} opsi={[...PAKAIAN]} ubah={(v) => setEdit({...edit, pakaian: v as DesainKarakter['pakaian']})} />
          </div>
          <div className="empat">
            {WARNA_KARAKTER.map(([k, l]) => (
              <label key={k}>
                {l}
                <input type="color" value={String(edit[k] ?? '#888888')} onChange={(e) => setEdit({...edit, [k]: e.target.value})} />
              </label>
            ))}
          </div>
          <div className="baris-centang">
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.ikatKepala)} onChange={(e) => setEdit({...edit, ikatKepala: e.target.checked ? '#c0392b' : undefined})} /> Ikat kepala
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.topeng)} onChange={(e) => setEdit({...edit, topeng: e.target.checked})} /> Topeng
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.tambalan)} onChange={(e) => setEdit({...edit, tambalan: e.target.checked})} /> Bertambal
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.tembus)} onChange={(e) => setEdit({...edit, tembus: e.target.checked})} /> Roh
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.kalung)} onChange={(e) => setEdit({...edit, kalung: e.target.checked ? '#f2c14e' : undefined})} /> Kalung emas
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.selendang)} onChange={(e) => setEdit({...edit, selendang: e.target.checked ? '#d9a441' : undefined})} /> Selendang
            </label>
          </div>
          <div className="tombol-baris">
            <button className="tombol" onClick={() => setEdit(null)}>
              Batal
            </button>
            <button className="tombol utama" onClick={simpan}>
              Simpan ke pustaka
            </button>
          </div>
        </div>
      ) : null}
      <h3>Latar</h3>
      <div className="grid-latar">
        {meta.latar.flatMap((j) =>
          ['pagi', 'senja', 'malam'].map((w) => (
            <figure key={`${j}-${w}`}>
              <img loading="lazy" src={`/api/pustaka/latar/${j}/${w}.svg`} alt={`${j} ${w}`} />
              <figcaption>
                {j} · {w}
              </figcaption>
            </figure>
          )),
        )}
      </div>
    </div>
  );
};

// ───────────────────────── Render ─────────────────────────
export const PanelRender: React.FC<{data: DataProyek; sibuk: boolean; render: (cepat?: boolean) => void; buka: () => void}> = ({data, sibuk, render, buka}) => {
  const cepatLebihBaru = Boolean(data.renderCepat && (!data.render || data.renderCepat.waktu > data.render.waktu));
  const tampil = cepatLebihBaru ? data.renderCepat : data.render;
  const pratinjau = Object.values(data.statusSuara).filter((s) => s !== 'ok').length;
  const l = data.laporan as {durasi?: number; video?: string; karakterTts?: number; catatan?: string[]} | null;
  return (
    <div className="editor">
      <h3>Render</h3>
      <p className="kecil">MP4 H.264 + AAC, {data.storyboard.lebar}×{data.storyboard.tinggi}, {data.storyboard.fps} fps, lengkap dengan thumbnail.png & subtitle .srt.</p>
      {pratinjau ? <div className="kotak-info awas">{pratinjau} adegan belum punya suara final — adegan itu dirender tanpa narasi (subtitle memakai perkiraan waktu).</div> : null}
      <div className="tombol-baris">
        <button className="tombol utama besar" disabled={sibuk} onClick={() => render(false)}>
          ⏺ Render Video
        </button>
        <button className="tombol besar" disabled={sibuk} onClick={() => render(true)} title="540×960, ±2× lebih cepat — untuk cek alur sebelum render final">
          ⚡ Render Cepat
        </button>
        <button className="tombol besar" onClick={buka}>
          📂 Buka Folder Hasil
        </button>
      </div>
      <p className="kecil">⚡ Render Cepat = 540×960 (±2× lebih cepat) untuk mengecek alur; hasil final tetap pakai ⏺ Render Video.</p>
      {tampil ? (
        <div className="hasil-render">
          {cepatLebihBaru ? <div className="kecil">Menampilkan hasil Render Cepat (540×960).</div> : null}
          <video src={`${tampil.url}?v=${tampil.waktu}`} controls />
          <div className="tombol-baris">
            <a className="tombol" href={tampil.url} download>
              ⬇ Unduh MP4
            </a>
            <a className="tombol" href={`/berkas/proyek/${encodeURIComponent(data.nama)}/render/thumbnail.png`} target="_blank" rel="noreferrer">
              🖼 Thumbnail
            </a>
            <a className="tombol" href={`/berkas/proyek/${encodeURIComponent(data.nama)}/subtitle/${encodeURIComponent(data.nama)}.srt`} download>
              💬 Subtitle .srt
            </a>
          </div>
          {l ? (
            <div className="kecil">
              Laporan terakhir: {l.durasi?.toFixed(1)} detik · {l.karakterTts ?? 0} karakter TTS
              {l.catatan?.length ? (
                <ul>
                  {[...new Set(l.catatan)].map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <p className="kecil">Belum ada hasil render.</p>
      )}
      <div className="judul-bagian">Naskah</div>
      <pre className="naskah">{data.naskah}</pre>
    </div>
  );
};
