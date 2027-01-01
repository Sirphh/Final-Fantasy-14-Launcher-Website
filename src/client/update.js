// Asks GitHub for the latest stable release and refreshes the page if it differs from the
// snapshot in it. Without an answer the snapshot stays, with a link to the releases page.

import { LATEST, fingerprint, readRelease } from './release.js';

// GitHub answers 60 times per hour and address, so each tab keeps the answer for a while.
const keep = 10 * 60 * 1000;

function recall() {
  try {
    const { time, release } = JSON.parse(sessionStorage.getItem('release'));
    return Date.now() - time < keep && release;
  } catch {
    return null; // Nothing is stored, or storage is blocked.
  }
}

function remember(release) {
  try {
    sessionStorage.setItem('release', JSON.stringify({ time: Date.now(), release }));
  } catch {
    // Without storage, the next page asks again.
  }
}

async function ask() {
  const response = await fetch(LATEST, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`GitHub answered with ${response.status}.`);
  const release = readRelease(await response.json());
  remember(release);
  return release;
}

try {
  const release = recall() || (await ask());
  if (fingerprint(release) !== document.body.dataset.release) {
    const { slots } = await import('./slots.js');
    for (const slot of document.querySelectorAll('[data-slot]')) {
      slot.innerHTML = slots[slot.dataset.slot](release);
    }
    document.body.dataset.release = fingerprint(release);
  }
  document.body.dataset.checked = 'yes';
} catch (error) {
  console.info('Showing the saved release details.', error);
  for (const notice of document.querySelectorAll('[data-release-notice]')) notice.hidden = false;
  document.body.dataset.checked = 'no';
}
