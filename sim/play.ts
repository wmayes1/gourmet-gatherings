// Play a game in the terminal against the practice bots, one move at a time.
//   node sim/play.ts new  <file> <players> <seed> [hard|normal]   start a game; you are seat 0
//   node sim/play.ts show <file>                                  the table as you see it, and your numbered moves
//   node sim/play.ts do   <file> <n> [<n> ...]                    make move n (each number is read against the list shown after the one before)
// Several people at one table: start with a list of human seats and names, then each uses SEAT=<n>:
//   node sim/play.ts new <file> 4 <seed> hard 0,1,2,3 Ann,Bo,Cy,Di
//   SEAT=2 node sim/play.ts wait <file>      waits (up to 4 minutes) until it is seat 2's turn, then shows what happened and the table
//   SEAT=2 node sim/play.ts do <file> <n>    refused when it is not seat 2's turn
import { readFileSync, writeFileSync } from 'node:fs';
import { loadData } from '../server/engine/load.ts';
import { capacity, effectiveCost, legalActions, openCourses, setup, step } from '../server/engine/engine.ts';
import { botAction } from '../server/engine/bot.ts';
import type { BotLevel } from '../server/engine/bot.ts';
import { matches } from '../server/engine/guestRules.ts';
import { guestPoints, themeFits, themeProgress } from '../server/engine/scoring.ts';
import { INGREDIENTS, STATIONS, TOKENS } from '../server/engine/types.ts';
import type { Action, Recipe, State } from '../server/engine/types.ts';

const data = loadData();
const [cmd, file, ...rest] = process.argv.slice(2);
type Save = { state: State; me: number; level: BotLevel; moves: number; seed: number; humans?: number[]; names?: string[]; log?: string[]; seen?: Record<string, number> };
const ME = Number(process.env.SEAT ?? 0);
let NAMES: string[] | undefined; let HUMANS: number[] = [0]; let NEUTRAL = false;
const who = (seat: number) => (!NEUTRAL && seat === ME ? 'YOU' : NAMES?.[seat] ?? (HUMANS.includes(seat) ? `Player${seat}` : `Bot${seat}`));
const load = (f: string): Save => { const save: Save = JSON.parse(readFileSync(f, 'utf8')); NAMES = save.names; HUMANS = save.humans ?? [0]; return save; };
const turnOf = (s: State) => (s.phase === 'over' ? -1 : legalActions(s, data)[0]?.seat ?? -1);
const note = (save: Save, lines: string[], e: unknown) => { NEUTRAL = true; const t = event(e); NEUTRAL = false; if (t) { (save.log ??= []).push(t); } const mine = event(e); if (mine) lines.push(mine); };
function news(save: Save): string[] { const from = save.seen?.[ME] ?? 0; const all = save.log ?? []; (save.seen ??= {})[ME] = all.length; return all.slice(from).map((l) => (NAMES?.[ME] ? l.split(NAMES[ME]).join('YOU') : l)); }
const rec = (id: string) => data.recipes[id];
const guestName = (g: string) => data.guests[g].name;
function rng(seed: number) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }

function card(s: State, r: Recipe): string {
  const p = s.players[ME];
  const cost = effectiveCost(p, r);
  const c = INGREDIENTS.filter((k) => cost[k] > 0).map((k) => `${cost[k]} ${k}`).join(', ') || 'free';
  const loves = s.guests.filter((g) => !matches(data.guests[g].wontRule, r) && matches(data.guests[g].lovesRule, r)).map(guestName);
  const wont = s.guests.filter((g) => matches(data.guests[g].wontRule, r)).map(guestName);
  const fits = themeFits(s, data, ME, r).map((f) => (f.breaks ? '✕' : '★') + data.themes[f.id].name);
  const lastOpen = [7, 6, 5, 4, 3].find((n) => openCourses(n).includes(r.course));
  return `${r.name} [${r.course}, ${r.points} pts, cook at ${r.station}; cost: ${c}]`
    + (r.power ? ` power:${r.power}` : '') + (r.twin ? ` twin:"${r.twin}"` : '') + (r.fusion ? ' fusion' : '')
    + ` {${r.diet}; ${r.cuisine}${r.allergens.length ? '; allergens ' + r.allergens.join('/') : ''}}`
    + ` | adored by: ${loves.join(', ') || 'nobody'}${wont.length ? ` | REFUSED by: ${wont.join(', ')}` : ''}`
    + (fits.length ? ` | themes: ${fits.join(' ')}` : '') + ` | servable through round ${lastOpen}`;
}

