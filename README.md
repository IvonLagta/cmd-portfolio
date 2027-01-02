# My portfolio, cmd style

My GitHub profile, falling into place letter by letter. You can see all of it on [my profile](https://github.com/IvonLagta).

![Green letters fall in from the right, row by row, and form a short profile text](banner.svg)

Every picture is one animated SVG without any JavaScript inside, so it also works in a GitHub README. It plays once. To see it again, reload the page, or open `index.html` and press "Play again".

## Use your own text

1. Change `banner.md`. It understands `# title`, `## heading`, `- list` and `**bold**`. The title fits up to 17 letters.
2. Run `bun make.mjs` or `node make.mjs`.
3. Add both sizes to your README, the small one is for phones:

   ```html
   <picture><source media="(max-width: 900px)" srcset="banner-phone.svg"><img width="100%" alt="Your text" src="banner.svg"></picture>
   ```

My projects and my contact are more pictures, made from the texts in `profile/`. They can also have `> quiet text` and a `[link]` at the end of a line. `PAGE` in `make.mjs` lists all texts from top to bottom.

## How it works

- **Falling letters:** every letter is its own element with its own CSS animation. The letters of a row start one after another and speed up on the way, as if gravity pulled them to the left.
- **Changing side letters:** an SVG in a README can't run scripts, so the strips are small flipbooks. Five layers turn their pages at different speeds, which hides the pattern.
- **One screen, many pictures:** a picture can only have one link, so every project is cut in two. The upper picture opens the live page, the lower one opens the code. All pictures touch each other, so the profile looks like one screen.
- **Phones:** every text is drawn twice, with 94 and with 42 letters in a row. The `<picture>` element takes the one that fits.
- **Less motion:** if animations are turned off in the system settings, everything stands still.

## What didn't work

- **Letters from everywhere:** in the first version they flew in from above, all mixed up. It was hard to follow, so now they stay in their row and come in reading order.
- **An even rhythm:** with 0.15 seconds between two rows, the letters of all rows lined up in columns. 0.17 seconds fixed that.
- **Fewer elements for Firefox:** it drops to about 30 frames per second while the letters fall. Replacing landed letters with normal text made no measurable difference, so that change was taken out again.
- **New side letters on every run:** every run changed every picture, so git couldn't show what was really new. Now the random numbers start with the name of the picture and come out the same every time.
- **Pictures with only one row:** GitHub makes every line at least 21 pixels high, so small windows showed gaps below them. Now every picture has at least two rows.
