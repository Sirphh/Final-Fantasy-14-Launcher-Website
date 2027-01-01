import { html } from '../client/html.js';
import { site } from '../site.mjs';

export const notFound = {
  file: '404.html',
  // GitHub Pages shows this page at any address, so its links have to be absolute.
  root: new URL(site.url).pathname,
  isError: true,
  title: 'Page not found',
  description: 'This page does not exist.',
  body: ({ root }) => html`
    <div class="page-head">
      <div class="frame">
        <h1>Page not found</h1>
        <p class="lead">There is nothing at this address. It may have moved, or the link may be mistyped.</p>
        <div class="actions">
          <a class="button primary" href="${root}">Go to the home page</a>
          <a class="button" href="${root}guides/">Read the guides</a>
        </div>
      </div>
    </div>`,
};
