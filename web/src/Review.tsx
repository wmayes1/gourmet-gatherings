import { useEffect, useRef, useState } from 'react';
import { api, useLoad } from './api.ts';
import { toast, type Go } from './App.tsx';

type Answers = Record<string, number | string | undefined>;
const SCALES: [string, string, string, string][] = [
  ['fun', 'How much fun was it?', 'not much', 'loved it'],
  ['choices', 'My turns had interesting choices', 'rarely', 'always'],
  ['guests', 'The guests changed what I cooked', 'not at all', 'a lot'],
  ['clarity', 'I always knew what I could do', 'often lost', 'always clear'],
  ['pace', 'Waiting for my turn felt fine', 'dragged', 'flew by'],
];
const PICKS: [string, string, string[]][] = [['length', 'The game felt', ['too short', 'about right', 'too long']], ['again', 'Would you play again?', ['yes', 'maybe', 'no']]];
const NOTES: [string, string][] = [['best', 'Best moment'], ['confusing', 'Anything confusing or frustrating'], ['change', 'One thing you would change']];

/** The post-game review. Saves as you answer. */
export function ReviewForm({ id }: { id: string }) {
  const [a, setA] = useState<Answers | null>(null);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => { api<Answers | null>('GET', `/games/${id}/review`).then((r) => setA(r ?? {})).catch(() => setA({})); }, [id]);
  if (!a) return null;
  const save = (next: Answers, wait = 0) => {
    setA(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { await api('POST', `/games/${id}/review`, next); setSaved(true); setTimeout(() => setSaved(false), 1500); } catch (e) { toast((e as Error).message); }
    }, wait);
  };
  return (
    <div style={{ maxWidth: 'var(--read)' }}>
      {SCALES.map(([k, q, lo, hi]) => (
        <div className="q" key={k}>
          <label>{q}</label>
          <div className="scale" role="group" aria-label={q}>{[1, 2, 3, 4, 5].map((n) => <button key={n} className={a[k] === n ? 'on' : ''} aria-pressed={a[k] === n} onClick={() => save({ ...a, [k]: n })}>{n}</button>)}</div>
          <div className="ends t3"><span>{lo}</span><span>{hi}</span></div>
        </div>
      ))}
      {PICKS.map(([k, q, options]) => (
        <div className="q" key={k}>
          <label>{q}</label>
          <div className="row wrap">{options.map((o) => <button key={o} className={`btn small ${a[k] === o ? 'primary' : ''}`} aria-pressed={a[k] === o} onClick={() => save({ ...a, [k]: o })}>{o}</button>)}</div>
        </div>
      ))}
      {NOTES.map(([k, q]) => (
        <div className="q" key={k}>
          <label htmlFor={`r-${k}`}>{q}</label>
          <textarea id={`r-${k}`} rows={2} value={(a[k] as string) ?? ''} onChange={(e) => save({ ...a, [k]: e.target.value }, 800)} />
        </div>
      ))}
      <p className="t3" role="status">{saved ? 'Saved' : ' '}</p>
    </div>
  );
}

type Report = {
  id: string; name: string; status: string; minutes: number | null; undos: number; adjusts: number; themes: string[];
  guests: { id: string; name: string; markers: number[] }[];
  players: { seat: number; name: string; bot: boolean; chef: string | null; served: number; wasted: number | null; loved: number; markers: number; favourites: number; moves: number; minutesThinking: number;
    result: { dishes: number; guests: number; themes: number; twins: number; total: number; place: number; leftovers: number } | null; review: Answers | null }[];
};

/** Host only: what happened at the table, next to what each player said about it. */
export function ReportPage({ id, go }: { id: string; go: Go }) {
  const { data: r, error } = useLoad<Report>(`/games/${id}/report`);
  if (error) return <p className="t2">{error}</p>;
  if (!r) return null;
  const download = async () => {
    const blob = new Blob([JSON.stringify(await api('GET', `/games/${id}/export`), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gourmet-${id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const avg = (k: string) => {
    const xs = r.players.map((p) => p.review?.[k]).filter((x): x is number => typeof x === 'number');
    return xs.length ? (xs.reduce((s, x) => s + x, 0) / xs.length).toFixed(1) : '–';
  };
  return (
    <>
      <div className="page-head">
        <a href={`/t/${id}`} onClick={(e) => { e.preventDefault(); go(`/t/${id}`); }} className="t3">{r.name}</a>
        <h1>Play data and reviews</h1>
        <span className="grow" />
        <button className="btn" onClick={download}>Download everything</button>
      </div>
      <p className="t2" style={{ marginBottom: 'var(--s5)' }}>
        {r.status === 'finished' ? `Finished${r.minutes !== null ? ` in ${r.minutes} minutes` : ''}.` : 'Still being played.'} Themes: {r.themes.join(', ') || 'none'}.
        {' '}Host took back {r.undos} move{r.undos === 1 ? '' : 's'} and made {r.adjusts} fix{r.adjusts === 1 ? '' : 'es'}.
        {' '}Average review: fun {avg('fun')}, choices {avg('choices')}, guests {avg('guests')}, clarity {avg('clarity')}, pace {avg('pace')}.
      </p>
      <div className="report">
        {r.players.map((p) => (
          <div className="item" key={p.seat}>
            <div className="row"><span className="dot" style={{ '--c': `var(--seat${p.seat})` } as React.CSSProperties} /><h3 className="grow">{p.name}</h3>{p.result && <span className="chip">{p.result.place === 1 ? 'Won' : `Place ${p.result.place}`}</span>}</div>
            <dl>
              <dt>Chef</dt><dd>{p.chef ?? 'none'}</dd>
              {p.result && <><dt>Total</dt><dd>{p.result.total}</dd><dt>From dishes / guests / themes / twins</dt><dd>{p.result.dishes} / {p.result.guests} / {p.result.themes} / {p.result.twins}</dd></>}
              <dt>Dishes served</dt><dd>{p.served}</dd>
              {p.wasted !== null && <><dt>Prepared but never served</dt><dd>{p.wasted}</dd></>}
              <dt>Times a guest loved a dish</dt><dd>{p.loved}</dd>
              <dt>Markers on the table / guests led</dt><dd>{p.markers} / {p.favourites}</dd>
              <dt>Moves / minutes deciding</dt><dd>{p.moves} / {p.minutesThinking}</dd>
            </dl>
            {p.bot ? <p className="t3">A practice bot leaves no review.</p> : !p.review ? <p className="t3">No review yet.</p> : (
              <>
                <dl>
                  {SCALES.map(([k, q]) => p.review![k] !== undefined && <span key={k} style={{ display: 'contents' }}><dt>{q}</dt><dd>{p.review![k]} / 5</dd></span>)}
                  {PICKS.map(([k, q]) => p.review![k] !== undefined && <span key={k} style={{ display: 'contents' }}><dt>{q}</dt><dd>{p.review![k]}</dd></span>)}
                </dl>
                {NOTES.map(([k, q]) => p.review![k] && <div key={k}><div className="t3">{q}</div><blockquote>{p.review![k]}</blockquote></div>)}
              </>
            )}
          </div>
        ))}
      </div>
      <h2 style={{ margin: 'var(--s6) 0 var(--s3)' }}>Guests</h2>
      <div className="rows">
        {r.guests.map((g) => <div key={g.id}><div className="grow">{g.name}</div><span className="t2 num">{g.markers.map((n, s) => `${r.players[s]?.name.split(' ')[0]} ${n}`).join(' · ')}</span></div>)}
      </div>
    </>
  );
}
