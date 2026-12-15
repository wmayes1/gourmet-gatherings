import { useEffect, useRef, useState } from 'react';
import { api, INGREDIENTS, TOKENS, type Action, type Cards, type Me, type Recipe, type Table, type Token, type View } from './api.ts';
import { Avatar, toast, type Go } from './App.tsx';
import { ICONS } from './icons.ts';
import { ReviewForm } from './Review.tsx';

const WASH: Record<Token, string> = { staple: '#F2DC8C', dairy: '#FFFFFF', meat: '#EDB0A6', veg: '#BFD9A8', fruit: '#F0B9CF', spice: '#F3C491', alcohol: '#C9C2BA', wild: '#D2BFE6' };
const TOKEN_NAME: Record<Token, string> = { staple: 'staple', dairy: 'dairy', meat: 'meat', veg: 'vegetable', fruit: 'fruit', spice: 'spice', alcohol: 'alcohol', wild: 'wild' };
const COURSE: Record<string, string> = { appetizer: 'Appetizer', main: 'Main', side: 'Side', dessert: 'Dessert', drink: 'Drink' };
const STATIONS: [string, string, string][] = [
  ['pantry', 'Pantry', 'Take 2 staples'], ['fridge', 'Refrigerator', 'Take 1 meat or 1 dairy'], ['fruitbowl', 'Fruit bowl', 'Take 1 fruit'],
  ['spicerack', 'Spice rack', 'Take 1 spice'], ['prep', 'Prep station', 'Take 1 vegetable, then you may prepare a Prep recipe'],
  ['bar', 'Bar', 'Take 1 alcohol, then you may prepare a Bar recipe'], ['stove', 'Stove', 'Prepare a Stove recipe'], ['oven', 'Oven', 'Prepare an Oven recipe'],
  ['fryer', 'Deep fryer', 'Prepare a Fryer recipe'], ['icecream', 'Ice cream maker', 'Prepare an Ice Cream recipe'], ['computer', 'Cookbook', 'Take 1 wild, then you may Search'],
];
const STATION_NAME = Object.fromEntries(STATIONS.map(([k, n]) => [k, n]));
const SPACES: Record<string, [number, number]> = { pantry: [1, 2], fridge: [3, 5], fruitbowl: [2, 2], spicerack: [1, 2], prep: [2, 3], bar: [1, 2], stove: [2, 2], oven: [2, 2], fryer: [1, 1], icecream: [1, 1], computer: [1, 1] };
const EVENING = ['', '', '', 'Appetizers', 'Appetizers', 'Mains & sides', 'Mains & sides', 'Dessert'];
const TIMING: Record<string, string> = { prepared: 'when prepared', served: 'when served', endnight: 'at the end of the night' };

export function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] ?? '' }} />;
}
export function Tok({ kind }: { kind: Token }) {
  return <span className="tok" style={{ '--w': WASH[kind] } as React.CSSProperties} title={TOKEN_NAME[kind]}><Icon name={kind} /></span>;
}
const seatStyle = (seat: number) => ({ '--c': `var(--seat${seat})` }) as React.CSSProperties;
const first = (name: string) => name.split(' ')[0];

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
              {t.seats.length < 5 && <div><button className="btn" onClick={() => post('/bots')}>Add a practice bot</button></div>}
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

type Post = (p: string, b?: unknown) => Promise<void>;

