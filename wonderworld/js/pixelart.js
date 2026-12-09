// Procedural pixel art: everything here is drawn on a <canvas> from small
// hand-authored pixel grids and exported as data URLs, so the whole game
// needs zero external image/font assets and works fully offline.

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function rngFromSeed(seed) {
  let s = hashSeed(String(seed)) || 1;
  return function () {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    s = s >>> 0;
    return (s % 100000) / 100000;
  };
}

const cache = new Map();

function gridToCanvas(grid, palette, pixelSize = 6) {
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * pixelSize;
  canvas.height = h * pixelSize;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
    }
  }
  return canvas;
}

export function gridToDataURL(grid, palette, pixelSize, cacheKey) {
  const key = cacheKey || JSON.stringify([grid, palette, pixelSize]);
  if (cache.has(key)) return cache.get(key);
  const url = gridToCanvas(grid, palette, pixelSize).toDataURL('image/png');
  cache.set(key, url);
  return url;
}

// ---- Corner motifs, one per frame theme (8x8) ----
export const MOTIFS = {
  plant: [
    '...AA...',
    '..ABBA..',
    '.ABBCBA.',
    'ABBBCBBA',
    'ABBCBBBA',
    '.ABBBA..',
    '..ABA...',
    '...A....'
  ],
  clouds: [
    '........',
    '..AAAA..',
    '.ABBBBA.',
    'AABBBBAA',
    'ABBBBBBA',
    '.AAAAAA.',
    '........',
    '........'
  ],
  candy: [
    '..AAAA..',
    '.ABBBBA.',
    'ABBCBBBA',
    'ABCBCBBA',
    'ABBCBBBA',
    '.ABBBBA.',
    '..AAAA..',
    '...DD...'
  ],
  sunshine: [
    '.D.AA.D.',
    'D.ABBA.D',
    '.ABBBBA.',
    'AABBBBAA',
    'AABBBBAA',
    '.ABBBBA.',
    'D.ABBA.D',
    '.D.AA.D.'
  ],
  fire: [
    '...A....',
    '..ABA...',
    '.ABCBA..',
    'ABCDCBA.',
    'ABCDCBA.',
    '.ABCBA..',
    '..ABA...',
    '...A....'
  ],
  moon: [
    '..ABB...',
    '.ABBBB..',
    'ABBBBB..',
    'ABBBBB..',
    'ABBBBB..',
    '.ABBBB..',
    '..ABB.D.',
    '.....D..'
  ],
  lake: [
    '........',
    '........',
    '.A.A.A..',
    'AABAABAA',
    'BBABBAB.',
    '.A.A.A..',
    '........',
    '........'
  ],
  flower: [
    '..A.A...',
    '.ABABA..',
    'A.BCB.A.',
    'ABBCBBA.',
    'A.BCB.A.',
    '.ABABA..',
    '..A.A...',
    '........'
  ],
  fallleaves: [
    '...A....',
    '..ABA...',
    '.ABCBA..',
    'ABBCBBA.',
    '.ABCBA..',
    '..ABAB..',
    '...A.A..',
    '.......A'
  ],
  mountain: [
    '........',
    '...A....',
    '..ABA...',
    '.ABCBA..',
    'ABBCBBA.',
    'ABBBBBA.',
    'AAAAAAAA',
    '........'
  ],
  tree: [
    '..ABA...',
    '.ABCBA..',
    'ABBCBBA.',
    '.ABCBA..',
    '...A....',
    '..AAA...',
    '..AAA...',
    '.AAAAA..'
  ]
};

export function motifDataURL(themeId, theme, pixelSize = 6) {
  const grid = MOTIFS[themeId] || MOTIFS.plant;
  const palette = { A: theme.dark, B: theme.base, C: theme.light, D: theme.accent };
  return gridToDataURL(grid, palette, pixelSize, `motif-${themeId}-${pixelSize}`);
}

// ---- Small UI icons ----
export function coinIconDataURL(pixelSize = 4) {
  const grid = [
    '..AAAA..',
    '.ABBBBA.',
    'ABBCBBBA',
    'ABCBCBBA',
    'ABBCBBBA',
    'ABBBBBBA',
    '.ABBBBA.',
    '..AAAA..'
  ];
  const palette = { A: '#8a5a00', B: '#ffd23f', C: '#fff4c2' };
  return gridToDataURL(grid, palette, pixelSize, `coin-${pixelSize}`);
}

export function energyIconDataURL(pixelSize = 4) {
  const grid = [
    '...AA...',
    '..ABB...',
    '.ABB....',
    'ABBBBAA.',
    '.AABBBA.',
    '....ABA.',
    '...ABA..',
    '..ABA...'
  ];
  const palette = { A: '#8f6a00', B: '#ffe766' };
  return gridToDataURL(grid, palette, pixelSize, `energy-${pixelSize}`);
}

export function trashIconDataURL(pixelSize = 4) {
  const grid = [
    '.AAAAAA.',
    'AABBBBAA',
    '.AAAAAA.',
    '.ABBBBA.',
    '.ABCBCA.',
    '.ABCBCA.',
    '.ABCBCA.',
    '.AAAAAA.'
  ];
  const palette = { A: '#4b505c', B: '#aab0bd', C: '#e3e6ea' };
  return gridToDataURL(grid, palette, pixelSize, `trash-${pixelSize}`);
}

