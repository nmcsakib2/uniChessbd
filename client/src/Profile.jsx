import { useEffect, useState } from 'react';
import { Trophy, X, Handshake, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Badge } from './Play.jsx';
import './profile.css';

const catOf = tc => parseInt(tc) < 3 ? 'bullet' : parseInt(tc) < 10 ? 'blitz' : 'rapid';

function Graph({ values }) {
  if (values.length < 2) return <p>Play at least 2 games in this category to see your graph.</p>;
  const lo = Math.min(...values) - 10, hi = Math.max(...values) + 10;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 300},${110 - ((v - lo) / (hi - lo)) * 100}`).join(' ');
  return <><svg viewBox="-4 0 308 120" className="graph" role="img" aria-label="Rating history"><polyline points={pts} /></svg>
    <p>Lowest {Math.min(...values)} · Highest {Math.max(...values)}</p></>;
}

function Replay({ game, me, close }) {
  const full = new Chess();
  full.loadPgn(game.pgn);
  const moves = full.history(), [at, setAt] = useState(moves.length);
  const board = new Chess();
  moves.slice(0, at).forEach(m => board.move(m));
  const color = game.players[0] === me ? 'white' : 'black';
  return <div className="overlay"><div className="popup replay">
    <p>{game.sides.map(s => s.username).join(' vs ')}</p>
    <Chessboard position={board.fen()} boardOrientation={color} arePiecesDraggable={false} />
    <p>Move {at} of {moves.length} {moves[at - 1]}</p>
    {[<ChevronsLeft />, <ChevronLeft />, <ChevronRight />, <ChevronsRight />].map((icon, k) => [icon, [0, Math.max(0, at - 1), Math.min(moves.length, at + 1), moves.length][k]]).map(([icon, to], k) => <button key={k} onClick={() => setAt(to)}>{icon}</button>)}
    <button className="on" onClick={close}>Close</button>
  </div></div>;
}

export default function Profile({ user, call, refresh, children }) {
  const [games, setGames] = useState([]), [cat, setCat] = useState('blitz'), [watch, setWatch] = useState(null);
  const [name, setName] = useState(user.username.split('#')[0]), [note, setNote] = useState('');
  useEffect(() => { call('/history').then(setGames).catch(() => {}); }, [user.username]);
  const { w, d, l } = user.stats, total = w + d + l;
  const mine = g => g.sides.find(s => s.user === user._id);
  const ratings = games.filter(g => catOf(g.tc) === cat && mine(g)?.rating).map(g => mine(g).rating).reverse();
  const save = () => call('/name', { name }).then(() => { setNote('Name saved.'); refresh(); }).catch(e => setNote(e.message));
  return <>
    <section className="who">{user.avatar ? <img src={user.avatar} alt="" referrerPolicy="no-referrer" /> : <Badge name={user.university} />}
      <h2>{user.username}</h2><p>{user.university}</p>
      <input aria-label="Player name" maxLength={16} value={name} onChange={e => setName(e.target.value)} />
      <button onClick={save}>Change name</button> {note}{children}</section>
    <section><h2>{total} games · {total ? Math.round(100 * w / total) : 0}% wins</h2>
      <div className="wdl">{total > 0 && <><i style={{ flex: w }} /><i style={{ flex: d }} /><i style={{ flex: l }} /></>}</div>
      <p>{w} wins · {d} draws · {l} losses</p></section>
    <section><h2>Rating</h2>
      <div className="modes">{['bullet', 'blitz', 'rapid'].map(c => <button key={c} className={c === cat ? 'mode on' : 'mode'} onClick={() => setCat(c)}><b>{user.ratings[c]}</b><small>{c}</small></button>)}</div>
      <Graph values={ratings} /></section>
    <section><h2>History</h2><p>Your last 30 games.</p>{!games.length && <p>No finished games yet.</p>}
      {games.map(g => { const s = mine(g); return <p className="past" key={g._id}>
        <b>{s.score === 1 ? <><Trophy size={16} /> Won</> : s.score === 0 ? <><X size={16} /> Lost</> : <><Handshake size={16} /> Draw</>}</b>
        <span>vs {g.sides.find(x => x.user !== user._id)?.username || 'Bot'}<br /><small>{g.tc} · {g.reason} · {new Date(g.createdAt).toLocaleDateString()}</small></span>
        {g.pgn && <button onClick={() => setWatch(g)}>Watch</button>}</p>; })}
    </section>
    {watch && <Replay game={watch} me={user._id} close={() => setWatch(null)} />}
  </>;
}
