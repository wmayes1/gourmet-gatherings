// "How to play": the real play screen, frozen at chosen moments of a practice evening, with a note that points at
// one part of it. The moments and the words come from the server (server/tutorial.ts), which plays the real rules.
import { useEffect, useLayoutEffect, useState } from 'react';
import { useLoad, type Cards, type Table } from './api.ts';
import { type Go } from './App.tsx';
import { Play } from './Board.tsx';

type Step = { chapter: string; title: string; text: string; target: string | null; table: Table };
type Box = { x: number; y: number; w: number; h: number };

export function Tutorial({ cards, go }: { cards: Cards; go: Go }) {
  const { data } = useLoad<Step[]>('/tutorial');
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const step = data?.[i];
  const last = data ? i === data.length - 1 : false;
  const move = (d: number) => data && setI(Math.max(0, Math.min(data.length - 1, i + d)));

  // Find the part of the screen this step points at, bring it into view, and keep the frame on it.
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      if (!el) return setBox(null);
      const r = el.getBoundingClientRect();
      setBox({ x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12 });
    };
    const el = step.target ? document.querySelector(step.target) : null;
    el?.scrollIntoView({ block: 'center', behavior: 'auto' });
    measure();
    const t = setTimeout(measure, 120);
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [step]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' || e.key === 'Enter') move(1); if (e.key === 'ArrowLeft') move(-1); if (e.key === 'Escape') go('/'); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });

  if (!step) return <p className="t2" style={{ padding: 24 }}>Setting the table…</p>;
  // Put the note beside the frame: below it if there is room, else above, else in the middle of the screen.
  const W = Math.min(380, window.innerWidth - 24), vh = window.innerHeight, vw = window.innerWidth;
  let style: React.CSSProperties = { left: (vw - W) / 2, top: Math.max(12, vh * 0.3), width: W };
  let arrow = '';
  if (box) {
    const left = Math.max(12, Math.min(vw - W - 12, box.x + box.w / 2 - W / 2));
    if (vh - (box.y + box.h) > 230) { style = { left, top: box.y + box.h + 14, width: W }; arrow = 'up'; }
    else if (box.y > 230) { style = { left, bottom: vh - box.y + 14, width: W }; arrow = 'down'; }
    else { style = { left: box.x > vw / 2 ? 12 : vw - W - 12, top: Math.max(12, vh * 0.25), width: W }; }
  }
  const chapters = [...new Set(data!.map((s) => s.chapter))];
  return (
    <div className="tour">
      <Play t={step.table} v={step.table.view!} cards={cards} post={async () => {}} go={go} />
      <div className="tour-shield" />
      {box && <div className="tour-frame" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
      <div className={`tour-note ${arrow}`} style={style} role="dialog" aria-live="polite">
        <div className="tour-chapter">{step.chapter} · {i + 1} of {data!.length}</div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        <div className="tour-row">
          <button className="pill" onClick={() => go('/')}>Leave</button>
          <span className="grow" />
          {i > 0 && <button className="pill" onClick={() => move(-1)}>Back</button>}
          {last ? <button className="pill go" onClick={() => go('/')}>Go to the tables</button> : <button className="pill go" onClick={() => move(1)} autoFocus>Next</button>}
        </div>
        <div className="tour-chapters">{chapters.map((c) => <button key={c} className={c === step.chapter ? 'on' : ''} onClick={() => setI(data!.findIndex((s) => s.chapter === c))}>{c}</button>)}</div>
      </div>
    </div>
  );
}
