import { html } from '../../client/html.js';
import { command } from '../../client/slots.js';
import { external } from '../../parts.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

export const runtimes = {
  slug: 'runtimes',
  icon: 'layers',
  title: 'Configure the runtime',
  short: 'Runtimes',
  summary: 'Choose the Proton, Wine, or XIVLauncher.Core installation that runs the game.',
  sections: ({ root }) => [
    {
      id: 'overview',
      title: 'What runs the game',
      body: html`
        <p>Aethergate is a native program, but the game is made for Windows. What runs it depends on your account and on the launcher engine you chose, and each runtime is set up in its own place.</p>
        <div class="table">
          <table>
            <thead>
              <tr><th scope="col">Account and engine</th><th scope="col">Runtime</th><th scope="col">Set up in</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Steam, official launcher</th><td>Proton</td><td>Steam</td></tr>
              <tr><th scope="row">Steam, XIVLauncher.Core</th><td>XLCore [XLM]</td><td>Steam</td></tr>
              <tr><th scope="row">Square Enix, official launcher</th><td>Wine</td><td>Aethergate</td></tr>
              <tr><th scope="row">Square Enix, XIVLauncher.Core</th><td>The one you select there</td><td>XIVLauncher.Core</td></tr>
            </tbody>
          </table>
        </div>
        <p>Integrated sign-in uses the runtime of XIVLauncher.Core. Aethergate has no settings for DXVK. Proton includes it, and a Wine prefix needs its own copy if you want to use it there.</p>`,
    },
    {
      id: 'detection',
      title: 'See what Aethergate found',
      body: html`
        <p>Open <b>Settings → Setup wizard</b> and continue to <b>Choose a launcher</b>. The list <b>Detected software</b> shows whether Aethergate found native and Flatpak Steam, Wine, Proton, XIVLauncher.Core, and the companion for integrated sign-in.</p>
        <p>After you install something, select <b>Scan again</b>. <b>Use recommended settings</b> selects what fits your account best. Nothing changes until you save the last step.</p>
        <p>On Home, <b>Manage Game</b> shows whether the game files were found, which build they are, and which compatibility tool Steam uses for them.</p>`,
    },
    {
      id: 'proton',
      title: 'Proton for the Steam edition',
      body: html`
        <ol>
          <li>In Steam, open <b>Properties → Compatibility</b> of the game. The full game and the free trial are separate entries, so use the one you play.</li>
          <li>Choose a Proton version. Steam downloads it when you start the game.</li>
          <li>In Aethergate, set the launcher engine to <b>Official</b> and press <b>Play</b>.</li>
        </ol>
        <p>Aethergate never changes this setting. If it is set to XLCore [XLM], Steam opens XIVLauncher.Core, whatever engine is selected in Aethergate.</p>`,
    },
    {
      id: 'steam-client',
      title: 'Native or Flatpak Steam',
      body: html`
        <p>On its own, Aethergate uses the native Steam client if it is installed, and the Flatpak otherwise. If you have both, choose one in the setup wizard, in the step <b>Choose a launcher</b>.</p>
        ${screenshot(root, 'setup-launcher', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'The launcher step of the setup wizard, with Automatic, Native Steam, and Flatpak Steam above the three launcher engines',
        })}
        <p>Integrated sign-in works with native Steam only.</p>`,
    },
    {
      id: 'wine',
      title: 'Wine for the Square Enix edition',
      body: html`
        <p>Aethergate runs the <code>wine</code> command of your system. It uses the <b>Wine prefix</b> under <b>Settings → Square Enix Windows edition</b>. Without one, it uses <code>$WINEPREFIX</code>, and then <code>~/.wine</code>.</p>
        <p>The setup wizard also looks for the game in <code>~/.local/share/wineprefixes</code>. Each installation it finds is listed there with the button <b>Use this prefix</b>.</p>
        <p>In the prefix, Aethergate looks for the official launcher in the usual <code>SquareEnix</code> folders. If yours is somewhere else, select <code>ffxivboot.exe</code> or <code>ffxivboot64.exe</code> under <b>Installed boot executable</b>.</p>`,
    },
    {
      id: 'xivlauncher',
      title: 'XIVLauncher.Core',
      body: html`
        <p>For a Square Enix account, Aethergate opens the first of these that it finds: <code>xivlauncher-core</code>, <code>xivlauncher</code>, or the Flatpak <code>dev.goats.xivlauncher</code>. Choose the game folder and the Wine version in the settings of XIVLauncher.Core.</p>
        <p>For a Steam account it runs as the compatibility tool XLCore [XLM]. See <a href="${root}guides/steam/#xivlauncher">Use XIVLauncher.Core</a> with Steam, and the ${external(links.xivlauncher, 'XIVLauncher guide for Linux')}.</p>`,
    },
    {
      id: 'custom',
      title: 'Use your own Wine or Steam program',
      body: html`
        <p>Close Aethergate, open <code>~/.config/ffxiv-native-launcher/config.toml</code> in a text editor, and change one of these lines:</p>
        ${command(['wine_command = "/opt/wine-staging/bin/wine"', 'steam_command = "/home/you/bin/my-steam"'])}
        <p>The value is the name of a program or its full path, without arguments. To add arguments or environment variables, write a small script, make it executable, and enter its path.</p>
        <p>Your own Steam program is used while the Steam client is set to <b>Automatic</b>, which the setup wizard then calls <b>Configured runner</b>. Aethergate can’t check the Steam libraries in that case, and integrated sign-in is not available.</p>`,
    },
  ],
};
