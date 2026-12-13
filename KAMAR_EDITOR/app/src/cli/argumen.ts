// Parser argumen sederhana: posisi + --kunci=nilai / --kunci nilai / --bendera
export function uraiArgumen(argv: string[]): {posisi: string[]; opsi: Record<string, string | true>} {
  const posisi: string[] = [];
  const opsi: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      if (v !== undefined) opsi[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['nama', 'gaya', 'voice', 'proyek', 'durasi'].includes(k)) opsi[k] = argv[++i];
      else opsi[k] = true;
    } else posisi.push(a);
  }
  return {posisi, opsi};
}
