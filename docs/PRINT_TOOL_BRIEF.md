# Brief for Claude Code: build the card builder

You are building a local card builder for two tabletop games by the same designer. Read this whole file, then `DESIGN_NOTES.md`, then run the reference renderer before you change anything.

## What the designer wants

He is prototyping two games and currently lays cards out by hand in slides. He wants to edit a spreadsheet, press one button, and get print-ready sheets he can put on card stock, cut out and playtest with. Success is: **change a row, re-export, print only what changed.**

- **Gourmet Gatherings**: a worker-placement board game. Decks: 144 recipes, 12 guests (36 eventually), 6 chefs, 20 menu themes.
- **Dinner Party**: a trick-taking game. One deck of 60 cards: 4 course suits, ranks 1–15, ingredient requirements, star value.

More games and decks will follow, so nothing about a deck should be hard-coded outside its own folder.

## What is already in this folder

| Path | What it is |
| --- | --- |
| `reference/render.py` | Working renderer. CSV in, SVG cards out, 9-up letter PDFs via headless Chrome. Run `python3 reference/render.py all`. |
| `reference/icons.py` | The icon set as code (48 glyphs, 24x24, `currentColor`). Also writes `icons/*.svg`. |
| `reference/board.py` | The 22x17 in game board, full-size and tiled to four letter pages. |
| `reference/prompts.py` | Writes one image-generation prompt per card to `out/prompts_*.csv`. |
| `data/*.csv` | Source of truth for card content. See schemas below. |
| `art/<deck>/<file>` | Card art. Missing art falls back to a tinted placeholder. Two sample images are included. |
| `out/` | Everything the reference scripts produce. Safe to delete and rebuild. |
| `DESIGN_NOTES.md` | The card design system: sizes, type, colors, layout rules, and why. |
| `ART_STYLE_GUIDE.md` | How art is generated so it matches across cards. |

The reference renderer is the visual specification. **Match its output before you extend it.** Do not redesign the cards unless asked.

## What to build

### 1. Project shape

- Python 3.11+. Keep the renderer in Python. Use Playwright (Chromium) in place of the `google-chrome` subprocess call so it works on macOS, Windows and Linux.
- One command to install, one to run. `make dev` (or `python -m cardbuilder serve`) starts a local web app on `localhost`. No accounts, no cloud services, no telemetry.
- Add a `Dockerfile` and `docker-compose.yml` so the same app can run as a container on a home server. The local run must not depend on Docker.
- Bundle the Lora and Inter font files (both SIL Open Font License) and load them from the project, so output is identical on every machine.
- Layout:
  ```
  cardbuilder/            package: loaders, layout helpers, export, server
  games/
    gourmet_gatherings/
      game.toml           decks, card size, colors, which template each deck uses
      data/*.csv
      art/<deck>/
      templates/*.py      one module per card type, each exposing render(row, ctx) -> svg
      board.py
    dinner_party/
      game.toml, data/, art/, templates/
  icons/*.svg
  fonts/
  out/
  tests/
  ```

### 2. Data

- CSV files are the source of truth and must stay hand-editable in a spreadsheet.
- Add an optional `source_url` per deck in `game.toml`. `cardbuilder pull` downloads a published-to-web Google Sheets CSV and replaces the local file after showing a diff. The designer keeps his master data in Google Sheets.
- Validate on load and report by row: unknown course, station, ingredient, icon or power key; non-numeric points; a `twin` that names no existing card; duplicate ids.

Schemas as shipped:

- `recipes.csv`: `id, name, subtitle, course, points, station, staple, dairy, meat, veg, fruit, spice, alcohol, diet, cuisine, fusion, allergens, power, twin, quote, ingredients, art`. `allergens` is `;`-separated. `power` is a key into `powers.csv`.
- `powers.csv`: `key, name, timing, text`. `timing` is `prepared`, `served` or `endnight`. `{twin}` in `text` is replaced with the card's twin.
- `guests.csv`: `id, name, loves, wont, loves_rule, wont_rule, art`. The `*_rule` columns are a small expression language over recipe columns. See section 6.
- `chefs.csv`: `id, name, ability, start, art`. `start` is `;`-separated ingredient names.
- `themes.csv`: `id, name, condition, points, art`.
- `dinner_party.sample.csv`: `suit, value, grain, veg, meat, dairy, spice, stars, note`. **Ten of the twelve rows are placeholders.** The designer has the real 60-card file (`Dinner Party Database - recipes.csv`); ask him for it.

### 3. Text fitting

The reference estimates text width from character counts. Replace that with real measurement, using the bundled fonts (fontTools `hmtx` advances are enough). Requirements:

