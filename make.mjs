// Draws banner.svg from the profile text.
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

const SYMBOLS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|-+*=<>{}[]()#%&$@?!;:^~_";
const FRAMES = 8;
const HOLD = [0.25, 0.35, 0.45, 0.6, 0.8]; // seconds a letter stays before it changes

const random = (min, max) => min + Math.random() * (max - min);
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
  let row = 1.5;
  let line = 0;

  const addLine = (list, indent = 0) => {
    list.forEach(({ ch, type }, i) => {
      letters.push({ ch, type, line, x: (LEFT + indent + i + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
    });
    row++;
    line++;
  };

  for (const source of TEXT.split("\n")) {
    if (source === "") {
      row += 0.8;
    } else if (source.startsWith("# ")) {
      // title letters are twice as big: two columns wide, two rows high
      [...source.slice(2)].forEach((ch, i) => {
        letters.push({ ch, type: "title", line, x: (LEFT + i * 2 + 1) * CELL_W, y: (row + 1.4) * CELL_H });
      });
      row += 2;
      line++;
    } else if (source.startsWith("## ")) {
      addLine([...source.slice(3)].map((ch) => ({ ch, type: "heading" })));
    } else if (source.startsWith("- ")) {
      letters.push({ ch: "-", type: "heading", line, x: (LEFT + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
      wrap(parse(source.slice(2)), COLS - 2 * LEFT - 2).forEach((part) => addLine(part, 2));
    } else {
      wrap(parse(source), COLS - 2 * LEFT).forEach((part) => addLine(part));
    }
  }
  return { letters: letters.filter(({ ch }) => ch !== " "), rows: Math.ceil(row + 1.5) };
}

function drawText(letters) {
  return letters
    .map(({ ch, type, line, x, y }) => {
      const distance = Math.round(random(COLS - SIDE, COLS + 4) * CELL_W - x);
      const time = (0.6 + distance / 900).toFixed(2);
      const delay = (0.2 + line * 0.17 + (x / WIDTH) * 0.3 + random(0, 0.6)).toFixed(2);
      const name = type && ` class="${type}"`;
      return `<text${name} x="${x}" y="${y.toFixed(1)}" style="--d:${distance}px;animation-duration:${time}s;animation-delay:${delay}s">${escape(ch)}</text>`;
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
.letters text { animation: fall 1s cubic-bezier(.3, .2, .2, 1) both }
.frame { opacity: 0; animation: flip 2s step-end infinite }
@keyframes fall {
  from { transform: translate(var(--d), calc(var(--d) * -.12)); opacity: 0; fill: #3fb950 }
  12% { opacity: 1 }
  80% { fill: #7ee787 }
}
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