function describe(s: State, a: Action): string {
  switch (a.type) {
    case 'chooseChef': return `Keep chef ${data.chefs[a.chef].name}: ${data.chefs[a.chef].ability} (starts with ${data.chefs[a.chef].start.join(', ')})`;
    case 'place': return a.station === 'computer' ? (a.noTake ? 'Send a chef to the computer and SEARCH (look at 5 recipes, swap any number with your hand; no wild)' : 'Send a chef to the computer and take 1 WILD (no search)') : `Send a chef to the ${a.station}${a.take ? ` and take ${a.take}` : ''}`;
    case 'prepare': return `Prepare ${rec(a.recipe).name} from ${a.from === 'hand' ? 'your hand' : 'the Market'}${a.weaver ? ' as the Weaver\'s extra drink' : ''}`;
    case 'takeIngredient': return `Take 1 ${a.ingredient}`;
    case 'search': return 'Search the deck (look at 5 recipes, swap any number with your hand)';
    case 'searchKeep': return a.keep === null ? 'Done searching (keep your hand as it is now)' : `Keep ${rec(a.keep).name}, give up ${rec(a.give!).name}`;
    case 'serve': return `Serve ${rec(a.recipe).name}`;
    case 'chooseGuest': return `Put the marker on ${guestName(a.guest)}`;
    case 'endTurn': return 'End your turn';
    default: return JSON.stringify(a);
  }
}

function event(e: any): string | null {
  switch (e.type) {
    case 'phase': return `--- ${e.phase === 'over' ? 'The evening is over' : e.phase === 'morning' ? 'Morning' : e.phase === 'serving' ? `Round ${e.round}: serving` : `Round ${e.round}: cooking`} ---`;
    case 'choseChef': return `${who(e.seat)} cooks as ${data.chefs[e.chef].name}`;
    case 'placed': return `${who(e.seat)} -> ${e.station}`;
    case 'took': return `   ${who(e.seat)} took ${e.n} ${e.token}`;
    case 'prepared': return `   ${who(e.seat)} prepared ${rec(e.recipe).name}${e.from === 'market' ? ' (Market)' : ''}`;
    case 'served': return `${who(e.seat)} SERVED ${rec(e.recipe).name} for ${e.points}`;
    case 'loved': return `   ${guestName(e.guest)} adored it (+1 marker for ${who(e.seat)})`;
    case 'refused': return `   ${guestName(e.guest)} refused it${e.lost ? ` (${who(e.seat)} lost a marker)` : ''}`;
    case 'bonus': return `   +${e.n} bonus (${e.why})`;
    case 'power': return `   power ${e.power}${e.guest ? ` on ${guestName(e.guest)}` : ''}${e.token ? ` took ${e.token}` : ''}`;
    case 'chef': return `   [chef ability] ${data.chefs[e.chef].name}: ${e.what}`;
    case 'marketCleared': return `   Market cleared: ${(e.recipes as string[]).map((id) => rec(id).name).join(', ')}`;
    case 'sous': return `   ${who(e.seat)} squeezed into a full station`;
    case 'searching': return `   ${who(e.seat)} searched the deck`;
    default: return null;
  }
}

function show(save: Save) {
  const s = save.state; const p = s.players[ME]; const n = s.players.length; const out: string[] = [];
  out.push(`=== ${s.phase.toUpperCase()}${s.round ? `, round ${s.round} of 7` : ''} | courses open for serving this round: ${openCourses(s.round).join(', ') || 'none'} | first player: ${who(s.firstPlayer)} ===`);
  out.push('THEMES TONIGHT (your progress):');
  for (const t of themeProgress(s, data, ME)) out.push(`  ${data.themes[t.id].name}: ${data.themes[t.id].condition} = ${data.themes[t.id].points} pts | you: ${t.have}${t.need !== null ? '/' + t.need : ''}${t.points ? ` (scoring ${t.points})` : ''}`);
  out.push('GUESTS (markers by seat; most markers = 7 pts, second = 3 pts at the end):');
  for (const g of s.guests) { const pts = guestPoints(s.favor[g]); out.push(`  ${guestName(g)} | adores: ${data.guests[g].loves} | refuses: ${data.guests[g].wont} | markers ${s.favor[g].map((m, i) => `${who(i)}:${m}`).join(' ')} | now worth ${pts.map((x, i) => `${who(i)}:${x}`).join(' ')}`); }
  out.push('PLAYERS:');
  for (const q of s.players) out.push(`  ${who(q.seat)} | chef ${q.chef ? data.chefs[q.chef].name : '(choosing)'} | dish points ${q.score} | served ${q.served.length} | prepared waiting ${q.prepared.map((d) => rec(d.id).name).join(', ') || '-'} | ingredients ${TOKENS.filter((t) => q.inv[t]).map((t) => `${q.inv[t]} ${t}`).join(', ') || 'none'} | chefs placed ${q.chefsPlaced}/4`);
  if (p.chef) out.push(`YOUR CHEF: ${data.chefs[p.chef].name}: ${data.chefs[p.chef].ability}`);
  if (s.phase !== 'serving' && s.phase !== 'over') out.push('STATIONS (taken/spaces): ' + STATIONS.map((st) => `${st} ${s.spaces[st].length}/${capacity(st, n)}`).join(' | '));
  out.push('YOUR HAND:'); for (const id of p.hand) out.push('  ' + card(s, rec(id)));
  if (s.phase !== 'morning') { out.push('MARKET (anyone may prepare these):'); for (const id of s.market) out.push('  ' + card(s, rec(id))); }
  if (p.prepared.length) { out.push('YOUR PREPARED DISHES (waiting to be served):'); for (const d of p.prepared) out.push('  ' + card(s, rec(d.id))); }
  if (p.served.length) out.push('YOU HAVE SERVED: ' + p.served.map((d) => `${rec(d.id).name} (${rec(d.id).course}, ${d.points})`).join(', '));
  const ch = s.ctx?.choice as any;
  if (ch?.kind === 'search' && s.turn === ME) { out.push('SEARCHED RECIPES:'); for (const id of ch.cards) out.push('  ' + card(s, rec(id))); }
  if (s.phase === 'over') {
    out.push('FINAL SCORES:');
    for (const r of s.results!) out.push(`  ${who(r.seat)} place ${r.place}: total ${r.total} = dishes ${r.dishes} + guests ${r.guests} + themes ${r.themes} + twins ${r.twins} | served ${r.served} dishes, ${r.leftovers} leftover ingredients`);
  } else {
    const acts = legalActions(s, data).filter((a) => a.seat === ME);
    out.push('YOUR MOVES:'); acts.forEach((a, i) => out.push(`  ${i + 1}. ${describe(s, a)}`));
  }
  console.log(out.join('\n'));
}

