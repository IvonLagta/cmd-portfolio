# My portfolio, cmd style

My profile text, falling into place letter by letter.

![Green letters fall in from the right, row by row, and form a short profile text](banner.svg)

It is one animated SVG without any JavaScript inside, so it also works in a GitHub README. It plays once. To see it again, reload the page, or open `index.html` and press "Play again".

## Use your own text

1. Change `banner.md`. It understands `# title`, `## heading`, `- list` and `**bold**`. The title fits up to 17 letters.
2. Run `bun make.mjs` or `node make.mjs`.
3. Add `banner.svg` to your README.

## How it works

- **Falling letters:** every letter is its own element with its own CSS animation. The letters of a row start one after another and speed up on the way, as if gravity pulled them to the left.
- **Changing side letters:** an SVG in a README can't run scripts, so the strips are small flipbooks. Five layers turn their pages at different speeds, which hides the pattern.
- **Less motion:** if animations are turned off in the system settings, the banner stands still.

## What didn't work

- **Letters from everywhere:** in the first version they flew in from above, all mixed up. It was hard to follow, so now they stay in their row and come in reading order.
- **An even rhythm:** with 0.15 seconds between two rows, the letters of all rows lined up in columns. 0.17 seconds fixed that.
- **Fewer elements for Firefox:** it drops to about 30 frames per second while the letters fall. Replacing landed letters with normal text made no measurable difference, so that change was taken out again.
