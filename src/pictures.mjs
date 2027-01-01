// Screenshots. scripts/images.mjs writes the files and data/images.json.

import { readFileSync } from 'node:fs';
import { html, raw } from './client/html.js';

const images = JSON.parse(readFileSync(new URL('../data/images.json', import.meta.url), 'utf8'));

/** A screenshot, usually one per theme. The hidden one is lazy, so browsers do not load it. */
export function screenshot(root, name, { alt, sizes, caption }) {
  const pair = [
    { file: `${name}-dark`, only: 'only-dark', theme: 'Amethyst' },
    { file: `${name}-light`, only: 'only-light', theme: 'Light' },
  ];
  const pictures = (images[name] ? [{ file: name }] : pair).map(({ file, only, theme }) => {
    const { width, height, widths } = images[file];
    const at = (size) => `${root}images/${file}-${size}.avif`;
    return html`
      <a href="${at(widths.at(-1))}" ${only && raw(`class="${only}"`)}>
        <img src="${at(widths[0])}" srcset="${widths.map((size) => `${at(size)} ${size}w`).join(', ')}" sizes="${sizes}"
          width="${width}" height="${height}" loading="lazy" decoding="async" alt="${alt.replace('{theme}', theme)}">
        <span class="visually-hidden">Open full size</span>
      </a>`;
  });
  return html`<figure class="screenshot">${pictures}${caption && html`<figcaption>${caption}</figcaption>`}</figure>`;
}
