import { useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Name } from './names.jsx';

function Watch({ game, me, close }) {
  const full = new Chess(); full.loadPgn(game.pgn);
  const moves = full.history(), [at, setAt] = useState(0), board = new Chess();
  moves.slice(0, at).forEach(m => board.move(m));
  return <div className="overlay"><div className="popup watch">
    <p>{game.sides.map((s, i) => <span key={s.user}>{i > 0 && ' vs '}<Name u={s.username} /></span>)}</p>
    <Chessboard position={board.fen()} arePiecesDraggable={false} boardOrientation={game.players[0] === me ? 'white' : 'black'} />
    <p>Move {at} of {moves.length} {moves[at - 1]}</p>
    <button onClick={() => setAt(Math.max(0, at - 1))}>Back</button><button onClick={() => setAt(Math.min(moves.length, at + 1))}>Next</button><button className="on" onClick={close}>Close</button>
  </div></div>;
}

export default function People({ call, user }) {
  const [q, setQ] = useState(''), [p, setP] = useState(), [note, setNote] = useState(''), [watch, setWatch] = useState();
  const search = e => { e.preventDefault(); setP(); setNote(''); call(`/find?u=${encodeURIComponent(q.trim())}`).then(setP).catch(x => setNote(x.message)); };
  return <section><h2>Find players</h2>
    {user && <p>Your full username: <b>{user.username}</b>. Share it so friends can find you.</p>}
    <form className="findform" onSubmit={search}><input aria-label="Full username" placeholder="Full username, e.g. Rafi#1234" value={q} onChange={e => setQ(e.target.value)} /><button className="on">Search</button></form>
    {note && <p role="status">{note}</p>}
    {p && <><h3><Name u={p.username} /></h3><p>{p.university}<br />Bullet {p.ratings.bullet} · Blitz {p.ratings.blitz} · Rapid {p.ratings.rapid}</p>
      {user && user._id !== p._id && <button className="on" onClick={() => call('/friend', { id: p._id }).then(() => setNote('Friend request sent.')).catch(x => setNote(x.message))}>Add friend</button>}
      {p.games.map(g => { const s = g.sides.find(x => x.user === p._id); return <p key={g._id}>{s.score === 1 ? 'Won' : s.score ? 'Draw' : 'Lost'} vs <Name u={g.sides.find(x => x.user !== p._id)?.username || 'Bot'} /> · {g.tc} {g.pgn && <button onClick={() => setWatch(g)}>Watch</button>}</p>; })}
    </>}
    {watch && <Watch game={watch} me={p._id} close={() => setWatch()} />}
  </section>;
}
