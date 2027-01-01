// Everything on the site that depends on a release. The build fills these slots from the saved
// snapshot, and the browser fills them again if GitHub has something newer.

import { html, raw } from './html.js';
import { markdown } from './markdown.js';
import { RELEASES, megabytes, otherFiles, packages } from './release.js';

/** Icons are symbols in a sprite that the build adds to each page. The stylesheet sets their size. */
export const icon = (name) => html`<svg class="icon" width="18" height="18" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** Pages with slots always get these icons, because a newer release can need any of them. */
export const slotIcons = ['download', 'cube', 'layers', 'windows', 'copy', 'chevron', 'external'];

export const command = (lines) => html`
  <div class="command">
    <pre><code>${lines.map((line, i) => html`<span>${line}${i < lines.length - 1 && '\n'}</span>`)}</code></pre>
    <button class="copy" type="button">${icon('copy')}<span>Copy</span></button>
  </div>`;

const longDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });

const main = (release) => packages(release)[0];

/** One package per format, for the install commands. */
const perFormat = (release) =>
  packages(release).filter((file, i, all) => all.findIndex((other) => other.format === file.format) === i);

const commandsFor = (format, choose = (file) => file.commands) => (release) => {
  const file = perFormat(release).find((other) => other.format === format);
  return file ? command(choose(file)) : html`<p>This release has no such package.</p>`;
};

export const slots = {
  version: (release) => html`${release.version}`,

  download: (release) => html`
    <a class="button primary" href="${main(release).url}" aria-describedby="main-file">${icon('download')}Download</a>`,

  'main-file': (release) => html`
    Version ${release.version} · ${main(release).title} for ${main(release).arch} · ${megabytes(main(release).size)}`,

  summary: (release) => html`
    <p>Version ${release.version} · <time datetime="${release.date}">${longDate(release.date)}</time></p>
    <ul>
      ${otherFiles(release).map(otherFile)}
      <li><a href="${RELEASES}">All releases ${icon('external')}</a></li>
    </ul>`,

  packages: (release) => {
    const files = packages(release);
    return html`
      ${files.map(card)}
      ${files.every((file) => !file.frontend) && bothIncluded}`;
  },

  notes: (release) => {
    // GitHub shows the version above the notes, and so does the summary below.
    const notes = release.notes.replace(/^#+ \[?v?\d+\.\d+\.\d+.*\n/, '');
    return html`
      <details class="notes">
        <summary>${icon('chevron')}What’s new in ${release.version}</summary>
        <div class="prose">
          ${notes ? markdown(notes) : html`<p>This release has no notes.</p>`}
          <p><a href="${release.url}">Read this release on GitHub ${icon('external')}</a></p>
        </div>
      </details>`;
  },

  install: (release) => html`
    <fieldset class="install">
      <legend class="visually-hidden">Commands for your package</legend>
      ${perFormat(release).map(
        (file, i) => html`
          <input class="visually-hidden" type="radio" name="format" id="format-${file.format}" ${i === 0 && raw('checked')}>
          <label for="format-${file.format}">${file.title}</label>
          ${command(file.commands)}`,
      )}
    </fieldset>`,

  checksums: (release) => {
    const file = release.assets.find(({ name }) => name === 'SHA256SUMS');
    return html`<a href="${file?.url ?? release.url}">Download it</a>`;
  },

  'command-appimage': commandsFor('appimage'),
  'command-deb': commandsFor('deb'),
  'command-rpm': commandsFor('rpm'),
  'command-no-fuse': commandsFor('appimage', ({ name }) => [`APPIMAGE_EXTRACT_AND_RUN=1 ./${name}`]),
  'command-interface': commandsFor('appimage', ({ name }) => [`./${name} --interface qt`]),
};

const card = (file) => html`
  <li class="card">
    ${icon(file.icon)}
    <div>
      <h3>${file.title}${file.frontend && ` · ${file.frontend}`}</h3>
      <p>${file.about}</p>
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

const otherFile = (file) => {
  if (file.name === 'SHA256SUMS') return html`<li><a href="${file.url}">SHA-256 checksums</a></li>`;
  const label = /windows.*x86_64\.exe$/i.test(file.name) ? 'Windows x64' : file.name;
  return html`<li><a href="${file.url}">${label}</a> (${megabytes(file.size)})</li>`;
};
