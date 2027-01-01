// The guides and the layout they share. To add one, write a file like the others and put it in a group.

import { html, raw } from '../../client/html.js';
import { icon } from '../../client/slots.js';
import { pageHead } from '../../parts.mjs';
import { artwork } from './artwork.mjs';
import { installation } from './installation.mjs';
import { interfaces } from './interfaces.mjs';
import { runtimes } from './runtimes.mjs';
import { setup } from './setup.mjs';
import { steam } from './steam.mjs';
import { troubleshooting } from './troubleshooting.mjs';
import { updating } from './updating.mjs';

const groups = [
  { title: 'Get started', text: 'Install Aethergate and choose how you play.', guides: [installation, setup] },
  { title: 'Play the game', text: 'Connect Aethergate with Steam, Proton, Wine, or XIVLauncher.Core.', guides: [steam, runtimes] },
  { title: 'Manage Aethergate', text: 'Change how it looks, stay up to date, and fix problems.', guides: [artwork, interfaces, updating, troubleshooting] },
];
const guides = groups.flatMap((group) => group.guides);

const overview = {
  path: 'guides/',
  title: 'Guides',
  description:
    'Install Aethergate, set up your account, use it with Steam, configure Proton or Wine, choose artwork, switch interfaces, stay up to date, and fix problems.',
  body: ({ root }) => html`
    ${pageHead({ title: 'Guides', lead: 'From the first download to playing the game.' })}
    <div class="frame">
      ${groups.map(
        (group) => html`
          <section class="topic">
            <div>
              <h2>${group.title}</h2>
              <p>${group.text}</p>
            </div>
            <ul class="guide-list">
              ${group.guides.map(
                (guide) => html`
                  <li>
                    ${icon(guide.icon)}
                    <div>
                      <h3><a href="${root}guides/${guide.slug}/">${guide.title}</a></h3>
                      <p>${guide.summary}</p>
                    </div>
                    ${icon('arrow')}
                  </li>`,
              )}
            </ul>
          </section>`,
      )}
    </div>`,
};

/** Every guide, with the sections of the current one. */
const navigation = (root, current, sections) => html`
  <nav aria-label="Guides">
    ${groups.map(
      (group) => html`
        <p>${group.title}</p>
        <ul>
          ${group.guides.map(
            (guide) => html`
              <li>
                <a href="${root}guides/${guide.slug}/" ${guide === current && raw('aria-current="page"')}>${icon(guide.icon)}${guide.short}</a>
                ${guide === current && html`<ul>${sections.map(({ id, title }) => html`<li><a href="#${id}">${title}</a></li>`)}</ul>`}
              </li>`,
          )}
        </ul>`,
    )}
  </nav>`;

const page = (guide, i) => ({
  path: `guides/${guide.slug}/`,
  title: guide.title,
  description: `${guide.summary} A guide for Aethergate, the Final Fantasy XIV launcher for Linux.`,
  body: (context) => {
    const { root } = context;
    const sections = guide.sections(context);
    const [previous, next] = [guides[i - 1], guides[i + 1]];
    return html`
      ${pageHead({ above: html`<a href="${root}guides/">Guides</a>`, title: guide.title, lead: guide.summary })}
      <div class="frame docs">
        ${navigation(root, guide, sections)}
        <article class="prose">
          ${sections.map(({ id, title, body }) => html`<section id="${id}"><h2><a href="#${id}">${title}</a></h2>${body}</section>`)}
          <nav class="pager" aria-label="More guides">
            ${previous && html`<a href="${root}guides/${previous.slug}/" rel="prev"><small>Previous</small>${previous.title}</a>`}
            ${next && html`<a href="${root}guides/${next.slug}/" rel="next"><small>Next</small>${next.title}</a>`}
          </nav>
        </article>
      </div>`;
  },
});

export const guidePages = [overview, ...guides.map(page)];
