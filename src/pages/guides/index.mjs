// The guides and the layout they share.

import { html, raw } from '../../client/html.js';
import { icon } from '../../client/slots.js';
import { installation } from './installation.mjs';
import { interfaces } from './interfaces.mjs';
import { setup } from './setup.mjs';
import { steam } from './steam.mjs';
import { troubleshooting } from './troubleshooting.mjs';
import { updating } from './updating.mjs';

const guides = [installation, setup, interfaces, steam, updating, troubleshooting];
const description = 'Install Aethergate, set up your account, choose an interface, use it with Steam, keep it up to date, and fix problems.';

const overview = {
  path: 'guides/',
  title: 'Guides',
  description,
  body: ({ root }) => html`
    <div class="page-head">
      <div class="frame">
        <h1>Guides</h1>
        <p class="lead">From the first download to playing the game.</p>
      </div>
    </div>
    <div class="frame">
      <ul class="guide-list">
        ${guides.map(
          (guide) => html`
            <li>
              ${icon(guide.icon)}
              <div>
                <h2><a href="${root}guides/${guide.slug}/">${guide.title}</a></h2>
                <p>${guide.summary}</p>
              </div>
              ${icon('arrow')}
            </li>`,
        )}
      </ul>
    </div>`,
};

const page = (guide, i) => ({
  path: `guides/${guide.slug}/`,
  title: guide.title,
  description: `${guide.summary} A guide for Aethergate, the Final Fantasy XIV launcher for Linux.`,
  body: (context) => {
    const { root } = context;
    const sections = guide.sections(context);
    const [previous, next] = [guides[i - 1], guides[i + 1]];
    return html`
      <div class="page-head">
        <div class="frame">
          <p class="eyebrow"><a href="${root}guides/">Guides</a></p>
          <h1>${guide.title}</h1>
          <p class="lead">${guide.summary}</p>
        </div>
      </div>
      <div class="frame guide">
        <nav aria-label="Guides">
          <ul>
            ${guides.map(
              (other) => html`
                <li>
                  <a href="${root}guides/${other.slug}/" ${other === guide && raw('aria-current="page"')}>${icon(other.icon)}${other.short}</a>
                  ${other === guide && html`<ul>${sections.map(({ id, title }) => html`<li><a href="#${id}">${title}</a></li>`)}</ul>`}
                </li>`,
            )}
          </ul>
        </nav>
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
