// The play screen: one room seen from above. A dining table with the guests, a kitchen where chef pawns go on
// burners, racks and shelves, the recipe box, and your own counter with real cards along the bottom edge.
import { useEffect, useRef, useState } from 'react';
import { INGREDIENTS, TOKENS, type Action, type Cards, type Recipe, type Table, type Token, type View } from './api.ts';
import { type Go } from './App.tsx';
import { ReviewForm } from './Review.tsx';
import { COURSE, EVENING, Feed, HostTools, Icon, Results, SPACES, spacesAt, STATION_NAME, TIMING, TOKEN_NAME, Tok, first, seatStyle, type Post } from './Table.tsx';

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
  const [menuOf, setMenuOf] = useState<number | null>(null); // whose served dishes are laid out
  const [peek, setPeek] = useState(false); // looking at the table in the middle of a search
  const [tips, setTips] = useState(() => { try { return localStorage.getItem('gg-tips') !== 'off'; } catch { return true; } });
  const flipTips = () => { const on = !tips; setTips(on); try { localStorage.setItem('gg-tips', on ? 'on' : 'off'); } catch { /* not kept */ } };
  const live = t.id !== 'tutorial';
  // A card across the table whenever the round or its half changes, saying what this part of the evening is for.
  const stage = over || v.phase === 'draft' ? '' : `${v.round}-${v.phase === 'serving' ? 'serve' : 'work'}`;
  const [banner, setBanner] = useState<string>('');
  const lastStage = useRef(stage);
  useEffect(() => {
    if (!live || stage === lastStage.current) return;
    lastStage.current = stage; setBanner(stage);
    if (!stage) return;
    const timer = setTimeout(() => setBanner(''), 4200);
    return () => clearTimeout(timer);
  }, [stage, live]);
  useEffect(() => { if (choice?.kind !== 'search') setPeek(false); }, [choice?.kind]);
  // The latest thing my chef's ability did, shown by my name until my next move.
  const myPower = my ? [...t.feed].reverse().slice(0, 6).flatMap((f) => f.events).find((e) => e.type === 'chef' && e.seat === my.seat) : null;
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
    if (choice?.kind === 'search') return <><b>Searching the deck…</b>{peek && <button className="pill go" onClick={() => setPeek(false)}>Back to the cards</button>}</>;
    if (choice) return <b>{{ pairing: 'Pairing', ice: 'Icebreaker', second: 'Second helping' }[choice.kind]}: tap a glowing guest.</b>;
    if (!v.ctx) return <><b>Your turn.</b><span>{v.phase === 'morning' ? 'Morning: stock up. Every station has room for everyone this morning.' : 'Put a chef to work in the kitchen.'}</span><ChefsLeft placed={my?.chefsPlaced ?? 0} seat={my?.seat ?? 0} /></>;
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
            <div key={i} className={`dish ${!over && i === v.round ? 'now' : over || i < v.round ? 'done' : ''}`} title={ROUND_NOTE[i].join(' ')}>
              <span className="rim">{i === 0 ? '☼' : label}{(i === 3 || i === 5) && <em className="plus" title="Food served this round scores 1 more">+1</em>}</span><small>{i === 0 ? 'Morning' : EVENING[i] || 'Prep'}</small>
            </div>
          ))}
        </div>
        <button className={`pill tipsbtn ${tips ? 'on' : ''}`} onClick={flipTips} title="Show or hide what each station does">Station tips</button><button className="pill" onClick={() => setLog(!log)}>{log ? 'Hide' : 'What happened'}</button>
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
                <div key={g} className={`setting guestcard ${pick ? 'pick' : ''}`} style={lead >= 0 ? seatStyle(lead) : undefined} onClick={pick ? () => act({ type: 'chooseGuest', guest: g }) : undefined}>
                  {/* the printed guest card, small: name on the colour block, the portrait with the markers piled on it, loves / won't have below */}
                  <div className="gg-top"><i><Icon name="loves" /></i><b>{guest.name}</b></div>
                  <div className="gg-art"><Art deck="guests" id={g} /></div>
                  <div className="gg-seat" title={v.favor[g].map((n, s) => `${names[s]} ${n}`).join(' · ')}>
                    <div className="pile">
                      {v.favor[g].flatMap((n, seat) => Array.from({ length: Math.min(n, 8) }, (_, i) => <i key={`${seat}-${i}`} className="cube" style={seatStyle(seat)} />))}
                    </div>
                  </div>
                  <div className="gg-band">
                    <div className="yes"><i><Icon name="loves" /></i><span><small>Loves</small>{guest.loves}</span></div>
                    {guest.wont && <div className="no"><i><Icon name="wont" /></i><span><small>Won't have</small>{guest.wont}</span></div>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {over ? (
          <section className="sheet">
            {v.results && <Results t={t} v={v} cards={cards} />}
            {t.mySeat !== null && t.id !== 'tutorial' && <><h2>How was it? <span className="voice">two minutes, saved as you go</span></h2><ReviewForm id={t.id} /></>}
          </section>
        ) : (
          <div className="below">
            {/* ---- the kitchen ---- */}
            <section className={`kitchen2 ${v.phase === 'serving' ? 'closed' : ''}`} aria-label="The kitchen">
              {Object.keys(SPACES).map((key) => {
                const places = choice ? [] : can('place').filter((a) => a.station === key);
                const there = v.spaces[key] ?? [];
                const cap = v.phase === 'morning' ? there.length + (places.length ? 1 : 0) : Math.max(spacesAt(key, t.seats.length), there.length);
                const here = v.ctx?.station === key && v.phase !== 'serving';
                return (
                  <div key={key} className={`st st-${key} ${places.length ? 'open' : ''} ${here ? 'here' : ''}`} style={{ gridArea: key }}
                    onClick={places.length === 1 ? () => act(places[0]) : undefined} role={places.length === 1 ? 'button' : undefined}>
                    <StationArt k={key} />
                    <div className="tape">{STATION_NAME[key]}</div>
                    {tips && <div className="tip">{STATION_TIP[key]}</div>}
                    <div className="gain">
                      {key === 'fridge'
                        ? (['meat', 'dairy'] as Token[]).map((k) => {
                          const a = places.find((p) => p.take === k);
                          return <button key={k} className={`take ${a ? 'can' : ''}`} disabled={!a} onClick={(e) => { e.stopPropagation(); if (a) act(a); }} title={`Take ${k}`}><Tok kind={k} /></button>;
                        })
                        : key === 'computer'
                          ? [false, true].map((search) => {
                            const a = places.find((p) => !!p.noTake === search);
                            return <button key={String(search)} className={`take ${a ? 'can' : ''}`} disabled={!a} onClick={(e) => { e.stopPropagation(); if (a) act(a); }} title={search ? 'Search the cookbook' : 'Take a wild'}>{search ? <Icon name="search" /> : <Tok kind="wild" />}</button>;
                          })
                          : (GAIN[key] ?? []).map((k, i) => <Tok key={i} kind={k} />)}
                      {COOKS.includes(key) && <span className="cook"><Icon name="prepared" />cook</span>}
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
              {p.served.length > 0 && <button className="rserved linkish" onClick={() => setMenuOf(p.seat)}>{p.served.length} served · see them</button>}
            </div>
            <div className="rscore">{p.score}</div>
          </div>
        ))}
        <div className="menu-cards">
            {v.themes.map((id) => {
              const th = cards.themes[id]; const pr = t.themeProgress.find((x) => x.id === id);
              const breaks = id === 'T10';
              const line = !pr || !my ? null : breaks ? (pr.have ? `broken by ${pr.have} fusion dish${pr.have > 1 ? 'es' : ''}` : my.served.length ? 'holding: no fusions served' : 'nothing served yet')
                : pr.need === null ? `${pr.have} so far` : `${Math.min(pr.have, pr.need)} of ${pr.need}`;
              return (
                <div key={id} className={`tent ${pr?.points ? 'met' : ''}`}>
                  <i>tonight's theme</i><b>{th.name}</b><span>{th.condition}</span><em>{th.points}{th.points.startsWith('+') ? ' each' : ''}</em>
                  {line && <div className="prog"><strong>{line}</strong>{pr!.points > 0 && <> · worth {pr!.points} now</>}
                    {pr!.recipes.length > 0 && <small>{pr!.recipes.map((rid) => cards.recipes[rid].name).join(', ')}</small>}</div>}
                </div>
              );
            })}
        </div>
        {log && <div className="logbox"><Feed t={t} cards={cards} names={names} /></div>}
      </aside>

      {/* ---- your counter ---- */}
      <footer className="tray">
        <div className={`say ${myTurn ? 'mine' : ''}`} role="status">{prompt()}</div>
        {my && !over && (
          <div className="counter">
            <div className="mine">
              <div className="row"><span className="pawn big" style={seatStyle(my.seat)}><Icon name="chef" /></span><div><div className="rname">You{my.seat === v.firstPlayer && <small> · first</small>}</div><div className="rchef">{my.chef ? cards.chefs[my.chef].name : ''}</div>{(v.phase === 'morning' || v.phase === 'cooking') && <ChefsLeft placed={my.chefsPlaced} seat={my.seat} label />}</div><div className="rscore">{my.score}</div></div>
              {my.chef && <div className="ability">{cards.chefs[my.chef].ability}</div>}
              {myPower && <div className="powerflash" key={t.n}>Your chef: {myPower.what as string}</div>}
              <button className="servedbtn" onClick={() => setMenuOf(my.seat)}>{my.served.length ? `Your ${my.served.length} served dish${my.served.length > 1 ? 'es' : ''}` : 'Nothing served yet'}</button>
              <Larder inv={my.inv} live={live} />
            </div>
            {my.prepared.length > 0 && (
              <div className="pass"><div className="tape">ready to serve</div><div className="spread">{my.prepared.map((d) => card(d.id, 'prepared', 104))}</div></div>
            )}
            <div className="hand"><div className="tape">your hand</div><div className="spread fan">{(my.hand ?? []).map((id, i, all) => card(id, 'hand', 132, (i - (all.length - 1) / 2) * 2.5))}</div></div>
          </div>
        )}
      </footer>

      {/* ---- moments that take over the table ---- */}
      {menuOf !== null && (
        <div className="veil" onClick={() => setMenuOf(null)}><div className="moment" onClick={(e) => e.stopPropagation()}>
          <h2>{menuOf === t.mySeat ? 'What you have served' : `${names[menuOf]}'s menu`} <span className="voice">{v.players[menuOf].served.reduce((n, d) => n + d.points, 0)} points from dishes</span></h2>
          {v.players[menuOf].served.length === 0 ? <p>Nothing served yet.</p> : (
            <div className="spread served-spread">
              {v.players[menuOf].served.map((d) => (
                <div key={d.id} className="served-one">
                  <GameCard r={cards.recipes[d.id]} cards={cards} react={t.reactions[d.id]} does={[]} size={150} />
                  <small>round {d.round} · {d.points} pts{d.lovedBy.length ? ` · loved by ${d.lovedBy.map((gid) => cards.guests[gid]?.name ?? gid).join(', ')}` : ''}</small>
                </div>
              ))}
            </div>
          )}
          <button className="btn" onClick={() => setMenuOf(null)}>Back to the table</button>
        </div></div>
      )}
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
      {banner && ROUND_NOTE[v.round] && (
        <button className="roundcard" key={banner} onClick={() => setBanner('')} aria-live="polite">
          <i>{v.phase === 'serving' ? 'dinner is served' : v.round === 0 ? 'before the guests arrive' : `round ${v.round} of 7`}</i>
          <b>{v.phase === 'serving' ? `Serving: ${v.round === 0 ? '' : EVENING[v.round] || 'nothing yet'}` : v.round === 0 ? 'The morning' : EVENING[v.round] || 'Prep'}</b>
          {(v.phase === 'serving' ? SERVE_NOTE[v.round] : ROUND_NOTE[v.round]).map((l) => <span key={l}>{l}</span>)}
        </button>
      )}
      {choice?.kind === 'search' && my && !peek && (
        <div className="veil"><div className="moment">
          <h2>From the deck <span className="voice">{keep ? 'now tap the card in your hand to give up' : 'tap one to keep; swap as many as you like, then Done'}</span></h2>
          <div className="spread">
            {choice.cards!.filter((id) => !(choice.given ?? []).includes(id)).map((id) => <GameCard key={id} r={cards.recipes[id]} cards={cards} react={t.reactions[id]} does={[]} size={170} chosen={id === keep} onPick={() => setKeep(id === keep ? null : id)} />)}
          </div>
          {keep && <><h3>Your hand</h3><div className="spread">{(my.hand ?? []).filter((id) => !(choice.kept ?? []).includes(id)).map((id) => <GameCard key={id} r={cards.recipes[id]} cards={cards} react={t.reactions[id]} size={150} does={[{ label: 'Give up', primary: true, go: () => { act({ type: 'searchKeep', keep, give: id }); setKeep(null); } }]} />)}</div></>}
          <div className="row-btns"><button className="pill" onClick={() => setPeek(true)}>Look at the table</button><button className="pill go" onClick={() => act({ type: 'searchKeep', keep: null, give: null })}>Done</button></div>
        </div></div>
      )}
    </div>
  );
}

