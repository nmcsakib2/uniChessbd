import { useEffect, useRef } from 'react';
import { Badge } from './Play.jsx';

const items = [['University of Dhaka', 4, 16, 40], ['BUET', 88, 14, 70], ['Mawlana Bhashani Science and Technology University', 8, 48, 90], ['University of Rajshahi', 92, 40, 30],
  ['Jahangirnagar University', 3, 76, 60], ['University of Chittagong', 85, 70, 100], ['Shahjalal University of Science and Technology', 16, 90, 30], ['Khulna University', 76, 90, 55]];

export default function Floaters() {
  const box = useRef();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = e => {
      box.current.style.setProperty('--mx', e.clientX / window.innerWidth - 0.5);
      box.current.style.setProperty('--my', e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return <div className="floaters" ref={box} aria-hidden="true">
    {items.map(([name, x, y, depth], i) => <div key={name} style={{ left: x + '%', top: y + '%', '--d': depth + 'px' }}><span style={{ animationDelay: -i * 0.9 + 's' }}><Badge name={name} /></span></div>)}
  </div>;
}
