# Drawing Room tools

Two tools for the Drawing Room logo: a letter studio (each letter in its own room, click to change its typeface) and an angle tool (the two words as the walls of a room). Both download SVG files.

## The files

| File | What it holds | Edit? |
|---|---|---|
| `index.html` | The words on the page: headings, descriptions, button labels | Yes |
| `styles.css` | The page's colors, type and spacing (not the logo art), and the look of the color pickers | Yes |
| `sets.js` | The sets in "Start from a set": their names and typefaces | Yes |
| `tools.js` | What the buttons do, and the angle tool's starting position (`A0`) | Small changes |
| `drawing.js` | The drawing code | No |
| `letters.js` | The letter outlines; the list of typeface ids is at the top | No |

## Making a change on github.com
1. Open the repository and click the file you want to change.
2. Click the pencil icon (Edit this file) at the top right of the file.
3. Make the change. Use Ctrl/Cmd + F to find the text.
4. Click **Commit changes…**, write a short note of what you changed, and click **Commit changes**.
5. Wait a minute or two, then reload the live page. If you still see the old version, reload with Cmd + Shift + R.

The **Actions** tab shows each update to the site: a green check means it's live, a red X means it didn't go through.

If you changed `styles.css`, `sets.js` or `tools.js`, also raise the number after `?v=` for that file near the bottom of `index.html` (for example `?v=3` to `?v=4`), so browsers fetch the new version instead of a saved copy.

## Undoing a change
Open the file and click **History**. Find the version you want, click the three dots, then **View file**. Copy its contents, edit the current file, paste them in, and commit.

## What someone sees the first time
The page remembers each visitor’s choices in their own browser. On a first visit (or after **Start over**), it opens on:
- **Letter studio:** the set named in `START` in `tools.js` (now "today", Specimen today), which brings its own typefaces, letter size, walls, background and letter color from `sets.js`; the empty room, its color, the checkerboard (off) and the typefaces to cycle through are also in `START`.
- **Angle tool:** `A0` in `tools.js`: typeface, background and letter colors, angle, corner, lines.
Your own browser keeps your last choices: press **Start over** in each tool, or open the page in a private window, to see what a first-time visitor sees.

## Examples
- Change a description: in `index.html`, find the sentence and retype it.
- Change the page background: in `styles.css`, find `--bg` near the top (one value for light mode and one for dark mode).
- Change a set: in `sets.js`, find the set by its name and swap typeface ids in its `fonts` list. There are 11, in order D R A W I N G R O O M. Keep the quotes and commas.
- Start the angle tool on another typeface or color: in `tools.js`, edit `A0` (for example `font: "fgcb"`, `bgC: "#FBF9F4"`, `inkC: "#17140F"`). Colors are hex codes.
