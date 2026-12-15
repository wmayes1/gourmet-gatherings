// The guest rule grammar from docs/PRINT_TOOL_BRIEF.md section 6. Parsed, never eval'd.
//   expr := term (("AND" | "OR") term)*      parentheses allowed; AND binds tighter than OR
//   term := column = value | column != value | column in a|b|c | column > n | column >= n | column has value
import type { Recipe } from './types.ts';

type Node =
  | { op: 'and' | 'or'; a: Node; b: Node }
  | { op: '=' | '!=' | 'has'; col: string; value: string }
  | { op: 'in'; col: string; values: string[] }
  | { op: '>' | '>='; col: string; n: number };

const cache = new Map<string, Node | null>();

function tokenize(src: string): string[] {
  const out: string[] = [];
  const re = /\s*(\(|\)|!=|>=|=|>|\||[^\s()=!>|]+)/y;
  let m: RegExpExecArray | null;
  let at = 0;
  while (at < src.length) {
    re.lastIndex = at;
    m = re.exec(src);
    if (!m) {
      if (src.slice(at).trim() === '') break;
      throw new Error(`guest rule: cannot read "${src.slice(at)}"`);
    }
    out.push(m[1]);
    at = re.lastIndex;
  }
  return out;
}

export function parseRule(src: string): Node | null {
  if (cache.has(src)) return cache.get(src)!;
  const t = tokenize(src);
  let i = 0;
  const stop = (w: string | undefined) => w === undefined || w === 'AND' || w === 'OR' || w === ')' || w === '|';
  const words = (): string => {
    const parts: string[] = [];
    while (!stop(t[i])) parts.push(t[i++]);
    if (!parts.length) throw new Error(`guest rule "${src}": a value is missing`);
    return parts.join(' ');
  };
  const term = (): Node => {
    if (t[i] === '(') { i++; const e = or(); if (t[i++] !== ')') throw new Error(`guest rule "${src}": missing )`); return e; }
    const col = t[i++];
    const op = t[i++];
    if (op === '=' || op === '!=' || op === 'has') return { op, col, value: words() };
    if (op === 'in') { const values = [words()]; while (t[i] === '|') { i++; values.push(words()); } return { op, col, values }; }
    if (op === '>' || op === '>=') { const n = Number(t[i++]); if (Number.isNaN(n)) throw new Error(`guest rule "${src}": not a number`); return { op, col, n }; }
    throw new Error(`guest rule "${src}": unknown operator "${op}"`);
  };
  const and = (): Node => { let a = term(); while (t[i] === 'AND') { i++; a = { op: 'and', a, b: term() }; } return a; };
  const or = (): Node => { let a = and(); while (t[i] === 'OR') { i++; a = { op: 'or', a, b: and() }; } return a; };
  const node = t.length ? or() : null;
  if (i < t.length) throw new Error(`guest rule "${src}": unexpected "${t[i]}"`);
  cache.set(src, node);
  return node;
}

function column(r: Recipe, col: string): string | number | string[] {
  if (col in r.cost) return r.cost[col as keyof Recipe['cost']];
  switch (col) {
    case 'course': return r.course;
    case 'points': return r.points;
    case 'station': return r.station;
    case 'subtitle': return r.subtitle;
    case 'diet': return r.diet;
    case 'cuisine': return r.cuisine;
    case 'fusion': return r.fusion ? 'yes' : 'no';
    case 'allergens': return r.allergens;
    case 'power': return r.power;
    case 'name': return r.name;
    default: throw new Error(`guest rule: unknown column "${col}"`);
  }
}

function test(n: Node, r: Recipe): boolean {
  if ('a' in n) return n.op === 'and' ? test(n.a, r) && test(n.b, r) : test(n.a, r) || test(n.b, r);
  const v = column(r, n.col);
  const same = (a: string | number, b: string) => String(a).toLowerCase() === b.toLowerCase();
  switch (n.op) {
    case '=': return !Array.isArray(v) && same(v, n.value);
    case '!=': return Array.isArray(v) || !same(v, n.value);
    case 'in': return !Array.isArray(v) && n.values.some((x) => same(v, x));
    case '>': return Number(v) > n.n;
    case '>=': return Number(v) >= n.n;
    case 'has': return Array.isArray(v)
      ? v.some((x) => same(x, n.value))
      : String(v).toLowerCase().includes(n.value.toLowerCase());
  }
}

/** True when the recipe matches the rule. An empty rule matches nothing. */
export function matches(rule: string, r: Recipe): boolean {
  const node = parseRule(rule.trim());
  return node ? test(node, r) : false;
}
