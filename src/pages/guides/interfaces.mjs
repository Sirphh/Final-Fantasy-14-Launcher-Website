import { html } from '../../client/html.js';
import { command } from '../../client/slots.js';
import { external, slot } from '../../layout.mjs';
import { screenshot } from '../../pictures.mjs';
import { links } from '../../site.mjs';

export const interfaces = {
  slug: 'interfaces',
  icon: 'windows',
  title: 'Choose an interface',
  short: 'Interfaces',
  summary: 'Compare GPUI with the experimental Qt interface and switch between them.',
  sections: ({ root, release }) => [
    {
      id: 'compare',
      title: 'GPUI or Qt',
      body: html`
        <p>Every Linux package contains two interfaces with the same pages. They share your settings, characters, menu shortcut, and sign-in.</p>
        <div class="table">
          <table>
            <thead>
              <tr><td></td><th scope="col">GPUI</th><th scope="col">Qt/QML</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Status</th><td>Standard, opens by default</td><td>Experimental, in development</td></tr>
              <tr><th scope="row">Graphics</th><td>Vulkan</td><td>OpenGL</td></tr>
              <tr><th scope="row">Systems</th><td>Debian 12 or as new</td><td>Debian 12, Ubuntu 24.04, Fedora 44, or newer</td></tr>
              <tr><th scope="row">Needs Qt</th><td>No</td><td>Yes. The AppImage includes it.</td></tr>
              <tr><th scope="row">Session log</th><td>No</td><td>Yes, on the <b>Activity</b> page</td></tr>
            </tbody>
          </table>
        </div>
        <p>GPUI is the better choice for most people. The Qt interface has started the game through native Steam, but not every kind of account and launcher has been tried with it.</p>`,
    },
    {
      id: 'switch',
      title: 'Switch interfaces',
      body: html`
        <ol>
          <li>Finish any running game, launcher, or update.</li>
          <li>Open <b>Settings → Appearance</b> and find <b>Interface</b>.</li>
          <li>Choose <b>Standard (GPUI)</b> or <b>Qt (experimental)</b>. Aethergate reopens in that interface and remembers it.</li>
        </ol>
        ${screenshot(root, 'settings-appearance', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'Appearance settings with eight themes, the interface size, and the choice between Standard (GPUI) and Qt (experimental)',
        })}`,
    },
    {
      id: 'once',
      title: 'Try one without switching',
      body: html`
        <p>Start Aethergate with <code>--interface qt</code> or <code>--interface standard</code> to use an interface once. This is the command for the AppImage:</p>
        ${slot('command-interface', release)}
        <p>With a DEB or RPM package, use:</p>
        ${command(['ffxiv-native-launcher --interface qt'])}`,
    },
    {
      id: 'missing-qt',
      title: 'If the Qt interface does not open',
      body: html`
        <p>Aethergate opens the standard interface with a notice if Qt can’t start. The DEB and RPM packages use Qt from your distribution, so check that it was installed with them. On Ubuntu it comes from the <b>universe</b> repository. The AppImage needs no Qt packages.</p>
        <p>If something else goes wrong, switch back in the same place and ${external(links.issues, 'tell us about it')}.</p>`,
    },
  ],
};
