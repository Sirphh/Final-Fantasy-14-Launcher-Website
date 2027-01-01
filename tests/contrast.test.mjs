// Checks the color pairs that the stylesheets combine against WCAG AA.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/styles/theme.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries(
  [...css.matchAll(/--([\w-]+): light-dark\((#\w+), (#\w+)\);/g)].map(([, name, light, dark]) => [name, { light, dark }]),
);

function luminance(color) {
  const digits = color.length === 4 ? [...color.slice(1)].map((digit) => digit + digit) : color.slice(1).match(/../g);
  const [r, g, b] = digits.map((digit) => {
    const value = parseInt(digit, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const page = ['page-top', 'page-bottom', 'hero-top', 'hero-bottom', 'panel-top', 'panel-bottom'];
const pairs = {
  // Text needs 4.5:1.
  4.5: {
    heading: [...page, 'header', 'footer', 'card', 'code', 'track', 'chip', 'button-hover'],
    text: [...page, 'footer', 'card', 'track'],
    muted: [...page, 'footer', 'card', 'track'],
    link: [...page, 'footer', 'card'],
    eyebrow: ['hero-top', 'hero-bottom'],
    'on-primary': ['primary', 'primary-hover', 'badge-selected'],
    'badge-text': ['badge'],
  },
  // Icons, borders of controls and the focus ring need 3:1.
  3: {
    accent: [...page, 'header', 'card', 'track'],
    'button-line': ['hero-top', 'hero-bottom'],
    primary: ['track', 'page-top'],
  },
};

for (const theme of ['light', 'dark']) {
  test(`the ${theme} theme has enough contrast`, () => {
    for (const [minimum, group] of Object.entries(pairs)) {
      for (const [front, backs] of Object.entries(group)) {
        for (const back of backs) {
          const ratio = contrast(tokens[front][theme], tokens[back][theme]);
          assert.ok(ratio >= minimum, `${front} on ${back} has ${ratio.toFixed(2)}:1 and needs ${minimum}:1`);
        }
      }
    }
  });
}
