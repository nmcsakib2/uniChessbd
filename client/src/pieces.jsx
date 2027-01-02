// Staunty piece set by sadsnake1, CC BY-NC-SA 4.0 (non-commercial use, with credit).
export default Object.fromEntries(['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'].map(p =>
  [p, ({ squareWidth }) => <img src={`/pieces/${p}.svg`} alt="" draggable={false} style={{ width: squareWidth, height: squareWidth, display: 'block' }} />]));
