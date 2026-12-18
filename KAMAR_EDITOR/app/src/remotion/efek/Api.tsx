// Nyala api unggun (dipakai properti & latar).
import React from 'react';
import {GARIS} from '../warna';
import {Pendar} from './Pendar';

export function Api({t, s = 1, seed = 0}: {t: number; s?: number; seed?: number}) {
  const f = (k: number) => Math.sin(t * (9 + k) + seed + k) * 0.12 + 1;
  return (
    <g transform={`scale(${s})`}>
      <Pendar cx={0} cy={-70} rx={230} ry={240} warna="#ff9d3b" op={0.55 + 0.12 * Math.sin(t * 7)} />
      <path d={`M -60 0 Q -80 ${-90 * f(1)} -20 ${-180 * f(2)} Q -10 ${-110 * f(3)} 10 ${-120 * f(1)} Q 30 ${-200 * f(4)} 60 ${-100 * f(2)} Q 80 ${-40 * f(3)} 60 0 Z`} fill="#ff6a2a" stroke={GARIS} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M -34 0 Q -44 ${-60 * f(2)} -6 ${-120 * f(3)} Q 4 ${-70 * f(1)} 20 ${-80 * f(4)} Q 40 ${-40 * f(2)} 34 0 Z`} fill="#ffc63d" />
      <path d={`M -14 0 Q -18 ${-30 * f(3)} 0 ${-60 * f(1)} Q 14 ${-30 * f(2)} 14 0 Z`} fill="#fff3b0" />
    </g>
  );
}
