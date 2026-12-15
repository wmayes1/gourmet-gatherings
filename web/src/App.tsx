import { useEffect, useRef, useState } from 'react';
import { api, useLoad, type Cards, type Me } from './api.ts';
import { TablePage } from './Table.tsx';
import { ReportPage } from './Review.tsx';
import { Tutorial } from './Tutorial.tsx';

declare global { interface Window { google?: any } }

// ---- a very small router on the History API ----
function usePath(): [string, (to: string) => void] {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener('popstate', on);
    return () => removeEventListener('popstate', on);
  }, []);
  return [path, (to) => { history.pushState(null, '', to); setPath(to); scrollTo(0, 0); }];
}
export type Go = (to: string) => void;

let showToast: (s: string) => void = () => {};
export const toast = (s: string) => showToast(s);
function Toaster() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    showToast = (s) => { setMsg(s); clearTimeout(t); t = setTimeout(() => setMsg(''), 4000); };
  }, []);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

export const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
export function Avatar({ name, picture, seat, size = 32 }: { name: string; picture?: string | null; seat?: number; size?: number }) {
  return (
    <span className="av" style={{ '--av': `${size}px`, '--c': seat === undefined ? undefined : `var(--seat${seat})` } as React.CSSProperties}>
      {picture ? <img src={picture} alt="" referrerPolicy="no-referrer" /> : initials(name)}
    </span>
  );
}

export function App() {
  const me = useLoad<Me>('/me');
  const [path, go] = usePath();
  if (me.error) return <><Login /><Toaster /></>;
  if (!me.data) return null;
  return <><Shell me={me.data} path={path} go={go} /><Toaster /></>;
}

function Login() {
  const { data: config } = useLoad<{ googleClientId: string | null; devLogin: boolean }>('/config');
  const btn = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState('');
  useEffect(() => {
    if (!config?.googleClientId) return;
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => {
      window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: async (r: { credential: string }) => {
          try { await api('POST', '/auth/google', { credential: r.credential }); location.reload(); } catch (e) { toast((e as Error).message); }
        },
      });
      window.google.accounts.id.renderButton(btn.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with' });
    };
    document.head.appendChild(s);
    return () => { s.remove(); };
  }, [config?.googleClientId]);
  return (
    <main className="login">
      <img src="/icon.svg" alt="" />
      <h1>Gourmet Gatherings</h1>
      <p className="t2">Co-host a dinner party. Cook for the table, and be every guest's favourite chef.</p>
      <div ref={btn} />
      {config && !config.googleClientId && !config.devLogin && <p className="t3">Google sign-in isn't set up on the server yet.</p>}
      {config?.devLogin && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api('POST', '/auth/dev', { email }); location.reload(); } catch (err) { toast((err as Error).message); }
        }}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email (local testing only)" aria-label="Email for local testing" />
          <button className="btn primary">Sign in</button>
        </form>
      )}
    </main>
  );
}

const I = {
  tables: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /></svg>,
  players: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="9" cy="9" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.900 1.600 5.500 4.600M16 6.200a3 3 0 0 1 0 5.600M17.500 14.600c1.700.6 2.700 2 3 4.400" /></svg>,
  out: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" /></svg>,
};

function Shell({ me, path, go }: { me: Me; path: string; go: Go }) {
  const { data: cards } = useLoad<Cards>('/cards');
  const link = (to: string, label: string, icon: React.ReactNode) => (
    <a href={to} aria-current={(to === '/' ? path === '/' || path.startsWith('/t/') : path.startsWith(to)) ? 'page' : undefined}
      onClick={(e) => { e.preventDefault(); go(to); }}>{icon}<span>{label}</span></a>
  );
  const table = /^\/t\/([0-9a-f-]+)(\/report)?$/.exec(path);
  return (
    <div className="shell">
      <nav aria-label="Main">
        <div className="brand">Gourmet Gatherings</div>
        {link('/', 'Tables', I.tables)}
        {me.role === 'host' && link('/players', 'Players', I.players)}
        <span className="foot-gap" />
        <button onClick={async () => { await api('POST', '/auth/signout'); location.href = '/'; }}>{I.out}<span>Sign out</span></button>
      </nav>
      <main>
        {!cards ? null
          : table?.[2] ? <ReportPage id={table[1]} go={go} />
          : table ? <TablePage key={table[1]} id={table[1]} cards={cards} me={me} go={go} />
          : path === '/learn' ? <Tutorial cards={cards} go={go} />
          : path === '/players' && me.role === 'host' ? <Players />
          : <Tables me={me} go={go} />}
      </main>
    </div>
  );
}

