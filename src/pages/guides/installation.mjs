import { html } from '../../client/html.js';
import { command } from '../../client/slots.js';
import { external, slot } from '../../layout.mjs';
import { links } from '../../site.mjs';

export const installation = {
  slug: 'installation',
  icon: 'download',
  title: 'Install Aethergate',
  short: 'Installation',
  summary: 'Choose a package, install it, and verify the download.',
  sections: ({ root, release }) => [
    {
      id: 'requirements',
      title: 'Before you install',
      body: html`
        <p>Aethergate is published for x86-64 Linux as an AppImage, a DEB, and an RPM. You need:</p>
        <ul>
          <li>Debian 12 or a system of the same age or newer (glibc 2.36).</li>
          <li>A Wayland or X11 desktop with a working Vulkan driver and fonts.</li>
          <li><code>curl</code> for news and world status, and <code>xdg-desktop-portal</code> for the <b>Browse…</b> buttons. The DEB and RPM packages recommend both, so your package manager installs them.</li>
          <li>Something that runs the game: Steam with Proton, Wine, or XIVLauncher.Core. The packages contain no game files or compatibility tools.</li>
        </ul>`,
    },
    {
      id: 'appimage',
      title: 'AppImage',
      body: html`
        <p>The AppImage is a single file that needs no installation and includes Qt for the experimental interface. Save it where you want to keep it, then make it executable and start it.</p>
        ${slot('command-appimage', release)}
        <p>Aethergate adds itself to your desktop menu when it starts. If you move the file later, open it once from its new place to update that entry.</p>
        <p>On a system without FUSE, start it like this:</p>
        ${slot('command-no-fuse', release)}`,
    },
    {
      id: 'deb',
      title: 'Debian and Ubuntu',
      body: html`
        <p>Run this in the folder that contains the DEB package, then open <b>Aethergate</b> from your desktop menu.</p>
        ${slot('command-deb', release)}
        <p>The package recommends Qt for the experimental interface, and APT installs it along with Aethergate. On Ubuntu, enable the <b>universe</b> repository first.</p>`,
    },
    {
      id: 'rpm',
      title: 'Fedora',
      body: html`
        <p>Run this in the folder that contains the RPM package, then open <b>Aethergate</b> from your desktop menu.</p>
        ${slot('command-rpm', release)}
        <p>Other RPM distributions use different names for the Qt packages. The standard interface works there. Use the AppImage if you also want the Qt one.</p>`,
    },
    {
      id: 'verify',
      title: 'Verify the download',
      body: html`
        <p>The packages are not signed. Each release has a <code>SHA256SUMS</code> file that lets you detect a damaged download. ${slot('checksums', release, 'span')} into the folder with your package and run this there:</p>
        ${command(['sha256sum --check --ignore-missing SHA256SUMS'])}
        <p>The answer should be the name of your package and <code>OK</code>.</p>`,
    },
    {
      id: 'other-ways',
      title: 'Windows and source builds',
      body: html`
        <p>Each release also has an x64 executable for Windows 10 and 11. It contains the standard interface only. It is not signed, so Windows SmartScreen may show a warning.</p>
        <p>To build Aethergate yourself, install the ${external(`${links.repo}#linux-requirements`, 'build requirements')} and run this in a copy of the repository. The second line is only needed for the Qt interface.</p>
        ${command([
          'cargo build --locked --release',
          'cargo build --locked --release -p aethergate-qml',
          './target/release/ffxiv-native-launcher',
        ])}
        <p>Next, <a href="${root}guides/setup/">set up your account and launcher</a>.</p>`,
    },
  ],
};
