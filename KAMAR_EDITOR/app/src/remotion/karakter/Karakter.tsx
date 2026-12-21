// Karakter SVG bersendi: kepala, mata, alis, mulut, lengan (2 ruas), kaki (2 ruas) terpisah
// sehingga bisa digerakkan per frame. Semua digambar sebagai kode (gratis, tanpa layanan gambar).
import {Burung} from './Burung';
import React from 'react';
import type {Aksi, DesainKarakter, Ekspresi} from '../../shared/tipe';
import {GARIS, nada, alfa} from '../warna';
import {hitungPose, type Lengan, type Kaki, type CaraDuduk} from './pose';
import {Senjata} from '../efek/Senjata';
import {SENJATA_PER_ID} from '../../shared/senjata';
import {Pendar} from '../efek/Pendar';
import {perbaruiDesainNabi} from '../../shared/desainOtomatis';
import {Rehal, Mushaf, Sajadah, Tasbih} from '../efek/Ibadah';

const RAD = Math.PI / 180;
const arah = (deg: number): [number, number] => [Math.sin(deg * RAD), Math.cos(deg * RAD)];

export interface PropsKarakter {
  desain: DesainKarakter;
  ekspresi: Ekspresi;
  aksi: Aksi;
  t: number; // detik sejak adegan mulai
  mulut: number; // 0..1 bukaan mulut (lip-sync)
  memegangPedang?: boolean;
  /** id senjata yang digenggam ('pedang' / senjata adat); diutamakan dari memegangPedang */
  senjata?: string;
  garis?: number;
  seed?: number;
  duduk?: CaraDuduk;
  /** Tokoh menghadap kiri (dicerminkan): tulisan di wajah bercahaya dibalik lagi agar tetap terbaca. */
  balik?: boolean;
  /** Menghadap ke penonton (depan) atau membelakangi penonton (belakang). Kosong = tampak samping (kiri/kanan lewat balik). */
  arah?: 'depan' | 'belakang';
}

// ───────── Anggota tubuh (lengan / kaki) ─────────
function Ruas({x, y, sudut1, p1, sudut2, p2, lebar, warna1, warna2, ujung, g}: {
  x: number; y: number; sudut1: number; p1: number; sudut2: number; p2: number; lebar: number; warna1: string; warna2: string; ujung: React.ReactNode; g: number;
}) {
  const [dx1, dy1] = arah(sudut1);
  const x1 = x + dx1 * p1;
  const y1 = y + dy1 * p1;
  const [dx2, dy2] = arah(sudut1 + sudut2);
  const x2 = x1 + dx2 * p2;
  const y2 = y1 + dy2 * p2;
  return (
    <g>
      <line x1={x} y1={y} x2={x1} y2={y1} stroke={GARIS} strokeWidth={lebar + g * 2} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={GARIS} strokeWidth={lebar * 0.92 + g * 2} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x1} y2={y1} stroke={warna1} strokeWidth={lebar} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={warna2} strokeWidth={lebar * 0.92} strokeLinecap="round" />
      <g transform={`translate(${x2} ${y2}) rotate(${-(sudut1 + sudut2)})`}>{ujung}</g>
    </g>
  );
}

function LenganSvg({x, y, l, d, g, pedang, t, badan = 0, pegangan, telunjuk}: {x: number; y: number; l: Lengan; d: DesainKarakter; g: number; pedang?: string; t: number; badan?: number; pegangan?: React.ReactNode; telunjuk?: boolean}) {
  const tangan = (
    <g>
      {pedang ? <Senjata id={pedang} t={t} /> : null}
      {/* benda yang tergantung tegak (tasbih): putar balik ke arah gravitasi */}
      {pegangan ? <g transform={`translate(0 8) rotate(${l.bahu + l.siku - badan})`}>{pegangan}</g> : null}
      <circle cx={0} cy={6} r={17} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      {telunjuk ? (
        <g>
          <line x1={2} y1={14} x2={4} y2={40} stroke={GARIS} strokeWidth={9 + g} strokeLinecap="round" />
          <line x1={2} y1={14} x2={4} y2={40} stroke={d.kulit} strokeWidth={9} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
  return <Ruas x={x} y={y} sudut1={l.bahu} p1={74} sudut2={l.siku} p2={66} lebar={30} warna1={d.baju} warna2={d.kulit} ujung={tangan} g={g} />;
}

function KakiSvg({x, y, k, d, g}: {x: number; y: number; k: Kaki; d: DesainKarakter; g: number}) {
  const sepatu = <ellipse cx={10} cy={6} rx={26} ry={13} fill={d.sepatu} stroke={GARIS} strokeWidth={g} />;
  return <Ruas x={x} y={y} sudut1={k.paha} p1={78} sudut2={k.lutut} p2={72} lebar={36} warna1={d.celana} warna2={d.celana} ujung={sepatu} g={g} />;
}

// ───────── Wajah ─────────
const ALIS: Record<Ekspresi, [number, number]> = {
  netral: [0, 0],
  senang: [-3, -5],
  sedih: [-11, 4],
  marah: [9, -8],
  terkejut: [-15, -13],
  takut: [-13, 0],
  tekad: [6, -4],
  licik: [5, -3],
  sakit: [-9, 5],
};

function Mata({cx, cy, ry, kedip, pupil, warna, ekspresi}: {cx: number; cy: number; ry: number; kedip: number; pupil: number; warna: string; ekspresi: Ekspresi}) {
  const tinggi = Math.max(1.5, ry * kedip);
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={15} ry={tinggi} fill="#ffffff" stroke={GARIS} strokeWidth={3.5} />
      {kedip > 0.25 ? (
        <g>
          <circle cx={cx + 4} cy={cy + 2} r={pupil} fill={warna} />
          <circle cx={cx + 4} cy={cy + 2} r={pupil * 0.55} fill="#111" />
          <circle cx={cx + 1} cy={cy - 3} r={3} fill="#fff" />
        </g>
      ) : null}
      {ekspresi === 'marah' || ekspresi === 'licik' ? (
        <path d={`M ${cx - 17} ${cy - ry * 0.35} L ${cx + 17} ${cy - ry * 0.1}`} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
      ) : null}
      {ekspresi === 'sedih' || ekspresi === 'sakit' ? (
        <path d={`M ${cx - 17} ${cy - ry * 0.25} L ${cx + 17} ${cy - ry * 0.45}`} stroke={GARIS} strokeWidth={5} strokeLinecap="round" />
      ) : null}
    </g>
  );
}

function Mulut({ekspresi, m}: {ekspresi: Ekspresi; m: number}) {
  const terbuka = m > 0.06 || ekspresi === 'terkejut';
  if (terbuka) {
    const h = ekspresi === 'terkejut' ? 14 + 18 * Math.max(m, 0.4) : 5 + 26 * m;
    const w = ekspresi === 'terkejut' ? 10 + 4 * m : ekspresi === 'senang' ? 19 : ekspresi === 'marah' ? 18 : 15;
    const sudut = ekspresi === 'senang' ? -5 : ekspresi === 'sedih' || ekspresi === 'takut' ? 5 : 0;
    const d = `M ${-w} ${sudut} Q 0 ${-4} ${w} ${sudut} Q ${w * 0.8} ${h} 0 ${h + 2} Q ${-w * 0.8} ${h} ${-w} ${sudut} Z`;
    return (
      <g>
        <path d={d} fill="#5b1820" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
        {h > 12 ? <ellipse cx={0} cy={h - 3} rx={w * 0.5} ry={h * 0.22} fill="#e2566a" /> : null}
        {h > 10 && ekspresi !== 'terkejut' ? <path d={`M ${-w * 0.7} 1 Q 0 -1 ${w * 0.7} 1 L ${w * 0.6} 5 Q 0 3 ${-w * 0.6} 5 Z`} fill="#fff" /> : null}
      </g>
    );
  }
  const jalur: Record<Ekspresi, string> = {
    netral: 'M -12 0 Q 0 4 12 0',
    senang: 'M -18 -3 Q 0 15 18 -3',
    sedih: 'M -14 7 Q 0 -6 14 7',
    marah: 'M -15 5 Q 0 -1 15 3',
    terkejut: '',
    takut: 'M -15 3 q 4 -5 7.5 0 t 7.5 0 t 7.5 0 t 7.5 0',
    tekad: 'M -14 2 Q 0 4 14 -1',
    licik: 'M -14 4 Q 4 8 17 -7',
    sakit: 'M -15 5 L -7 0 L 1 5 L 9 0 L 16 5',
  };
  return <path d={jalur[ekspresi]} fill="none" stroke={GARIS} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
}

function RambutBelakang({d}: {d: DesainKarakter}) {
  const g = 4.5;
  if (d.gayaRambut === 'panjang')
    return <path d="M -88 -20 C -110 60 -100 150 -70 190 L 60 190 C 90 150 96 60 84 -20 Z" fill={d.rambut} stroke={GARIS} strokeWidth={g} />;
  if (d.gayaRambut === 'sanggul')
    return (
      <g>
        <circle cx={-72} cy={-58} r={40} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
        <path d="M -100 -70 Q -72 -96 -44 -70" fill="none" stroke={nada(d.rambut, 0.2)} strokeWidth={5} />
        {d.kalung ? <circle cx={-46} cy={-92} r={8} fill={d.kalung} stroke={GARIS} strokeWidth={3} /> : null}
      </g>
    );
  if (d.gayaRambut === 'kepang')
    return (
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={-78 - i * 2} cy={40 + i * 34} rx={20 - i * 1.5} ry={22} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
        ))}
      </g>
    );
  if (d.gayaRambut === 'kepang-dua')
    return (
      <g>
        {[-80, 74].map((x) => (
          <g key={x}>
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx={x + (x < 0 ? -i * 2 : i * 2)} cy={50 + i * 32} rx={19 - i * 1.5} ry={21} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
            ))}
            <rect x={x - 12} y={196} width={24} height={10} rx={4} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} />
          </g>
        ))}
      </g>
    );
  if (d.gayaRambut === 'gondrong')
    return <path d="M -92 -20 C -112 40 -104 100 -84 126 L 64 126 C 90 96 96 40 88 -20 Z" fill={d.rambut} stroke={GARIS} strokeWidth={g} />;
  if (d.gayaRambut === 'ikal')
    return (
      <path
        d="M -88 -20 C -122 30 -96 70 -114 112 C -104 150 -96 170 -70 204 C -50 190 -30 210 -6 200 C 20 212 40 196 62 204 C 90 176 84 150 100 120 C 90 80 104 40 86 -20 Z"
        fill={d.rambut}
        stroke={GARIS}
        strokeWidth={g}
        strokeLinejoin="round"
      />
    );
  if (d.gayaRambut === 'kuncir')
    return (
      <g>
        <path d="M -70 -92 Q -150 -80 -142 10 Q -136 70 -110 112 Q -112 40 -96 -20 Q -88 -60 -70 -70 Z" fill={d.rambut} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        <rect x={-92} y={-100} width={26} height={30} rx={8} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} transform="rotate(-30 -79 -85)" />
      </g>
    );
  if (d.gayaRambut === 'keriting')
    return (
      <g>
        {[[-84, -10], [-92, 30], [-80, 64], [80, -10], [88, 26]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={28} fill={d.rambut} stroke={GARIS} strokeWidth={g} />
        ))}
      </g>
    );
  return null;
}

