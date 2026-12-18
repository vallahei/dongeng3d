import React, {useEffect, useState} from 'react';
import type {DesainKarakter, Storyboard} from '../shared/tipe';
import {KELOMPOK_ISLAM, TOKOH_ISLAM_PER_ID} from '../shared/tokohIslam';
import {api} from './api';

// Daftar pustaka dimuat sekali dan dibagi semua editor.
let cache: DesainKarakter[] | null = null;
let janji: Promise<DesainKarakter[]> | null = null;
export function usePustaka(): DesainKarakter[] {
  const [daftar, setDaftar] = useState<DesainKarakter[]>(cache ?? []);
  useEffect(() => {
    if (cache) return;
    janji ??= api.pustaka().then((p) => (cache = p.karakter));
    janji.then(setDaftar).catch(() => (janji = null));
  }, []);
  return daftar;
}

const urut = (a: DesainKarakter, b: DesainKarakter) => a.nama.localeCompare(b.nama, 'id');

/** Kotak pilihan tokoh: tokoh video ini + seluruh pustaka (umum, Arab kuno, sejarah Islam per kelompok). */
export const PilihTokoh: React.FC<{
  label?: string;
  nilai: string;
  sb: Storyboard;
  desain?: Record<string, DesainKarakter>;
  pustaka: DesainKarakter[];
  ubah: (id: string) => void;
  kosong?: string;
}> = ({label, nilai, sb, desain = {}, pustaka, ubah, kosong}) => {
  const perId = new Map(pustaka.map((d) => [d.id, d]));
  const nama = (id: string) => desain[id]?.nama ?? perId.get(id)?.nama ?? id;
  const diVideo = [...new Set([...sb.karakter, ...sb.adegan.flatMap((a) => a.karakter.map((k) => k.id))])];
  const umum = pustaka.filter((d) => !d.id.startsWith('arab-') && !d.id.startsWith('islam-')).sort(urut);
  const arab = pustaka.filter((d) => d.id.startsWith('arab-')).sort(urut);
  const islam = (g: string) => pustaka.filter((d) => TOKOH_ISLAM_PER_ID[d.id]?.kelompok === g);
  const ada = nilai && !diVideo.includes(nilai) && !perId.has(nilai);
  return (
    <label>
      {label}
      <select value={nilai} onChange={(e) => ubah(e.target.value)}>
        {kosong !== undefined ? <option value="">{kosong}</option> : null}
        {ada ? <option value={nilai}>{nama(nilai)}</option> : null}
        <optgroup label="Tokoh di video ini">
          {diVideo.map((id) => (
            <option key={id} value={id}>
              {nama(id)}
            </option>
          ))}
        </optgroup>
        <optgroup label="Pustaka">
          {umum.filter((d) => !diVideo.includes(d.id)).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nama}
            </option>
          ))}
        </optgroup>
        <optgroup label="Kisah nabi & Arab kuno">
          {arab.filter((d) => !diVideo.includes(d.id)).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nama}
            </option>
          ))}
        </optgroup>
        {KELOMPOK_ISLAM.map((g) => (
          <optgroup key={g} label={`Sejarah Islam · ${g}`}>
            {islam(g)
              .filter((d) => !diVideo.includes(d.id))
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
};

/** Gambar kecil tokoh pustaka (disembunyikan bila tokoh hanya ada di proyek). */
export const GambarTokoh: React.FC<{id: string}> = ({id}) => {
  const [gagal, setGagal] = useState(false);
  useEffect(() => setGagal(false), [id]);
  if (!id || gagal) return null;
  return <img className="gambar-tokoh" src={`/api/pustaka/karakter/${id}.svg`} alt="" onError={() => setGagal(true)} />;
};

const lolos = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Ganti satu tokoh dengan tokoh lain di SEMUA adegan (tampil, pembicara, dan opsional namanya di teks). */
export function gantiTokohDiVideo(sb: Storyboard, lama: string, baru: string, ganti?: {namaLama: string; namaBaru: string}): Storyboard {
  if (!lama || !baru || lama === baru) return sb;
  const re = ganti && ganti.namaLama.trim() && ganti.namaLama !== ganti.namaBaru ? new RegExp(`(^|[^\\p{L}])${lolos(ganti.namaLama.trim())}(?=$|[^\\p{L}])`, 'gu') : null;
  return {
    ...sb,
    karakter: [...new Set(sb.karakter.map((id) => (id === lama ? baru : id)))],
    hook: re && sb.hook ? sb.hook.replace(re, `$1${ganti!.namaBaru}`) : sb.hook,
    adegan: sb.adegan.map((a) => ({
      ...a,
      pembicara: a.pembicara === lama ? baru : a.pembicara,
      karakter: a.karakter.map((k) => (k.id === lama ? {...k, id: baru} : k)),
      narasi: re ? a.narasi.replace(re, `$1${ganti!.namaBaru}`) : a.narasi,
    })),
  };
}

/** Kotak "Ganti tokoh di seluruh video". */
export const GantiTokoh: React.FC<{
  sb: Storyboard;
  desain?: Record<string, DesainKarakter>;
  pustaka: DesainKarakter[];
  awal?: string;
  ubahSb: (fn: (s: Storyboard) => Storyboard) => void;
}> = ({sb, desain = {}, pustaka, awal, ubahSb}) => {
  const diVideo = [...new Set([...sb.karakter, ...sb.adegan.flatMap((a) => a.karakter.map((k) => k.id)), ...sb.adegan.map((a) => a.pembicara).filter((p) => p !== 'narator')])];
  const [lama, setLama] = useState(awal && diVideo.includes(awal) ? awal : diVideo[0] ?? '');
  const [baru, setBaru] = useState('');
  const [namaJuga, setNamaJuga] = useState(true);
  const perId = new Map(pustaka.map((d) => [d.id, d]));
  const nama = (id: string) => desain[id]?.nama ?? perId.get(id)?.nama ?? id;
  const tampil = sb.adegan.filter((a) => a.karakter.some((k) => k.id === lama)).length;
  const bicara = sb.adegan.filter((a) => a.pembicara === lama).length;
  const jalankan = () => {
    if (!lama || !baru || lama === baru) return;
    const namaLama = nama(lama);
    const namaBaru = nama(baru);
    ubahSb((s) => gantiTokohDiVideo(s, lama, baru, namaJuga ? {namaLama, namaBaru} : undefined));
    setLama(baru);
    setBaru('');
  };
  if (!diVideo.length) return null;
  return (
    <details className="kartu ganti-tokoh">
      <summary>🔁 Ganti tokoh di seluruh video</summary>
      <p className="kecil">Pilih tokoh yang ingin diganti, lalu pilih penggantinya dari pustaka (termasuk tokoh Arab kuno & sejarah Islam). Posisi, ekspresi, gerakan & senjata di tiap adegan tetap.</p>
      <div className="dua">
        <div>
          <label>
            Tokoh sekarang
            <select value={lama} onChange={(e) => setLama(e.target.value)}>
              {diVideo.map((id) => (
                <option key={id} value={id}>
                  {nama(id)}
                </option>
              ))}
            </select>
          </label>
          <GambarTokoh id={lama} />
        </div>
        <div>
          <PilihTokoh label="Ganti dengan" nilai={baru} sb={sb} desain={desain} pustaka={pustaka} ubah={setBaru} kosong="— pilih tokoh pengganti —" />
          <GambarTokoh id={baru} />
        </div>
      </div>
      <label className="centang">
        <input type="checkbox" checked={namaJuga} onChange={(e) => setNamaJuga(e.target.checked)} /> Ganti juga namanya di teks narasi & dialog ("{nama(lama)}" → "{baru ? nama(baru) : '…'}")
      </label>
      <p className="kecil">
        Tampil di {tampil} adegan · berbicara di {bicara} adegan.{bicara ? ' Suara adegan yang diucapkannya akan ditandai “generate ulang” bila suaranya berbeda.' : ''}
      </p>
      <button className="tombol" disabled={!baru || baru === lama} onClick={jalankan}>
        Ganti tokoh
      </button>
    </details>
  );
}

export {KELOMPOK_ISLAM};
