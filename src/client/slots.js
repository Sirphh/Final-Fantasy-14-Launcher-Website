// Everything on the site that depends on a release. The build fills these slots from the saved
// snapshot, and the browser fills them again if GitHub has something newer.
//
// A slot gets { root, release } or, on pages about all releases, { root, history }.

import { html, raw } from './html.js';
import { markdown } from './markdown.js';
import { CHECKSUMS, RELEASES, files, isSecurityRelease, megabytes, newest, packages } from './release.js';

/** Icons are symbols in a sprite that the build adds to each page. The stylesheet sets their size. */
export const icon = (name) => html`<svg class="icon" width="18" height="18" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** Pages with slots always get these icons, because a newer release can need any of them. */
export const slotIcons = ['download', 'cube', 'layers', 'windows', 'copy', 'chevron', 'external'];

/** A link to another site or to GitHub, marked as such. The mark stays on a line with the last word. */
export const external = (href, label) => {
  const last = label.lastIndexOf(' ') + 1;
  return html`<a href="${href}">${label.slice(0, last)}<span class="nowrap">${label.slice(last)} ${icon('external')}</span></a>`;
};

/** Text in a box with a button that copies it. A label in front of it is not copied. */
export const command = (lines, label) => html`
  <div class="command">
    ${label && html`<span class="label">${label}</span>`}
    <pre><code>${lines.map((line, i) => html`<span>${line}${i < lines.length - 1 && '\n'}</span>`)}</code></pre>
    <button class="copy" type="button">${icon('copy')}<span>Copy</span></button>
  </div>`;

const badge = (text) => html`<span class="badge">${text}</span>`;

const day = (date, style) => html`<time datetime="${date}">${new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: style, timeZone: 'UTC' })}</time>`;

const main = (release) => packages(release)[0];

/** The first file of each format. The others are for another processor or interface. */
const firstOfEach = (list) => list.filter(({ format }, i) => format && list.findIndex((other) => other.format === format) === i);

/** An AppImage runs almost everywhere, so the main one is right for everybody who is not sure. */
const isRecommended = (file, i) => i === 0 && file.format === 'appimage';

const commandsFor = (format, choose = (file) => file.commands) => ({ release }) => {
  const file = files(release).find((other) => other.format === format);
  return file ? command(choose(file)) : html`<p>This release has no such package.</p>`;
};

export const slots = {
  download: ({ release }) => html`
    <a class="button primary" href="${main(release).url}" aria-describedby="main-file">${icon('download')}Download</a>`,

  'main-file': ({ release }) => html`
    Version ${release.version} · ${main(release).title} for ${main(release).arch} · ${megabytes(main(release).size)}`,

  published: ({ release }) => html`Version ${release.version} · ${day(release.date, 'long')}`,

  summary: ({ root, release }) => html`
    <p>Version ${release.version} · ${day(release.date, 'long')}</p>
    <ul>
      <li><a href="${root}changelog/#v${release.version}">What’s new in ${release.version}</a></li>
      ${files(release)
        .filter(({ platform }) => platform !== 'Linux')
        .map(({ url, title, name, size }) => html`<li><a href="${url}">${title ?? name}</a> (${megabytes(size)})</li>`)}
      <li>${external(RELEASES, 'All releases')}</li>
    </ul>`,

  packages: ({ release }) => {
    const all = packages(release);
    return html`
      ${all.map(card)}
      ${all.every((file) => !file.frontend) && bothIncluded}`;
  },

  install: ({ release }) => html`
    <fieldset class="install">
      <legend class="visually-hidden">Commands for your package</legend>
      ${firstOfEach(packages(release)).map(
        (file, i) => html`
          <input class="visually-hidden" type="radio" name="format" id="format-${file.format}" ${i === 0 && raw('checked')}>
          <label for="format-${file.format}">${file.title}</label>
          ${command(file.commands)}`,
      )}
    </fieldset>`,

  compare: ({ root, release }) => html`
    <table>
      <thead>
        <tr><th scope="col">Package</th><th scope="col">Made for</th><th scope="col">Interfaces</th><th scope="col">Updates</th></tr>
      </thead>
      <tbody>
        ${firstOfEach(files(release)).map(
          (file, i) => html`
            <tr>
              <th scope="row"><a href="${root}guides/installation/#${file.format}">${file.title}</a> ${isRecommended(file, i) && badge('Recommended')}</th>
              <td data-column="Made for"><span>${file.madeFor}</span></td>
              <td data-column="Interfaces"><span>${interfaces(file, release)}</span></td>
              <td data-column="Updates"><span>${file.updates}</span></td>
            </tr>`,
        )}
      </tbody>
    </table>`,

  files: ({ release }) => html`
    <ul class="file-list">
      ${files(release).map(
        ({ name, url, size, sha256, platform, arch }) => html`
          <li>
            <a href="${url}">${name}</a>
            <span>${platform && `${platform} ${arch} · `}${megabytes(size)}</span>
            ${sha256 && command([sha256], 'SHA-256')}
          </li>`,
      )}
    </ul>`,

  checksums: ({ release }) => {
    const file = release.assets.find(({ name }) => name === CHECKSUMS);
    return html`<a href="${file?.url ?? release.url}">${CHECKSUMS}</a>`;
  },

  'command-appimage': commandsFor('appimage'),
  'command-deb': commandsFor('deb'),
  'command-rpm': commandsFor('rpm'),
  'command-no-fuse': commandsFor('appimage', ({ name }) => [`APPIMAGE_EXTRACT_AND_RUN=1 ./${name}`]),
  'command-interface': commandsFor('appimage', ({ name }) => [`./${name} --interface qt`]),
  'command-windows': commandsFor('windows', ({ name }) => [`Get-FileHash .\\${name} -Algorithm SHA256`]),

  'history-index': ({ history }) => html`
    <p>Versions</p>
    <ul>
      ${history.map(({ version, date }) => html`<li><a href="#v${version}">${version} ${day(date, 'medium')}</a></li>`)}
    </ul>`,

  history: ({ history }) => {
    const latest = newest(history);
    return html`${history.map(
      (release) => html`
        <section id="v${release.version}">
          <h2><a href="#v${release.version}"><span class="visually-hidden">Version </span>${release.version}</a></h2>
          ${release.version === latest && badge('Latest')}
          ${release.isPrerelease && badge('Pre-release')}
          ${isSecurityRelease(release) && badge('Security')}
          <p class="published">${day(release.date, 'long')} · ${external(release.url, 'View on GitHub')}</p>
          ${release.isPrerelease ? html`<details><summary>${icon('chevron')}Show the notes</summary>${notes(release)}</details>` : notes(release)}
        </section>`,
    )}`;
  },
};

const card = (file, i) => html`
  <li class="card">
    ${icon(file.icon)}
    <div>
      <h3>${file.title}${file.frontend && ` · ${file.frontend}`}</h3>
      <p>${file.about}${isRecommended(file, i) && ' (recommended)'}.</p>
      <p class="size">${megabytes(file.size)} · ${file.arch}</p>
    </div>
    <a href="${file.url}" aria-label="Download ${file.name}">${icon('download')}</a>
  </li>`;

const bothIncluded = html`
  <li class="card plain">
    ${icon('windows')}
    <div>
      <h3>Both interfaces included</h3>
      <p>Every Linux package contains GPUI and Qt. Switch between them in Settings.</p>
    </div>
  </li>`;

/** The interfaces in a format, which one file or separate files can offer. */
function interfaces({ format, qt }, release) {
  const same = files(release).filter((file) => file.format === format);
  const names = [...new Set(same.flatMap(({ frontend }) => frontend ?? ['GPUI', 'Qt/QML']))];
  if (names.length === 1) return `${names[0]} only.`;
  return `${names.join(' and ')}${same.some(({ frontend }) => frontend) ? ' in separate files' : ''}. ${qt}`;
}

/** The notes without a first line that only repeats the version. */
const notes = ({ version, notes: source }) => {
  const text = source.replace(/^#+ .*\n?/, (line) => (line.includes(version) ? '' : line)).trim();
  return html`<div class="notes">${text ? markdown(text) : html`<p>This release has no notes.</p>`}</div>`;
};
