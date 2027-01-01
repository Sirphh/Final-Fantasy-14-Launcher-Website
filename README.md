<img src="assets/icon.svg" width="64" height="64" alt="">

# Aethergate website

The website of [Aethergate](https://github.com/Sirphh/Final-Fantasy-14-Launcher), an open-source Final Fantasy XIV launcher for Linux: <https://sirphh.github.io/Final-Fantasy-14-Launcher-Website/>

It is a static site. A small Node script turns the files in `src/` into HTML, CSS and a little JavaScript. There is nothing to install besides Node, and nothing here is part of the launcher's build.

## Develop

You need [Node](https://nodejs.org/) 22 or newer.

```sh
npm run dev      # serve http://localhost:4173 and build again after each change
npm run build    # write the finished site to dist/
npm test         # run all tests
```

Reload the page to see a change. `PORT=8080 npm run dev` uses another port.

| Path | Contents |
| --- | --- |
| `src/pages/` | The text and structure of each page. `guides/index.mjs` lists the guides. |
| `src/layout.mjs` | What every page shares: head, header, footer, and the content security policy |
| `src/site.mjs` | Description, links, navigation, and the address of the site |
| `src/styles/` | Styles. `theme.css` holds the colors of both themes. |
| `src/client/` | JavaScript for the browser. The build shares its release code. |
| `src/art.mjs`, `src/icons.mjs` | The crystal, the landscape and the icons as SVG |
| `src/static/` | Files that are copied unchanged: fonts, screenshots, and PNG icons |
| `data/` | The saved launcher release and the sizes of the screenshots |
| `scripts/` | The commands on this page |

### Tests

The tests check the finished pages for broken links and missing descriptions, both themes for contrast, and the site itself in a browser: navigation, themes, the frontend switch, downloads, keyboard use, narrow windows, and what happens when GitHub does not answer.

The browser tests need Chrome or Chromium and are skipped without it. Set `CHROME_PATH` if the tests don't find yours.

## Launcher releases

The site does not need an edit when a new launcher version comes out. The build puts the release saved in `data/release.json` into the pages. The visitor's browser then asks GitHub for the latest stable release and updates the page if that is a different one. If GitHub does not answer, the saved release stays, with a link to the releases page.

```sh
npm run release  # save the latest release to data/release.json
```

The **Deploy** workflow does the same for the site it publishes. GitHub allows 60 requests per hour, or more if you set `GITHUB_TOKEN`.

Packages are recognized by their file names. AppImage, DEB and RPM files appear on their own. Add any other format to `formats` in `src/client/release.js`. A name such as `Aethergate-1.2.0-gpui-x86_64.AppImage` gets a label, because `gpui`, `qt` or `qml` says that a package contains only that interface.

## Pictures and fonts

**Screenshots** always show the real launcher. Capture PNG files at a display scale of 200%, put the new ones in a folder, and convert them with [ImageMagick](https://imagemagick.org/) 7:

```sh
npm run images -- screenshots
```

| File name | Shows |
| --- | --- |
| `home-gpui`, `home-qt` | The Home page of each interface |
| `settings-play`, `settings-appearance`, `settings-updates` | Parts of Settings |
| `setup-account`, `setup-launcher`, `setup-review` | The setup wizard on a first run. Start the launcher with an empty `XDG_CONFIG_HOME` to see it. |

The first two rows need two files each: `-dark.png` in the Amethyst theme and `-light.png` in the Light theme. The wizard needs one file, such as `setup-account.png`. Check the descriptions (`alt`) in `src/pages/` afterwards.

**Icons and the picture for link previews** are drawn from the same SVG art as the site. After changing `assets/icon.svg` or `src/art.mjs`, run `npm run icons`. It needs Chrome or Chromium.

**Fonts** contain only the weights and characters that the site uses. Other characters appear in a system font. To add some, download the variable [Source Serif 4](https://github.com/google/fonts/tree/main/ofl/sourceserif4) and [Source Sans 3](https://github.com/google/fonts/tree/main/ofl/sourcesans3), extend `--unicodes`, and run [fontTools](https://fonttools.readthedocs.io/) with Brotli:

```sh
fonttools varLib.instancer 'SourceSerif4[opsz,wght].ttf' opsz=14 wght=600:700 -o serif.ttf
fonttools varLib.instancer 'SourceSans3[wght].ttf' wght=400:700 -o sans.ttf
pyftsubset serif.ttf --output-file=src/static/fonts/source-serif-4.woff2 --flavor=woff2 --no-hinting \
  --layout-features=kern,liga,calt,ccmp,locl,mark,mkmk,lnum,tnum,case \
  --unicodes=20-7E,A0,A9,B7,2013,2014,2018,2019,201C,201D,2026
pyftsubset sans.ttf --output-file=src/static/fonts/source-sans-3.woff2 --flavor=woff2 --no-hinting \
  --layout-features=kern,liga,calt,ccmp,locl,mark,mkmk,lnum,tnum,case \
  --unicodes=20-7E,A0-FF,2013,2014,2018,2019,201C,201D,2022,2026,2122,2190-2193,2197,2212
```

## Deploy

The site is hosted on GitHub Pages. Pushing does not change what is online. To publish what is on `main`, open **Actions → Deploy** and choose **Run workflow**. It gets the latest launcher release, runs the tests, builds the site, and publishes `dist/`.

Run it after a launcher release, too. Search engines and visitors who can't reach GitHub only see the release from the last deployment.

The workflow needs **Settings → Pages → Source** to be **GitHub Actions**. It is set here, but a fork starts without it.

To publish every push, change the `on` line of `.github/workflows/deploy.yml`:

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:
```

### Another address

For a custom domain, set it under **Settings → Pages** and run **Deploy** again. The workflow reads the address from there.

For another host, build with the address and upload `dist/`:

```sh
SITE_URL=https://example.com/ npm run build
```

The address is used for link previews, search engines, and the page for missing addresses. All other links are relative.

## Privacy

The site has no cookies, analytics or accounts. The only other server it contacts is GitHub's API, for the latest release. The browser keeps that answer for ten minutes per tab, and the theme if it differs from the system's.

## License

The code and the original art are available under the [MIT License](LICENSE). Some parts have their own terms:

- [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [Source Sans 3](https://github.com/adobe-fonts/source-sans) by Adobe, under the SIL Open Font License. The license texts are in `src/static/fonts/`.
- GitHub mark from [Octicons](https://github.com/primer/octicons) (MIT) and Steam logo from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Steam is a trademark of Valve Corporation.
- Screenshots contain artwork © SQUARE ENIX, used under the [FINAL FANTASY XIV Materials Usage Policy](https://support.na.square-enix.com/rule.php?id=5382&la=1&tag=authc).

Aethergate is an unofficial project and is not affiliated with Square Enix, Valve, or the XIVLauncher team.

Created in [T3 Code](https://t3.codes).
