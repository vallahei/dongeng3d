// Tokoh berwujud burung (hudhud, merpati, gagak, elang, nuri).
// Sumbu lokal sama dengan tokoh manusia: kaki di (0,0), menghadap kanan (dicerminkan oleh pemanggil).
// Aksi 'terbang' (juga berjalan/berlari/melompat/dilontarkan) = terbang mengepak; selain itu bertengger.
// Benda yang "dipegang" dibawa di ujung paruh (surat, ranting, bunga, kurma, cincin, …).
import React from 'react';
import type {Aksi, DesainKarakter, Ekspresi, JenisBurung} from '../../shared/tipe';
import {GARIS, nada} from '../warna';
import {Alat, BARANG_KECIL, BarangKecil} from '../efek/Alat';

interface Palet {
  badan: string;
  perut: string;
  kepala: string;
  sayap: string;
  belang?: string;
  paruh: string;
  panjangParuh: number;
  bengkok?: boolean;
  jambul?: {warna: string; ujung: string};
  kaki: string;
}

export const PALET_BURUNG: Record<JenisBurung, Palet> = {
  hudhud: {badan: '#d98a4a', perut: '#ecb67f', kepala: '#e0924f', sayap: '#24201d', belang: '#f6f0e4', paruh: '#2e2622', panjangParuh: 92, jambul: {warna: '#e39a55', ujung: '#1d1a18'}, kaki: '#7d6b5c'},
  merpati: {badan: '#b9bdc9', perut: '#e4e6ee', kepala: '#9aa0b4', sayap: '#a3a8b8', belang: '#4d5160', paruh: '#5e4b47', panjangParuh: 26, kaki: '#c85a5a'},
  gagak: {badan: '#2b2b33', perut: '#3a3a44', kepala: '#26262d', sayap: '#1c1c23', paruh: '#33333b', panjangParuh: 46, kaki: '#2a2a2a'},
  elang: {badan: '#7a4f2e', perut: '#8e6240', kepala: '#f2eee4', sayap: '#5b3a22', belang: '#3e2716', paruh: '#f2c14e', panjangParuh: 40, bengkok: true, kaki: '#e9b844'},
  nuri: {badan: '#38a842', perut: '#7fd06b', kepala: '#e53935', sayap: '#1e7fd6', belang: '#fdd835', paruh: '#f3ecd8', panjangParuh: 34, bengkok: true, kaki: '#7d7d7d'},
};

const TERBANG: Aksi[] = ['terbang', 'berjalan', 'berlari', 'melompat', 'dilontarkan', 'jatuh'];

/** Benda di paruh: barang kecil (surat, ranting, …) digambar utuh; alat lain diperkecil. */
const BarangParuh: React.FC<{id: string; t: number}> = ({id, t}) =>
  BARANG_KECIL.has(id) || id === 'map' ? (
    <BarangKecil id={id === 'map' ? 'surat' : id} t={t} />
  ) : (
    <g transform="scale(0.38)">
      <Alat id={id} t={t} />
    </g>
  );

