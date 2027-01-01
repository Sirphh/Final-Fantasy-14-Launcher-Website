// Releases in the form that GitHub's API returns them.

import { readFileSync } from 'node:fs';
import { RELEASES } from '../src/client/release.js';

export const savedRelease = JSON.parse(readFileSync(new URL('../data/release.json', import.meta.url), 'utf8'));

export const asset = (name, size = 1_000_000, tag = 'v9.8.7') => ({
  name,
  size,
  state: 'uploaded',
  browser_download_url: `${RELEASES}/download/${tag}/${name}`,
});

export const apiRelease = (changes) => ({
  tag_name: 'v9.8.7',
  draft: false,
  prerelease: false,
  published_at: '2027-03-04T05:06:07Z',
  body: '',
  assets: ['Aethergate-9.8.7-x86_64.AppImage', 'aethergate_9.8.7-1_amd64.deb', 'aethergate-9.8.7-1.x86_64.rpm', 'SHA256SUMS'].map((name) => asset(name)),
  ...changes,
});

/** The release that data/release.json was saved from. */
export const savedApiRelease = apiRelease({
  tag_name: `v${savedRelease.version}`,
  published_at: `${savedRelease.date}T00:00:00Z`,
  body: savedRelease.notes,
  assets: savedRelease.assets.map(({ name, size }) => asset(name, size, `v${savedRelease.version}`)),
});
