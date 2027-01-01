// Draws the pictures of my GitHub profile from text files.
// Letters fall in from the right, one after another along their own row,
// and both side strips keep changing.
// Run: bun make.mjs (or node make.mjs)

import { readFileSync, writeFileSync } from "node:fs";

// My profile from top to bottom, one text file each.
// The pictures touch each other in the README, so together they look like one.
const PAGE = [
  "banner",
  "profile/projects",
  "profile/traveltrucks",
  "profile/expense-tracker",
  "profile/artist-hub",
  "profile/handmade-jewelry",
  "profile/contact",
];

const CELL_W = 9;
const CELL_H = 21;

// Every picture is drawn twice. Phones get fewer letters in a row, so the letters stay big enough to read.
// cols: letters in a row, side: how many of them belong to a side strip, gap: empty ones next to it,
// nextRow: seconds between two rows, uneven so the rows don't march in step
const SIZES = {
  "": { cols: 94, side: 10, gap: 2, nextRow: 0.17 },
  "-phone": { cols: 42, side: 3, gap: 1, nextRow: 0.11 },
};

// The letters fall to the left, so that is where gravity points
const GRAVITY = 1700; // pixels per second, every second
const NEXT_LETTER = 0.05; // seconds between two letters of a row

const SYMBOLS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|-+*=<>{}[]()#%&$@?!;:^~_";
const FRAMES = 8;
const HOLD = [0.25, 0.35, 0.45, 0.6, 0.8]; // seconds a letter stays before it changes

// Math.random() would change every picture on every run.
// This one starts with the name of the picture, so git only shows real changes.
let seed;
const setSeed = (name) => (seed = [...name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 2147483647, 7));
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const here = (name) => new URL(name, import.meta.url);
const pick = (list) => list[Math.floor(random() * list.length)];
const escape = (ch) => ch.replace("&", "&amp;").replace("<", "&lt;");
const paint = (words, type) => [...words].map((ch) => ({ ch, type }));

// ** switches bold on and off, like in Markdown
const parse = (words) => words.split("**").flatMap((part, i) => paint(part, i % 2 ? "bold" : ""));

function wrap(letters, width) {
  const lines = [];
  while (letters.length > width) {
    let cut = width;
    while (cut > 0 && letters[cut].ch !== " ") cut--;
    if (cut === 0) cut = width; // one word longer than the row, so cut the word
    lines.push(letters.slice(0, cut));
    letters = letters.slice(letters[cut].ch === " " ? cut + 1 : cut);
  }
  return [...lines, letters];
}

