import { useEffect, useRef, useState } from 'react';
import { api, TOKENS, type Cards, type Me, type Table, type Token, type View } from './api.ts';
import { Avatar, toast, type Go } from './App.tsx';
import { ICONS } from './icons.ts';
import { Play } from './Board.tsx';

export const WASH: Record<Token, string> = { staple: '#F2DC8C', dairy: '#FFFFFF', meat: '#EDB0A6', veg: '#BFD9A8', fruit: '#F0B9CF', spice: '#F3C491', alcohol: '#C9C2BA', wild: '#D2BFE6' };
const INK: Record<Token, string> = { staple: '#D29A12', dairy: '#4F86CF', meat: '#C9453D', veg: '#4C9A4A', fruit: '#D9569A', spice: '#E07A1A', alcohol: '#6B4A8C', wild: '#7E4FB8' };
export const TOKEN_NAME: Record<Token, string> = { staple: 'staple', dairy: 'dairy', meat: 'meat', veg: 'vegetable', fruit: 'fruit', spice: 'spice', alcohol: 'alcohol', wild: 'wild' };
export const COURSE: Record<string, string> = { appetizer: 'Appetizer', main: 'Main', side: 'Side', dessert: 'Dessert', drink: 'Drink' };
export const STATIONS: [string, string][] = [
  ['pantry', 'Pantry'], ['fridge', 'Refrigerator'], ['fruitbowl', 'Fruit bowl'], ['spicerack', 'Spice rack'], ['prep', 'Prep station'], ['bar', 'Bar'],
  ['stove', 'Stove'], ['oven', 'Oven'], ['fryer', 'Deep fryer'], ['icecream', 'Ice cream maker'], ['computer', 'Cookbook'],
];
export const STATION_NAME = Object.fromEntries(STATIONS.map(([k, n]) => [k, n]));
export const SPACES: Record<string, [number, number]> = { pantry: [1, 2], fridge: [3, 5], fruitbowl: [2, 2], spicerack: [1, 2], prep: [2, 3], bar: [1, 2], stove: [2, 2], oven: [2, 2], fryer: [1, 1], icecream: [1, 1], computer: [1, 1] };
// The Bar has its second space from 3 players (the engine's `capacity`).
export const spacesAt = (key: string, players: number) => (key === 'bar' && players === 3 ? 2 : SPACES[key][players >= 4 ? 1 : 0]);
export const EVENING = ['', '', '', 'Appetizers', 'Appetizers', 'Mains & sides', 'Mains & sides', 'Dessert'];
export const TIMING: Record<string, string> = { prepared: 'when prepared', served: 'when served', endnight: 'at the end of the night' };

export function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] ?? '' }} />;
}
export function Tok({ kind }: { kind: Token }) {
  return <span className="tok" style={{ '--w': WASH[kind], '--tk': INK[kind] } as React.CSSProperties} title={TOKEN_NAME[kind]}><Icon name={kind} /></span>;
}
export const seatStyle = (seat: number) => ({ '--c': `var(--seat${seat})` }) as React.CSSProperties;
export const first = (name: string) => name.split(' ')[0];

export function TablePage({ id, cards, go }: { id: string; cards: Cards; me: Me; go: Go }) {
  const [t, setT] = useState<Table | null>(null);
  const [error, setError] = useState('');
  const latest = useRef<Table | null>(null);
  latest.current = t;

  // Load, then wait on the server for changes (long poll).
  useEffect(() => {
    let live = true;
    (async () => {
      try { const first = await api<Table>('GET', `/games/${id}`); if (live) setT(first); } catch (e) { if (live) setError((e as Error).message); return; }
      while (live) {
        const cur = latest.current;
        try {
          const next = await api<Table>('GET', `/games/${id}/wait?since=${cur?.n ?? -1}&seats=${cur?.seats.length ?? 0}`);
          if (live && (next.n !== latest.current?.n || next.seats.length !== latest.current?.seats.length || next.status !== latest.current?.status)) setT(next);
        } catch { await new Promise((r) => setTimeout(r, 3000)); }
      }
    })();
    return () => { live = false; };
  }, [id]);

  const post = async (path: string, body?: unknown) => {
    try { setT(await api<Table>('POST', `/games/${id}${path}`, body ?? {})); } catch (e) { toast((e as Error).message); }
  };
  if (error) return <p className="t2">{error}</p>;
  if (!t) return null;
  if (t.status === 'lobby' || !t.view) return <Lobby t={t} post={post} go={go} />;
  return <Play t={t} v={t.view} cards={cards} post={post} go={go} />;
}

