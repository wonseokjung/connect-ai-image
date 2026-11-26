// Renders the CONNECT AI LAB 20x20 pixel 도화서 화원 (Joseon court painter), the mascot of the AI Image Employee.
// 4 moods (greet, draw, check, done): animated GIF + PNG icons, 1080x72 chat nameplates, and painter.json
// in the CONNECT AI HQ PixelCrew format. The mascot is for chat only: it is never put inside a user's picture.
// Run: node scripts/render-painter.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'skill', 'assets', 'painter');

const PAL = {
  O: '#1c120a', // ink-brown outline
  D: '#8a5a24', // robe shade
  M: '#c8873a', // ochre-gold painter robe
  L: '#e8b46a', // robe highlight
  H: '#fff4dc', // specular
  Y: '#f6d575', // champagne gold
  y: '#d6892a', // CONNECT AI gold
  R: '#d9482f', // vermilion (seal, red paint)
  r: '#f2836b', // light vermilion
  B: '#3b78c9', // blue paint (석청)
  G: '#5b9e58', // green paint (석록)
  C: '#ff9b8a', // cheek blush
  E: '#0f172a', // eyes, ink
  W: '#fffaf0', // hanji paper / collar
  w: '#d8cbb4', // paper shade
  f: '#ffe87c', // gold sparkle
  K: '#181a24', // black gat
  k: '#525b76', // gat highlight
  P: '#ffd9bc', // skin
  p: '#f0b892', // skin shade
  bg: '#1a140e', // warm dark backdrop
  pat: '#261d14', // lattice lines
};

// the painter's body (no props), 20x20. Columns 16-19 are left free for the brush, paper and frame.
const BODY = [
  '....................',
  '....................',
  '.......kkkkkk.......',
  '......OKkKKKKO......',
  '......OKKKKKKO......',
  '...kkkKKKKKKKKkkk...',
  '..OKkKKKKKKKKKKKkO..',
  '...OOOOPPPPPPOOOO...',
  '.....OOPPPPPPOO.....',
  '.....OPPEPPPEPO.....',
  '.....OPPEPPPEPO.....',
  '....OYPCPPPPCPYO....',
  '....OOMMWWWWMDO.....',
  '...OLLMMLWWMMMDO....',
  '...OLMMYWWWWYMDO....',
  '...OMMMDDDDDDMDO....',
  '....OODDDDDDDOO.....',
  '.....OO.....OO......',
  '....................',
  '....................',
];
const BLINK = {9: '.....OPPPPPPPPO.....', 10: '.....OPEEPPEEPO.....'};

// props: [row, col, chars] drawn over the body
const PAPER = [[8, 16, 'wWWw'], [9, 16, 'WWWW'], [10, 16, 'WWWW'], [11, 16, 'WWWW'], [12, 16, 'wwww']];
const PROPS = {
  greet: [
    [[7, 18, 'f'], [8, 17, 'E'], [9, 17, 'Y'], [10, 17, 'K'], [11, 16, 'OK'], [12, 17, 'K']],
    [[7, 18, '.'], [8, 17, 'E'], [9, 17, 'Y'], [10, 17, 'K'], [11, 16, 'OK'], [12, 17, 'K']],
    [[6, 18, 'f'], [8, 17, 'E'], [9, 17, 'Y'], [10, 17, 'K'], [11, 16, 'OK'], [12, 17, 'K']],
    [[8, 17, 'E'], [9, 17, 'Y'], [10, 17, 'K'], [11, 16, 'OK'], [12, 17, 'K']],
  ],
  draw: [
    [...PAPER, [7, 19, 'E'], [6, 19, 'Y']],
    [...PAPER, [10, 17, 'R'], [9, 18, 'E'], [8, 19, 'Y']],
    [...PAPER, [10, 17, 'RR'], [9, 18, 'B'], [10, 19, 'E'], [9, 19, 'Y']],
    [...PAPER, [10, 17, 'RR'], [9, 18, 'BB'], [11, 17, 'GGG'], [7, 18, 'f']],
  ],
  check: [
    [...PAPER, [9, 17, 'BG'], [10, 17, 'RG'], [8, 15, 'YY'], [9, 15, 'Y'], [10, 15, 'YY']],
    [...PAPER, [9, 17, 'BG'], [10, 17, 'RG'], [8, 16, 'YY'], [9, 16, 'Y'], [9, 18, 'Y'], [10, 16, 'YY']],
    [...PAPER, [9, 17, 'BG'], [10, 17, 'RG'], [8, 17, 'YY'], [9, 17, 'Y'], [9, 19, 'Y'], [10, 17, 'YY']],
    [...PAPER, [9, 17, 'BG'], [10, 17, 'RG'], [7, 19, 'G'], [8, 18, 'G'], [6, 19, 'f']],
  ],
  done: [
    [[7, 16, 'yyyy'], [8, 16, 'yBBy'], [9, 16, 'yGGy'], [10, 16, 'yGRy'], [11, 16, 'yyyy'], [12, 18, 'R']],
    [[7, 16, 'yyyy'], [8, 16, 'yBBy'], [9, 16, 'yGGy'], [10, 16, 'yGRy'], [11, 16, 'yyyy'], [12, 18, 'R'], [6, 19, 'f']],
    [[7, 16, 'yyyy'], [8, 16, 'yBBy'], [9, 16, 'yGGy'], [10, 16, 'yGRy'], [11, 16, 'yyyy'], [12, 18, 'r'], [5, 18, 'f']],
    [[7, 16, 'yyyy'], [8, 16, 'yBBy'], [9, 16, 'yGGy'], [10, 16, 'yGRy'], [11, 16, 'yyyy'], [12, 18, 'R']],
  ],
};

