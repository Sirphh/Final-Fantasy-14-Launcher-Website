import { html } from '../../client/html.js';
import { external, slot } from '../../parts.mjs';
import { links } from '../../site.mjs';

export const troubleshooting = {
  slug: 'troubleshooting',
  icon: 'help',
  title: 'Troubleshooting',
  short: 'Troubleshooting',
  summary: 'Fix common problems and report the ones that remain.',
  sections: (context) => [
    {
      id: 'does-not-start',
      title: 'Aethergate does not start',
      body: html`
        <p>The standard interface needs a working Vulkan driver, and your system needs glibc 2.36, as in Debian 12. If the AppImage complains about FUSE, start it like this:</p>
        ${slot('command-no-fuse', context)}`,
    },
    {
      id: 'wrong-launcher',
      title: 'Steam opens the wrong edition or launcher',
      body: html`
        <p>For the wrong edition, check <b>Game Version</b> in Aethergate and the Steam account you are signed in with. For the wrong launcher, check <b>Properties → Compatibility</b> of the game in Steam. That setting wins over the one in Aethergate.</p>`,
    },
    {
      id: 'not-confirmed',
      title: '“Game start not confirmed”',
      body: html`
        <p>After you press <b>Play</b>, Aethergate waits up to two minutes for the game to appear. Look at the other launcher first. It may still be patching or waiting for you to sign in. Then select <b>Retry</b>, or <b>Open Steam</b> to answer its prompts.</p>`,
    },
    {
      id: 'game-not-found',
      title: 'Play can’t find the Square Enix launcher',
      body: html`
        <p>Under <b>Settings → Square Enix Windows edition</b>, choose the Wine prefix you used for the installation. If that is not enough, select <code>ffxivboot.exe</code> or <code>ffxivboot64.exe</code> under <b>Installed boot executable</b>, not <code>ffxiv_dx11.exe</code>.</p>
        <p>If the official launcher opens but stays blank, the cause can be Wine itself. Try <a href="${context.root}guides/runtimes/#custom">another Wine version</a> or XIVLauncher.Core.</p>`,
    },
    {
      id: 'no-news',
      title: 'News or world status is missing',
      body: html`
        <p>Both come from the Lodestone. Without a connection, or with <code>--offline</code>, Aethergate shows the news it saved last but no world status. You can still press <b>Play</b>.</p>
        <p>Versions before 1.0.1 also need <code>curl</code> for them.</p>`,
    },
    {
      id: 'no-browse',
      title: '“Browse…” opens nothing',
      body: html`
        <p>Install <code>xdg-desktop-portal</code> and the file chooser backend for your desktop.</p>`,
    },
    {
      id: 'old-version',
      title: 'The menu opens an old version',
      body: html`
        <p>Open the AppImage you want to use once, even without a connection. Aethergate then points its menu entry to that file. If you pinned the old file itself, pin Aethergate again.</p>`,
    },
    {
      id: 'too-big',
      title: 'Everything is too big',
      body: html`
        <p>Drag <b>Interface size</b> under <b>Settings → Appearance</b> to anything from 100% down to 70%.</p>`,
    },
    {
      id: 'settings-file',
      title: 'Where settings are stored',
      body: html`
        <p>Settings are in <code>~/.config/ffxiv-native-launcher/config.toml</code>, or below <code>$XDG_CONFIG_HOME</code> if you set it. The file contains no login details. You can also <a href="${context.root}guides/runtimes/#custom">use your own Wine or Steam program</a> there.</p>`,
    },
    {
      id: 'report',
      title: 'Report a problem',
      body: html`
        <p>Select <b>Settings → General → Copy launch report</b> and paste the result into a ${external(`${links.issues}/new`, 'new issue')}, along with what you did and what happened. The report contains the version, package type, Steam client, edition, and last launch step. It leaves out sign-in data, logs, and command lines.</p>
        <p>Not sure which package or interface you have? See <a href="${context.root}guides/interfaces/">Choose an interface</a>.</p>`,
    },
  ],
};
