import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Play, { Badge } from './Play.jsx';
import { Stats, Footer, Feedback, Install, Mute } from './Extras.jsx';
import Tournaments from './Tournaments.jsx';
import Admin from './Admin.jsx';
import Profile from './Profile.jsx';
import Banner from './Banner.jsx';
import { Podium } from './Podium.jsx';
import { Friends } from './Social.jsx';
import Board from './Board.jsx';
import History from './History.jsx';
import './port.css';
import People from './People.jsx';
import Knight from './Knight.jsx';
import { short } from './names.jsx';
import './extra.css';
import Analysis from './Analysis.jsx';
import Floaters from './Floaters.jsx';

// Vercel only forwards polling; Render uses a faster WebSocket
const socket = io({ ...(location.hostname.endsWith('vercel.app') && { addTrailingSlash: false, transports: ['polling'] }), autoConnect: false });
const call = async (url, body) => {
  const r = await fetch('/api' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed. Try again shortly.');
  return data;
};

const kindOf = n => /university/i.test(n) ? 'University' : /polytechnic/i.test(n) ? 'Polytechnic' : /medical college/i.test(n) ? 'Medical College' : /college/i.test(n) ? 'College' : /school/i.test(n) ? 'School' : 'University';
const others = {
  'Medical College': ['Dhaka Medical College', 'Sir Salimullah Medical College', 'Shaheed Suhrawardy Medical College', 'Chittagong Medical College', 'Rajshahi Medical College', 'Mymensingh Medical College', 'Sher-e-Bangla Medical College', 'Rangpur Medical College'],
  Polytechnic: ['Dhaka Polytechnic Institute', 'Chittagong Polytechnic Institute', 'Rajshahi Polytechnic Institute', 'Khulna Polytechnic Institute', 'Tangail Polytechnic Institute', 'Mymensingh Polytechnic Institute', 'Bogura Polytechnic Institute', 'Barishal Polytechnic Institute'],
  College: ['Notre Dame College', 'Dhaka College', 'Holy Cross College', 'Viqarunnisa Noon School and College', 'Rajuk Uttara Model College', 'Adamjee Cantonment College', 'Chittagong College', 'Rajshahi College'],
  School: ['Ideal School and College', 'Motijheel Government Boys High School', 'St. Joseph Higher Secondary School', 'Rajshahi Collegiate School', 'Chittagong Collegiate School', 'Mymensingh Zilla School', 'Bindubashini Government Boys High School']
};

const popular = ['University of Dhaka', 'BUET', 'University of Rajshahi', 'University of Chittagong', 'Jahangirnagar University', 'Mawlana Bhashani Science and Technology University', 'Shahjalal University of Science and Technology', 'Khulna University', 'Jagannath University', 'National University'];

function Google({ clientId, onNeed }) {
  const box = useRef(), [err, setErr] = useState('');
  useEffect(() => {
    const draw = () => {
      window.google.accounts.id.initialize({ client_id: clientId, callback: r => call('/google', { credential: r.credential }).then(d => d.needUniversity ? onNeed(r.credential) : location.reload()).catch(e => setErr(e.message)) });
      window.google.accounts.id.renderButton(box.current, { theme: 'filled_black', shape: 'pill', text: 'continue_with' });
    };
    if (window.google) return draw();
    const s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', onload: draw });
    document.head.append(s);
  }, [clientId]);
  return <div className="google"><p>Sign in with Google (optional). University email selects your university automatically.</p><div ref={box} />{err && <p role="alert">{err}</p>}</div>;
}

function Join({ unis, done, clientId }) {
  const [cred, setCred] = useState(''), [kind, setKind] = useState('University');
  const [q, setQ] = useState(''), [uni, setUni] = useState(''), [name, setName] = useState(''), [err, setErr] = useState('');
  const all = kind === 'University' ? unis : others[kind];
  const found = all.filter(u => u.toLowerCase().includes(q.toLowerCase()));
  const typed = q.trim();
  const shown = q ? found.slice(0, 8) : kind === 'University' ? popular : all;
  if (typed.length >= 4 && new RegExp(kind, 'i').test(typed) && kindOf(typed) === kind && !found.includes(typed)) shown.push(typed);
  const submit = e => { e.preventDefault(); (cred ? call('/google', { credential: cred, university: uni, username: name }).then(() => location.reload()) : call('/join', { university: uni, username: name }).then(done)).catch(x => setErr(x.message)); };
  return <form className="join" onSubmit={submit}>
    <h2>Where do you study?</h2>
    {['University', 'College', 'Medical College', 'Polytechnic', 'School'].map(k => <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => { setKind(k); setQ(''); setUni(''); }}>{k} student</button>)}
    <p>Not listed? Search its full name, including “{kind}”, then tap it to add.</p>
    {clientId && !cred && <Google clientId={clientId} onNeed={setCred} />}
    {cred && <p role="status">We couldn’t tell your university from that email. Choose it below.</p>}
    <input aria-label="Search" placeholder={`Search ${kind.toLowerCase()} name`} value={q} onChange={e => setQ(e.target.value)} />
    <div className="picks">{shown.map(u => <button type="button" key={u} className={u === uni ? 'on' : ''} onClick={() => setUni(u)}><Badge name={u} /> {u}</button>)}</div>
    <label>Player name (optional)<input maxLength={16} value={name} onChange={e => setName(e.target.value)} /></label>
    {err && <p role="alert">{err}</p>}
    <button className="on big" disabled={!uni}>{uni ? `Play for ${uni}` : 'Choose where you study to play'}</button>
    <p>No sign-up. This browser remembers you, and your university stays fixed.</p>
  </form>;
}