/** A recipe as a card you can hold. Course, points, picture, power, cost and station read first. */
export function GameCard({ r, cards, react, does, size, tilt = 0, chosen, onPick }: {
  r: Recipe; cards: Cards; react?: { loves: string[]; wont: string[]; themes?: { id: string; breaks?: boolean }[] }; does: Do[]; size: number; tilt?: number; chosen?: boolean; onPick?: () => void;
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
        <span className="gc-course"><Icon name={r.course} />{COURSE[r.course]}{r.fusion && <em className="gc-fusion" title="A fusion dish: it mixes two cuisines">Fusion</em>}</span>
        <span className="gc-name">{r.name}</span>
        {r.subtitle && <span className="gc-sub">{r.subtitle}</span>}
        <span className="gc-at"><Icon name={r.station} />{STATION_NAME[r.station].replace(' maker', '').replace('Deep ', '').replace(' station', '')}</span>
        <span className="gc-pts">{r.points}</span>
      </div>
      <div className="gc-art">
        {!noArt && <Art deck="recipes" id={r.id} onGone={() => setNoArt(true)} />}
        {/* on hover, focus or touch: the names behind those numbers, and the small facts */}
        <div className="gc-info">
          {react && react.loves.length > 0 && <span className="yes">♥ {guests(react.loves)}</span>}
          {react && react.wont.length > 0 && <span className="no">✕ {guests(react.wont)}</span>}
          {(react?.themes ?? []).map((th) => <span key={th.id} className={th.breaks ? 'no' : 'theme'}>{th.breaks ? '✕' : '★'} {cards.themes[th.id]?.name}</span>)}
          <span className="facts">{r.diet}{r.cuisine ? ` · ${r.cuisine}` : ''}{r.fusion ? ' · fusion' : ''}</span>
          <span className="facts">{r.allergens.length ? `Has ${r.allergens.join(', ').replace('treenut', 'tree nuts')}` : 'No allergens'}</span>
        </div>
      </div>
      <div className="gc-body">
        {/* always there, small: how many guests love or refuse it, how many themes it counts toward */}
        {react && (react.loves.length + react.wont.length + (react.themes?.length ?? 0) > 0) && (
          <div className="gc-badges">
            {react.loves.length > 0 && <span className="yes">♥ {react.loves.length}</span>}
            {react.wont.length > 0 && <span className="no">✕ {react.wont.length}</span>}
            {(react.themes ?? []).filter((x) => !x.breaks).length > 0 && <span className="theme">★ {(react.themes ?? []).filter((x) => !x.breaks).length}</span>}
          </div>
        )}
        {power
          ? <div className="gc-power"><b>{power.name}</b> <i>{TIMING[power.timing]}</i><span>{power.text.replace('{twin}', r.twin || 'its twin')}</span></div>
          : null}
      </div>
      <div className="gc-foot">
        <span className="gc-cost">{INGREDIENTS.flatMap((k) => Array.from({ length: r.cost[k] ?? 0 }, (_, i) => <Tok key={k + i} kind={k} />))}</span>
      </div>
      {does.length > 1 && <div className="gc-does">{does.map((d, i) => <button key={i} className={`pill ${d.primary ? 'go' : ''}`} onClick={(e) => { e.stopPropagation(); d.go(); }}>{d.label}</button>)}</div>}
      {one && <div className="gc-hint">{one.label}</div>}
    </div>
  );
}

