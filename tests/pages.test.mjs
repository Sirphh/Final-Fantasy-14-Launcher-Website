// Builds the site and checks the finished pages.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { build } from '../scripts/build.mjs';
import { CHECKSUMS, megabytes } from '../src/client/release.js';
import { links, navigation, site } from '../src/site.mjs';
import { paths, saved } from './helpers.mjs';

const folder = mkdtempSync(path.join(tmpdir(), 'aethergate-pages-'));
after(() => rmSync(folder, { recursive: true }));
build(folder);

const files = readdirSync(folder, { recursive: true }).filter((file) => statSync(path.join(folder, file)).isFile());
const pages = Object.fromEntries(files.filter((file) => file.endsWith('.html')).map((file) => [file, readFileSync(path.join(folder, file), 'utf8')]));
const home = pages['index.html'];
const base = new URL(site.url).pathname;

const values = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);
const ids = (text) => values(text, /\sid="([^"]+)"/g);

/** Every page in turn, named in the message if an assertion fails. */
const eachPage = (check) => Object.entries(pages).forEach(([file, text]) => check(text, file));

/** The address of a page, or of the page that one of its links leads to. */
const address = (file, link = '') => new URL(link, site.url + file.replace(/index\.html$/, '')).href;

test('builds every page', () => {
  assert.deepEqual(Object.keys(pages).sort(), ['404.html', ...paths.map((folder) => `${folder}index.html`)].sort());
});

test('describes every page', () => {
  const titles = new Set();
  eachPage((text, file) => {
    const [title] = values(text, /<title>([^<]+)<\/title>/g);
    const [description] = values(text, /<meta name="description" content="([^"]+)">/g);
    assert.ok(title.includes('Aethergate'), `${file}: title`);
    titles.add(title);
    assert.ok(description.length > 20 && description.length < 170, `${file}: description with ${description.length} characters`);
    assert.equal(values(text, /<(h1)[ >]/g).length, 1, `${file}: one h1`);
    const levels = values(text, /<h([1-6])[ >]/g).map(Number);
    levels.reduce((previous, level) => (assert.ok(level <= previous + 1, `${file}: h${level} follows h${previous}`), level));
    if (file === '404.html') return assert.match(text, /content="noindex"/);
    assert.ok(text.includes(`<link rel="canonical" href="${address(file)}">`), `${file}: canonical address`);
    assert.ok(text.includes(`<meta property="og:url" content="${address(file)}">`), `${file}: address for link previews`);
    assert.ok(readFileSync(path.join(folder, 'sitemap.xml'), 'utf8').includes(`<loc>${address(file)}</loc>`), `${file}: sitemap`);
  });
  assert.equal(titles.size, Object.keys(pages).length, 'titles are unique');
  assert.ok(home.includes(`content="${site.url}social.png"`));
});

test('has the same navigation on every page and marks where it is', () => {
  const expected = [...navigation.map((entry) => [entry.label, site.url + entry.path]), ['GitHub', links.repo]];
  eachPage((text, file) => {
    const [menu] = values(text, /<nav id="menu"[^>]*>(.+?)<\/nav>/gs);
    const entries = [...menu.matchAll(/<a href="([^"]+)"([^>]*)>(.+?)<\/a>/gs)];
    assert.deepEqual(entries.map(([, link, , label]) => [label.replace(/<[^>]+>/g, '').trim(), address(file, link)]), expected, file);
    const current = entries.filter(([, , attributes]) => attributes.includes('aria-current')).map(([, link]) => address(file, link));
    const section = navigation.findLast((entry) => file !== '404.html' && file.startsWith(entry.path));
    assert.deepEqual(current, section ? [site.url + section.path] : [], file);
  });
});

