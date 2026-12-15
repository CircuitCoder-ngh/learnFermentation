# Brine & Bubbles

A small fermentation guide: a short, plain-language section on the science and on staying safe, then 16 recipes for krauts, pickles, fizzy drinks, cultured dairy, and pantry staples. Any selection of recipes prints as a booklet you can give away.

**Live site:** https://circuitcoder-ngh.github.io/learnFermentation/

It's a static site (HTML, CSS, and a little JavaScript) with no build step, so GitHub Pages can host it as is.

## What's in the folder

| Path | What it is |
| --- | --- |
| `index.html` | The whole site: science, inventing your own, safety, recipes, booklet maker |
| `js/recipes.js` | Every recipe, as plain data. Edit this to change or add recipes |
| `js/art.js` | Draws the jar, microbe, and mold illustrations (no image files needed) |
| `js/app.js` | Recipe cards and pop-ups, the salt calculator, the charts, and the booklet builder |
| `css/style.css` | How the site looks on screen |
| `css/print.css` | How the booklet looks on paper |
| `brine-and-bubbles-booklet.pdf` | A ready-made booklet (half letter, all 16 recipes) |
| `tools/build-pdf.mjs` | Optional script that rebuilds that PDF |
| `.github/workflows/pages.yml` | Publishes the site to GitHub Pages on every push |

## Preview it on your computer

From this folder, run:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. You need an internet connection for the fonts. Opening `index.html` straight from disk mostly works too, but a local server is closer to what GitHub Pages does.

## Publishing changes

The site is published from this repository by GitHub Actions. Every push to `main` runs `.github/workflows/pages.yml`, which republishes the site within a minute or two. You can watch each run on the repository's **Actions** tab.

```sh
git add .
git commit -m "Add a recipe"
git push
```

This only works while the repository's **Settings → Pages → Source** is set to **GitHub Actions**.

## Print the booklet

1. Open the site in **Chrome or Edge**. These browsers add page numbers and keep the colors; others may leave the page numbers off.
2. Scroll to **Print it as a booklet**. Pick the recipes, choose a paper size, and add a note for the person you're giving it to if you like.
3. Click **Print or save as PDF**. In the print window, set **Destination** to **Save as PDF** and leave **Margins** on **Default**. If the cover comes out white, open **More settings** and turn on **Background graphics**.

Each recipe's pop-up also has a **Print this recipe** button for a single recipe.

### Make a folded booklet

Choose **Half letter** (or **A5** for A4 paper) and save the PDF. Then:

- **At home:** open the PDF in Adobe Acrobat Reader, choose **Print**, then under **Page Sizing & Handling** pick **Booklet** with **Both sides**. Print on letter (or A4) paper, fold the stack in half, and staple along the fold. A long-reach stapler makes this easy.
- **At a print shop:** ask for a saddle-stitched booklet from the PDF.

The full booklet is 48 pages, or 12 sheets of paper.

## Edit or add recipes

Every recipe lives in `js/recipes.js`. The easiest way to add one is to copy an existing recipe, give it a new `id`, and change the text. The new recipe shows up on the site, in the filters, and in the booklet maker automatically.

The main fields:

- `cat`: the section it belongs to: `krauts`, `fizz`, `dairy`, or `pantry`.
- `level`: `1` for Easy, `2` for Moderate.
- `active`, `time`, `yield`: hands-on time, fermenting time, and how much it makes.
- `ingredients`: `['1 kg', 'green cabbage']` pairs. To split them into groups, use `{ group: 'Paste', items: [ ... ] }`.
- `steps`, `working`, `trouble`, `safety`, `variations`: the method, the signs it's working, troubleshooting questions and answers, the safety note, and ideas to try next.
- `tint`: the background color behind the recipe's illustration.
- `art`: the jar illustration. `vessel` picks the container (`mason`, `tall`, `wide`, `crock`, `swing`, `woozy`), `liquid` sets the brine color, `contents` lists what floats inside, `tag` is the masking-tape label, and `side` is the ingredient drawn next to the jar. See `js/art.js` for every option.
- `photo` (optional): an image path such as `'images/kimchi.jpg'`. Use it to show your own photo instead of the drawing, with `photoAlt` describing the photo for screen readers.

## Rebuild the ready-made PDF (optional)

`tools/build-pdf.mjs` makes the same PDF as the print button, without the print window. It needs [Node.js](https://nodejs.org) 18 or newer. Set it up once:

```sh
npm install --no-save playwright
npx playwright install chromium
```

Then run:

```sh
node tools/build-pdf.mjs                     # half letter, all recipes
node tools/build-pdf.mjs --size letter --out letter-booklet.pdf
node tools/build-pdf.mjs --to Sam --from Alex --msg "Happy fermenting!" --recipes sauerkraut,kimchi,kombucha
node tools/build-pdf.mjs --url circuitcoder-ngh.github.io/learnFermentation
```

`--url` prints your site's address on the back cover. When the booklet is printed from the live site, the address is added automatically.

## A note on safety

The guidance here follows widely used home-fermentation practice. It hasn't been tested by a food lab. For tested methods, see the [National Center for Home Food Preservation](https://nchfp.uga.edu).
