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

/** Berlian berfaset (putih kebiruan) dengan kilau. */
export function Berlian({x, y, r = 12, t = 0, f = 0}: {x: number; y: number; r?: number; t?: number; f?: number}) {
  const k = Math.max(0, Math.sin(t * 3.2 + f * 1.7));
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M ${-r * 0.55} ${-r * 0.55} L ${r * 0.55} ${-r * 0.55} L ${r} ${-r * 0.1} L 0 ${r} L ${-r} ${-r * 0.1} Z`} fill="#e9fbff" stroke={GARIS} strokeWidth={Math.max(2, r * 0.22)} strokeLinejoin="round" />
      <path d={`M ${-r} ${-r * 0.1} L ${r} ${-r * 0.1} M ${-r * 0.55} ${-r * 0.55} L ${-r * 0.25} ${-r * 0.1} L 0 ${r} L ${r * 0.25} ${-r * 0.1} L ${r * 0.55} ${-r * 0.55}`} fill="none" stroke="#7fcfe6" strokeWidth={Math.max(1.5, r * 0.12)} />
      <path d={`M ${-r * 0.25} ${-r * 0.1} L 0 ${r} L ${-r} ${-r * 0.1} Z`} fill="#bdeefa" opacity={0.7} />
      <Kilau x={r * 0.35} y={-r * 0.5} r={r * 1.3} k={k} />
    </g>
  );
}

/** Kilau bintang empat sudut (k = 0..1). */
export function Kilau({x, y, r, k}: {x: number; y: number; r: number; k: number}) {
  if (k < 0.05) return null;
  const a = r * k;
  const b = a * 0.18;
  return <path d={`M ${x} ${y - a} L ${x + b} ${y - b} L ${x + a} ${y} L ${x + b} ${y + b} L ${x} ${y + a} L ${x - b} ${y + b} L ${x - a} ${y} L ${x - b} ${y - b} Z`} fill="#ffffff" opacity={0.35 + 0.65 * k} />;
}

/** Cakram matahari emas bersinar (lambang negeri Saba). */
export function CakramMatahari({x = 0, y = 0, r = 60, t = 0}: {x?: number; y?: number; r?: number; t?: number}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${t * 6})`}>
        {Array.from({length: 16}).map((_, i) => (
          <path key={i} transform={`rotate(${i * 22.5})`} d={`M ${-r * 0.16} ${-r * 0.9} L 0 ${-r * (i % 2 ? 1.45 : 1.75)} L ${r * 0.16} ${-r * 0.9} Z`} fill={i % 2 ? EMAS_GELAP : EMAS} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
        ))}
      </g>
      <circle r={r} fill={EMAS} stroke={GARIS} strokeWidth={5} />
      <circle r={r * 0.72} fill="#f3cf5e" stroke={EMAS_GELAP} strokeWidth={4} />
      <circle cx={-r * 0.28} cy={-r * 0.3} r={r * 0.2} fill="#fff" opacity={0.5} />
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

/** Singgasana. megah = lengkap dengan payung kebesaran, kipas bulu & karpet merah.
 *  saba = singgasana Ratu Balqis: zamrud hijau berbingkai emas, bertabur berlian, berlambang matahari. */
