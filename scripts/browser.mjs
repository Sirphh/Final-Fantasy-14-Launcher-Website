// Drives Chrome or Chromium through the DevTools protocol, for the tests and for icons.mjs.
// It uses CHROME_PATH, a browser on the PATH, or one that Playwright has downloaded.

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const names = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'Google Chrome', 'chrome', 'chrome-headless-shell'];

/** The path of a browser, or undefined if there is none. */
export function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(homedir(), '.cache/ms-playwright');
  const downloads = existsSync(cache)
    ? readdirSync(cache, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('chrome-'))
        .map((entry) => path.join(entry.parentPath, entry.name))
    : [];
  const folders = [...process.env.PATH.split(path.delimiter), '/Applications/Google Chrome.app/Contents/MacOS', ...downloads];
  return folders.flatMap((folder) => names.map((name) => path.join(folder, name))).find((file) => existsSync(file));
}

export async function launch() {
  const profile = mkdtempSync(path.join(tmpdir(), 'aethergate-browser-'));
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none'];
  // Containers and CI machines often lack what the sandbox needs. Only our own pages are opened.
  if (process.env.CI) flags.push('--no-sandbox');
  const child = spawn(findBrowser(), [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise((resolve) => child.once('exit', resolve));
  const endpoint = await new Promise((resolve, reject) => {
    let log = '';
    child.once('error', reject);
    child.once('exit', () => reject(new Error(`The browser did not start.\n${log}`)));
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const match = /DevTools listening on (ws:\S+)/.exec(log);
      if (match) resolve(match[1]);
    });
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }));
  const calls = new Map();
  const listeners = new Set();
  let count = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return listeners.forEach((listener) => listener(message));
    const { method, resolve, reject } = calls.get(message.id);
    calls.delete(message.id);
    if (message.error) reject(new Error(`${method}: ${message.error.message}`));
    else resolve(message.result);
  };
  const call = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      calls.set(++count, { method, resolve, reject });
      socket.send(JSON.stringify({ id: count, method, params, sessionId }));
    });

  return {
    /** Opens a page with its own storage, so tests can't affect each other. */
    async newPage(options) {
      const { browserContextId } = await call('Target.createBrowserContext');
      // A headless browser refuses this without asking, unlike the ones that visitors use.
      await call('Browser.grantPermissions', { browserContextId, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
      const { targetId } = await call('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
      const page = new Page((method, params) => call(method, params, sessionId), (method, listener) => {
        const filtered = (message) => message.sessionId === sessionId && message.method === method && listener(message.params);
        listeners.add(filtered);
        return () => listeners.delete(filtered);
      });
      await page.start(options);
      return page;
    },
    async close() {
      call('Browser.close').catch(() => {});
      await exited;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

class Page {
  /** Script errors, failed downloads and blocked content. */
  errors = [];

  constructor(send, on) {
    this.send = send;
    this.on = on;
  }

  async start({ width = 1280, height = 800, scale = 1, theme = 'dark', reducedMotion = false } = {}) {
    this.on('Runtime.exceptionThrown', ({ exceptionDetails: { exception, text } }) => this.errors.push(exception?.description ?? text));
    this.on('Log.entryAdded', ({ entry }) => entry.level === 'error' && this.errors.push(`${entry.text} ${entry.url ?? ''}`));
    await Promise.all(['Page', 'Runtime', 'Log'].map((domain) => this.send(`${domain}.enable`)));
    await this.resize(width, height, scale);
    await this.emulate({ theme, reducedMotion });
  }

  resize(width, height, deviceScaleFactor = 1) {
    return this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
  }

  emulate({ theme, reducedMotion }) {
    return this.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: theme },
        { name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' },
      ],
    });
  }

  /** Answers requests whose address matches a pattern such as `https://example.com/*`. */
  async answer(urlPattern, respond) {
    this.on('Fetch.requestPaused', ({ requestId, request }) => {
      const answer = respond(request);
      if (!answer) return this.send('Fetch.failRequest', { requestId, errorReason: 'ConnectionFailed' });
      const { status = 200, body = '' } = answer;
      return this.send('Fetch.fulfillRequest', {
        requestId,
        responseCode: status,
        responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }],
        body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)).toString('base64'),
      });
    });
    await this.send('Fetch.enable', { patterns: [{ urlPattern }] });
  }

  async goto(url) {
    const loaded = new Promise((resolve) => {
      const stop = this.on('Page.loadEventFired', () => resolve(stop()));
    });
    const { errorText } = await this.send('Page.navigate', { url });
    if (errorText) throw new Error(`${url}: ${errorText}`);
    await loaded;
  }

  /** Runs a function in the page and returns its result. */
  async evaluate(run, ...values) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression: `(${run})(...${JSON.stringify(values)})`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  /** Repeats a function in the page until it returns something. It may fail while a page loads. */
  async waitFor(run, ...values) {
    let cause;
    for (const end = Date.now() + 5000; Date.now() < end; ) {
      const value = await this.evaluate(run, ...values).catch((error) => void (cause = error));
      if (value) return value;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    throw new Error(`Nothing happened within 5 seconds: ${run}`, { cause });
  }

  /** Clicks the middle of an element with the mouse, so anything that covers it gets the click. */
  async click(selector) {
    const [x, y] = await this.evaluate((target) => {
      const element = document.querySelector(target);
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = element.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2];
    }, selector);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
  }

  async press(key, { shift = false } = {}) {
    const text = { Enter: '\r', Space: ' ' }[key];
    const details = { key: text === ' ' ? ' ' : key, code: key, modifiers: shift ? 8 : 0, windowsVirtualKeyCode: keyCodes[key] };
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', text, ...details });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...details });
  }

  /** Returns a PNG of the visible part, with a clear background if the page has none. */
  async screenshot() {
    await this.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    return Buffer.from(data, 'base64');
  }
}

const keyCodes = { Tab: 9, Enter: 13, Escape: 27, Space: 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
