// The one place the engine's data touches the disk: reads the same CSVs the print tool prints from.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildData } from './data.ts';
import type { GameData } from './types.ts';

export function loadData(dir = join(import.meta.dirname, '..', '..', 'print', 'data')): GameData {
  const read = (name: string) => readFileSync(join(dir, name), 'utf8');
  return buildData({ recipes: read('recipes.csv'), guests: read('guests.csv'), chefs: read('chefs.csv'), themes: read('themes.csv') });
}
