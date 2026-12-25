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
const LEFT = 12; // empty columns on both sides of the text
const WIDTH = COLS * CELL_W;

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

  const addLine = (list, indent = 0) => {
    list.forEach(({ ch, type }, i) => {
      letters.push({ ch, type, x: (LEFT + indent + i + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
    });
    row++;
  };

  for (const source of TEXT.split("\n")) {
    if (source === "") {
      row += 0.8;
    } else if (source.startsWith("# ")) {
      // title letters are twice as big: two columns wide, two rows high
      [...source.slice(2)].forEach((ch, i) => {
        letters.push({ ch, type: "title", x: (LEFT + i * 2 + 1) * CELL_W, y: (row + 1.4) * CELL_H });
      });
      row += 2;
    } else if (source.startsWith("## ")) {
      addLine([...source.slice(3)].map((ch) => ({ ch, type: "heading" })));
    } else if (source.startsWith("- ")) {
      letters.push({ ch: "-", type: "heading", x: (LEFT + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
      wrap(parse(source.slice(2)), COLS - 2 * LEFT - 2).forEach((part) => addLine(part, 2));
    } else {
      wrap(parse(source), COLS - 2 * LEFT).forEach((part) => addLine(part));
    }
  }
  return { letters: letters.filter(({ ch }) => ch !== " "), rows: Math.ceil(row + 1.5) };
}

function drawText(letters) {
  return letters
    .map(({ ch, type, x, y }) => {
      const name = type && ` class="${type}"`;
      return `<text${name} x="${x}" y="${y.toFixed(1)}">${escape(ch)}</text>`;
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
</style>
<rect width="100%" height="100%" rx="6" fill="#0d1117"/>
<g class="letters">
${drawText(letters)}
</g>
</svg>
`;

const here = (name) => new URL(name, import.meta.url);
writeFileSync(here("banner.svg"), svg);
