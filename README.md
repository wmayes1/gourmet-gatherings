# Gourmet Gatherings

A dinner-party board game for 2-5 co-hosts, plus its trick-taking spin-off, Dinner Party.
This repo holds the game's data and rules, the tool that prints physical prototypes, and (in progress) the self-hosted playtest server.

| Folder | What it is |
| --- | --- |
| `docs/` | The design bible, rulebook v0.2, art style guide, design notes |
| `print/` | Card, board and token generator. `cd print/reference && python3 render.py all` writes PDFs to `print/out/` |
| `sim/` | Bot simulator used to balance the game |
| `server/`, `web/` | The playtest server. Not built yet |

Start with `docs/DESIGN_BIBLE.md`. A Claude session should read `CLAUDE.md` first.
