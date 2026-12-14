// Parser argumen sederhana: posisi + --kunci=nilai / --kunci nilai / --bendera
export function uraiArgumen(argv: string[]): {posisi: string[]; opsi: Record<string, string | true>} {
  const posisi: string[] = [];
  const opsi: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      if (v !== undefined) opsi[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['nama', 'gaya', 'voice', 'proyek', 'durasi', 'naskah', 'impor', 'judul', 'sesuaikan', 'nada', 'inspirasi', 'jenis', 'catatan'].includes(k)) opsi[k] = argv[++i];
      else opsi[k] = true;
    } else posisi.push(a);
  }
  return {posisi, opsi};
}

/** "2m", "2", "120", "1.5m", "90d", "30s" → detik. Angka ≤ 10 tanpa satuan dianggap menit. */
export function bacaDurasi(v: unknown): number | undefined {
  if (typeof v !== 'string') return undefined;
  const m = v.trim().toLowerCase().match(/^(\d+(?:[.,]\d+)?)\s*(m|menit|s|d|detik)?$/);
  if (!m) {
    console.log(`⚠ --durasi "${v}" tidak dikenal, memakai 1 menit.`);
    return undefined;
  }
  const n = parseFloat(m[1].replace(',', '.'));
  const detik = m[2]?.startsWith('m') || (!m[2] && n <= 10) ? n * 60 : n;
  return Math.round(detik);
}
