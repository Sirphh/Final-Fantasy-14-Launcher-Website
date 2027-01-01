import assert from 'node:assert/strict';
import { test } from 'node:test';
import { files, fingerprint, isSecurityRelease, megabytes, newest, packages, readHistory, readRelease, sources } from '../src/client/release.js';
import { slots } from '../src/client/slots.js';
import { apiRelease, asset, github, saved } from './helpers.mjs';

const withFiles = (...names) => readRelease(apiRelease({ assets: names.map((name) => asset(name)) }));
const render = (name, release) => String(slots[name]({ root: '', release }));

test('reads what the site shows from a stable release', () => {
  const checksum = 'ab'.repeat(32);
  const release = readRelease(
    apiRelease({
      assets: [
        asset('SHA256SUMS', 400),
        asset('Aethergate-9.8.7-x86_64.AppImage', 55_593_464, 'v9.8.7', checksum),
        asset('aethergate-9.8.7-1.x86_64.rpm', 1, 'v9.8.7', null),
        { ...asset('unfinished.deb'), state: 'starter' },
        { ...asset('elsewhere.rpm'), browser_download_url: 'https://example.com/elsewhere.rpm' },
      ],
    }),
  );
  assert.equal(release.version, '9.8.7');
  assert.equal(release.date, '2027-03-04');
  assert.match(release.url, /^https:\/\/github\.com\/.+\/releases\/tag\/v9\.8\.7$/);
  assert.deepEqual(release.assets.map(({ name }) => name), ['Aethergate-9.8.7-x86_64.AppImage', 'SHA256SUMS', 'aethergate-9.8.7-1.x86_64.rpm']);
  assert.deepEqual([release.assets[0].sha256, release.assets[2].sha256], [checksum, null]);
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

test('reads the history with the newest release first', () => {
  const history = readHistory([
    apiRelease({ tag_name: 'v1.0.0', published_at: '2026-12-30T10:00:00Z', body: '# Notes\r\n\r\nText\r\n' }),
    apiRelease({ tag_name: 'v1.1.0', published_at: '2027-01-05T10:00:00Z', body: null }),
    apiRelease({ tag_name: 'v1.1.0-beta.1', published_at: '2027-01-02T10:00:00Z', prerelease: true }),
    apiRelease({ tag_name: 'v1.2.0', draft: true }),
    apiRelease({ tag_name: 'nightly' }),
  ]);
  assert.deepEqual(
    history.map(({ version, date, isPrerelease, notes }) => [version, date, isPrerelease, notes]),
    [
      ['1.1.0', '2027-01-05', false, ''],
      ['1.1.0-beta.1', '2027-01-02', true, ''],
      ['1.0.0', '2026-12-30', false, '# Notes\n\nText'],
    ],
  );
  assert.throws(() => readHistory([]), Error, 'an empty list');
  assert.throws(() => readHistory({ message: 'API rate limit exceeded' }), Error, 'an error message');
});

test('calls the highest stable version the latest', () => {
  const history = ['1.9.4', '1.10.0', '2.0.0-beta.1', '1.9.10'].map((version) => ({ version, isPrerelease: version.includes('-') }));
  assert.equal(newest(history), '1.10.0');
});

test('recognizes releases about security', () => {
  for (const notes of ['### Security\n- Checks more', 'Text\n\n## Fixed security problems', 'This security update is important.']) {
    assert.ok(isSecurityRelease({ notes }), notes);
  }
  for (const notes of ['', '- Starts faster', '# Changes\nThe security of downloads is described in the guide.']) {
    assert.ok(!isSecurityRelease({ notes }), notes);
  }
});

test('orders packages by format, architecture and interface', () => {
  const release = withFiles(
    'aethergate-9.8.7-1.x86_64.rpm',
    'aethergate_9.8.7-1_amd64.deb',
    'Aethergate-9.8.7-aarch64.AppImage',
    'Aethergate-qt-9.8.7-x86_64.AppImage',
    'Aethergate-gpui-9.8.7-x86_64.AppImage',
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

test('lists files for other systems and files it does not know after the packages', () => {
  const release = withFiles('Aethergate.flatpak', 'Aethergate-windows-x86_64.exe', 'Aethergate.AppImage', 'SHA256SUMS');
  assert.deepEqual(
    files(release).map(({ name, platform }) => [name, platform]),
    [['Aethergate.AppImage', 'Linux'], ['Aethergate-windows-x86_64.exe', 'Windows'], ['Aethergate.flatpak', undefined]],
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

test('shows commands only for packages that the release has', () => {
  const release = withFiles('aethergate_9.8.7-1_amd64.deb');
  assert.match(render('command-deb', release), /apt install \.\/aethergate_9\.8\.7-1_amd64\.deb/);
  for (const name of ['command-appimage', 'command-no-fuse', 'command-interface', 'command-rpm', 'command-windows']) {
    assert.match(render(name, release), /no such package/, name);
  }
});

test('says which interfaces a package contains', () => {
  const together = render('compare', withFiles('Aethergate-9.8.7-x86_64.AppImage', 'Aethergate-9.8.7-windows-x86_64.exe'));
  assert.match(together, /GPUI and Qt\/QML\. Qt is included\./);
  assert.match(together, /GPUI only\./);
  const separate = render('compare', withFiles('Aethergate-gpui-9.8.7-x86_64.AppImage', 'Aethergate-qt-9.8.7-x86_64.AppImage'));
  assert.match(separate, /GPUI and Qt\/QML in separate files\. Qt is included\./);
});

test('recommends the main AppImage only', () => {
  const recommended = (...names) => ['packages', 'compare'].map((name) => render(name, withFiles(...names)).match(/recommended/gi)?.length ?? 0);
  assert.deepEqual(recommended('a.deb', 'a-qt-x86_64.AppImage', 'a-gpui-x86_64.AppImage', 'a-gpui-aarch64.AppImage'), [1, 1]);
  assert.deepEqual(recommended('a.deb', 'a.rpm'), [0, 0]);
});

test('notices any change to a release', () => {
  for (const [name, { url, read }] of Object.entries(sources)) {
    assert.deepEqual(read(github()({ url }).body), saved[name], `${name} in data/releases.json has the current format`);
  }
  const { release, history } = saved;
  const original = fingerprint(release);
  assert.equal(fingerprint(structuredClone(release)), original);
  assert.notEqual(fingerprint({ ...release, assets: release.assets.slice(1) }), original);
  const [latest, ...others] = history;
  assert.notEqual(fingerprint([{ ...latest, notes: `${latest.notes}.` }, ...others]), fingerprint(history));
});
