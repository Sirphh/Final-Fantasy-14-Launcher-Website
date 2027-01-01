// Reads the launcher's GitHub releases. The build and the browser both use it.

export const REPO = 'https://github.com/Sirphh/Final-Fantasy-14-Launcher';
export const RELEASES = `${REPO}/releases`;
export const LATEST = 'https://api.github.com/repos/Sirphh/Final-Fantasy-14-Launcher/releases/latest';

/** Linux package formats in the order they are shown. The first one is the main download. */
const formats = [
  {
    format: 'appimage',
    pattern: /\.AppImage$/i,
    title: 'AppImage',
    about: 'Portable, single-file download (recommended).',
    icon: 'cube',
    install: (name) => [`chmod +x ${name}`, `./${name}`],
  },
  {
    format: 'deb',
    pattern: /\.deb$/i,
    title: 'DEB (Debian/Ubuntu)',
    about: 'System package for Debian, Ubuntu, and compatible distributions.',
    icon: 'layers',
    install: (name) => [`sudo apt install ./${name}`],
  },
  {
    format: 'rpm',
    pattern: /\.rpm$/i,
    title: 'RPM (Fedora)',
    about: 'System package for Fedora and compatible distributions.',
    icon: 'layers',
    install: (name) => [`sudo dnf install ./${name}`],
  },
];

/** Keeps the parts of a GitHub API release that the site shows. Throws if it can't be offered. */
export function readRelease(data) {
  const version = /^v?(\d+\.\d+\.\d+)$/.exec(data?.tag_name)?.[1];
  if (!version || data.draft || data.prerelease || !Array.isArray(data.assets)) {
    throw new Error('This is not a stable release.');
  }
  const release = {
    version,
    date: String(data.published_at).slice(0, 10),
    url: `${RELEASES}/tag/${encodeURIComponent(data.tag_name)}`,
    notes: String(data.body ?? '').replace(/\r\n?/g, '\n').trim(),
    assets: data.assets
      .filter((asset) => asset.state === 'uploaded' && asset.browser_download_url?.startsWith(`${RELEASES}/download/`))
      .map((asset) => ({ name: asset.name, size: asset.size, url: asset.browser_download_url }))
      .sort((a, b) => (a.name < b.name ? -1 : 1)),
  };
  if (!packages(release).length) throw new Error('This release has no Linux packages yet.');
  return release;
}

/** The Linux packages of a release. `frontend` is set if a file contains only one interface. */
export function packages(release) {
  return formats.flatMap(({ pattern, install, ...format }) =>
    release.assets
      .filter((asset) => pattern.test(asset.name))
      .map((asset) => ({
        ...format,
        ...asset,
        frontend: /[-_](qml|qt)[-_.]/i.test(asset.name) ? 'Qt/QML' : /[-_]gpui[-_.]/i.test(asset.name) ? 'GPUI' : null,
        arch: /aarch64|arm64/i.test(asset.name) ? 'ARM64' : 'x86-64',
        commands: install(asset.name),
      }))
      .sort((a, b) => rank(a) - rank(b)),
  );
}

const rank = (file) => (file.arch === 'x86-64' ? 0 : 2) + (file.frontend === 'Qt/QML' ? 1 : 0);

/** The files of a release that are not Linux packages, such as checksums. */
export function otherFiles(release) {
  const shown = new Set(packages(release).map((file) => file.name));
  return release.assets.filter((asset) => !shown.has(asset.name));
}

/** Decimal megabytes, as in the launcher's own documentation. */
export const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

/** A short value that changes with anything the site shows about a release. */
export function fingerprint(release) {
  let hash = 5381;
  for (const character of JSON.stringify(release)) hash = (hash * 33 + character.codePointAt(0)) >>> 0;
  return `${release.version}-${hash.toString(36)}`;
}
