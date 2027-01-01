// The crystal, the hero landscape and the logo. All of it is hand-plotted geometry.
// Coordinates are those of the design reference, in which the page is 764 units wide.

import { html, raw } from './client/html.js';

const stops = (colors) =>
  colors.map((color, i) => `<stop offset="${+(i / (colors.length - 1)).toFixed(3)}" stop-color="${color}"/>`).join('');

/** A gradient along a line, given in the same coordinates as the shape it fills. */
const gradient = (id, [x1, y1, x2, y2], ...colors) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(colors)}</linearGradient>`;

/** A gradient of one color with evenly spaced opacities, for lines that fade out. */
const fading = (id, [x1, y1, x2, y2], color, opacities) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${opacities
    .map((opacity, i) => `<stop offset="${+(i / (opacities.length - 1)).toFixed(3)}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join('')}</linearGradient>`;

/** Lets distant land dissolve into the sky between two x positions. */
const mist = (id, from, to) =>
  `<linearGradient id="${id}-x" gradientUnits="userSpaceOnUse" x1="${from}" x2="${to}" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="${from}" y="0" width="1500" height="300"><path fill="url(#${id}-x)" d="M${from},0H2000V300H${from}Z"/></mask>`;

const paint = (name) => (name.startsWith('#') ? name : `url(#${name})`);
const facet = (fill, points) => `<path fill="${paint(fill)}" d="M${points}Z"/>`;
const masked = (id, shape) => `<g mask="url(#${id})">${shape}</g>`;
const edge = (width, color, points) => `<path stroke-width="${width}" stroke="${paint(color)}" d="M${points}"/>`;

