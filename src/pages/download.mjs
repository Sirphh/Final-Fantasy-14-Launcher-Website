import { html } from '../client/html.js';
import { icon } from '../client/slots.js';
import { linkCard, pageHead, releaseNotice, slot } from '../parts.mjs';

/** What each system needs: a label, the Linux value and the Windows value. */
const requirements = [
  ['Processor', 'x86-64', 'x86-64'],
  ['System', 'Debian 12 or as new (glibc 2.36), with Wayland or X11', 'Windows 10 or 11'],
  ['Graphics for GPUI', 'Vulkan', 'Direct3D 11'],
  ['Graphics for Qt/QML', 'OpenGL, on Debian 12, Ubuntu 24.04, Fedora 44, or newer', 'Not available'],
  ['To run the game', 'Steam with Proton, Wine, or XIVLauncher.Core', 'Steam, the Square Enix launcher, or XIVLauncher'],
  [
    'Recommended',
    html`<code>xdg-desktop-portal</code> with a file chooser backend, to choose files`,
    html`Microsoft Visual C++ Redistributable, if Windows misses <code>VCRUNTIME140.dll</code>`,
  ],
];

const topic = ({ id, title, text, body }) => html`
  <section class="topic" id="${id}" aria-labelledby="${id}-title">
    <div>
      <h2 id="${id}-title">${title}</h2>
      ${text}
    </div>
    ${body}
  </section>`;

export const download = {
  path: 'download/',
  title: 'Download for Linux',
  description:
    'Download the latest Aethergate release as an AppImage, DEB, or RPM for Linux, or for Windows. With file sizes, system requirements, and SHA-256 checksums.',
  body: (context) => {
    const { root } = context;
    return html`
      ${pageHead({
        title: 'Download',
        lead: 'Aethergate is free and open source. Pick the package for your system, or take the AppImage if you are not sure.',
      })}

      <div class="frame downloads">
        <section class="panel" aria-labelledby="linux-title">
          <div class="offer">
            ${icon('tux')}
            <div>
              <h2 id="linux-title">Linux Download</h2>
              <p>Get Aethergate for Linux and start playing FINAL FANTASY XIV.</p>
              ${slot('summary', context)}
            </div>
            <div class="files">
              ${slot('packages', context, 'ul')}
              ${releaseNotice}
            </div>
          </div>
          <div class="instructions">
            <div>
              <h3>Install Instructions</h3>
              <p>Quick start for Linux.</p>
            </div>
            <ol class="steps">
              <li>Download the AppImage, DEB, or RPM package.</li>
              <li>
                Make it executable (AppImage) or install it with your package manager (DEB, RPM).
                ${slot('install', context)}
              </li>
              <li>Launch Aethergate and follow the <a href="${root}guides/setup/">first-run setup wizard</a>.</li>
            </ol>
          </div>
        </section>

        ${topic({
          id: 'compare',
          title: 'Which package?',
          text: html`
            <p>All of them are the same Aethergate. They differ in how you install and update it.</p>
            <p>GPUI is the standard interface. Qt/QML is an experimental one for Linux. <a href="${root}guides/interfaces/">Compare the interfaces</a></p>`,
          body: slot('compare', context, 'div', 'class="table blocks"'),
        })}
        ${topic({
          id: 'requirements',
          title: 'System requirements',
          text: html`<p>The packages contain no game files and no compatibility tools. The <a href="${root}guides/setup/">setup wizard</a> tells you what is missing.</p>`,
          body: html`
            <div class="table blocks">
              <table>
                <thead><tr><td></td><th scope="col">Linux</th><th scope="col">Windows</th></tr></thead>
                <tbody>
                  ${requirements.map(
                    ([label, linux, windows]) => html`
                      <tr>
                        <th scope="row">${label}</th>
                        <td data-column="Linux"><span>${linux}</span></td>
                        <td data-column="Windows"><span>${windows}</span></td>
                      </tr>`,
                  )}
                </tbody>
              </table>
            </div>`,
        })}
        ${topic({
          id: 'files',
          title: 'Files and checksums',
          text: html`
            <p>A checksum shows whether your download is complete and unchanged. The same ones are in the ${slot('checksums', context, 'span')} file of the release.</p>
            <p><a href="${root}guides/installation/#verify">How to verify a download</a></p>`,
          body: slot('files', context),
        })}

        <section class="next" aria-labelledby="next-title">
          <h2 id="next-title">After the download</h2>
          <ul class="cards">
            ${linkCard({ href: `${root}guides/installation/`, icon: 'cube', title: 'Install Aethergate', text: 'Every package step by step, also on Windows or from source.' })}
            ${linkCard({ href: `${root}guides/setup/`, icon: 'wand', title: 'Set up your account', text: 'Go through the first-run wizard and press Play.' })}
            ${linkCard({ href: `${root}guides/troubleshooting/`, icon: 'help', title: 'Troubleshooting', text: 'If Aethergate or the game does not start.' })}
          </ul>
        </section>
      </div>`;
  },
};
