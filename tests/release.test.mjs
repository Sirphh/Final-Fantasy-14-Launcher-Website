import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprint, megabytes, otherFiles, packages, readRelease } from '../src/client/release.js';
import { slots } from '../src/client/slots.js';
import { apiRelease, asset, savedApiRelease, savedRelease } from './helpers.mjs';

test('reads what the site shows from a stable release', () => {
  const release = readRelease(
    apiRelease({
      body: '# Notes\r\n\r\nText\r\n',
      assets: [
        asset('SHA256SUMS', 400),
        asset('Aethergate-9.8.7-x86_64.AppImage', 55_593_464),
        { ...asset('unfinished.deb'), state: 'starter' },
        { ...asset('elsewhere.rpm'), browser_download_url: 'https://example.com/elsewhere.rpm' },
      ],
    }),
  );
  assert.equal(release.version, '9.8.7');
  assert.equal(release.date, '2027-03-04');
  assert.equal(release.notes, '# Notes\n\nText');
  assert.match(release.url, /^https:\/\/github\.com\/.+\/releases\/tag\/v9\.8\.7$/);
  assert.deepEqual(release.assets.map(({ name }) => name), ['Aethergate-9.8.7-x86_64.AppImage', 'SHA256SUMS']);
  assert.equal(megabytes(release.assets[0].size), '55.6 MB');
});

test('refuses everything that is not a stable release with Linux packages', () => {
  const refused = {
    'a prerelease': apiRelease({ prerelease: true }),
    'a draft': apiRelease({ draft: true }),
    'a beta tag': apiRelease({ tag_name: 'v9.8.7-beta.1' }),
    'a release without files': apiRelease({ assets: [] }),
    'a release without Linux packages': apiRelease({ assets: [asset('Aethergate-windows-x86_64.exe')] }),
    'an error message': { message: 'API rate limit exceeded' },
    nothing: null,
  };
  for (const [name, data] of Object.entries(refused)) assert.throws(() => readRelease(data), Error, name);
});

test('orders packages by format, architecture and interface', () => {
  const release = readRelease(
    apiRelease({
      assets: [
        'aethergate-9.8.7-1.x86_64.rpm',
        'aethergate_9.8.7-1_amd64.deb',
        'Aethergate-9.8.7-aarch64.AppImage',
        'Aethergate-qt-9.8.7-x86_64.AppImage',
        'Aethergate-gpui-9.8.7-x86_64.AppImage',
      ].map((name) => asset(name)),
    }),
  );
  assert.deepEqual(
    packages(release).map(({ format, arch, frontend }) => [format, arch, frontend]),
    [
      ['appimage', 'x86-64', 'GPUI'],
      ['appimage', 'x86-64', 'Qt/QML'],
      ['appimage', 'ARM64', null],
      ['deb', 'x86-64', null],
      ['rpm', 'x86-64', null],
    ],
  );
});

test('gives each package its own install commands', () => {
  const commands = Object.fromEntries(packages(readRelease(apiRelease())).map((file) => [file.format, file.commands]));
  assert.deepEqual(commands, {
    appimage: ['chmod +x Aethergate-9.8.7-x86_64.AppImage', './Aethergate-9.8.7-x86_64.AppImage'],
    deb: ['sudo apt install ./aethergate_9.8.7-1_amd64.deb'],
    rpm: ['sudo dnf install ./aethergate-9.8.7-1.x86_64.rpm'],
  });
});

test('shows AppImage commands for AppImages only', () => {
  const release = readRelease(apiRelease({ assets: [asset('aethergate_9.8.7-1_amd64.deb')] }));
  for (const name of ['command-appimage', 'command-no-fuse', 'command-interface']) {
    assert.match(String(slots[name](release)), /no such package/, name);
    assert.match(String(slots[name](readRelease(apiRelease()))), /\.\/Aethergate-9\.8\.7-x86_64\.AppImage/, name);
  }
});

test('keeps files it does not know', () => {
  const release = readRelease(apiRelease({ assets: ['Aethergate.AppImage', 'Aethergate.flatpak', 'SHA256SUMS'].map((name) => asset(name)) }));
  assert.deepEqual(otherFiles(release).map(({ name }) => name), ['Aethergate.flatpak', 'SHA256SUMS']);
});

test('notices any change to a release', () => {
  assert.deepEqual(readRelease(savedApiRelease), savedRelease, 'data/release.json has the current format');
  const original = fingerprint(savedRelease);
  assert.equal(fingerprint(structuredClone(savedRelease)), original);
  assert.notEqual(fingerprint({ ...savedRelease, notes: `${savedRelease.notes}.` }), original);
  assert.notEqual(fingerprint({ ...savedRelease, assets: savedRelease.assets.slice(1) }), original);
});
