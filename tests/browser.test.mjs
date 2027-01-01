// Uses the finished site in Chrome or Chromium. GitHub's answers are simulated.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { findBrowser, launch } from '../scripts/browser.mjs';
import { build } from '../scripts/build.mjs';
import { serve } from '../scripts/serve.mjs';
import { CHECKSUMS, RELEASES, files, megabytes, packages } from '../src/client/release.js';
import { movedSections, navigation, site } from '../src/site.mjs';
import { apiRelease, asset, github, paths, saved } from './helpers.mjs';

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

  /** Whether a page is complete, has heard from GitHub, and no longer fades in. Until then it ignores clicks. */
  const isReady = async () => {
    await new Promise(requestAnimationFrame);
    const { source, checked } = document.body.dataset;
    return document.readyState === 'complete' && !document.documentElement.matches(':active-view-transition') && (!source || Boolean(checked));
  };

  /** Opens a page of the site and waits until it is ready. `setup` runs in every page first. */
  async function open(target = '', { answer = github(), setup, ...options } = {}) {
    const page = await browser.newPage(options);
    await page.answer('https://api.github.com/*', answer);
    if (setup) await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${setup})()` });
    await page.goto(server.url + target);
    await page.waitFor(isReady);
    return page;
  }

  /** Waits until a page is at an address of the site, for example after a click on a link. */
  async function arrive(page, target) {
    await page.waitFor((url) => location.href === url, server.url + target);
    await page.waitFor(isReady);
  }

  const texts = (selector) => [...document.querySelectorAll(selector)].filter((element) => element.checkVisibility()).map((element) => element.innerText.replace(/\s+/g, ' ').trim());
  const top = (selector) => Math.round(document.querySelector(selector).getBoundingClientRect().top);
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
      assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'light');

      // Going back to the system's theme also forgets the choice.
      await page.click('.theme-toggle');
      assert.equal(await page.evaluate(background), dark);
      assert.equal(await page.evaluate(() => localStorage.getItem('theme')), null);

      // Back can show a page as it was left. Browsers without a window never do, so this pretends it.
      await page.evaluate(() => {
        localStorage.setItem('theme', 'light');
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      assert.equal(await page.evaluate(background), light);
    });

    test('applies a saved choice before anything is painted', async () => {
      const page = await open('', {
        setup: () =>
          new MutationObserver((changes, observer) => {
            if (!document.body) return;
            window.themeAtStart = document.documentElement.dataset.theme;
            observer.disconnect();
          }).observe(document, { childList: true, subtree: true }),
      });
      await page.click('.theme-toggle');
      await page.goto(`${server.url}features/`);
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

    test('shows the accent color of each artwork as it is in the screenshot', async () => {
      /** How much of each picture has the color beside its name. The Play button alone covers 3%. */
      const shares = () =>
        Promise.all(
          [...document.querySelectorAll('.gallery figure')].map(async (figure) => {
            const [image, dot] = ['img', 'circle'].map((name) => [...figure.querySelectorAll(name)].find((element) => element.checkVisibility()));
            image.loading = 'eager';
            await image.decode();
            const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight).getContext('2d');
            canvas.drawImage(image, 0, 0);
            const { data } = canvas.getImageData(0, 0, image.naturalWidth, image.naturalHeight);
            const color = getComputedStyle(dot).fill.match(/\d+/g).map(Number);
            let count = 0;
            for (let i = 0; i < data.length; i += 4) count += color.every((value, channel) => Math.abs(data[i + channel] - value) < 6);
            return { name: figure.querySelector('figcaption').innerText.trim(), share: (count * 4) / data.length };
          }),
        );
      for (const theme of ['dark', 'light']) {
        const all = await (await open('features/', { theme })).evaluate(shares);
        assert.equal(all.length, 8);
        for (const { name, share } of all) assert.ok(share > 0.02, `${name} (${theme}): ${share}`);
      }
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
    const current = '#menu [aria-current]';
    const marked = '.docs > nav [aria-current]';
    /** Whether a section is right below the header and the page has stopped moving. */
    const isAt = (selector) => {
      const before = window.lastTop;
      window.lastTop = document.querySelector(selector).getBoundingClientRect().top;
      return before === window.lastTop && Math.abs(before - 92) < 2;
    };

    test('opens a page of its own for every entry', async () => {
      const page = await open();
      const headings = new Set();
      for (const [i, { label, path: target }] of [...navigation.entries()].reverse()) {
        await page.click(`#menu li:nth-child(${i + 1}) a`);
        await arrive(page, target);
        assert.deepEqual(await page.evaluate(texts, current), [label]);
        headings.add(await page.evaluate(() => document.querySelector('h1').textContent));
      }
      assert.deepEqual([...headings].sort(), ['Aethergate', 'Changelog', 'Download', 'Features', 'Guides']);
      assert.equal(await page.evaluate(() => document.querySelector('#menu li:last-child a').href), 'https://github.com/Sirphh/Final-Fantasy-14-Launcher');
    });

    test('has the same place on every page', async () => {
      const places = async () => {
        await document.fonts.ready;
        return [...document.querySelectorAll('.site-header :is(a, button)')].map((element) => Object.values(element.getBoundingClientRect().toJSON()).join());
      };
      for (const width of [1280, 820, 390]) {
        const all = await Promise.all([...paths, 'no/such/page/'].map(async (target) => (await open(target, { width })).evaluate(places)));
        for (const [i, place] of all.entries()) assert.deepEqual(place, all[0], `${paths[i]} at ${width}px`);
      }
    });

    test('supports Back, Forward and Reload', async () => {
      const page = await open('features/');
      await page.click('.topics a[href="#updates"]');
      await page.waitFor(isAt, '#updates');
      await page.click('#updates a[href$="guides/updating/"]');
      await arrive(page, 'guides/updating/');

      await page.evaluate(() => history.back());
      await arrive(page, 'features/#updates');
      await page.waitFor(() => scrollY > 1000);
      await page.evaluate(() => history.forward());
      await arrive(page, 'guides/updating/');
      assert.deepEqual(await page.evaluate(texts, current), ['Guides']);

      await page.evaluate(() => (window.isOld = true));
      await page.send('Page.reload');
      await page.waitFor(() => !window.isOld);
      await arrive(page, 'guides/updating/');
      assert.equal(await page.evaluate(() => document.querySelector('h1').textContent), 'Update Aethergate');
    });

    test('sends links to sections of the old one-page site to the new pages', async () => {
      for (const [hash, target] of Object.entries(movedSections)) {
        const page = await open('guides/');
        await page.goto(server.url + hash);
        await arrive(page, target);
        // Back skips the redirect.
        await page.evaluate(() => history.back());
        await arrive(page, 'guides/');
        // Changing only the end of the address does not load the page again.
        await page.goto(server.url);
        await page.evaluate((value) => void (location.hash = value), hash);
        await arrive(page, target);
        await page.evaluate(() => history.back());
        await arrive(page, '');
      }
      const page = await open('#preview-title');
      assert.equal(await page.evaluate(() => location.hash), '#preview-title');
    });

    test('opens right at a section and scrolls there only within a page', async () => {
      const page = await open('features/#appearance');
      const behavior = () => getComputedStyle(document.documentElement).scrollBehavior;
      await page.waitFor(isAt, '#appearance');
      assert.equal(await page.evaluate(behavior), 'auto');
      await page.press('Tab');
      assert.equal(await page.evaluate(behavior), 'smooth');
    });

    test('marks the guide and the section being read', async () => {
      const page = await open('guides/steam/');
      assert.deepEqual(await page.evaluate(texts, current), ['Guides']);
      assert.deepEqual(await page.evaluate(texts, marked), ['Steam integration', 'Start the game through Steam']);
      await page.click('.docs > nav a[href="#xivlauncher"]');
      await page.waitFor(isAt, '#xivlauncher');
      assert.deepEqual(await page.evaluate(texts, marked), ['Steam integration', 'Use XIVLauncher.Core']);
      // The last section is too short to reach the top of the window.
      await page.click('.docs > nav a[href="#shortcut"]');
      await page.waitFor((selector) => document.querySelector(selector).textContent === 'Play without opening the window', `${marked}[href="#shortcut"]`);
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
      await page.click('#menu li:nth-child(4) a');
      await arrive(page, 'guides/');
      assert.equal(await page.evaluate(isOpen), false);
      await page.click('.menu-button');
      assert.deepEqual(await page.evaluate(texts, current), ['Guides']);

      // The open menu must not stay on top when the window becomes wide enough for the row.
      await page.resize(1000, 800);
      await page.waitFor(() => !document.querySelector('#menu').matches(':popover-open'));
      assert.equal(await page.evaluate(isOpen), true);
    });
  });

  describe('releases', () => {
    const savedFiles = packages(saved.release).map(({ url }) => url);
    const facts = () => ({
      version: document.querySelector('[data-slot="summary"] p').textContent,
      cards: [...document.querySelectorAll('.offer .card a')].map((link) => link.href),
      files: [...document.querySelectorAll('.file-list li')].map((item) => [item.querySelector('a').textContent, item.querySelector('span').textContent, item.querySelector('code')?.textContent]),
      notice: document.querySelector('[data-release-notice]').checkVisibility(),
      checked: document.body.dataset.checked,
    });

    test('shows the saved release if it is still the latest', async () => {
      const page = await open('download/');
      const { version, cards, files: list, notice, checked } = await page.evaluate(facts);
      assert.match(version, new RegExp(`^Version ${saved.release.version} · `));
      assert.deepEqual(cards, savedFiles);
      assert.deepEqual(list, files(saved.release).map(({ name, platform, arch, size, sha256 }) => [name, `${platform ? `${platform} ${arch} · ` : ''}${megabytes(size)}`, sha256]));
      const checksums = saved.release.assets.find(({ name }) => name === CHECKSUMS);
      assert.equal(await page.evaluate((name) => [...document.links].find((link) => link.textContent === name).href, CHECKSUMS), checksums?.url ?? saved.release.url);
      assert.deepEqual([notice, checked], [false, 'yes']);
    });

    test('shows a newer release as soon as GitHub has one', async () => {
      const names = ['Aethergate-gpui-9.8.7-x86_64.AppImage', 'Aethergate-qt-9.8.7-x86_64.AppImage', 'aethergate_9.8.7-1_amd64.deb', 'Aethergate-9.8.7.flatpak'];
      const urls = names.map((name) => `${RELEASES}/download/v9.8.7/${name}`);
      const answer = github({ release: apiRelease({ assets: names.map((name) => asset(name, 12_345_678)) }) });

      const home = await open('', { answer });
      assert.deepEqual(await home.evaluate(texts, '.main-file'), ['Version 9.8.7 · AppImage for x86-64 · 12.3 MB']);
      assert.equal(await home.evaluate(() => document.querySelector('.hero .primary').href), urls[0]);

      const page = await open('download/', { answer });
      const { version, cards, files: list, notice } = await page.evaluate(facts);
      assert.equal(version, 'Version 9.8.7 · March 4, 2027');
      assert.deepEqual(cards, urls.slice(0, 3));
      assert.deepEqual(await page.evaluate(texts, '.offer h3'), ['AppImage · GPUI', 'AppImage · Qt/QML', 'DEB (Debian/Ubuntu)']);
      assert.deepEqual(await page.evaluate(texts, '[data-slot="compare"] tbody th'), ['AppImage Recommended', 'DEB (Debian/Ubuntu)']);
      assert.deepEqual(list.map(([name, size]) => [name, size]), names.map((name, i) => [name, `${i < 3 ? 'Linux x86-64 · ' : ''}12.3 MB`]));
      assert.ok((await page.evaluate(texts, '[data-slot="summary"]'))[0].includes('Aethergate-9.8.7.flatpak (12.3 MB)'));
      assert.equal(notice, false);

      const guide = await open('guides/installation/', { answer });
      assert.deepEqual(await guide.evaluate(texts, '#deb code'), ['sudo apt install ./aethergate_9.8.7-1_amd64.deb']);
      assert.deepEqual(await guide.evaluate(texts, '#rpm [data-slot]'), ['This release has no such package.']);
    });

    test('is the same after it was filled again', async () => {
      const setup = () => addEventListener('DOMContentLoaded', () => (document.body.dataset.fingerprint = 'old'));
      const look = async () => {
        await document.fonts.ready;
        // The browser writes whole addresses, so they are compared on their own.
        const slots = [...document.querySelectorAll('[data-slot]')].map((slot) => slot.innerHTML.replace(/ href="[^"]*"/g, '').replace(/\s+/g, ' ').trim());
        return [...slots, ...[...document.links].map(({ href }) => href), document.documentElement.scrollHeight];
      };
      for (const target of ['', 'download/', 'guides/installation/', 'guides/updating/', 'changelog/']) {
        const [built, filled] = [await open(target), await open(target, { setup })];
        assert.notEqual(await filled.evaluate(() => document.body.dataset.fingerprint), 'old', target);
        assert.deepEqual(await filled.evaluate(look), await built.evaluate(look), target);
      }
    });

    test('asks GitHub only once in ten minutes', async () => {
      const questions = [];
      const answer = (request) => {
        questions.push(request.url.replace(/^.*\/releases/, ''));
        return github({ release: apiRelease() })(request);
      };
      const page = await open('', { answer });
      await page.goto(`${server.url}guides/installation/`);
      await page.waitFor(() => document.querySelector('#appimage code').textContent.includes('9.8.7'));
      assert.deepEqual(questions, ['/latest']);

      await page.goto(`${server.url}changelog/`);
      await page.waitFor(isReady);
      assert.deepEqual(questions, ['/latest', '?per_page=100']);

      await page.evaluate(() => {
        const { data } = JSON.parse(sessionStorage.getItem('release'));
        sessionStorage.setItem('release', JSON.stringify({ data, time: Date.now() - 11 * 60 * 1000 }));
      });
      await page.goto(server.url);
      await page.waitFor(isReady);
      assert.deepEqual(questions, ['/latest', '?per_page=100', '/latest']);
    });

    for (const [reason, answer] of Object.entries({
      'cannot be reached': () => null,
      'limits requests': () => ({ status: 403, body: { message: 'API rate limit exceeded' } }),
      'answers with an error': () => ({ status: 500 }),
      'answers with something else': () => ({ body: '<html>' }),
      'offers no Linux packages yet': github({ release: apiRelease({ assets: [] }), history: [] }),
    })) {
      test(`keeps the saved releases and links to GitHub if it ${reason}`, async () => {
        const page = await open('download/', { answer });
        const { cards, notice, checked } = await page.evaluate(facts);
        assert.deepEqual(cards, savedFiles);
        assert.deepEqual([notice, checked], [true, 'no']);
        assert.equal(await page.evaluate(() => document.querySelector('[data-release-notice] a').href), RELEASES);

        const changelog = await open('changelog/', { answer });
        assert.equal((await changelog.evaluate(texts, '.releases h2')).length, saved.history.length);
        assert.equal(await changelog.evaluate(() => document.querySelector('[data-release-notice]').checkVisibility()), true);
      });
    }

    test('copies the commands for the chosen package', async () => {
      const page = await open('download/', { answer: github({ release: apiRelease() }) });
      const copy = '.install .command:is(:checked + label + *) .copy';
      await page.click(copy);
      await page.waitFor(() => document.querySelector('.copy span').textContent === 'Copied');
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'chmod +x Aethergate-9.8.7-x86_64.AppImage\n./Aethergate-9.8.7-x86_64.AppImage');
      await page.click('label[for="format-deb"]');
      await page.click(copy);
      await page.waitFor(() => navigator.clipboard.readText().then((copied) => copied === 'sudo apt install ./aethergate_9.8.7-1_amd64.deb'));
      await page.click('.file-list .copy');
      await page.waitFor(() => navigator.clipboard.readText().then((copied) => /^[0-9a-f]{64}$/.test(copied)));
    });

    test('selects the commands if copying is not allowed', async () => {
      const page = await open('download/');
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
      await page.click('.copy');
      await page.waitFor(() => document.querySelector('.copy span').textContent === 'Press Ctrl+C');
      const selected = await page.evaluate(() => getSelection().toString().trim());
      assert.equal(selected, packages(saved.release)[0].commands.join('\n'));
    });
  });

  describe('changelog', () => {
    const newer = apiRelease({ body: '### Fixed\n- **Faster** <script>alert(1)</script>\n\n### Security\n- Checks more' });
    const beta = apiRelease({ tag_name: 'v9.9.0-beta.1', published_at: '2027-03-05T00:00:00Z', prerelease: true, body: 'Try it' });
    const answer = github({ history: [beta, newer, ...github()({ url: '' }).body] });
    const versions = saved.history.map(({ version }) => version);

    test('adds newer releases and marks what they are', async () => {
      const page = await open('changelog/', { answer });
      assert.deepEqual(await page.evaluate(texts, '.releases h2'), ['9.9.0-beta.1', '9.8.7', ...versions].map((version) => `Version ${version}`));
      assert.deepEqual(await page.evaluate(texts, '[id="v9.9.0-beta.1"] .badge'), ['Pre-release']);
      assert.deepEqual(await page.evaluate(texts, '[id="v9.8.7"] .badge'), ['Latest', 'Security']);
      assert.deepEqual(await page.evaluate(texts, '[id="v9.8.7"] .published'), ['March 4, 2027 · View on GitHub']);
      assert.deepEqual(await page.evaluate(texts, '[id="v9.8.7"] li'), ['Faster <script>alert(1)</script>', 'Checks more']);
      assert.deepEqual(await page.evaluate(texts, '[id="v9.8.7"] .notice'), ['Security Checks more']);
      assert.deepEqual(await page.evaluate(texts, '.docs > nav li:nth-child(2)'), ['9.8.7 Mar 4, 2027']);

      // The notes of a prerelease are folded.
      const notes = '[id="v9.9.0-beta.1"] .notes';
      assert.deepEqual(await page.evaluate(texts, notes), []);
      await page.click('[id="v9.9.0-beta.1"] summary');
      assert.deepEqual(await page.evaluate(texts, notes), ['Try it']);
    });

    test('keeps the release being read in its place', async () => {
      const [, , third] = versions;
      const section = `[id="v${third}"]`;
      for (const target of [answer, github()]) {
        const page = await open(`changelog/#v${third}`, { answer: target });
        assert.equal(await page.evaluate(top, section), 92);
        assert.deepEqual((await page.evaluate(texts, '.docs > nav [aria-current]')).map((text) => text.split(' ')[0]), [third]);
      }
    });

    test('opens at a version that only GitHub knows', async () => {
      const page = await open('changelog/#v9.8.7', { answer });
      assert.equal(await page.evaluate(top, '[id="v9.8.7"]'), 92);
    });
  });

  describe('every page', () => {
    test('loads without errors', async () => {
      for (const target of paths) {
        const page = await open(target);
        assert.deepEqual(page.errors, [], target);
      }
    });

    test('opens without the slash at the end of its address', async () => {
      const page = await browser.newPage();
      await page.answer('https://api.github.com/*', github());
      await page.goto(`${server.url}guides/setup`);
      await arrive(page, 'guides/setup/');
      assert.deepEqual(page.errors, []);
    });

    test('fits windows of any width', async () => {
      const widths = [320, 360, 390, 480, 767, 768, 820, 959, 960, 1024, 1135, 1136, 1280, 1920];
      const check = async (target) => {
        const page = await open(target);
        for (const width of widths) {
          await page.resize(width, 900);
          const wide = await page.evaluate(() => {
            const outside = [...document.querySelectorAll('body *')].filter(
              (element) => element.checkVisibility() && !element.closest('.hero-art, .table, pre, .visually-hidden') && element.getBoundingClientRect().right > innerWidth + 0.5,
            );
            const torn = [...document.querySelectorAll('.nowrap')].filter((group) => group.getClientRects().length > 1);
            return [document.documentElement.scrollWidth > innerWidth && 'page', ...[...outside, ...torn].map((element) => element.outerHTML.slice(0, 80))].filter(Boolean);
          });
          assert.deepEqual(wide, [], `${target || 'home'} at ${width}px`);
        }
      };
      await Promise.all(paths.map(check));
    });

    test('has a missing-page message that works at any address', async () => {
      const page = await open('no/such/page/');
      assert.equal(await page.evaluate(() => document.querySelector('h1').textContent), 'Page not found');
      assert.equal(await page.evaluate(background), dark);
      assert.equal(await page.evaluate(() => document.querySelector('.primary').href), server.url);
      await page.click('#menu li:nth-child(2) a');
      await arrive(page, 'features/');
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

    for (const [target, names] of Object.entries({
      '': ['Home', 'GitHub', 'Switch to light theme', 'Download', 'All downloads', 'gpui', 'See what’s new', 'Choose a package', 'Runtime Detection', 'See all features', 'MIT license'],
      'features/': ['Setup and runtimes', 'Kugane as the artwork of Aethergate Home', 'Choose artwork and a theme', 'Compare the interfaces', 'Changelog'],
      'download/': ['What’s new in', 'Download Aethergate-', 'format-appimage', 'Copy', 'AppImage', 'SHA256SUMS', 'Troubleshooting'],
      'guides/': ['Install Aethergate', 'Configure the runtime', 'Troubleshooting'],
      'guides/steam/': ['Steam integration', 'Build it from source', 'Copy', 'Next'],
      'changelog/': versionsIn(saved.history),
    })) {
      test(`shows the focus on every control of ${target || 'the home page'}`, async () => {
        const page = await open(target, { answer: github({ release: apiRelease() }) });
        const seen = [];
        for (let i = 0; i < 200; i += 1) {
          await page.press('Tab');
          const stop = await page.evaluate(() => {
            const element = document.activeElement;
            if (element === document.body) return null;
            const outlined = [element, element.closest('label'), element.nextElementSibling].some((part) => part && getComputedStyle(part).outlineStyle === 'solid');
            const name = element.getAttribute('aria-label') ?? element.querySelector('img')?.alt ?? (element.textContent.trim() || element.id || element.value);
            return { name, outlined };
          });
          if (!stop) break;
          assert.ok(stop.outlined, `${stop.name} shows no focus`);
          seen.push(stop.name);
        }
        for (const name of names) {
          assert.ok(seen.some((label) => label.startsWith(name)), `${name} can be reached with the keyboard: ${seen.join(', ')}`);
        }
      });
    }

    test('moves nothing if the visitor prefers less motion', async () => {
      const motion = () => {
        const active = (rules) => [...rules].flatMap((rule) => (!rule.media ? rule : matchMedia(rule.media.mediaText).matches ? active(rule.cssRules) : []));
        return {
          scrolling: getComputedStyle(document.documentElement).scrollBehavior,
          buttons: getComputedStyle(document.querySelector('.button')).transitionDuration.split(',')[0],
          // Asks the styles, because a busy browser can leave out the fade between two pages.
          pagesFade: active(document.styleSheets[0].cssRules).some((rule) => rule.navigation === 'auto'),
        };
      };
      for (const [reducedMotion, expected] of [
        [false, { scrolling: 'smooth', buttons: '0.15s', pagesFade: true }],
        [true, { scrolling: 'auto', buttons: '0s', pagesFade: false }],
      ]) {
        const page = await open('', { reducedMotion });
        await page.press('Tab');
        assert.deepEqual(await page.evaluate(motion), expected);
      }
    });

    test('works without JavaScript', async () => {
      const page = await browser.newPage({ width: 390, height: 844 });
      await page.send('Emulation.setScriptExecutionDisabled', { value: true });
      const count = (selector) => [...document.querySelectorAll(selector)].filter((element) => element.checkVisibility()).length;

      await page.goto(server.url);
      assert.equal(await page.evaluate(count, '.theme-toggle'), 0, 'buttons that need scripts are hidden');
      await page.click('.segmented label:has([value="qt"])');
      assert.equal(await page.evaluate(count, '[data-frontend="qt"]'), 1);
      await page.click('.menu-button');
      assert.equal(await page.evaluate(count, '#menu'), 1);
      await page.click('#menu li:nth-child(3) a');
      await page.waitFor((url) => location.href === url && document.readyState === 'complete', `${server.url}download/`);

      assert.equal(await page.evaluate(count, '.copy'), 0, 'buttons that need scripts are hidden');
      assert.equal(await page.evaluate(count, '.offer .card a'), packages(saved.release).length);
      await page.click('.install label:last-of-type');
      assert.equal(await page.evaluate(count, '.install .command'), 1);

      await page.goto(`${server.url}changelog/`);
      assert.equal(await page.evaluate(count, '.releases h2'), saved.history.length);
    });
  });
});

/** What a few links in the changelog say. */
function versionsIn(history) {
  return [history[0], history.at(-1)].map(({ version }) => version);
}
