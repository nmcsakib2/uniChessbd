import { useEffect, useState } from 'react';

export const short = n => String(n || '').split('#')[0];
let cache = {}, loaded = 0;
// Campus titles for wins against people that earned points. Not official FIDE titles.
export const RANKS = [['GM', 100], ['IM', 50], ['FM', 25], ['CM', 10]];

export function Name({ u }) {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (Date.now() - loaded > 60000) { loaded = Date.now(); cache.p = fetch('/api/titles').then(r => r.json()).then(d => { cache.t = d; }).catch(() => {}); }
    cache.p?.then(() => redraw(n => n + 1));
  }, [u]);
  const wins = cache.t?.[u] || 0, rank = RANKS.find(([, need]) => wins >= need)?.[0];
  return <>{rank && <span className="title" title={`Campus title: ${wins} wins`}>{rank}</span>}{short(u)}</>;
}