- Titles shrink to fit one line down to a minimum size, then wrap to two lines.
- Body text wraps by measured width, never by character count.
- If text still does not fit its box, render it anyway, outline the box in red in preview, and list the card in the validation panel. Never silently clip.

### 4. Preview app

- A grid of every card in the chosen game and deck, rendered from the same code path as export.
- Search by name. Filter by any column value (course, power, station, has art, has warnings).
- Click a card for a large view beside an editable form of its row. Saving writes the CSV and re-renders that card.
- A validation panel: overflowing text, missing art, unknown keys.
- An "icon key" page that shows every icon with its name.
- Hot reload when a CSV, template or art file changes on disk.

### 5. Exports

All from the command line and from buttons in the app.

- **Home print sheets** (default): 9 poker cards per US Letter page, cards butted edge to edge with hairline cut lines that run into the margins. This is what the reference produces. Also offer A4.
- **Gutter mode**: 3 mm gaps, 3 mm bleed, corner crop marks, for a guillotine or a print shop.
- **Card backs**: one back design per deck, laid out mirrored left-to-right so duplex printing lines up. Include a single-page alignment test sheet.
- **Changed cards only**: store a content hash per card at each export. `cardbuilder export --changed` prints only cards whose data, art or template changed since the last full export. This matters most: he reprints small batches between playtests.
- **Selection**: export by id list, by filter, or N copies of a card.
- **Ink-saver proof mode**: no tinted fills, no art, black text and icons.
- **Individual PNGs** at 300 and 600 dpi with bleed, named `<id>_<slug>.png`, for print-on-demand services.
- **Tabletop Simulator sheets**: 10x7 card grids as JPEG, max 4096 px wide, plus a back image.
- **Board**: `board_22x17.pdf` and the four-page tiled version, as `reference/board.py` does now.

### 6. Guest rules and balance report

`loves_rule` and `wont_rule` use this grammar; write a small parser, do not `eval`:

```
expr   := term (("AND" | "OR") term)*        parentheses allowed
term   := column "=" value | column "!=" value
        | column "in" value ("|" value)*
        | column ">" number | column ">=" number
        | column "has" value                  substring / list membership
```

`cardbuilder report` writes `out/report.html` with:

- For each guest: how many recipes they love, how many they won't have, and the overlap.
- Count of each power, by course.
- Points against total ingredient cost, as a table by course.
- Cards with no art.

### 7. Art pipeline

- Art lives at `art/<deck>/<art column>`. PNG or JPEG. It is cropped to the art window with cover fit, centred.
- `cardbuilder prompts` writes a prompt per card from the templates in `ART_STYLE_GUIDE.md` (see `reference/prompts.py`).
- `cardbuilder contact-sheet <deck>` writes one image showing every piece of art at thumbnail size on the card background color, so mismatched pieces are easy to spot.
- `cardbuilder import-art <folder>` matches loose image files to cards by fuzzy name and copies them into place after showing the proposed mapping.
- Optional, behind a flag: if an image-generation API key is present in `.env`, `cardbuilder generate-art --missing` calls it once per missing card with the card's prompt and the style reference image. Check current provider documentation for the API; do not guess model names. Always write to a `art/_incoming/` folder for review, never straight into place.

### 8. Tests

- Golden-image tests for one card of each type and one print sheet.
- Unit tests for the rule parser, text fitting and CSV validation.
- A test that every icon referenced by any CSV row exists.

## Rules for working on this

- Units are millimetres for cards and hundredths of an inch for the board. Keep them.
- Cards are 63 x 88 mm (poker). Keep all text and icons at least 3 mm inside the edge.
- Icons are single-color SVG using `currentColor`. New icons must match: 24x24 grid, filled shapes, no strokes thinner than 1.6 units, recognisable at 3 mm.
- Color is never the only signal. Every colored token also has a distinct glyph.
- Ask before changing card layout, wording of rules text, or data.

## Build order

1. Reproduce the reference output through the new package structure, with Playwright and bundled fonts. Golden tests pass.
2. Real text measurement and the validation list.
3. Preview app with search, filter and edit.
4. Export modes: backs, changed-only, gutter, PNG.
5. Rule parser and balance report.
6. Art tools: prompts, contact sheet, import.
7. Dinner Party with the real data file.
8. Docker packaging.

## Done means

- A fresh clone goes from install to a printed sheet in two commands.
- Editing one recipe's points in the app and exporting `--changed` gives a one-card PDF.
- Front and back sheets line up when printed duplex on a home printer.
- Both games build from the same code, with only their own folders differing.