test('has no broken links, files or references', () => {
  eachPage((text, file) => {
    assert.equal(new Set(ids(text)).size, ids(text).length, `${file}: duplicate ids`);
    const local = values(text, /\s(?:href|src)="([^"]+)"/g)
      .concat(values(text, /\ssrcset="([^"]+)"/g).flatMap((set) => set.split(', ').map((entry) => entry.split(' ')[0])))
      .filter((target) => !/^https:/.test(target));
    for (const target of new Set(local)) {
      const { pathname, hash } = new URL(address(file, target));
      assert.ok(pathname.startsWith(base), `${file}: ${target} is outside the site`);
      const found = target.startsWith('#') ? file : pathname.slice(base.length).replace(/(^|\/)$/, '$1index.html');
      assert.ok(files.includes(found), `${file}: ${target} does not exist`);
      if (hash) assert.ok(ids(pages[found]).includes(hash.slice(1)), `${file}: ${target} has no such section`);
    }
    for (const id of values(text, /\s(?:for|popovertarget|aria-labelledby|aria-describedby)="([^"]+)"/g)) {
      assert.ok(ids(text).includes(id), `${file}: nothing has the id ${id}`);
    }
  });
});

test('describes every picture and uses all of them', () => {
  const used = new Set();
  eachPage((text, file) => {
    for (const image of values(text, /(<img [^>]+>)/g)) {
      assert.match(image, /\salt="[^"]{20,}"/, `${file}: ${image}`);
      assert.match(image, /\swidth="\d+" height="\d+" loading="lazy"/, `${file}: ${image}`);
      values(image, /images\/([\w-]+\.avif)/g).forEach((name) => used.add(name));
    }
  });
  assert.deepEqual([...used].sort(), readdirSync(path.join(folder, 'images')).sort());
});

test('shows the saved release with all of its files', () => {
  const { version, assets } = saved.release;
  const download = pages['download/index.html'];
  for (const text of [home, download]) assert.ok(text.includes(`Version ${version} ·`));
  for (const { url, size, name, sha256 } of assets) {
    assert.ok(download.includes(`href="${url}"`), name);
    if (name === CHECKSUMS) continue;
    assert.ok(download.includes(megabytes(size)), `${name}: size`);
    if (sha256) assert.ok(download.includes(`>${sha256}<`), `${name}: checksum`);
  }
  const data = JSON.parse(values(home, /<script type="application\/ld\+json">(.+?)<\/script>/g)[0]);
  assert.equal(data.softwareVersion, version);
});

test('shows every saved release in the changelog', () => {
  const changelog = pages['changelog/index.html'];
  const sections = new Map([...changelog.matchAll(/<section id="v([^"]+)">(.+?)<\/section>/gs)].map(([, version, text]) => [version, text]));
  assert.deepEqual([...sections.keys()], saved.history.map(({ version }) => version));
  for (const { version, date, url, isPrerelease } of saved.history) {
    const text = sections.get(version);
    assert.ok(text.includes(`<time datetime="${date}">`), `${version}: date`);
    assert.ok(text.includes(`href="${url}"`), `${version}: link to the original`);
    assert.equal(text.includes('>Pre-release<'), isPrerelease, `${version}: badge`);
    assert.equal(text.includes('>Latest<'), version === saved.release.version, `${version}: badge`);
  }
});

test('loads nothing from other sites', () => {
  const hosts = new Set(['github.com', 'goatcorp.github.io', 'na.finalfantasyxiv.com', 'support.na.square-enix.com', 'aka.ms']);
  eachPage((text, file) => {
    const body = text.slice(text.indexOf('<body'));
    for (const link of values(body, /<a [^>]*href="(https?:[^"]+)"/g)) assert.ok(link.startsWith('https:') && hosts.has(new URL(link).hostname), `${file}: ${link}`);
    assert.doesNotMatch(text, /<(?:script|img|iframe|source)[^>]+(?:src|srcset)="(?:https?:)?\/\//, file);
    assert.doesNotMatch(text, /<link rel="(?!canonical)[^"]+"[^>]*href="(?:https?:)?\/\//, file);
  });
});

test('fits its content security policy', () => {
  eachPage((text, file) => {
    const [policy] = values(text, /http-equiv="Content-Security-Policy" content="([^"]+)"/g);
    for (const script of values(text, /<script>([^<]+)<\/script>/g)) {
      assert.ok(policy.includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`), `${file}: inline script`);
    }
    assert.doesNotMatch(text, /<style|<[^>]+\s(?:style|on\w+)="/, `${file}: inline styles or handlers`);
  });
});
