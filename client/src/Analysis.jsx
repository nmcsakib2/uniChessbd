import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import pieces from './pieces.jsx';
import './analysis.css';
import { review, MARKS, ENGINE } from './review.js';

export const copy = text => (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => window.alert('PGN copied.')).catch(() => window.prompt('Copy the PGN:', text));

// Review a finished game with Stockfish, running on this device.
export default function Analysis({ pgn: first = '', call, exit }) {
  const [pgn, setPgn] = useState(first), [text, setText] = useState(''), [at, setAt] = useState(0), [info, setInfo] = useState(), [games, setGames] = useState([]), [flip, setFlip] = useState(false);
  const moves = useMemo(() => { try { const c = new Chess(); c.loadPgn(pgn); return c.history({ verbose: true }); } catch { return null; } }, [pgn]);
  const fen = !moves?.length ? new Chess().fen() : at ? moves[at - 1].after : moves[0].before;
  const engine = useRef(), busy = useRef(false), want = useRef(fen), now = useRef(fen);
  const go = () => { busy.current = true; now.current = want.current; engine.current.postMessage(`position fen ${now.current}`); engine.current.postMessage('go movetime 1500'); };
  useEffect(() => {
    const w = engine.current = new Worker(ENGINE);
    w.onmessage = e => {
      const line = String(e.data);
      if (line.startsWith('bestmove')) { busy.current = false; if (want.current !== now.current) go(); return; }
      const m = line.match(/depth (\d+).* score (cp|mate) (-?\d+).* pv (\w\d)(\w\d)(\w)?/);
      if (!m || want.current !== now.current) return;
      const sign = now.current.split(' ')[1] === 'w' ? 1 : -1;
      setInfo({ fen: now.current, depth: m[1], mate: m[2] === 'mate', value: sign * m[3], from: m[4], to: m[5], promotion: m[6] });
    };
    w.postMessage('uci'); go();
    return () => w.terminate();
  }, []);
  useEffect(() => { want.current = fen; if (busy.current) engine.current.postMessage('stop'); else go(); }, [fen]);
  useEffect(() => { setAt(0); }, [pgn]);
  useEffect(() => { call?.('/history').then(g => setGames(g.filter(x => x.pgn).slice(0, 10))).catch(() => {}); }, []);

  const [result, setResult] = useState(), [done, setDone] = useState(null), stop = useRef();
  useEffect(() => { setResult(); setDone(null); stop.current?.abort(); }, [pgn]);
  useEffect(() => () => stop.current?.abort(), []);
  const start = () => {
    const ctl = stop.current = new AbortController();
    setDone(0); review(moves, setDone, ctl.signal).then(r => { setResult(r); setDone(null); setAt(0); }).catch(() => setDone(null));
  };
  const mark = result && at ? result.marks[at - 1] : null;
  const cur = info?.fen === fen ? info : null;
  let best = '';
  if (cur) try { best = new Chess(fen).move({ from: cur.from, to: cur.to, promotion: cur.promotion }).san; } catch { /* no legal move */ }
  const score = !cur ? '…' : cur.mate ? `Mate in ${Math.abs(cur.value)} for ${cur.value > 0 ? 'White' : 'Black'}` : (cur.value > 0 ? '+' : '') + (cur.value / 100).toFixed(1);
  const white = !cur ? 50 : cur.mate ? (cur.value > 0 ? 100 : 0) : Math.max(5, Math.min(95, 50 + cur.value / 20));
  const end = moves?.length || 0;
  return <section className="analysis"><h2>Game review</h2>
    {moves?.length > 0 && !result && <button className="go" disabled={done !== null} onClick={start}>{done === null ? 'Review game' : `Reviewing ${done} of ${moves.length}…`}</button>}
    {result && <table className="summary"><thead><tr><th>Move type</th><th>White</th><th>Black</th></tr></thead><tbody>{Object.entries(MARKS).map(([k, [icon, color]]) => <tr key={k}><td><b style={{ color }}>{icon}</b> {k}</td>{['w', 'b'].map(c => <td key={c}>{result.marks.filter((x, i) => x === k && moves[i].color === c).length}</td>)}</tr>)}</tbody></table>}
    {mark && <p className="verdict" style={{ borderColor: MARKS[mark][1] }}><b style={{ color: MARKS[mark][1] }}>{MARKS[mark][0]}</b> {moves[at - 1].san} is {mark === 'inaccuracy' ? 'an' : 'a'} {mark} move</p>}
    <div className="boardrow"><div className="evalbar" role="img" aria-label={`Evaluation ${score}`}><i style={{ height: white + '%' }} /></div><div>
    <p><b>{score}</b>{best && ` · Best: ${best}`}{cur && <small> (depth {cur.depth})</small>}</p>
    <Chessboard position={fen} customPieces={pieces} arePiecesDraggable={false} boardOrientation={flip ? 'black' : 'white'} customArrows={best ? [[cur.from, cur.to, '#ffb627']] : []} /></div></div>
    <p>{[['First', 0], ['Back', at - 1], ['Next', at + 1], ['Last', end]].map(([label, n]) => <button key={label} onClick={() => setAt(Math.max(0, Math.min(end, n)))}>{label}</button>)}<button onClick={() => setFlip(!flip)}>Flip</button></p>
    <div className="an-moves">{moves?.map((m, i) => <button key={i} className={i + 1 === at ? 'on' : ''} onClick={() => setAt(i + 1)}>{i % 2 === 0 && `${i / 2 + 1}. `}{m.san}{result && <b style={{ color: MARKS[result.marks[i]][1] }}> {MARKS[result.marks[i]][0]}</b>}</button>)}</div>
    {pgn && moves && <button className="on" onClick={() => copy(pgn)}>Copy PGN</button>}{exit && <button onClick={exit}>Back</button>}
    {!moves && <p role="alert">That PGN could not be read.</p>}
    <textarea aria-label="Paste PGN" placeholder="Paste any PGN here" value={text} onChange={e => setText(e.target.value)} />
    <button onClick={() => setPgn(text.trim())}>Load PGN</button>
    {games.length > 0 && <><h3>Your recent games</h3>{games.map(g => <p key={g._id}>{g.sides.map(s => s.username.split('#')[0]).join(' vs ')} · {g.tc} <button onClick={() => setPgn(g.pgn)}>Analyse</button><button onClick={() => copy(g.pgn)}>Copy PGN</button></p>)}</>}
  </section>;
}