const dark = {
  defs: [
    gradient('d-cap', [574, 58, 560, 95], '#d6c5ee', '#ddc8f9'),
    gradient('d-main', [566, 80, 560, 150], '#a689de', '#a78adf', '#a585de'),
    gradient('d-main-side', [577, 88, 582, 122], '#c0a1f1', '#e0c6fe'),
    gradient('d-left', [552, 108, 534, 160], '#d3c1ec', '#d9c0f8', '#cbb2f3'),
    gradient('d-sill', [580, 121, 545, 165], '#a98ce4', '#eedbff'),
    gradient('d-front', [578, 122, 566, 196], '#4e4278', '#52427f', '#6e58a0', '#9a7dda'),
    gradient('d-front-right', [590, 134, 582, 194], '#7763ab', '#9b7cda', '#c9aafa', '#dbccf5'),
    gradient('d-right', [576, 62, 612, 156], '#292248', '#46396b', '#5a4989', '#8b71cd'),
    gradient('d-right-low', [592, 134, 610, 160], '#534487', '#5d4892', '#a687e0'),
    gradient('d-low-left', [534, 162, 572, 250], '#725ca3', '#8b72bf', '#b895f0', '#bda3e8'),
    gradient('d-low-left-in', [552, 176, 574, 244], '#49377a', '#634b95', '#9071c8', '#b090ea'),
    gradient('d-low-right', [612, 158, 577, 250], '#554083', '#7961b5', '#bd9bec', '#dbc4fa'),
    gradient('d-low-right-in', [600, 172, 578, 240], '#554080', '#715aa7', '#a07fda', '#b698df'),
    gradient('d-rim-top', [574, 56, 616, 153], '#645a84', '#75679c', '#a997de'),
    gradient('d-rim-left', [528, 157, 574, 254], '#d3c0fe', '#c9b3f6', '#e4d4fb'),
    gradient('d-rim-right', [616, 153, 574, 254], '#806ca9', '#a88fd6', '#dcc7f8'),
    gradient('d-rib', [588, 133, 600, 168], '#a18bd4', '#b49dea', '#d8c5fe'),
    gradient('d-rib-low', [588, 133, 577, 196], '#9a80d0', '#b394ea', '#dfc8ff'),
    gradient('d-far', [0, 128, 0, 262], '#211e2f', '#28233a', '#40355a', '#584876'),
    gradient('d-hill', [0, 158, 0, 262], '#1f1d2d', '#222032'),
    gradient('d-near-left', [440, 0, 650, 0], '#282238', '#2b253d', '#352d48'),
    gradient('d-near-right', [0, 184, 0, 276], '#1a1726', '#1c1929'),
    fading('d-ring', [0, 74, 0, 234], '#8b83a3', [0.15, 0.75, 0.08]),
    fading('d-arc-left', [0, 97, 0, 172], '#8b83a3', [0, 0.27, 0.43, 0.27, 0]),
    fading('d-arc-right', [0, 127, 0, 192], '#8b83a3', [0.05, 0.25, 0.36, 0.22, 0]),
    mist('d-mist', 640, 712),
    '<radialGradient id="d-glow" gradientUnits="userSpaceOnUse" cx="572" cy="165" r="150"><stop offset="0" stop-color="#6a52a0" stop-opacity=".6"/><stop offset=".45" stop-color="#4c3c74" stop-opacity=".3"/><stop offset="1" stop-color="#3a2e53" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="d-warm" gradientUnits="userSpaceOnUse" cx="632" cy="258" r="260" gradientTransform="matrix(1 0 0 .42 0 150)"><stop offset="0" stop-color="#6b5798" stop-opacity=".78"/><stop offset=".45" stop-color="#5b4a83" stop-opacity=".33"/><stop offset="1" stop-color="#483c67" stop-opacity="0"/></radialGradient>',
  ],
  ring: { x: 571, y: 154, r: 80, stroke: 'd-ring' },
  facets: [
    facet('d-right', '574,56.5 616,153 600.5,168 588.5,133 573.8,79'),
    facet('d-right-low', '588.5,131 612,149 616,153 600.5,168'),
    facet('d-main', '573.8,79 558,95 549,112 543.5,158 547,151 563,138 581.5,120'),
    facet('#ffffff14', '566,87 572,81 569,112 557,136 552,139'),
    facet('d-main-side', '573.8,79 577.5,92 574.5,128 581.5,120 586,123'),
    facet('d-cap', '574,56.5 573.8,79 558,95.5 556,96'),
    facet('d-left', '528.5,157.5 547.5,115 555,110 551,125 547.3,146 545.3,158 545.5,166.5'),
    facet('d-sill', '581.5,120 564,137 547,151 543,158 545.5,166.5'),
    facet('d-front', '581.5,120 586,123 588.5,133 581,180 577.5,196.5 545.5,166.5'),
    facet('#ffffff0f', '566,142 582,126 575,164 560,180 553,173'),
    facet('#ffffff12', '560,180 577,164 580,182 577.5,196.5'),
    facet('d-front-right', '588.5,133 600.5,168 577.5,196.5 582,178'),
    facet('d-low-left', '528.5,157.5 545.5,166.5 577.5,196.5 574,254.5'),
    facet('d-low-left-in', '545.5,167 577.5,196.5 574,254.5 571,232 565,223 566.5,216'),
    facet('d-low-right', '616,153 600.5,168 577.5,196.5 574,254.5'),
    facet('d-low-right-in', '600.5,168 577.5,196.5 574,254.5 584,227 581,219 591,204'),
  ],
  edges: [
    edge(0.7, '#7f6bb5', '588.5,132 612,149.5'),
    edge(0.8, '#ad90ea', '545.5,168 566.5,216 565,223'),
    edge(0.8, '#a68ae2', '600.5,170 591,204 581,219 584,227'),
    edge(1, 'd-rib-low', '588.5,133 582,178 577.5,196.5'),
    edge(1.1, '#e9d8fd', '555,110 551,125 547.3,146 545.3,158 545.5,166.5'),
    edge(1, 'd-rim-top', '574,56.5 616,153'),
    edge(1.2, 'd-rim-right', '616,153 574,254.5'),
    edge(1.2, 'd-rim-left', '528.5,157.5 574,254.5'),
    edge(1.1, 'd-rib', '588.5,133 600.5,168'),
    edge(1.3, '#f3e5ff', '573.8,79 588.5,133'),
    edge(1.2, '#ead9fe', '573.8,79 558,95.5'),
    edge(1.4, '#f1e1fe', '586,123 581.5,120 545.5,166.5'),
    edge(1.3, '#cbb7f5', '545.5,166.5 577.5,196.5'),
    edge(1.3, '#e6d1fb', '577.5,196.5 574,254.5'),
    edge(1.4, '#efdefc', '577.5,196.5 600.5,168'),
    edge(1.3, '#e0cbfc', '600.5,168 616,153'),
    edge(1.4, '#fcefff', '528.5,157.5 545.5,166.5'),
    edge(1.4, '#faf1ff', '574,79 574,56.5 528.5,157.5'),
  ],
  land: [
    '<path fill="url(#d-warm)" d="M340,140H900V276H340Z"/>',
    facet('d-hill', '-1200,276 -1200,190 -960,150 -760,196 -560,140 -380,190 -210,132 -120,168 -40,136 0,158 12,170 24,177 33,181 42,212 60,226 96,246 140,276'),
    masked('d-mist', facet('d-far', '600,276 640,214 672,197 690,184 698,179 709,183 716,183 728,172 737,160 748,140 764,128 800,110 836,128 880,96 930,142 990,118 1070,170 1150,140 1260,186 1400,150 1600,196 2000,150 2000,276')),
    facet('#1f1d2e', '-1200,276 -1200,236 -900,214 -640,246 -400,208 -230,238 -90,212 0,222 20,221 42,233 74,246 120,276'),
    facet('d-near-left', '430,276 460,262 478,256 497,248 512,256 530,255 548,262 569,268.5 590,261 605,254 613,254.5 640,238 661,245.5 640,276'),
    facet('d-near-right', '628,276 661,245.5 703,213.5 718,221 742,183.5 764,194 802,216 846,186 902,232 960,206 1050,244 1160,212 1300,250 1460,220 1700,256 2000,226 2000,276'),
    facet('#242133', '628,276 661,245.5 703,213.5 692,238 668,254 646,276'),
    facet('#1f1b2d', '742,183.5 764,194 802,216 790,236 760,222 748,206'),
  ],
};

