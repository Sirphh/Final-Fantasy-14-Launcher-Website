// Saves the latest stable release to data/release.json. The site shows it until a visitor's
// browser gets an answer from GitHub, and whenever GitHub can't be reached.
// GITHUB_TOKEN is optional and only raises GitHub's rate limit.

import { writeFileSync } from 'node:fs';
import { LATEST, packages, readRelease } from '../src/client/release.js';

const token = process.env.GITHUB_TOKEN;
const response = await fetch(LATEST, {
  headers: {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'aethergate-website',
    ...(token && { Authorization: `Bearer ${token}` }),
  },
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) {
  const used = response.headers.get('x-ratelimit-remaining') === '0';
  console.error(`GitHub answered with ${response.status}.${used ? ' Its limit for this address is used up. Set GITHUB_TOKEN or try again in an hour.' : ''}`);
  process.exit(1);
}
const release = readRelease(await response.json());
writeFileSync(new URL('../data/release.json', import.meta.url), `${JSON.stringify(release, null, 2)}\n`);
console.log(`Saved Aethergate ${release.version} with ${packages(release).length} Linux packages.`);
