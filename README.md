<img src="assets/icon.svg" width="64" height="64" alt="">

# Aethergate website

The website of [Aethergate](https://github.com/Sirphh/Final-Fantasy-14-Launcher), an open-source Final Fantasy XIV launcher for Linux: <https://sirphh.github.io/Final-Fantasy-14-Launcher-Website/>

It is a static site. A small Node script turns the files in `src/` into HTML, CSS and a little JavaScript. There is nothing to install besides Node, and nothing here is part of the launcher's build.

## Pages

| Address | Source in `src/pages/` | Contents |
| --- | --- | --- |
| `/` | `home.mjs` | Introduction, a preview of both interfaces, and a short overview that leads to the other pages |
| `/features/` | `features.mjs` | What the launcher can do, by topic, with screenshots |
| `/download/` | `download.mjs` | Packages, install commands, comparison, system requirements, and files with checksums |
| `/guides/` | `guides/` | An overview, and a page for each guide |
| `/changelog/` | `changelog.mjs` | The notes of every launcher release |
| Any other | `not-found.mjs` | The message for missing addresses. GitHub Pages expects it in `404.html`. |

Each page is an HTML file in a folder of its own. It opens directly, can be reloaded, and shows all of its text without JavaScript. Links between pages are relative, so the site works in the folder that GitHub Pages gives it and at the root of a domain.

- **To add a guide**, write a file like the others in `src/pages/guides/` and add it to a group in `guides/index.mjs`. The overview, the sidebar, and the links at the end of each guide follow.
- **To add a page**, write a file in `src/pages/` and add it to `pages` in `scripts/build.mjs`. If it belongs in the header, add it to `navigation` in `src/site.mjs`, too.

The first version of this site was a single page. Old links to its `#features` and `#download` sections lead on to the new pages. The list is `movedSections` in `src/site.mjs`.

Pages fade into each other where the browser supports [view transitions between documents](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@view-transition). That takes a few lines of `src/styles/layout.css` and no JavaScript. It is off for visitors who prefer less motion.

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
| `src/pages/` | The text and structure of each page |
| `src/layout.mjs` | What every page shares: head, header, footer, and the content security policy |
| `src/parts.mjs` | What several pages share, such as page titles and cards |
| `src/site.mjs` | Description, links, navigation, and the address of the site |
| `src/styles/` | Styles. `theme.css` holds the colors of both themes, and `base.css` the shared parts. |
| `src/client/` | JavaScript for the browser. The build uses the same code for everything about releases. |
| `src/art.mjs`, `src/icons.mjs` | The crystal, the landscape and the icons as SVG |
| `src/static/` | Files that are copied unchanged: fonts, screenshots, and PNG icons |
| `data/` | The saved launcher releases and the sizes of the screenshots |
| `scripts/` | The commands on this page |

### Tests

The tests check the finished pages for broken links and missing descriptions, both themes for contrast, and the site itself in a browser: every page and the way between them, Back and Reload, old links, themes, the frontend switch, downloads, the changelog, keyboard use, narrow windows, and what happens when GitHub does not answer.

The browser tests need Chrome or Chromium and are skipped without it. Set `CHROME_PATH` if the tests don't find yours.

## Launcher releases

New versions appear on their own. The build puts the releases saved in `data/releases.json` into the pages: the files of the latest one, and the notes of all of them. The visitor's browser then asks GitHub and updates the page if something has changed. The changelog asks for the list of releases, and the other pages ask for the latest stable one. If GitHub does not answer, the saved releases stay, with a link to the releases page.

```sh
npm run release  # save the releases to data/releases.json
```

This also compares GitHub's checksums with the `SHA256SUMS` file of the latest release and stops if they differ. The **Deploy** workflow does the same for the site it publishes. GitHub allows 60 requests per hour, or more if you set `GITHUB_TOKEN`.

**Packages** are recognized by their file names. `formats` in `src/client/release.js` lists AppImage, DEB, RPM and the Windows executable, with their texts for the Download page. Files of other kinds appear in the list of files until you add their format there. A name such as `Aethergate-1.2.0-gpui-x86_64.AppImage` gets a label, because `gpui`, `qt` or `qml` says that a package contains only that interface.

**Release notes** keep their formatting. `src/client/markdown.js` renders the Markdown that they use and links to pictures instead of loading them. A section with "security" in its heading stands out, and its release gets a badge.

**Guides, features and system requirements** are written by hand. Compare them with the launcher after each of its releases.

## Pictures and fonts

**Screenshots** always show the real launcher. Capture PNG files at a display scale of 200%, put the new ones in a folder, and convert them with [ImageMagick](https://imagemagick.org/) 7:

```sh
npm run images -- screenshots
```

| File name | Shows |
| --- | --- |
| `home-gpui` | Home in the standard interface, with Mare Lamentorum |
| `home-qt` | Home in the Qt interface, with Dawntrail |
| `artwork-dawntrail`, `artwork-crystarium`, `artwork-pictomancer`, `artwork-coerthas`, `artwork-old-sharlayan`, `artwork-kugane` | Home with the other pictures, scaled down to a width of 1440 pixels |
| `artwork-own` | The same with the crystal of this site as custom artwork |
| `news`, `worlds` | The News and Worlds pages, cropped to what is below the header |
| `settings-play`, `settings-appearance`, `settings-artwork` | Cards in Settings, cropped to the inside of their border |
| `settings-updates` | The same, while the previous version offers the new one |
| `setup-account`, `setup-launcher`, `setup-review` | The setup wizard on a first run. Start the launcher with an empty `XDG_CONFIG_HOME` to see it. |

The wizard needs one file for each step, such as `setup-account.png`. All others need two: `-dark.png` in the Dark theme and `-light.png` in the Light theme, with Mare Lamentorum unless the table names another picture. Check the descriptions (`alt`) in `src/pages/` afterwards.

**The pictures on the Features page** are listed in `artworks` in `src/pages/features.mjs`. Their accent colors come from `crates/aethergate-core/src/artwork.rs` in the launcher, and a test compares them with the screenshots. To remove a picture, also delete its files in `src/static/images/` and its entries in `data/images.json`.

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

The site is hosted on GitHub Pages. Pushing does not change what is online. To publish what is on `main`, open **Actions → Deploy** and choose **Run workflow**. It gets the launcher's releases, runs the tests, builds the site, and publishes `dist/`.

Run it after a launcher release, too. Search engines and visitors who can't reach GitHub only see the releases from the last deployment.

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

The site has no cookies, analytics or accounts. The only other server it contacts is GitHub's API, for the launcher's releases. The browser keeps these answers for ten minutes per tab, and the theme if it differs from the system's.

## License

The code and the original art are available under the [MIT License](LICENSE). Some parts have their own terms:

- [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [Source Sans 3](https://github.com/adobe-fonts/source-sans) by Adobe, under the SIL Open Font License. The license texts are in `src/static/fonts/`.
- GitHub mark from [Octicons](https://github.com/primer/octicons) (MIT) and Steam logo from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0). Steam is a trademark of Valve Corporation.
- Screenshots contain artwork © SQUARE ENIX, used under the [FINAL FANTASY XIV Materials Usage Policy](https://support.na.square-enix.com/rule.php?id=5382&la=1&tag=authc).

Aethergate is an unofficial project and is not affiliated with Square Enix, Valve, or the XIVLauncher team.

Created in [T3 Code](https://t3.codes).
