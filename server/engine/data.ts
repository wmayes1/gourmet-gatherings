// Turns the print tool's CSV text into card data. Pure: text in, objects out.
import { INGREDIENTS, STATIONS } from './types.ts';
import type { Chef, Course, GameData, Guest, Ingredient, PowerKey, Recipe, Station, Theme } from './types.ts';

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() ?? [];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const COURSES = ['appetizer', 'main', 'side', 'dessert', 'drink'];
const POWERS = ['', 'spare', 'quick', 'search', 'pairing', 'ice', 'second', 'crowd', 'hot', 'twin'];

export function buildData(csv: { recipes: string; guests: string; chefs: string; themes: string }): GameData {
  const recipes: Record<string, Recipe> = {};
  for (const r of parseCsv(csv.recipes)) {
    if (!COURSES.includes(r.course)) throw new Error(`recipe ${r.id}: unknown course "${r.course}"`);
    if (!(STATIONS as readonly string[]).includes(r.station)) throw new Error(`recipe ${r.id}: unknown station "${r.station}"`);
    if (!POWERS.includes(r.power)) throw new Error(`recipe ${r.id}: unknown power "${r.power}"`);
    const cost = Object.fromEntries(INGREDIENTS.map((k) => [k, Number(r[k] || 0)])) as Record<Ingredient, number>;
    recipes[r.id] = {
      id: r.id, name: r.name, subtitle: r.subtitle, course: r.course as Course, points: Number(r.points),
      station: r.station as Station, cost, diet: r.diet, cuisine: r.cuisine, fusion: r.fusion === 'yes',
      allergens: r.allergens ? r.allergens.split(';').map((a) => a.trim()).filter(Boolean) : [],
      power: r.power as PowerKey, twin: r.twin, quote: r.quote ?? '', art: r.art ?? '',
    };
  }
  const guests: Record<string, Guest> = {};
  for (const g of parseCsv(csv.guests)) {
    guests[g.id] = { id: g.id, name: g.name, loves: g.loves, wont: g.wont, lovesRule: g.loves_rule, wontRule: g.wont_rule };
  }
  const chefs: Record<string, Chef> = {};
  for (const c of parseCsv(csv.chefs)) {
    const start = c.start ? c.start.split(';').map((s) => s.trim()).filter(Boolean) : [];
    for (const s of start) if (!(INGREDIENTS as readonly string[]).includes(s)) throw new Error(`chef ${c.id}: unknown ingredient "${s}"`);
    chefs[c.id] = { id: c.id, name: c.name, ability: c.ability, start: start as Ingredient[] };
  }
  const themes: Record<string, Theme> = {};
  for (const t of parseCsv(csv.themes)) themes[t.id] = { id: t.id, name: t.name, condition: t.condition, points: t.points };
  return { recipes, guests, chefs, themes };
}