function Lobby({ t, post, go }: { t: Table; post: (p: string, b?: unknown) => Promise<void>; go: Go }) {
  const seated = t.mySeat !== null;
  return (
    <>
      <div className="page-head"><a href="/" onClick={(e) => { e.preventDefault(); go('/'); }} className="t3">Tables</a><h1>{t.name}</h1><span className="chip">Gathering</span></div>
      <div className="two">
        <div className="stack">
          <div className="rows">
            {t.seats.map((s) => (
              <div key={s.seat}>
                <Avatar name={s.name} picture={s.picture} seat={s.seat} />
                <div className="grow">{s.name}{s.me && <span className="t3"> · you</span>}</div>
                {(t.isHost || s.me) && <button className="btn quiet small" onClick={() => post('/leave', { seat: s.seat })}>{s.me ? 'Leave' : 'Remove'}</button>}
              </div>
            ))}
            {!t.seats.length && <div className="t2">Nobody is seated yet.</div>}
          </div>
          <p className="t3">2 to 5 chefs. {t.chefs ? 'Chef abilities are on.' : 'First game: no chef abilities.'} This page updates by itself as friends sit down.</p>
        </div>
        <div className="stack">
          {!seated && t.seats.length < 5 && <div><button className={`btn ${t.isHost ? '' : 'primary'}`} onClick={() => post('/join')}>Take a seat</button></div>}
          {t.isHost && (
            <>
              {t.seats.length < 5 && <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><span className="t2">Add a practice bot:</span>
                {(['easy', 'normal', 'hard'] as const).map((level) => <button key={level} className="btn" onClick={() => post('/bots', { level })} title={{ easy: 'Plays more or less at random', normal: 'Cooks and serves sensibly', hard: 'Plays for guests and themes, and searches the cookbook' }[level]}>{level[0].toUpperCase() + level.slice(1)}</button>)}</div>}
              <div><button className="btn primary" disabled={t.seats.length < 2} onClick={() => post('/start')}>Start the evening</button></div>
              {t.seats.length < 2 && <p className="t3">A table needs at least 2 chefs.</p>}
            </>
          )}
          {!t.isHost && seated && <p className="t2">You're seated. The host starts the evening.</p>}
        </div>
      </div>
    </>
  );
}

export type Post = (p: string, b?: unknown) => Promise<void>;

export function Feed({ t, cards, names }: { t: Table; cards: Cards; names: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [t.n]);
  const who = (s: unknown) => <b>{names[s as number] ?? 'Someone'}</b>;
  const rec = (id: unknown) => cards.recipes[id as string]?.name ?? 'a dish';
  const g = (id: unknown) => cards.guests[id as string]?.name ?? 'a guest';
  const line = (e: { type: string; [k: string]: any }): React.ReactNode => {
    switch (e.type) {
      case 'choseChef': return <>{who(e.seat)} will cook as {cards.chefs[e.chef]?.name}.</>;
      case 'phase': return <b>{e.phase === 'over' ? 'The evening is over.' : e.phase === 'morning' ? 'Morning.' : e.phase === 'serving' ? `Round ${e.round}: dinner is served.` : `Round ${e.round}.`}</b>;
      case 'placed': return <>{who(e.seat)} went to the {STATION_NAME[e.station]}.</>;
      case 'sous': return <>{who(e.seat)} squeezed into a full station.</>;
      case 'prepared': return <>{who(e.seat)} prepared {rec(e.recipe)}{e.from === 'market' ? ' from the recipe box' : ''}.</>;
      case 'served': return <>{who(e.seat)} served {rec(e.recipe)} for {e.points}.</>;
      case 'loved': return <>{g(e.guest)} loved it.</>;
      case 'refused': return <>{g(e.guest)} would not have it{e.lost ? ' and handed a marker back' : ''}.</>;
      case 'bonus': return <>+{e.n} ({{ early: 'served in the first round of its course', crowd: 'crowd-pleaser', hot: 'hot from the oven', sorceress: 'Ice Cream Sorceress' }[e.why as string] ?? e.why}).</>;
      case 'power': return e.guest ? <>{g(e.guest)} took another marker from {who(e.seat)}.</> : e.token ? <>{who(e.seat)} took a spare {TOKEN_NAME[e.token as Token]}.</> : null;
      case 'marketCleared': return <>{(e.recipes as string[]).length === 1 ? rec((e.recipes as string[])[0]) : `${(e.recipes as string[]).length} recipes`} left the recipe box: too late to serve.</>;
      case 'chef': return <span className="chefpower">{cards.chefs[e.chef as string]?.name}: {e.what as string}.</span>;
      case 'searching': return <>{who(e.seat)} searched the deck.</>;
      case 'undone': return <>The host took back the last move.</>;
      case 'adjusted': return <>The host adjusted {who(e.seat)}'s {e.what} by {e.delta > 0 ? '+' : ''}{e.delta}.</>;
      default: return null;
    }
  };
  const lines = t.feed.flatMap((f) => [...f.events.filter((e) => e.type === 'served'), ...f.events.filter((e) => e.type !== 'served')].map((e, i) => ({ key: `${f.n}-${i}`, node: line(e) }))).filter((l) => l.node);
  return <div className="feed" ref={box}>{lines.length ? lines.map((l) => <div key={l.key}>{l.node}</div>) : <span>Nothing yet.</span>}</div>;
}

export function Results({ t, v, cards }: { t: Table; v: View; cards: Cards }) {
  const rows = [...v.results!].sort((a, b) => a.place - b.place);
  return (
    <section>
      <h2>{rows.filter((r) => r.place === 1).map((r) => t.seats[r.seat].name).join(' and ')} hosted the best evening</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="results">
          <thead><tr><th>Chef</th><th>Dishes</th><th>Guests</th><th>Themes</th><th>Twins</th><th>Total</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.seat}>
                <td><span className="row"><span className="dot" style={seatStyle(r.seat)} />{t.seats[r.seat].name}</span></td>
                <td>{r.dishes}</td><td>{r.guests}</td><td>{r.themes}</td><td>{r.twins}{r.adjust ? ` (${r.adjust > 0 ? '+' : ''}${r.adjust} host)` : ''}</td><td className="total">{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Favourite chef</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="results">
          <thead><tr><th>Guest</th>{t.seats.map((s) => <th key={s.seat}>{first(s.name)}</th>)}</tr></thead>
          <tbody>
            {v.guests.map((g) => (
              <tr key={g}><td>{cards.guests[g].name}</td>{v.favor[g].map((n, s) => <td key={s}>{n ? <>{n} <span className="t3">({t.guestPoints[g]?.[s] ?? 0} pts)</span></> : '–'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function HostTools({ t, v, cards, post, go }: { t: Table; v: View; cards: Cards; post: Post; go: Go }) {
  const [open, setOpen] = useState(false);
  const [seat, setSeat] = useState(0);
  const [what, setWhat] = useState('score');
  const [token, setToken] = useState<Token>('staple');
  const [guest, setGuest] = useState(v.guests[0]);
  const [delta, setDelta] = useState(1);
  return (
    <div className="menu">
      <button className="btn quiet" aria-expanded={open} onClick={() => setOpen(!open)}>Host tools</button>
      {open && (
        <div>
          <button className="btn" onClick={() => post('/undo')}>Take back the last move</button>
          <div className="t3">Fix something by hand (it is recorded):</div>
          <select value={seat} onChange={(e) => setSeat(Number(e.target.value))} aria-label="Chef">{t.seats.map((s) => <option key={s.seat} value={s.seat}>{s.name}</option>)}</select>
          <select value={what} onChange={(e) => setWhat(e.target.value)} aria-label="What to fix"><option value="score">Score</option><option value="inventory">Ingredients</option><option value="favor">Markers on a guest</option></select>
          {what === 'inventory' && <select value={token} onChange={(e) => setToken(e.target.value as Token)} aria-label="Ingredient">{TOKENS.map((k) => <option key={k} value={k}>{TOKEN_NAME[k]}</option>)}</select>}
          {what === 'favor' && <select value={guest} onChange={(e) => setGuest(e.target.value)} aria-label="Guest">{v.guests.map((g) => <option key={g} value={g}>{cards.guests[g].name}</option>)}</select>}
          <div className="row"><input type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} aria-label="Add or take away" /><button className="btn" onClick={() => post('/adjust', { seat, what, token, guest, delta })}>Apply</button></div>
          <button className="btn quiet" onClick={() => go(`/t/${t.id}/report`)}>Play data and reviews</button>
        </div>
      )}
    </div>
  );
}
