// Names, addresses and navigation that several pages share.

import { REPO, RELEASES } from './client/release.js';

export const site = {
  name: 'Aethergate',
  description:
    'A modern, open-source Final Fantasy XIV launcher for Linux, built in Rust. Streamlined setup, native Linux support, and a customizable experience.',
  // Set SITE_URL to build for another address, such as a custom domain.
  url: `${process.env.SITE_URL || 'https://sirphh.github.io/Final-Fantasy-14-Launcher-Website'}/`.replace(/\/+$/, '/'),
};

export const links = {
  repo: REPO,
  releases: RELEASES,
  issues: `${REPO}/issues`,
  license: `${REPO}/blob/main/LICENSE`,
  signIn: `${REPO}/blob/main/docs/integrated-sign-in.md`,
  xivlauncher: 'https://goatcorp.github.io/faq/steamdeck.html',
  gameInstaller: 'https://na.finalfantasyxiv.com/windows/download/',
  materials: 'https://support.na.square-enix.com/rule.php?id=5382&la=1&tag=authc',
};

/** `section` is an element on the home page. */
export const navigation = [
  { label: 'Home', path: '', section: 'top' },
  { label: 'Features', path: '#features', section: 'features' },
  { label: 'Download', path: '#download', section: 'download' },
  { label: 'Guides', path: 'guides/' },
];