const light = {
  defs: [
    gradient('l-cap', [575, 60, 562, 92], '#c4baf3', '#ac9eef'),
    gradient('l-main', [566, 82, 556, 130], '#d2c6fa', '#cdc2f8', '#dcd4f9'),
    gradient('l-main-side', [578, 84, 568, 124], '#ddd6fa', '#e4ddfd'),
    gradient('l-left', [552, 116, 534, 158], '#e4e1f8', '#e7e0fc', '#e6defc'),
    gradient('l-front', [574, 118, 562, 196], '#a899ee', '#b9abf6', '#cdc1f8', '#ebe5fb'),
    gradient('l-right', [576, 58, 612, 152], '#433684', '#6f63b7', '#8177cc', '#9990db'),
    gradient('l-right-in', [584, 92, 606, 150], '#685cb0', '#796fce', '#998fe6'),
    gradient('l-front-right', [584, 118, 590, 184], '#5c50b2', '#6c63c3', '#8278d7', '#a59bec'),
    gradient('l-right-low', [592, 132, 608, 164], '#7168c5', '#786ecf', '#ada1f5'),
    gradient('l-low-left', [532, 162, 568, 248], '#a99ae7', '#b1a5e9', '#dbd4f9', '#f1eefa'),
    gradient('l-low-left-in', [548, 170, 568, 236], '#8d7cd8', '#a697e9', '#cdc2f7', '#e9e5fa'),
    gradient('l-low-right', [612, 156, 577, 250], '#7064bb', '#938adc', '#a8a0e8', '#c7bcf1'),
    gradient('l-low-right-in', [598, 172, 580, 220], '#655cab', '#7d73cc', '#a399e4'),
    gradient('l-far', [0, 95, 0, 180], '#e2def7', '#ebe8fb'),
    gradient('l-mid', [0, 152, 0, 230], '#d8d5f5', '#e2def7', '#eae6f9'),
    gradient('l-low', [0, 230, 0, 276], '#dfdef5', '#e4e1f7'),
    gradient('l-near-left', [408, 0, 490, 0], '#e6e3f8', '#d7d4f4', '#d6d3f3'),
    gradient('l-near-right', [0, 198, 0, 276], '#a69de0', '#b9b1e9', '#cbc5f0'),
    gradient('l-nearest', [0, 232, 0, 276], '#aeabde', '#c5bfeb'),
    gradient('l-hill', [0, 214, 0, 276], '#e5e4f8', '#ebe9fa'),
    fading('l-ring', [0, 70, 0, 235], '#7a70a8', [0.2, 0.95, 0.25]),
    fading('l-arc-left', [0, 129, 0, 182], '#7a70a8', [0, 0.27, 0.28, 0.25, 0]),
    fading('l-arc-right', [0, 120, 0, 200], '#7a70a8', [0, 0.65, 0.76, 0.65, 0.05]),
    mist('l-mist-far', 684, 752),
    mist('l-mist-mid', 636, 722),
    '<radialGradient id="l-tint" gradientUnits="userSpaceOnUse" cx="520" cy="138" r="62"><stop offset="0" stop-color="#dcdef6" stop-opacity=".6"/><stop offset="1" stop-color="#dcdef6" stop-opacity="0"/></radialGradient>',
  ],
  ring: { x: 572.3, y: 152.5, r: 82, stroke: 'l-ring' },
  facets: [
    facet('l-right', '575.5,56.5 614,153.5 600,168 582,117 576,80'),
    facet('l-right-in', '577,84 584,92 612,150 590,130 582,117'),
    facet('l-right-low', '587,126 612,150 614,153.5 600,168 593,143'),
    facet('l-main', '576,80 560,93 551,114 555,131 578,116'),
    facet('l-main-side', '576,80 571,96 564,124 578,116 582,117'),
    facet('l-cap', '575.5,56.5 576,80 560,92.5'),
    facet('l-left', '529,160 550.5,113 555,131 543,166'),
    facet('l-front', '578,116 582,117 580.5,186 574.5,199 543,166 557,131'),
    facet('#ffffff26', '560,131 575,121 577,150 562,163 550,156'),
    facet('#ffffff2e', '562,163 577,150 576,190 573,197 556,180'),
    facet('l-front-right', '582,117 593,143 600,168 580.5,185'),
    facet('l-low-left', '529,160 543,166 574.5,199 574,256'),
    facet('l-low-left-in', '543,166 574.5,199 574.5,246 566,222 553,200 541,178'),
    facet('l-low-right', '614,153.5 600,168 580.5,185 575.5,252'),
    facet('l-low-right-in', '600,168.5 580.5,186 578,217 589,205'),
  ],
  edges: [
    edge(0.7, '#8b80d7', '587,127 612,150'),
    edge(0.8, '#978ce6', '593,143 600,168'),
    edge(0.7, '#9b90e6', '600,170 589,205 578,217 583,226'),
    edge(0.7, '#cfc5fb', '560,140 575,152'),
    edge(1, '#e6ddfd', '576,80 560,93'),
    edge(1.2, '#f0e9ff', '580,115.5 557,131'),
    edge(1.4, '#f9f3ff', '557,131 543,166'),
    edge(1.3, '#ebe3ff', '543,166 574.5,199'),
    edge(1.3, '#f7f1ff', '529,160 543,166'),
    edge(1.2, '#cbc3fb', '600,168 580.5,185.5'),
    edge(1.4, '#e6e0fd', '614,153.5 600,168'),
    edge(1.4, '#faf7ff', '529,160 575,58'),
    edge(1.3, '#f3efff', '554,214 574,256'),
    edge(1.4, '#efe8fe', '581.3,117 579.8,186'),
    edge(1.5, '#f9f3ff', '576,80 581.3,117'),
    edge(2, '#faf5ff', '579.8,186 575,253'),
  ],
  land: [
    masked('l-mist-far', facet('l-far', '640,200 692,132 712,118 734,112 745,104 764,95 806,74 850,104 906,86 990,140 1080,104 1200,150 1400,112 1700,150 2000,120 2000,276 640,276')),
    masked('l-mist-mid', facet('l-mid', '600,240 664,188 700,176 716,164 735,154 752,160 764,163 800,176 850,140 910,190 970,166 1060,208 1160,172 1300,214 1500,180 1760,220 2000,186 2000,276 600,276')),
    facet('l-hill', '-1200,276 -1200,206 -960,176 -760,216 -560,170 -380,210 -210,176 -90,226 0,218 24,216 60,234 100,250 150,276'),
    facet('l-low', '430,276 470,262 500,240 520,232 535,239 580,254 600,250 615,242 632,248 700,276'),
    facet('l-near-left', '405,276 440,262 460,256 471,250.5 484,255 498,261 513,258.5 552,276'),
    facet('l-near-right', '604,276 640,248 658,233.5 682,242.5 731,198 764,213 806,234 850,200 910,246 980,216 1070,256 1180,220 1330,258 1500,226 1760,262 2000,232 2000,276'),
    facet('l-nearest', '675,276 700,258 720,242 736,234 764,245 812,262 870,236 930,270 1000,276'),
  ],
};

