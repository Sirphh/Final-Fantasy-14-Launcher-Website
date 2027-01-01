import { html } from '../client/html.js';
import { external, pageHead, releaseNotice, slot } from '../parts.mjs';
import { links } from '../site.mjs';

export const changelog = {
  path: 'changelog/',
  source: 'history',
  title: 'Changelog',
  description: 'Release notes for every version of Aethergate, the Final Fantasy XIV launcher for Linux: new features, changes, fixes, and security updates.',
  body: (context) => html`
    ${pageHead({ title: 'Changelog', lead: 'What changed in each version of Aethergate, from its releases on GitHub.' })}
    <div class="frame docs">
      ${slot('history-index', context, 'nav', 'aria-label="Versions"')}
      <div>
        ${releaseNotice}
        ${slot('history', context, 'div', 'class="prose releases"')}
        <p class="all">${external(links.releases, 'All releases and files on GitHub')}</p>
      </div>
    </div>`,
};
