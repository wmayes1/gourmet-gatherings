import { loadData } from '../server/engine/load.ts';
import { setup, apply, legalActions } from '../server/engine/engine.ts';
import { botAction } from '../server/engine/bot.ts';
import { THEME_SCORERS } from '../server/engine/scoring.ts';
import { matches } from '../server/engine/guestRules.ts';
const data = loadData();
function rng(seed: number) { let a = seed; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); }
const GAMES = Number(process.argv[2] ?? 300);
const add = (o: Record<string, number[]>, k: string, v: number) => (o[k] ??= []).push(v);
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const out: any = {};
for (const n of [2, 3, 4, 5]) {
  const chef: Record<string, number[]> = {}, chefWin: Record<string, number[]> = {}, seatWin: Record<string, number[]> = {}, theme: Record<string, number[]> = {}, themePts: Record<string, number[]> = {};
  const course: Record<string, number[]> = {}, station: Record<string, number[]> = {}, power: Record<string, number[]> = {}, guestFav: Record<string, number[]> = {}, part: Record<string, number[]> = {};
  const dishServed: Record<string, number> = {}, dishSeen: Record<string, number> = {}; const margin: number[] = [], top: number[] = [], wasted: number[] = [], left: number[] = [], marketCleared: number[] = [], idle: number[] = [];
  for (let seed = 1; seed <= GAMES; seed++) {
    const r = rng(seed * 29 + n); let s = setup(data, { players: n, seed: seed * 7 + n, chefs: true });
    const first = s.firstPlayer; let idleEnds = 0;
    for (let g = 0; s.phase !== 'over' && g < 9000; g++) {
      for (const id of s.market) dishSeen[id] = 1 + (dishSeen[id] ?? 0) * 0 + (dishSeen[id] ?? 0);
      const seat = legalActions(s, data)[0].seat; const act = botAction(s, data, seat, r, 'hard')!;
      if (act.type === 'place' && s.phase === 'cooking') add(station, act.station, 1);
      if (act.type === 'endTurn' && s.phase === 'cooking' && s.ctx && s.ctx.prepares > 0) idleEnds++;
      s = apply(s, act, data);
    }
    const res = s.results!; const sorted = [...res].sort((a, b) => b.total - a.total);
    margin.push(sorted[0].total - sorted[1].total); top.push(sorted[0].total); idle.push(idleEnds / n); marketCleared.push((s.discard ?? []).length);
    for (const p of s.players) {
      const R = res[p.seat]; const c = data.chefs[p.chef!].name;
      add(chef, c, R.total); add(chefWin, c, R.place === 1 ? 1 : 0); add(seatWin, String((p.seat - first + n) % n), R.place === 1 ? 1 : 0);
      add(part, 'dishes', R.dishes); add(part, 'guests', R.guests); add(part, 'themes', R.themes); add(part, 'twins', R.twins); add(part, 'total', R.total); add(part, 'served', R.served);
      wasted.push(p.prepared.length); left.push(R.leftovers);
      const served = p.served.map((d) => data.recipes[d.id]); const table = s.players.flatMap((q) => q.served.map((d) => data.recipes[d.id]));
      for (const t of s.themes) { const pts = THEME_SCORERS[t](served, table); add(theme, data.themes[t].name, pts > 0 ? 1 : 0); add(themePts, data.themes[t].name, pts); }
      const cc: Record<string, number> = {}; const pw: Record<string, number> = {};
      for (const d of served) { cc[d.course] = (cc[d.course] ?? 0) + 1; dishServed[d.id] = (dishServed[d.id] ?? 0) + 1; if (d.power) pw[d.power] = (pw[d.power] ?? 0) + 1; }
      for (const k of ['appetizer', 'main', 'side', 'dessert', 'drink']) add(course, k, cc[k] ?? 0);
      for (const [k, v] of Object.entries(pw)) add(power, k, v);
    }
    for (const g of s.guests) { const f = s.favor[g]; add(guestFav, data.guests[g].name, f.reduce((a, b) => a + b, 0)); }
  }
  const tab = (o: Record<string, number[]>, f = 1) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(avg(v) * f).toFixed(2)]).sort((a: any, b: any) => b[1] - a[1]));
  const rounds = GAMES * 7;
  out[n] = { chefAvg: tab(chef), chefWin: tab(chefWin, 100), chefGames: Object.fromEntries(Object.entries(chef).map(([k, v]) => [k, v.length])), seatWinPct: tab(seatWin, 100), parts: tab(part), courses: tab(course),
    themeMetPct: tab(theme, 100), themePts: tab(themePts), stationPerRound: Object.fromEntries(Object.entries(station).map(([k, v]) => [k, +(v.length / rounds).toFixed(2)])),
    guestMarkers: tab(guestFav), margin: +avg(margin).toFixed(1), winnerScore: +avg(top).toFixed(1), unservedPrepared: +avg(wasted).toFixed(2), leftovers: +avg(left).toFixed(1), marketCleared: +avg(marketCleared).toFixed(1), idleCookTurns: +avg(idle).toFixed(2) };
  if (n === 4) { const rows = Object.values(data.recipes).map((r: any) => ({ n: r.name, c: r.course, p: r.points, s: dishServed[r.id] ?? 0 })).sort((a, b) => b.s - a.s);
    out.mostServed = rows.slice(0, 12).map((x) => `${x.n} (${x.c} ${x.p}): ${x.s}`); out.leastServed = rows.slice(-15).map((x) => `${x.n} (${x.c} ${x.p}): ${x.s}`);
    const by: Record<string, number[]> = {}; for (const x of rows) add(by, `${x.c}-${x.p}pt`, x.s); out.servedByCoursePoints = tab(by);
    const guests = Object.values(data.guests).map((g: any) => ({ name: g.name, loves: Object.values(data.recipes).filter((r: any) => !matches(g.wontRule, r) && matches(g.lovesRule, r)).length, wont: Object.values(data.recipes).filter((r: any) => matches(g.wontRule, r)).length })); out.guestReach = guests; }
}
console.log(JSON.stringify(out, null, 1));