export const Burung: React.FC<{d: DesainKarakter; ekspresi: Ekspresi; aksi: Aksi; t: number; mulut: number; bawa?: string; garis?: number; seed?: number}> = ({d, ekspresi, aksi, t, mulut, bawa, garis = 5, seed = 1}) => {
  const P = PALET_BURUNG[d.jenisBurung ?? 'hudhud'] ?? PALET_BURUNG.hudhud;
  const g = garis;
  const terbang = TERBANG.includes(aksi);
  const fase = seed * 0.9;
  // kepakan sayap: cepat saat terbang, sesekali saat bertengger
  const kepak = terbang ? Math.sin(t * 13 + fase) : aksi === 'terkejut' ? Math.sin(t * 20) * 0.6 : 0;
  const naik = terbang ? -300 + Math.sin(t * 3 + fase) * 22 - kepak * 8 : aksi === 'melompat' ? -Math.abs(Math.sin(t * 5)) * 40 : 0;
  const condong = terbang ? 14 + Math.sin(t * 2 + fase) * 3 : 0; // badan mendatar saat terbang
  // kepala: mematuk kecil / menoleh saat bertengger, menunduk saat sedih
  const angguk = terbang ? 0 : ekspresi === 'sedih' ? 16 : Math.sin(t * 1.7 + fase) * 4 + (mulut > 0.1 ? Math.sin(t * 9) * 3 : 0);
  const periode = 3.1 + (seed % 5) * 0.23;
  const u = (t + seed * 0.77) % periode;
  const kedip = ekspresi === 'terkejut' ? 1 : u < 0.06 ? 1 - u / 0.06 : u < 0.13 ? (u - 0.06) / 0.07 : 1;
  const jambulTegak = ekspresi === 'terkejut' || ekspresi === 'marah' || mulut > 0.25 ? 1 : 0.35 + Math.max(0, Math.sin(t * 0.8 + fase)) * 0.25;
  const buka = Math.min(1, mulut) * 16 + (ekspresi === 'terkejut' ? 8 : 0);
  const pjg = P.panjangParuh;

  const sayap = (depan: boolean) => {
    // sayap berpangkal di bahu (10,-150); terbang = terbentang mengepak, bertengger = terlipat di badan
    const sudut = terbang ? (depan ? -1 : -0.6) * (35 + kepak * 60) : -8;
    const warna = depan ? P.sayap : nada(P.sayap, -0.25);
    if (!terbang) {
      return (
        <g transform="translate(-6 -128)">
          <path d="M 40 -22 Q -40 -34 -92 12 Q -30 40 40 18 Z" fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {P.belang ? [0, 1, 2].map((i) => <path key={i} d={`M ${18 - i * 30} -18 Q ${4 - i * 30} 2 ${18 - i * 30} 22`} stroke={P.belang} strokeWidth={8} fill="none" />) : null}
        </g>
      );
    }
    return (
      <g transform={`translate(10 -150) rotate(${sudut}) scale(1 ${depan ? 1 : 0.85})`}>
        <path d="M 0 -10 Q -60 -150 -150 -170 Q -170 -120 -120 -70 Q -80 -30 -10 22 Z" fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        {P.belang
          ? [0, 1, 2, 3].map((i) => (
              <path key={i} d={`M ${-30 - i * 28} ${-44 - i * 26} L ${-8 - i * 30} ${-4 - i * 20}`} stroke={P.belang} strokeWidth={10} strokeLinecap="round" />
            ))
          : null}
        {/* bulu primer */}
        {[0, 1, 2].map((i) => (
          <path key={`b${i}`} d={`M ${-120 - i * 10} ${-150 + i * 26} q -28 6 -40 ${-12 + i * 8}`} stroke={GARIS} strokeWidth={3} fill="none" opacity={0.5} />
        ))}
      </g>
    );
  };

  return (
    <g>
      {/* bayangan di tanah (mengecil saat terbang) */}
      <ellipse cx={0} cy={4} rx={terbang ? 40 : 70} ry={terbang ? 8 : 14} fill="#000" opacity={terbang ? 0.08 : 0.18} />
      <g transform={`translate(0 ${naik}) rotate(${condong} 0 -130)`}>
        {terbang ? sayap(false) : null}
        {/* ekor */}
        <path
          d={terbang ? 'M -60 -112 L -170 -92 L -176 -126 L -150 -136 Z' : 'M -60 -100 L -150 -40 L -170 -66 L -140 -88 Z'}
          fill={P.sayap}
          stroke={GARIS}
          strokeWidth={g}
          strokeLinejoin="round"
        />
        {P.belang && terbang ? <path d="M -150 -94 L -158 -128" stroke={P.belang} strokeWidth={8} /> : null}
        {/* kaki */}
        {terbang ? (
          <path d="M -20 -84 L -54 -64 M 6 -86 L -30 -60" stroke={P.kaki} strokeWidth={7} strokeLinecap="round" />
        ) : (
          <g stroke={P.kaki} strokeWidth={8} strokeLinecap="round" fill="none">
            <path d="M -16 -80 L -22 -4 M -36 0 L -4 0" />
            <path d="M 16 -80 L 18 -4 M 2 0 L 34 0" />
          </g>
        )}
        {/* badan */}
        <ellipse cx={-4} cy={-130} rx={74} ry={56} fill={P.badan} stroke={GARIS} strokeWidth={g} />
        <ellipse cx={14} cy={-112} rx={44} ry={32} fill={P.perut} />
        {sayap(true)}
        {/* kepala */}
        <g transform={`translate(58 -192) rotate(${angguk})`}>
          {P.jambul ? (
            <g transform={`rotate(${-30 + (1 - jambulTegak) * 40})`}>
              {[-50, -30, -10, 10, 30].map((a, i) => (
                <g key={a} transform={`rotate(${a - 20})`}>
                  <path d={`M 0 -20 Q -10 ${-70 - jambulTegak * 26 + (i % 2) * 8} 0 ${-84 - jambulTegak * 30 + (i % 2) * 8} Q 10 ${-70 - jambulTegak * 26} 0 -20 Z`} fill={P.jambul!.warna} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
                  <path d={`M -4 ${-72 - jambulTegak * 26 + (i % 2) * 8} Q 0 ${-90 - jambulTegak * 30 + (i % 2) * 8} 4 ${-72 - jambulTegak * 26 + (i % 2) * 8}`} fill={P.jambul!.ujung} stroke={P.jambul!.ujung} strokeWidth={6} />
                </g>
              ))}
            </g>
          ) : null}
          <circle r={44} fill={P.kepala} stroke={GARIS} strokeWidth={g} />
          {/* paruh: atas & bawah (bawah membuka saat bicara) */}
          <g transform="translate(34 4)">
            <g transform={`rotate(${buka})`}>
              <path
                d={P.bengkok ? `M 0 4 L ${pjg * 0.75} 6 Q ${pjg} 14 ${pjg * 0.8} 26 L 0 18 Z` : `M 0 6 Q ${pjg * 0.6} 14 ${pjg} 26 Q ${pjg * 0.55} 22 0 18 Z`}
                fill={nada(P.paruh, -0.1)}
                stroke={GARIS}
                strokeWidth={4}
                strokeLinejoin="round"
              />
            </g>
            <path
              d={P.bengkok ? `M 0 -14 Q ${pjg * 0.7} -22 ${pjg} 4 Q ${pjg * 0.9} 22 ${pjg * 0.78} 12 Q ${pjg * 0.5} 4 0 8 Z` : `M 0 -10 Q ${pjg * 0.6} -6 ${pjg} 22 Q ${pjg * 0.55} 6 0 8 Z`}
              fill={P.paruh}
              stroke={GARIS}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {/* benda yang dibawa di ujung paruh */}
            {bawa && bawa !== 'tidak' ? (
              <g transform={`translate(${pjg * (P.bengkok ? 0.85 : 0.92)} ${P.bengkok ? 18 : 20})`}>
                <BarangParuh id={bawa} t={t} />
              </g>
            ) : null}
          </g>
          {/* mata */}
          <g transform={`translate(12 -8) scale(1 ${Math.max(0.08, kedip)})`}>
            <circle r={ekspresi === 'terkejut' ? 16 : 13} fill="#fff" stroke={GARIS} strokeWidth={3} />
            <circle cx={3} r={ekspresi === 'terkejut' ? 6 : 8} fill="#1b1512" />
            <circle cx={6} cy={-4} r={3} fill="#fff" />
          </g>
          {ekspresi === 'marah' ? <path d="M -4 -30 L 30 -18" stroke={GARIS} strokeWidth={5} strokeLinecap="round" /> : null}
          {ekspresi === 'sedih' ? <path d="M -2 -20 L 28 -28" stroke={GARIS} strokeWidth={4} strokeLinecap="round" /> : null}
          {ekspresi === 'senang' ? <circle cx={-6} cy={14} r={9} fill="#ff8a80" opacity={0.45} /> : null}
        </g>
      </g>
    </g>
  );
};
