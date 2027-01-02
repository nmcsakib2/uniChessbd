import { useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Name } from './names.jsx';
import pieces from './pieces.jsx';
import './result.css';

export const api = async (url, body) => {
  const r = await fetch('/api' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed.');
  return data;
};
export const Dot = ({ on }) => on ? <span className="dot" title="Online" aria-label="online" /> : null;

// profile popup, opened from the leaderboard or from search
export function PlayerCard({ query, call, user, socket, close }) {
  const [p, setP] = useState(), [note, setNote] = useState(''), [watch, setWatch] = useState(), [at, setAt] = useState(0);
  useEffect(() => { call(`/player?u=${encodeURIComponent(query)}`).then(setP).catch(e => setNote(e.message)); }, [query]);
  const full = new Chess(), board = new Chess();
  if (watch) { full.loadPgn(watch.pgn); full.history().slice(0, at).forEach(m => board.move(m)); }
  const other = p && user && user._id !== p._id;
  return <div className="overlay"><div className="popup watch">
    {p && <><h3><Name u={p.username} /><Dot on={p.online} /></h3><p>{p.university}<br />Bullet {p.ratings.bullet} · Blitz {p.ratings.blitz} · Rapid {p.ratings.rapid}<br />{p.stats.w} wins · {p.stats.d} draws · {p.stats.l} losses</p></>}
    {watch ? <><Chessboard customPieces={pieces} position={board.fen()} arePiecesDraggable={false} />
      <p>Move {at} of {full.history().length}</p><button onClick={() => setAt(Math.max(0, at - 1))}>Back</button><button onClick={() => setAt(Math.min(full.history().length, at + 1))}>Next</button><button onClick={() => setWatch()}>All games</button></>
      : <>
        {other && <p>{p.online ? ['1+1', '3+2', '10+2'].map(tc => <button className="on" key={tc} onClick={() => { socket.emit('challenge', { to: p._id, tc }); setNote(`Challenge sent (${tc}).`); }}>Challenge {tc}</button>) : 'Offline: you can challenge them when they are online.'}
          <br /><button onClick={() => call('/friend', { id: p._id }).then(() => setNote('Friend request sent.')).catch(e => setNote(e.message))}>Add friend</button></p>}
        {p?.games.map(g => { const s = g.sides.find(x => x.user === p._id); return <p key={g._id}>{s.score === 1 ? 'Won' : s.score ? 'Draw' : 'Lost'} vs <Name u={g.sides.find(x => x.user !== p._id)?.username || 'Bot'} /> · {g.tc} {g.pgn && <button onClick={() => { setWatch(g); setAt(0); }}>Watch</button>}</p>; })}
      </>}
    {note && <p role="status">{note}</p>}<button onClick={close}>Close</button>
  </div></div>;
}

export default function People({ call, user, socket }) {
  const [q, setQ] = useState(''), [list, setList] = useState(), [open, setOpen] = useState('');
  useEffect(() => {
    if (q.trim().length < 2) return setList();
    const t = setTimeout(() => call(`/find?u=${encodeURIComponent(q.trim())}`).then(setList).catch(() => setList([])), 300);
    return () => clearTimeout(t);
  }, [q]);
  return <section><h2>Find players</h2>
    {user && <p>Your full username: <b>{user.username}</b></p>}
    <input aria-label="Search players" placeholder="Type a name, e.g. rafi" value={q} onChange={e => setQ(e.target.value)} />
    {list && !list.length && <p>No player found.</p>}
    {list?.map(p => <button className="found" key={p._id} onClick={() => setOpen(p.username)}><b><Name u={p.username} /></b><Dot on={p.online} /><small>{p.university}</small></button>)}
    {open && <PlayerCard query={open} call={call} user={user} socket={socket} close={() => setOpen('')} />}
  </section>;
}
