import { heroArt } from '../art.mjs';
import { html, raw } from '../client/html.js';
import { icon } from '../client/slots.js';
import { external, releaseNotice, slot } from '../parts.mjs';
import { screenshot } from '../pictures.mjs';
import { links, site } from '../site.mjs';

const frontends = [
  {
    id: 'gpui',
    label: 'GPUI',
    title: 'GPUI (Default)',
    about: 'The standard interface, built in Rust with GPUI and rendered with Vulkan. Aethergate opens in it by default.',
    checks: ['Works without Qt', 'Colors that follow the artwork', 'Recommended for most users'],
    image: 'home-gpui',
    alt: 'Aethergate Home in the GPUI interface with the {theme} theme: Mare Lamentorum artwork, news, events, and a violet Play button',
  },
  {
    id: 'qt',
    label: 'Qt/QML',
    badge: 'In development',
    title: 'Qt/QML (Experimental)',
    about: 'The same pages built with Qt Quick. It has started the game through native Steam, but not every account and launcher has been tried.',
    checks: ['Shares settings and login', 'Adds a session log', 'Switch back at any time'],
    image: 'home-qt',
    alt: 'Aethergate Home in the experimental Qt interface with the {theme} theme: the same layout with Dawntrail artwork and its golden accents',
  },
];

const steps = [
  { page: 'download/', title: 'Choose a package', text: 'AppImage, DEB, or RPM for x86-64, with sizes and checksums.' },
  { page: 'guides/installation/', title: 'Install it', text: 'One or two commands, explained for each package.' },
  { page: 'guides/setup/', title: 'Set up your account', text: 'A short wizard finds your launcher and recommends one.' },
];

/** `section` is a part of the Features page. */
const features = [
  { section: 'setup', icon: 'wand', title: 'First-Run Setup', text: 'Three steps from your account to a launcher that fits.' },
  { section: 'play', icon: 'steam', title: 'Steam Integration', text: 'Start the full game or the free trial from your Steam library.' },
  { section: 'runtimes', icon: 'layers', title: 'Runtime Detection', text: 'Finds Steam, Proton, Wine, XIVLauncher.Core, and your game.' },
  { section: 'updates', icon: 'refresh', title: 'Launcher Updates', text: 'Checks for new versions and verifies them with SHA-256.' },
  { section: 'appearance', icon: 'palette', title: 'Artwork Themes', text: 'Pick one of seven pictures, or your own, and the colors follow.' },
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
  body: (context) => {
    const { root } = context;
    return html`
      <section class="hero">
        ${heroArt}
        <div class="frame">
          <p class="eyebrow">A Linux Final Fantasy XIV Launcher</p>
          <h1>${site.name}</h1>
          <p class="lead">${site.description}</p>
          <div class="actions">
            ${slot('download', context)}
            <a class="button" href="${root}download/">All downloads</a>
            <a class="button repo" href="${links.repo}">${icon('github')}GitHub ${icon('external')}</a>
          </div>
          ${slot('main-file', context, 'p', 'class="main-file" id="main-file"')}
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

      <section class="start" id="download" aria-labelledby="download-title">
        <div class="panel">
          <div class="start-head">
            ${icon('tux')}
            <div>
              <h2 id="download-title">Linux Download</h2>
              <p>Get Aethergate for Linux and start playing FINAL FANTASY XIV.</p>
            </div>
            <p>
              ${slot('published', context, 'span')}
              <a href="${root}changelog/">See what’s new</a>
            </p>
          </div>
          ${releaseNotice}
          <ol class="steps">
            ${steps.map(({ page, title, text }) => html`<li><h3><a href="${root}${page}">${title}</a></h3><p>${text}</p></li>`)}
          </ol>
        </div>
      </section>

      <section class="features" id="features" aria-labelledby="features-title">
        <div class="frame">
          <h2 id="features-title">Features</h2>
          <ul class="columns">
            ${features.map(
              ({ section, icon: name, title, text }) => html`
                <li>
                  ${icon(name)}
                  <h3><a href="${root}features/#${section}">${title}</a></h3>
                  <p>${text}</p>
                </li>`,
            )}
          </ul>
          <p class="all"><a class="button" href="${root}features/">See all features</a></p>
        </div>
      </section>`;
  },
};