// Works out where every letter ends up
function layout(text, { cols, side, gap }) {
  const left = side + gap;
  const width = cols - 2 * left;
  const letters = [];
  let row = 0;
  let line = 0;

  const addLine = (list, indent = 0) => {
    list.forEach(({ ch, type }, i) => {
      const column = indent + i;
      letters.push({ ch, type, line, column, x: (left + column + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
    });
    row++;
    line++;
  };

  for (const source of text.split("\n")) {
    if (source === "") {
      row++;
    } else if (source.startsWith("# ")) {
      // title letters are twice as big: two columns wide, two rows high
      [...source.slice(2)].forEach((ch, i) => {
        const column = i * 2;
        letters.push({ ch, type: "title", line, column, x: (left + column + 1) * CELL_W, y: (row + 1.4) * CELL_H });
      });
      row += 2;
      line++;
    } else if (source.startsWith("## ")) {
      addLine(paint(source.slice(3), "heading"));
    } else if (source.startsWith("- ")) {
      letters.push({ ch: "-", type: "heading", line, column: 0, x: (left + 0.5) * CELL_W, y: (row + 0.75) * CELL_H });
      wrap(parse(source.slice(2)), width - 2).forEach((part) => addLine(part, 2));
    } else {
      const [, words, link] = source.match(/^(.*?) ?(\[.+\])?$/);
      const lines = wrap(words.startsWith("> ") ? paint(words.slice(2), "quiet") : parse(words), width);
      if (link) {
        // a [link] sits at the right edge of the last row, or of a new row if there is no room
        const start = words ? width - link.length : 0;
        if (lines.at(-1).length > start - 1 && words) lines.push([]);
        const last = lines.pop();
        lines.push([...last, ...paint(" ".repeat(start - last.length), ""), ...paint(link, "heading")]);
      }
      lines.forEach((part) => addLine(part));
    }
  }
  return { letters: letters.filter(({ ch }) => ch !== " "), rows: row };
}

function drawText(letters, { cols, nextRow }) {
  const start = cols * CELL_W + 100; // just outside the picture
  return letters
    .map(({ ch, type, line, column, x, y }) => {
      const distance = start - x;
      const time = Math.sqrt((2 * distance) / GRAVITY).toFixed(3);
      const delay = (0.2 + line * nextRow + column * NEXT_LETTER).toFixed(2);
      const name = type && ` class="${type}"`;
      return `<text${name} x="${x}" y="${y.toFixed(1)}" style="--d:${distance}px;animation-duration:${time}s;animation-delay:${delay}s">${escape(ch)}</text>`;
    })
    .join("\n");
}

// SVG images can't run scripts, so every strip layer is a small flipbook.
// The layers turn their pages at different speeds, which hides the pattern.
function drawStrips(rows, { cols, side }) {
  const layers = HOLD.map((hold) => ({ hold, cells: [] }));

  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < side; i++) {
      for (const col of [i, cols - 1 - i]) {
        if (random() < i / side) continue; // fewer letters closer to the text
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

function draw(text, size, first, last) {
  const { letters, rows } = layout(text, size);
  const width = size.cols * CELL_W;
  const height = rows * CELL_H;
  // only the ends of the page have round corners, all others are pushed out of sight
  const above = first ? 0 : 6;
  const below = last ? 0 : 6;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<style>
text { font: 15px "Cascadia Mono", Consolas, Menlo, "DejaVu Sans Mono", monospace; text-anchor: middle; fill: #c9d1d9 }
.title { font-size: 30px; font-weight: 700; fill: #fff }
.heading { font-weight: 700; fill: #3fb950 }
.bold { font-weight: 700; fill: #fff }
.quiet { fill: #8b949e }
.dim { fill: #1d4429 }
.mid { fill: #2a7d3e }
.lit { fill: #56d364 }
.letters text { stroke: #0d1117; stroke-width: 0; paint-order: stroke; animation: fall 1s cubic-bezier(.33, 0, .67, .33) both }
.frame { opacity: 0; animation: flip 2s step-end infinite }
@keyframes fall {
  from { transform: translateX(var(--d)) }
  from, 85% { fill: #7ee787 }
  from, 97% { stroke-width: 9px }
}
@keyframes flip {
  from { opacity: 1 }
  ${100 / FRAMES}% { opacity: 0 }
}
@media (prefers-reduced-motion: reduce) {
  .letters text, .frame { animation: none }
  .frame:first-child { opacity: 1 }
}
</style>
<rect y="${-above}" width="100%" height="${above + height + below}" rx="6" fill="#0d1117"/>
${drawStrips(rows, size)}
<g class="letters">
${drawText(letters, size)}
</g>
</svg>
`;
}

const pictures = PAGE.flatMap((name, i) => {
  const text = readFileSync(here(name + ".md"), "utf8").replaceAll("\r\n", "\n").trim();
  // an empty line becomes an empty row: one above the whole page and one below every text
  const rows = (i === 0 ? "\n" : "") + text + "\n";
  // a picture can only have one link, so the line with [code] becomes a second picture
  const [live, code] = rows.split(/\n(?=.*\[code\]\n)/);
  return code ? [{ name: name + "-live", text: live }, { name: name + "-code", text: code }] : [{ name, text: rows }];
});

pictures.forEach(({ name, text }, i) => {
  for (const [end, size] of Object.entries(SIZES)) {
    setSeed(name + end);
    writeFileSync(here(name + end + ".svg"), draw(text, size, i === 0, i === pictures.length - 1));
  }
});
