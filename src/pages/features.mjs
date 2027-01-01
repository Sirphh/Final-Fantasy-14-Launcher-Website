import { html, raw } from '../client/html.js';
import { icon } from '../client/slots.js';
import { linkCard, pageHead } from '../parts.mjs';
import { screenshot } from '../pictures.mjs';

/**
 * The launcher's pictures in its own order, each with the accent color that the launcher takes from
 * it in the Dark and in the Light theme. The last one is an example of a picture from the user.
 */
const artworks = [
  ['artwork-dawntrail', 'Dawntrail', '#e0b67b', '#86570f', 'the Warrior of Light in front of waterfalls at sunrise, with golden accents'],
  ['artwork-crystarium', 'The Crystarium', '#7bc7e0', '#14657a', 'a city of domes under a violet sky, with teal accents'],
  ['artwork-pictomancer', 'Pictomancer', '#e0b67b', '#86570f', 'a Lalafell with a palette of bright paint, with golden accents'],
  ['artwork-coerthas', 'Coerthas', '#7ab6e1', '#2671a7', 'dark spires in a frozen landscape, with blue accents'],
  ['artwork-old-sharlayan', 'Old Sharlayan', '#e8c573', '#886616', 'a city of white domes by the sea, with yellow accents'],
  ['home-gpui', 'Mare Lamentorum', '#a473e8', '#8847e1', 'a castle on the moon below a blue planet, with violet accents'],
  ['artwork-kugane', 'Kugane', '#f0b46a', '#9d5e10', 'a castle town lit up at night, with orange accents'],
  ['artwork-own', 'Your own picture', '#947be0', '#7555d7', 'a crystal above dark mountains, with the same violet as the crystal'],
];

const half = '(min-width: 71em) 600px, (min-width: 60em) 54vw, 94vw';
const column = '(min-width: 71em) 531px, (min-width: 48em) 47vw, 94vw';

const gallery = (root) => html`
  <ul class="gallery">
    ${artworks.map(
      ([name, title, dark, light, look]) => html`
        <li>
          ${screenshot(root, name, {
            sizes: '(min-width: 71em) 257px, (min-width: 48em) 24vw, 47vw',
            alt: `${title} as the artwork of Aethergate Home in the {theme} theme: ${look}`,
            caption: html`
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle class="only-dark" cx="6" cy="6" r="6" fill="${dark}"/>
                <circle class="only-light" cx="6" cy="6" r="6" fill="${light}"/>
              </svg>
              ${title}`,
          })}
        </li>`,
    )}
  </ul>`;

/**
 * Everything Aethergate can do, by topic. A group shows its picture beside its features, or several
 * pictures above them if it is `wide`. `id` makes a single feature a target for links.
 */
