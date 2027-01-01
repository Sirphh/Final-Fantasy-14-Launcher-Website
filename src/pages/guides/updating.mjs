import { html } from '../../client/html.js';
import { external, slot } from '../../layout.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

export const updating = {
  slug: 'updating',
  icon: 'refresh',
  title: 'Update Aethergate',
  short: 'Updating',
  summary: 'Install new versions of the launcher. Game patches are separate.',
  sections: ({ root, release }) => [
    {
      id: 'check',
      title: 'Check for a new version',
      body: html`
        <p>Aethergate looks for a new stable release on GitHub when it starts. You find the result under <b>Settings → Aethergate updates</b>. Turn off <b>Check on startup</b> to look only when you select <b>Check for Updates</b>.</p>
        ${screenshot(root, 'settings-updates', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'Aethergate updates, showing version 1.0.0 with its release notes and a Download AppImage button',
          caption: 'Aethergate 0.6.0-beta.1 offers the update to 1.0.0.',
        })}
        <p>An update always replaces both interfaces and keeps your settings.</p>`,
    },
    {
      id: 'appimage',
      title: 'AppImage',
      body: html`
        <ol>
          <li>Select <b>Download AppImage</b>. Aethergate compares the file with the release’s SHA-256 checksum.</li>
          <li>Select <b>Replace AppImage</b>. The old version is kept as a backup in the same folder.</li>
          <li>Reopen Aethergate when it suits you. The current window keeps running the old version until then.</li>
        </ol>
        <p>The update replaces the file you opened, so its name can still contain the old version number. Settings always shows the version that is running.</p>`,
    },
    {
      id: 'packages',
      title: 'DEB and RPM',
      body: html`
        <p>Aethergate does not change packages that belong to your system. It shows the commands to verify and install the new one, and you run them in a terminal. You can also <a href="${root}#download">download the package here</a> and install it over the old one.</p>
        <h3>Debian and Ubuntu</h3>
        ${slot('command-deb', release)}
        <h3>Fedora</h3>
        ${slot('command-rpm', release)}`,
    },
    {
      id: 'older',
      title: 'Go back to an older version',
      body: html`
        <p>With an AppImage, open the backup. Aethergate shows where it is after an update. For the other formats, get an older package from the ${external(links.releases, 'releases page')}.</p>`,
    },
  ],
};