/** Each station drawn from above, so the kitchen reads as a room and not a row of buttons. */
function StationArt({ k }: { k: string }) {
  const art: Record<string, React.ReactNode> = {
    fridge: <><rect x="6" y="4" width="52" height="56" rx="5" fill="#eef3f2" stroke="#9fb0ad" strokeWidth="2" /><line x1="32" y1="4" x2="32" y2="60" stroke="#9fb0ad" strokeWidth="2" /><rect x="26" y="18" width="3" height="20" rx="1.5" fill="#7d8f8c" /><rect x="35" y="18" width="3" height="20" rx="1.5" fill="#7d8f8c" /></>,
    pantry: <><rect x="4" y="8" width="56" height="48" rx="3" fill="#b98a55" stroke="#7a5630" strokeWidth="2" /><line x1="4" y1="32" x2="60" y2="32" stroke="#7a5630" strokeWidth="2" />{[12, 24, 36, 48].map((x) => <circle key={x} cx={x} cy="20" r="5" fill="#f1e2c4" stroke="#7a5630" />)}<rect x="9" y="38" width="14" height="12" rx="2" fill="#e8d3a8" stroke="#7a5630" /><rect x="27" y="38" width="12" height="12" rx="2" fill="#d9b98a" stroke="#7a5630" /><rect x="43" y="38" width="12" height="12" rx="2" fill="#f1e2c4" stroke="#7a5630" /></>,
    spicerack: <><rect x="4" y="14" width="56" height="36" rx="3" fill="#a87647" stroke="#6f4a26" strokeWidth="2" />{[[13, '#c0392b'], [25, '#d8a93b'], [37, '#7d8f3c'], [49, '#8a4b2a']].map(([x, c]) => <g key={x as number}><circle cx={x as number} cy="32" r="6.5" fill="#f6eedd" stroke="#6f4a26" /><circle cx={x as number} cy="32" r="3.5" fill={c as string} /></g>)}</>,
    fruitbowl: <><circle cx="32" cy="32" r="26" fill="#f4ead6" stroke="#b79c70" strokeWidth="2.5" /><circle cx="32" cy="32" r="19" fill="#e6d7b6" /><circle cx="25" cy="27" r="8" fill="#d9534a" /><circle cx="39" cy="28" r="7.5" fill="#e9a23b" /><circle cx="32" cy="40" r="7.5" fill="#8fae4b" /><circle cx="43" cy="40" r="4" fill="#7b4a8e" /><circle cx="21" cy="40" r="4" fill="#7b4a8e" /></>,
    prep: <><rect x="6" y="12" width="44" height="40" rx="5" fill="#d9b27a" stroke="#9a6f3a" strokeWidth="2" /><circle cx="14" cy="20" r="2.5" fill="#9a6f3a" /><path d="M20 44 L44 22 L47 25 L25 46 Z" fill="#dfe3e4" stroke="#8b9396" /><rect x="14" y="43" width="11" height="5" rx="2" transform="rotate(-42 20 45)" fill="#4a3526" /><circle cx="36" cy="40" r="4" fill="#e9763b" /><circle cx="42" cy="34" r="3" fill="#8fae4b" /></>,
    bar: <>{[10, 22, 34].map((x, i) => <g key={x}><circle cx={x} cy="20" r="6" fill={['#5c7d4a', '#8a4b2a', '#c9a24a'][i]} stroke="#2a1a12" /><circle cx={x} cy="20" r="2.2" fill="#2a1a12" /></g>)}<circle cx="50" cy="22" r="7" fill="none" stroke="#f4ead6" strokeWidth="2" /><circle cx="50" cy="22" r="3.5" fill="#b0304a" /><circle cx="16" cy="46" r="6" fill="none" stroke="#f4ead6" strokeWidth="2" /><circle cx="16" cy="46" r="3" fill="#e9c46a" /><path d="M34 40 h18 l-9 10 z" fill="none" stroke="#f4ead6" strokeWidth="2" /></>,
    stove: <><rect x="4" y="4" width="56" height="56" rx="5" fill="none" stroke="#6d655e" strokeWidth="2" />{[14, 26, 38, 50].map((x) => <circle key={x} cx={x} cy="55" r="2.5" fill="#c9c2b8" />)}</>,
    oven: <><rect x="6" y="8" width="52" height="48" rx="5" fill="none" stroke="#3a2c22" strokeWidth="2.5" /><rect x="12" y="20" width="40" height="28" rx="3" fill="rgba(0,0,0,.25)" stroke="#3a2c22" /><rect x="14" y="12" width="36" height="3.5" rx="1.75" fill="#d9c9a8" /></>,
    fryer: <><rect x="6" y="6" width="52" height="52" rx="6" fill="#c5cbcd" stroke="#858d90" strokeWidth="2" /><rect x="13" y="13" width="38" height="32" rx="3" fill="#d9a441" stroke="#8a6a1f" /><path d="M13 21h38M13 29h38M13 37h38M21 13v32M29 13v32M37 13v32M45 13v32" stroke="#8a6a1f" strokeWidth="1" /><rect x="28" y="45" width="8" height="14" rx="3" fill="#3b3b3b" /></>,
    icecream: <><rect x="6" y="6" width="52" height="52" rx="10" fill="#cfe8e1" stroke="#7fb3a6" strokeWidth="2" /><circle cx="32" cy="32" r="19" fill="#f7fbfa" stroke="#7fb3a6" strokeWidth="2" /><path d="M32 32 m-12 0 a12 12 0 0 1 12 -12 a8 8 0 0 0 0 16 a4 4 0 0 1 0 -8" fill="none" stroke="#e7a9bd" strokeWidth="3" strokeLinecap="round" /><circle cx="32" cy="32" r="2.5" fill="#7fb3a6" /></>,
    computer: <><rect x="8" y="8" width="48" height="30" rx="3" fill="#39424a" /><rect x="12" y="12" width="40" height="22" rx="1.5" fill="#bfe0ea" /><path d="M16 18h20M16 23h30M16 28h14" stroke="#4d6b78" strokeWidth="2" /><rect x="4" y="40" width="56" height="16" rx="3" fill="#cfd4d8" stroke="#8b9396" />{[10, 18, 26, 34, 42, 50].map((x) => <rect key={x} x={x} y="44" width="5" height="3.5" rx="1" fill="#8b9396" />)}<rect x="22" y="50" width="20" height="3.5" rx="1" fill="#8b9396" /></>,
  };
  return <svg className="st-art" viewBox="0 0 64 64" aria-hidden="true">{art[k]}</svg>;
}

