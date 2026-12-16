// Casting suara otomatis: setiap tokoh yang berdialog mendapat voice ElevenLabs sendiri yang cocok
// dengan profilnya (laki-laki/perempuan, muda/tua, "berat", "lembut", "serak", "tegas", …).
// Pilihan disimpan di desain tokoh (proyek + pustaka) supaya suaranya konsisten di video berikutnya.
import fs from 'node:fs';
import path from 'node:path';
import * as el from './elevenlabs';
import {PUSTAKA, bacaJson, folderProyek, pastikan, tulisJson} from './jalur';
import {tebakPerempuan} from '../shared/desainOtomatis';
import type {DesainKarakter, Storyboard} from '../shared/tipe';

/** Voice bawaan ElevenLabs (cadangan bila daftar voice akun tidak bisa dibaca). */
const CADANGAN: el.Voice[] = [
  ['9BWtsMINqrJLrRacOk9x', 'Aria', 'female', 'middle_aged', 'expressive'],
  ['CwhRBWXzGAHq8TQ4Fs17', 'Roger', 'male', 'middle_aged', 'confident'],
  ['EXAVITQu4vr4xnSDxMaL', 'Sarah', 'female', 'young', 'soft'],
  ['FGY2WhTYpPnrIDTdsKH5', 'Laura', 'female', 'young', 'upbeat'],
  ['IKne3meq5aSn9XLyUdCD', 'Charlie', 'male', 'middle_aged', 'natural'],
  ['JBFqnCBsd6RMkjVDRZzb', 'George', 'male', 'middle_aged', 'warm'],
  ['N2lVS1w4EtoT3dr4eOWO', 'Callum', 'male', 'middle_aged', 'intense'],
  ['TX3LPaxmHKxFdv7VOQHJ', 'Liam', 'male', 'young', 'articulate'],
  ['XB0fDUnXU5powFXDhCwa', 'Charlotte', 'female', 'young', 'seductive'],
  ['Xb7hH8MSUJpSbSDYk0k2', 'Alice', 'female', 'middle_aged', 'confident'],
  ['XrExE9yKIg1WjnnlVkGX', 'Matilda', 'female', 'middle_aged', 'friendly'],
  ['bIHbv24MWmeRgasZH58o', 'Will', 'male', 'young', 'friendly'],
  ['cgSgspJ2msm6clMCkdW9', 'Jessica', 'female', 'young', 'expressive'],
  ['cjVigY5qzO86Huf0OWal', 'Eric', 'male', 'middle_aged', 'friendly'],
  ['iP95p4xoKVk53GoZ742B', 'Chris', 'male', 'middle_aged', 'casual'],
  ['nPczCjzI2devNBz1zQrb', 'Brian', 'male', 'middle_aged', 'deep'],
  ['onwK4e9ZLuTAKqWW03F9', 'Daniel', 'male', 'middle_aged', 'authoritative'],
  ['pFZP5JQG7iQjIQuC4Bku', 'Lily', 'female', 'middle_aged', 'warm'],
  ['pqHfZKP75CvOlQylNhV4', 'Bill', 'male', 'old', 'trustworthy'],
].map(([voice_id, name, gender, age, description]) => ({voice_id, name, labels: {gender, age, description}, category: 'premade'}));

interface Profil {
  perempuan: boolean;
  usia: 'young' | 'middle_aged' | 'old';
  sifat: string[]; // kata kunci bahasa Inggris (cocok dengan label ElevenLabs)
}

const SIFAT: Array<[RegExp, string[]]> = [
  [/berat|dalam|bariton|bass|menggelegar|deep/, ['deep', 'gravelly', 'resonant']],
  [/serak|parau|kasar|raspy/, ['raspy', 'gravelly', 'husky']],
  [/lembut|halus|pelan|lirih|soft|gentle/, ['soft', 'gentle', 'calm', 'warm']],
  [/tegas|berwibawa|wibawa|memerintah|lantang|authoritative/, ['authoritative', 'confident', 'strong', 'deep']],
  [/hangat|ramah|bijak|warm/, ['warm', 'friendly', 'trustworthy']],
  [/ceria|riang|lincah|ceriwis|upbeat|energik/, ['upbeat', 'cheerful', 'energetic', 'playful']],
  [/licik|jahat|dingin|sinis|kejam|misterius|seram/, ['intense', 'dark', 'sly', 'mysterious', 'gravelly']],
  [/sedih|rapuh|lemah/, ['soft', 'emotional']],
  [/manis|merdu|anggun/, ['sweet', 'pleasant', 'elegant']],
];

