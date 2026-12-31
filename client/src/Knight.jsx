import { useEffect, useRef } from 'react';

// A real 3D knight (three.js, loaded only when needed) that hops toward the cursor or your last tap.
async function build(holder) {
  const T = await import('three');
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio)); renderer.setSize(60, 75);
  holder.append(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 0.8, 0.1, 50), knight = new T.Group();
  camera.position.set(0, 2, 9); camera.lookAt(0, 1.55, 0);
  const mat = new T.MeshStandardMaterial({ color: 0x23252a, roughness: 0.28, metalness: 0.7 });
  // side profile of the head and neck, facing left
  const s = new T.Shape();
  s.moveTo(-0.8, 0.55); s.bezierCurveTo(-0.9, 1.2, -0.2, 1.4, 0, 1.75); s.lineTo(-0.45, 1.6); s.lineTo(-0.75, 1.4); s.lineTo(-1.1, 1.65);
  s.bezierCurveTo(-1, 2.1, -0.6, 2.5, -0.35, 2.75); s.lineTo(-0.3, 3.2); s.lineTo(0, 2.92); s.lineTo(0.2, 3.25); s.lineTo(0.38, 2.88);
  s.bezierCurveTo(1.15, 2.4, 1.15, 1.4, 0.8, 0.55);
  const head = new T.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.16, bevelSegments: 5, curveSegments: 24 });
  head.translate(0, 0, -0.22); knight.add(new T.Mesh(head, mat));
  const base = new T.LatheGeometry([[0, 0], [1.25, 0], [1.25, 0.18], [1.05, 0.25], [1.1, 0.4], [0.85, 0.5], [0.9, 0.65], [0, 0.65]].map(([x, y]) => new T.Vector2(x, y)), 40);
  knight.add(new T.Mesh(base, mat));
  const eye = new T.Mesh(new T.SphereGeometry(0.09), new T.MeshBasicMaterial({ color: 0xff2a2a }));
  for (const z of [0.38, -0.38]) { const e = eye.clone(); e.position.set(-0.35, 2.35, z); knight.add(e); }
  const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(-3, 5, 6);
  const rim = new T.DirectionalLight(0xff4433, 2.5); rim.position.set(4, 3, -3); // red edge, so it shows on the dark page
  scene.add(rim, knight, sun, new T.HemisphereLight(0xffffff, 0x335544, 1.4));
  return {
    turn(angle) { knight.rotation.y = angle; renderer.render(scene, camera); },
    dispose() { renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); }
  };
}

export default function Knight() {
  const box = useRef();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = 20, y = window.innerHeight - 130, tx = x, ty = y, angle = 0.5, goal = 0.5, frame, view, gone;
    const el = box.current;
    el.style.transform = `translate(${x}px,${y}px)`;
    const aim = e => { tx = e.clientX + 20; ty = e.clientY + 10; };
    const hop = () => {
      const dx = tx - x, dy = ty - y, far = Math.hypot(dx, dy);
      if (far < 50) return;
      const k = Math.min(1, 130 / far), from = `translate(${x}px,${y}px)`;
      x += dx * k; y += dy * k; goal = dx < 0 ? 0.45 : Math.PI - 0.45;
      el.style.transform = `translate(${x}px,${y}px)`;
      el.animate?.([{ transform: from }, { transform: `translate(${x - dx * k / 2}px,${y - dy * k / 2 - 60}px)` }, { transform: el.style.transform }], { duration: 450, easing: 'ease-in-out' });
    };
    const draw = () => { angle += (goal - angle) * 0.12; view.turn(angle + Math.sin(Date.now() / 700) * 0.15); frame = requestAnimationFrame(draw); };
    build(el).then(v => { if (gone) return v.dispose(); view = v; draw(); }).catch(() => {}); // no WebGL: no knight
    window.addEventListener('pointermove', aim); window.addEventListener('pointerdown', aim);
    const t = setInterval(hop, 550);
    return () => { gone = true; clearInterval(t); cancelAnimationFrame(frame); view?.dispose(); window.removeEventListener('pointermove', aim); window.removeEventListener('pointerdown', aim); };
  }, []);
  return <div className="knight" ref={box} aria-hidden="true" />;
}
