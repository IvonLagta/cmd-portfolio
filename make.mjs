// Draws banner.svg from the profile text.
// Letters fall in from the right, one after another along their own row,
// and both side strips keep changing.
// Run: bun make.mjs (or node make.mjs)

import { writeFileSync } from "node:fs";

const TEXT = `# Hi, I'm Ivan

I'm looking for my first tech job in Ireland, in **QA and software testing** or **junior frontend development**. I studied in Dublin from 2022 to 2025, and I'll relocate from Genoa, Italy, for the job.

I like using an app in ways nobody expects and finding what breaks. In a team project I found three faults in my own login form and fixed them in the code.

- Completed the GoIT Fullstack bootcamp (about 970 hours, Nov 2025 – Jun 2026)
- Raised a team project's Google PageSpeed Insights performance score from about 47 to 97–99
- Use AI tools daily, including Claude Code and Codex
- Learning Unreal Engine 5 and C++ on the side
- Ukrainian and Russian (native), English (B2)

## Tech stack
HTML5, CSS3, JavaScript, TypeScript, React, Next.js, Zustand, TanStack Query, Node.js, MongoDB, Vite, Git, Vercel`;

const CELL_W = 9;
const CELL_H = 21;
const COLS = 94;
const SIDE = 10; // how many letters wide each side strip is
const LEFT = SIDE + 2;
const WIDTH = COLS * CELL_W;

// The letters fall to the left, so that is where gravity points
const GRAVITY = 1700; // pixels per second, every second
const START = WIDTH + 100; // where they start, just outside the picture
const NEXT_LETTER = 0.05; // seconds between two letters of a row
const PIECE = 24; // a row is finished in pieces this many letters long
const NEXT_ROW = 0.17; // seconds between two rows, uneven so the rows don't march in step

const SYMBOLS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|-+*=<>{}[]()#%&$@?!;:^~_";
const FRAMES = 8;
const HOLD = [0.25, 0.35, 0.45, 0.6, 0.8]; // seconds a letter stays before it changes

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const escape = (ch) => ch.replace("&", "&amp;").replace("<", "&lt;");

// ** switches bold on and off, like in Markdown
function parse(source) {
  return source
    .split("**")
    .flatMap((part, i) => [...part].map((ch) => ({ ch, type: i % 2 ? "bold" : "" })));
}

function wrap(letters, width) {
  const lines = [];
  while (letters.length > width) {
    let cut = width;
    while (letters[cut].ch !== " ") cut--;
    lines.push(letters.slice(0, cut));
    letters = letters.slice(cut + 1);
  }
  return [...lines, letters];
}

