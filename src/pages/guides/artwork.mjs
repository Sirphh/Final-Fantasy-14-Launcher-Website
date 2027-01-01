import { html } from '../../client/html.js';
import { screenshot } from '../../pictures.mjs';

export const artwork = {
  slug: 'artwork',
  icon: 'palette',
  title: 'Choose artwork and a theme',
  short: 'Artwork and themes',
  summary: 'Pick a picture for Home or use your own, and change the theme and the size.',
  sections: ({ root }) => [
    {
      id: 'picture',
      title: 'Pick a picture',
      body: html`
        <p>Home shows a picture from the game across the whole window, and Aethergate takes its accent color from it. <b>Play</b>, links, the active tab, and selected options match the picture on every page.</p>
        <p>There are <a href="${root}features/#appearance">seven pictures</a>. Choose yours under <b>Settings → Home artwork</b>. <b>Theme default</b> shows Dawntrail. Turn on <b>Rotate every 30 seconds</b> to let all of them take turns.</p>
        ${screenshot(root, 'settings-artwork', {
          sizes: '(min-width: 60em) 720px, 94vw',
          alt: 'Home artwork settings with Theme default and seven pictures, a switch to rotate them, and a Browse button for custom artwork',
        })}
        <p>The dots next to <b>Learn More</b> on Home are for a quick look. They change the picture until you close Aethergate.</p>`,
    },
    {
      id: 'own',
      title: 'Use your own picture',
      body: html`
        <p>Under <b>Settings → Home artwork</b>, select <b>Browse…</b> next to <b>Custom artwork</b> and choose a PNG or JPEG of up to 64 MiB. Aethergate finds an accent color that matches it. Your picture takes the place of the others and pauses their rotation.</p>
        <p>Aethergate remembers where the file is and does not copy it, so leave it there. <b>Reset</b> brings back the built-in pictures.</p>`,
    },
    {
      id: 'theme',
      title: 'Choose a theme',
      body: html`
        <p>Under <b>Settings → Appearance</b>, choose <b>Dark</b>, <b>Light</b>, or <b>OLED Black</b>. The theme sets the color of pages and cards, and every picture works with all three. Aethergate starts in Dark.</p>`,
    },
    {
      id: 'size',
      title: 'Make everything smaller',
      body: html`
        <p>Drag <b>Interface size</b> under <b>Settings → Appearance</b> to anything from 100% down to 70%. Every page changes when you let go. <b>Reset to default</b> goes back to 100%.</p>`,
    },
    {
      id: 'older-themes',
      title: 'If your theme is gone',
      body: html`
        <p>Version 1.1.0 replaced the colored themes with artwork. If you used one of them, Aethergate now opens in Dark. To get a similar color back, choose one of these under <b>Settings → Home artwork</b>:</p>
        <div class="table">
          <table>
            <thead>
              <tr><th scope="col">Old theme</th><th scope="col">Picture with a similar color</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Amethyst</th><td>Mare Lamentorum</td></tr>
              <tr><th scope="row">Deep Blue</th><td>Coerthas or The Crystarium</td></tr>
              <tr><th scope="row">Vibrant Orange</th><td>Kugane</td></tr>
              <tr><th scope="row">Emerald Green, Crimson</th><td>A picture of your own that is mostly green or red</td></tr>
            </tbody>
          </table>
        </div>
        <p>The Endwalker and Shadowbringers pictures are gone, too. If you had chosen one of them, you now see Old Sharlayan or The Crystarium.</p>`,
    },
  ],
};