type GameRow = { id: string; name: string; status: string; chefs: boolean; createdAt: string; seats: { seat: number; name: string; bot: boolean; picture: string | null }[]; mine: boolean; reviewed: boolean };

function Tables({ me, go }: { me: Me; go: Go }) {
  const { data, reload } = useLoad<GameRow[]>('/games');
  const [name, setName] = useState('');
  const [first, setFirst] = useState(false);
  useEffect(() => { const t = setInterval(reload, 8000); return () => clearInterval(t); }, [reload]);
  const open = async (e: React.FormEvent) => {
    e.preventDefault();
    try { const g = await api('POST', '/games', { name, chefs: !first }); go(`/t/${g.id}`); } catch (err) { toast((err as Error).message); }
  };
  const label: Record<string, string> = { lobby: 'Gathering', playing: 'Playing', finished: 'Finished' };
  return (
    <>
      <div className="page-head"><h1>Tables</h1><a className="btn" href="/learn" onClick={(e) => { e.preventDefault(); go('/learn'); }} style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>How to play</a></div>
      <div className="two">
        <div className="stack">
          {data && !data.length && <p className="t2">{me.role === 'host' ? 'No tables yet. Open one and invite your friends.' : 'No tables yet. The host will open one soon.'}</p>}
          {!!data?.length && (
            <div className="rows">
              {data.map((g) => (
                <a key={g.id} href={`/t/${g.id}`} onClick={(e) => { e.preventDefault(); go(`/t/${g.id}`); }}>
                  <div className="grow">
                    <div style={{ fontWeight: 650 }}>{g.name}</div>
                    <div className="t3">{g.seats.length ? g.seats.map((s) => s.name).join(', ') : 'Nobody seated yet'}</div>
                  </div>
                  {g.status === 'finished' && g.mine && !g.reviewed && <span className="chip warn">Review waiting</span>}
                  <span className={`chip ${g.status === 'playing' ? 'good' : ''}`}>{label[g.status]}</span>
                </a>
              ))}
            </div>
          )}
        </div>
        {me.role === 'host' && (
          <form className="stack" onSubmit={open}>
            <h2>Open a table</h2>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name it, or leave blank" aria-label="Table name" maxLength={60} />
            <label className="row t2"><input type="checkbox" checked={first} onChange={(e) => setFirst(e.target.checked)} /> First game: no chef abilities</label>
            <div><button className="btn primary">Open table</button></div>
          </form>
        )}
      </div>
    </>
  );
}

type PlayerRow = { id: string; email: string; name: string; picture: string | null; role: string; lastSeenAt: string | null };

function Players() {
  const { data, reload } = useLoad<PlayerRow[]>('/players');
  const [email, setEmail] = useState('');
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api('POST', '/players', { email }); setEmail(''); reload(); toast('Invited. They can sign in with that Google account now.'); } catch (err) { toast((err as Error).message); }
  };
  return (
    <>
      <div className="page-head"><h1>Players</h1></div>
      <div className="two">
        <div className="rows">
          {data?.map((p) => (
            <div key={p.id}>
              <Avatar name={p.name} picture={p.picture} />
              <div className="grow"><div>{p.name}</div><div className="t3">{p.email}</div></div>
              {p.role === 'host' ? <span className="chip">Host</span> : !p.lastSeenAt ? <span className="chip">Not signed in yet</span> : null}
              {p.role !== 'host' && <button className="btn quiet small" onClick={async () => { await api('DELETE', `/players/${p.id}`); reload(); }}>Remove</button>}
            </div>
          ))}
        </div>
        <form className="stack" onSubmit={add}>
          <h2>Invite a friend</h2>
          <p className="t2">Add the Gmail address they'll sign in with. Nothing is sent to them: tell them the address of this site.</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend@gmail.com" aria-label="Email to invite" required />
          <div><button className="btn primary">Invite</button></div>
        </form>
      </div>
    </>
  );
}
