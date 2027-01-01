// Serves the site locally and builds it again when a source file changes.
//
//   npm run dev            http://localhost:4173
//   PORT=8080 npm run dev

import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const port = Number(process.env.PORT ?? 4173);
const at = (file) => fileURLToPath(new URL(file, import.meta.url));
const env = { ...process.env, SITE_URL: `http://localhost:${port}/` };
const build = () => spawnSync(process.execPath, [at('build.mjs')], { stdio: 'inherit', env });

build();
let timer;
for (const folder of ['../src', '../data', '../assets']) {
  watch(at(folder), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 100);
  });
}
const { url } = await serve(at('../dist'), { port });
console.log(`Serving ${url}`);
