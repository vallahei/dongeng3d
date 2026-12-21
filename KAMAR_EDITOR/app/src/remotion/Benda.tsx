// Benda yang bisa dipilih di pratinjau: digeser, diperbesar/diperkecil, atau dihapus satu per satu.
import React, {createContext, useContext} from 'react';
import type {AturBenda} from '../shared/tipe';

export const KonteksAtur = createContext<Record<string, AturBenda>>({});

/** Bungkus satu benda: atribut data-pilih untuk pratinjau + geser/ukuran/hapus dari adegan.atur. (ax, ay) = titik pijak benda. */
export function Benda({kunci, ax, ay, children}: {kunci: string; ax: number; ay: number; children: React.ReactNode}) {
  const atur = useContext(KonteksAtur)[kunci];
  if (atur?.hapus) return null;
  const dx = atur?.dx ?? 0;
  const dy = atur?.dy ?? 0;
  const s = atur?.s ?? 1;
  const tr = dx || dy || s !== 1 ? `translate(${ax + dx} ${ay + dy}) scale(${s}) translate(${-ax} ${-ay})` : undefined;
  return (
    <g data-pilih={`benda:${kunci}`} transform={tr}>
      {children}
    </g>
  );
}

/** Jadikan komponen gambar latar (rumah, pohon, kemah, …) bisa dipilih. Kuncinya dari nama + posisi asalnya, jadi tetap sama setiap frame. */
export function bisaDiatur<P extends object>(nama: string, Komponen: React.FC<P>): React.FC<P> {
  const Bungkus: React.FC<P> = (props) => {
    const q = props as {x?: number; y?: number; y0?: number; s?: number; warna?: string};
    const x = q.x ?? 0;
    const y = q.y ?? q.y0 ?? 0;
    // benda tanpa x/y (digambar di dalam <g translate>) → dibedakan dari ukuran & warnanya
    const kunci = q.x !== undefined ? `${nama}@${Math.round(x)},${Math.round(y)}` : `${nama}#${q.s ?? 1}${q.warna ?? ''}`;
    return (
      <Benda kunci={kunci} ax={x} ay={y}>
        <Komponen {...props} />
      </Benda>
    );
  };
  Bungkus.displayName = `Atur(${nama})`;
  return Bungkus;
}