function frame(props, {shift = 0, blink = false} = {}) {
  // the body sits one column left of centre so the brush, paper and frame fit inside the rounded square
  const g = BODY.map((row, i) => (blink && BLINK[i]) || row).map((r) => (r.slice(1) + '.').split(''));
  for (const [row, col, s] of props) for (let i = 0; i < s.length; i++) if (g[row] && col - 1 + i < 20) g[row][col - 1 + i] = s[i];
  let rows = g.map((r) => r.join(''));
  if (shift < 0) rows = [...rows.slice(-shift), ...Array(-shift).fill('.'.repeat(20))];
  return rows;
}

const ANIM_FRAMES = Object.fromEntries(Object.entries(PROPS).map(([mood, fr]) => [mood, {
  delays: mood === 'draw' ? [380, 380, 380, 520] : [520, 420, 520, 200],
  grids: fr.map((p, i) => frame(p, {shift: mood === 'greet' && i === 1 ? -1 : 0, blink: i === 3 && mood !== 'draw'})),
}]));

const CHAT_META = {
  greet: { tag: '도화서 화원', sub: '인사 · 대기 중', accent: '#e8b46a' },
  draw:  { tag: '도화서 화원', sub: '그림 그리는 중', accent: '#f6d575' },
  check: { tag: '도화서 화원', sub: '크기 확인 · 검수 중', accent: '#5b9e58' },
  done:  { tag: '도화서 화원', sub: '그림 완성 印', accent: '#d9482f' },
};

function buildSpriteInner(grid, pal, scale = 3, ox = 0, oy = 0) {
  const S = 20;
  const W = S * scale;
  const rects = [];
  rects.push(`<rect x="${ox}" y="${oy}" width="${W}" height="${W}" fill="${pal.bg}"/>`);
  for (const x of [3, 9, 15]) {
    rects.push(`<rect x="${ox + x * scale}" y="${oy}" width="${scale}" height="${W}" fill="${pal.pat}"/>`);
  }
  for (const y of [3, 9, 15]) {
    rects.push(`<rect x="${ox}" y="${oy + y * scale}" width="${W}" height="${scale}" fill="${pal.pat}"/>`);
  }
  for (let y = 0; y < S; y++) {
    const row = grid[y] || '';
    for (let x = 0; x < S; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      const fill = pal[ch];
      if (!fill) continue;
      rects.push(`<rect x="${ox + x * scale}" y="${oy + y * scale}" width="${scale}" height="${scale}" fill="${fill}"/>`);
    }
  }
  return rects.join('');
}

function buildSquareSvg(grid, pal, scale = 5) {
  const W = 20 * scale;
  const r = Math.round(3.5 * scale);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}" shape-rendering="crispEdges">`,
    `<defs><clipPath id="c"><rect x="0" y="0" width="${W}" height="${W}" rx="${r}" ry="${r}"/></clipPath></defs>`,
    `<g clip-path="url(#c)">${buildSpriteInner(grid, pal, scale, 0, 0)}</g>`,
    `<rect x="1" y="1" width="${W - 2}" height="${W - 2}" rx="${r - 1}" ry="${r - 1}" fill="none" stroke="#D6892A" stroke-opacity="0.38" stroke-width="2"/>`,
    `</svg>`,
  ].join('');
}

