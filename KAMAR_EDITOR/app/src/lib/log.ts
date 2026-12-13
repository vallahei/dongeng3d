import fs from 'node:fs';
import path from 'node:path';
import {LOG, pastikan} from './jalur';

function sensor(teks: string): string {
  const key = process.env.ELEVENLABS_API_KEY;
  let t = teks;
  if (key && key.length > 6) t = t.split(key).join('***');
  const ak = process.env.ANTHROPIC_API_KEY;
  if (ak && ak.length > 6) t = t.split(ak).join('***');
  return t.replace(/(xi-api-key|x-api-key|authorization)["':\s=]+[^\s"',}]+/gi, '$1: ***');
}

function tambah(file: string, baris: string) {
  pastikan(LOG);
  fs.appendFileSync(path.join(LOG, file), sensor(baris) + '\n');
}

export function logError(konteks: string, err: unknown) {
  const pesan = err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);
  tambah('error.log', `[${new Date().toISOString()}] ${konteks}: ${pesan}`);
}

export function logBiaya(jenis: 'tts' | 'sfx', karakter: number, ket: string) {
  tambah('biaya-elevenlabs.log', `${new Date().toISOString()}\t${jenis}\t${karakter}\t${ket}`);
}

export function logKeputusan(teks: string) {
  tambah('keputusan.md', `- ${new Date().toISOString().slice(0, 10)} — ${teks}`);
}

export const info = (...a: unknown[]) => console.log('•', ...a);
export const sukses = (...a: unknown[]) => console.log('✔', ...a);
export const peringatan = (...a: unknown[]) => console.log('⚠', ...a);