function bots(save: Save, lines: string[]) {
  for (let guard = 0; guard < 5000; guard++) {
    const s = save.state; if (s.phase === 'over') return;
    const acts = legalActions(s, data); if (!acts.length || HUMANS.includes(acts[0].seat)) return;
    const act = botAction(s, data, acts[0].seat, rng(save.seed * 7919 + save.moves++), save.level)!;
    const r = step(s, act, data); save.state = r.state; for (const e of r.events) note(save, lines, e);
  }
}

if (cmd === 'new') {
  const players = Number(rest[0] ?? 3), seed = Number(rest[1] ?? 1), level = (rest[2] ?? 'hard') as BotLevel;
  HUMANS = (rest[3] ?? '0').split(',').map(Number); NAMES = rest[4] ? rest[4].split(',') : undefined;
  const save: Save = { state: setup(data, { players, seed, chefs: true }), me: ME, level, moves: 0, seed, humans: HUMANS, names: NAMES, log: [], seen: {} };
  const lines: string[] = []; bots(save, lines);
  writeFileSync(file, JSON.stringify(save)); console.log(lines.join('\n')); show(save);
} else if (cmd === 'show') {
  show(load(file));
} else if (cmd === 'wait') {
  const until = Date.now() + 240_000; let save = load(file);
  while (turnOf(save.state) !== ME && save.state.phase !== 'over' && Date.now() < until) { await new Promise((r) => setTimeout(r, 2000)); save = load(file); }
  const t = turnOf(save.state);
  if (t !== ME && save.state.phase !== 'over') console.log(`Still waiting: it is ${who(t)}'s turn. Run wait again.`);
  else { save = load(file); const n = news(save); writeFileSync(file, JSON.stringify(save)); console.log('SINCE YOUR LAST LOOK:\n' + (n.join('\n') || '(nothing)') + '\n'); show(save); }
} else if (cmd === 'do') {
  const save: Save = load(file); const lines: string[] = [];
  if (turnOf(save.state) !== ME) { console.log(`It is not your turn (it is ${who(turnOf(save.state))}'s). Use wait.`); process.exit(0); }
  for (const pick of rest.map(Number)) {
    if (turnOf(save.state) !== ME) { lines.push('(your turn has ended; remaining numbers ignored)'); break; }
    const acts = legalActions(save.state, data).filter((a) => a.seat === ME);
    const act = acts[pick - 1];
    if (!act) { lines.push(`(no move ${pick}; stopping here)`); break; }
    lines.push(`> ${describe(save.state, act)}`);
    const r = step(save.state, act, data); save.state = r.state; for (const e of r.events) note(save, lines, e);
    bots(save, lines);
  }
  (save.seen ??= {})[ME] = (save.log ?? []).length;
  writeFileSync(file, JSON.stringify(save)); console.log(lines.join('\n')); console.log();
  if (turnOf(save.state) === ME || save.state.phase === 'over') show(save); else console.log(`Your turn is over. It is ${who(turnOf(save.state))}'s turn. Run wait.`);
} else console.log('usage: node sim/play.ts new|show|do <file> ...');