function Play({ t, v, cards, post, go }: { t: Table; v: View; cards: Cards; post: Post; go: Go }) {
  const my = t.mySeat === null ? null : v.players[t.mySeat];
  const names = t.seats.map((s) => s.name);
  const act = (a: Partial<Action>) => post('/actions', { action: a });
  const legal = t.legal;
  const can = (type: string) => legal.filter((a) => a.type === type);
  const myTurn = legal.length > 0;
  const choice = myTurn ? v.ctx?.choice ?? null : null;
  const [keep, setKeep] = useState<string | null>(null);
  useEffect(() => setKeep(null), [t.n]);
  const over = v.phase === 'over';

  // What each visible recipe lets me do right now.
  const actionsFor = (rid: string, from: 'hand' | 'market' | 'prepared') => {
    const out: { label: string; primary?: boolean; go: () => void }[] = [];
    if (choice) return out;
    if (from === 'prepared') { if (can('serve').some((a) => a.recipe === rid)) out.push({ label: 'Serve', primary: true, go: () => act({ type: 'serve', recipe: rid }) }); return out; }
    for (const a of can('prepare')) if (a.recipe === rid && a.from === from) out.push({ label: a.weaver ? 'Prepare as the extra drink' : 'Prepare', primary: !a.weaver, go: () => act(a) });
    return out;
  };

  const prompt = (): React.ReactNode => {
    if (over) return <><strong>The evening is over.</strong><span className="t2">Scores are below.</span></>;
    if (!myTurn) return <span className="t2">{t.mySeat === null ? 'Watching. ' : ''}Waiting for {v.phase === 'draft' ? 'chefs to be chosen' : names[v.turn]}.</span>;
    if (v.phase === 'draft') return <strong>Choose your chef.</strong>;
    if (choice?.kind === 'spare') return <><strong>Spare ingredients: take one.</strong>{INGREDIENTS.map((k) => <button key={k} className="btn small" onClick={() => act({ type: 'takeIngredient', ingredient: k })}><span className="row" style={{ gap: 6 }}><Tok kind={k} />{TOKEN_NAME[k]}</span></button>)}</>;
    if (choice?.kind === 'search') return <><strong>Search.</strong><span className="t2">{keep ? 'Now pick the card in your hand to swap out.' : 'Pick one of the three to keep, or keep none.'}</span><button className="btn small" onClick={() => act({ type: 'searchKeep', keep: null, give: null })}>Keep none</button></>;
    if (choice) return <><strong>{{ pairing: 'Pairing', ice: 'Icebreaker', second: 'Second helping' }[choice.kind]}: choose a guest.</strong>{choice.guests!.map((g) => <button key={g} className="btn small" onClick={() => act({ type: 'chooseGuest', guest: g })}>{cards.guests[g].name}</button>)}</>;
    const end = can('endTurn').length > 0;
    if (!v.ctx) return <><strong>Your turn.</strong><span className="t2">Place a chef in the kitchen ({4 - (my?.chefsPlaced ?? 0)} left{v.phase === 'morning' ? ', Morning: every station is open' : ''}).</span></>;
    if (v.phase === 'serving') return <><strong>Serve your dishes.</strong><span className="t2">Any order, as many as you like.</span>{end && <button className="btn primary small" onClick={() => act({ type: 'endTurn' })}>Finished serving</button>}</>;
    return <>
      <strong>At the {STATION_NAME[v.ctx.station ?? ''] ?? 'station'}.</strong>
      <span className="t2">{[v.ctx.prepares > 0 && 'You may prepare a recipe here', v.ctx.weaverDrink && 'you may prepare one extra drink', v.ctx.canSearch && 'you may Search'].filter(Boolean).join('; ') || 'Nothing more to do'}.</span>
      {v.ctx.canSearch && can('search').length > 0 && <button className="btn small" onClick={() => act({ type: 'search' })}>Search</button>}
      {end && <button className="btn primary small" onClick={() => act({ type: 'endTurn' })}>Done with this chef</button>}
    </>;
  };

  const card = (rid: string, from: 'hand' | 'market' | 'prepared' | 'search', mini = false) => {
    let actions = from === 'search' ? [] : actionsFor(rid, from);
    let onPick: (() => void) | undefined;
    if (choice?.kind === 'search') {
      if (from === 'search') onPick = () => setKeep(rid === keep ? null : rid);
      if (from === 'hand' && keep) actions = [{ label: 'Swap this one out', primary: true, go: () => act({ type: 'searchKeep', keep, give: rid }) }];
    }
    return <RecipeCard key={from + rid} r={cards.recipes[rid]} cards={cards} react={t.reactions[rid]} actions={actions} mini={mini} chosen={rid === keep} onPick={onPick} />;
  };

  return (
    <>
      <div className="page-head">
        <a href="/" onClick={(e) => { e.preventDefault(); go('/'); }} className="t3">Tables</a>
        <h1>{t.name}</h1>
        <span className="grow" />
        {t.isHost && <HostTools t={t} v={v} cards={cards} post={post} go={go} />}
      </div>
      <div className="table">
        <div className="stack" style={{ gap: 'var(--s5)' }}>
          <div className="evening" aria-label="The evening">
            {['Morning', '1', '2', '3', '4', '5', '6', '7'].map((label, i) => (
              <div key={i} className={over ? 'past' : i === v.round ? 'now' : i < v.round ? 'past' : ''}><b>{i === 0 ? '☼' : label}</b><span>{i === 0 ? 'Morning' : EVENING[i] || 'Prep'}</span></div>
            ))}
          </div>
          <div className={`prompt ${myTurn ? 'mine' : ''} ${over ? 'still' : ''}`} role="status">{prompt()}</div>

          {over && v.results && <Results t={t} v={v} cards={cards} />}
          {over && t.mySeat !== null && <section><h2>How was it? <span className="voice">two minutes, saved as you go</span></h2><ReviewForm id={t.id} /></section>}

          {v.phase === 'draft' && my && my.chefOptions.length > 0 && (
            <section>
              <h2>Your chef <span className="voice">keep one</span></h2>
              <div className="cards">
                {my.chefOptions.map((c) => (
                  <div key={c} className="paper recipe">
                    <div className="name">{cards.chefs[c].name}</div>
                    <div className="power" style={{ borderTop: 0 }}>{cards.chefs[c].ability}</div>
                    <div className="cost"><span className="voice" style={{ margin: 0 }}>starts with</span>{cards.chefs[c].start.map((k, i) => <Tok key={i} kind={k as Token} />)}</div>
                    <div className="act"><button className="btn primary small" onClick={() => act({ type: 'chooseChef', chef: c })}>Keep {first(cards.chefs[c].name)}</button></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2>The table <span className="voice">your guests</span></h2>
            <div className="guests">
              {v.guests.map((g) => {
                const guest = cards.guests[g];
                const pick = choice?.guests?.includes(g);
                return (
                  <div key={g} className={`paper guest ${pick ? 'pick' : ''}`} onClick={pick ? () => act({ type: 'chooseGuest', guest: g }) : undefined}>
                    <div className="name">{guest.name}</div>
                    <div className="voice">adores</div><div className="rule">{guest.loves}</div>
                    {guest.wont && <><div className="voice">please, no</div><div className="rule">{guest.wont}</div></>}
                    <div className="markers">
                      {v.favor[g].map((n, seat) => n > 0 && <span key={seat} className="marker" style={seatStyle(seat)} title={`${names[seat]}: ${n} marker${n === 1 ? '' : 's'}, worth ${t.guestPoints[g]?.[seat] ?? 0} if the night ended now`}>{n}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="themes">
              {v.themes.map((id) => <div key={id}><b>{cards.themes[id].name}</b> <span className="t2">{cards.themes[id].condition} · {cards.themes[id].points}{cards.themes[id].points.startsWith('+') ? ' each' : ' points'}</span></div>)}
            </div>
          </section>

          {my && !over && (
            <section>
              <h2>Your counter</h2>
              <div className="inv">{TOKENS.map((k) => <span key={k} className={my.inv[k] ? '' : 'zero'}><Tok kind={k} />{my.inv[k]}</span>)}</div>
              {my.prepared.length > 0 && <><h3>Prepared, waiting to be served</h3><div className="cards">{my.prepared.map((d) => card(d.id, 'prepared'))}</div></>}
              <h3>Your hand</h3>
              <div className="cards">{(my.hand ?? []).map((id) => card(id, 'hand'))}</div>
            </section>
          )}

          {choice?.kind === 'search' && <section><h2>Search <span className="voice">drawn from the deck</span></h2><div className="cards">{choice.cards!.map((id) => card(id, 'search'))}</div></section>}

          {!over && (
            <section>
              <h2>The kitchen <span className="voice">{v.phase === 'serving' ? 'closed while dinner is served' : 'one chef per space'}</span></h2>
              <div className="kitchen">
                {STATIONS.map(([key, name, does]) => {
                  const places = choice ? [] : can('place').filter((a) => a.station === key);
                  const cap = SPACES[key][t.seats.length >= 4 ? 1 : 0];
                  const there = v.spaces[key] ?? [];
                  return (
                    <div key={key} className={`station ${v.ctx?.station === key && v.phase !== 'serving' ? 'here' : ''}`}>
                      <div className="head"><Icon name={key} />{name}</div>
                      <div className="does">{does}</div>
                      <div className="spaces">
                        {v.phase === 'morning'
                          ? there.map((s, i) => <i key={i} style={seatStyle(s)} />)
                          : Array.from({ length: Math.max(cap, there.length) }, (_, i) => <i key={i} style={there[i] === undefined ? undefined : seatStyle(there[i])} />)}
                      </div>
                      {places.length > 0 && (
                        <div className="go">
                          {places.map((a, i) => <button key={i} className="btn small" onClick={() => act(a)}>{a.take ? `Take ${a.take}` : 'Go here'}</button>)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {!over && <section><h2>Recipe box <span className="voice">anyone may prepare these · {v.deckCount} in the deck</span></h2><div className="cards">{v.market.map((id) => card(id, 'market'))}</div></section>}

        </div>

        <aside className="stack" style={{ gap: 'var(--s5)' }}>
          <section>
            <h2>Chefs</h2>
            <div>
              {v.players.map((p) => (
                <div key={p.seat} className="chefrow">
                  <div className="row">
                    <Avatar name={names[p.seat]} picture={t.seats[p.seat].picture} seat={p.seat} />
                    <div className="grow">
                      <div style={{ fontWeight: 650 }}>{names[p.seat]}{p.seat === t.mySeat && <span className="t3"> · you</span>}</div>
                      <div className="t3">{p.chef ? cards.chefs[p.chef].name : v.phase === 'draft' ? 'choosing a chef' : 'no chef ability'}{!over && p.seat === v.firstPlayer && ' · first player'}</div>
                    </div>
                    <div className="score num" title="Points from dishes so far">{p.score}</div>
                  </div>
                  {p.chef && <div className="t3">{cards.chefs[p.chef].ability}</div>}
                  {p.seat !== t.mySeat && <div className="inv" style={{ gap: 8 }}>{TOKENS.filter((k) => p.inv[k]).map((k) => <span key={k}><Tok kind={k} />{p.inv[k]}</span>)}</div>}
                  {!over && v.phase !== 'serving' && v.phase !== 'draft' && <div className="t3">{4 - p.chefsPlaced} chef{4 - p.chefsPlaced === 1 ? '' : 's'} left to place</div>}
                  {p.prepared.length > 0 && p.seat !== t.mySeat && <div className="stack" style={{ gap: 6 }}><div className="t3">Prepared</div>{p.prepared.map((d) => card(d.id, 'prepared', true))}</div>}
                  {p.served.length > 0 && <div className="t3">Served: {p.served.map((d) => cards.recipes[d.id].name).join(', ')}</div>}
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2>What happened</h2>
            <Feed t={t} cards={cards} names={names} />
          </section>
        </aside>
      </div>
    </>
  );
}

function RecipeCard({ r, cards, react, actions, mini, chosen, onPick }: {
  r: Recipe; cards: Cards; react?: { loves: string[]; wont: string[] }; actions: { label: string; primary?: boolean; go: () => void }[]; mini?: boolean; chosen?: boolean; onPick?: () => void;
}) {
  const power = cards.powers[r.power];
  const guests = (ids: string[]) => ids.map((g) => first(cards.guests[g].name)).join(', ');
  return (
    <div className={`paper recipe ${mini ? 'mini' : ''} ${chosen ? 'chosen' : ''}`} onClick={onPick} style={onPick ? { cursor: 'pointer' } : undefined}>
      <div className="top">
        <div>
          <div className="course"><Icon name={r.course} />{COURSE[r.course]}{r.subtitle && <small>{r.subtitle}</small>}</div>
          <div className="name">{r.name}</div>
        </div>
        <div className="pts num">{r.points}</div>
      </div>
      {!mini && power && <div className="power"><b>{power.name}</b> <span className="voice" style={{ display: 'inline' }}>{TIMING[power.timing]}</span><br />{power.text.replace('{twin}', r.twin || 'its twin')}</div>}
      <div className="cost">
        {INGREDIENTS.flatMap((k) => Array.from({ length: r.cost[k] ?? 0 }, (_, i) => <Tok key={k + i} kind={k} />))}
        <span className="at"><Icon name={r.station} />{STATION_NAME[r.station]}</span>
      </div>
      {!mini && <div className="meta">{[r.diet, r.cuisine, r.fusion ? 'fusion' : '', r.allergens.length ? `contains ${r.allergens.join(', ').replace('treenut', 'tree nuts')}` : ''].filter(Boolean).join(' · ')}</div>}
      {react && (react.loves.length > 0 || react.wont.length > 0) && (
        <div className="react">
          {react.loves.length > 0 && <div className="yes">♥ {guests(react.loves)}</div>}
          {react.wont.length > 0 && <div className="no">✕ {guests(react.wont)}</div>}
        </div>
      )}
      {actions.length > 0 && <div className="act">{actions.map((a, i) => <button key={i} className={`btn small ${a.primary ? 'primary' : ''}`} onClick={(e) => { e.stopPropagation(); a.go(); }}>{a.label}</button>)}</div>}
    </div>
  );
}

function Feed({ t, cards, names }: { t: Table; cards: Cards; names: string[] }) {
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
      case 'bonus': return <>+{e.n} ({{ crowd: 'crowd-pleaser', hot: 'hot from the oven', sorceress: 'Ice Cream Sorceress' }[e.why as string] ?? e.why}).</>;
      case 'power': return e.guest ? <>{g(e.guest)} took another marker from {who(e.seat)}.</> : e.token ? <>{who(e.seat)} took a spare {TOKEN_NAME[e.token as Token]}.</> : null;
      case 'searching': return <>{who(e.seat)} searched the deck.</>;
      case 'undone': return <>The host took back the last move.</>;
      case 'adjusted': return <>The host adjusted {who(e.seat)}'s {e.what} by {e.delta > 0 ? '+' : ''}{e.delta}.</>;
      default: return null;
    }
  };
  const lines = t.feed.flatMap((f) => [...f.events.filter((e) => e.type === 'served'), ...f.events.filter((e) => e.type !== 'served')].map((e, i) => ({ key: `${f.n}-${i}`, node: line(e) }))).filter((l) => l.node);
  return <div className="feed" ref={box}>{lines.length ? lines.map((l) => <div key={l.key}>{l.node}</div>) : <span>Nothing yet.</span>}</div>;
}

function Results({ t, v, cards }: { t: Table; v: View; cards: Cards }) {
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

function HostTools({ t, v, cards, post, go }: { t: Table; v: View; cards: Cards; post: Post; go: Go }) {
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
