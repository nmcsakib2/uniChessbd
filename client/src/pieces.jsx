// Original 3D-style pieces: one shape per piece, shaded with gradients.
const BASE = 'M9 41h27v-3q-1-3-5-4H14q-4 1-5 4z';
const SHAPES = {
  P: <><circle cx="22.5" cy="13" r="6.5" /><path d="M17 19h11q-1 2-3 3q1 8 5 12H15q4-4 5-12q-2-1-3-3z" /></>,
  R: <path d="M12 8h5v4h3V8h5v4h3V8h5v10l-4 3v9l3 4H13l3-4v-9l-4-3z" />,
  N: <><path d="M14 34c0-9 9-10 9-17-3 2-6 6-10 4l-3-3c1-5 5-8 9-11l1-5 5 4c9 2 13 12 9 28z" /><circle cx="19" cy="13" r="1.3" className="cut" /></>,
  B: <><circle cx="22.5" cy="7" r="3" /><path d="M22.5 10c8 5 10 13 4 18l3 6h-14l3-6c-6-5-4-13 4-18z" /><path d="M25 15l-5 7" className="line" /></>,
  Q: <><path d="M10 13l7 9 1-13 4.500 12L27 9l1 13 7-9-5 21H15z" /><circle cx="10" cy="11" r="2.500" /><circle cx="18" cy="7.500" r="2.500" /><circle cx="27" cy="7.500" r="2.500" /><circle cx="35" cy="11" r="2.500" /></>,
  K: <><path d="M21 3h3v3h3v3h-3v5h-3V9h-3V6h3z" /><path d="M22.5 15c4-5 14-3 13 5-1 5-6 9-5 14h-16c1-5-4-9-5-14-1-8 9-10 13-5z" /></>
};
const COLORS = { w: ['#ffffff', '#e8e4da', '#9d978a', '#4a463d'], b: ['#8b8781', '#4a4744', '#191817', '#0b0b0a'] };

export default Object.fromEntries(['w', 'b'].flatMap(c => Object.keys(SHAPES).map(k => [c + k, ({ squareWidth }) => {
  const [light, mid, dark, edge] = COLORS[c];
  return <svg width={squareWidth} height={squareWidth} viewBox="0 0 45 45" style={{ display: 'block' }}>
    <defs><linearGradient id={'g' + c} x1="0" x2="1" y1="0" y2=".35"><stop offset="0" stopColor={mid} /><stop offset=".32" stopColor={light} /><stop offset=".65" stopColor={mid} /><stop offset="1" stopColor={dark} /></linearGradient></defs>
    <ellipse cx="24" cy="41.500" rx="16" ry="2.800" fill="#0005" />
    <g fill={`url(#g${c})`} stroke={edge} strokeWidth=".8" strokeLinejoin="round">{SHAPES[k]}<path d={BASE} /></g>
    <style>{'.cut{fill:#d33;stroke:none}.line{fill:none;stroke-width:1.6}'}</style>
  </svg>;
}])));