export default function App() {
  const [user, setUser] = useState(null), [page, setPage] = useState('Play'), [unis, setUnis] = useState([]), [game, setGame] = useState(null), [joining, setJoining] = useState(false), [profTab, setProfTab] = useState('Profile'), [fb, setFb] = useState(false), [ask, setAsk] = useState(null), [lbTab, setLbTab] = useState('Rankings'), [clientId, setClientId] = useState(null);
  const refresh = () => call('/me').then(setUser).catch(() => {});
  useEffect(() => { refresh(); call('/config').then(c => setClientId(c.googleClientId)).catch(() => {}); call('/universities').then(setUnis).catch(() => {}); }, []);
  useEffect(() => {
    if (!user?._id) return;
    socket.on('game', g => { setGame(g); if (!g.over) setPage('Play'); });
    socket.on('board', refresh);
    socket.on('nogame', () => setGame(g => (g?.over ? g : null)));
    const code = new URLSearchParams(location.search).get('c');
    if (code) socket.once('connect', () => { socket.emit('accept', code); history.replaceState(null, '', '/'); });
    socket.on('challenged', c => window.confirm(`${c.name} challenges you (${c.tc}). Play?`) && socket.emit('accept', c.code));
    socket.on('friendreq', setAsk);
    call('/friends').then(d => d.requests[0] && setAsk({ id: d.requests[0]._id, name: d.requests[0].username })).catch(() => {});
    socket.on('notice', m => window.alert(m));
    socket.connect();
    return () => { socket.off(); socket.disconnect(); setGame(null); };
  }, [user?._id]);
  return <>
    <nav><b><img className="brand" src="/logo.png" alt="" /><span> University Chess Bangladesh</span></b>
      <div className="links">{['Play', 'Leaderboard', 'Tournaments', 'Analyse', ...(user?.email === 'st25013@mbstu.ac.bd' ? ['Analytics'] : [])].map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => setPage(p)}>{p}</button>)}</div>
      <Mute /><Install />
      {user && <button className="me" title="Profile and history" aria-label="Profile" onClick={() => setPage('Profile')}>{user.avatar ? <img src={user.avatar} alt="" referrerPolicy="no-referrer" /> : user.username[0].toUpperCase()}</button>}
    </nav>
    <Banner socket={socket} playing={!!game} />
    {page === 'Play' && !game && <Floaters />}
    <main>
      {page === 'Play' && <>
        {!game && <header className="hero"><div><h1>Your campus is on the board.</h1><p>Win games, earn points, take your university to number one.</p></div><img className="tile" src="/logo.png" alt="" /></header>}
        {!game && <Stats />}
        {user ? <Play socket={socket} game={game} user={user} clear={() => setGame(null)} /> : <>
          <div className="db-home">
            <div className="db-panel"><h1 className="db-title">Play Campus Chess</h1><p className="db-tagline">Every match moves your university up the board. Browse the rankings freely, and join when you are ready to play.</p>
              <button className="db-play-btn" onClick={() => setJoining(true)}>Choose your campus to play</button></div></div>
          {(joining || location.search.includes('c=')) && <div className="joinwrap"><button aria-label="Close" onClick={() => setJoining(false)}>✕</button><Join unis={unis} done={setUser} clientId={clientId} /></div>}
        </>}
        {!game && clientId && user && !user.googleId && <Google clientId={clientId} />}
        {!game && <Board call={call} kindOf={kindOf} />}
        {!game && <section><h2>How points work</h2><p>Win: 3 points. Draw: 1. Beat someone rated 100+ higher: 1 extra.</p><p>Checkmates count at any length. Other wins need 20 half-moves. Bot games have their own points. Repeat games against the same person earn less.</p></section>}
      </>}
      {page === 'Leaderboard' && <><div className="pills">{['Rankings', 'Find players'].map(t => <button key={t} className={t === lbTab ? 'on' : ''} onClick={() => setLbTab(t)}>{t}</button>)}</div>
        {lbTab === 'Rankings' ? <Board full call={call} kindOf={kindOf} socket={socket} user={user} /> : <People call={call} user={user} socket={socket} />}</>}
      {page === 'Analyse' && (game && !game.over ? <section><p>Finish your game first, then analyse it.</p></section> : <Analysis call={user ? call : null} />)}
      {page === 'Tournaments' && <Tournaments user={user} socket={socket} call={call} />}
      {page === 'Analytics' && <Admin call={call} />}
      {page === 'Profile' && user && <div className="pills">{['Profile', 'History'].map(t => <button key={t} className={t === profTab ? 'on' : ''} onClick={() => setProfTab(t)}>{t}</button>)}</div>}
      {page === 'Profile' && user && profTab === 'History' && <History user={user} call={call} />}
      {page === 'Profile' && user && profTab === 'Profile' && <Profile user={user} call={call} refresh={refresh}>
        <div>{user.googleId ? <button onClick={() => call('/logout', {}).then(() => location.reload())}>Sign out</button> : clientId && <Google clientId={clientId} />}</div>
      </Profile>}
      {page === 'Profile' && user && profTab === 'Profile' && <Friends call={call} socket={socket} />}
      {!game && <Footer />}
    </main>
    {ask && <div className="toast" role="alert"><span><b>{short(ask.name)}</b> sent you a friend request</span>
      <button className="on" onClick={() => call('/friend', { id: ask.id }).then(() => setAsk(null))}>Accept</button><button onClick={() => setAsk(null)}>Later</button></div>}
    {!game && <Knight />}
    {!game && <button className="on fab" onClick={() => setFb(true)}>Feedback</button>}
    {fb && <div className="overlay"><div className="fb-pop"><button aria-label="Close" onClick={() => setFb(false)}>✕</button><Feedback /></div></div>}
  </>;
}
