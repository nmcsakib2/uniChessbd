import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Play, { Badge } from './Play.jsx';
import { Stats, Footer, Install } from './Extras.jsx';
import Tournaments from './Tournaments.jsx';
import Admin from './Admin.jsx';
import Profile from './Profile.jsx';
import Banner from './Banner.jsx';
import { Podium } from './Podium.jsx';
import { Friends } from './Social.jsx';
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

function Board({ full }) {
  const [period, setPeriod] = useState('season'), [uni, setUni] = useState(''), [d, setD] = useState(), [champs, setChamps] = useState([]);
  useEffect(() => { if (full) call('/champions').then(setChamps).catch(() => {}); }, [full]);
  useEffect(() => {
    const load = () => call(`/leaderboard?period=${period}&uni=${encodeURIComponent(uni)}`).then(setD).catch(() => {});
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [period, uni]);
  const table = (rows, isUni) => {
    const top = 3, rest = full ? rows.slice(top) : [];
    return <>{<Podium rows={rows.slice(0, 3)} isUni={isUni} onPick={setUni} />}
      {rest.length > 0 && <table><thead><tr><th>#</th><th>{isUni ? 'Institution' : 'Player'}</th><th>Points</th><th>Win %</th>{isUni && <th>Active</th>}</tr></thead><tbody>
        {rest.map((r, i) => <tr key={r._id} onClick={isUni ? () => setUni(r._id) : undefined}><td>{i + top + 1}</td><td>{r._id}{r._id === 'Sakib' && <span className="admin">Admin</span>}</td><td>{r.points}</td><td>{Math.round(100 * r.wins / r.games)}</td>{isUni && <td>{r.members.length}</td>}</tr>)}
      </tbody></table>}</>;
  };
  return <section>
    <h2>University ranking</h2>
    {['season', 'week', 'all'].map(p => <button key={p} className={p === period ? 'on' : ''} onClick={() => setPeriod(p)}>{{ season: 'This season', week: 'Last 7 days', all: 'All time' }[p]}</button>)}
    {!d ? <p>Loading…</p> : ['University', 'College', 'Medical College', 'Polytechnic', 'School'].map(k => {
      const rows = d.unis.filter(r => kindOf(r._id) === k && r.points >= 5);
      return <div key={k}>{k !== 'University' && <h2>{k} ranking</h2>}{rows.length ? table(rows, true) : <p>No {k.toLowerCase()} has reached 5 points yet.</p>}</div>;
    })}
    {full && champs.length > 0 && <><h2>Past champions</h2>{champs.map(c => <p key={c._id}>{c._id}: <b>{c.uni}</b> ({c.points} points)</p>)}</>}
    {full && d && <><h2>Top players{uni && `: ${uni}`}</h2>{uni && <button onClick={() => setUni('')}>Show all universities</button>}{table(d.players)}</>}
  </section>;
}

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
  const [user, setUser] = useState(null), [page, setPage] = useState('Play'), [unis, setUnis] = useState([]), [game, setGame] = useState(null), [clientId, setClientId] = useState(null);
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
    socket.on('notice', m => window.alert(m));
    socket.connect();
    return () => { socket.off(); socket.disconnect(); setGame(null); };
  }, [user?._id]);
  return <>
    <nav><b><img className="brand" src="/logo.png" alt="University Chess Bangladesh" /><span> University Chess Bangladesh</span></b>{['Play', 'Leaderboard', 'Tournaments', ...(user ? ['Profile'] : []), ...(user?.email === 'st25013@mbstu.ac.bd' ? ['Analytics'] : [])].map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => setPage(p)}>{p}</button>)}<Install />{user?.avatar && <img className="navpic" src={user.avatar} alt="Your profile" title={user.username} referrerPolicy="no-referrer" onClick={() => setPage('Profile')} />}</nav>
    <Banner socket={socket} playing={!!game} />
    {page === 'Play' && !game && <Floaters />}
    <main>
      {page === 'Play' && <>
        {!game && <header className="hero"><div><h1>Your campus is on the board.</h1><p>Win games, earn points, take your university to number one.</p></div><img className="tile" src="/logo.png" alt="" /></header>}
        {!game && <Stats />}
        {user ? <Play socket={socket} game={game} user={user} clear={() => setGame(null)} /> : <Join unis={unis} done={setUser} clientId={clientId} />}
        {!game && clientId && user && !user.googleId && <Google clientId={clientId} />}
        {!game && <Board />}
        {!game && <section><h2>How points work</h2><p>Win: 3 points. Draw: 1. Beat someone rated 100+ higher: 1 extra.</p><p>Checkmates count at any length. Other wins need 20 half-moves. Bot games have their own points. Repeat games against the same person earn less.</p></section>}
      </>}
      {page === 'Leaderboard' && <Board full />}
      {page === 'Tournaments' && <Tournaments user={user} socket={socket} call={call} />}
      {page === 'Analytics' && <Admin call={call} />}
      {page === 'Profile' && user && <Profile user={user} call={call} refresh={refresh}>
        <div>{user.googleId ? <button onClick={() => call('/logout', {}).then(() => location.reload())}>Sign out</button> : clientId && <Google clientId={clientId} />}</div>
      </Profile>}
      {page === 'Profile' && user && <Friends call={call} socket={socket} />}
      {!game && <Footer />}
    </main>
  </>;
}
