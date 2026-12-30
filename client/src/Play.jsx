import { useEffect, useMemo, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { shareCard } from './Social.jsx';
import { Confetti } from './Podium.jsx';
import { sound } from './Extras.jsx';
import { Chess } from 'chess.js';

// Shows client/public/logos/<university-name>.png if you add one, otherwise initials.
export function Badge({ name }) {
  const [bad, setBad] = useState('');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (bad !== name) return <img className="logo" src={`/logos/${slug}.png`} alt="" onError={() => setBad(name)} />;
  return <span className="badge">{name.split(/\s+/).filter(w => !/^(of|and|the)$/i.test(w)).map(w => w[0]).join('').slice(0, 4).toUpperCase()}</span>;
}

export default function Play({ socket, game, user, clear }) {
  const [seeking, setSeeking] = useState(''), [now, setNow] = useState(Date.now());
  const [pick, setPick] = useState(null), [level, setLevel] = useState('medium');
  const [summary, setSummary] = useState(null), [hidden, setHidden] = useState('');
  useEffect(() => { socket.on('summary', setSummary); return () => { socket.off('summary', setSummary); }; }, [socket]);
  const [human, setHuman] = useState(false);
  useEffect(() => { if (game?.over) sound(...(game.result === 'draw' ? [440, 440] : game.players[game.result]?.id === user._id ? [523, 659, 784, 1047] : [330, 262, 196])); else if (game?.ply) sound(game.bot ? 420 : 380); }, [game?.ply, game?.over]);
  useEffect(() => { const off = () => setSeeking(''); socket.on('disconnect', off); return () => { socket.off('disconnect', off); }; }, [socket]);
  useEffect(() => { if (game?.id) window.scrollTo(0, 0); }, [game?.id]);
  const [sent, setSent] = useState(null);
  const [link, setLink] = useState('');
  useEffect(() => { const got = code => setLink(`${location.origin}/?c=${code}`); socket.on('invite', got); return () => { socket.off('invite', got); }; }, [socket]);
  const [at, setAt] = useState(null), [said, setSaid] = useState(null), [muted, setMuted] = useState(false);
  useEffect(() => { setAt(null); setSaid(null); }, [game?.id]);
  useEffect(() => { socket.on('said', setSaid); return () => { socket.off('said', setSaid); }; }, [socket]);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 5000); return () => clearTimeout(t); }, [said]);
  const [offered, setOffered] = useState(''), [done, setDone] = useState('');
  useEffect(() => { socket.on('rematch', setOffered); return () => { socket.off('rematch', setOffered); }; }, [socket]);
  useEffect(() => { setDone(''); }, [game?.id]);
  const post = (url, body, ok) => fetch('/api' + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => setDone(r.ok ? ok : 'Something went wrong.'));
  const received = useMemo(() => Date.now(), [game]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(t); }, []);
  useEffect(() => { setPick(null); if (game) setSeeking(''); }, [game]);
  useEffect(() => () => { socket.emit('cancel'); }, [socket]);

  if (!game) {
    const bot = tc => { setSeeking(''); socket.emit('cancel'); socket.emit('bot', { tc, level }); };
    const seek = (tc, only = human) => { setSeeking(tc); socket.emit('seek', { tc, human: only }); };
    return <section className="card"><h2>Play for {user.university}</h2>
      <p className="note">Moves can be slow on our free server, so we added new time controls with extra seconds for every move.</p>
      <div className="modes">{[['1+1', '⚡', 'Bullet'], ['3+2', '🔥', 'Blitz'], ['10+2', '⏳', 'Rapid'], ['10+5', '⏳', 'Rapid']].map(([tc, icon, name]) =>
        <button key={tc} className={tc === seeking ? 'mode on' : 'mode'} onClick={() => seek(tc)}><i>{icon}</i><b>{tc}</b><small>{name}</small></button>)}</div>
      <label className="toggle"><input type="checkbox" checked={human} onChange={e => { setHuman(e.target.checked); if (seeking) seek(seeking, e.target.checked); }} /> Humans only</label>
      {seeking && <div className="seek" role="status"><span className="spinner" /> Looking for a human… {!human && 'A bot joins after 15 seconds.'}<br /><button onClick={() => { setSeeking(''); socket.emit('cancel'); }}>Cancel</button></div>}
      <p><small>Games against your own institution give no points.</small></p>
      <h3>Challenge a friend</h3>
      <button className="go" onClick={() => { setSeeking(''); socket.emit('invite', seeking || '3+2'); }}>Create invite link ({seeking || '3+2'})</button>
      {link && <p className="seek">{link}<br /><button onClick={() => (navigator.share ? navigator.share({ url: link }) : navigator.clipboard.writeText(link)).catch(() => {})}>Share or copy</button> Stay on this site until your friend joins.</p>}
      <h3>Play a bot</h3><p>Win: Easy +1, Medium +2, Hard +3. Loss: −1. First 10 bot games a day count.</p>
      {['easy', 'medium', 'hard'].map(l => <button key={l} className={l === level ? 'on' : ''} onClick={() => setLevel(l)}>{l}</button>)}
      <button className="go" onClick={() => bot(seeking || '3+2')}>Play {level} bot</button>
    </section>;
  }

  const me = game.players.w.id === user._id ? 'w' : 'b';
  const bar = c => {
    const p = game.players[c];
    const ms = Math.max(0, game.clock[c] - (game.running && game.turn === c ? Math.max(0, now - received) : 0));
    const s = Math.floor(ms / 1000);
    return <div className={'bar' + (game.turn === c && !game.over ? ' turn' : '')}><Badge name={p.uni} /><div><b>{p.username}{p.username === 'Sakib' && ' 🛡️ Admin'}</b>({p.rating})<small>{p.uni}</small></div>
      <time>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}{ms < 10000 && '.' + Math.floor(ms % 1000 / 100)}</time></div>;
  };
  const chess = new Chess(game.fen), mineNow = !game.over && game.turn === me;
  const pre = game.pre || [], ghost = new Chess(game.fen);
  pre.forEach(({ from, to }) => { const piece = ghost.remove(from); if (piece) ghost.put(piece, to); });
  // show my own move at once, without waiting for the server
  if (sent && sent.fen === game.fen) try { ghost.move(sent); } catch { /* illegal: keep the board */ }
  const total = game.moves?.length || 0, viewing = at !== null && at < total;
  const past = new Chess();
  if (viewing) game.moves.slice(0, at).forEach(m => past.move(m));
  const goto = n => setAt(n >= total ? null : Math.max(0, n));
  const targets = pick && mineNow ? chess.moves({ square: pick, verbose: true }).map(m => m.to) : [];
  const move = (from, to, promotion = 'q') => { setPick(null); if (mineNow) setSent({ from, to, promotion, fen: game.fen }); socket.emit(mineNow ? 'move' : 'premove', { from, to, promotion }); };
  const drop = (from, to, piece) => { if (viewing || game.over || piece[0] !== me || from === to) return false; move(from, to, piece[1].toLowerCase()); return true; };
  const click = sq => {
    if (viewing || game.over) return;
    const own = ghost.get(sq)?.color === me;
    if (pick && pick !== sq && (mineNow ? targets.includes(sq) : !own)) move(pick, sq);
    else setPick(own ? sq : null);
  };
  const styles = {};
  (game.last || []).forEach(s => { styles[s] = { background: '#ffb62766' }; });
  const king = chess.inCheck() && chess.board().flat().find(x => x?.type === 'k' && x.color === chess.turn());
  if (king) styles[king.square] = { background: 'radial-gradient(circle,#ff2d2d 45%,#c40000cc)' };
  pre.forEach(m => { styles[m.from] = styles[m.to] = { background: '#e0525299' }; });
  if (pick) styles[pick] = { background: '#ffb627aa' };
  targets.forEach(s => { styles[s] = { background: 'radial-gradient(circle,#0b1a1599 22%,transparent 24%)' }; });
  const act = a => socket.emit('action', a);
  const title = game.reason === 'aborted' ? 'Game aborted' : game.result === 'draw' ? 'Draw' : game.result === me ? 'You won!' : 'You lost';
  const icon = game.result === me ? '🏆' : game.result === 'draw' ? '🤝' : game.reason === 'aborted' ? '🚫' : '♟';
  const reward = summary?.id === game.id ? summary : null;
  const left = chess.board().flat().filter(Boolean);
  const material = left.reduce((n, x) => n + ({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 })[x.type] * (x.color === me ? 1 : -1), 0);
  const moves = game.moves || [];
  return <section className="game">
    {game.same && !game.over && <p className="note">⚠️ You’re both from {user.university}. This game changes ratings but gives no university points.</p>}
    {bar(me === 'w' ? 'b' : 'w')}
    <Chessboard position={viewing ? past.fen() : ghost.fen()} onPieceDrop={drop} onPieceDragBegin={(piece, sq) => mineNow && setPick(sq)} onPieceDragEnd={() => setPick(null)} onSquareClick={click} onSquareRightClick={() => { setPick(null); socket.emit('premove', null); }} customSquareStyles={viewing ? {} : styles} customBoardStyle={{ borderRadius: 10, boxShadow: '0 20px 50px #0009' }} boardOrientation={me === 'w' ? 'white' : 'black'} customDarkSquareStyle={{ backgroundColor: '#2f7d62' }} customLightSquareStyle={{ backgroundColor: '#f3ecd6' }} />
    {bar(me)}
    {pre.length > 0 && <button onClick={() => socket.emit('premove', null)}>Cancel {pre.length} premove(s)</button>}
    <div className="nav-moves">{[['⏮', 0], ['◀', (at ?? total) - 1], ['▶', (at ?? total) + 1], ['⏭', total]].map(([icon, n]) => <button key={icon} aria-label={`Move ${icon}`} onClick={() => goto(n)}>{icon}</button>)}
      {viewing && <button className="on" onClick={() => setAt(null)}>Viewing move {at}. Back to live</button>}</div>
    {!game.bot && <div className="quick-box">
      <p className="said" role="status">{said && !muted && said.game === game.id && `${game.players[said.from].username}: ${said.text}`}</p>
      <div className="quick">{['Good luck!', 'Vai, eto valo khelen?', 'Checkmate miss!', 'Nice move 👏', 'Ektu taratari vai 😅', 'Oops!', 'Good game 🤝', 'Abar khelben?'].map((t, i) => <button key={t} onClick={() => socket.emit('say', i)}>{t}</button>)}
        <button onClick={() => setMuted(!muted)}>{muted ? '🔇 Unmute' : '🔔 Mute'}</button></div>
    </div>}
    <p className="info">{game.over ? 'Game over' : mineNow ? 'Your move' : 'Opponent is thinking'}{chess.inCheck() && !game.over && ', check!'}. Material {material > 0 ? '+' : ''}{material}</p>
    {moves.length > 0 && <ol className="moves">{moves.filter((_, i) => i % 2 === 0).map((m, i) => <li key={i}>{i + 1}. {m} {moves[2 * i + 1]}</li>)}</ol>}
    {!game.over && game.offer && <div className="toast" role="status">
      {game.offer === me ? '🤝 Draw offer sent' : <><span>🤝 <b>{game.players[game.offer].username}</b> offered a draw</span><button className="on" onClick={() => act('draw')}>Accept</button><button onClick={() => act('decline')}>Decline</button></>}
    </div>}
    {game.over && game.result === me && hidden !== game.id && <Confetti />}
    {game.over && hidden !== game.id && <div className="overlay"><div className={'popup' + (game.result === me ? ' win' : '')} role="dialog" aria-label={title}>
      <div className="emoji">{icon}</div><h2>{title}</h2><p>by {game.reason}</p>
      {reward && <p><b>{reward.points > 0 ? '+' : ''}{reward.points}</b> points for {user.university}<br />Rating {reward.delta >= 0 ? '+' : ''}{reward.delta}</p>}
      <button className="on" onClick={() => { socket.emit('rematch'); if (!game.bot) setDone('Rematch requested.'); }}>{offered === game.id ? 'Accept rematch' : 'Rematch'}</button>
      <button onClick={() => shareCard(title, reward?.points > 0 ? `I just won ${reward.points} points for my campus!` : `I played on University Chess Bangladesh`, user.university)}>Share result</button>
      {!game.bot && <><button onClick={() => post('/friend', { id: game.players[me === 'w' ? 'b' : 'w'].id }, 'Friend request sent.')}>Add friend</button>
        <button onClick={() => { const reason = window.prompt('Why are you reporting this player?'); if (reason) post('/report', { against: game.players[me === 'w' ? 'b' : 'w'].id, game: game.id, reason }, 'Report sent.'); }}>Report</button></>}
      {done && <p role="status">{done}</p>}
      <button onClick={clear}>New game</button><button autoFocus onClick={() => setHidden(game.id)}>View board</button>
    </div></div>}
    {game.over ? <p role="status"><b>{game.reason === 'aborted' ? 'Game aborted' : game.result === 'draw' ? 'Draw' : game.result === me ? 'You won' : 'You lost'}</b> ({game.reason}) <button className="on" onClick={clear}>New game</button></p>
      : <p>{game.ply < 2 ? <button onClick={() => act('abort')}>Abort</button> : <>
        {!game.bot && <button onClick={() => act('draw')}>{game.offer && game.offer !== me ? 'Accept draw' : game.offer === me ? 'Draw offered' : 'Offer draw'}</button>}
        <button onClick={() => window.confirm('Resign this game?') && act('resign')}>Resign</button></>}</p>}
  </section>;
}
