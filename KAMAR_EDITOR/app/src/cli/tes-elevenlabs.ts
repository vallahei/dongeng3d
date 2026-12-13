// Tes kecil modul ElevenLabs. Hemat kredit: teks sangat pendek + memakai cache.
import '../env-setup';
import fs from 'node:fs';
import path from 'node:path';
import {daftarVoice, kuota, tts, sfx, ElevenLabsError, adaKey, PESAN} from '../lib/elevenlabs';
import {CACHE} from '../lib/jalur';
import {durasiAudio} from '../lib/audio';

async function main() {
  if (!adaKey()) {
    console.log('✖', PESAN.TANPA_KEY);
    process.exit(1);
  }
  const k = await kuota();
  console.log(`• Kuota: ${k.terpakai}/${k.batas} terpakai, sisa ${k.sisa} karakter (paket ${k.paket}, reset ${k.reset ?? '-'})`);
  const voices = await daftarVoice();
  console.log(`• ${voices.length} voice tersedia. Contoh: ${voices.slice(0, 3).map((v) => v.name).join(' | ')}`);
  const teks = 'Halo, ini tes suara Kamar Editor.';
  const narator = voices.find((v) => v.voice_id === 'JBFqnCBsd6RMkjVDRZzb') ?? voices.find((v) => v.category === 'premade') ?? voices[0];
  console.log(`• TTS (${teks.length} karakter) dengan voice "${narator.name}"...`);
  const h = await tts(teks, narator.voice_id, {model: 'eleven_multilingual_v2', stability: 0.45, similarity_boost: 0.8, style: 0.3, speed: 1});
  console.log(`✔ ${h.dariCache ? '(cache) ' : ''}${path.relative(CACHE, h.fileMp3)} | durasi timestamp ${h.durasi.toFixed(2)}s | ffprobe ${(await durasiAudio(h.fileMp3)).toFixed(2)}s`);
  console.log('  kata:', h.kata.map((w) => `${w.teks}@${w.mulai.toFixed(2)}`).join(' '));
  const h2 = await tts(teks, narator.voice_id, {model: 'eleven_multilingual_v2', stability: 0.45, similarity_boost: 0.8, style: 0.3, speed: 1});
  console.log(`✔ Panggilan kedua dari cache: ${h2.dariCache}`);
  if (!process.argv.includes('--tanpa-sfx')) {
    try {
      const s = await sfx('metal sword unsheathing with a bright ring', 1);
      console.log(`✔ SFX ${s.dariCache ? '(cache) ' : ''}${path.relative(CACHE, s.fileMp3)} ${fs.statSync(s.fileMp3).size} byte`);
    } catch (e) {
      if (!(e instanceof ElevenLabsError)) throw e;
      console.log(`⚠ SFX dilewati [${e.kode}] ${e.message}`);
      console.log('  (Video tetap bisa dibuat tanpa efek suara.)');
    }
  }
}

main().catch((e) => {
  if (e instanceof ElevenLabsError) console.log(`✖ [${e.kode}] ${e.message}`);
  else console.log('✖', e);
  process.exit(1);
});
