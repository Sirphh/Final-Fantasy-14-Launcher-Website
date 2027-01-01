import { html } from '../../client/html.js';
import { external } from '../../layout.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

const sizes = '(min-width: 60em) 720px, 94vw';

export const setup = {
  slug: 'setup',
  icon: 'wand',
  title: 'Set up your account and launcher',
  short: 'Initial setup',
  summary: 'Go through the first-run wizard and press Play.',
  sections: ({ root }) => [
    {
      id: 'account',
      title: '1. Choose your account',
      body: html`
        <p>The setup wizard opens when you first start Aethergate. It has three steps and saves nothing until you confirm the last one.</p>
        ${screenshot(root, 'setup-account', {
          sizes,
          alt: 'First step of the setup wizard, with a choice of edition and account type',
        })}
        <p>Pick the edition <strong>your account owns</strong>, not the store you would like to use. Steam and Square Enix licenses are not interchangeable. Then choose <b>Full game</b> or <b>Free trial</b>.</p>`,
    },
    {
      id: 'launcher',
      title: '2. Choose a launcher',
      body: html`
        <p>Aethergate looks for Steam, Wine, Proton, and XIVLauncher.Core, then marks one option as <b>Recommended</b>. Select <b>Scan again</b> after you install something.</p>
        ${screenshot(root, 'setup-launcher', {
          sizes,
          alt: 'Second step of the setup wizard, with the official launcher recommended for a Steam account',
        })}
        <dl>
          <dt>Official launcher</dt>
          <dd>Steam with Proton, or Wine, starts Square Enix’s own launcher. You sign in and update the game there.</dd>
          <dt>External XIVLauncher.Core</dt>
          <dd>Opens your own installation of XIVLauncher.Core. Steam accounts use it through XLCore [XLM].</dd>
          <dt>Integrated sign-in</dt>
          <dd>Shows the account form, one-time password, and patch progress inside Aethergate. It needs a companion program that you ${external(links.signIn, 'build from source')}.</dd>
        </dl>`,
    },
    {
      id: 'review',
      title: '3. Review and save',
      body: html`
        <p>The last step lists your choices and anything that is still missing. Select <b>Save and finish</b> to use them.</p>
        ${screenshot(root, 'setup-review', {
          sizes,
          alt: 'Last step of the setup wizard, with a summary of the launch settings',
        })}
        <p><b>Skip setup</b> takes you straight to Home. You can open the wizard again at any time from <b>Settings → Setup wizard</b>.</p>`,
    },
    {
      id: 'square-enix',
      title: 'Install the Square Enix edition',
      body: html`
        <p>If you own the standalone Windows edition and have not installed the game yet, Aethergate can run its installer through Wine. These options are under <b>Settings → Square Enix Windows edition</b>.</p>
        <ol>
          <li>Get <code>ffxivsetup.exe</code> from the ${external(links.gameInstaller, 'official download page')}.</li>
          <li>Choose a <b>Wine prefix</b>. Without one, Aethergate uses <code>$WINEPREFIX</code> or <code>~/.wine</code>.</li>
          <li>Next to <b>Website installer</b>, browse to the file. Then select <b>Run installer</b>.</li>
          <li>When it is done, choose <b>Square Enix Windows</b> in the account menu and press <b>Play</b>.</li>
        </ol>
        <p>If the game is in a custom folder, select <code>ffxivboot.exe</code> or <code>ffxivboot64.exe</code> under <b>Installed boot executable</b>.</p>`,
    },
    {
      id: 'play',
      title: 'Press Play',
      body: html`
        <p>Aethergate hands over to the launcher you chose, which takes care of login, patches, and the game. Aethergate does not store your password.</p>
        <p>By default it closes when the game starts. Under <b>Settings → General</b> you can keep it open or minimize it instead, and bring it back when you leave the game.</p>`,
    },
  ],
};