function RambutDepan({d, t}: {d: DesainKarakter; t: number}) {
  const g = 4.5;
  const r = d.rambut;
  const sorot = nada(r, 0.18);
  switch (d.gayaRambut) {
    case 'acak':
      return (
        <g>
          <path
            d="M -94 12 L -112 -40 L -84 -52 L -104 -98 L -58 -86 L -54 -134 L -14 -104 L 10 -142 L 34 -102 L 74 -124 L 70 -80 L 108 -76 L 92 -34 L 104 -6 L 70 -30 L 56 -10 L 40 -38 L 18 -14 L 4 -42 L -18 -18 L -34 -44 L -58 -18 L -70 -36 Z"
            fill={r}
            stroke={GARIS}
            strokeWidth={g}
            strokeLinejoin="round"
          />
          <path d="M -40 -96 L -20 -70 M 20 -110 L 30 -80" stroke={sorot} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'ikat':
      return (
        <g>
          <circle cx={-14} cy={-108} r={30} fill={r} stroke={GARIS} strokeWidth={g} />
          <path d="M -94 6 C -104 -96 96 -124 98 -4 C 66 -44 20 -56 -12 -52 C -46 -48 -76 -28 -94 6 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <rect x={-30} y={-90} width={32} height={10} rx={4} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'pendek':
      return (
        <path d="M -94 14 C -106 -92 96 -122 98 -6 C 76 -50 36 -62 2 -58 C -36 -54 -72 -34 -94 14 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    case 'gondrong':
      return (
        <g>
          <path d="M -96 30 C -110 -96 98 -126 100 -4 C 86 -30 64 -50 36 -52 L 26 -26 L 10 -54 C -26 -52 -60 -34 -78 -2 L -84 50 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -40 -92 Q -10 -104 30 -96" stroke={sorot} strokeWidth={6} strokeLinecap="round" fill="none" />
        </g>
      );
    case 'keriting':
      return (
        <g>
          <path d="M -94 14 C -106 -92 96 -122 98 -6 C 76 -50 36 -62 2 -58 C -36 -54 -72 -34 -94 14 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {Array.from({length: 9}).map((_, i) => {
            const a = (200 + i * 17.5) * (Math.PI / 180);
            return <circle key={i} cx={4 + Math.cos(a) * 92} cy={-34 + Math.sin(a) * 82} r={26} fill={r} stroke={GARIS} strokeWidth={g} />;
          })}
          {Array.from({length: 5}).map((_, i) => (
            <path key={i} d={`M ${-56 + i * 30} -96 q 8 -8 14 0`} stroke={sorot} strokeWidth={4} fill="none" />
          ))}
        </g>
      );
    case 'kuncir':
      return (
        <g>
          <path d="M -94 10 C -106 -96 96 -126 98 -6 C 70 -56 30 -70 -6 -64 C -40 -60 -74 -36 -94 10 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -60 -70 Q -10 -96 50 -80 M -50 -50 Q 0 -78 60 -62" stroke={sorot} strokeWidth={4} fill="none" />
        </g>
      );
    case 'cepak':
      return (
        <g>
          <path d="M -92 4 C -102 -98 96 -118 96 -14 C 70 -78 -56 -88 -92 4 Z" fill={r} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M -60 -72 l 4 -6 M -30 -84 l 4 -6 M 0 -90 l 4 -6 M 30 -88 l 4 -6 M 60 -76 l 4 -6" stroke={sorot} strokeWidth={3} />
        </g>
      );
    case 'ikal':
      return (
        <g>
          <path d="M -96 30 C -110 -100 100 -128 100 0 C 80 -36 40 -60 0 -46 C -30 -36 -60 -20 -76 20 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 70 -40 q 22 10 14 34 q -12 -10 -6 -22 M -30 -70 q 20 -14 40 -4" stroke={sorot} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'panjang':
    case 'kepang':
    case 'kepang-dua':
    case 'sanggul':
      return (
        <path d="M -96 30 C -110 -100 100 -128 100 0 C 80 -36 40 -60 0 -46 C -30 -36 -60 -20 -76 20 Z" fill={r} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    case 'botak':
    default:
      return <ellipse cx={-20} cy={-60} rx={26} ry={12} fill="#ffffff" opacity={0.25} transform="rotate(-20)" />;
  }
}

/** Tutup kepala yang menutupi rambut bagian atas (rambut depan cukup digambar di sisi). */
const TUTUP_RAPAT = ['blangkon', 'peci', 'sorban', 'helm', 'kerudung', 'helm-proyek', 'topi', 'baret', 'topi-dinas', 'topi-koki', 'helm-motor', 'topi-penyihir', 'topi-lebar', 'topi-toga', 'imamah', 'keffiyeh', 'cadar', 'sorban-raja', 'helm-sorban', 'sorban-utsmani'];
const tutupRapat = (d: DesainKarakter) => TUTUP_RAPAT.includes(d.tutupKepala ?? 'tidak');

/** Tutup kepala berkain yang menjuntai di belakang kepala (kerudung, cadar, keffiyeh). */
const KAIN_BELAKANG = ['kerudung', 'cadar', 'keffiyeh'];

function RambutSamping({d}: {d: DesainKarakter}) {
  if (d.gayaRambut === 'botak' || KAIN_BELAKANG.includes(d.tutupKepala ?? 'tidak')) return null;
  return <path d="M -92 6 Q -98 -30 -84 -50 L -70 -30 Q -80 -10 -80 16 Z" fill={d.rambut} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />;
}

/** Kepala tampak belakang/atas (wajah menempel sajadah saat sujud): rambut/kerudung + tutup kepala, tanpa wajah. */
function KepalaBelakang({d, g}: {d: DesainKarakter; g: number}) {
  const kerudung = d.tutupKepala === 'kerudung' || d.tutupKepala === 'cadar';
  const warna = kerudung ? nada(d.warnaTutup ?? (d.tutupKepala === 'cadar' ? '#1e1e22' : d.bajuAksen), -0.1) : d.gayaRambut === 'botak' ? d.kulit : d.rambut;
  return (
    <g>
      {kerudung ? (
        <path d="M -104 -20 Q -130 120 -90 200 L 100 200 Q 128 120 104 -20 Z" fill={warna} stroke={GARIS} strokeWidth={g} />
      ) : (
        <RambutBelakang d={d} />
      )}
      <ellipse cx={-84} cy={8} rx={14} ry={20} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      <circle cx={0} cy={0} r={90} fill={warna} stroke={GARIS} strokeWidth={g} />
      {!kerudung && d.gayaRambut !== 'botak' ? <path d="M -60 -50 Q 0 -80 60 -48 M -70 -10 Q 0 -40 70 -8" fill="none" stroke={nada(warna, 0.18)} strokeWidth={5} strokeLinecap="round" /> : null}
      {kerudung ? <path d="M -80 -30 Q 0 -70 80 -30" fill="none" stroke={nada(warna, 0.15)} strokeWidth={5} /> : <TutupKepalaSvg d={d} g={g} />}
    </g>
  );
}

function TutupKepalaSvg({d, g}: {d: DesainKarakter; g: number}) {
  const jenis = d.tutupKepala ?? 'tidak';
  const emas = '#f2c14e';
  switch (jenis) {
    case 'mahkota': {
      const c = d.warnaTutup ?? emas;
      return (
        <g>
          <path d="M -72 -62 L -84 -150 L -44 -110 L -14 -170 L 16 -112 L 50 -168 L 70 -108 L 96 -146 L 82 -58 Q 6 -82 -72 -62 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -74 -76 Q 6 -98 84 -72" fill="none" stroke={nada(c, -0.25)} strokeWidth={8} />
          <circle cx={6} cy={-100} r={11} fill="#d6324a" stroke={GARIS} strokeWidth={3} />
          <circle cx={-46} cy={-92} r={7} fill="#3fa7d6" stroke={GARIS} strokeWidth={3} />
          <circle cx={58} cy={-90} r={7} fill="#3fa7d6" stroke={GARIS} strokeWidth={3} />
          <circle cx={-14} cy={-170} r={6} fill={nada(c, 0.4)} stroke={GARIS} strokeWidth={2} />
          <circle cx={50} cy={-168} r={6} fill={nada(c, 0.4)} stroke={GARIS} strokeWidth={2} />
        </g>
      );
    }
    case 'blangkon': {
      const c = d.warnaTutup ?? '#4a2f22';
      return (
        <g>
          <circle cx={-92} cy={-30} r={26} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -96 -8 C -104 -112 100 -128 100 -10 Q 4 -46 -96 -8 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -70 -60 Q 4 -96 80 -54 M -60 -34 Q 4 -62 74 -30" fill="none" stroke={nada(c, 0.35)} strokeWidth={5} strokeDasharray="10 8" />
        </g>
      );
    }
    case 'peci': {
      const c = d.warnaTutup ?? '#1c1c22';
      return (
        <g>
          <path d="M -78 -46 L -70 -122 Q 8 -140 86 -120 L 90 -44 Q 6 -62 -78 -46 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -74 -110 Q 8 -126 88 -108" fill="none" stroke={nada(c, 0.25)} strokeWidth={4} />
        </g>
      );
    }
    case 'sorban': {
      const c = d.warnaTutup ?? '#f3efe4';
      return (
        <g>
          <ellipse cx={6} cy={-92} rx={104} ry={66} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -90 -70 Q 6 -150 100 -90 M -80 -48 Q 10 -118 98 -60" fill="none" stroke={nada(c, -0.15)} strokeWidth={6} />
          <path d="M -96 -60 Q 6 -40 104 -64 L 100 -40 Q 6 -20 -94 -36 Z" fill={nada(c, -0.06)} stroke={GARIS} strokeWidth={g} />
        </g>
      );
    }
    case 'helm': {
      const c = d.warnaTutup ?? '#9aa3ad';
      return (
        <g>
          <path d="M -98 -18 C -104 -130 104 -140 102 -16 L 108 -6 L -104 -6 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -60 -96 Q 4 -128 70 -96" fill="none" stroke={nada(c, 0.4)} strokeWidth={6} />
          <path d="M 4 -128 Q -30 -190 -86 -176 Q -40 -160 -10 -124 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <rect x={-6} y={-132} width={20} height={20} rx={4} fill={emas} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    }
    case 'caping': {
      const c = d.warnaTutup ?? '#d9b46a';
      return (
        <g>
          <path d="M -190 -52 L 6 -176 L 200 -52 Q 6 -30 -190 -52 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[-120, -60, 0, 60, 120].map((x) => (
            <line key={x} x1={6} y1={-170} x2={x + 6} y2={-48} stroke={nada(c, -0.2)} strokeWidth={3} />
          ))}
        </g>
      );
    }
    case 'kerudung': {
      const c = d.warnaTutup ?? d.bajuAksen;
      return (
        <path d="M -100 40 C -120 -120 116 -130 104 30 Q 92 -60 6 -70 Q -84 -64 -100 40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      );
    }
    case 'imamah': {
      // sorban lilit (imamah) dengan peci di tengah; ekornya digambar di belakang kepala
      const c = d.warnaTutup ?? '#f3efe4';
      const peci = nada(c, c === '#f3efe4' ? -0.08 : 0.2);
      return (
        <g>
          <path d="M -40 -118 Q 4 -170 52 -118 Z" fill={peci} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -98 -40 C -112 -110 -60 -138 4 -136 C 70 -138 118 -110 104 -40 Q 4 -64 -98 -40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -96 -60 Q 4 -110 104 -64 M -90 -84 Q 20 -130 98 -90 M -60 -116 Q 30 -100 90 -112" fill="none" stroke={nada(c, -0.18)} strokeWidth={5} />
          <path d="M -98 -40 Q 4 -64 104 -40 L 100 -26 Q 4 -48 -96 -26 Z" fill={nada(c, -0.06)} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      );
    }
    case 'helm-sorban': {
      // helm baja runcing berlilit sorban + rantai pelindung tengkuk (panglima Ayyubi, Mamluk, Seljuk)
      const c = d.warnaTutup ?? '#f3efe4';
      const baja = '#a9b2bc';
      return (
        <g>
          <path d="M -100 -40 Q -112 20 -96 58 L -60 62 Q -70 20 -64 -30 Z" fill="#7d8690" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M -98 -16 L -66 -12 M -100 8 L -66 12 M -100 32 L -64 36" stroke="#5a626c" strokeWidth={3} strokeDasharray="4 5" />
          <path d="M -86 -78 C -80 -150 -30 -180 6 -226 C 40 -180 92 -150 98 -78 Z" fill={baja} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 6 -226 L 6 -258" stroke={GARIS} strokeWidth={7} strokeLinecap="round" />
          <circle cx={6} cy={-262} r={7} fill="#e0b245" stroke={GARIS} strokeWidth={2.5} />
          <path d="M -40 -150 Q 6 -190 54 -150" fill="none" stroke={nada(baja, 0.35)} strokeWidth={6} />
          <path d="M 6 -220 L 6 -100" stroke={nada(baja, -0.2)} strokeWidth={4} />
          <path d="M -100 -40 C -112 -96 -60 -110 4 -108 C 70 -110 118 -96 106 -40 Q 4 -62 -100 -40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -96 -62 Q 4 -98 104 -64 M -80 -88 Q 20 -110 96 -86" fill="none" stroke={nada(c, -0.18)} strokeWidth={5} />
          <path d="M -100 -40 Q 4 -62 106 -40 L 102 -26 Q 4 -46 -98 -26 Z" fill={nada(c, -0.07)} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M 44 -46 L 52 -2 L 60 -46" fill={baja} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
        </g>
      );
    }
    case 'sorban-utsmani': {
      // sorban besar Utsmani (kavuk): lilitan putih membulat tinggi, kopiah merah di puncak, bros & bulu
      const c = d.warnaTutup ?? '#f6f3ea';
      return (
        <g>
          <path d="M -34 -214 Q 6 -262 46 -214 L 40 -180 L -28 -180 Z" fill="#b3262e" stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -108 -46 C -140 -150 -70 -222 6 -222 C 82 -222 152 -150 120 -46 Q 6 -70 -108 -46 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -110 -80 Q 6 -150 122 -84 M -104 -116 Q 10 -186 118 -122 M -80 -160 Q 16 -206 98 -164 M -40 -70 Q -20 -150 30 -210" fill="none" stroke={nada(c, -0.13)} strokeWidth={5} />
          <path d="M -108 -46 Q 6 -70 120 -46 L 116 -30 Q 6 -52 -104 -30 Z" fill={nada(c, -0.07)} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <path d={`M 72 -150 Q 98 -230 80 -262 Q 122 -214 90 -146 Z`} fill="#f6f1e2" stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
          <ellipse cx={76} cy={-132} rx={16} ry={20} fill="#2d8a5a" stroke={GARIS} strokeWidth={3.5} />
          <circle cx={76} cy={-132} r={7} fill="#f2c14e" />
        </g>
      );
    }
    case 'sorban-raja': {
      // sorban besar raja: lilitan tebal, bros emas bertahta permata & bulu hiasan
      const c = d.warnaTutup ?? '#f3efe4';
      return (
        <g>
          <path d={`M 66 -128 Q 96 -210 70 -250 Q 116 -200 84 -122 Z`} fill="#f6f1e2" stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <ellipse cx={6} cy={-96} rx={114} ry={72} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -100 -70 Q 6 -160 108 -94 M -94 -46 Q 10 -130 106 -64 M -70 -130 Q 20 -110 96 -132" fill="none" stroke={nada(c, -0.18)} strokeWidth={6} />
          <path d="M -104 -60 Q 6 -38 110 -66 L 106 -40 Q 6 -16 -102 -34 Z" fill={nada(c, -0.08)} stroke={GARIS} strokeWidth={g} />
          <circle cx={70} cy={-106} r={20} fill="#f2c14e" stroke={GARIS} strokeWidth={4} />
          <circle cx={70} cy={-106} r={10} fill="#c0392b" stroke={GARIS} strokeWidth={2.5} />
          {[-40, -10, 20].map((x) => <circle key={x} cx={x} cy={-58} r={5} fill="#f2c14e" stroke={GARIS} strokeWidth={2} />)}
        </g>
      );
    }
    case 'keffiyeh': {
      // kain kepala (keffiyeh/ghutrah) dengan igal (tali hitam melingkar)
      const c = d.warnaTutup ?? '#f3efe4';
      const corak = d.warnaTutup ? nada(c, -0.35) : '#b5383a';
      return (
        <g>
          <path d="M -104 30 C -122 -122 114 -132 108 24 Q 96 -58 6 -66 Q -86 -60 -104 30 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <g opacity={0.65} stroke={corak} strokeWidth={3} strokeDasharray="6 8">
            <path d="M -84 -20 Q 6 -84 94 -22 M -66 -58 Q 6 -100 82 -60 M -98 10 Q -84 -40 -66 -70" fill="none" />
          </g>
          <path d="M -98 -56 Q 6 -100 102 -58" fill="none" stroke="#1e1e22" strokeWidth={11} strokeLinecap="round" />
          <path d="M -96 -38 Q 6 -80 104 -40" fill="none" stroke="#1e1e22" strokeWidth={9} strokeLinecap="round" />
        </g>
      );
    }
    case 'cadar': {
      // kerudung + penutup wajah (niqab): hanya mata yang terlihat
      const c = d.warnaTutup ?? '#1e1e22';
      return (
        <g>
          <path d="M -100 40 C -120 -120 116 -130 104 30 Q 92 -60 6 -70 Q -84 -64 -100 40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -88 18 Q 16 30 96 12 L 94 84 Q 54 140 4 142 Q -56 130 -84 74 Z" fill={nada(c, 0.06)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -60 60 Q 16 76 80 58" fill="none" stroke={nada(c, 0.2)} strokeWidth={3} opacity={0.7} />
        </g>
      );
    }
    case 'helm-proyek': {
      const c = d.warnaTutup ?? '#f2c14e';
      return (
        <g>
          <path d="M -98 -22 C -102 -146 108 -150 104 -22 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -114 -26 L 134 -26 Q 140 -8 122 -6 L -112 -10 Z" fill={nada(c, -0.08)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 2 -136 L 4 -30" stroke={nada(c, 0.3)} strokeWidth={14} />
          <path d="M -60 -110 Q 4 -150 70 -110" fill="none" stroke={nada(c, -0.2)} strokeWidth={4} />
        </g>
      );
    }
    case 'topi': {
      const c = d.warnaTutup ?? '#c0392b';
      return (
        <g>
          <path d="M -96 -40 C -100 -150 104 -152 100 -40 Q 4 -58 -96 -40 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 56 -50 Q 150 -58 178 -34 Q 130 -18 62 -30 Z" fill={nada(c, -0.15)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <circle cx={2} cy={-130} r={8} fill={nada(c, -0.2)} stroke={GARIS} strokeWidth={3} />
          <circle cx={30} cy={-88} r={18} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} />
        </g>
      );
    }
    case 'baret': {
      const c = d.warnaTutup ?? '#7a1f2b';
      return (
        <g>
          <path d="M -96 -44 Q -126 -126 -10 -136 Q 120 -134 118 -76 Q 96 -50 -96 -44 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -94 -50 Q 4 -66 100 -58" fill="none" stroke={nada(c, -0.3)} strokeWidth={10} />
          <path d="M 50 -96 l 10 -18 l 10 18 l -10 18 Z" fill="#f2c14e" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    }
    case 'topi-dinas': {
      const c = d.warnaTutup ?? '#5a3a22';
      return (
        <g>
          <path d="M -90 -46 L 94 -46 L 96 -86 L -92 -86 Z" fill={nada(c, -0.2)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -108 -84 Q -118 -136 4 -140 Q 130 -136 120 -84 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 36 -50 Q 140 -56 154 -32 Q 100 -26 36 -38 Z" fill="#1e1e22" stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -88 -56 L 94 -56" stroke="#f2c14e" strokeWidth={5} />
          <path d="M 30 -112 l 12 -10 l 12 10 l -4 18 l -16 0 Z" fill="#f2c14e" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    }
    case 'topi-koki': {
      const c = d.warnaTutup ?? '#fbfbf8';
      return (
        <g>
          {[[-60, -150, 56], [6, -180, 64], [70, -150, 54], [-10, -130, 60]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} stroke={GARIS} strokeWidth={g} />)}
          <rect x={-86} y={-118} width={180} height={76} rx={10} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -60 -112 L -60 -48 M 0 -114 L 0 -46 M 60 -112 L 60 -48" stroke={nada(c, -0.12)} strokeWidth={4} />
        </g>
      );
    }
    case 'helm-motor': {
      const c = d.warnaTutup ?? '#1f9a4a';
      return (
        <g>
          <path d="M -108 46 C -130 -150 126 -160 116 -10 L 100 -10 Q 90 -80 4 -84 Q -70 -80 -80 0 L -84 50 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 4 -92 Q 110 -94 128 -10 L 104 -6 Q 94 -64 4 -70 Z" fill="#cfefff" opacity={0.6} stroke={GARIS} strokeWidth={3} />
          <path d="M -70 -110 Q 0 -146 60 -120" fill="none" stroke={nada(c, 0.35)} strokeWidth={8} />
        </g>
      );
    }
    case 'topi-penyihir': {
      const c = d.warnaTutup ?? '#3a2a6a';
      return (
        <g>
          <ellipse cx={4} cy={-56} rx={170} ry={30} fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -76 -60 Q -30 -200 40 -330 Q 80 -360 120 -300 Q 70 -300 70 -250 Q 80 -140 90 -60 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -72 -76 Q 6 -96 88 -76" fill="none" stroke="#f2c14e" strokeWidth={12} />
          <path d="M 0 -170 l 8 16 l 18 2 l -13 12 l 4 18 l -17 -9 l -17 9 l 4 -18 l -13 -12 l 18 -2 Z" fill="#f2c14e" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    }
    case 'topi-perawat': {
      const c = d.warnaTutup ?? '#fbfbf8';
      return (
        <g>
          <path d="M -64 -76 L 76 -76 L 66 -124 L -54 -124 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 6 -112 L 6 -88 M -6 -100 L 18 -100" stroke="#d62a2a" strokeWidth={7} />
        </g>
      );
    }
    case 'topi-lebar': {
      const c = d.warnaTutup ?? '#8a5a32';
      return (
        <g>
          <path d="M -200 -46 Q -150 -80 4 -70 Q 160 -80 210 -46 Q 150 -36 4 -46 Q -150 -36 -200 -46 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -84 -60 Q -96 -160 4 -150 Q 104 -160 92 -60 Q 4 -76 -84 -60 Z" fill={nada(c, 0.08)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -86 -74 Q 4 -92 94 -74" fill="none" stroke={nada(c, -0.35)} strokeWidth={12} />
        </g>
      );
    }
    case 'helm-astronot': {
      return (
        <g>
          <circle cx={6} cy={-6} r={134} fill="#cfefff" opacity={0.28} stroke={GARIS} strokeWidth={g} />
          <path d="M -60 -110 Q -10 -136 40 -124" fill="none" stroke="#ffffff" strokeWidth={10} strokeLinecap="round" opacity={0.8} />
          <path d="M -110 76 Q 6 130 122 76 L 116 110 Q 6 160 -104 110 Z" fill="#e8e8ec" stroke={GARIS} strokeWidth={g} />
        </g>
      );
    }
    case 'topi-toga': {
      const c = d.warnaTutup ?? '#1e1e22';
      return (
        <g>
          <path d="M -86 -50 L 94 -50 L 90 -100 L -82 -100 Z" fill={c} stroke={GARIS} strokeWidth={g} />
          <path d="M -150 -112 L 4 -150 L 160 -112 L 4 -80 Z" fill={c} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 4 -116 Q 120 -110 130 -40" fill="none" stroke="#f2c14e" strokeWidth={5} />
          <rect x={122} y={-46} width={16} height={36} rx={4} fill="#f2c14e" />
        </g>
      );
    }
    default:
      return null;
  }
}

function Kacamata({warna}: {warna: string}) {
  return (
    <g fill="#cfefff" fillOpacity={0.25} stroke={warna} strokeWidth={6}>
      <circle cx={-14} cy={4} r={26} />
      <circle cx={46} cy={4} r={26} />
      <path d="M 12 0 Q 16 -6 20 0 M -40 0 L -86 -8" fill="none" />
    </g>
  );
}

function Jenggot({jenis, warna, mulut, t, g}: {jenis: string; warna: string; mulut: number; t: number; g: number}) {
  const m = mulut * 18;
  const ayun = Math.sin(t * 2) * 4;
  if (jenis === 'runcing')
    return <path d={`M -14 ${70 + m} Q 16 ${82 + m} 48 ${68 + m} Q 42 ${112 + m} ${20 + ayun} ${158 + m} Q 0 ${112 + m} -14 ${70 + m} Z`} fill={warna} stroke={GARIS} strokeWidth={g * 0.8} strokeLinejoin="round" />;
  if (jenis === 'lebat')
    return (
      <g>
        <path d={`M -82 6 Q -86 128 ${18 + ayun} ${160 + m} Q 100 126 94 16 Q 84 70 64 ${70 + m} Q 16 ${86 + m} -30 ${70 + m} Q -62 64 -82 6 Z`} fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        <path d={`M -40 ${100 + m} q 10 20 0 34 M 10 ${110 + m} q 10 20 0 34 M 56 ${96 + m} q 8 18 0 30`} stroke={nada(warna, 0.18)} strokeWidth={4} fill="none" />
      </g>
    );
  // pendek: jenggot rapi menutup rahang
  return <path d={`M -72 28 Q -64 104 16 ${116 + m * 0.6} Q 84 104 90 28 Q 76 68 50 ${72 + m} Q 16 ${82 + m} -20 ${72 + m} Q -56 64 -72 28 Z`} fill={warna} stroke={GARIS} strokeWidth={g * 0.8} strokeLinejoin="round" />;
}

function Kumis({jenis, warna}: {jenis: string; warna: string}) {
  if (jenis === 'tipis') return <path d="M -6 44 Q 16 36 40 44" fill="none" stroke={warna} strokeWidth={7} strokeLinecap="round" />;
  if (jenis === 'melintang')
    return <path d="M -30 34 Q -20 52 0 46 Q 16 38 32 46 Q 52 52 62 34 Q 58 62 32 56 Q 16 50 0 56 Q -26 62 -30 34 Z" fill={warna} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />;
  return <path d="M -14 50 Q -4 30 16 38 Q 36 30 48 50 Q 32 56 16 48 Q 0 56 -14 50 Z" fill={warna} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />;
}

function Kepala({d, ekspresi, mulut, kedip, g, t, depan}: {d: DesainKarakter; ekspresi: Ekspresi; mulut: number; kedip: number; g: number; t: number; depan?: boolean}) {
  const [ai, ao] = ALIS[ekspresi];
  const ryMata = ekspresi === 'terkejut' || ekspresi === 'takut' ? 22 : ekspresi === 'marah' || ekspresi === 'licik' ? 16 : 19;
  const pupil = ekspresi === 'terkejut' || ekspresi === 'takut' ? 7 : 9;
  const warnaAlis = d.gayaRambut === 'botak' ? '#e8e8e8' : nada(d.rambut, -0.2);
  const tebalAlis = d.gayaRambut === 'botak' ? 10 : 7;
  const kibar = Math.sin(t * 6) * 8;
  return (
    <g>
      {d.tutupKepala === 'kerudung' || d.tutupKepala === 'cadar' ? (
        <path d="M -104 -20 Q -130 120 -90 200 L 100 200 Q 128 120 104 -20 Z" fill={nada(d.warnaTutup ?? (d.tutupKepala === 'cadar' ? '#1e1e22' : d.bajuAksen), -0.1)} stroke={GARIS} strokeWidth={g} />
      ) : d.tutupKepala === 'keffiyeh' ? (
        <path
          d={`M -106 -10 Q -138 110 ${-104 + kibar * 0.4} 196 L 10 196 Q 36 150 66 108 Q 96 60 100 0 Z`}
          fill={nada(d.warnaTutup ?? '#f3efe4', -0.08)}
          stroke={GARIS}
          strokeWidth={g}
          strokeLinejoin="round"
        />
      ) : (
        <RambutBelakang d={d} />
      )}
      {d.tutupKepala === 'imamah' || d.tutupKepala === 'sorban-raja' ? (
        <path d={`M -96 -50 Q -124 40 ${-112 + kibar * 0.5} 150 L ${-80 + kibar * 0.5} 154 Q -90 40 -74 -40 Z`} fill={nada(d.warnaTutup ?? '#f3efe4', -0.1)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      ) : null}
      {/* telinga (sisi belakang) */}
      <ellipse cx={-84} cy={8} rx={14} ry={20} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      {/* menghadap depan: telinga kedua terlihat */}
      {depan ? <ellipse cx={84} cy={8} rx={14} ry={20} fill={d.kulit} stroke={GARIS} strokeWidth={g} /> : null}
      <circle cx={0} cy={0} r={90} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      {/* bayangan rahang */}
      {depan ? <path d="M -70 44 Q 0 104 70 44 Q 0 88 -70 44 Z" fill={nada(d.kulit, -0.12)} opacity={0.5} /> : <path d="M -80 30 Q -40 92 30 88 Q -30 76 -80 30 Z" fill={nada(d.kulit, -0.12)} opacity={0.6} />}
      {/* wajah: tampak tiga perempat, atau digeser ke tengah bila menghadap depan */}
      <g transform={depan ? 'translate(-16 0)' : undefined}>
      {ekspresi === 'senang' || ekspresi === 'sakit' ? (
        <g opacity={0.45}>
          <ellipse cx={-36} cy={36} rx={14} ry={8} fill="#ff6b81" />
          <ellipse cx={62} cy={36} rx={12} ry={8} fill="#ff6b81" />
        </g>
      ) : null}
      {ekspresi === 'takut' || ekspresi === 'sakit' ? <path d="M 70 -40 q 6 12 0 18 q -6 -6 0 -18 Z" fill="#9fd8ff" stroke={GARIS} strokeWidth={2} /> : null}
      <Mata cx={-14} cy={4} ry={ryMata} kedip={kedip} pupil={pupil} warna={d.mata} ekspresi={ekspresi} />
      <Mata cx={46} cy={4} ry={ryMata} kedip={kedip} pupil={pupil} warna={d.mata} ekspresi={ekspresi} />
      {d.kacamata ? <Kacamata warna={d.kacamata} /> : null}
      {/* alis: titik dalam & luar */}
      <path d={`M ${-34} ${-26 + ao} L ${0} ${-28 + ai}`} stroke={warnaAlis} strokeWidth={tebalAlis} strokeLinecap="round" />
      <path d={`M ${32} ${-28 + (ekspresi === 'licik' ? -10 : ai)} L ${64} ${-26 + (ekspresi === 'licik' ? -14 : ao)}`} stroke={warnaAlis} strokeWidth={tebalAlis} strokeLinecap="round" />
      {/* hidung */}
      <path d={depan ? 'M 16 16 Q 22 30 16 32 M 16 32 Q 20 34 24 31' : 'M 24 18 Q 30 30 20 32'} fill="none" stroke={nada(d.kulit, -0.35)} strokeWidth={4} strokeLinecap="round" />
      {d.topeng ? (
        <g>
          <path d={`M -88 22 Q 16 ${40 + mulut * 8} 92 18 L 86 70 Q 10 ${100 + mulut * 10} -70 66 Z`} fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d={`M -86 40 q -30 ${10 + kibar} -50 ${40 + kibar}`} stroke={d.bajuAksen} strokeWidth={14} strokeLinecap="round" fill="none" />
        </g>
      ) : (
        <g transform="translate(16 52)">
          <Mulut ekspresi={ekspresi} m={mulut} />
        </g>
      )}
      {d.jenggot === 'panjang' ? (
        <g>
          <path d={`M -62 40 Q -40 ${150 + Math.sin(t * 2) * 6} 14 ${176 + Math.sin(t * 2) * 8} Q 64 140 78 38 Q 50 ${74 + mulut * 18} 14 ${70 + mulut * 18} Q -30 ${74 + mulut * 18} -62 40 Z`} fill="#f1f1ee" stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -20 46 Q 16 34 54 46 Q 60 58 40 56 Q 16 46 -6 58 Q -26 58 -20 46 Z" fill="#ffffff" stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
      {d.jenggot === 'tipis' ? <path d="M -50 60 Q 16 110 80 56" fill="none" stroke={nada(d.rambut, -0.1)} strokeWidth={10} strokeLinecap="round" opacity={0.85} /> : null}
      {d.jenggot && ['pendek', 'lebat', 'runcing'].includes(d.jenggot) ? <Jenggot jenis={d.jenggot} warna={nada(d.rambut, -0.05)} mulut={mulut} t={t} g={g} /> : null}
      {d.kumis && d.kumis !== 'tidak' && d.jenggot !== 'panjang' && !d.topeng ? <Kumis jenis={d.kumis} warna={nada(d.rambut, -0.08)} /> : null}
      </g>
      {tutupRapat(d) ? <RambutSamping d={d} /> : <RambutDepan d={d} t={t} />}
      <TutupKepalaSvg d={d} g={g} />
      {d.ikatKepala && !tutupRapat(d) ? (
        <g>
          <path d="M -90 -46 Q 6 -80 94 -50 L 92 -34 Q 6 -62 -90 -30 Z" fill={d.ikatKepala} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d={`M -88 -40 Q -130 ${-32 + kibar} -160 ${-12 + kibar * 1.5}`} stroke={d.ikatKepala} strokeWidth={12} fill="none" strokeLinecap="round" />
          <path d={`M -88 -36 Q -126 ${-12 + kibar} -150 ${14 + kibar}`} stroke={nada(d.ikatKepala, -0.15)} strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

// ───────── Jubah / kain panjang (menutupi kaki bagian atas) ─────────
function Bawahan({d, g, t, gerak, duduk, belakang}: {d: DesainKarakter; g: number; t: number; gerak: number; duduk?: boolean; belakang?: boolean}) {
  if (d.pakaian === 'jas-lab' || (d.pakaian === 'jas' && d.profesi === 'hakim')) {
    // ekor jas dokter / toga: terbuka di depan
    const ayun = Math.sin(t * 6) * 8 * gerak;
    const p = duduk ? 40 : 96;
    return (
      <g fill={d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round">
        <path d={`M -76 -10 L ${-84 + ayun} ${p} L -10 ${p + 4} L -4 -10 Z`} />
        <path d={`M 76 -10 L ${84 + ayun} ${p} L 14 ${p + 4} L 6 -10 Z`} />
      </g>
    );
  }
  const arab = d.pakaian === 'gamis' || d.pakaian === 'abaya' || d.pakaian === 'bisht';
  if (d.pakaian !== 'jubah' && d.pakaian !== 'kain' && !arab) return null;
  const ayun = Math.sin(t * 6) * 10 * gerak;
  const warna = d.pakaian === 'jubah' || d.pakaian === 'gamis' || d.pakaian === 'abaya' ? d.baju : d.celana;
  const panjang = d.pakaian === 'jubah' ? 128 : arab ? 142 : 118;
  if (arab && !duduk) {
    const lebar = d.pakaian === 'abaya' ? 106 : 92;
    // dari belakang: jubah luar (bisht) menutup rapat, tanpa belahan depan
    if (belakang && d.pakaian === 'bisht') {
      return <path d={`M -76 -10 L ${-104 + ayun} ${panjang - 6} Q 0 ${panjang + 8} ${104 + ayun} ${panjang - 6} L 76 -10 Z`} fill={d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />;
    }
    return (
      <g>
        <path d={`M -74 -10 L ${-lebar + ayun} ${panjang} Q 0 ${panjang + 12} ${lebar + ayun} ${panjang} L 74 -10 Z`} fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        <path d={`M 10 -10 L ${12 + ayun * 0.5} ${panjang + 6}`} stroke={nada(warna, -0.2)} strokeWidth={4} />
        {d.pakaian === 'abaya' ? <path d={`M ${-lebar + ayun + 4} ${panjang - 4} Q 0 ${panjang + 8} ${lebar + ayun - 4} ${panjang - 4}`} fill="none" stroke={d.bajuAksen} strokeWidth={7} /> : null}
        {d.pakaian === 'bisht' ? (
          <g>
            <path d={`M -76 -10 L ${-104 + ayun} ${panjang - 6} L ${-30 + ayun} ${panjang - 2} L -24 -10 Z`} fill={d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
            <path d={`M 76 -10 L ${104 + ayun} ${panjang - 6} L ${44 + ayun} ${panjang - 2} L 34 -10 Z`} fill={nada(d.baju, -0.08)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
            <path d={`M -24 -10 L ${-30 + ayun} ${panjang - 2} M 34 -10 L ${44 + ayun} ${panjang - 2}`} stroke={d.bajuAksen} strokeWidth={8} />
          </g>
        ) : null}
      </g>
    );
  }
  if (duduk) {
    // kain menutup pangkuan lalu jatuh di depan lutut
    return (
      <g>
        <path d="M -74 -12 L 76 -26 Q 122 -22 124 12 L 120 72 Q 70 84 30 66 L -20 40 Z" fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
        {d.pakaian === 'kain' ? [6, 34, 60].map((y) => <path key={y} d={`M ${-40 + y * 0.8} ${y - 16} Q 60 ${y - 6} 120 ${y - 8}`} fill="none" stroke={d.bajuAksen} strokeWidth={5} strokeDasharray="14 8" />) : null}
      </g>
    );
  }
  return (
    <g>
      <path d={`M -74 -10 L ${-92 + ayun} ${panjang} Q 0 ${panjang + 12} ${92 + ayun} ${panjang} L 74 -10 Z`} fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      {d.pakaian === 'kain'
        ? [24, 56, 88].map((y) => <path key={y} d={`M ${-80 + ayun * (y / 128)} ${y} Q 0 ${y + 8} ${80 + ayun * (y / 128)} ${y}`} fill="none" stroke={d.bajuAksen} strokeWidth={5} strokeDasharray="14 8" />)
        : <path d={`M 0 -10 L ${ayun * 0.5} ${panjang + 6}`} stroke={nada(warna, -0.25)} strokeWidth={5} />}
    </g>
  );
}

// ───────── Jubah kebesaran (raja/pangeran/ratu) ─────────
function JubahBesar({warna, tepi, g, t, duduk, gerak}: {warna: string; tepi: string; g: number; t: number; duduk: boolean; gerak: number}) {
  const ayun = Math.sin(t * 2.2) * 8 + Math.sin(t * 6) * 10 * gerak;
  const bawah = duduk ? 70 : 142;
  const belakang = duduk ? -150 : -128;
  return (
    <g>
      <path
        d={`M 44 -182 C -10 -196 -64 -186 -78 -150 Q -100 -40 ${belakang + ayun} ${bawah} Q -60 ${bawah + 18} 18 ${bawah - 6} Q 30 -20 44 -182 Z`}
        fill={warna}
        stroke={GARIS}
        strokeWidth={g}
        strokeLinejoin="round"
      />
      <path d={`M -78 -150 Q -100 -40 ${belakang + ayun} ${bawah}`} fill="none" stroke={nada(warna, 0.18)} strokeWidth={8} opacity={0.6} />
      <path d={`M ${belakang + ayun + 6} ${bawah - 2} Q -60 ${bawah + 14} 16 ${bawah - 10}`} fill="none" stroke={tepi} strokeWidth={9} strokeLinecap="round" />
      {/* kerah tegak berbordir */}
      <path d="M -60 -176 Q -40 -206 0 -200 Q 40 -206 60 -176" fill="none" stroke={tepi} strokeWidth={10} strokeLinecap="round" />
    </g>
  );
}

// ───────── Badan ─────────
const TORSO = 'M -54 -172 Q -70 -90 -76 14 L 76 14 Q 70 -90 54 -172 Q 0 -190 -54 -172 Z';
const MODERN = ['kemeja', 'batik', 'jas', 'seragam', 'loreng', 'kaos', 'jaket', 'rompi', 'jas-lab', 'celemek'];

/** Corak di dalam batas badan (loreng, batik). */
function Corak({id, jenis, d}: {id: string; jenis: 'loreng' | 'batik'; d: DesainKarakter}) {
  const cid = `corak-${jenis}-${id}`;
  return (
    <g>
      <defs>
        <clipPath id={cid}>
          <path d={TORSO} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${cid})`}>
        {jenis === 'loreng'
          ? [[-50, -150, 30, 18, -0.22], [20, -160, 26, 14, 0.18], [-20, -110, 34, 16, -0.32], [40, -100, 30, 20, -0.22], [-56, -50, 28, 18, 0.18], [10, -40, 36, 16, -0.32], [50, -20, 22, 14, 0.18], [-30, 0, 30, 12, -0.22]].map(([x, y, rx, ry, n], i) => (
              <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={nada(d.baju, n)} transform={`rotate(${i * 37} ${x} ${y})`} />
            ))
          : Array.from({length: 7}).map((_, i) => (
              <g key={i}>
                <path d={`M -90 ${-200 + i * 34} L 90 ${-110 + i * 34}`} stroke={d.bajuAksen} strokeWidth={9} />
                <path d={`M -90 ${-186 + i * 34} L 90 ${-96 + i * 34}`} stroke={nada(d.bajuAksen, -0.3)} strokeWidth={3} strokeDasharray="6 10" />
              </g>
            ))}
      </g>
    </g>
  );
}

function Dasi({warna}: {warna: string}) {
  return (
    <g>
      <path d="M -9 -156 L 9 -156 L 6 -144 L -6 -144 Z" fill={nada(warna, -0.15)} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
      <path d="M -6 -144 L 6 -144 L 13 -98 L 0 -84 L -13 -98 Z" fill={warna} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

function Kerah({warna}: {warna: string}) {
  return (
    <g fill={warna} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round">
      <path d="M -32 -184 L -2 -152 L -24 -138 L -42 -170 Z" />
      <path d="M 32 -184 L 2 -152 L 24 -138 L 42 -170 Z" />
    </g>
  );
}

function Gantungan({jenis}: {jenis: string}) {
  switch (jenis) {
    case 'stetoskop':
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M -30 -178 Q -46 -120 -10 -108 Q 14 -104 18 -96 M 30 -178 Q 44 -130 18 -96" stroke={GARIS} strokeWidth={9} />
          <path d="M -30 -178 Q -46 -120 -10 -108 Q 14 -104 18 -96 M 30 -178 Q 44 -130 18 -96" stroke="#3a3f48" strokeWidth={5} />
          <circle cx={18} cy={-90} r={10} fill="#c0c6cc" stroke={GARIS} strokeWidth={3} />
        </g>
      );
    case 'kamera':
      return (
        <g>
          <path d="M -30 -178 L 26 -96 M 30 -178 L 34 -96" stroke="#1e1e22" strokeWidth={5} />
          <rect x={4} y={-104} width={56} height={38} rx={6} fill="#2a2a2e" stroke={GARIS} strokeWidth={3} />
          <circle cx={32} cy={-85} r={13} fill="#5a6068" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    case 'peluit':
      return (
        <g>
          <path d="M -28 -178 Q -10 -120 14 -124 Q 30 -150 30 -178" fill="none" stroke="#c0392b" strokeWidth={4} />
          <rect x={6} y={-132} width={26} height={13} rx={6} fill="#c0c6cc" stroke={GARIS} strokeWidth={2} />
        </g>
      );
    case 'kartu':
      return (
        <g>
          <path d="M -28 -178 L 0 -116 L 28 -178" fill="none" stroke="#2f5a9a" strokeWidth={5} />
          <rect x={-16} y={-118} width={32} height={42} rx={4} fill="#f8f8f2" stroke={GARIS} strokeWidth={3} />
          <rect x={-16} y={-118} width={32} height={11} fill="#2f5a9a" />
        </g>
      );
    default:
      return null;
  }
}

function PakaianModern({d, g}: {d: DesainKarakter; g: number}) {
  const p = d.pakaian ?? 'baju';
  const kemeja = ['kemeja', 'batik', 'seragam', 'loreng'].includes(p);
  const putih = '#f4f4f0';
  return (
    <g>
      {p === 'loreng' || p === 'batik' ? <Corak id={d.id} jenis={p} d={d} /> : null}
      {/* leher */}
      {kemeja ? (
        <g>
          <path d="M -24 -180 L 0 -150 L 24 -180 Z" fill={d.dasi ? nada(d.baju, 0.3) : d.kulit} stroke={GARIS} strokeWidth={3} />
          <Kerah warna={p === 'batik' ? d.baju : nada(d.baju, 0.08)} />
          <path d="M 0 -150 L 0 -84" stroke={nada(d.baju, -0.3)} strokeWidth={3} />
          {[-130, -110, -94].map((y) => <circle key={y} cx={0} cy={y} r={3.5} fill={nada(d.baju, -0.35)} />)}
        </g>
      ) : p === 'jas' || p === 'jas-lab' ? (
        <g>
          <path d="M -26 -182 L 0 -100 L 26 -182 Z" fill={p === 'jas' ? putih : d.bajuAksen} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <Kerah warna={p === 'jas' ? putih : d.bajuAksen} />
        </g>
      ) : p === 'jaket' ? (
        <g>
          <path d="M -34 -186 Q 0 -168 34 -186 L 30 -164 Q 0 -150 -30 -164 Z" fill={nada(d.baju, -0.12)} stroke={GARIS} strokeWidth={3.5} />
          <path d="M 0 -160 L 0 10" stroke={nada(d.baju, -0.4)} strokeWidth={5} strokeDasharray="5 4" />
          <path d="M -60 -40 L -30 -30 M 60 -40 L 30 -30" stroke={nada(d.baju, -0.3)} strokeWidth={5} />
        </g>
      ) : (
        // kaos, rompi, celemek: leher bulat
        <path d="M -28 -180 Q 0 -146 28 -180" fill={d.kulit} stroke={nada(d.baju, -0.25)} strokeWidth={6} />
      )}
      {d.dasi && p !== 'jas-lab' ? <Dasi warna={d.dasi} /> : null}
      {/* ikat pinggang untuk kemeja / seragam */}
      {kemeja ? <rect x={-72} y={-10} width={144} height={16} rx={4} fill={d.sabuk} stroke={GARIS} strokeWidth={3.5} /> : null}
      {kemeja ? <rect x={-10} y={-12} width={20} height={20} rx={3} fill="#c0c6cc" stroke={GARIS} strokeWidth={2.5} /> : null}
      {p === 'kemeja' ? <path d="M 16 -140 L 46 -140 L 46 -112 L 16 -112 Z" fill="none" stroke={nada(d.baju, -0.25)} strokeWidth={3} /> : null}
      {p === 'seragam' || p === 'loreng' ? (
        <g>
          {[[-48, -144], [16, -144]].map(([x, y]) => (
            <g key={x}>
              <rect x={x} y={y} width={32} height={30} rx={3} fill={nada(d.baju, -0.08)} stroke={GARIS} strokeWidth={3} />
              <path d={`M ${x} ${y + 8} L ${x + 32} ${y + 8}`} stroke={GARIS} strokeWidth={2.5} />
            </g>
          ))}
          <rect x={-62} y={-182} width={30} height={12} rx={4} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} transform="rotate(14 -47 -176)" />
          <rect x={34} y={-182} width={30} height={12} rx={4} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} transform="rotate(-14 49 -176)" />
          <rect x={18} y={-160} width={30} height={9} fill="#1e1e22" />
        </g>
      ) : null}
      {p === 'jas' ? (
        <g>
          <path d="M -26 -182 L -4 -110 L -20 -120 L -40 -168 Z M 26 -182 L 4 -110 L 20 -120 L 40 -168 Z" fill={nada(d.baju, -0.15)} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
          {[-90, -60].map((y) => <circle key={y} cx={4} cy={y} r={5} fill={nada(d.baju, -0.35)} stroke={GARIS} strokeWidth={2} />)}
          <path d="M 22 -60 L 56 -64" stroke={nada(d.baju, -0.3)} strokeWidth={4} />
          <path d="M -44 -148 l 16 -2 l -2 10 Z" fill={d.bajuAksen} />
        </g>
      ) : null}
      {p === 'jas-lab' ? (
        <g>
          <path d="M -28 -182 L -2 -100 L -18 -110 L -44 -168 Z M 28 -182 L 2 -100 L 18 -110 L 44 -168 Z" fill={nada(d.baju, -0.06)} stroke={GARIS} strokeWidth={3} strokeLinejoin="round" />
          <path d="M 0 -100 L 0 14" stroke={nada(d.baju, -0.2)} strokeWidth={4} />
          <rect x={22} y={-60} width={34} height={30} fill="none" stroke={nada(d.baju, -0.25)} strokeWidth={3} />
          <path d="M 30 -66 L 30 -50" stroke="#2f5a9a" strokeWidth={5} />
        </g>
      ) : null}
      {p === 'rompi' ? (
        <g>
          <path d="M -54 -172 Q -68 -90 -74 14 L -12 14 L -14 -150 Q -30 -176 -54 -172 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 54 -172 Q 68 -90 74 14 L 12 14 L 14 -150 Q 30 -176 54 -172 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[-100, -44].map((y) => (
            <g key={y}>
              <rect x={-70} y={y} width={56} height={14} fill="#e8e8e0" stroke={GARIS} strokeWidth={2.5} />
              <rect x={14} y={y} width={58} height={14} fill="#e8e8e0" stroke={GARIS} strokeWidth={2.5} />
            </g>
          ))}
        </g>
      ) : null}
      {p === 'celemek' ? (
        <g>
          <path d="M -24 -178 L -30 -140 M 24 -178 L 30 -140" stroke={nada(d.bajuAksen, -0.2)} strokeWidth={5} />
          <path d="M -34 -140 L 34 -140 L 44 -80 L 50 92 Q 0 102 -50 92 L -44 -80 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -60 -80 L 60 -80" stroke={nada(d.bajuAksen, -0.25)} strokeWidth={8} />
          <rect x={-22} y={-40} width={44} height={30} fill="none" stroke={nada(d.bajuAksen, -0.25)} strokeWidth={3} />
        </g>
      ) : null}
      {d.reflektif ? (
        <g>
          {[-110, -50].map((y) => (
            <g key={y}>
              <rect x={-74} y={y} width={148} height={16} fill="#e8e8e0" stroke={GARIS} strokeWidth={2.5} />
              <rect x={-74} y={y - 5} width={148} height={5} fill="#e8c547" />
            </g>
          ))}
        </g>
      ) : null}
      {p === 'kaos' && d.bajuAksen ? <circle cx={14} cy={-120} r={18} fill={d.bajuAksen} stroke={GARIS} strokeWidth={3} /> : null}
    </g>
  );
}

/** Gamis, abaya & bisht (jubah luar berlis emas) — busana Arab. */
function PakaianArab({d, g}: {d: DesainKarakter; g: number}) {
  const p = d.pakaian;
  const gelap = nada(p === 'bisht' ? d.celana : d.baju, -0.3);
  return (
    <g>
      <path d="M -24 -180 Q 0 -160 24 -180" fill={d.kulit} stroke={gelap} strokeWidth={5} />
      {p === 'abaya' ? (
        <path d="M 4 -166 L 6 14" stroke={d.bajuAksen} strokeWidth={7} />
      ) : (
        <g>
          <path d="M 2 -166 L 2 -104" stroke={gelap} strokeWidth={3.5} />
          {[-150, -134, -118].map((y) => <circle key={y} cx={2} cy={y} r={3.5} fill={gelap} />)}
        </g>
      )}
      {p === 'bisht' ? (
        <g>
          <path d="M -54 -172 Q -70 -90 -76 14 L -24 14 Q -22 -90 -20 -178 Z" fill={d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M 54 -172 Q 70 -90 76 14 L 34 14 Q 30 -90 24 -178 Z" fill={nada(d.baju, -0.08)} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          <path d="M -20 -178 Q -22 -90 -24 14 M 24 -178 Q 30 -90 34 14" fill="none" stroke={d.bajuAksen} strokeWidth={8} />
          <path d="M -40 -186 Q 0 -200 40 -186" fill="none" stroke={d.bajuAksen} strokeWidth={8} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

/** Senjata bersarung yang tersandang di pinggang (pedang Arab, keris, golok, …). */
function SenjataPinggang({id, dihunus, sabuk, g}: {id: string; dihunus: boolean; sabuk: string; g: number}) {
  const s = SENJATA_PER_ID[id];
  if (!s || ['tombak', 'trisula', 'busur', 'sumpit', 'perisai', 'kapak'].includes(s.bentuk)) return null;
  const pendek = ['keris', 'badik', 'rencong', 'kerambit', 'piso'].includes(s.bentuk);
  const lengkung = ['saif', 'klewang', 'golok', 'mandau', 'celurit'].includes(s.bentuk);
  const kulit = '#4a2a18';
  const emas = s.warna?.hiasan ?? '#e0b245';
  const ujung = pendek ? 'M 22 -72 Q -6 -20 -30 20' : lengkung ? 'M 22 -72 Q -24 10 -70 92 Q -80 108 -94 102' : 'M 22 -72 L -66 104';
  return (
    <g>
      <rect x={-72} y={-80} width={144} height={14} rx={6} fill={sabuk} stroke={GARIS} strokeWidth={3} />
      <path d={ujung} fill="none" stroke={GARIS} strokeWidth={24} strokeLinecap="round" />
      <path d={ujung} fill="none" stroke={kulit} strokeWidth={16} strokeLinecap="round" />
      <path d={ujung} fill="none" stroke={emas} strokeWidth={16} strokeDasharray={pendek ? '10 60 10 400' : '10 70 10 50 12 400'} />
      {!dihunus ? (
        <g transform="translate(26 -76) rotate(-128)">
          <rect x={-22} y={-8} width={44} height={14} rx={5} fill={emas} stroke={GARIS} strokeWidth={3} />
          <path d="M -8 -6 L -8 -54 Q 0 -64 8 -54 L 8 -6 Z" fill={s.warna?.gagang ?? '#3a2418'} stroke={GARIS} strokeWidth={3} />
          <circle cx={0} cy={-58} r={8} fill={emas} stroke={GARIS} strokeWidth={2.5} />
        </g>
      ) : null}
    </g>
  );
}

/** Badan tampak dari belakang: punggung polos (tanpa kancing/kerah/lencana depan), sabuk bila ada. */
function Punggung({d, g, napas}: {d: DesainKarakter; g: number; napas: number}) {
  // dari belakang jubah luar (bisht) menutupi seluruh punggung
  const warna = d.baju;
  const arab = d.pakaian === 'gamis' || d.pakaian === 'abaya' || d.pakaian === 'bisht';
  return (
    <g transform={`scale(1 ${napas})`}>
      <rect x={-15} y={-196} width={30} height={30} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      <path d={TORSO} fill={warna} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      <path d="M 0 -176 L 0 10" stroke={nada(warna, -0.14)} strokeWidth={4} opacity={0.7} />
      <path d="M -40 -150 Q 0 -134 40 -150" fill="none" stroke={nada(warna, -0.14)} strokeWidth={4} opacity={0.6} />
      {!arab && !MODERN.includes(d.pakaian ?? 'baju') ? <rect x={-70} y={-84} width={140} height={22} rx={8} fill={d.sabuk} stroke={GARIS} strokeWidth={g} /> : null}
      {d.pinggang ? <SenjataPinggang id={d.pinggang} dihunus={false} sabuk={d.sabuk} g={g} /> : null}
    </g>
  );
}

function Badan({d, g, napas, dipegang}: {d: DesainKarakter; g: number; napas: number; dipegang?: string}) {
  const modern = MODERN.includes(d.pakaian ?? 'baju');
  const arab = d.pakaian === 'gamis' || d.pakaian === 'abaya' || d.pakaian === 'bisht';
  return (
    <g transform={`scale(1 ${napas})`}>
      <rect x={-15} y={-196} width={30} height={30} fill={d.kulit} stroke={GARIS} strokeWidth={g} />
      <path d={TORSO} fill={d.pakaian === 'bisht' ? d.celana : d.baju} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
      <path d="M -54 -172 Q -70 -90 -76 14 L -30 14 Q -40 -90 -30 -178 Z" fill="#000" opacity={0.12} />
      {arab ? (
        <PakaianArab d={d} g={g} />
      ) : modern ? (
        <PakaianModern d={d} g={g} />
      ) : (
        <g>
          <path d="M -24 -178 L 0 -126 L 24 -178 Z" fill={d.kulit} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M -30 -180 L 0 -116 L 30 -180" fill="none" stroke={d.bajuAksen} strokeWidth={10} strokeLinejoin="round" />
          <path d="M 0 -116 L 0 -70" stroke={d.bajuAksen} strokeWidth={6} />
          <rect x={-70} y={-84} width={140} height={22} rx={8} fill={d.sabuk} stroke={GARIS} strokeWidth={g} />
          <path d="M 26 -64 L 18 -26 L 34 -30 L 38 -64 Z" fill={d.sabuk} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      )}
      {d.pakaian === 'zirah' ? (
        <g>
          <path d="M -58 -170 Q -66 -120 -62 -88 L 62 -88 Q 66 -120 58 -170 Q 0 -150 -58 -170 Z" fill={d.bajuAksen} stroke={GARIS} strokeWidth={g} strokeLinejoin="round" />
          {[-150, -126, -104].map((y) => (
            <path key={y} d={`M -56 ${y} Q 0 ${y + 10} 56 ${y}`} fill="none" stroke={nada(d.bajuAksen, -0.3)} strokeWidth={4} />
          ))}
          <ellipse cx={-58} cy={-166} rx={30} ry={20} fill={nada(d.bajuAksen, 0.15)} stroke={GARIS} strokeWidth={g} />
          <ellipse cx={58} cy={-166} rx={30} ry={20} fill={nada(d.bajuAksen, 0.15)} stroke={GARIS} strokeWidth={g} />
        </g>
      ) : null}
      {d.selendang ? (
        <path d="M -50 -176 L -34 -180 L 70 -70 L 60 -20 L 44 -24 L 52 -70 Z" fill={d.selendang} stroke={GARIS} strokeWidth={3.5} strokeLinejoin="round" />
      ) : null}
      {d.kalung ? (
        <g>
          <path d="M -30 -176 Q 0 -120 30 -176" fill="none" stroke={d.kalung} strokeWidth={8} strokeLinecap="round" />
          <circle cx={0} cy={-136} r={9} fill={d.kalung} stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
      {d.pinggang ? <SenjataPinggang id={d.pinggang} dihunus={dipegang === d.pinggang} sabuk={d.sabuk} g={g} /> : null}
      {d.lencana ? <path d="M -40 -150 l 10 -6 l 10 6 l 0 12 l -10 8 l -10 -8 Z" fill={d.lencana} stroke={GARIS} strokeWidth={2.5} strokeLinejoin="round" /> : null}
      {d.gantungan && d.gantungan !== 'tidak' ? <Gantungan jenis={d.gantungan} /> : null}
      {d.tambalan ? (
        <g>
          <rect x={-46} y={-140} width={30} height={26} fill={nada(d.baju, 0.25)} stroke={GARIS} strokeWidth={3} transform="rotate(-8 -31 -127)" />
          <path d="M -44 -136 l 26 -4 M -42 -122 l 26 -4" stroke={GARIS} strokeWidth={2} strokeDasharray="4 4" />
          <rect x={28} y={-40} width={26} height={22} fill={nada(d.baju, -0.2)} stroke={GARIS} strokeWidth={3} transform="rotate(10 41 -29)" />
          <path d="M -60 10 l 10 -14 l 8 14 M 40 10 l 8 -12 l 8 12" fill="none" stroke={GARIS} strokeWidth={3} />
        </g>
      ) : null}
    </g>
  );
}

function Aura({kuat, warna, t}: {kuat: number; warna: string; t: number}) {
  if (kuat <= 0.01) return null;
  const id = `aura-${warna.replace('#', '')}`;
  return (
    <g opacity={kuat}>
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={warna} stopOpacity={0.55} />
          <stop offset="60%" stopColor={warna} stopOpacity={0.18} />
          <stop offset="100%" stopColor={warna} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-280} rx={260 + Math.sin(t * 5) * 14} ry={360 + Math.sin(t * 4) * 16} fill={`url(#${id})`} />
    </g>
  );
}

/**
 * Nabi, rasul & malaikat tidak digambar wujudnya: hadir sebagai cahaya (nur) yang lembut.
 * Ucapannya tetap terdengar; cahaya berdenyut pelan saat ia berbicara.
 */
function Nur({t, seed, bicara}: {t: number; seed: number; bicara: number}) {
  const denyut = 1 + Math.sin(t * 1.6 + seed) * 0.05 + bicara * 0.12;
  return (
    <g>
      <ellipse cx={0} cy={0} rx={150} ry={22} fill="#fff6c8" opacity={0.35} />
      <path d="M -70 -900 L 70 -900 L 130 0 L -130 0 Z" fill="#fff8d8" opacity={0.12} />
      <Pendar cx={0} cy={-260} rx={300 * denyut} ry={420 * denyut} warna="#ffe9a0" op={0.55} />
      <Pendar cx={0} cy={-280} rx={150 * denyut} ry={220 * denyut} warna="#fffbea" op={0.8} />
      {Array.from({length: 12}).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + t * 0.25;
        const r1 = 120;
        const r2 = 260 + 30 * Math.sin(t * 2 + i);
        return <line key={i} x1={Math.cos(a) * r1} y1={-280 + Math.sin(a) * r1 * 1.3} x2={Math.cos(a) * r2} y2={-280 + Math.sin(a) * r2 * 1.3} stroke="#fff4c0" strokeWidth={8} strokeLinecap="round" opacity={0.35 + 0.2 * Math.sin(t * 3 + i)} />;
      })}
      {Array.from({length: 10}).map((_, i) => (
        <circle key={i} cx={Math.sin(t * 0.8 + i * 2.1) * 140} cy={-120 - ((t * 50 + i * 47) % 380)} r={5 + (i % 3) * 2} fill="#fffbe0" opacity={0.7} />
      ))}
    </g>
  );
}

/**
 * Wajah nabi ditutup sinar (seperti lukisan miniatur Islam): api cahaya di belakang kepala,
 * wajah tertutup cakram cahaya bertuliskan nama/gelar dalam huruf Arab (bawaan "نبي").
 * Koordinat lokal kepala: pusat (0,0), jari-jari 90, wajah menghadap +x.
 */
function ApiCahayaKepala({t, bicara}: {t: number; bicara: number}) {
  const k = 1 + Math.sin(t * 2.2) * 0.04 + bicara * 0.06;
  const id = 'api-cahaya-kepala';
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="50%" cy="62%" r="60%">
          <stop offset="0%" stopColor="#fffbe6" />
          <stop offset="45%" stopColor="#ffe48a" />
          <stop offset="100%" stopColor="#f2a93b" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Pendar cx={4} cy={0} rx={190 * k} ry={190 * k} warna="#ffe9a0" op={0.55} />
      <path
        transform={`translate(4 30) scale(${k})`}
        d={`M -150 0 Q -170 -120 -90 -190 Q -60 -230 ${-20 + Math.sin(t * 3) * 10} -300 Q 0 -340 ${10 + Math.sin(t * 2.6) * 12} -300 Q 60 -230 90 -190 Q 170 -120 150 0 Q 120 100 0 110 Q -120 100 -150 0 Z`}
        fill={`url(#${id})`}
        opacity={0.95}
      />
    </g>
  );
}

function CadarCahaya({t, bicara, tulisan, balik}: {t: number; bicara: number; tulisan: string; balik: boolean}) {
  const k = 1 + Math.sin(t * 1.7) * 0.03 + bicara * 0.05;
  const id = 'cadar-cahaya';
  return (
    <g>
      <defs>
        <radialGradient id={id} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#fff6d0" />
          <stop offset="100%" stopColor="#ffd970" />
        </radialGradient>
      </defs>
      {Array.from({length: 16}).map((_, i) => {
        const a = (i / 16) * Math.PI * 2 + t * 0.3;
        const r2 = 128 + 14 * Math.sin(t * 2.4 + i);
        return <line key={i} x1={8 + Math.cos(a) * 70} y1={18 + Math.sin(a) * 64} x2={8 + Math.cos(a) * r2} y2={18 + Math.sin(a) * r2 * 0.9} stroke="#fff1b0" strokeWidth={7} strokeLinecap="round" opacity={0.45 + 0.25 * Math.sin(t * 3 + i)} />;
      })}
      <ellipse cx={8} cy={18} rx={90 * k} ry={80 * k} fill={`url(#${id})`} stroke="#f0c75a" strokeWidth={4} />
      <g transform={`translate(8 22) scale(${balik ? -1 : 1} 1)`}>
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          direction="rtl"
          fontSize={tulisan.length > 4 ? 44 : 64}
          fontWeight={700}
          fontFamily="'Amiri', 'Scheherazade New', 'Noto Naskh Arabic', 'Traditional Arabic', 'Arabic Typesetting', 'Segoe UI', Tahoma, Arial, 'DejaVu Sans', sans-serif"
          fill="#9a6a12"
          stroke="#fff8dc"
          strokeWidth={2}
          paintOrder="stroke"
          // ditulis sebagai kode angka (&#x...;) agar tetap huruf Arab di mana pun file ini dibuka
          dangerouslySetInnerHTML={{__html: [...tulisan].map((c) => `&#x${c.codePointAt(0)!.toString(16)};`).join('')}}
        />
      </g>
    </g>
  );
}

/** Tali yang mengikat tubuh (lengan rapat ke badan) & pergelangan kaki. */
function TaliIkat({hipY, badan, g}: {hipY: number; badan: number; g: number}) {
  const tali = '#b88a4e';
  const lilit = (y: number, w: number, i: number) => (
    <g key={i}>
      <path d={`M ${-w} ${y + 6} Q 0 ${y + 20} ${w} ${y + 4}`} fill="none" stroke={GARIS} strokeWidth={16 + g} strokeLinecap="round" />
      <path d={`M ${-w} ${y + 6} Q 0 ${y + 20} ${w} ${y + 4}`} fill="none" stroke={tali} strokeWidth={14} strokeLinecap="round" />
      <path d={`M ${-w + 20} ${y + 8} Q 0 ${y + 18} ${w - 20} ${y + 6}`} fill="none" stroke="#d9b277" strokeWidth={3} strokeDasharray="10 12" />
    </g>
  );
  return (
    <g>
      <g transform={`translate(0 ${hipY}) rotate(${badan})`}>
        {[-150, -105, -60].map((y, i) => lilit(y, 82, i))}
        {/* simpul */}
        <circle cx={70} cy={-96} r={12} fill={tali} stroke={GARIS} strokeWidth={4} />
        <path d="M 70 -86 L 78 -50 M 70 -86 L 60 -54" stroke={tali} strokeWidth={8} strokeLinecap="round" />
      </g>
      {lilit(-52, 52, 9)}
    </g>
  );
}

const WARNA_SAJADAH = ['#9b1d2a', '#1f6b47', '#1d4e89', '#6b2a7a', '#8a5a14'];
const sajadahWarna = (seed: number) => WARNA_SAJADAH[Math.abs(Math.round(seed * 7)) % WARNA_SAJADAH.length];

/** Menoleh salam: kanan = kepala sedikit dipipihkan, kiri = wajah dibalik ke belakang. */
function skalaToleh(toleh?: number): string {
  if (!toleh) return '';
  if (toleh > 0) return `translate(${10 * toleh} 0) scale(${1 - 0.1 * toleh} 1)`;
  const s = -toleh;
  const sx = (s < 0.5 ? 1 : -1) * (0.72 + 0.28 * Math.abs(2 * s - 1));
  return `translate(${-10 * s} 0) scale(${sx} 1)`;
}

/** Warna kain panjang (gamis/abaya/jubah/kain) bila tokoh memakainya. */
function warnaKainPanjang(d: DesainKarakter): string | undefined {
  if (d.pakaian === 'jubah' || d.pakaian === 'gamis' || d.pakaian === 'abaya' || d.pakaian === 'bisht') return d.baju;
  if (d.pakaian === 'kain') return d.celana;
  return undefined;
}

/** Kain panjang yang mengikuti paha & betis saat berlutut, sujud, atau duduk di antara dua sujud. */
function KainLipat({d, hipY, p, g}: {d: DesainKarakter; hipY: number; p: {kakiDepan: Kaki; kakiBelakang: Kaki}; g: number}) {
  const warna = warnaKainPanjang(d)!;
  const ruas = (x0: number, k: Kaki) => {
    const R = Math.PI / 180;
    const lx = x0 + Math.sin(k.paha * R) * 78;
    const ly = hipY + Math.cos(k.paha * R) * 78;
    const ax = lx + Math.sin((k.paha + k.lutut) * R) * 60;
    const ay = ly + Math.cos((k.paha + k.lutut) * R) * 60;
    return `M ${x0} ${hipY} L ${lx} ${ly} L ${ax} ${ay}`;
  };
  const jalur = `${ruas(-24, p.kakiBelakang)} ${ruas(24, p.kakiDepan)}`;
  return (
    <g>
      <path d={jalur} fill="none" stroke={GARIS} strokeWidth={62 + g * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M -64 ${hipY - 14} L 64 ${hipY - 14} L 46 ${hipY + 30} L -46 ${hipY + 30} Z`} fill={warna} stroke={GARIS} strokeWidth={g} />
      <path d={jalur} fill="none" stroke={warna} strokeWidth={62} strokeLinecap="round" strokeLinejoin="round" />
      <path d={ruas(24, p.kakiDepan)} fill="none" stroke={nada(warna, -0.12)} strokeWidth={3} strokeDasharray="20 16" />
    </g>
  );
}

// ───────── Karakter lengkap ─────────
export const Karakter: React.FC<PropsKarakter> = ({desain: dAsli, ekspresi, aksi, t, mulut, memegangPedang, senjata, garis = 5, seed = 1, duduk, balik = false, arah}) => {
  const d = perbaruiDesainNabi(dAsli);
  const tulisanWajah = d.wajahCahaya?.trim();
  const dipegang = senjata && senjata !== 'tidak' ? senjata : memegangPedang ? 'pedang' : undefined;
  if (d.wujud === 'burung') return <Burung d={d} ekspresi={ekspresi} aksi={aksi} t={t} mulut={mulut} bawa={dipegang} garis={garis} seed={seed} />;
  const p = hitungPose(aksi, t, seed, duduk);
  const ibadahDuduk = aksi === 'mengaji' || aksi === 'bertasbih';
  const sedangDuduk = ibadahDuduk || (Boolean(duduk || aksi === 'duduk') && !['berjalan', 'berlari', 'melompat', 'jatuh', 'meditasi', 'sholat'].includes(aksi));
  // sholat: saat berlutut/sujud/duduk, kain panjang mengikuti lipatan kaki
  const kainLipat = aksi === 'sholat' && p.naik > 12;
  const dikursi = duduk === 'kursi' || duduk === 'singgasana';
  // melafalkan bacaan: bibir bergerak pelan walau narasi diam
  if (aksi === 'mengaji') mulut = Math.max(mulut, 0.1 + 0.16 * Math.abs(Math.sin(t * 7.3 + seed)));
  else if (aksi === 'bertasbih') mulut = Math.max(mulut, 0.06 + 0.12 * Math.abs(Math.sin(t * 5.4 + seed)));
  else if (aksi === 'sholat' && p.tahap !== 'sujud' && p.tahap !== 'berlutut') mulut = Math.max(mulut, 0.04 + 0.08 * Math.abs(Math.sin(t * 6.1 + seed)));
  // jubah kebesaran: dari desain, atau otomatis untuk tokoh bermahkota (raja, ratu, pangeran)
  const jubah = d.jubahBesar ?? (d.tutupKepala === 'mahkota' && !d.tembus ? nada(d.baju, -0.28) : '');
  // kedip: tiap ~3.3 detik, 4 frame, fase berbeda tiap karakter
  const periode = 3.1 + (seed % 5) * 0.23;
  const u = (t + seed * 0.77) % periode;
  let kedip = ekspresi === 'terkejut' ? 1 : u < 0.06 ? 1 - u / 0.06 : u < 0.13 ? (u - 0.06) / 0.07 : 1;
  // khusyuk: mata terpejam saat rukuk & sujud, setengah terpejam saat mengaji/bertasbih
  if (aksi === 'sholat' && (p.tahap === 'rukuk' || p.tahap === 'sujud')) kedip = 0;
  else if (aksi === 'mengaji') kedip = Math.min(kedip, 0.62);
  else if (aksi === 'bertasbih') kedip = Math.min(kedip, 0.3);
  const g = garis;
  const hipY = -150;
  const roh = Boolean(d.tembus);
  const warnaAura = roh ? '#8ff3ff' : '#ffd36b';
  const auraKuat = roh ? Math.max(0.6, p.aura) : p.aura;
  // tampak depan / belakang: tubuh simetris (tanpa sisi gelap lengan & kaki belakang)
  const lurus = arah === 'depan' || arah === 'belakang';

  const tubuh = (
    <g transform={`translate(${p.geser} ${p.naik})`}>
      <Aura kuat={auraKuat} warna={warnaAura} t={t} />
      {jubah ? (
        <g transform={`translate(0 ${hipY}) rotate(${p.badan})`}>
          <JubahBesar warna={jubah} tepi={d.bajuAksen} g={g} t={t} duduk={sedangDuduk} gerak={['berjalan', 'berlari'].includes(aksi) ? 1 : 0.2} />
        </g>
      ) : null}
      {/* lengan belakang (tampak samping saja; tampak depan/belakang kedua lengan di sisi badan, digambar setelah badan) */}
      {!lurus ? (
        <g transform={`rotate(${p.badan} 0 ${hipY})`}>
          <LenganSvg x={-50} y={hipY - 160} l={p.belakang} d={{...d, baju: nada(d.baju, -0.18), kulit: nada(d.kulit, -0.12)}} g={g} t={t} />
        </g>
      ) : null}
      {/* kaki */}
      {roh ? (
        <path
          d={`M -70 ${hipY + 8} Q -60 ${hipY + 80} ${-10 + Math.sin(t * 3) * 20} ${hipY + 150} Q ${30 + Math.sin(t * 3 + 1) * 24} ${hipY + 90} 70 ${hipY + 8} Z`}
          fill={d.baju}
          opacity={0.75}
          stroke={GARIS}
          strokeWidth={g}
        />
      ) : (
        <g>
          {lurus ? (
            <g transform="scale(-1 1)">
              <KakiSvg x={24} y={hipY} k={p.kakiBelakang} d={d} g={g} />
            </g>
          ) : (
            <KakiSvg x={-24} y={hipY} k={p.kakiBelakang} d={{...d, celana: nada(d.celana, -0.18), sepatu: nada(d.sepatu, -0.15)}} g={g} />
          )}
          <KakiSvg x={24} y={hipY} k={p.kakiDepan} d={d} g={g} />
          {kainLipat && warnaKainPanjang(d) ? <KainLipat d={d} hipY={hipY} p={p} g={g} /> : null}
        </g>
      )}
      {!roh && !(kainLipat && warnaKainPanjang(d)) ? (
        <g transform={`translate(0 ${hipY})`}>
          <Bawahan d={d} g={g} t={t} gerak={['berjalan', 'berlari'].includes(aksi) ? 1 : 0.15} duduk={sedangDuduk || kainLipat} belakang={arah === 'belakang'} />
        </g>
      ) : null}
      <g transform={`translate(0 ${hipY}) rotate(${p.badan})`}>
        {arah === 'belakang' ? <Punggung d={d} g={g} napas={p.napas} /> : <Badan d={d} g={g} napas={p.napas} dipegang={dipegang} />}
        <g transform={`translate(${lurus ? 0 : 4} ${-180 * p.napas}) rotate(${p.kepala}) translate(${lurus ? 0 : 6} -86) ${lurus ? '' : skalaToleh(p.toleh)}`}>
          {tulisanWajah ? <ApiCahayaKepala t={t} bicara={mulut} /> : null}
          {(aksi === 'sholat' && p.tahap === 'sujud') || arah === 'belakang' ? (
            <KepalaBelakang d={d} g={g} />
          ) : (
            <Kepala d={tulisanWajah ? {...d, jenggot: 'tidak', kumis: 'tidak'} : d} ekspresi={ekspresi} mulut={mulut} kedip={kedip} g={g} t={t} depan={arah === 'depan'} />
          )}
          {tulisanWajah && arah !== 'belakang' ? <CadarCahaya t={t} bicara={mulut} tulisan={tulisanWajah} balik={balik} /> : null}
        </g>
      </g>
      {aksi === 'mengaji' && !dikursi ? (
        <g transform={`translate(${156 - p.geser} ${-p.naik}) scale(1.4)`}>
          <Rehal t={t} />
        </g>
      ) : null}
      {aksi === 'mengaji' && dikursi && p.tanganDepan ? (
        <g transform={`translate(${p.tanganDepan[0] - 14} ${hipY + p.tanganDepan[1] + 4}) rotate(-8)`}>
          <Mushaf t={t} skala={0.85} />
        </g>
      ) : null}
      {/* tampak depan/belakang: lengan kedua di sisi kiri badan (cermin pose lengan belakang) */}
      {lurus ? (
        <g transform={`rotate(${p.badan} 0 ${hipY}) scale(-1 1)`}>
          <LenganSvg x={50} y={hipY - 160} l={p.belakang} d={d} g={g} t={t} />
        </g>
      ) : null}
      {/* lengan depan */}
      <g transform={`rotate(${p.badan} 0 ${hipY})`}>
        <LenganSvg
          x={50}
          y={hipY - 160}
          l={p.depan}
          d={d}
          g={g}
          pedang={ibadahDuduk || aksi === 'sholat' ? undefined : dipegang}
          t={t}
          badan={p.badan}
          pegangan={aksi === 'bertasbih' ? <g transform="scale(1.3)"><Tasbih t={t} /></g> : undefined}
          telunjuk={(aksi === 'sholat' && p.tahap === 'tasyahud') || aksi === 'mengaji'}
        />
      </g>
      {aksi === 'terikat' || aksi === 'dilontarkan' ? <TaliIkat hipY={hipY} badan={p.badan} g={g} /> : null}
    </g>
  );

  if (d.cahaya) return <Nur t={t} seed={seed} bicara={mulut} />;
  const skalaBayangan = Math.max(0.4, 1 + Math.min(0, p.naik) / 220);
  return (
    <g>
      {aksi === 'sholat' ? <Sajadah warna={sajadahWarna(seed)} /> : null}
      {!roh ? <ellipse cx={aksi === 'sholat' ? p.geser + Math.max(0, p.badan) * 1.1 : 0} cy={4} rx={(95 + (aksi === 'sholat' ? Math.max(0, p.badan) : 0)) * skalaBayangan} ry={16 * skalaBayangan} fill="#000" opacity={0.28} /> : null}
      {roh ? (
        <g opacity={0.86} style={{filter: `drop-shadow(0 0 18px ${alfa('#8ff3ff', 0.9)})`}} transform={`translate(0 ${-30 + Math.sin(t * 1.8) * 10})`}>
          {tubuh}
        </g>
      ) : (
        tubuh
      )}
    </g>
  );
};