// Ultra-compact wide transparent strip (1080x72, exact 3x integer pixel scale = 60x60 avatar)
// Even when Antigravity/IDE chats stretch Markdown images to 100% width, it stays tiny & crisp (~45px tall)!
function buildChatStripSvg(mood, grid, pal, frameIdx = 0) {
  const CW = 1080;
  const CH = 72;
  const sInt = 3; // exact integer 3x scale of 20x20 = 60x60 razor-sharp pixel art
  const avSize = 60;
  const pad = 6;
  const pillW = 246;
  const pillH = 68;
  const meta = CHAT_META[mood] || CHAT_META.greet;
  const dotOp = frameIdx % 2 === 0 ? '1' : '0.45';
  const subDots = mood === 'draw' || mood === 'check'
    ? ['', '.', '..', '...'][frameIdx % 4]
    : '';
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">`,
    `<defs><clipPath id="av"><rect x="${pad}" y="${pad}" width="${avSize}" height="${avSize}" rx="11" ry="11"/></clipPath></defs>`,
    `<rect x="1" y="2" width="${pillW}" height="${pillH}" rx="15" ry="15" fill="#16110c" stroke="#D6892A" stroke-opacity="0.58" stroke-width="1.5"/>`,
    `<g clip-path="url(#av)" shape-rendering="crispEdges">${buildSpriteInner(grid, pal, sInt, pad, pad)}</g>`,
    `<rect x="${pad}" y="${pad}" width="${avSize}" height="${avSize}" rx="11" ry="11" fill="none" stroke="#D6892A" stroke-opacity="0.45" stroke-width="1.2"/>`,
    `<circle cx="81" cy="27" r="4" fill="${meta.accent}" fill-opacity="${dotOp}"/>`,
    `<text x="92" y="32" font-family="Apple SD Gothic Neo, Pretendard, Noto Sans KR, sans-serif" font-size="16" font-weight="700" fill="#f7f2e8">${meta.tag}</text>`,
    `<text x="77" y="53" font-family="Apple SD Gothic Neo, Pretendard, Noto Sans KR, sans-serif" font-size="12.5" font-weight="500" fill="#D6892A">${meta.sub}${subDots}</text>`,
    `</svg>`,
  ].join('');
}

async function writeAnimatedGif(svgs, width, height, delays, outPath) {
  const rawFrames = [];
  for (const svg of svgs) {
    const buf = await sharp(Buffer.from(svg))
      .ensureAlpha()
      .raw()
      .toBuffer();
    rawFrames.push(buf);
  }
  const stacked = Buffer.concat(rawFrames);
  await sharp(stacked, {
    raw: {
      width,
      height: height * rawFrames.length,
      channels: 4,
      pages: rawFrames.length,
      pageHeight: height,
    },
  })
    .gif({
      delay: delays,
      loop: 0,
      effort: 7,
      dither: 0,
    })
    .toFile(outPath);
}

async function main() {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  const hqExport = {id: 'image_painter', name: '도화서 화원 (AI 이미지 직원)', pattern: 'changho', size: 20, pal: PAL, frames: {}};
  for (const [mood, cfg] of Object.entries(ANIM_FRAMES)) {
    for (const g of cfg.grids) if (g.length !== 20 || g.some((r) => r.length !== 20)) throw new Error(mood + ': grid is not 20x20');
    hqExport.frames[mood] = cfg.grids[0];
    const sq = cfg.grids.map((g) => buildSquareSvg(g, PAL, 5));
    await sharp(Buffer.from(sq[0])).png({compressionLevel: 9, palette: true}).toFile(path.join(OUT_DIR, `${mood}.png`));
    await writeAnimatedGif(sq, 100, 100, cfg.delays, path.join(OUT_DIR, `${mood}.gif`));
    const strips = cfg.grids.map((g, i) => buildChatStripSvg(mood, g, PAL, i));
    await sharp(Buffer.from(strips[0])).png({compressionLevel: 9}).toFile(path.join(OUT_DIR, `chat-${mood}.png`));
    await writeAnimatedGif(strips, 1080, 72, cfg.delays, path.join(OUT_DIR, `chat-${mood}.gif`));
    console.log(`${mood.padEnd(6)} ok`);
  }
  fs.writeFileSync(path.join(OUT_DIR, 'painter.json'), JSON.stringify(hqExport, null, 2) + '\n');
}

main().catch((e) => { console.error(e); process.exit(1); });
