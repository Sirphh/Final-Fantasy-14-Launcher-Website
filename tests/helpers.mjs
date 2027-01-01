// The addresses of all pages, and releases in the form that GitHub's API returns them.

import { readFileSync } from 'node:fs';
import { pages } from '../scripts/build.mjs';
import { RELEASES } from '../src/client/release.js';

export const paths = pages.filter((page) => !page.isError).map((page) => page.path);

/** What the site shows until GitHub answers: the latest release and the history of all of them. */
export const saved = JSON.parse(readFileSync(new URL('../data/releases.json', import.meta.url), 'utf8'));

const checksum = '0123456789abcdef'.repeat(4);

export const asset = (name, size = 1_000_000, tag = 'v9.8.7', sha256 = checksum) => ({
  name,
  size,
  state: 'uploaded',
  digest: sha256 && `sha256:${sha256}`,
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

/** The answers that data/releases.json was saved from. Releases of one day keep their order. */
const savedAnswers = {
  release: apiRelease({
    tag_name: `v${saved.release.version}`,
    published_at: `${saved.release.date}T00:00:00Z`,
    assets: saved.release.assets.map(({ name, size, sha256 }) => asset(name, size, `v${saved.release.version}`, sha256)),
  }),
  history: saved.history.map(({ version, date, notes, isPrerelease }) =>
    apiRelease({ tag_name: `v${version}`, published_at: `${date}T00:00:00Z`, body: notes, prerelease: isPrerelease }),
  ),
};

/** Answers requests like GitHub, with the saved releases or with others. */
export const github = (answers) => ({ url }) => {
  const { release, history } = { ...savedAnswers, ...answers };
  return { body: url.endsWith('/latest') ? release : history };
};
