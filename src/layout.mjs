// The frame around every page: head, header and footer.

import { createHash } from 'node:crypto';
import { logo } from './art.mjs';
import { groupCode, html, raw } from './client/html.js';
import { fingerprint } from './client/release.js';
import { external, icon, slotIcons } from './client/slots.js';
import { sprite } from './icons.mjs';
import { links, movedSections, navigation, site } from './site.mjs';

// Runs before the first paint, so a saved theme never flashes the other one.
const applyTheme = `document.documentElement.classList.add('js');try{const t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}`;

// On the home page, links to sections of the old one-page site go on to the page that has them now.
const followMovedSections = `(()=>{const go=()=>{const page=${JSON.stringify(movedSections)}[location.hash];if(page)location.replace(page)};go();addEventListener('hashchange',go)})()`;

const policy = (scripts) =>
  [
    "default-src 'none'",
    `script-src 'self' ${scripts.map((script) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`).join(' ')}`,
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "manifest-src 'self'",
    'connect-src https://api.github.com',
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

const colors = { dark: '#16151e', light: '#e7e6fb' };

/**
 * @param page.path    Folder of the page below the site root, such as `guides/setup/`.
 * @param page.source  What its slots show: the latest `release` or the `history` of all releases.
 * @param page.root    Way back to the site root. The error page sets it, because it can appear anywhere.
 */
export function layout(page, { assets, release, history }) {
  const { path = '', title, description, body, source = 'release', isError = false } = page;
  const root = page.root ?? '../'.repeat(path.split('/').length - 1);
  const isHome = !path && !isError;
  const url = site.url + path;
  const data = { release, history };
  const content = body({ root, ...data });
  const hasSlots = String(content).includes('data-slot=');
  const name = title ? `${title} · ${site.name}` : `${site.name}: Final Fantasy XIV launcher for Linux`;
  const scripts = isHome ? [applyTheme, followMovedSections] : [applyTheme];

  const menu = navigation.map(({ label, path: target }) => {
    const here = target ? path.startsWith(target) : isHome;
    return html`
      <li><a href="${root + target || './'}" ${here && raw(`aria-current="${path === target ? 'page' : 'true'}"`)}>${label}</a></li>`;
  });

  const document = html`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${raw(policy(scripts))}">
  <title>${name}</title>
  <meta name="description" content="${description}">
  ${
    isError
      ? raw('<meta name="robots" content="noindex">')
      : html`<link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${site.name}">
  <meta property="og:title" content="${title ?? site.name}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site.url}social.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Aethergate, a Linux Final Fantasy XIV launcher, beside a purple crystal">
  <meta name="twitter:card" content="summary_large_image">`
  }
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${colors.dark}" data-dark="${colors.dark}" data-light="${colors.light}">
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="${colors.light}" data-dark="${colors.dark}" data-light="${colors.light}">
  <link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
  <link rel="icon" href="${root}favicon.png" type="image/png" sizes="48x48">
  <link rel="apple-touch-icon" href="${root}apple-touch-icon.png">
  <link rel="preload" href="${root}fonts/source-serif-4.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${root}fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>
  ${scripts.map((script) => html`<script>${raw(script)}</script>`)}
  <link rel="stylesheet" href="${root}${assets}/site.css">
  <script type="module" src="${root}${assets}/site.js"></script>
  ${hasSlots && html`<script type="module" src="${root}${assets}/update.js"></script>`}
  ${isHome && raw(`<script type="application/ld+json">${JSON.stringify(softwareData(release)).replaceAll('<', '\\u003c')}</script>`)}
</head>
<body ${hasSlots && html`data-source="${source}" data-fingerprint="${fingerprint(data[source])}"`}>
  <!--sprite-->
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="frame">
      <a class="brand" href="${root || './'}">${logo}<span>${site.name}</span></a>
      <nav id="menu" popover aria-label="Main">
        <ul>
          ${menu}
          <li>${external(links.repo, 'GitHub')}</li>
        </ul>
      </nav>
      <button class="theme-toggle" type="button" aria-label="Switch theme"><span class="only-dark">${icon('sun')}</span><span class="only-light">${icon('moon')}</span></button>
      <button class="menu-button" type="button" popovertarget="menu" aria-label="Menu">${icon('menu')}${icon('close')}</button>
    </div>
  </header>

  <main id="main" tabindex="-1">${content}</main>

  <footer class="site-footer">
    <div class="frame">
      <a class="brand" href="${root || './'}">${logo}<span>${site.name}</span></a>
      <div class="legal">
        <p>Aethergate is an unofficial project and is not affiliated with Square Enix or Final Fantasy XIV.</p>
        <ul>
          <li>${external(links.repo, 'GitHub repository')}</li>
          <li>${external(links.issues, 'Issue tracker')}</li>
          <li>${external(links.license, 'MIT license')}</li>
        </ul>
        <p class="credit">
          Screenshots contain artwork © SQUARE ENIX, used under the
          <a href="${links.materials}">FINAL FANTASY XIV Materials Usage Policy</a>.
          Steam is a trademark of Valve Corporation.
        </p>
      </div>
    </div>
  </footer>
</body>
</html>
`;
  const text = groupCode(document);
  return text.replace('<!--sprite-->', () => String(sprite(text, hasSlots ? slotIcons : []))).replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n');
}

const softwareData = (release) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: site.name,
  description: site.description,
  url: site.url,
  image: `${site.url}social.png`,
  applicationCategory: 'GameApplication',
  operatingSystem: 'Linux',
  softwareVersion: release.version,
  datePublished: release.date,
  downloadUrl: `${site.url}download/`,
  license: links.license,
  sameAs: links.repo,
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
});
