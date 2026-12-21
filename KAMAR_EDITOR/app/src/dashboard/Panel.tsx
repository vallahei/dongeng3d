import {MODEL_SUARA} from '../shared/storyboard';
import React, {useEffect, useRef, useState} from 'react';
import type {DesainKarakter, ModeGerak, Storyboard} from '../shared/tipe';
import {GAYA_RAMBUT, GANTUNGAN, JENGGOT, KUMIS, PAKAIAN, TUTUP_KEPALA} from '../shared/tipe';
import {ALAT} from '../shared/alat';
import {KELOMPOK_ISLAM, TOKOH_ISLAM_PER_ID} from '../shared/tokohIslam';
import {PROFESI, PROFESI_PER_ID, terapkanProfesi} from '../shared/profesi';
import {api, type DataProyek, type Meta, type Status, type Voice} from './api';
import {Geser, Pilih, PilihSenjata} from './EditorAdegan';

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

      <label>
        Model suara
        <select value={sb.model} onChange={(e) => ubahSb((x) => ({...x, model: e.target.value}))}>
          {MODEL_SUARA.map(([id, nama]) => (
            <option key={id} value={id}>
              {nama}
            </option>
          ))}
        </select>
      </label>
      {sb.model === 'eleven_v3' ? <p className="kecil">v3 membaca emosi tiap adegan (marah, sedih, berbisik, dll.) dan memakai logat Indonesia. Bila v3 ditolak akun Anda, otomatis memakai Turbo v2.5 (tetap logat Indonesia). Slider Style & Kecepatan hanya berlaku untuk model v2/v2.5.</p> : null}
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

