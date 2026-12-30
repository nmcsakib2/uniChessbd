import { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';

const tips = ['Challenge a friend with an invite link', 'Host your own tournament', 'See your rating graph and replay games in Profile', 'Premove up to 3 moves', 'Send quick messages during a game', 'Institution missing? Type its full name to add it', 'Install the app from the top bar'];

export default function Banner({ socket, playing }) {
  const [i, setI] = useState(0), [notice, setNotice] = useState(''), [closed, setClosed] = useState('');
  useEffect(() => {
    const load = () => fetch('/api/stats').then(r => r.json()).then(d => setNotice(d.notice || '')).catch(() => {});
    load();
    const a = setInterval(load, 10000), b = setInterval(() => setI(n => n + 1), 4000);
    socket.on('announce', setNotice);
    const again = () => socket.on('announce', setNotice);
    socket.on('connect', again);
    return () => { clearInterval(a); clearInterval(b); socket.off('announce', setNotice); socket.off('connect', again); };
  }, [socket]);
  return <>
    {notice && notice !== closed && <div className="announce" role="alert"><Megaphone size={18} /> {notice} <button aria-label="Close" onClick={() => setClosed(notice)}><X size={16} /></button></div>}
    {!playing && <div className="ticker"><span key={i}>{tips[i % tips.length]}</span></div>}
  </>;
}
