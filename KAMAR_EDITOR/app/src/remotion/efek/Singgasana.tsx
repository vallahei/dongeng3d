// Perabot kerajaan: singgasana berukir emas, payung kebesaran (songsong), kipas bulu merak,
// dan lapak pedagang. Satuan = satuan tubuh karakter (kaki di y=0, kepala ±y=-420 saat duduk).
import React from 'react';
import {GARIS, nada} from '../warna';

const EMAS = '#e0b245';
const EMAS_GELAP = '#a8781f';

function Permata({x, y, r = 9, warna = '#d6324a'}: {x: number; y: number; r?: number; warna?: string}) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={warna} stroke={GARIS} strokeWidth={3} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.3} fill="#fff" opacity={0.7} />
    </g>
  );
}

/** Payung kebesaran bersusun (songsong agung). */
export function PayungKebesaran({x = 0, tinggi = 640, t = 0, warna = EMAS}: {x?: number; tinggi?: number; t?: number; warna?: string}) {
  const goyang = Math.sin(t * 1.3) * 1.5;
  return (
    <g transform={`translate(${x} 0) rotate(${goyang} 0 0)`}>
      <rect x={-7} y={-tinggi} width={14} height={tinggi} fill={EMAS_GELAP} stroke={GARIS} strokeWidth={4} />
      {[0, 1, 2].map((i) => {
        const y = -tinggi + i * 46;
        const r = 120 + i * 34;
        return (
          <g key={i}>
            <path d={`M ${-r} ${y + 30} Q 0 ${y - 70} ${r} ${y + 30} Z`} fill={i === 1 ? '#c0392b' : warna} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
            {Array.from({length: 9}).map((_, k) => (
              <path key={k} d={`M ${-r + (k * 2 * r) / 8} ${y + 30} l 0 ${16 + (k % 2) * 6}`} stroke={i === 1 ? EMAS : '#c0392b'} strokeWidth={5} strokeLinecap="round" />
            ))}
          </g>
        );
      })}
      <circle cx={0} cy={-tinggi - 34} r={16} fill={EMAS} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Kipas bulu merak bertangkai panjang (lar / tunggul) di kiri-kanan singgasana. */
export function KipasBulu({x, t = 0, balik = 1}: {x: number; t?: number; balik?: number}) {
  const ayun = Math.sin(t * 1.6 + x) * 3;
  return (
    <g transform={`translate(${x} 0) rotate(${ayun * balik} 0 0)`}>
      <rect x={-6} y={-560} width={12} height={560} fill={EMAS_GELAP} stroke={GARIS} strokeWidth={4} />
      {Array.from({length: 9}).map((_, i) => {
        const a = -70 + i * 17.5;
        return (
          <g key={i} transform={`translate(0 -560) rotate(${a})`}>
            <path d="M 0 0 Q -22 -90 0 -150 Q 22 -90 0 0 Z" fill="#1f6b5a" stroke={GARIS} strokeWidth={3} />
            <ellipse cx={0} cy={-120} rx={13} ry={17} fill="#2d7fb0" stroke={GARIS} strokeWidth={2.5} />
            <circle cx={0} cy={-118} r={6} fill={EMAS} />
          </g>
        );
      })}
      <circle cx={0} cy={-560} r={18} fill={EMAS} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Singgasana. megah = lengkap dengan payung kebesaran, kipas bulu & karpet merah. */
export function Singgasana({t = 0, megah = true, warna = '#8e1f2f', arab = false}: {t?: number; megah?: boolean; warna?: string; arab?: boolean}) {
  const kilau = 0.35 + 0.25 * Math.sin(t * 2.2);
  return (
    <g>
      {megah ? (
        <g>
          {/* karpet merah menjulur ke depan */}
          <path d="M -170 46 L 170 46 L 330 900 L -330 900 Z" fill="#9b1c24" stroke={GARIS} strokeWidth={5} />
          <path d="M -140 46 L -280 900 M 140 46 L 280 900" stroke={EMAS} strokeWidth={10} />
          {arab ? (
            // singgasana raja Arab: tirai beludru di belakang, tanpa payung & kipas Nusantara
            <path d={`M -230 -640 Q 0 -700 230 -640 L 250 0 L -250 0 Z`} fill="#5a1424" stroke={GARIS} strokeWidth={5} />
          ) : (
            <g>
              <PayungKebesaran x={-40} tinggi={660} t={t} />
              <KipasBulu x={-250} t={t} balik={-1} />
              <KipasBulu x={250} t={t} />
            </g>
          )}
        </g>
      ) : null}
      {/* undakan */}
      <rect x={-300} y={22} width={600} height={30} rx={6} fill="#cfc4ad" stroke={GARIS} strokeWidth={5} />
      <rect x={-250} y={-2} width={500} height={28} rx={6} fill="#e3d9c2" stroke={GARIS} strokeWidth={5} />
      <path d="M -300 37 L 300 37" stroke={nada('#cfc4ad', -0.2)} strokeWidth={4} />
      {/* sandaran berukir */}
      <path
        d="M -160 -60 L -165 -400 Q -170 -470 -100 -478 Q -60 -540 0 -548 Q 60 -540 100 -478 Q 170 -470 165 -400 L 160 -60 Z"
        fill={EMAS}
        stroke={GARIS}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d="M -120 -80 L -124 -390 Q -120 -440 -70 -444 Q -40 -494 0 -500 Q 40 -494 70 -444 Q 120 -440 124 -390 L 120 -80 Z" fill={warna} stroke={EMAS_GELAP} strokeWidth={6} />
      <path d="M -90 -110 L -92 -380 Q -60 -420 0 -460 Q 60 -420 92 -380 L 90 -110 Z" fill={nada(warna, 0.12)} opacity={0.6} />
      {/* ukiran sulur */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M ${s * 140} -100 Q ${s * 150} -200 ${s * 138} -300 Q ${s * 128} -360 ${s * 150} -420`} fill="none" stroke={EMAS_GELAP} strokeWidth={6} strokeLinecap="round" />
          {[-150, -230, -310, -390].map((y) => (
            <circle key={y} cx={s * 142} cy={y} r={8} fill={nada(EMAS, 0.2)} stroke={EMAS_GELAP} strokeWidth={3} />
          ))}
        </g>
      ))}
      {/* mahkota sandaran */}
      <path d="M -60 -540 L -40 -600 L -14 -560 L 0 -620 L 14 -560 L 40 -600 L 60 -540 Z" fill={EMAS} stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      <Permata x={0} y={-500} r={16} />
      <Permata x={-40} y={-586} r={7} warna="#2d7fb0" />
      <Permata x={40} y={-586} r={7} warna="#2d7fb0" />
      <ellipse cx={-30} cy={-470} rx={40} ry={10} fill="#fff" opacity={kilau * 0.5} transform="rotate(-20 -30 -470)" />
      {/* sandaran tangan */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={s > 0 ? 150 : -190} y={-200} width={40} height={150} rx={10} fill={EMAS} stroke={GARIS} strokeWidth={5} />
          <ellipse cx={s * 170} cy={-204} rx={34} ry={22} fill={EMAS} stroke={GARIS} strokeWidth={5} />
          <circle cx={s * 170} cy={-204} r={10} fill={EMAS_GELAP} />
        </g>
      ))}
      {/* dudukan & bantal */}
      <rect x={-180} y={-66} width={360} height={46} rx={8} fill={EMAS} stroke={GARIS} strokeWidth={6} />
      <path d="M -180 -43 L 180 -43" stroke={EMAS_GELAP} strokeWidth={4} />
      <Permata x={0} y={-43} r={10} />
      <Permata x={-110} y={-43} r={7} warna="#2d7fb0" />
      <Permata x={110} y={-43} r={7} warna="#2d7fb0" />
      <path d="M -168 -66 Q -170 -96 -120 -94 L 120 -94 Q 170 -96 168 -66 Z" fill={warna} stroke={GARIS} strokeWidth={5} />
      {/* kaki singa */}
      {[-150, 150].map((x) => (
        <path key={x} d={`M ${x - 22} -20 L ${x - 18} -4 Q ${x - 30} 0 ${x - 26} 2 L ${x + 26} 2 Q ${x + 30} 0 ${x + 18} -4 L ${x + 22} -20 Z`} fill={EMAS_GELAP} stroke={GARIS} strokeWidth={4} />
      ))}
    </g>
  );
}

/** Kursi kayu sederhana (rumah/balai). */
export function Kursi() {
  const kayu = '#7a4a2a';
  return (
    <g>
      <rect x={-120} y={-330} width={26} height={330} rx={6} fill={kayu} stroke={GARIS} strokeWidth={5} />
      <rect x={-120} y={-330} width={60} height={22} rx={6} fill={nada(kayu, 0.1)} stroke={GARIS} strokeWidth={4} />
      <rect x={-130} y={-70} width={260} height={24} rx={6} fill={nada(kayu, 0.12)} stroke={GARIS} strokeWidth={5} />
      <rect x={100} y={-50} width={22} height={50} fill={kayu} stroke={GARIS} strokeWidth={4} />
      <rect x={-116} y={-50} width={22} height={50} fill={kayu} stroke={GARIS} strokeWidth={4} />
    </g>
  );
}

/** Lapak pedagang dengan atap kain dan dagangan. */
export function LapakDagang({t = 0}: {t?: number}) {
  const kain = Math.sin(t * 2) * 4;
  const dagangan = ['#e8572a', '#f2c14e', '#7cb342', '#c0392b', '#f0a35e', '#8e44ad'];
  return (
    <g>
      <rect x={-210} y={-330} width={14} height={330} fill="#6b4a2e" stroke={GARIS} strokeWidth={4} />
      <rect x={196} y={-330} width={14} height={330} fill="#6b4a2e" stroke={GARIS} strokeWidth={4} />
      <path d={`M -250 -330 L 250 -330 L 230 ${-270 + kain} Q 0 ${-250 + kain} -230 ${-270 + kain} Z`} fill="#d6324a" stroke={GARIS} strokeWidth={5} strokeLinejoin="round" />
      {[-170, -85, 0, 85, 170].map((x) => (
        <path key={x} d={`M ${x - 30} -330 L ${x + 30} -330 L ${x + 26} ${-262 + kain} L ${x - 26} ${-262 + kain} Z`} fill="#f3efe4" opacity={0.85} />
      ))}
      <rect x={-200} y={-120} width={400} height={120} fill="#8a5a3a" stroke={GARIS} strokeWidth={5} />
      <rect x={-210} y={-132} width={420} height={18} fill="#a8724a" stroke={GARIS} strokeWidth={4} />
      {dagangan.map((w, i) => (
        <g key={i}>
          <ellipse cx={-160 + i * 64} cy={-140} rx={30} ry={12} fill="#c9a45a" stroke={GARIS} strokeWidth={3} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={-172 + i * 64 + k * 12} cy={-154 - (k === 1 ? 10 : 0)} r={11} fill={w} stroke={GARIS} strokeWidth={2.5} />
          ))}
        </g>
      ))}
    </g>
  );
}
