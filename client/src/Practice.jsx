import { useEffect, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

import pieces from './pieces.jsx';
const LEVELS = { Expert: [10, 500], Master: [20, 1200] };

export default function Practice({ level, exit }) {
  const chess = useRef(new Chess()), engine = useRef(), [fen, setFen] = useState(chess.current.fen()), [me, setMe] = useState('w'), [error, setError] = useState('');
  const think = () => { engine.current.postMessage(`position fen ${chess.current.fen()}`); engine.current.postMessage(`go movetime ${LEVELS[level][1]}`); };
  useEffect(() => {
    const w = engine.current = new Worker('/stockfish/stockfish.js');
    w.onerror = () => setError('Stockfish could not load on this device.');
    w.onmessage = e => {
      const m = String(e.data).match(/^bestmove (\w\d)(\w\d)(\w)?/);
      if (!m) return;
      try { chess.current.move({ from: m[1], to: m[2], promotion: m[3] }); setFen(chess.current.fen()); } catch { /* reply to a previous game */ }
    };
    w.postMessage('uci'); w.postMessage(`setoption name Skill Level value ${LEVELS[level][0]}`);
    return () => w.terminate();
  }, [level]);
  const x = chess.current;
  const drop = (from, to, piece) => {
    if (x.turn() !== me) return false;
    try { x.move({ from, to, promotion: piece[1].toLowerCase() }); } catch { return false; }
    setFen(x.fen()); if (!x.isGameOver()) think();
    return true;
  };
  const restart = color => { engine.current.postMessage('stop'); x.reset(); setFen(x.fen()); setMe(color); if (color === 'b') think(); };
  const status = error || (x.isCheckmate() ? (x.turn() === me ? 'Checkmate. Stockfish wins.' : 'Checkmate. You win!') : x.isDraw() ? 'Draw.' : x.turn() === me ? 'Your move' : 'Stockfish is thinking…');
  return <section className="practice"><h2>{level} practice</h2><p>No points or rating.</p>
    <Chessboard customPieces={pieces} position={fen} onPieceDrop={drop} boardOrientation={me === 'w' ? 'white' : 'black'} />
    <p role="status"><b>{status}</b></p>
    <button onClick={() => restart('w')}>New as White</button><button onClick={() => restart('b')}>New as Black</button><button className="on" onClick={exit}>Back</button>
    <p><small>Powered by <a href="/stockfish/Copying.txt">Stockfish.js (GPL v3)</a></small></p>
  </section>;
}
