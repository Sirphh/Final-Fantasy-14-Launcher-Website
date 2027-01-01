// Reads the launcher's GitHub releases. The build and the browser both use it.

export const REPO = 'https://github.com/Sirphh/Final-Fantasy-14-Launcher';
export const RELEASES = `${REPO}/releases`;
export const CHECKSUMS = 'SHA256SUMS';

const API = 'https://api.github.com/repos/Sirphh/Final-Fantasy-14-Launcher/releases';

/** What GitHub is asked for. Each page shows one of these, and the changelog shows the history. */
export const sources = {
  release: { url: `${API}/latest`, read: readRelease },
  history: { url: `${API}?per_page=100`, read: readHistory },
};

/**
 * Download formats in the order they are shown. The first one is the main download.
 * `madeFor`, `qt` and `updates` are for the comparison on the Download page.
 */
const formats = [
  {
    format: 'appimage',
    platform: 'Linux',
    pattern: /\.AppImage$/i,
    title: 'AppImage',
    about: 'Portable, single-file download',
    icon: 'cube',
    madeFor: 'Most distributions. Choose this one if you are not sure.',
    qt: 'Qt is included.',
    updates: 'Aethergate downloads, verifies, and replaces the file.',
    install: (name) => [`chmod +x ${name}`, `./${name}`],
  },
  {
    format: 'deb',
    platform: 'Linux',
    pattern: /\.deb$/i,
    title: 'DEB (Debian/Ubuntu)',
    about: 'System package for Debian, Ubuntu, and compatible distributions',
    icon: 'layers',
    madeFor: 'Debian 12, Ubuntu 24.04, or newer.',
    qt: 'Qt comes from your distribution.',
    updates: 'Aethergate shows the commands, and you run them.',
    install: (name) => [`sudo apt install ./${name}`],
  },
  {
    format: 'rpm',
    platform: 'Linux',
    pattern: /\.rpm$/i,
    title: 'RPM (Fedora)',
    about: 'System package for Fedora and compatible distributions',
    icon: 'layers',
    madeFor: 'Fedora. The Qt interface needs Fedora 44 or newer.',
    qt: 'Qt comes from your distribution.',
    updates: 'Aethergate shows the commands, and you run them.',
    install: (name) => [`sudo dnf install ./${name}`],
  },
  {
    format: 'windows',
    platform: 'Windows',
    pattern: /windows.*\.exe$/i,
    title: 'Windows x64',
    madeFor: 'Windows 10 and 11.',
    frontend: 'GPUI',
    updates: 'You download the new file and replace the old one.',
  },
];

const common = ({ tag_name: tag, published_at: published }) => ({
  version: tag.replace(/^v/, ''),
  date: String(published).slice(0, 10),
  url: `${RELEASES}/tag/${encodeURIComponent(tag)}`,
});

/** Keeps the parts of a stable release that the site shows. Throws if it can't be offered. */
export function readRelease(data) {
  if (!/^v?\d+\.\d+\.\d+$/.test(data?.tag_name) || data.draft || data.prerelease || !Array.isArray(data.assets)) {
    throw new Error('This is not a stable release.');
  }
  const release = {
    ...common(data),
    assets: data.assets
      .filter((asset) => asset.state === 'uploaded' && asset.browser_download_url?.startsWith(`${RELEASES}/download/`))
      .map((asset) => ({
        name: asset.name,
        size: asset.size,
        url: asset.browser_download_url,
        sha256: /^sha256:([0-9a-f]{64})$/.exec(asset.digest)?.[1] ?? null,
      }))
      .sort((a, b) => (a.name < b.name ? -1 : 1)),
  };
  if (!packages(release).length) throw new Error('This release has no Linux packages yet.');
  return release;
}

/** Keeps the version, date and notes of every release, with the newest first. */
export function readHistory(data) {
  if (!Array.isArray(data)) throw new Error('This is not a list of releases.');
  const history = data
    .filter((release) => !release.draft && /^v?\d+\.\d+\.\d+(-[\w.-]+)?$/.test(release.tag_name))
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .map((release) => ({
      ...common(release),
      isPrerelease: Boolean(release.prerelease),
      notes: String(release.body ?? '').replace(/\r\n?/g, '\n').trim(),
    }));
  if (!history.length) throw new Error('This list has no releases.');
  return history;
}

/**
 * Every download of a release, except the list of checksums. Files that match no format come last
 * and have no `format`. `frontend` is set if a file contains only one interface.
 */
export function files(release) {
  const known = formats.flatMap(({ pattern, install, ...format }) =>
    release.assets
      .filter((asset) => pattern.test(asset.name))
      .map((asset) => ({
        ...format,
        ...asset,
        frontend: format.frontend ?? (/[-_](qml|qt)[-_.]/i.test(asset.name) ? 'Qt/QML' : /[-_]gpui[-_.]/i.test(asset.name) ? 'GPUI' : null),
        arch: /aarch64|arm64/i.test(asset.name) ? 'ARM64' : 'x86-64',
        commands: install?.(asset.name),
      }))
      .sort((a, b) => rank(a) - rank(b)),
  );
  const names = new Set([CHECKSUMS, ...known.map(({ name }) => name)]);
  return [...known, ...release.assets.filter(({ name }) => !names.has(name))];
}

const rank = (file) => (file.arch === 'x86-64' ? 0 : 2) + (file.frontend === 'Qt/QML' ? 1 : 0);

export const packages = (release) => files(release).filter(({ platform }) => platform === 'Linux');

/** The highest stable version, which is the one to install. */
export const newest = (history) =>
  history
    .filter((release) => !release.isPrerelease)
    .map((release) => release.version)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .at(-1);

/** Whether the notes have a section on security, or say that the release is about it. */
export const isSecurityRelease = ({ notes }) =>
  /^#+\s.*\bsecurity\b/im.test(notes) || /\bsecurity (fix|patch|release|update)/i.test(notes);

/** Decimal megabytes, as in the launcher's own documentation. */
export const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

/** A short value that changes with anything the site shows about its releases. */
export function fingerprint(data) {
  let hash = 5381;
  for (const character of JSON.stringify(data)) hash = (hash * 33 + character.codePointAt(0)) >>> 0;
  return hash.toString(36);
}
