import { useEffect, useRef } from 'react';

// A layered 3D knight that hops toward the cursor (or your last tap).
export default function Knight() {
  const box = useRef();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = 30, y = window.innerHeight - 90, tx = x, ty = y;
    const aim = e => { tx = e.clientX + 24; ty = e.clientY + 24; };
    const hop = () => {
      const el = box.current, dx = tx - x, dy = ty - y, far = Math.hypot(dx, dy);
      if (!el || far < 40) return;
      const k = Math.min(1, 120 / far), from = `translate(${x}px,${y}px)`;
      x += dx * k; y += dy * k;
      el.style.transform = `translate(${x}px,${y}px)`;
      el.animate?.([{ transform: from }, { transform: `translate(${x - dx * k / 2}px,${y - dy * k / 2 - 60}px)` }, { transform: el.style.transform }], { duration: 450, easing: 'ease-in-out' });
      el.firstChild.style.transform = `rotateY(${dx < 0 ? -25 : 155}deg)`;
    };
    hop();
    window.addEventListener('pointermove', aim); window.addEventListener('pointerdown', aim);
    const t = setInterval(hop, 500);
    return () => { clearInterval(t); window.removeEventListener('pointermove', aim); window.removeEventListener('pointerdown', aim); };
  }, []);
  return <div className="knight" ref={box} aria-hidden="true"><div>{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ transform: `translateZ(${i * 1.6}px)`, color: i === 9 ? '#ffb627' : '#8a5a0c' }}>♞︎</span>)}</div></div>;
}
