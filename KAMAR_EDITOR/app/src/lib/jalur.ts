import fs from 'node:fs';
import path from 'node:path';
import {ROOT} from '../env-setup';

export {ROOT};
export const PROYEK = path.join(ROOT, 'proyek');
export const PUSTAKA = path.join(ROOT, 'pustaka');
export const CACHE = path.join(ROOT, 'cache');
export const LOG = path.join(ROOT, 'log');
export const REFERENSI = path.join(ROOT, 'referensi');
export const APP = path.join(ROOT, 'app');

export const SUBFOLDER_PROYEK = ['suara', 'sfx', 'musik', 'aset', 'subtitle', 'render', 'unduhan'] as const;

export function slug(teks: string): string {
  return (
    teks
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'proyek'
  );
}

export function folderProyek(nama: string): string {
  const p = path.join(PROYEK, nama);
  if (!p.startsWith(PROYEK + path.sep)) throw new Error('Nama proyek tidak valid');
  return p;
}

export function siapkanFolderProyek(nama: string): string {
  const dir = folderProyek(nama);
  for (const s of SUBFOLDER_PROYEK) fs.mkdirSync(path.join(dir, s), {recursive: true});
  return dir;
}

export function pastikan(dir: string): string {
  fs.mkdirSync(dir, {recursive: true});
  return dir;
}

export function bacaJson<T>(file: string, bawaan?: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (e) {
    if (bawaan !== undefined) return bawaan;
    throw e;
  }
}

export function tulisJson(file: string, data: unknown): void {
  pastikan(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}
