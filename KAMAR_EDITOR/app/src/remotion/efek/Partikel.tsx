// Sistem partikel deterministik (debu, api, salju, cahaya, daun, hujan, kunang, energi).
import React from 'react';
import {random} from 'remotion';
import type {Partikel as JenisPartikel} from '../../shared/tipe';

const W = 1080;
const H = 1920;

export const Partikel: React.FC<{jenis: JenisPartikel; t: number; seed: string}> = ({jenis, t, seed}) => {
  if (jenis === 'tidak-ada') return null;
  const jumlah = {debu: 45, api: 60, salju: 90, cahaya: 40, daun: 18, hujan: 140, kunang: 30, energi: 50}[jenis] ?? 40;
  const el: React.ReactNode[] = [];
  for (let i = 0; i < jumlah; i++) {
    const r = (k: string) => random(`${seed}-${jenis}-${i}-${k}`);
    const x0 = r('x') * W;
    const y0 = r('y') * H;
    const v = 0.5 + r('v');
    switch (jenis) {
      case 'debu': {
        const x = (x0 + t * 12 * v + Math.sin(t * 0.8 + i) * 20) % W;
        const y = (y0 - t * 6 * v + H) % H;
        el.push(<circle key={i} cx={x} cy={y} r={1.5 + r('s') * 3} fill="#fff8e0" opacity={0.25 + 0.3 * Math.abs(Math.sin(t + i))} />);
        break;
      }
      case 'api': {
        const umur = (t * 0.45 * v + r('f')) % 1;
        const x = x0 + Math.sin(t * 3 + i) * 30 * umur;
        const y = H + 40 - umur * H * 0.9;
        el.push(<circle key={i} cx={x} cy={y} r={(2 + r('s') * 5) * (1 - umur * 0.6)} fill={umur < 0.4 ? '#ffe28a' : '#ff7a2f'} opacity={(1 - umur) * 0.9} style={{filter: 'blur(0.6px)'}} />);
        break;
      }
      case 'salju': {
        const y = (y0 + t * 90 * v) % (H + 40);
        const x = x0 + Math.sin(t * 1.2 + i) * 30;
        el.push(<circle key={i} cx={x} cy={y} r={2 + r('s') * 5} fill="#ffffff" opacity={0.85} />);
        break;
      }
      case 'cahaya': {
        const umur = (t * 0.12 * v + r('f')) % 1;
        const x = x0 + Math.sin(t * 0.9 + i) * 40;
        const y = H * 1.05 - umur * H * 1.1;
        const s = 4 + r('s') * 10;
        el.push(
          <g key={i} opacity={Math.sin(umur * Math.PI) * 0.85}>
            <circle cx={x} cy={y} r={s * 3} fill="#ffd36b" opacity={0.18} />
            <circle cx={x} cy={y} r={s} fill="#fff1b8" />
          </g>,
        );
        break;
      }
      case 'daun': {
        const y = (y0 + t * 70 * v) % (H + 80) - 40;
        const x = x0 + Math.sin(t * 1.5 + i) * 80;
        const rot = t * 120 * v + i * 40;
        el.push(<path key={i} d="M 0 -14 Q 12 0 0 14 Q -12 0 0 -14 Z" fill={i % 2 ? '#7fb24a' : '#c9a23a'} stroke="#1d1424" strokeWidth={2} transform={`translate(${x} ${y}) rotate(${rot}) scale(${1 + r('s')})`} />);
        break;
      }
      case 'hujan': {
        const y = (y0 + t * 1800 * v) % (H + 100) - 50;
        const x = (x0 + t * 200 * v) % W;
        el.push(<line key={i} x1={x} y1={y} x2={x - 10} y2={y - 50} stroke="#cfe4ff" strokeWidth={2.5} opacity={0.5} />);
        break;
      }
      case 'kunang': {
        const x = x0 + Math.sin(t * 0.7 * v + i) * 60;
        const y = y0 * 0.7 + 500 + Math.cos(t * 0.5 * v + i * 2) * 50;
        const nyala = Math.max(0, Math.sin(t * 2.2 * v + i * 1.7));
        el.push(
          <g key={i} opacity={nyala}>
            <circle cx={x} cy={y} r={16} fill="#d8ff7a" opacity={0.25} />
            <circle cx={x} cy={y} r={4} fill="#f4ffc2" />
          </g>,
        );
        break;
      }
      case 'energi': {
        const umur = (t * 0.5 * v + r('f')) % 1;
        const sudut = r('a') * Math.PI * 2 + t * 0.8;
        const jarak = (1 - umur) * 700;
        const cx = W / 2 + Math.cos(sudut) * jarak;
        const cy = H * 0.5 + Math.sin(sudut) * jarak * 1.2;
        const ex = W / 2 + Math.cos(sudut) * (jarak + 60);
        const ey = H * 0.5 + Math.sin(sudut) * (jarak + 60) * 1.2;
        el.push(<line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke="#8ff3ff" strokeWidth={4} strokeLinecap="round" opacity={Math.sin(umur * Math.PI) * 0.8} />);
        break;
      }
    }
  }
  return <g>{el}</g>;
};