const groups = [
  {
    id: 'setup',
    icon: 'wand',
    title: 'Setup and runtimes',
    lead: 'Aethergate looks at what is installed and helps you pick a way to play.',
    pictures: (root) =>
      screenshot(root, 'setup-launcher', {
        sizes: half,
        alt: 'The setup wizard with a choice of Steam clients and three launcher engines, of which it recommends the official one',
      }),
    features: [
      { title: 'First-run setup', text: 'A three-step wizard asks about your account, recommends a launcher, and shows everything again before it saves.' },
      { id: 'runtimes', title: 'Runtime detection', text: 'Finds native and Flatpak Steam, Proton, Wine, XIVLauncher.Core, and your game files.' },
      { title: 'Square Enix edition', text: 'Runs the official installer through Wine, in the prefix you choose.' },
      { title: 'Game status', text: 'Manage Game shows the installed build and the compatibility tool that Steam uses for it.' },
      { title: 'Integrity check', text: 'A quick, read-only look at key game files. It does not check every file and repairs nothing.' },
    ],
    guides: [{ page: 'guides/setup/', title: 'Set up your account and launcher' }],
  },
  {
    id: 'play',
    icon: 'play',
    title: 'Playing the game',
    lead: 'One Play button for Steam and Square Enix accounts.',
    pictures: (root) =>
      screenshot(root, 'settings-play', {
        sizes: half,
        alt: 'Play options with the official launcher, XIVLauncher.Core, and integrated sign-in, and the choice of Steam library entry',
      }),
    features: [
      { title: 'Steam integration', text: 'Starts the full game or the free trial from your Steam library, with the native client or the Flatpak.' },
      { title: 'Your choice of launcher', text: 'Use Square Enix’s own launcher or your installation of XIVLauncher.Core.' },
      { title: 'Integrated sign-in', text: 'Optional sign-in and patch progress inside Aethergate. It needs a companion that you build from source.' },
      { title: 'Session tracking', text: 'Shows your play time, recognizes a game that is already running, and keeps it from starting twice.' },
      { title: 'Out of the way', text: 'Aethergate can close when the game starts, stay open, or minimize and come back afterwards.' },
      { title: 'Quick launch', text: html`Start the game from the desktop menu or with <code>--launch</code>, without opening the window.` },
    ],
    guides: [{ page: 'guides/steam/', title: 'Use Aethergate with Steam' }],
  },
  {
    id: 'lodestone',
    icon: 'news',
    title: 'News, worlds, and characters',
    lead: 'Public pages of the Lodestone, without signing in.',
    wide: true,
    pictures: (root) => html`
      ${screenshot(root, 'news', {
        sizes: column,
        alt: 'News page with a large picture of the latest patch and cards for topics from the Lodestone',
        caption: 'News',
      })}
      ${screenshot(root, 'worlds', {
        sizes: column,
        alt: 'World status page with the worlds of two North American data centers, their status, and buttons to pin them',
        caption: 'World status',
      })}`,
    features: [
      { title: 'News and patch notes', text: 'Headlines, current events, and the archive of patch notes.' },
      { title: 'World status', text: 'Refreshed every three minutes. Pin your world to see it on Home.' },
      { title: 'Character profiles', text: 'Jobs, gear, and recent achievements. Search by name, ID, or link.' },
      { title: 'Offline mode', text: html`Saved news, patch notes, and characters stay readable without a connection or with <code>--offline</code>.` },
    ],
  },
  {
    id: 'appearance',
    icon: 'palette',
    title: 'Artwork and themes',
    lead: 'Pick a picture for Home, and every page takes its accent color from it.',
    wide: true,
    pictures: gallery,
    features: [
      { title: 'Home artwork', text: 'Choose one of seven pictures, let them take turns, or use your own PNG or JPEG.' },
      { title: 'Three themes', text: 'Dark, Light, and OLED Black go with every picture.' },
      { title: 'Interface size', text: 'Make everything smaller with a slider, down to 70%.' },
      { title: 'Two interfaces', text: 'Switch between GPUI and the experimental Qt interface in Settings.' },
    ],
    guides: [
      { page: 'guides/artwork/', title: 'Choose artwork and a theme' },
      { page: 'guides/interfaces/', title: 'Compare the interfaces' },
    ],
  },
  {
    id: 'updates',
    icon: 'refresh',
    title: 'Updates and your data',
    lead: 'New versions are checked before they replace anything.',
    pictures: (root) =>
      screenshot(root, 'settings-updates', {
        sizes: half,
        alt: 'Aethergate updates, showing version 1.1.0 with its release notes and a Download AppImage button',
      }),
    features: [
      { title: 'Update checks', text: 'Looks for a new stable release when it starts, or only when you ask.' },
      { title: 'Verified downloads', text: 'An AppImage has to match the SHA-256 checksum of its release. Interrupted downloads continue, and the old version stays as a backup.' },
      { title: 'DEB and RPM', text: 'Aethergate shows the commands and leaves the installation to your package manager.' },
      { title: 'No stored passwords', text: 'Signing in is up to the launcher you chose. Aethergate does not save your password.' },
      { title: 'Launch report', text: 'Copies the details for a bug report, without sign-in data, logs, or command lines.' },
      { title: 'Open source', text: 'Written in Rust and published on GitHub under the MIT license.' },
    ],
    guides: [{ page: 'guides/updating/', title: 'Update Aethergate' }],
  },
];

const group = ({ id, icon: name, title, lead, wide, pictures, features, guides }, root) => html`
  <section class="group ${wide && 'wide'}" id="${id}" aria-labelledby="${id}-title">
    <div class="group-head">
      ${icon(name)}
      <h2 id="${id}-title">${title}</h2>
      <p>${lead}</p>
    </div>
    <div class="pictures">${pictures(root)}</div>
    <ul class="details">
      ${features.map(
        (feature) => html`
          <li ${feature.id && raw(`id="${feature.id}"`)}>${icon('check')}<strong>${feature.title}</strong> <span>${feature.text}</span></li>`,
      )}
    </ul>
    ${guides && html`<p class="guide">${guides.map((guide) => html`<a class="onward" href="${root}${guide.page}">${guide.title} ${icon('arrow')}</a>`)}</p>`}
  </section>`;

export const features = {
  path: 'features/',
  title: 'Features',
  description:
    'What Aethergate can do: guided setup, runtime detection, Steam integration, news, world status, character profiles, artwork themes, and verified updates.',
  body: ({ root }) => html`
    ${pageHead({
      title: 'Features',
      lead: 'Everything between opening Aethergate and playing the game.',
      below: html`
        <nav aria-label="Topics">
          <ul class="topics">${groups.map(({ id, icon: name, title }) => html`<li><a href="#${id}">${icon(name)}${title}</a></li>`)}</ul>
        </nav>`,
    })}
    <div class="frame groups">${groups.map((entry) => group(entry, root))}</div>
    <section class="frame next" aria-labelledby="next-title">
      <h2 id="next-title">Try Aethergate</h2>
      <ul class="cards">
        ${linkCard({ href: `${root}download/`, icon: 'download', title: 'Download', text: 'AppImage, DEB, and RPM for Linux, and a Windows build.' })}
        ${linkCard({ href: `${root}guides/installation/`, icon: 'cube', title: 'Install', text: 'Step by step for each package, with checksums.' })}
        ${linkCard({ href: `${root}changelog/`, icon: 'news', title: 'Changelog', text: 'What is new in the latest version and the ones before.' })}
      </ul>
    </section>`,
};
