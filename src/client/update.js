// Asks GitHub for the releases that a page shows, and refreshes the page if they differ from the
// snapshot in it. Without an answer the snapshot stays, with a link to the releases on GitHub.

import { fingerprint, sources } from './release.js';

const page = document.body.dataset;
const { source } = page;

// GitHub answers 60 times per hour and address, so each tab keeps an answer for a while.
const keep = 10 * 60 * 1000;

function recall() {
  try {
    const { time, data } = JSON.parse(sessionStorage.getItem(source));
    return Date.now() - time < keep && data;
  } catch {
    return null; // Nothing is stored, or storage is blocked.
  }
}

function remember(data) {
  try {
    sessionStorage.setItem(source, JSON.stringify({ time: Date.now(), data }));
  } catch {
    // Without storage, the next page asks again.
  }
}

async function ask({ url, read }) {
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`GitHub answered with ${response.status}.`);
  const data = read(await response.json());
  remember(data);
  return data;
}

/** Fills the slots again. What the visitor is reading stays in place, even if there is more above it now. */
async function show(data) {
  const [{ slots }, { groupCode }] = await Promise.all([import('./slots.js'), import('./html.js')]);
  const context = { root: new URL('../../', import.meta.url).href, [source]: data };
  const sections = () => [...document.querySelectorAll('[data-slot] section[id]')];
  const reading = sections().findLast((section) => section.getBoundingClientRect().top < 100);
  const before = reading?.getBoundingClientRect().top;
  const wasMissing = location.hash && !document.querySelector(':target');

  for (const slot of document.querySelectorAll('[data-slot]')) slot.innerHTML = groupCode(slots[slot.dataset.slot](context));

  const same = reading && document.getElementById(reading.id);
  if (same) scrollBy({ top: same.getBoundingClientRect().top - before, behavior: 'instant' });
  if (wasMissing) sections().find(({ id }) => `#${id}` === location.hash)?.scrollIntoView({ behavior: 'instant' });
  dispatchEvent(new Event('slotschange'));
}

try {
  const data = recall() || (await ask(sources[source]));
  if (fingerprint(data) !== page.fingerprint) {
    await show(data);
    page.fingerprint = fingerprint(data);
  }
  page.checked = 'yes';
} catch (error) {
  console.info('Showing the saved release details.', error);
  for (const notice of document.querySelectorAll('[data-release-notice]')) notice.hidden = false;
  page.checked = 'no';
}
