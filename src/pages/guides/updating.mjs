import { html } from '../../client/html.js';
import { external, slot } from '../../parts.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

export const updating = {
  slug: 'updating',
  icon: 'refresh',
  title: 'Update Aethergate',
  short: 'Updating',
  summary: 'Install new versions of the launcher. Game patches are separate.',
  sections: (context) => [
    {
      id: 'check',
      title: 'Check for a new version',
      body: html`
        <p>Aethergate looks for a new stable release on GitHub when it starts. You find the result under <b>Settings → Aethergate updates</b>. Turn off <b>Check on startup</b> to look only when you select <b>Check for Updates</b>. In the standard interface, a dot next to <b>Settings</b> means that a new version is waiting.</p>
        ${screenshot(context.root, 'settings-updates', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'Aethergate updates, showing version 1.1.0 with its release notes and a Download AppImage button',
          caption: 'Aethergate 1.0.1 offers the update to 1.1.0.',
        })}
        <p>An update always replaces both interfaces and keeps your settings. The <a href="${context.root}changelog/">changelog</a> lists what is new in each version.</p>`,
    },
    {
      id: 'appimage',
      title: 'AppImage',
      body: html`
        <ol>
          <li>Select <b>Download AppImage</b>. An interrupted download continues where it stopped, and <b>Cancel download</b> ends it. Aethergate compares the finished file with the release’s SHA-256 checksum.</li>
          <li>Select <b>Replace AppImage</b>. The old version is kept as a backup in the same folder.</li>
          <li>Reopen Aethergate when it suits you. The current window keeps running the old version until then.</li>
        </ol>
        <p>The update replaces the file you opened, so its name can still contain the old version number. Settings always shows the version that is running.</p>`,
    },
    {
      id: 'packages',
      title: 'DEB and RPM',
      body: html`
        <p>Aethergate does not change packages that belong to your system. It shows the commands to verify and install the new one, and you run them in a terminal. You can also <a href="${context.root}download/">download the package here</a> and install it over the old one.</p>
        <h3>Debian and Ubuntu</h3>
        ${slot('command-deb', context)}
        <h3>Fedora</h3>
        ${slot('command-rpm', context)}`,
    },
    {
      id: 'windows',
      title: 'Windows',
      body: html`
        <p><a href="${context.root}download/">Download the new executable</a>, close Aethergate, and replace the old file. If you use a shortcut and the name of the file changed, update the shortcut too.</p>`,
    },
    {
      id: 'companion',
      title: 'Companion for integrated sign-in',
      body: html`
        <p>An update does not include the companion. The <a href="${context.root}changelog/">changelog</a> says when it has changed, as in version 1.0.1. ${external(links.signIn, 'Build it again')} then, and choose its new folder in <b>Settings → Setup wizard</b>. The old one keeps working until you do, but without the fixes.</p>`,
    },
    {
      id: 'older',
      title: 'Go back to an older version',
      body: html`
        <p>With an AppImage, open the backup. Aethergate shows where it is after an update. For the other formats, get an older package from the ${external(links.releases, 'releases page')}.</p>
        <p>Before you go back to 1.0.1 or an older version, choose <b>Dawntrail</b> under <b>Settings → Home artwork</b>. Older versions don’t know the newer pictures and report that <b>Settings could not be read</b>. If that has happened already, close Aethergate and delete the line that starts with <code>artwork</code> from <code>~/.config/ffxiv-native-launcher/config.toml</code>.</p>`,
    },
  ],
};
