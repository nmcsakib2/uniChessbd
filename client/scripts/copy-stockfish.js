import { cpSync, mkdirSync } from 'fs';
// Stockfish (GPL v3) is served as its own file and runs in a Web Worker.
mkdirSync('public/stockfish', { recursive: true });
for (const f of ['stockfish.js', 'stockfish.wasm.js', 'stockfish.wasm', 'Copying.txt']) { try { cpSync(`node_modules/stockfish.js/${f}`, `public/stockfish/${f}`); } catch (e) { if (f === 'stockfish.js') throw e; } }
