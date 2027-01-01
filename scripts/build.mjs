// Builds the website into dist/. It needs nothing but Node.

import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout } from '../src/layout.mjs';
import { changelog } from '../src/pages/changelog.mjs';
import { download } from '../src/pages/download.mjs';
import { features } from '../src/pages/features.mjs';
import { guidePages } from '../src/pages/guides/index.mjs';
import { home } from '../src/pages/home.mjs';
import { notFound } from '../src/pages/not-found.mjs';
import { site } from '../src/site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
export const pages = [home, features, download, ...guidePages, changelog, notFound];
const styles = ['theme', 'base', 'layout', 'home', 'features', 'download', 'docs'];

export function build(out = path.join(root, 'dist')) {
  const { release, history } = JSON.parse(readFileSync(path.join(root, 'data/releases.json'), 'utf8'));
  const write = (file, content) => {
    const target = path.join(out, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  };
  rmSync(out, { recursive: true, force: true });
  cpSync(path.join(root, 'src/static'), out, { recursive: true });
  cpSync(path.join(root, 'assets/icon.svg'), path.join(out, 'favicon.svg'));

  // Styles and scripts share a folder named after their content. A new version of the site
  // therefore never runs with files that a browser cached from the old one.
  const files = new Map([['site.css', styles.map((name) => readFileSync(path.join(root, `src/styles/${name}.css`), 'utf8')).join('\n')]]);
  for (const name of readdirSync(path.join(root, 'src/client'))) {
    files.set(name, readFileSync(path.join(root, 'src/client', name), 'utf8'));
  }
  const hash = createHash('sha256').update(JSON.stringify([...files])).digest('hex').slice(0, 10);
  const assets = `assets/${hash}`;
  for (const [name, content] of files) write(`${assets}/${name}`, content);

  for (const page of pages) write(page.file ?? `${page.path}index.html`, layout(page, { assets, release, history }));

  const addresses = pages.filter((page) => !page.isError).map((page) => `  <url><loc>${site.url}${page.path}</loc></url>`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
  return { out, pages: pages.length, version: release.version };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { out, pages: count, version } = build();
  console.log(`Built ${count} pages for Aethergate ${version} in ${path.relative(process.cwd(), out) || '.'}`);
}