// A card's picture: the small web copy first (print/art/small, made by scripts/make-web-art.py), the full-size file if
// there is no small one yet (a picture dropped on the server), nothing if there is neither.
function Art({ deck, id, onGone }: { deck: string; id: string; onGone?: () => void }) {
  const [step, setStep] = useState(0);
  if (step > 1) return null;
  return <img src={step === 0 ? `/art/small/${deck}/${id}.webp` : `/art/${deck}/${id}.png`} alt="" loading="lazy" decoding="async"
    onError={() => { if (step === 1) onGone?.(); setStep(step + 1); }} />;
}

/** What each station does, in a few words (the "Station tips" switch). */
const STATION_TIP: Record<string, string> = {
  pantry: 'Take 2 staples', fridge: 'Take 1: meat or dairy, you choose', fruitbowl: 'Take 1 fruit', spicerack: 'Take 1 spice',
  prep: 'Take 1 vegetable, then you may cook a Prep recipe', bar: 'Take 1 alcohol, then you may make a drink',
  stove: 'Cook 1 Stove recipe', oven: 'Cook 1 Oven recipe', fryer: 'Cook 1 Fryer recipe', icecream: 'Cook 1 Ice cream recipe',
  computer: 'Take 1 wild, or search 5 recipes',
};
/** What each part of the evening is for: shown when it begins, and on the round track. */
const ROUND_NOTE: string[][] = [
  ['Stock up before the guests arrive.', 'Place all 4 chefs. This morning no station is ever full: everyone fits.', 'Nothing is served yet.'],
  ['Gather and cook ahead.', 'From now on each station only has room for a few chefs.', 'Nothing can be served yet.'],
  ['Last round before the guests eat.', 'Cook what you want on the table for appetizers.', 'Nothing can be served yet.'],
  ['Appetizers and drinks can be served.', 'Food served this round scores +1.'],
  ['Last round for appetizers.', 'Drinks can still be served.'],
  ['Mains and sides can be served. Appetizers are over.', 'Food served this round scores +1.'],
  ['Last round for mains and sides.', 'Drinks can still be served.'],
  ['Dessert, and the last drinks.', 'The final round: anything not served scores nothing.'],
];
const SERVE_NOTE: string[][] = ROUND_NOTE.map((_, i) => i < 3 ? ['The kitchen is closed for this round.', 'No course is open yet, so there is nothing to serve.']
  : ['The kitchen is closed for this round.', 'Each chef in turn sends out cooked dishes: ' + ['', '', '', 'appetizers and drinks (food +1)', 'appetizers and drinks', 'mains, sides and drinks (food +1)', 'mains, sides and drinks', 'desserts and drinks'][i] + '.', 'One drink per chef per round.']);