// Works out where every letter ends up
function layout() {
  const letters = [];
  let row = 1;
  let line = 0;

  const addLine = (list, indent = 0) => {
    list.forEach(({ ch, type }, i) => {
      const column = indent + i;
      letters.push({ ch, type, line, column, x: (LEFT + column + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
    });
    row++;
    line++;
  };

  for (const source of TEXT.split("\n")) {
    if (source === "") {
      row++;
    } else if (source.startsWith("# ")) {
      // title letters are twice as big: two columns wide, two rows high
      [...source.slice(2)].forEach((ch, i) => {
        const column = i * 2;
        letters.push({ ch, type: "title", line, column, x: (LEFT + column + 1) * CELL_W, y: (row + 1.4) * CELL_H });
      });
      row += 2;
      line++;
    } else if (source.startsWith("## ")) {
      addLine([...source.slice(3)].map((ch) => ({ ch, type: "heading" })));
    } else if (source.startsWith("- ")) {
      letters.push({ ch: "-", type: "heading", line, column: 0, x: (LEFT + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
      wrap(parse(source.slice(2)), COLS - 2 * LEFT - 2).forEach((part) => addLine(part, 2));
    } else {
      wrap(parse(source), COLS - 2 * LEFT).forEach((part) => addLine(part));
    }
  }
  return { letters: letters.filter(({ ch }) => ch !== " "), rows: row + 1 };
}

// A piece of a row as one normal text. It is stretched to fill its cells exactly,
// because every computer has a slightly different monospace font.
function drawPiece(type, list) {
  const size = type === "title" ? 2 : 1;
  const chars = [];
  for (const { ch, column } of list) chars[(column - list[0].column) / size] = escape(ch);
  const text = Array.from(chars, (ch) => ch ?? " ").join("");
  const width = chars.length * size * CELL_W;
  const left = list[0].x - (size * CELL_W) / 2;
  return `<text class="${type}" x="${left}" y="${list[0].y.toFixed(1)}" textLength="${width}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${text}</text>`;
}

// To move on its own, a letter has to be its own element, and drawing hundreds of
// those is slow. So once a piece of a row has landed, one normal text replaces it.
function drawText(letters) {
  const pieces = Object.groupBy(letters, ({ line, column }) => `${line}/${Math.floor(column / PIECE)}`);

  return Object.values(pieces)
    .map((piece) => {
      let landed = 0;
      const flying = piece.map(({ ch, type, line, column, x, y }) => {
        const distance = START - x;
        const time = Math.sqrt((2 * distance) / GRAVITY);
        const delay = 0.2 + line * NEXT_ROW + column * NEXT_LETTER;
        landed = Math.max(landed, delay + time);
        return `<text class="${type}" x="${x}" y="${y.toFixed(1)}" style="--d:${distance}px;animation-duration:${time.toFixed(3)}s;animation-delay:${delay.toFixed(2)}s">${escape(ch)}</text>`;
      });
      const still = Object.entries(Object.groupBy(piece, ({ type }) => type)).map(([type, list]) => drawPiece(type, list));
      const swapAt = `style="animation-delay:${(landed + 0.02).toFixed(2)}s"`;
      return `<g class="flying" ${swapAt}>\n${flying.join("\n")}\n</g>\n<g class="landed" ${swapAt}>${still.join("")}</g>`;
    })
    .join("\n");
}

// SVG images can't run scripts, so every strip layer is a small flipbook.
// The layers turn their pages at different speeds, which hides the pattern.
function drawStrips(rows) {
  const layers = HOLD.map((hold) => ({ hold, cells: [] }));

  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < SIDE; i++) {
      for (const col of [i, COLS - 1 - i]) {
        if (Math.random() < i / SIDE) continue; // fewer letters closer to the text
        pick(layers).cells.push({ x: (col + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
      }
    }
  }

  return layers
    .map(({ hold, cells }) => {
      const frames = Array.from({ length: FRAMES }, (_, n) => {
        const shades = { dim: [], mid: [], lit: [] };
        cells.forEach((cell) => shades[pick(["dim", "dim", "dim", "mid", "mid", "lit"])].push(cell));
        const texts = Object.entries(shades)
          .filter(([, list]) => list.length)
          .map(([shade, list]) => {
            const xs = list.map(({ x }) => x).join(" ");
            const ys = list.map(({ y }) => y).join(" ");
            const chars = list.map(() => escape(pick(SYMBOLS))).join("");
            return `<text class="${shade}" x="${xs}" y="${ys}">${chars}</text>`;
          });
        return `<g class="frame" style="animation-duration:${(hold * FRAMES).toFixed(2)}s;animation-delay:${(-hold * n).toFixed(2)}s">${texts.join("")}</g>`;
      });
      return `<g>\n${frames.join("\n")}\n</g>`;
    })
    .join("\n");
}

const { letters, rows } = layout();
const height = rows * CELL_H;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}">
<style>
text { font: 15px "Cascadia Mono", Consolas, Menlo, "DejaVu Sans Mono", monospace; text-anchor: middle; fill: #c9d1d9 }
.title { font-size: 30px; font-weight: 700; fill: #fff }
.heading { font-weight: 700; fill: #3fb950 }
.bold { font-weight: 700; fill: #fff }
.dim { fill: #1d4429 }
.mid { fill: #2a7d3e }
.lit { fill: #56d364 }
.flying { animation: hide 0s forwards }
.landed { animation: show 0s backwards }
.landed text { text-anchor: start }
.flying text { stroke: #0d1117; stroke-width: 0; paint-order: stroke; animation: fall 1s cubic-bezier(.33, 0, .67, .33) backwards }
.frame { opacity: 0; animation: flip 2s step-end infinite }
@keyframes fall {
  from { transform: translateX(var(--d)) }
  from, 85% { fill: #7ee787 }
  from, 97% { stroke-width: 9px }
}
@keyframes hide { to { opacity: 0 } }
@keyframes show { from { opacity: 0 } }
@keyframes flip {
  from { opacity: 1 }
  ${100 / FRAMES}% { opacity: 0 }
}
</style>
<rect width="100%" height="100%" rx="6" fill="#0d1117"/>
${drawStrips(rows)}
<g class="letters">
${drawText(letters)}
</g>
</svg>
`;

const here = (name) => new URL(name, import.meta.url);
writeFileSync(here("banner.svg"), svg);
