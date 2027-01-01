import { html } from '../../client/html.js';
import { command } from '../../client/slots.js';
import { external } from '../../parts.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

export const steam = {
  slug: 'steam',
  icon: 'steam',
  title: 'Use Aethergate with Steam',
  short: 'Steam integration',
  summary: 'Start your Steam copy of the game and choose who handles sign-in.',
  sections: ({ root }) => [
    {
      id: 'start',
      title: 'Start the game through Steam',
      body: html`
        <p>Follow these steps if your account is linked to the Steam version of the game or to the Steam free trial.</p>
        <ol>
          <li>Install FINAL FANTASY XIV in Steam.</li>
          <li>Open its <b>Properties → Compatibility</b> in Steam and choose a Proton version.</li>
          <li>In Aethergate, set <b>Game Version</b> to <b>Steam · Full Game</b> or <b>Steam · Free Trial</b>.</li>
          <li>Press <b>Play</b>. Steam starts the game entry with the tool you chose.</li>
        </ol>
        <p>The native Steam client is preferred, and the Flatpak works too. Aethergate checks all Steam library folders and tells you if only the other entry is installed. It can’t see which license your account has, so it never switches by itself.</p>
        <p>More about Proton and the two Steam clients is in <a href="${root}guides/runtimes/">Configure the runtime</a>.</p>`,
    },
    {
      id: 'engine',
      title: 'Choose who handles sign-in',
      body: html`
        <p>Open <b>Settings → Play options</b> and pick a launcher engine.</p>
        ${screenshot(root, 'settings-play', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'Play options with three launcher engines and the choice of Steam library entry',
        })}
        <div class="table">
          <table>
            <thead>
              <tr><th scope="col">Engine</th><th scope="col">You sign in with</th><th scope="col">Steam client</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Official</th><td>Square Enix’s launcher</td><td>Native or Flatpak</td></tr>
              <tr><th scope="row">External XIVLauncher.Core</th><td>XIVLauncher.Core</td><td>Native or Flatpak, with XLCore [XLM]</td></tr>
              <tr><th scope="row">Integrated sign-in</th><td>Aethergate</td><td>Native only, with XLCore [XLM] and the companion</td></tr>
            </tbody>
          </table>
        </div>`,
    },
    {
      id: 'xivlauncher',
      title: 'Use XIVLauncher.Core',
      body: html`
        <ol>
          <li>Install XLCore [XLM] with the ${external(links.xivlauncher, 'XIVLauncher guide for Linux')}.</li>
          <li>In Steam, open the game’s <b>Properties → Compatibility</b> and choose <b>XLCore [XLM]</b>.</li>
          <li>In Aethergate, choose <b>External XIVLauncher.Core</b> and press <b>Play</b>.</li>
        </ol>
        <p>Aethergate does not install XLM or change your Steam settings. The compatibility tool you choose in Steam decides which launcher opens.</p>`,
    },
    {
      id: 'integrated',
      title: 'Sign in inside Aethergate',
      body: html`
        <p>Integrated sign-in shows the account form, one-time password, and patch progress in Aethergate. With Steam it needs:</p>
        <ul>
          <li>the native Steam client with XLCore [XLM] 0.4.0,</li>
          <li>a compatible build of XIVLauncher.Core, called the companion,</li>
          <li>the Aethergate launch hook and bridge for XLM.</li>
        </ul>
        <p>The packages do not contain the companion. ${external(links.signIn, 'Build it from source')}, then open <b>Settings → Setup wizard</b>, choose <b>Integrated sign-in</b>, and select the folder you built. <b>Install components</b> copies the companion and adds the hook and bridge.</p>
        <p><b>Cancel</b> stops a game update, and the next <b>Play</b> continues it. This needs a companion built from version 1.0.1 or newer.</p>
        <p>With <b>Stay signed in</b>, XIVLauncher.Core remembers your account and keeps the password in your desktop’s keyring. Aethergate stores neither.</p>`,
    },
    {
      id: 'accounts',
      title: 'Sign out or change accounts',
      body: html`
        <p>With integrated sign-in, open the account menu and choose <b>Sign out…</b>. XIVLauncher.Core then forgets the saved account, and the next <b>Play</b> asks for one. To keep the saved account but enter another one each time, choose <b>Ask every time</b> under <b>Settings → Play options → Login</b>.</p>
        <p>With the other engines, sign out in the window of the launcher that <b>Play</b> opens.</p>`,
    },
    {
      id: 'shortcut',
      title: 'Play without opening the window',
      body: html`
        <p>Start Aethergate with <code>--launch</code> to go straight to the game with your saved settings. The Aethergate entry in your desktop menu offers the same as <b>Play using saved settings</b>.</p>
        ${command(['ffxiv-native-launcher --launch'])}
        <p>With integrated sign-in, this opens the external XIVLauncher.Core instead.</p>`,
    },
  ],
};
