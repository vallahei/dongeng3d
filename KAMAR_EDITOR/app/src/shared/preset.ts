import type {GayaSubtitle, Partikel} from './tipe';

export interface PresetGaya {
  id: string;
  nama: string;
  deskripsi: string;
  /** Lapisan warna di atas seluruh adegan (color grading sederhana). */
  tint: string;
  tintBlend: 'multiply' | 'soft-light' | 'overlay' | 'color' | 'screen';
  tintOpacity: number;
  vignette: number; // 0..1
  grain: number; // 0..1
  saturasi: number; // filter saturate()
  kontras: number;
  garisTepi: number; // ketebalan outline karakter
  partikelBawaan: Partikel;
  subtitle: GayaSubtitle;
  musik: {skala: 'pentatonik' | 'minor' | 'mayor' | 'horor'; tempo: number; drum: boolean};
}

const SUB_DASAR: GayaSubtitle = {
  font: 'Baloo 2',
  ukuran: 78,
  warna: '#FFFFFF',
  warnaSorot: '#FFD23F',
  warnaGaris: '#111111',
  posisiY: 0.72,
  sorotKata: true,
  kataPerBaris: 3,
  hurufBesar: true,
};

export const PRESET: Record<string, PresetGaya> = {
  'kartun-flat': {
    id: 'kartun-flat',
    nama: 'Kartun Flat',
    deskripsi: 'Animasi 2D flat yang rapi, warna cerah, outline tegas.',
    tint: '#ffffff',
    tintBlend: 'soft-light',
    tintOpacity: 0,
    vignette: 0.25,
    grain: 0,
    saturasi: 1.05,
    kontras: 1,
    garisTepi: 5,
    partikelBawaan: 'debu',
    subtitle: SUB_DASAR,
    musik: {skala: 'mayor', tempo: 90, drum: false},
  },
  kultivasi: {
    id: 'kultivasi',
    nama: 'Cerita Kultivasi / Fantasi Timur',
    deskripsi: 'Nuansa fantasi timur: emas, giok, kabut, cahaya energi.',
    tint: '#ffb347',
    tintBlend: 'soft-light',
    tintOpacity: 0.28,
    vignette: 0.45,
    grain: 0.04,
    saturasi: 1.1,
    kontras: 1.06,
    garisTepi: 5,
    partikelBawaan: 'cahaya',
    subtitle: {...SUB_DASAR, warnaSorot: '#FFC94A'},
    musik: {skala: 'pentatonik', tempo: 72, drum: true},
  },
  'horor-ringan': {
    id: 'horor-ringan',
    nama: 'Horor Ringan',
    deskripsi: 'Gelap kebiruan, vignette kuat, grain film, musik mencekam.',
    tint: '#2b4a7a',
    tintBlend: 'multiply',
    tintOpacity: 0.35,
    vignette: 0.7,
    grain: 0.09,
    saturasi: 0.75,
    kontras: 1.12,
    garisTepi: 5,
    partikelBawaan: 'debu',
    subtitle: {...SUB_DASAR, warnaSorot: '#FF4D4D'},
    musik: {skala: 'horor', tempo: 60, drum: true},
  },
  'dongeng-anak': {
    id: 'dongeng-anak',
    nama: 'Dongeng Anak',
    deskripsi: 'Pastel lembut, ceria, subtitle bulat besar.',
    tint: '#ffd6e8',
    tintBlend: 'soft-light',
    tintOpacity: 0.3,
    vignette: 0.12,
    grain: 0,
    saturasi: 1.15,
    kontras: 0.96,
    garisTepi: 6,
    partikelBawaan: 'kunang',
    subtitle: {...SUB_DASAR, warnaSorot: '#7CF7C5', hurufBesar: false, ukuran: 82},
    musik: {skala: 'mayor', tempo: 100, drum: false},
  },
};

export const PRESET_BAWAAN = 'kultivasi';

export function ambilPreset(id: string | undefined): PresetGaya {
  return PRESET[id ?? ''] ?? PRESET[PRESET_BAWAAN];
}