export const PanelSubtitle: React.FC<{sb: Storyboard; meta: Meta; ubahSb: UbahSb; buatMusik?: () => void; sibuk?: boolean}> = ({sb, meta, ubahSb, buatMusik, sibuk}) => {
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
        Hook pembuka (teks besar + hentakan suara di 3 detik pertama; kosongkan = hanya judul)
        <input value={sb.hook ?? ''} placeholder="mis. DIA TIDAK PERNAH PULANG LAGI" onChange={(e) => ubahSb((x) => ({...x, hook: e.target.value || undefined}))} />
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
      <PilihMusik meta={meta} nilai={sb.musik.gaya ?? ''} ubah={(v) => ubahSb((x) => ({...x, musik: {...x.musik, gaya: v || undefined}}))} />
      <p className="kecil">
        {sb.musik.gaya ? meta.musik.find((m) => m.id === sb.musik.gaya)?.deskripsi : `Otomatis: dipilih dari isi cerita${sb.musik.dibuat ? ` (sekarang: ${meta.musik.find((m) => m.id === sb.musik.dibuat)?.nama ?? sb.musik.dibuat})` : ''}.`}{' '}
        Musik disusun oleh kode — orisinal & bebas royalti. Musik Anda sendiri? Taruh file mp3 di folder musik/ proyek.
      </p>
      {buatMusik ? (
        <button className="tombol" disabled={sibuk} onClick={buatMusik}>
          🎵 Susun ulang musik dengan gaya ini
        </button>
      ) : null}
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

// ───────────────────────── Musik ─────────────────────────
let audioContoh: HTMLAudioElement | null = null;
/** Putar / hentikan contoh 20 detik sebuah gaya musik. */
function putarContoh(id: string, setDiputar: (x: string | null) => void, diputar: string | null) {
  audioContoh?.pause();
  if (diputar === id) return setDiputar(null);
  audioContoh = new Audio(`/api/musik/contoh/${id}.mp3`);
  audioContoh.onended = () => setDiputar(null);
  audioContoh.play().catch(() => setDiputar(null));
  setDiputar(id);
}

export const PilihMusik: React.FC<{meta: Meta; nilai: string; ubah: (v: string) => void}> = ({meta, nilai, ubah}) => {
  const [diputar, setDiputar] = useState<string | null>(null);
  useEffect(() => () => audioContoh?.pause(), []);
  return (
    <div className="dua pilih-musik">
      <label>
        Musik pengiring
        <select value={nilai} onChange={(e) => ubah(e.target.value)}>
          <option value="">✨ Otomatis (sesuai isi cerita)</option>
          <optgroup label="Suasana">
            {meta.musik.filter((m) => m.kelompok === 'suasana').map((m) => (
              <option key={m.id} value={m.id}>
                {m.nama}
              </option>
            ))}
          </optgroup>
          <optgroup label="Alunan suku Nusantara">
            {meta.musik.filter((m) => m.kelompok === 'suku').map((m) => (
              <option key={m.id} value={m.id}>
                {m.nama}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <button className="tombol" disabled={!nilai} onClick={() => nilai && putarContoh(nilai, setDiputar, diputar)} title="Dengar contoh 20 detik (pertama kali butuh beberapa detik untuk disusun)">
        {diputar && diputar === nilai ? '⏹ Hentikan' : '▶ Dengar contoh'}
      </button>
    </div>
  );
};

const DaftarMusik: React.FC<{meta: Meta}> = ({meta}) => {
  const [diputar, setDiputar] = useState<string | null>(null);
  useEffect(() => () => audioContoh?.pause(), []);
  return (
    <>
      {(['suasana', 'suku'] as const).map((k) => (
        <div key={k}>
          <h4>{k === 'suasana' ? 'Suasana' : 'Alunan suku Nusantara'}</h4>
          <div className="daftar-musik">
            {meta.musik.filter((m) => m.kelompok === k).map((m) => (
              <div key={m.id} className={`item-musik ${diputar === m.id ? 'aktif' : ''}`}>
                <button className="tombol kecil" onClick={() => putarContoh(m.id, setDiputar, diputar)}>
                  {diputar === m.id ? '⏹' : '▶'}
                </button>
                <div>
                  <b>{m.nama}</b>
                  <span>{m.deskripsi}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
};

const DaftarSenjata: React.FC<{meta: Meta}> = ({meta}) => {
  const data = (id: string) => meta.senjata.find((s) => s.id === id);
  return (
    <>
      {meta.adat.map((a) => (
        <div key={a.id} className="adat">
          <h4>
            {a.nama} <span className="kecil">· {a.daerah}</span>
          </h4>
          <div className="grid-senjata">
            {a.senjata.map((id) => (
              <figure key={id} title={data(id)?.keterangan}>
                <img loading="lazy" src={`/api/pustaka/senjata/${id}.svg`} alt={data(id)?.nama} />
                <figcaption>
                  <b>{data(id)?.nama}</b>
                  <span>{data(id)?.keterangan}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
    </>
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

const LATAR_ARAB = ['kota-arab', 'kabah', 'istana-arab', 'kemah-gurun', 'gurun', 'negeri-saba', 'istana-saba', 'istana-kaca', 'masjid-jauh', 'masjid-dekat', 'masjid-dalam'];
const PROPERTI_ARAB = ['bahtera-dibangun', 'bahtera-darat', 'bahtera-nuh', 'berhala-batu', 'berhala-emas', 'berhala-kayu', 'deretan-berhala', 'pohon-kurma', 'kemah-badui', 'kobaran-api', 'berhala-kapak', 'berhala-hancur', 'puing-berhala', 'pelontar', 'singgasana-balqis'];

export const PanelPustaka: React.FC<{meta: Meta}> = ({meta}) => {
  const [karakter, setKarakter] = useState<DesainKarakter[]>([]);
  const [edit, setEdit] = useState<DesainKarakter | null>(null);
  const [versi, setVersi] = useState(0);
  const [kelompok, setKelompok] = useState(KELOMPOK_ISLAM[0]);
  const [cari, setCari] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (edit) formRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, [edit?.id]);
  const islam = karakter.filter((k) => k.id.startsWith('islam-'));
  const kataCari = cari.trim().toLowerCase();
  const islamTampil = kataCari
    ? islam.filter((k) => `${k.nama} ${k.deskripsi ?? ''}`.toLowerCase().includes(kataCari))
    : islam.filter((k) => TOKOH_ISLAM_PER_ID[k.id]?.kelompok === kelompok);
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
      <h3>🕌 Kisah para nabi &amp; Arab kuno</h3>
      <p className="kecil">
        Otomatis dipakai bila naskah menyebut Makkah, Quraisy, Ka'bah, berhala, nabi, unta, gurun, dsb. Nabi, rasul &amp; malaikat tidak digambar wujudnya — tampil sebagai cahaya. Klik tokoh untuk mengubah pakaiannya;
        latar &amp; properti dipilih di tab Adegan.
      </p>
      <div className="grid-pustaka">
        {karakter
          .filter((k) => k.id.startsWith('arab-'))
          .map((k) => (
            <div key={k.id} className="kartu-pustaka" onClick={() => setEdit(structuredClone(k))}>
              <img src={`/api/pustaka/karakter/${k.id}.svg?v=${versi}`} alt={k.nama} />
              <b>{k.nama}</b>
              <span>{k.id}</span>
            </div>
          ))}
      </div>
      <div className="grid-latar">
        {LATAR_ARAB.flatMap((j) =>
          ['siang', 'senja', 'malam'].map((w) => (
            <figure key={`${j}-${w}`}>
              <img loading="lazy" src={`/api/pustaka/latar/${j}/${w}.svg`} alt={`${j} ${w}`} />
              <figcaption>
                {j} · {w}
              </figcaption>
            </figure>
          )),
        )}
      </div>
      <div className="grid-properti">
        {PROPERTI_ARAB.map((j) => (
          <figure key={j}>
            <img loading="lazy" src={`/api/pustaka/properti/${j}.svg`} alt={j} />
            <figcaption>{j}</figcaption>
          </figure>
        ))}
      </div>
      <p className="kecil">
        Pakaian: gamis, bisht (jubah luar berlis emas), abaya · Tutup kepala: imamah (sorban berekor), keffiyeh, sorban raja, cadar · Rambut: gondrong, keriting, kuncir, ikal, kepang dua, cepak · Jenggot &amp; kumis · Senjata:
        pedang Arab, pedang raja, khanjar, tombak, perisai · Musik: Gurun Arab &amp; Renungan Hijaz.
      </p>

      <h3>📜 Tokoh sejarah Islam ({islam.length})</h3>
      <p className="kecil">
        Tulis namanya di naskah (mis. "Umar bin Khattab", "Khalid bin Walid", "Salahuddin al-Ayyubi", "Muhammad al-Fatih", "Sunan Kalijaga") — penampilannya otomatis mengikuti zamannya: baju besi &amp; imamah zaman sahabat,
        helm bersorban Ayyubiyah/Mamluk, sorban besar Utsmani, busana Wali Songo &amp; pahlawan Nusantara. Ejaan bebas ("Ummar bin Khatab", "Ali bin Abu Tholib", "Qutus", "Alfatih"). Istri, putri &amp; cucu Nabi tampil
        sebagai cahaya (bisa diubah: klik tokohnya, hilangkan centang "Tampil sebagai cahaya").
      </p>
      <div className="saring-islam">
        <input placeholder="🔍 Cari tokoh (mis. Khalid, Syafi'i, Diponegoro)…" value={cari} onChange={(e) => setCari(e.target.value)} />
        {!kataCari &&
          KELOMPOK_ISLAM.map((g) => (
            <button key={g} className={g === kelompok ? 'aktif' : ''} onClick={() => setKelompok(g)}>
              {g} ({islam.filter((k) => TOKOH_ISLAM_PER_ID[k.id]?.kelompok === g).length})
            </button>
          ))}
      </div>
      <div className="grid-pustaka">
        {islamTampil.map((k) => (
          <div key={k.id} className="kartu-pustaka" onClick={() => setEdit(structuredClone(k))} title={k.deskripsi}>
            <img loading="lazy" src={`/api/pustaka/karakter/${k.id}.svg?v=${versi}`} alt={k.nama} />
            <b>{k.nama}</b>
            <span>{k.id}</span>
          </div>
        ))}
        {islamTampil.length === 0 && <p className="kecil">Tidak ada tokoh yang cocok. Jalankan PERBARUI bila daftar ini kosong.</p>}
      </div>

      <h3>Karakter</h3>
      <p className="kecil">Disimpan di pustaka/karakter/. Dipakai ulang antar video agar tokoh konsisten. Proyek menyimpan salinannya di aset/karakter/.</p>
      <div className="grid-pustaka">
        {karakter.filter((k) => !k.id.startsWith('arab-') && !k.id.startsWith('islam-')).map((k) => (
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
        <div className="kartu" ref={formRef}>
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
            <Pilih label="Jenggot" nilai={edit.jenggot ?? 'tidak'} opsi={[...JENGGOT]} ubah={(v) => setEdit({...edit, jenggot: v as DesainKarakter['jenggot']})} />
            <Pilih label="Kumis" nilai={edit.kumis ?? 'tidak'} opsi={[...KUMIS]} ubah={(v) => setEdit({...edit, kumis: v === 'tidak' ? undefined : (v as DesainKarakter['kumis'])})} />
          </div>
          <div className="dua">
            <Pilih label="Tutup kepala" nilai={edit.tutupKepala ?? 'tidak'} opsi={[...TUTUP_KEPALA]} ubah={(v) => setEdit({...edit, tutupKepala: v === 'tidak' ? undefined : (v as DesainKarakter['tutupKepala'])})} />
            <Pilih label="Pakaian" nilai={edit.pakaian ?? 'baju'} opsi={[...PAKAIAN]} ubah={(v) => setEdit({...edit, pakaian: v as DesainKarakter['pakaian']})} />
          </div>
          <div className="dua">
            <label>
              Profesi (terapkan seragam)
              <select
                value={edit.profesi ?? ''}
                onChange={(e) => {
                  const p = PROFESI_PER_ID[e.target.value];
                  if (!p) return setEdit({...edit, profesi: undefined});
                  const d = {...edit};
                  let n = 7;
                  const r = () => ((n = (n * 48271) % 2147483647) % 1000) / 1000;
                  terapkanProfesi(d, p, {perempuan: ['panjang', 'sanggul', 'kepang', 'kepang-dua', 'ikal'].includes(d.gayaRambut) || d.tutupKepala === 'kerudung' || d.tutupKepala === 'cadar', tua: d.jenggot === 'panjang', anak: (d.tinggi ?? 1) < 0.85, r, teks: p.nama});
                  setEdit(d);
                }}
              >
                <option value="">— tidak / bebas —</option>
                {Array.from(new Set(PROFESI.map((p) => p.kelompok))).map((kel) => (
                  <optgroup key={kel} label={kel}>
                    {PROFESI.filter((p) => p.kelompok === kel).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              Alat kerja bawaan
              <select value={edit.alat ?? ''} onChange={(e) => setEdit({...edit, alat: e.target.value || undefined})}>
                <option value="">Tanpa alat</option>
                {ALAT.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="dua">
            <Pilih label="Gantungan leher" nilai={edit.gantungan ?? 'tidak'} opsi={[...GANTUNGAN]} ubah={(v) => setEdit({...edit, gantungan: v === 'tidak' ? undefined : (v as DesainKarakter['gantungan'])})} />
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.kacamata)} onChange={(e) => setEdit({...edit, kacamata: e.target.checked ? '#2a2a2e' : undefined})} /> Berkacamata
            </label>
          </div>
          <div className="dua">
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.dasi)} onChange={(e) => setEdit({...edit, dasi: e.target.checked ? '#1f4a8a' : undefined})} /> Berdasi
            </label>
            <label className="centang">
              <input type="checkbox" checked={Boolean(edit.reflektif)} onChange={(e) => setEdit({...edit, reflektif: e.target.checked || undefined})} /> Garis pemantul
            </label>
          </div>
          <PilihSenjata meta={meta} label="Senjata bawaan tokoh" kosong="Tanpa senjata" nilai={edit.senjata ?? 'tidak'} ubah={(v) => setEdit({...edit, senjata: v === 'tidak' ? undefined : v})} />
          <PilihSenjata meta={meta} label="Senjata di pinggang (bersarung)" kosong="Tidak ada" nilai={edit.pinggang ?? 'tidak'} ubah={(v) => setEdit({...edit, pinggang: v === 'tidak' ? undefined : v})} />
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
            <label className="centang" title="Untuk nabi, rasul & malaikat: wujudnya tidak digambar, tampil sebagai cahaya (suaranya tetap terdengar)">
              <input type="checkbox" checked={Boolean(edit.cahaya)} onChange={(e) => setEdit({...edit, cahaya: e.target.checked || undefined})} /> Tampil sebagai cahaya
            </label>
            <label className="centang" title="Tubuh digambar, tetapi wajahnya ditutup sinar bertuliskan huruf Arab (seperti lukisan miniatur Islam)">
              <input type="checkbox" checked={Boolean(edit.wajahCahaya)} onChange={(e) => setEdit({...edit, wajahCahaya: e.target.checked ? 'نبي' : undefined, ...(e.target.checked ? {cahaya: undefined} : {})})} /> Wajah ditutup sinar
            </label>
            {edit.wajahCahaya ? (
              <label title="Tulisan Arab di sinar wajah, mis. نبي (nabi), رسول (rasul)">
                Tulisan di wajah
                <input dir="rtl" value={edit.wajahCahaya} onChange={(e) => setEdit({...edit, wajahCahaya: e.target.value || 'نبي'})} />
              </label>
            ) : null}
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
      <h3>⚔️ Senjata adat per suku</h3>
      <p className="kecil">Dipakai otomatis sesuai budaya cerita (mis. cerita Majapahit → keris & tombak, Aceh → rencong, Dayak → mandau). Bisa juga dipilih manual di tab Adegan → "Memegang senjata".</p>
      <DaftarSenjata meta={meta} />
      <h3>🎵 Musik pengiring</h3>
      <p className="kecil">Klik ▶ untuk mendengar contoh. Pilih untuk proyek di tab "Subtitle & Gaya". Semua musik disusun oleh kode (orisinal, bebas royalti).</p>
      <DaftarMusik meta={meta} />
      <h3>Properti panggung</h3>
      <p className="kecil">Tambahkan di tab Adegan → Properti; ukuran, posisi &amp; arahnya bisa diatur per adegan.</p>
      <div className="grid-properti">
        {meta.properti.map((j) => (
          <figure key={j}>
            <img loading="lazy" src={`/api/pustaka/properti/${j}.svg`} alt={j} />
            <figcaption>{j}</figcaption>
          </figure>
        ))}
      </div>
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
export const PanelRender: React.FC<{data: DataProyek; sb?: Storyboard; ubahSb?: (fn: (s: Storyboard) => Storyboard) => void; sibuk: boolean; render: (cepat?: boolean) => void; buka: () => void; hapusVideo?: () => void; hapusProyek?: () => void}> = ({data, sb, ubahSb, sibuk, render, buka, hapusVideo, hapusProyek}) => {
  const gerak = (sb ?? data.storyboard).gerak ?? 'sinematik';
  const cepatLebihBaru = Boolean(data.renderCepat && (!data.render || data.renderCepat.waktu > data.render.waktu));
  const tampil = cepatLebihBaru ? data.renderCepat : data.render;
  const pratinjau = Object.values(data.statusSuara).filter((s) => s !== 'ok').length;
  const l = data.laporan as {durasi?: number; video?: string; karakterTts?: number; catatan?: string[]} | null;
  return (
    <div className="editor">
      <h3>Render</h3>
      <p className="kecil">MP4 H.264 + AAC, {data.storyboard.lebar}×{data.storyboard.tinggi}, {gerak === 'standar' ? 30 : 60} fps, lengkap dengan thumbnail.png & subtitle .srt.</p>
      <label className="pilih">
        <span>🎞 Gerak realistis (render final)</span>
        <select value={gerak} disabled={!ubahSb} onChange={(e) => ubahSb?.((s) => ({...s, gerak: e.target.value as ModeGerak}))}>
          <option value="sinematik">🎬 Sinematik — 60 fps + motion blur (disarankan, ±2× lebih lama)</option>
          <option value="ai">🤖 AI RIFE — AI menyisipkan gerakan antar-frame, 60 fps + motion blur (butuh kartu grafis)</option>
          <option value="halus">✨ Halus — 60 fps tanpa blur (±2× lebih lama)</option>
          <option value="standar">⚡ Standar — 30 fps (paling cepat)</option>
        </select>
      </label>
      <p className="kecil">
        {gerak === 'ai'
          ? 'AI RIFE (gratis, berjalan di komputer Anda) diunduh otomatis sekali ±430 MB saat render pertama. Bila kartu grafis tidak mendukung, otomatis memakai penyisip frame FFmpeg.'
          : gerak === 'sinematik'
            ? 'Animasi dihitung 60 kali per detik lalu diberi motion blur seperti kamera sungguhan: ayunan kapak, lemparan, lari dan terbang tampak mulus dan berbobot.'
            : gerak === 'halus'
              ? 'Animasi dihitung 60 kali per detik: gerak dua kali lebih mulus.'
              : 'Render tercepat, gerak 30 fps.'}
      </p>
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
      {hapusProyek ? (
        <p className="kecil">
          Tidak dipakai lagi?{' '}
          <button className="tombol kecil bahaya" disabled={sibuk} onClick={hapusProyek}>
            🗑 Hapus video ini
          </button>{' '}
          (naskah, tokoh, suara & musik tetap disimpan di 📦 Arsip, bisa dipulihkan dari panel kiri).
        </p>
      ) : null}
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
            {hapusVideo ? (
              <button className="tombol bahaya" disabled={sibuk} onClick={hapusVideo} title="Hapus file MP4 hasil render saja (adegan, suara & naskah tetap)">
                🗑 Hapus file video
              </button>
            ) : null}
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
