// Uses the finished site in Chrome or Chromium. GitHub's answers are simulated.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { findBrowser, launch } from '../scripts/browser.mjs';
import { build } from '../scripts/build.mjs';
import { serve } from '../scripts/serve.mjs';
import { RELEASES, megabytes, packages } from '../src/client/release.js';
import { site } from '../src/site.mjs';
import { apiRelease, asset, savedApiRelease, savedRelease } from './helpers.mjs';

const paths = ['', 'guides/', ...['installation', 'setup', 'interfaces', 'steam', 'updating', 'troubleshooting'].map((guide) => `guides/${guide}/`)];

describe('in a browser', { skip: !findBrowser() && 'Chrome or Chromium was not found. Set CHROME_PATH to its location.' }, () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'aethergate-browser-test-'));
  let server;
  let browser;

  before(async () => {
    build(folder);
    server = await serve(folder, { base: new URL(site.url).pathname });
    browser = await launch();
  });

  after(async () => {
    await browser?.close();
    await server?.close();
    rmSync(folder, { recursive: true });
  });

  /** Opens a page of the site and waits until it has heard from GitHub. */
  async function open(target = '', { github = () => ({ body: savedApiRelease }), ...options } = {}) {
    const page = await browser.newPage(options);
    await page.answer('https://api.github.com/*', github);
    await page.goto(server.url + target);
    await page.waitFor(() => !document.querySelector('[data-slot]') || document.body.dataset.checked);
    return page;
  }

  const background = () => getComputedStyle(document.querySelector('.site-header')).backgroundColor;
  const dark = 'rgb(22, 21, 30)';
  const light = 'rgb(231, 230, 251)';

  describe('theme', () => {
    test('follows the system until the visitor chooses another one', async () => {
      const page = await open();
      assert.equal(await page.evaluate(background), dark);
      await page.emulate({ theme: 'light' });
      assert.equal(await page.evaluate(background), light);
      assert.equal(await page.evaluate(() => localStorage.length), 0);

      await page.click('.theme-toggle');
      assert.equal(await page.evaluate(background), dark);
      assert.equal(await page.evaluate(() => document.querySelector('.theme-toggle').getAttribute('aria-label')), 'Switch to light theme');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((meta) => meta.content)), ['#16151e', '#16151e']);
    });

    test('remembers the choice on every page', async () => {
      const page = await open();
      await page.click('.theme-toggle');
      await page.goto(`${server.url}guides/setup/`);
      assert.equal(await page.evaluate(background), light);
      await page.goto(server.url);
      assert.equal(await page.evaluate(background), light);
      assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'light');

      // Going back to the system's theme also forgets the choice.
      await page.click('.theme-toggle');
      assert.equal(await page.evaluate(background), dark);
      assert.equal(await page.evaluate(() => localStorage.getItem('theme')), null);
    });

    test('applies a saved choice before anything is painted', async () => {
      const page = await open();
      await page.click('.theme-toggle');
      await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `new MutationObserver((changes, observer) => {
          if (!document.body) return;
          window.themeAtStart = document.documentElement.dataset.theme;
          observer.disconnect();
        }).observe(document, { childList: true, subtree: true });`,
      });
      await page.goto(server.url);
      assert.equal(await page.evaluate(() => window.themeAtStart), 'light');
    });

    test('loads screenshots for the visible theme only', async () => {
      const page = await open('', { theme: 'light' });
      await page.evaluate(() => document.querySelector('.preview').scrollIntoView({ behavior: 'instant' }));
      const loaded = await page.waitFor(() => {
        const names = performance.getEntriesByType('resource').map(({ name }) => name).filter((name) => name.endsWith('.avif'));
        return names.length && names;
      });
      assert.equal(loaded.length, 1);
      assert.match(loaded[0], /home-gpui-light-/);
    });
  });

  describe('app preview', () => {
    const shown = () => [...document.querySelectorAll('.frontend')].filter((frontend) => frontend.checkVisibility()).map((frontend) => frontend.dataset.frontend);

    test('switches frontends with the mouse', async () => {
      const page = await open();
      assert.deepEqual(await page.evaluate(shown), ['gpui']);
      await page.click('.segmented label:has([value="qt"])');
      assert.deepEqual(await page.evaluate(shown), ['qt']);
      assert.match(await page.evaluate(() => document.querySelector('.segmented label:has(:checked)').innerText), /In development/i);
      const picture = await page.waitFor(() => [...document.querySelectorAll('.preview img')].find((image) => image.checkVisibility() && image.naturalWidth)?.currentSrc);
      assert.match(picture, /home-qt-dark-/);
      await page.click('.segmented label:has([value="gpui"])');
      assert.deepEqual(await page.evaluate(shown), ['gpui']);
    });

    test('switches frontends with the arrow keys', async () => {
      const page = await open();
      await page.evaluate(() => document.querySelector('[value="gpui"]').focus());
      await page.press('ArrowRight');
      assert.deepEqual(await page.evaluate(shown), ['qt']);
      await page.press('ArrowLeft');
      assert.deepEqual(await page.evaluate(shown), ['gpui']);
    });
  });

  describe('navigation', () => {
    const active = () => [...document.querySelectorAll('#menu [aria-current]')].map((link) => link.textContent).join();
    const settled = (id) => {
      const top = document.getElementById(id).getBoundingClientRect().top;
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const before = window.lastTop;
      window.lastTop = top;
      return before === top && (atEnd || Math.abs(top - 92) < 2);
    };

    test('scrolls to sections and marks the current one', async () => {
      const page = await open();
      assert.equal(await page.evaluate(active), 'Home');
      for (const [label, id] of [['Features', 'features'], ['Download', 'download']]) {
        await page.click(`#menu a[href="#${id}"]`);
        await page.waitFor(settled, id);
        assert.equal(await page.evaluate(active), label);
        assert.equal(await page.evaluate(() => location.hash), `#${id}`);
      }
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitFor(() => document.querySelector('#menu [aria-current]').textContent === 'Home');
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      await page.waitFor(() => document.querySelector('#menu [aria-current]').textContent === 'Features');
    });

    test('marks Guides on every guide and leads back to the home page', async () => {
      const page = await open('guides/steam/');
      assert.equal(await page.evaluate(active), 'Guides');
      assert.equal(await page.evaluate(() => document.querySelector('.guide nav [aria-current]').textContent), 'Steam integration');
      await page.click('#menu li:nth-child(3) a');
      await page.waitFor(() => location.hash === '#download' && document.body.dataset.checked);
      await page.waitFor(() => document.querySelector('#menu [aria-current]').textContent === 'Download');
    });

    test('offers a menu on small screens', async () => {
      const page = await open('', { width: 390, height: 844 });
      const isOpen = () => document.querySelector('#menu').checkVisibility();
      assert.equal(await page.evaluate(isOpen), false);
      await page.click('.menu-button');
      assert.equal(await page.evaluate(isOpen), true);
      await page.press('Escape');
      assert.equal(await page.evaluate(isOpen), false);
      assert.equal(await page.evaluate(() => document.activeElement.className), 'menu-button');

      await page.press('Enter');
      assert.equal(await page.evaluate(isOpen), true);
      await page.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Home');
      await page.click('#menu a[href="#features"]');
      assert.equal(await page.evaluate(isOpen), false);
      await page.waitFor(settled, 'features');

      // The open menu must not stay on top when the window becomes wide enough for the row.
      await page.click('.menu-button');
      await page.resize(1000, 800);
      await page.waitFor(() => !document.querySelector('#menu').matches(':popover-open'));
      assert.equal(await page.evaluate(isOpen), true);
    });
  });

  describe('download', () => {
    const facts = () => ({
      version: document.querySelector('.main-file').innerText,
      button: document.querySelector('.hero .primary').href,
      files: [...document.querySelectorAll('.card a')].map((link) => link.href),
      notes: document.querySelector('.notes').textContent,
      notice: document.querySelector('[data-release-notice]').checkVisibility(),
      checked: document.body.dataset.checked,
    });
    const savedFiles = packages(savedRelease).map(({ url }) => url);

    test('shows the saved release if it is still the latest', async () => {
      const page = await open();
      const { version, button, files, notice } = await page.evaluate(facts);
      const [{ title, arch, size }] = packages(savedRelease);
      assert.equal(version, `Version ${savedRelease.version} · ${title} for ${arch} · ${megabytes(size)}`);
      assert.equal(button, savedFiles[0]);
      assert.deepEqual(files, savedFiles);
      assert.equal(notice, false);
    });

    test('shows a newer release as soon as GitHub has one', async () => {
      const names = ['Aethergate-gpui-9.8.7-x86_64.AppImage', 'Aethergate-qt-9.8.7-x86_64.AppImage', 'aethergate_9.8.7-1_amd64.deb', 'Aethergate-9.8.7.flatpak'];
      const github = () => ({
        body: apiRelease({ body: '### Fixed\n- **Faster** <script>alert(1)</script>', assets: names.map((name) => asset(name, 12_345_678)) }),
      });
      const page = await open('', { github });
      const { version, button, files, notes, notice } = await page.evaluate(facts);
      assert.equal(version, 'Version 9.8.7 · AppImage for x86-64 · 12.3 MB');
      assert.equal(button, `${RELEASES}/download/v9.8.7/${names[0]}`);
      assert.deepEqual(files, names.slice(0, 3).map((name) => `${RELEASES}/download/v9.8.7/${name}`));
      assert.match(notes, /What’s new in 9\.8\.7\s+Fixed\s*Faster <script>alert\(1\)<\/script>/);
      assert.equal(notice, false);
      const cards = await page.evaluate(() => [...document.querySelectorAll('.card h3')].map((title) => title.textContent));
      assert.deepEqual(cards, ['AppImage · GPUI', 'AppImage · Qt/QML', 'DEB (Debian/Ubuntu)']);
      assert.ok(await page.evaluate(() => document.querySelector('[data-slot="summary"]').innerText.includes('Aethergate-9.8.7.flatpak (12.3 MB)')));

      const guide = await open('guides/installation/', { github });
      assert.ok(await guide.evaluate(() => document.querySelector('#deb code').textContent === 'sudo apt install ./aethergate_9.8.7-1_amd64.deb'));
    });

    test('asks GitHub only once in ten minutes', async () => {
      let questions = 0;
      const page = await open('', { github: () => ({ body: (questions += 1) && apiRelease() }) });
      await page.goto(`${server.url}guides/installation/`);
      await page.waitFor(() => document.querySelector('#appimage code').textContent.includes('9.8.7'));
      assert.equal(questions, 1);

      await page.evaluate(() => {
        const { release } = JSON.parse(sessionStorage.getItem('release'));
        sessionStorage.setItem('release', JSON.stringify({ release, time: Date.now() - 11 * 60 * 1000 }));
      });
      await page.goto(server.url);
      await page.waitFor(() => document.body.dataset.checked);
      assert.equal(questions, 2);
    });

    for (const [reason, github] of Object.entries({
      'cannot be reached': () => null,
      'limits requests': () => ({ status: 403, body: { message: 'API rate limit exceeded' } }),
      'answers with an error': () => ({ status: 500 }),
      'answers with something else': () => ({ body: '<html>' }),
      'offers no Linux packages yet': () => ({ body: apiRelease({ assets: [] }) }),
    })) {
      test(`keeps the saved release and links to all of them if GitHub ${reason}`, async () => {
        const page = await open('', { github });
        const { button, files, notice, checked } = await page.evaluate(facts);
        assert.equal(checked, 'no');
        assert.equal(button, savedFiles[0]);
        assert.deepEqual(files, savedFiles);
        assert.equal(notice, true);
        assert.equal(await page.evaluate(() => document.querySelector('[data-release-notice] a').href), RELEASES);
      });
    }

    test('copies the commands for the chosen package', async () => {
      const page = await open('', { github: () => ({ body: apiRelease() }) });
      const copy = '.install .command:is(:checked + label + *) .copy';
      await page.click(copy);
      await page.waitFor(() => document.querySelector('.copy span').textContent === 'Copied');
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'chmod +x Aethergate-9.8.7-x86_64.AppImage\n./Aethergate-9.8.7-x86_64.AppImage');
      await page.click('label[for="format-deb"]');
      await page.click(copy);
      await page.waitFor(() => navigator.clipboard.readText().then((copied) => copied === 'sudo apt install ./aethergate_9.8.7-1_amd64.deb'));
    });

    test('selects the commands if copying is not allowed', async () => {
      const page = await open();
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
      await page.click('.copy');
      await page.waitFor(() => document.querySelector('.copy span').textContent === 'Press Ctrl+C');
      const selected = await page.evaluate(() => getSelection().toString().trim());
      assert.equal(selected, packages(savedRelease)[0].commands.join('\n'));
    });
  });

  describe('every page', () => {
    test('loads without errors', async () => {
      for (const target of paths) {
        const page = await open(target);
        assert.deepEqual(page.errors, [], target);
      }
    });

    test('fits windows of any width', async () => {
      for (const target of paths) {
        const page = await open(target);
        for (const width of [320, 360, 390, 480, 767, 768, 820, 959, 960, 1024, 1135, 1136, 1280, 1920]) {
          await page.resize(width, 900);
          const wide = await page.evaluate(() => {
            const outside = [...document.querySelectorAll('body *')].filter(
              (element) => element.checkVisibility() && !element.closest('.hero-art, .table, .visually-hidden') && element.getBoundingClientRect().right > innerWidth + 0.5,
            );
            return [document.documentElement.scrollWidth > innerWidth && 'page', ...outside.map((element) => element.outerHTML.slice(0, 80))].filter(Boolean);
          });
          assert.deepEqual(wide, [], `${target || 'home'} at ${width}px`);
        }
      }
    });

    test('has a missing-page message that works at any address', async () => {
      const page = await open('no/such/page/');
      assert.equal(await page.evaluate(() => document.querySelector('h1').textContent), 'Page not found');
      assert.equal(await page.evaluate(background), dark);
      assert.equal(await page.evaluate(() => document.querySelector('.primary').href), server.url);
    });
  });

  describe('accessibility', () => {
    test('offers a way past the navigation', async () => {
      const page = await open();
      await page.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
      await page.waitFor(() => document.activeElement.getBoundingClientRect().top >= 0);
      await page.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
    });

    test('shows the focus on every control', async () => {
      const page = await open('', { github: () => ({ body: apiRelease() }) });
      const seen = [];
      for (let i = 0; i < 60; i += 1) {
        await page.press('Tab');
        const stop = await page.evaluate(() => {
          const element = document.activeElement;
          if (element === document.body) return null;
          const outlined = [element, element.closest('label'), element.nextElementSibling].some((part) => part && getComputedStyle(part).outlineStyle === 'solid');
          return { name: element.getAttribute('aria-label') ?? (element.textContent.trim() || element.id || element.value), outlined };
        });
        if (!stop) break;
        assert.ok(stop.outlined, `${stop.name} shows no focus`);
        seen.push(stop.name);
      }
      for (const name of ['Home', 'Switch to light theme', 'Download', 'All downloads', 'gpui', 'format-appimage', 'Copy', 'MIT license']) {
        assert.ok(seen.some((label) => label.startsWith(name)), `${name} can be reached with the keyboard: ${seen.join(', ')}`);
      }
    });

    test('moves nothing if the visitor prefers less motion', async () => {
      const motion = () => [getComputedStyle(document.documentElement).scrollBehavior, getComputedStyle(document.querySelector('.button')).transitionDuration.split(',')[0]];
      assert.deepEqual(await (await open()).evaluate(motion), ['smooth', '0.15s']);
      assert.deepEqual(await (await open('', { reducedMotion: true })).evaluate(motion), ['auto', '0s']);
    });

    test('works without JavaScript', async () => {
      const page = await browser.newPage({ width: 390, height: 844 });
      await page.send('Emulation.setScriptExecutionDisabled', { value: true });
      await page.goto(server.url);
      const visible = (selector) => [...document.querySelectorAll(selector)].filter((element) => element.checkVisibility()).length;
      assert.equal(await page.evaluate(visible, '.theme-toggle, .copy'), 0, 'buttons that need scripts are hidden');
      assert.equal(await page.evaluate(visible, '.card a'), packages(savedRelease).length);
      await page.click('.segmented label:has([value="qt"])');
      assert.equal(await page.evaluate(visible, '[data-frontend="qt"]'), 1);
      await page.click('.install label:last-of-type');
      assert.equal(await page.evaluate(visible, '.install .command'), 1);
      await page.click('.notes summary');
      assert.equal(await page.evaluate(visible, '.notes .prose'), 1);
      await page.click('.menu-button');
      assert.equal(await page.evaluate(visible, '#menu'), 1);
    });
  });
});
