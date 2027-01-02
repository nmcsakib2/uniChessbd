import { Chess } from 'chess.js';

// the WebAssembly build is several times faster than the plain JavaScript one
export const ENGINE = typeof WebAssembly === 'object' ? '/stockfish/stockfish.wasm.js' : '/stockfish/stockfish.js';
export const MARKS = { brilliant: ['‼', '#26c2a3'], best: ['★', '#8bc34a'], good: ['✓', '#9ccc9c'], inaccuracy: ['?!', '#f7c045'], mistake: ['?', '#e58f2a'], blunder: ['??', '#fa412d'] };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const chance = cp => 1 / (1 + 10 ** (-cp / 600));

// piece left where it can be taken for less than it is worth
function sacrifice(m) {
  const c = new Chess(m.after), takes = c.moves({ verbose: true }).filter(x => x.to === m.to);
  if (!takes.length || VAL[m.piece] - (VAL[m.captured] || 0) < 2) return false;
  return takes.some(t => { if (VAL[t.piece] < VAL[m.piece]) return true; const d = new Chess(m.after); d.move(t); return !d.moves({ verbose: true }).some(x => x.to === m.to); });
}

export async function review(moves, progress, signal) {
  const engine = new Worker(ENGINE);
  signal.addEventListener('abort', () => engine.terminate());
  const evaluate = fen => new Promise((resolve, reject) => {
    const c = new Chess(fen), sign = c.turn() === 'w' ? 1 : -1;
    if (c.isCheckmate()) return resolve({ cp: -10000 * sign });
    if (c.isDraw()) return resolve({ cp: 0 });
    let cp = 0;
    engine.onerror = reject;
    engine.onmessage = e => {
      const line = String(e.data), s = line.match(/score (cp|mate) (-?\d+)/), best = line.match(/^bestmove (\S+)/);
      if (s) cp = sign * (s[1] === 'cp' ? +s[2] : s[2] > 0 ? 10000 : -10000);
      if (best) resolve({ cp, best: best[1] });
    };
    engine.postMessage(`position fen ${fen}`); engine.postMessage('go movetime 700');
  });
  const evals = [await evaluate(moves[0].before)];
  for (const [i, m] of moves.entries()) { evals.push(await evaluate(m.after)); progress(i + 1); }
  engine.terminate();
  const marks = moves.map((m, i) => {
    const sign = m.color === 'w' ? 1 : -1, before = chance(sign * evals[i].cp), after = chance(sign * evals[i + 1].cp);
    const drop = before - after, isBest = evals[i].best === m.from + m.to + (m.promotion || '');
    if ((isBest || drop < 0.02) && after > 0.45 && before < 0.95 && sacrifice(m)) return 'brilliant';
    if (isBest || drop < 0.02) return 'best';
    if (i < 8 && drop < 0.15) return 'good'; // opening moves vary a lot at this depth
    return drop < 0.08 ? 'good' : drop < 0.14 ? 'inaccuracy' : drop < 0.22 ? 'mistake' : 'blunder';
  });
  return { evals, marks };
}
