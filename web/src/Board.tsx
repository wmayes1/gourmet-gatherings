// The play screen: one room seen from above. A dining table with the guests, a kitchen where chef pawns go on
// burners, racks and shelves, the recipe box, and your own counter with real cards along the bottom edge.
import { useEffect, useState } from 'react';
import { INGREDIENTS, TOKENS, type Action, type Cards, type Recipe, type Table, type Token, type View } from './api.ts';
import { type Go } from './App.tsx';
import { ReviewForm } from './Review.tsx';
import { COURSE, EVENING, Feed, HostTools, Icon, Results, SPACES, STATION_NAME, TIMING, TOKEN_NAME, Tok, first, seatStyle, type Post } from './Table.tsx';

type Do = { label: string; primary?: boolean; go: () => void };
const GAIN: Record<string, Token[]> = { pantry: ['staple', 'staple'], fruitbowl: ['fruit'], spicerack: ['spice'], prep: ['veg'], bar: ['alcohol'], computer: ['wild'] };
const COOKS = ['prep', 'bar', 'stove', 'oven', 'fryer', 'icecream'];

export function Play({ t, v, cards, post, go }: { t: Table; v: View; cards: Cards; post: Post; go: Go }) {
  const my = t.mySeat === null ? null : v.players[t.mySeat];
  const names = t.seats.map((s) => s.name);
  const act = (a: Partial<Action>) => post('/actions', { action: a });
  const can = (type: string) => t.legal.filter((a) => a.type === type);
  const myTurn = t.legal.length > 0;
  const choice = myTurn ? v.ctx?.choice ?? null : null;
  const over = v.phase === 'over';
  const [keep, setKeep] = useState<string | null>(null);
  const [log, setLog] = useState(false);
  useEffect(() => setKeep(null), [t.n]);
  useEffect(() => { document.body.classList.add('in-game'); return () => document.body.classList.remove('in-game'); }, []);

  const doFor = (rid: string, from: 'hand' | 'market' | 'prepared'): Do[] => {
    if (choice) return [];
    if (from === 'prepared') return can('serve').some((a) => a.recipe === rid) ? [{ label: 'Serve', primary: true, go: () => act({ type: 'serve', recipe: rid }) }] : [];
    return can('prepare').filter((a) => a.recipe === rid && a.from === from).map((a) => ({ label: a.weaver ? 'As the extra drink' : 'Prepare', primary: !a.weaver, go: () => act(a) }));
  };
  const card = (rid: string, from: 'hand' | 'market' | 'prepared', size: number, tilt = 0) =>
    <GameCard key={from + rid} r={cards.recipes[rid]} cards={cards} react={t.reactions[rid]} does={doFor(rid, from)} size={size} tilt={tilt} />;

  const end = can('endTurn').length > 0;
  const prompt = (): React.ReactNode => {
    if (over) return <b>The evening is over.</b>;
    if (!myTurn) return <span>{t.mySeat === null ? 'Watching. ' : ''}{v.phase === 'draft' ? 'The others are choosing their chefs…' : <>Waiting for <b>{names[v.turn]}</b>…</>}</span>;
    if (v.phase === 'draft') return <b>Choose your chef.</b>;
    if (choice?.kind === 'spare') return <><b>Spare ingredients: take one</b>{INGREDIENTS.map((k) => <button key={k} className="pill" onClick={() => act({ type: 'takeIngredient', ingredient: k })} title={TOKEN_NAME[k]}><Tok kind={k} /></button>)}</>;
    if (choice?.kind === 'search') return <b>Searching the deck…</b>;
    if (choice) return <b>{{ pairing: 'Pairing', ice: 'Icebreaker', second: 'Second helping' }[choice.kind]}: tap a glowing guest.</b>;
    if (!v.ctx) return <><b>Your turn.</b><span>Put a chef to work in the kitchen. {4 - (my?.chefsPlaced ?? 0)} left{v.phase === 'morning' ? ' this morning' : ''}.</span></>;
    if (v.phase === 'serving') return <><b>Dinner is served.</b><span>Tap your prepared dishes to send them out.</span>{end && <button className="pill go" onClick={() => act({ type: 'endTurn' })}>Finished serving</button>}</>;
    return <>
      <b>At the {(STATION_NAME[v.ctx.station ?? ''] ?? 'station').toLowerCase()}.</b>
      <span>{[v.ctx.prepares > 0 && 'Tap a glowing recipe to prepare it', v.ctx.weaverDrink && 'one extra drink allowed', v.ctx.canSearch && 'you may search'].filter(Boolean).join(' · ')}</span>
      {v.ctx.canSearch && can('search').length > 0 && <button className="pill" onClick={() => act({ type: 'search' })}>Search the deck</button>}
      {end && <button className="pill go" onClick={() => act({ type: 'endTurn' })}>Done here</button>}
    </>;
  };

  return (
    <div className="stage">
      <header className="bar">
        <a href="/" onClick={(e) => { e.preventDefault(); go('/'); }} className="back">‹ Tables</a>
        <div className="evening2" aria-label="The evening">
          {['Morning', '1', '2', '3', '4', '5', '6', '7'].map((label, i) => (
            <div key={i} className={`dish ${!over && i === v.round ? 'now' : over || i < v.round ? 'done' : ''}`}>
              <span className="rim">{i === 0 ? '☼' : label}</span><small>{i === 0 ? 'Morning' : EVENING[i] || 'Prep'}</small>
            </div>
          ))}
        </div>
        <button className="pill" onClick={() => setLog(!log)}>{log ? 'Hide' : 'What happened'}</button>
        {t.isHost && <HostTools t={t} v={v} cards={cards} post={post} go={go} />}
      </header>

      <div className="room">
        {/* ---- the dining table ---- */}
        <section className="dining" aria-label="The table">
          <div className="tabletop">
            {v.guests.map((g) => {
              const guest = cards.guests[g];
              const pick = !!choice?.guests?.includes(g);
              const pts = t.guestPoints[g] ?? [];
              const lead = pts.findIndex((p) => p === 7);
              return (
                <div key={g} className={`setting ${pick ? 'pick' : ''}`} onClick={pick ? () => act({ type: 'chooseGuest', guest: g }) : undefined}>
                  <div className="placecard">
                    <div className="who">{guest.name}</div>
                    <div className="likes"><i>adores</i> {guest.loves}</div>
                    {guest.wont && <div className="nope"><i>please, no</i> {guest.wont}</div>}
                  </div>
                  <div className="plate" style={lead >= 0 ? seatStyle(lead) : undefined} title={v.favor[g].map((n, s) => `${names[s]} ${n}`).join(' · ')}>
                    {v.favor[g].flatMap((n, seat) => Array.from({ length: Math.min(n, 6) }, (_, i) => <i key={`${seat}-${i}`} className="cube" style={seatStyle(seat)} />))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {over ? (
          <section className="sheet">
            {v.results && <Results t={t} v={v} cards={cards} />}
            {t.mySeat !== null && <><h2>How was it? <span className="voice">two minutes, saved as you go</span></h2><ReviewForm id={t.id} /></>}
          </section>
        ) : (
          <div className="below">
            {/* ---- the kitchen ---- */}
            <section className={`kitchen2 ${v.phase === 'serving' ? 'closed' : ''}`} aria-label="The kitchen">
              {Object.keys(SPACES).map((key) => {
                const places = choice ? [] : can('place').filter((a) => a.station === key);
                const there = v.spaces[key] ?? [];
                const cap = v.phase === 'morning' ? there.length + (places.length ? 1 : 0) : Math.max(SPACES[key][t.seats.length >= 4 ? 1 : 0], there.length);
                const here = v.ctx?.station === key && v.phase !== 'serving';
                return (
                  <div key={key} className={`st st-${key} ${places.length ? 'open' : ''} ${here ? 'here' : ''}`} style={{ gridArea: key }}
                    onClick={places.length === 1 ? () => act(places[0]) : undefined} role={places.length === 1 ? 'button' : undefined}>
                    <div className="tape">{STATION_NAME[key]}</div>
                    <div className="gain">
                      {key === 'fridge'
                        ? (['meat', 'dairy'] as Token[]).map((k) => {
                          const a = places.find((p) => p.take === k);
                          return <button key={k} className={`take ${a ? 'can' : ''}`} disabled={!a} onClick={(e) => { e.stopPropagation(); if (a) act(a); }} title={`Take ${k}`}><Tok kind={k} /></button>;
                        })
                        : (GAIN[key] ?? []).map((k, i) => <Tok key={i} kind={k} />)}
                      {COOKS.includes(key) && <span className="cook"><Icon name="prepared" />cook</span>}
                      {key === 'computer' && <span className="cook"><Icon name="search" />search</span>}
                    </div>
                    <div className="slots">
                      {Array.from({ length: cap }, (_, i) => there[i] !== undefined
                        ? <span key={i} className="pawn" style={seatStyle(there[i])} title={names[there[i]]}><Icon name="chef" /></span>
                        : <span key={i} className={`slot ${places.length && i === there.length ? 'next' : ''}`} />)}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* ---- the recipe box ---- */}
            <section className="box" aria-label="Recipe box">
              <div className="tape big">Recipe box <small>anyone may cook these</small></div>
              <div className="spread">
                {v.market.map((id) => card(id, 'market', 128))}
                <div className="deck" title={`${v.deckCount} recipes in the deck`}><span>{v.deckCount}</span></div>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ---- the other chefs ---- */}
      <aside className="rail">
        {v.players.filter((p) => p.seat !== t.mySeat).map((p) => (
          <div key={p.seat} className={`rival ${!over && v.phase !== 'draft' && v.turn === p.seat ? 'turn' : ''}`}>
            <span className="pawn big" style={seatStyle(p.seat)}><Icon name="chef" /></span>
            <div className="grow">
              <div className="rname">{names[p.seat]}{!over && p.seat === v.firstPlayer && <small> · first</small>}</div>
              <div className="rchef" title={p.chef ? cards.chefs[p.chef].ability : undefined}>{p.chef ? cards.chefs[p.chef].name : v.phase === 'draft' ? 'choosing…' : ''}</div>
              <div className="rtok">{TOKENS.filter((k) => p.inv[k]).map((k) => <span key={k}><Tok kind={k} />{p.inv[k]}</span>)}</div>
              {p.prepared.length > 0 && <div className="rdish">{p.prepared.map((d) => { const r = cards.recipes[d.id]; return <span key={d.id} className={`chipdish c-${r.course}`} title={`${COURSE[r.course]} · ${r.points} points · prepared, not served yet`}>{r.name}</span>; })}</div>}
              {p.served.length > 0 && <div className="rserved">{p.served.length} served</div>}
            </div>
            <div className="rscore">{p.score}</div>
          </div>
        ))}
        <div className="menu-cards">
            {v.themes.map((id) => <div key={id} className="tent"><i>tonight's theme</i><b>{cards.themes[id].name}</b><span>{cards.themes[id].condition}</span><em>{cards.themes[id].points}{cards.themes[id].points.startsWith('+') ? ' each' : ''}</em></div>)}
        </div>
        {log && <div className="logbox"><Feed t={t} cards={cards} names={names} /></div>}
      </aside>

      {/* ---- your counter ---- */}
      <footer className="tray">
        <div className={`say ${myTurn ? 'mine' : ''}`} role="status">{prompt()}</div>
        {my && !over && (
          <div className="counter">
            <div className="mine">
              <div className="row"><span className="pawn big" style={seatStyle(my.seat)}><Icon name="chef" /></span><div><div className="rname">You{my.seat === v.firstPlayer && <small> · first</small>}</div><div className="rchef">{my.chef ? cards.chefs[my.chef].name : ''}</div></div><div className="rscore">{my.score}</div></div>
              {my.chef && <div className="ability">{cards.chefs[my.chef].ability}</div>}
              <div className="larder">{TOKENS.map((k) => <span key={k} className={my.inv[k] ? '' : 'none'}><Tok kind={k} /><b>{my.inv[k]}</b></span>)}</div>
            </div>
            {my.prepared.length > 0 && (
              <div className="pass"><div className="tape">ready to serve</div><div className="spread">{my.prepared.map((d) => card(d.id, 'prepared', 104))}</div></div>
            )}
            <div className="hand"><div className="tape">your hand</div><div className="spread fan">{(my.hand ?? []).map((id, i, all) => card(id, 'hand', 132, (i - (all.length - 1) / 2) * 2.5))}</div></div>
          </div>
        )}
      </footer>

      {/* ---- moments that take over the table ---- */}
      {v.phase === 'draft' && my && my.chefOptions.length > 0 && (
        <div className="veil"><div className="moment">
          <h2>Who's cooking tonight? <span className="voice">keep one</span></h2>
          <div className="spread">
            {my.chefOptions.map((c, i) => (
              <button key={c} className="chefcard" onClick={() => act({ type: 'chooseChef', chef: c })} style={{ '--tint': ['#E7B9A6', '#C8D4AE', '#E9D08F', '#B7CDD6'][i % 4] } as React.CSSProperties}>
                <span className="portrait"><Icon name="chef" /></span>
                <i>in the kitchen</i><b>{cards.chefs[c].name}</b><span>{cards.chefs[c].ability}</span>
                <span className="starts"><i>starts with</i>{cards.chefs[c].start.map((k, j) => <Tok key={j} kind={k as Token} />)}</span>
              </button>
            ))}
          </div>
        </div></div>
      )}
      {choice?.kind === 'search' && my && (
        <div className="veil"><div className="moment">
          <h2>From the deck <span className="voice">{keep ? 'now tap the card in your hand to give up' : 'tap one to keep, or keep none'}</span></h2>
          <div className="spread">
            {choice.cards!.map((id) => <GameCard key={id} r={cards.recipes[id]} cards={cards} react={t.reactions[id]} does={[]} size={170} chosen={id === keep} onPick={() => setKeep(id === keep ? null : id)} />)}
          </div>
          {keep && <><h3>Your hand</h3><div className="spread">{(my.hand ?? []).map((id) => <GameCard key={id} r={cards.recipes[id]} cards={cards} react={t.reactions[id]} size={150} does={[{ label: 'Give up', primary: true, go: () => act({ type: 'searchKeep', keep, give: id }) }]} />)}</div></>}
          <div><button className="pill" onClick={() => act({ type: 'searchKeep', keep: null, give: null })}>Keep none</button></div>
        </div></div>
      )}
    </div>
  );
}

/** A recipe as a card you can hold. Course, points, picture, power, cost and station read first. */
export function GameCard({ r, cards, react, does, size, tilt = 0, chosen, onPick }: {
  r: Recipe; cards: Cards; react?: { loves: string[]; wont: string[] }; does: Do[]; size: number; tilt?: number; chosen?: boolean; onPick?: () => void;
}) {
  const power = cards.powers[r.power];
  const [noArt, setNoArt] = useState(!r.art);
  const one = does.length === 1 ? does[0] : null;
  const click = onPick ?? one?.go;
  const guests = (ids: string[]) => ids.map((g) => first(cards.guests[g].name)).join(', ');
  return (
    <div className={`gc c-${r.course} ${does.length || onPick ? 'live' : ''} ${chosen ? 'chosen' : ''}`} onClick={click} role={click ? 'button' : undefined} tabIndex={click ? 0 : undefined}
      onKeyDown={click ? (e) => { if (e.key === 'Enter') click(); } : undefined}
      style={{ '--cw': `${size}px`, '--tilt': `${tilt}deg` } as React.CSSProperties}>
      <div className="gc-top">
        <span className="gc-course"><Icon name={r.course} />{COURSE[r.course]}</span>
        <span className="gc-name">{r.name}</span>
        {r.subtitle && <span className="gc-sub">{r.subtitle}</span>}
        <span className="gc-pts">{r.points}</span>
      </div>
      <div className="gc-art">{!noArt && <img src={`/art/recipes/${r.art}`} alt="" onError={() => setNoArt(true)} />}</div>
      <div className="gc-body">
        {power
          ? <div className="gc-power"><b>{power.name}</b> <i>{TIMING[power.timing]}</i><span>{power.text.replace('{twin}', r.twin || 'its twin')}</span></div>
          : r.quote && <div className="gc-quote">{r.quote}</div>}
        {react && (react.loves.length > 0 || react.wont.length > 0) && (
          <div className="gc-react">{react.loves.length > 0 && <span className="yes">♥ {guests(react.loves)}</span>}{react.wont.length > 0 && <span className="no">✕ {guests(react.wont)}</span>}</div>
        )}
      </div>
      <div className="gc-foot">
        <span className="gc-cost">{INGREDIENTS.flatMap((k) => Array.from({ length: r.cost[k] ?? 0 }, (_, i) => <Tok key={k + i} kind={k} />))}</span>
        <span className="gc-at"><Icon name={r.station} />{STATION_NAME[r.station].replace(' maker', '').replace('Deep ', '').replace(' station', '')}</span>
      </div>
      {does.length > 1 && <div className="gc-does">{does.map((d, i) => <button key={i} className={`pill ${d.primary ? 'go' : ''}`} onClick={(e) => { e.stopPropagation(); d.go(); }}>{d.label}</button>)}</div>}
      {one && <div className="gc-hint">{one.label}</div>}
    </div>
  );
}