const ray = (id, [x1, y1, x2, y2], color, opacities) => ({
  defs: fading(id, [x1, y1, x2, y2], color, opacities),
  line: `<path stroke="url(#${id})" d="M${x1},${y1} ${x2},${y2}"/>`,
});

const rays = {
  dark: [
    ray('d-ray-1', [623, 127, 667, 83], '#f1e9ff', [0, 0.54, 1, 0.56, 0.5, 0.35, 0.1, 0]),
    ray('d-ray-2', [467, 221, 512, 178], '#f1e9ff', [0, 0.13, 0.42, 0.9, 0.46, 1, 0.46, 0]),
  ],
  light: [
    ray('l-ray-1', [621, 131, 677, 76], '#6a5f9c', [0, 0.72, 0.8, 0.6, 0]),
    ray('l-ray-2', [464, 227, 513, 178], '#6a5f9c', [0, 0.33, 0.74, 0.8, 0]),
  ],
};

/** The brightest part of a ray. */
const glint = (x, y, length, width) =>
  `<ellipse fill="#fff" cx="${x}" cy="${y}" rx="${length / 2}" ry="${width / 2}" transform="rotate(-45 ${x} ${y})"/>`;

const ring = ({ x, y, r, stroke }, arcs) =>
  `<circle stroke="url(#${stroke})" cx="${x}" cy="${y}" r="${r}"/>${arcs
    .map((d, i) => `<path stroke="url(#${stroke.replace('ring', i ? 'arc-right' : 'arc-left')})" d="${d}"/>`)
    .join('')}`;