export function surveyIconDataURL(pixelSize = 4) {
  const grid = [
    '.AAAAA..',
    'A.....A.',
    'A.....A.',
    '....AA..',
    '...AA...',
    '........',
    '...AA...',
    '...AA...'
  ];
  const palette = { A: '#3b82c4' };
  return gridToDataURL(grid, palette, pixelSize, `survey-${pixelSize}`);
}

// ---- Card back (face-down booster card) ----
export function cardBackDataURL(theme, w = 60, h = 84) {
  const key = `cardback-${theme.id}-${w}x${h}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = theme.dark;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = theme.base;
  ctx.fillRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = theme.light;
  for (let y = 4; y < h - 4; y += 8) {
    for (let x = 4; x < w - 4; x += 8) {
      if ((x + y) % 16 === 4) ctx.fillRect(x, y, 4, 4);
    }
  }
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', w / 2, h / 2 + 2);
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

// ---- Booster pack icon (little chest/box) ----
export function packIconDataURL(theme, pixelSize = 8) {
  const grid = [
    '.AAAAAA.',
    'ABBBBBBA',
    'ABBCCBBA',
    'AAAAAAAA',
    'ABBBBBBA',
    'ABBDDBBA',
    'ABBBBBBA',
    'AAAAAAAA'
  ];
  const palette = { A: theme.dark, B: theme.base, C: theme.light, D: theme.accent };
  return gridToDataURL(grid, palette, pixelSize, `pack-${theme.id}-${pixelSize}`);
}

// ---- Player avatar bust, deterministic from seed ----
const SKIN_TONES = ['#f4c9a1', '#e0a878', '#c17f52', '#8d5524', '#ffdbb0'];
const HAIR_COLORS = ['#3b2314', '#000000', '#7a3b12', '#caa33b', '#b5651d', '#5b3a29', '#d14b4b'];
const SHIRT_COLORS = ['#3b82c4', '#e6452e', '#3fae49', '#ffd23f', '#ef6fa7', '#8a5a34', '#2bb3a3'];

export function playerAvatarDataURL(seed, pixelSize = 8) {
  const rng = rngFromSeed(seed);
  const skin = SKIN_TONES[Math.floor(rng() * SKIN_TONES.length)];
  const hair = HAIR_COLORS[Math.floor(rng() * HAIR_COLORS.length)];
  const shirt = SHIRT_COLORS[Math.floor(rng() * SHIRT_COLORS.length)];
  const grid = [
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '.SSESES.',
    '.SSSSSS.',
    '..SSSS..',
    '.TTTTTT.',
    'TTTTTTTT'
  ];
  const palette = { H: hair, S: skin, E: '#2b2b38', T: shirt };
  return gridToDataURL(grid, palette, pixelSize, `avatar-${seed}-${pixelSize}`);
}

// ---- Location placeholder art (when no photo uploaded) ----
const LOCATION_PALETTES = [
  { sky: '#bfe3ff', hill: '#3fae49', hill2: '#2f8c38', sun: '#ffd23f' },
  { sky: '#ffd9b0', hill: '#e8792b', hill2: '#9c4a12', sun: '#fff4c2' },
  { sky: '#c9f6fb', hill: '#3b82c4', hill2: '#1c4a73', sun: '#ffffff' },
  { sky: '#2b2b38', hill: '#4b505c', hill2: '#0d0d14', sun: '#f1f1fb' },
  { sky: '#ffe0f0', hill: '#ef6fa7', hill2: '#a6346d', sun: '#fff0f7' }
];

export function locationPlaceholderDataURL(seed, w = 320, h = 180) {
  const key = `locplace-${seed}-${w}x${h}`;
  if (cache.has(key)) return cache.get(key);
  const rng = rngFromSeed(seed);
  const pal = LOCATION_PALETTES[Math.floor(rng() * LOCATION_PALETTES.length)];
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = pal.sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pal.sun;
  const sunSize = Math.floor(w * 0.1);
  ctx.fillRect(w * 0.75, h * 0.12, sunSize, sunSize);
  ctx.fillStyle = pal.hill2;
  const px = Math.max(6, Math.floor(w / 40));
  for (let x = 0; x < w; x += px) {
    const amp = Math.sin((x / w) * Math.PI * 2 + rng() * 3) * h * 0.08;
    const top = h * 0.62 + amp;
    ctx.fillRect(x, Math.floor(top / px) * px, px, h - Math.floor(top / px) * px);
  }
  ctx.fillStyle = pal.hill;
  for (let x = 0; x < w; x += px) {
    const amp = Math.sin((x / w) * Math.PI * 3 + 1.5 + rng() * 2) * h * 0.06;
    const top = h * 0.75 + amp;
    ctx.fillRect(x, Math.floor(top / px) * px, px, h - Math.floor(top / px) * px);
  }
  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

export function sparkleBurstDataURL(pixelSize = 4) {
  const grid = [
    '...A....',
    '...A....',
    '.A.A.A..',
    '..AAA...',
    'AAAAAAA.',
    '..AAA...',
    '.A.A.A..',
    '...A....'
  ];
  const palette = { A: '#fff4c2' };
  return gridToDataURL(grid, palette, pixelSize, `sparkle-${pixelSize}`);
}
