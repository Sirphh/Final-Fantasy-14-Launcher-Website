// Turns PNG screenshots into the AVIF files the site uses. Needs ImageMagick 7 with AVIF.
//
//   node scripts/images.mjs FOLDER
//
// FOLDER holds NAME-dark.png and NAME-light.png, or NAME.png for a picture that both themes share.
// Capture them at twice the normal pixel density.

import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const folder = process.argv[2];
if (!folder || !existsSync(folder)) throw new Error('Give the folder that contains the PNG screenshots.');
const output = fileURLToPath(new URL('../src/static/images', import.meta.url));
const listing = new URL('../data/images.json', import.meta.url);
const images = existsSync(listing) ? JSON.parse(readFileSync(listing, 'utf8')) : {};
const magick = async (...options) => (await promisify(execFile)('magick', options)).stdout;

const files = readdirSync(folder).filter((name) => name.endsWith('.png'));
const jobs = [];
for (const file of files) {
  const name = path.basename(file, '.png');
  const source = path.join(folder, file);
  const [width, height] = (await magick('identify', '-format', '%w %h', source)).split(' ').map(Number);
  const widths = [720, 1080, 1440].filter((size) => size < width * 0.9).concat(width);
  for (const size of images[name]?.widths ?? []) rmSync(path.join(output, `${name}-${size}.avif`), { force: true });
  for (const size of widths) jobs.push({ source, size, target: path.join(output, `${name}-${size}.avif`) });
  images[name] = { width, height, widths };
}

// The largest pictures take the longest, so they go first. Each one keeps a few processor cores busy.
jobs.sort((a, b) => b.size - a.size);
const work = async () => {
  for (let job; (job = jobs.shift()); ) {
    await magick(job.source, '-strip', '-resize', `${job.size}x`, '-quality', '62', '-define', 'heic:speed=2', '-define', 'heic:chroma=444', job.target);
  }
};
await Promise.all(Array.from({ length: Math.ceil(availableParallelism() / 3) }, work));

writeFileSync(listing, `${JSON.stringify(Object.fromEntries(Object.entries(images).sort()), null, 2)}\n`);
console.log(`Converted ${files.length} screenshots.`);
