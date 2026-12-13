// Helper warna kecil (tanpa dependensi).
function hexKeRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbKeHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Campur dua warna, t=0 → a, t=1 → b. */
export function campur(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexKeRgb(a);
  const [r2, g2, b2] = hexKeRgb(b);
  return rgbKeHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Gelapkan (t<0) atau terangkan (t>0). */
export function nada(c: string, t: number): string {
  return t < 0 ? campur(c, '#000000', -t) : campur(c, '#ffffff', t);
}

export function alfa(c: string, a: number): string {
  const [r, g, b] = hexKeRgb(c);
  return `rgba(${r},${g},${b},${a})`;
}

export const GARIS = '#1d1424';
