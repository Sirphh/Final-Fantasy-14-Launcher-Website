// Saves the launcher's releases to data/releases.json. The site shows them until a visitor's
// browser gets an answer from GitHub, and whenever GitHub can't be reached.
// GITHUB_TOKEN is optional and only raises GitHub's rate limit.

import { writeFileSync } from 'node:fs';
import { CHECKSUMS, packages, sources } from '../src/client/release.js';

const token = process.env.GITHUB_TOKEN;
const headers = { 'User-Agent': 'aethergate-website', ...(token && { Authorization: `Bearer ${token}` }) };

function stop(message) {
  console.error(message);
  process.exit(1);
}

async function ask({ url, read }) {
  const response = await fetch(url, {
    headers: { ...headers, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const used = response.headers.get('x-ratelimit-remaining') === '0';
    stop(`GitHub answered with ${response.status}.${used ? ' Its limit for this address is used up. Set GITHUB_TOKEN or try again in an hour.' : ''}`);
  }
  return read(await response.json());
}

const [release, history] = await Promise.all([ask(sources.release), ask(sources.history)]);

// The site shows GitHub's checksums. They have to be the ones that the launcher's project published.
const list = release.assets.find(({ name }) => name === CHECKSUMS);
if (list) {
  const response = await fetch(list.url, { headers: { 'User-Agent': headers['User-Agent'] }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) stop(`${CHECKSUMS} could not be downloaded. GitHub answered with ${response.status}.`);
  const published = new Map((await response.text()).trim().split('\n').map((line) => line.split(/\s+\*?/).reverse()));
  const wrong = release.assets.filter(({ name, sha256 }) => name !== CHECKSUMS && sha256 && published.get(name) !== sha256);
  if (wrong.length) stop(`These files do not match ${CHECKSUMS}: ${wrong.map(({ name }) => name).join(', ')}`);
}

writeFileSync(new URL('../data/releases.json', import.meta.url), `${JSON.stringify({ release, history }, null, 2)}\n`);
console.log(`Saved Aethergate ${release.version} with ${packages(release).length} Linux packages, and the notes of ${history.length} releases.`);