const crystal = (theme) =>
  `<g class="crystal">${theme.facets.join('')}<g stroke-linejoin="round" stroke-linecap="round" fill="none">${theme.edges.join('')}</g></g>`;

const scene = (name, theme, arcs, extras = '') => `
  <g class="only-${name}">
    ${theme.land.join('')}
    ${extras}
    <g fill="none" stroke-width=".9">${ring(theme.ring, arcs)}${rays[name].map((r) => r.line).join('')}</g>
    ${name === 'dark' ? glint(635.5, 114.5, 11, 1.7) + glint(499.4, 190, 3, 2.4) : ''}
    ${crystal(theme)}
  </g>`;

/** The hero picture. The land runs far past the page on both sides for wide windows. */
export const heroArt = html`
  <svg class="hero-art" width="764" height="230" viewBox="0 46 764 230" aria-hidden="true" focusable="false">
    <defs>${raw([...dark.defs, ...light.defs, ...rays.dark.map((r) => r.defs), ...rays.light.map((r) => r.defs)].join(''))}</defs>
    ${raw(scene('dark', dark, ['M489.5,97Q462,132 471.5,172', 'M657.5,127Q665.5,160 653,192'], '<circle cx="572" cy="165" r="150" fill="url(#d-glow)"/>'))}
    ${raw(scene('light', light, ['M476,129Q467,156 476,182', 'M659.5,120Q675,160 653,200'], '<circle cx="520" cy="138" r="62" fill="url(#l-tint)"/>'))}
  </svg>`;

/** The logo. Its colors come from the stylesheet, which knows the theme. */
export const logo = html`
  <svg class="logo" width="15" height="30" viewBox="0 0 15 30" aria-hidden="true" focusable="false">
    <path class="logo-left" d="M7.5 0V30L0 15Z"/>
    <path class="logo-right" d="M7.5 0V30L15 15Z"/>
    <path class="logo-star-left" d="M7.5 7.4V22.6Q6.9 15.7 3.2 15 6.9 14.3 7.5 7.4Z"/>
    <path class="logo-star-right" d="M7.5 7.4V22.6Q8.1 15.7 11.8 15 8.1 14.3 7.5 7.4Z"/>
  </svg>`;
