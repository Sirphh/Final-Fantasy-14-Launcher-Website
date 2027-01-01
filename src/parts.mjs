// Parts that several pages use.

import { html, raw } from './client/html.js';
import { external, icon, slots } from './client/slots.js';
import { links } from './site.mjs';

export { external };

/** Markup that depends on a release. See src/client/slots.js. */
export const slot = (name, context, tag = 'div', attributes = '') =>
  html`<${raw(tag)} ${raw(attributes)} data-slot="${name}">${slots[name](context)}</${raw(tag)}>`;

/** The top of every page except Home. */
export const pageHead = ({ title, lead, above, below }) => html`
  <div class="page-head">
    <div class="frame">
      ${above && html`<p class="eyebrow">${above}</p>`}
      <h1>${title}</h1>
      <p class="lead">${lead}</p>
      ${below}
    </div>
  </div>`;

/** Appears if GitHub can't be reached. */
export const releaseNotice = html`
  <p class="notice" role="status" data-release-notice hidden>
    The latest release could not be checked on GitHub, so there may be a newer version.
    ${external(links.releases, 'See all releases')}
  </p>`;

/** A card that leads to another page. */
export const linkCard = ({ href, icon: name, title, text }) => html`
  <li class="card">
    ${icon(name)}
    <div>
      <h3>${title}</h3>
      <p>${text}</p>
    </div>
    <a href="${href}" aria-label="${title}">${icon('arrow')}</a>
  </li>`;
