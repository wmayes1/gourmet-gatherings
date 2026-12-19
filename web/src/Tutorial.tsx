// "How to play": the real play screen, frozen at chosen moments of a practice evening, with a note that points at
// one part of it. The moments and the words come from the server (server/tutorial.ts), which plays the real rules.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLoad, type Cards, type Table } from './api.ts';
import { type Go } from './App.tsx';
import { GameCard, Play } from './Board.tsx';

type Step = { chapter: string; title: string; text: string; target: string | null; table: Table; card?: string; info?: boolean; tuck?: boolean };
type Box = { x: number; y: number; w: number; h: number };

/** The note's words: a blank line starts a paragraph, lines starting "- " make a list, **stars** make bold. */
function Words({ text }: { text: string }) {
  const bold = (line: string) => line.split('**').map((bit, k) => (k % 2 ? <b key={k}>{bit}</b> : bit));
  return (
    <div className="tour-words">
      {text.split('\n\n').map((block, k) => {
        const lines = block.split('\n');
        return lines.every((l) => l.startsWith('- '))
          ? <ul key={k}>{lines.map((l, j) => <li key={j}>{bold(l.slice(2))}</li>)}</ul>
          : <p key={k}>{bold(block)}</p>;
      })}
    </div>
  );
}

export function Tutorial({ cards, go }: { cards: Cards; go: Go }) {
  const { data } = useLoad<Step[]>('/tutorial');
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const note = useRef<HTMLDivElement>(null);
  const [nh, setNh] = useState(260); // the note's own height, so it can be placed where it fits whole
  const step = data?.[i];
  const last = data ? i === data.length - 1 : false;
  const move = (d: number) => data && setI(Math.max(0, Math.min(data.length - 1, i + d)));

  // Find the part of the screen this step points at, bring it into view, and keep the frame on it.
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      if (!el) return setBox(null);
      // Keep the frame on the screen: a part that runs off an edge is framed up to that edge, not past it.
      const r = el.getBoundingClientRect(), pad = step.card ? 3 : 6;
      const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
      const right = Math.min(window.innerWidth - 4, r.right + pad), bottom = Math.min(window.innerHeight - 4, r.bottom + pad);
      if (right - x < 8 || bottom - y < 8) return setBox(null);
      setBox({ x, y, w: right - x, h: bottom - y });
    };
    const el = step.target ? document.querySelector(step.target) : null;
    if (el && !step.card) el.scrollIntoView({ block: el.getBoundingClientRect().height > window.innerHeight - 40 ? 'start' : 'center', behavior: 'auto' });
    measure();
    const t = setTimeout(measure, 120), t2 = setTimeout(measure, 380);
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true);
    return () => { clearTimeout(t); clearTimeout(t2); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [step]);
  useLayoutEffect(() => { const h = note.current?.offsetHeight; if (h && Math.abs(h - nh) > 1) setNh(h); });
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' || e.key === 'Enter') move(1); if (e.key === 'ArrowLeft') move(-1); if (e.key === 'Escape') go('/'); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });

  if (!step) return <p className="t2" style={{ padding: 24 }}>Setting the table…</p>;
  // Put the note beside the frame: below it if there is room, else above, else in the middle of the screen.
  const W = Math.min(380, window.innerWidth - 24), vh = window.innerHeight, vw = window.innerWidth;
  let style: React.CSSProperties = { left: (vw - W) / 2, top: Math.max(12, vh * 0.3), width: W };
  let arrow = '';
  // A recipe held up large: the card on the left and the note beside it (card above, note below on a narrow screen).
  const wide = vw >= 720;
  const cw = wide ? Math.min(300, (vh - 48) / 1.4) : Math.min(210, vw - 24, (vh * 0.42) / 1.4);
  let cardAt: React.CSSProperties | null = null;
  if (step.card) {
    arrow = '';
    if (wide) {
      const left = Math.max(12, (vw - (cw + 28 + W)) / 2), top = Math.max(16, (vh - cw * 1.4) / 2 - 20);
      cardAt = { left, top }; style = { left: left + cw + 28, top, width: W };
    } else {
      cardAt = { left: (vw - cw) / 2, top: 12 }; style = { left: (vw - W) / 2, bottom: 12, width: W };
    }
  } else if (box) {
    // Beside the frame, wherever the whole note fits: below, above, to the right, to the left; failing all of
    // those, in the corner furthest from what it is pointing at.
    const h = Math.min(nh, vh - 24), gap = 14;
    const left = Math.max(12, Math.min(vw - W - 12, box.x + box.w / 2 - W / 2));
    const mid = Math.max(12, Math.min(vh - h - 12, box.y + box.h / 2 - h / 2));
    if (vh - (box.y + box.h) - gap >= h + 12) { style = { left, top: box.y + box.h + gap, width: W }; arrow = 'up'; }
    else if (box.y - gap >= h + 12) { style = { left, top: box.y - gap - h, width: W }; arrow = 'down'; }
    else if (vw - (box.x + box.w) - gap >= W + 12) style = { left: box.x + box.w + gap, top: mid, width: W };
    else if (box.x - gap >= W + 12) style = { left: box.x - gap - W, top: mid, width: W };
    else style = { left: box.x + box.w / 2 > vw / 2 ? 12 : vw - W - 12, top: box.y + box.h / 2 > vh / 2 ? 12 : vh - h - 12, width: W };
  }
  const chapters = [...new Set(data!.map((s) => s.chapter))];
  return (
    <div className={`tour ${step.tuck ? 'tuck' : ''}`}>
      <Play t={step.table} v={step.table.view!} cards={cards} post={async () => {}} go={go} />
      <div className="tour-shield" />
      {step.card && cardAt && <div className={`tour-card ${step.info ? 'info' : ''}`} style={cardAt}><GameCard r={cards.recipes[step.card]} cards={cards} react={step.table.reactions[step.card]} does={[]} size={cw} /></div>}
      {box && <div className="tour-frame" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
      <div ref={note} className={`tour-note ${arrow}`} style={style} role="dialog" aria-live="polite">
        <div className="tour-chapter">{step.chapter} · {i + 1} of {data!.length}</div>
        <h3>{step.title}</h3>
        <Words text={step.text} />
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
