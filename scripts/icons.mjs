// Draws the PNG icons and the picture for link previews from the same art as the site.
// Run it after changing assets/icon.svg, src/art.mjs or the name. Needs Chrome or Chromium.

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { heroArt } from '../src/art.mjs';
import { site } from '../src/site.mjs';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';

const at = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const icon = readFileSync(at('assets/icon.svg'), 'utf8');
const theme = readFileSync(at('src/styles/theme.css'), 'utf8').replaceAll('../../fonts', 'fonts');

const pictures = [
  { file: 'favicon.png', width: 48, height: 48, body: icon },
  // iOS rounds the corners itself.
  { file: 'apple-touch-icon.png', width: 180, height: 180, body: icon.replace('rx="14"', '') },
  {
    file: 'social.png',
    width: 1200,
    height: 630,
    body: `
      <style>
        ${theme}
        :root { color-scheme: dark; }
        body { position: relative; overflow: hidden; background: linear-gradient(var(--hero-top), var(--hero-middle) 45%, var(--hero-bottom)); }
        .hero-art { position: absolute; bottom: 0; left: -553px; width: 1948px; height: 586px; overflow: visible; }
        .only-light { display: none; }
        .crystal { filter: drop-shadow(0 0 12px #a583e640); }
        div { position: absolute; top: 166px; left: 80px; color: var(--text); font: 400 32px/1.4 var(--sans); }
        p { width: 540px; margin: 0; }
        .eyebrow { width: auto; color: var(--eyebrow); font-size: 25px; font-weight: 500; letter-spacing: .1em; text-transform: uppercase; }
        h1 { margin: 0 0 18px; color: var(--heading); font: 600 100px/1.15 var(--serif); }
      </style>
      ${heroArt}
      <div>
        <p class="eyebrow">A Linux Final Fantasy XIV Launcher</p>
        <h1>${site.name}</h1>
        <p>Open source and built in Rust, with guided setup, Steam integration, and artwork themes.</p>
      </div>`,
  },
];

const folder = mkdtempSync(path.join(tmpdir(), 'aethergate-icons-'));
cpSync(at('src/static/fonts'), path.join(folder, 'fonts'), { recursive: true });
const server = await serve(folder);
const browser = await launch();
for (const { file, width, height, body } of pictures) {
  const style = '<style>body { margin: 0; height: 100vh; } svg { display: block; }</style>';
  writeFileSync(path.join(folder, 'index.html'), `<!doctype html><meta charset="utf-8">${style}${body}`);
  const page = await browser.newPage({ width, height });
  await page.goto(server.url);
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  writeFileSync(at(`src/static/${file}`), await page.screenshot());
  console.log(`${file} ${width}x${height}`);
}
await browser.close();
await server.close();
rmSync(folder, { recursive: true });
