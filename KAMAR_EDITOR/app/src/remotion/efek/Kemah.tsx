// Kemah / tenda (dipakai latar perkemahan, latar kemah gurun, dan sebagai properti panggung).
// Koordinat: alas di y=0, tengah di x=0.
import React from 'react';
import {GARIS, nada} from '../warna';
import {Pendar} from './Pendar';

/** Tenda kanvas segitiga (gaya pramuka/pengembara), pintu tersingkap. */
export function KemahKanvas({warna = '#d9822b', malam = false, s = 1}: {warna?: string; malam?: boolean; s?: number}) {
  const gelap = nada(warna, -0.22);
  const dalam = malam ? '#ffc861' : '#2a1d16';
  return (
    <g transform={`scale(${s})`}>
      {/* tali & pasak */}
      <path d="M 0 -262 L -270 0 M 0 -262 L 270 0 M 150 -252 L 300 -6" stroke="#6b5a44" strokeWidth={3} fill="none" />
      {[-270, 270, 300].map((x) => (
        <rect key={x} x={x - 4} y={-14} width={8} height={16} fill="#4a3626" />
      ))}
      {/* sisi samping (kedalaman) */}
      <path d="M 0 -262 L 150 -252 L 250 0 L 180 0 Z" fill={gelap} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      {/* muka tenda */}
      <path d="M -180 0 L 0 -262 L 180 0 Z" fill={warna} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      {/* bagian dalam */}
      <path d="M -66 0 L 0 -176 L 66 0 Z" fill={dalam} />
      {malam ? <Pendar cx={0} cy={-50} rx={190} ry={140} warna="#ffcf6b" op={0.7} /> : null}
      {/* daun pintu tersingkap & diikat */}
      <path d="M -66 0 L 0 -176 L -24 -70 L -112 0 Z" fill={nada(warna, 0.12)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 66 0 L 0 -176 L 24 -70 L 112 0 Z" fill={nada(warna, 0.06)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M -34 -78 l -14 10 M 34 -78 l 14 10" stroke="#5a3a24" strokeWidth={5} strokeLinecap="round" />
      {/* ujung tiang */}
      <path d="M 0 -262 L 0 -290" stroke="#5a3a24" strokeWidth={7} strokeLinecap="round" />
      <path d="M -90 -131 L -128 -76 M 90 -131 L 128 -76" stroke={gelap} strokeWidth={3} opacity={0.6} />
    </g>
  );
}

/** Kemah bulu kambing hitam khas Badui: panjang, rendah, muka terbuka berlantai permadani. */
export function KemahBadui({malam = false, s = 1, t = 0}: {malam?: boolean; s?: number; t?: number}) {
  const kain = '#2c2420';
  const garis = '#4a3c32';
  const goyang = Math.sin(t * 1.3) * 3;
  return (
    <g transform={`scale(${s})`}>
      {/* tali penegang */}
      <path d="M -300 -150 L -390 0 M 300 -150 L 390 0 M -100 -196 L -160 0 M 100 -196 L 160 0" stroke="#7a6248" strokeWidth={3} />
      {/* ruang dalam (teduh) */}
      <path d="M -300 -150 L -300 0 L 300 0 L 300 -150 Z" fill={malam ? '#5a3a1e' : '#1e1612'} />
      {malam ? <Pendar cx={0} cy={-60} rx={300} ry={130} warna="#ffb84d" op={0.65} /> : null}
      {/* dinding belakang bergaris */}
      {Array.from({length: 6}).map((_, i) => (
        <rect key={i} x={-300} y={-150 + i * 22} width={600} height={6} fill={malam ? '#7a5030' : '#2e2420'} opacity={0.8} />
      ))}
      {/* tiang */}
      {[-300, -100, 100, 300].map((x) => (
        <rect key={x} x={x - 6} y={x === -300 || x === 300 ? -150 : -196} width={12} height={x === -300 || x === 300 ? 150 : 196} fill="#6b4a2e" stroke={GARIS} strokeWidth={3} />
      ))}
      {/* permadani & bantal */}
      <path d="M -270 0 L -240 -40 L 240 -40 L 270 0 Z" fill="#8a1f24" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M -230 -8 L 230 -8 M -215 -30 L 215 -30" stroke="#e0b048" strokeWidth={4} strokeDasharray="14 10" />
      {[-200, 180].map((x, i) => (
        <rect key={x} x={x} y={-78} width={70} height={44} rx={16} fill={i ? '#2d5a6a' : '#c07a2a'} stroke={GARIS} strokeWidth={4} />
      ))}
      {/* atap kain hitam (melengkung di antara tiang) */}
      <path
        d={`M -330 -136 Q -310 -168 -300 -158 Q -200 -${170 + goyang} -100 -206 Q 0 -${178 + goyang} 100 -206 Q 200 -${170 + goyang} 300 -158 Q 310 -168 330 -136 L 320 -118 Q 200 -${132 + goyang} 100 -150 Q 0 -${136 + goyang} -100 -150 Q -200 -${132 + goyang} -320 -118 Z`}
        fill={kain}
        stroke={GARIS}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {/* rumbai muka */}
      <path d={`M -320 -118 Q -200 -${132 + goyang} -100 -150 Q 0 -${136 + goyang} 100 -150 Q 200 -${132 + goyang} 320 -118`} stroke="#c9a45a" strokeWidth={5} fill="none" strokeDasharray="6 12" />
      <path d="M -330 -136 L 330 -136" stroke={garis} strokeWidth={3} opacity={0.5} />
      {/* dinding samping tersingkap */}
      <path d="M -300 -150 L -330 -136 L -352 0 L -300 0 Z" fill={nada(kain, 0.08)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d="M 300 -150 L 330 -136 L 352 0 L 300 0 Z" fill={nada(kain, 0.08)} stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

/** Lingkar batu api unggun (apinya digambar terpisah). */
export function LingkarBatu({s = 1}: {s?: number}) {
  return (
    <g transform={`scale(${s})`}>
      <ellipse cx={0} cy={4} rx={130} ry={30} fill="#2a2018" opacity={0.55} />
      {Array.from({length: 9}).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const x = Math.cos(a) * 112;
        const y = Math.sin(a) * 24;
        return <ellipse key={i} cx={x} cy={y} rx={26} ry={16} fill={['#8a8478', '#7a7468', '#9a9488'][i % 3]} stroke={GARIS} strokeWidth={3} />;
      })}
    </g>
  );
}

/** Batang kayu untuk duduk. */
export function BatangDuduk({s = 1}: {s?: number}) {
  return (
    <g transform={`scale(${s})`}>
      <rect x={-110} y={-36} width={220} height={36} rx={18} fill="#7a5232" stroke={GARIS} strokeWidth={4} />
      <ellipse cx={110} cy={-18} rx={12} ry={18} fill="#c8a070" stroke={GARIS} strokeWidth={3} />
      <path d="M -80 -24 l 40 4 M 0 -14 l 50 -4" stroke="#5a3a20" strokeWidth={3} />
    </g>
  );
}