/** Four pawns: the ones still to place this round are solid. */
function ChefsLeft({ placed, seat, label }: { placed: number; seat: number; label?: boolean }) {
  const left = Math.max(0, 4 - placed);
  return <span className="chefsleft" style={seatStyle(seat)} title={`${left} of your 4 chefs still to place this round`}>
    {[0, 1, 2, 3].map((i) => <i key={i} className={i < left ? 'in' : 'out'}><Icon name="chef" /></i>)}{label && <small>{left} left</small>}
  </span>;
}

/** Your ingredients. A count that has just gone up pops and shows how many arrived. */
function Larder({ inv, live }: { inv: Record<string, number>; live: boolean }) {
  const before = useRef(inv);
  const [gain, setGain] = useState<Record<string, number>>({});
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const up: Record<string, number> = {};
    for (const k of TOKENS) if ((inv[k] ?? 0) > (before.current[k] ?? 0)) up[k] = inv[k] - (before.current[k] ?? 0);
    before.current = inv;
    if (!live || !Object.keys(up).length) return;
    setGain(up); setTick((n) => n + 1);
    const timer = setTimeout(() => setGain({}), 1800);
    return () => clearTimeout(timer);
  }, [TOKENS.map((k) => inv[k]).join(',')]);
  return <div className="larder">{TOKENS.map((k) => (
    <span key={k + (gain[k] ? tick : '')} className={`${inv[k] ? '' : 'none'} ${gain[k] ? 'gained' : ''}`}><Tok kind={k} /><b>{inv[k]}</b>{gain[k] ? <em>+{gain[k]}</em> : null}</span>
  ))}</div>;
}