export function Singgasana({t = 0, megah = true, warna: warnaAsli = '#8e1f2f', arab = false, saba = false}: {t?: number; megah?: boolean; warna?: string; arab?: boolean; saba?: boolean}) {
  if (saba) return <SinggasanaSaba t={t} megah={megah} />;
  const warna = warnaAsli;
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

const ZAMRUD = '#0f8a5c';
const ZAMRUD_TUA = '#0a5a3d';
const ZAMRUD_MUDA = '#2fc08a';

/** Singgasana Ratu Balqis (negeri Saba): zamrud hijau, emas, bertabur berlian. */
function SinggasanaSaba({t, megah}: {t: number; megah: boolean}) {
  const kilau = 0.35 + 0.25 * Math.sin(t * 2.2);
  const sandaran = 'M -190 -60 L -196 -470 Q -200 -560 -120 -575 Q -70 -660 0 -672 Q 70 -660 120 -575 Q 200 -560 196 -470 L 190 -60 Z';
  const dalam = 'M -146 -86 L -150 -456 Q -150 -520 -88 -530 Q -50 -598 0 -606 Q 50 -598 88 -530 Q 150 -520 150 -456 L 146 -86 Z';
  // berlian di sepanjang bingkai sandaran
  const tepi: Array<[number, number]> = [];
  for (let i = 0; i <= 8; i++) tepi.push([-172, -100 - i * 46], [172, -100 - i * 46]);
  return (
    <g>
      {megah ? (
        <g>
          {/* karpet zamrud berpinggir emas */}
          <path d="M -170 46 L 170 46 L 330 900 L -330 900 Z" fill={ZAMRUD_TUA} stroke={GARIS} strokeWidth={5} />
          <path d="M -140 46 L -280 900 M 140 46 L 280 900" stroke={EMAS} strokeWidth={10} />
          {[200, 420, 660].map((y, i) => <Berlian key={i} x={0} y={y} r={14 + i * 3} t={t} f={i + 20} />)}
          {/* tirai sutra hijau berjumbai emas di belakang singgasana */}
          <path d="M -300 -820 Q 0 -900 300 -820 L 320 0 L -320 0 Z" fill={ZAMRUD_TUA} stroke={GARIS} strokeWidth={5} />
          {[-1, 1].map((s) => (
            <path key={s} d={`M ${s * 300} -820 Q ${s * 230} -500 ${s * 310} 0 L ${s * 330} 0 Q ${s * 260} -480 ${s * 320} -812 Z`} fill={nada(ZAMRUD_TUA, 0.15)} />
          ))}
          <path d="M -300 -820 Q 0 -900 300 -820" fill="none" stroke={EMAS} strokeWidth={12} />
          {Array.from({length: 15}).map((_, i) => {
            const x = -280 + i * 40;
            const y = -826 - 70 * (1 - ((x / 300) ** 2));
            return <path key={i} d={`M ${x} ${y + 4} l -8 26 l 16 0 Z`} fill={EMAS} stroke={GARIS} strokeWidth={2} />;
          })}
          {Array.from({length: 6}).map((_, i) => <Berlian key={i} x={-250 + i * 100} y={-780 - (i === 2 || i === 3 ? 22 : 6)} r={10} t={t} f={i} />)}
        </g>
      ) : null}
      {/* undakan marmer putih berpinggir emas */}
      <rect x={-320} y={22} width={640} height={30} rx={6} fill="#eef2ee" stroke={GARIS} strokeWidth={5} />
      <rect x={-270} y={-2} width={540} height={28} rx={6} fill="#ffffff" stroke={GARIS} strokeWidth={5} />
      <path d="M -320 37 L 320 37" stroke={EMAS} strokeWidth={5} />
      {Array.from({length: 7}).map((_, i) => <Berlian key={i} x={-240 + i * 80} y={12} r={7} t={t} f={i + 40} />)}
      {/* sandaran tinggi: bingkai emas, isi zamrud */}
      <path d={sandaran} fill={EMAS} stroke={GARIS} strokeWidth={6} strokeLinejoin="round" />
      <path d={dalam} fill={ZAMRUD} stroke={EMAS_GELAP} strokeWidth={6} />
      <path d="M -110 -110 L -112 -440 Q -70 -500 0 -548 Q 70 -500 112 -440 L 110 -110 Z" fill={ZAMRUD_MUDA} opacity={0.45} />
      {/* pola belah ketupat bertabur berlian kecil */}
      {[-300, -390, -210].map((y, j) =>
        [-80, 0, 80].map((x, i) => (
          <path key={`${i}-${j}`} d={`M ${x} ${y - 34} L ${x + 30} ${y} L ${x} ${y + 34} L ${x - 30} ${y} Z`} fill="none" stroke={EMAS} strokeWidth={4} opacity={0.85} />
        )),
      )}
      {[-300, -390, -210].map((y, j) => [-80, 0, 80].map((x, i) => (i + j) % 2 === 0 ? <Berlian key={`b${i}${j}`} x={x} y={y} r={9} t={t} f={i * 3 + j} /> : null))}
      {tepi.map(([x, y], i) => <Berlian key={`e${i}`} x={x} y={y} r={8} t={t} f={i * 0.9} />)}
      {/* lambang matahari di puncak sandaran, diapit berlian besar */}
      <CakramMatahari x={0} y={-690} r={52} t={t} />
      <Berlian x={0} y={-470} r={26} t={t} f={7} />
      <Berlian x={-120} y={-585} r={13} t={t} f={3} />
      <Berlian x={120} y={-585} r={13} t={t} f={5} />
      <ellipse cx={-50} cy={-430} rx={46} ry={11} fill="#fff" opacity={kilau * 0.45} transform="rotate(-20 -50 -430)" />
      {/* sandaran tangan emas berkepala zamrud */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={s > 0 ? 176 : -220} y={-210} width={44} height={160} rx={10} fill={EMAS} stroke={GARIS} strokeWidth={5} />
          <ellipse cx={s * 198} cy={-214} rx={38} ry={24} fill={EMAS} stroke={GARIS} strokeWidth={5} />
          <circle cx={s * 198} cy={-216} r={15} fill={ZAMRUD} stroke={GARIS} strokeWidth={3} />
          <Berlian x={s * 198} y={-140} r={10} t={t} f={s + 11} />
        </g>
      ))}
      {/* dudukan & bantal beludru hijau */}
      <rect x={-200} y={-66} width={400} height={46} rx={8} fill={EMAS} stroke={GARIS} strokeWidth={6} />
      {Array.from({length: 5}).map((_, i) => <Berlian key={i} x={-140 + i * 70} y={-43} r={i === 2 ? 12 : 8} t={t} f={i + 30} />)}
      <path d="M -186 -66 Q -188 -98 -136 -96 L 136 -96 Q 188 -98 186 -66 Z" fill={ZAMRUD_MUDA} stroke={GARIS} strokeWidth={5} />
      {/* kaki emas */}
      {[-165, 165].map((x) => (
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
