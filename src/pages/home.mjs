import { heroArt } from '../art.mjs';
import { html, raw } from '../client/html.js';
import { icon } from '../client/slots.js';
import { external, slot } from '../layout.mjs';
import { screenshot } from '../pictures.mjs';
import { links, site } from '../site.mjs';

const frontends = [
  {
    id: 'gpui',
    label: 'GPUI',
    title: 'GPUI (Default)',
    about: 'The standard interface, built in Rust with GPUI and rendered with Vulkan. Aethergate opens in it by default.',
    checks: ['Works without Qt', 'Eight themes, custom artwork', 'Recommended for most users'],
    image: 'home-gpui',
    alt: 'Aethergate Home in the GPUI interface with the {theme} theme: expansion artwork, news, events and the Play button',
  },
  {
    id: 'qt',
    label: 'Qt/QML',
    badge: 'In development',
    title: 'Qt/QML (Experimental)',
    about: 'The same pages built with Qt Quick. It has started the game through native Steam, but not every account and launcher has been tried.',
    checks: ['Shares settings and login', 'Adds a session log', 'Switch back at any time'],
    image: 'home-qt',
    alt: 'Aethergate Home in the experimental Qt interface with the {theme} theme: the same layout with Dawntrail artwork',
  },
];

const features = [
  {
    icon: 'wand',
    title: 'First-Run Setup',
    text: 'A three-step wizard finds what is installed, recommends a launcher, and lets you review before saving.',
  },
  {
    icon: 'steam',
    title: 'Steam Integration',
    text: 'Optional Steam integration for the full game and free trial, with a launch hook and XLM bridge for integrated sign-in.',
  },
  {
    icon: 'layers',
    title: 'Runtime Detection',
    text: 'Automatically detects native and Flatpak Steam, Proton, Wine, XIVLauncher.Core, and your game files.',
  },
  {
    icon: 'refresh',
    title: 'Launcher Updates',
    text: 'In-app update checks with SHA-256 verification. AppImages are replaced in place, with a backup.',
  },
  {
    icon: 'palette',
    title: 'Customizable Themes',
    text: 'Eight built-in themes, your own Home artwork, and an adjustable interface size.',
  },
];

const more = [
  ['News and patch notes', 'Lodestone headlines and events, saved for offline reading.'],
  ['World status', 'Refreshed every three minutes. Pin your world to Home.'],
  ['Character profiles', 'Jobs and gear from public Lodestone pages, without signing in.'],
  ['Session tracking', 'Shows play time and keeps the game from starting twice.'],
  ['Integrity check', 'A read-only look at key game files. It repairs nothing.'],
  ['Command line', html`<code>--launch</code> skips the window. <code>--offline</code> uses saved content.`],
];

const preview = ({ id, title, about, checks, image, alt }, root) => html`
  <div class="frontend" data-frontend="${id}">
    ${screenshot(root, image, { alt, sizes: '(min-width: 71em) 695px, (min-width: 60em) 58vw, 94vw' })}
    <div class="about">
      <h3>${title}</h3>
      <p>${about}</p>
      <ul class="checks">${checks.map((text) => html`<li>${icon('check')}${text}</li>`)}</ul>
    </div>
  </div>`;

export const home = {
  path: '',
  description: site.description,
  body: ({ root, release }) => html`
    <section class="hero" id="top">
      ${heroArt}
      <div class="frame">
        <p class="eyebrow">A Linux Final Fantasy XIV Launcher</p>
        <h1>${site.name}</h1>
        <p class="lead">${site.description}</p>
        <div class="actions">
          ${slot('download', release)}
          <a class="button" href="#download">All downloads</a>
          <a class="button repo" href="${links.repo}">${icon('github')}GitHub ${icon('external')}</a>
        </div>
        ${slot('main-file', release, 'p', 'class="main-file" id="main-file"')}
      </div>
    </section>

    <section class="preview" aria-labelledby="preview-title">
      <div class="frame">
        <div class="preview-head">
          <div>
            <h2 id="preview-title">App Preview</h2>
            <p>Choose a frontend to see the Aethergate experience.</p>
          </div>
          <fieldset class="segmented">
            <legend class="visually-hidden">Frontend</legend>
            ${frontends.map(
              ({ id, label, badge }, i) => html`
                <label>
                  <input class="visually-hidden" type="radio" name="frontend" value="${id}" ${i === 0 && raw('checked')}>
                  ${label} ${badge && html`<span class="badge">${badge}</span>`}
                </label>`,
            )}
          </fieldset>
        </div>
        ${frontends.map((frontend) => preview(frontend, root))}
      </div>
    </section>

    <section class="download" id="download" aria-labelledby="download-title">
      <div class="panel">
        <div class="offer">
          ${icon('tux')}
          <div>
            <h2 id="download-title">Linux Download</h2>
            <p>Get Aethergate for Linux and start playing FINAL FANTASY XIV.</p>
            ${slot('summary', release)}
          </div>
          <div class="files">
            ${slot('packages', release, 'ul')}
            <p class="notice" role="status" data-release-notice hidden>
              The latest release could not be checked on GitHub, so there may be a newer version.
              ${external(links.releases, 'See all releases')}
            </p>
          </div>
        </div>
        ${slot('notes', release)}
        <div class="instructions">
          <div>
            <h3>Install Instructions</h3>
            <p>Quick start for Linux.</p>
          </div>
          <ol>
            <li>Download the AppImage, DEB, or RPM package.</li>
            <li>
              Make it executable (AppImage) or install it with your package manager (DEB, RPM).
              ${slot('install', release)}
            </li>
            <li>Launch Aethergate and follow the <a href="${root}guides/setup/">first-run setup wizard</a>.</li>
          </ol>
        </div>
      </div>
    </section>

    <section class="features" id="features" aria-labelledby="features-title">
      <div class="frame">
        <h2 id="features-title">Features</h2>
        <ul class="columns">
          ${features.map(
            (feature) => html`
              <li>
                ${icon(feature.icon)}
                <h3>${feature.title}</h3>
                <p>${feature.text}</p>
              </li>`,
          )}
        </ul>
        <ul class="more">
          ${more.map(([title, text]) => html`<li>${icon('check')}<strong>${title}</strong> <span>${text}</span></li>`)}
        </ul>
      </div>
    </section>`,
};
