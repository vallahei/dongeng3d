// Modul ini WAJIB di-import paling awal oleh setiap entry (CLI & server).
// Tugasnya: memastikan semua file sementara & cache tetap di dalam folder KAMAR_EDITOR.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..'); // .../KAMAR_EDITOR

const tmp = path.join(ROOT, 'cache', 'tmp');
fs.mkdirSync(tmp, {recursive: true});
process.env.TMPDIR = tmp;
process.env.TMP = tmp;
process.env.TEMP = tmp;
process.env.npm_config_cache = path.join(ROOT, 'cache', 'npm');

dotenv.config({path: path.join(ROOT, '.env'), quiet: true});

// Hormati HTTPS_PROXY / HTTP_PROXY (fetch bawaan Node tidak otomatis memakainya).
import {EnvHttpProxyAgent, setGlobalDispatcher} from 'undici';
if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY) {
  setGlobalDispatcher(new EnvHttpProxyAgent());
}