function profil(d: DesainKarakter): Profil {
  const teks = `${d.nama} ${d.deskripsi ?? ''} ${d.profilSuara ?? ''}`.toLowerCase();
  const suara = (d.profilSuara ?? '').toLowerCase();
  const perempuan = /perempuan|wanita|female/.test(suara) ? true : /laki|pria|male/.test(suara) ? false : tebakPerempuan(d.nama, `${d.deskripsi ?? ''} ${d.profilSuara ?? ''}`);
  const tua = /\b(tua|kakek|nenek|renta|mbah|eyang|sepuh|resi|empu|pertapa|old)\b/.test(teks.replace(/\b(biru|hijau|merah|cokelat|coklat|ungu|abu) tua\b/g, '')) || ['#d8d8d4', '#bdbdb8', '#e8e6e0'].includes(d.rambut);
  const muda = /\b(muda|remaja|pemuda|gadis|anak|bocah|kecil|young)\b/.test(teks) || (d.tinggi ?? 1) < 0.85;
  const sifat = SIFAT.filter(([re]) => re.test(suara || teks)).flatMap(([, s]) => s);
  return {perempuan, usia: tua ? 'old' : muda ? 'young' : 'middle_aged', sifat};
}

function skor(v: el.Voice, p: Profil): number {
  const l = Object.fromEntries(Object.entries(v.labels ?? {}).map(([k, x]) => [k.toLowerCase(), String(x).toLowerCase()]));
  let s = 0;
  const g = l.gender ?? '';
  if (g) s += (g === 'female') === p.perempuan && g !== 'neutral' ? 6 : g === 'neutral' ? 0 : -12;
  const usia = (l.age ?? '').replace(/[\s-]/g, '_');
  if (usia) s += usia === p.usia ? 3 : p.usia === 'middle_aged' || usia === 'middle_aged' ? 0.5 : -2;
  const ket = `${l.description ?? ''} ${l.descriptive ?? ''} ${l.use_case ?? ''} ${l.use_case ?? ''} ${v.name}`.toLowerCase();
  for (const k of p.sifat) if (ket.includes(k)) s += 2;
  if (/narrat|storytell|characters|animation|audiobook/.test(ket)) s += 1;
  if (/news|conversational|social media|asmr|meditation/.test(ket)) s -= 0.5;
  if (v.category === 'premade' || v.category === 'professional') s += 0.3;
  return s;
}

const hashTeks = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

async function daftarSuara(log: (s: string) => void): Promise<el.Voice[]> {
  if (!el.adaKey()) return CADANGAN;
  try {
    const v = await el.daftarVoice();
    return v.length ? v : CADANGAN;
  } catch (e) {
    log(`Daftar voice ElevenLabs tidak terbaca (${e instanceof Error ? e.message : e}) — memakai daftar voice bawaan.`);
    return CADANGAN;
  }
}

/**
 * Pilih voice untuk tokoh yang berdialog tetapi belum punya suara sendiri.
 * Tokoh yang dialognya SUDAH punya suara final tidak diubah (tidak membuat ulang suara lama).
 */
export async function castingSuara(nama: string, sb: Storyboard, desain: Record<string, DesainKarakter>, log: (s: string) => void): Promise<string[]> {
  const pembicara = [...new Set(sb.adegan.filter((a) => a.pembicara !== 'narator' && !a.voiceId).map((a) => a.pembicara))];
  const perlu = pembicara.filter((id) => {
    const d = desain[id];
    if (!d || d.suara) return false;
    // jangan ganti voice tokoh yang dialognya sudah disuarakan
    return !sb.adegan.some((a) => a.pembicara === id && a.suara?.file && !a.suara.perkiraan);
  });
  if (!perlu.length) return [];
  const voices = (await daftarSuara(log)).filter((v) => v.voice_id !== sb.voiceNarator);
  if (!voices.length) return [];
  const dipakai = new Set<string>(Object.values(desain).map((d) => d.suara).filter((x): x is string => Boolean(x)));
  const hasil: string[] = [];
  const dirProyek = pastikan(path.join(folderProyek(nama), 'aset', 'karakter'));
  for (const id of perlu) {
    const d = desain[id];
    const p = profil(d);
    const urut = voices
      .map((v) => ({v, s: skor(v, p) - (dipakai.has(v.voice_id) ? 8 : 0) + (hashTeks(`${id}|${v.voice_id}`) % 100) / 1000}))
      .sort((a, b) => b.s - a.s);
    const pilih = urut[0]?.v;
    if (!pilih) continue;
    d.suara = pilih.voice_id;
    dipakai.add(pilih.voice_id);
    hasil.push(id);
    tulisJson(path.join(dirProyek, `${id}.json`), d);
    const fp = path.join(PUSTAKA, 'karakter', `${id}.json`);
    if (fs.existsSync(fp)) {
      const pd = bacaJson<DesainKarakter | null>(fp, null);
      if (pd && !pd.suara) tulisJson(fp, {...pd, suara: pilih.voice_id, profilSuara: pd.profilSuara ?? d.profilSuara});
    }
    const ket = [p.perempuan ? 'perempuan' : 'laki-laki', p.usia === 'old' ? 'tua' : p.usia === 'young' ? 'muda' : 'dewasa', ...(d.profilSuara ? [`"${d.profilSuara}"`] : [])].join(', ');
    log(`🎭 Suara ${d.nama}: ${pilih.name.split(' - ')[0]} (${ket})`);
  }
  return hasil;
}
