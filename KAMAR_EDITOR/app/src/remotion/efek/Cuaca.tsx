// Lapisan depan cuaca: hujan, gerimis, badai (hujan miring + kilat), kabut, dan silau terik.
// Langit (awan kelabu, petir di langit) digambar oleh Latar lewat paletCuaca.
import React from 'react';
import type {Cuaca as JenisCuaca, JenisLatar} from '../../shared/tipe';
import {W, H, kilatPetir} from '../latar/Latar';

function acak(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DALAM_RUANGAN: JenisLatar[] = ['rumah', 'gua', 'masjid-dalam'];

export const LapisanCuaca: React.FC<{cuaca?: JenisCuaca; latar: JenisLatar; t: number}> = ({cuaca = 'cerah', latar, t}) => {
  const dalam = DALAM_RUANGAN.includes(latar);
  const el: React.ReactNode[] = [];

  if (cuaca === 'gerimis' || cuaca === 'hujan' || cuaca === 'badai') {
    const n = cuaca === 'gerimis' ? 70 : cuaca === 'hujan' ? 190 : 260;
    const miring = cuaca === 'badai' ? 0.38 : cuaca === 'hujan' ? 0.14 : 0.06;
    const panjang = cuaca === 'gerimis' ? 34 : 70;
    const r = acak(17);
    if (!dalam) {
      for (let i = 0; i < n; i++) {
        const x0 = r() * (W + 600) - 300;
        const v = 1500 + r() * 900;
        const y = ((r() * H + t * v) % (H + 200)) - 100;
        const x = x0 + y * miring;
        el.push(<line key={`h${i}`} x1={x} y1={y} x2={x - panjang * miring} y2={y - panjang} stroke="#d8e6ff" strokeWidth={cuaca === 'gerimis' ? 2 : 3} opacity={0.55} strokeLinecap="round" />);
      }
      // percikan di tanah
      const m = cuaca === 'gerimis' ? 10 : 34;
      for (let i = 0; i < m; i++) {
        const x = r() * W;
        const y = 1520 + r() * 380;
        const f = (t * (2 + r() * 2) + r()) % 1;
        el.push(<ellipse key={`p${i}`} cx={x} cy={y} rx={6 + f * 26} ry={2 + f * 7} fill="none" stroke="#e6efff" strokeWidth={2.5} opacity={(1 - f) * 0.7} />);
      }
      el.push(<rect key="redup" x={0} y={0} width={W} height={H} fill="#5a6a80" opacity={cuaca === 'gerimis' ? 0.06 : 0.12} />);
    } else {
      // dari dalam ruangan: hanya bayangan hujan samar
      el.push(<rect key="redup" x={0} y={0} width={W} height={H} fill="#2a3448" opacity={0.12} />);
    }
  }

  if (cuaca === 'badai') {
    const k = kilatPetir(t);
    if (k > 0) el.push(<rect key="kilat" x={0} y={0} width={W} height={H} fill="#eef4ff" opacity={k * (dalam ? 0.25 : 0.45)} />);
  }

  if (cuaca === 'kabut') {
    const r = acak(29);
    for (let i = 0; i < 7; i++) {
      const y = 900 + i * 160 + r() * 60;
      const x = ((r() * 600 + t * (12 + i * 4)) % 1200) - 600;
      el.push(<ellipse key={`k${i}`} cx={x + 540} cy={y} rx={900} ry={130} fill="#eef1f4" opacity={0.2} />);
    }
    el.push(<rect key="kabut" x={0} y={0} width={W} height={H} fill="#e6eaee" opacity={0.12} />);
  }

  if (cuaca === 'terik' && !dalam) {
    el.push(
      <g key="terik">
        <defs>
          <linearGradient id="silau-terik" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6c0" stopOpacity={0.4} />
            <stop offset="0.45" stopColor="#ffe9a0" stopOpacity={0.08} />
            <stop offset="1" stopColor="#ffb050" stopOpacity={0.1} />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={W} height={H} fill="url(#silau-terik)" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M ${-100 + i * 10} ${1480 + i * 40} Q ${270 + Math.sin(t * 3 + i) * 20} ${1470 + i * 40} 540 ${1480 + i * 40} T ${W + 100} ${1480 + i * 40}`} stroke="#fff8e0" strokeWidth={6} fill="none" opacity={0.18} />
        ))}
      </g>,
    );
  }
  return el.length ? <g>{el}</g> : null;
};
