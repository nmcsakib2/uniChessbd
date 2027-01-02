import { Name } from './names.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { shareCard } from './Social.jsx';
import { Zap, Flame, Hourglass, Trophy, Handshake, Ban, Flag, ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight, TriangleAlert, Volume2, VolumeX, Send, ShieldCheck, MessageCircle, Menu } from 'lucide-react';
import './port.css';
import pieces from './pieces.jsx';
import Analysis, { copy } from './Analysis.jsx';
import { PlayerCard, api } from './People.jsx';
import ResultCard from './ResultCard.jsx';
import { Fragment } from 'react';
import './mobile.css';
import Practice from './Practice.jsx';
import shortUni from './shortUni.js';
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

const SAN_GLYPH = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' },
};
function MoveNotation({ san, color }) {
  const isMate = san.includes('#');
  const isCheck = san.includes('+');
  const first = san[0];
  const glyph = SAN_GLYPH[color]?.[first];
  const rest = glyph ? san.slice(1) : san;
  return (
    <span className={'mv-txt' + (isMate ? ' mate' : isCheck ? ' check' : '')}>
      {glyph && <span className={'mv-piece ' + color}>{glyph}</span>}
      <span>{rest}</span>
    </span>
  );
}
const took = ms => ms ? (ms < 60000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.floor(ms / 60000)}m ${Math.round(ms / 1000) % 60}s`) : '';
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
  const [pickTc, setPickTc] = useState('3+2');
  const [choose, setChoose] = useState(false);
  const [link, setLink] = useState('');
  useEffect(() => { const got = code => setLink(`${location.origin}/?c=${code}`); socket.on('invite', got); return () => { socket.off('invite', got); }; }, [socket]);
  const [opts, setOpts] = useState(false);
  const [who, setWho] = useState('');
  const [analyse, setAnalyse] = useState('');
  const [practice, setPractice] = useState('');
  const [open, setOpen] = useState(false), [seen, setSeen] = useState(0);
  const [at, setAt] = useState(null), [toasts, setToasts] = useState([]), [text, setText] = useState(''), [intro, setIntro] = useState(false), [muted, setMuted] = useState(false);
  useEffect(() => { setAt(null); setToasts([]); setOpen(false); setSeen(0); setIntro(!!game && !game.over && game.ply === 0); const t = setTimeout(() => setIntro(false), 2800); return () => clearTimeout(t); }, [game?.id]);
  useEffect(() => {
    const got = m => { const key = Math.random(); setToasts(t => [...t.slice(-49), { ...m, key }]); };
    socket.on('said', got); return () => { socket.off('said', got); };
  }, [socket]);
  const [offered, setOffered] = useState(''), [done, setDone] = useState('');
  useEffect(() => { socket.on('rematch', setOffered); return () => { socket.off('rematch', setOffered); }; }, [socket]);
  useEffect(() => { setDone(''); }, [game?.id]);
  const post = (url, body, ok) => fetch('/api' + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => setDone(r.ok ? ok : 'Something went wrong.'));
  const [waiting, setWaiting] = useState({}), [secs, setSecs] = useState(25);
  useEffect(() => { socket.on('waiting', setWaiting); socket.emit('waiting'); return () => { socket.off('waiting', setWaiting); }; }, [socket]);
  useEffect(() => { setSecs(25); if (!seeking) return; const t = setInterval(() => setSecs(n => Math.max(0, n - 1)), 1000); return () => clearInterval(t); }, [seeking]);
  const list = useRef(null);
  useEffect(() => { if (at === null && list.current) { list.current.scrollTop = list.current.scrollHeight; list.current.scrollLeft = list.current.scrollWidth; } }, [game?.moves?.length, at]);
  const inbox = useRef(null);
  const theirs = toasts.filter(t => t.game === game?.id && game.players[t.from]?.id !== user._id).length;
  useEffect(() => { if (open) setSeen(theirs); if (inbox.current) inbox.current.scrollTop = inbox.current.scrollHeight; }, [open, toasts]);
  const received = useMemo(() => Date.now(), [game]);
  // low-time warning: 10s in bullet, 20s in blitz, 30s in rapid
  const msLeft = c => game ? Math.max(0, game.clock[c] - (game.running && game.turn === c ? Math.max(0, now - received) : 0)) : 0;
  const warnAt = parseInt(game?.tc) <= 1 ? 10000 : parseInt(game?.tc) <= 3 ? 20000 : 30000;
  const mineColor = game?.players.w.id === user._id ? 'w' : 'b';
  const lowSecs = game && !game.over && game.running && game.turn === mineColor && msLeft(mineColor) < warnAt ? Math.ceil(msLeft(mineColor) / 1000) : 0;
  const warned = useRef('');
  useEffect(() => {
    if (!lowSecs) return;
    if (warned.current !== game.id) { warned.current = game.id; sound(880, 880, 880); navigator.vibrate?.(200); }
    else if (lowSecs <= 10) sound(880);
  }, [lowSecs]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(t); }, []);
  useEffect(() => { setPick(null); if (game) setSeeking(''); }, [game]);
  useEffect(() => () => { socket.emit('cancel'); }, [socket]);

  const toPgn = () => {
    const c = new Chess();
    (game.moves || []).forEach(m => c.move(m));
    c.header('White', game.players.w.username.split('#')[0], 'Black', game.players.b.username.split('#')[0], 'Site', 'University Chess Bangladesh');
    return c.pgn();
  };
  if (analyse && (!game || game.over)) return <Analysis pgn={analyse} exit={() => setAnalyse('')} />;
  if (!game && practice) return <Practice level={practice} exit={() => setPractice('')} />;
  if (!game) {
    const bot = tc => { setSeeking(''); socket.emit('cancel'); socket.emit('bot', { tc, level }); };
    const seek = (tc, only = human) => { setSeeking(tc); socket.emit('seek', { tc, human: only }); };
    return <div className="db-home">
      <div className="db-panel">
        <div className="db-panel-top"><span className="db-defending">Defending <abbr title={user.university}>{shortUni(user.university)}</abbr></span></div>
        <h1 className="db-title">Play Campus Chess</h1>
        <p className="db-tagline">Every match moves your university up the board.</p>
        <div className="db-stats-strip"><div><span>BLITZ ELO</span><b className="green">{user.ratings.blitz}</b></div><div><span>YOUR GAMES</span><b>{user.stats.w + user.stats.d + user.stats.l}</b></div><div><span>WINS</span><b>{user.stats.w}</b></div></div>
        <div className="db-label">TIME CONTROL</div>
        <p className="note">Moves can be slow on our free server, so every time control adds seconds per move.</p>
        <div className="db-modes">{[['1+1', <Zap />, 'Bullet'], ['3+2', <Flame />, 'Blitz'], ['10+2', <Hourglass />, 'Rapid'], ['10+5', <Hourglass />, 'Rapid']].map(([tc, icon, name]) =>
          <button key={tc} type="button" className={'db-mode' + (tc === pickTc ? ' on' : '')} onClick={() => { setPickTc(tc); seek(tc); }}>
            <span className="db-mode-ico">{icon}</span><span className="db-mode-meta"><b>{tc}</b><small>{name}</small>{waiting[tc] - (tc === seeking) > 0 && <span className="wait">{waiting[tc] - (tc === seeking)} player waiting</span>}</span></button>)}</div>
        <label className="db-toggle"><span><b>Humans Only</b><small>{human ? 'Waiting for a real player' : 'Bot joins after 25s'}</small></span>
          <input type="checkbox" checked={human} onChange={e => { setHuman(e.target.checked); if (seeking) seek(seeking, e.target.checked); }} /></label>
        {seeking ? <div className="db-seeking" role="status"><span className="spinner" /><span>Searching {seeking}… {!human && `Bot joins in ${secs}s.`}</span><button type="button" onClick={() => { setSeeking(''); socket.emit('cancel'); }}>Cancel</button></div>
          : <p><small>Tap a time control to start.</small></p>}
        <button type="button" className="db-sec-btn" onClick={() => setChoose(!choose)}>Challenge a Friend (1v1 Link)</button>
        {choose && <p>Choose a format: {['1+1', '3+2', '10+2', '10+5'].map(tc => <button key={tc} onClick={() => { setSeeking(''); setChoose(false); socket.emit('invite', tc); }}>{tc}</button>)}</p>}
        {link && <div className="db-invite"><span className="db-invite-url">{link}</span><button type="button" onClick={() => (navigator.share ? navigator.share({ url: link }) : navigator.clipboard.writeText(link)).catch(() => {})}>Copy</button></div>}
        <div className="db-bot-row"><div className="db-bot-levels">{['easy', 'medium', 'hard'].map(l => <button key={l} type="button" className={l === level ? 'on' : ''} onClick={() => setLevel(l)}>{l}</button>)}</div>
          <button type="button" className="db-bot-go" onClick={() => bot(pickTc)}>Play {level} bot</button></div>
        
        <p><small>Bot win: Easy 0, Medium +1, Hard +1. Loss −1. Only your first 7 bot games in 24 hours affect university points. Games against your own institution give no points.</small></p>
      </div></div>;
  }

  const me = game.players.w.id === user._id ? 'w' : 'b';
  const bar = c => {
    const p = game.players[c];
    const ms = msLeft(c), low = !game.over && ms < warnAt;
    const awayFor = !game.over && game.away?.[c] !== undefined ? Math.max(0, Math.ceil((game.away[c] - (now - received)) / 1000)) : null;
    const s = Math.floor(ms / 1000);
    return <div className={'bar' + (game.turn === c && !game.over ? ' turn' : '')}><Badge name={p.uni} /><div><b className={game.bot && p.uni === 'Bot' ? '' : 'plink'} onClick={() => p.uni !== 'Bot' && setWho(p.username)}><Name u={p.username} />{p.username === 'Sakib' && <span className="admin"><ShieldCheck size={14} /> Admin</span>}</b> ({p.rating})<small>{p.uni}</small></div>
      {awayFor !== null && <em className="away" role="status">Disconnected: resigns in {awayFor}s</em>}<time className={low ? 'low' : ''}>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}{ms < 10000 && '.' + Math.floor(ms % 1000 / 100)}</time></div>;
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
  const icon = game.result === me ? <Trophy size={64} /> : game.result === 'draw' ? <Handshake size={64} /> : game.reason === 'aborted' ? <Ban size={64} /> : <Flag size={64} />;
  const reward = summary?.id === game.id ? summary : null;
  const left = chess.board().flat().filter(Boolean);
  const material = left.reduce((n, x) => n + ({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 })[x.type] * (x.color === me ? 1 : -1), 0);
  const moves = game.moves || [];
  return <section className={`match${game.over ? '' : ' live'}${opts ? ' opts' : ''}`}>
    <div className="bottombar">
      <button onClick={() => setOpts(!opts)}><Menu size={22} />Options</button>
      <button disabled={game.bot} onClick={() => setOpen(!open)}><MessageCircle size={22} />Chat{!muted && theirs > seen && !open && <span>{theirs - seen}</span>}</button>
      <button onClick={() => goto((at ?? total) - 1)}><ChevronLeft size={22} />Back</button>
      <button onClick={() => goto((at ?? total) + 1)}><ChevronRight size={22} />Forward</button>
    </div>
    {!game.bot && <>
      <div className={open ? 'inbox open' : 'inbox'} aria-label="Game chat">
        <div className="inbox-head"><b>Chat</b>
          <button aria-label={muted ? 'Unmute chat' : 'Mute chat'} onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
          <button aria-label="Close chat" onClick={() => setOpen(false)}>✕</button></div>
        <div className="inbox-list" ref={inbox}>
          {muted ? <p>Chat is muted.</p> : !toasts.length ? <p>No messages yet. Say hello!</p> : toasts.filter(t => t.game === game.id).map(t => <div key={t.key} className={t.from === me ? 'bubble mine' : 'bubble'}><small><Name u={game.players[t.from].username} /></small>{t.text}</div>)}</div>
        <div className="quick">{['Good luck!', 'Vai, eto valo khelen?', 'Checkmate miss!', 'Nice move', 'Ektu taratari vai', 'Oops!', 'Good game', 'Abar khelben?'].map((t, i) => <button key={t} onClick={() => socket.emit('say', i)}>{t}</button>)}</div>
        <div className="chat"><input aria-label="Chat message" placeholder="Say something…" maxLength={60} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && text.trim()) { socket.emit('chat', text); setText(''); } }} />
          <button aria-label="Send" onClick={() => { socket.emit('chat', text); setText(''); }}><Send size={16} /></button></div>
      </div>
      {!open && !muted && toasts.at(-1)?.game === game.id && <button className="peek" onClick={() => setOpen(true)}><b><Name u={game.players[toasts.at(-1).from].username} /></b>: {toasts.at(-1).text}</button>}
      <button className="chat-fab" aria-label="Open chat" onClick={() => setOpen(!open)}><MessageCircle size={24} />{!open && !muted && theirs > seen && <span>{theirs - seen}</span>}</button>
    </>}
    <div className="game">
    {game.same && !game.over && <p className="note"><TriangleAlert size={16} /> You’re both from {user.university}. This game changes ratings but gives no university points.</p>}
    {bar(me === 'w' ? 'b' : 'w')}
    <Chessboard position={viewing ? past.fen() : ghost.fen()} customPieces={pieces} onPieceDrop={drop} onPieceDragBegin={(piece, sq) => mineNow && setPick(sq)} onPieceDragEnd={() => setPick(null)} onSquareClick={click} onSquareRightClick={() => { setPick(null); socket.emit('premove', null); }} customSquareStyles={viewing ? {} : styles} customBoardStyle={{ borderRadius: 10, boxShadow: '0 20px 50px #0009' }} boardOrientation={me === 'w' ? 'white' : 'black'} customDarkSquareStyle={{ backgroundColor: '#2f7d62' }} customLightSquareStyle={{ backgroundColor: '#f3ecd6' }} />
    {bar(me)}
    {pre.length > 0 && <button onClick={() => socket.emit('premove', null)}>Cancel {pre.length} premove(s)</button>}
    {intro && game.ply === 0 && <div className="vs" onClick={() => setIntro(false)}>{['w', 'b'].map((c, i) => <Fragment key={c}>{i > 0 && <span>VS</span>}<div><img className="side" src={`/pieces/${c}N.png`} alt={c === 'w' ? 'White' : 'Black'} /><b><Name u={game.players[c].username} /></b><small>{shortUni(game.players[c].uni)} · {game.players[c].rating}</small></div></Fragment>)}</div>}
    <p className="info">{game.over ? 'Game over' : mineNow ? 'Your move' : 'Opponent is thinking'}{chess.inCheck() && !game.over && ', check!'}. Material {material > 0 ? '+' : ''}{material}</p>
    {!game.over && game.offer && <div className="toast" role="status">
      {game.offer === me ? 'Draw offer sent' : <><span><Handshake size={18} /> <b><Name u={game.players[game.offer].username} /></b> offered a draw</span><button className="on" onClick={() => act('draw')}>Accept</button><button onClick={() => act('decline')}>Decline</button></>}
    </div>}
    {game.over && game.result === me && hidden !== game.id && <Confetti />}
    {who && <PlayerCard query={who} call={api} user={user} socket={socket} close={() => setWho('')} />}
    {game.over && hidden !== game.id && <ResultCard state={game.reason === 'aborted' ? 'aborted' : game.result === 'draw' ? 'draw' : game.result === me ? 'win' : 'loss'}
      title={title.replace('!', '')} reason={game.reason === 'timeout' ? 'on time' : game.reason === 'aborted' ? 'no points or rating change' : `by ${game.reason}`} color={me}
      points={reward?.points} delta={reward?.delta} uni={shortUni(user.university)} done={done} rematch={offered === game.id ? 'Accept rematch' : 'Rematch'}
      onRematch={() => { socket.emit('rematch'); if (!game.bot) setDone('Rematch requested.'); }} onNew={clear} onView={() => setHidden(game.id)}
      onShare={() => shareCard(title, reward?.points > 0 ? `I just won ${reward.points} points for my campus!` : `I played on University Chess Bangladesh`, user.university)}
      onAnalyse={game.moves?.length ? () => setAnalyse(toPgn()) : null} onCopy={game.moves?.length ? () => copy(toPgn()) : null}
      onFriend={game.bot ? null : () => post('/friend', { id: game.players[me === 'w' ? 'b' : 'w'].id }, 'Friend request sent.')}
      onReport={game.bot ? null : () => { const reason = window.prompt('Why are you reporting this player?'); if (reason) post('/report', { against: game.players[me === 'w' ? 'b' : 'w'].id, game: game.id, reason }, 'Report sent.'); }} />}
    {game.over ? <p role="status"><b>{game.reason === 'aborted' ? 'Game aborted' : game.result === 'draw' ? 'Draw' : game.result === me ? 'You won' : 'You lost'}</b> ({game.reason}) <button className="on" onClick={clear}>New game</button></p>
      : <p className="actions">{game.ply < 2 ? <button onClick={() => act('abort')}>Abort</button> : <>
        {!game.bot && <button onClick={() => act('draw')}>{game.offer && game.offer !== me ? 'Accept draw' : game.offer === me ? 'Draw offered' : 'Offer draw'}</button>}
        <button onClick={() => window.confirm('Resign this game?') && act('resign')}>Resign</button></>}</p>}
    </div>
    <aside className="m-right">
      <div className="moves-box" aria-label="Move history">
        {moves.length === 0 ? (
          <p className="moves-empty">No moves yet</p>
        ) : (
          <ol className="moves" ref={list}>
            {moves.filter((_, i) => i % 2 === 0).map((m, i) => {
              const wIdx = 2 * i + 1;
              const bIdx = 2 * i + 2;
              return (
                <li key={i}>
                  <span className="ply-num">{i + 1}.</span>
                  <button type="button" className={'mv' + ((at ?? total) === wIdx ? ' active' : '')} onClick={() => goto(wIdx)}>
                    <MoveNotation san={m} color="w" /><small>{took(game.times?.[wIdx - 1])}</small>
                  </button>
                  {moves[2 * i + 1] ? (
                    <button type="button" className={'mv' + ((at ?? total) === bIdx ? ' active' : '')} onClick={() => goto(bIdx)}>
                      <MoveNotation san={moves[2 * i + 1]} color="b" /><small>{took(game.times?.[bIdx - 1])}</small>
                    </button>
                  ) : <span />}
                </li>
              );
            })}
          </ol>
        )}
        <div className="nav-moves">
          <button type="button" className="nav-edge" aria-label="First move" onClick={() => goto(0)} disabled={(at ?? total) <= 0}><ChevronsLeft /></button>
          <button type="button" aria-label="Previous move" onClick={() => goto((at ?? total) - 1)} disabled={(at ?? total) <= 0}><ChevronLeft /></button>
          <button type="button" aria-label="Next move" onClick={() => goto((at ?? total) + 1)} disabled={(at ?? total) >= total}><ChevronRight /></button>
          <button type="button" className="nav-edge" aria-label="Latest move" onClick={() => goto(total)} disabled={(at ?? total) >= total}><ChevronsRight /></button>
          {viewing && <button type="button" className="on live-btn" onClick={() => { setAt(null); }}>Live</button>}
        </div>
      </div>

    </aside>
  </section>;
}
