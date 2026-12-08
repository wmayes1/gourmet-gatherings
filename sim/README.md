# Simulator

Bots play Gourmet Gatherings 0.2 from the designer's recipe spreadsheet (the .xlsx, not the CSVs in ../data).

    python3 run_headline.py "path/to/Gourmet Gatherings - Database.xlsx"

- `sim.py`: guest rules, station table, course windows.
- `sim2.py`: the game loop with recipe powers and chef abilities. `TW` holds the chef tweak flags; the rulebook chefs are `ren_sub_only, ren_start3, diva2, alch_meat2, sorc3, sous_gather`.
- `run_headline.py`: the numbers quoted in the design bible.
- `run_table_tuning.py`: scoring values, seat order, marker cap (uses sim.py only).
- `export_data.py`: writes ../data/*.csv from the spreadsheet.

Known simplifications: no starting ingredients, no Menu Themes or Twins scoring, Spare Ingredients gives a wild, bots never block on purpose or hold a dish, and power-using bots refuse to cook a Hot from the Oven card before its course opens.
Needs: Python 3 and openpyxl.
