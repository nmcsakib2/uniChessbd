import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Play, { Badge } from './Play.jsx';
import { Stats, Footer, Install } from './Extras.jsx';
import Floaters from './Floaters.jsx';

const socket = io({ autoConnect: false, addTrailingSlash: false, transports: ['polling'] });
const call = async (url, body) => {
  const r = await fetch('/api' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed. Try again shortly.');
  return data;
};

function Board({ full }) {
  const [period, setPeriod] = useState('all'), [uni, setUni] = useState(''), [d, setD] = useState();
  useEffect(() => {
    const load = () => call(`/leaderboard?period=${period}&uni=${encodeURIComponent(uni)}`).then(setD).catch(() => {});
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [period, uni]);
  const table = (rows, isUni) => <table><thead><tr><th>#</th><th>{isUni ? 'University' : 'Player'}</th><th>Points</th><th>Win %</th>{isUni && <th>Active</th>}</tr></thead><tbody>
    {rows.map((r, i) => <tr key={r._id} onClick={isUni ? () => setUni(r._id) : undefined}><td>{i + 1}</td><td>{r._id}</td><td>{r.points}</td><td>{Math.round(100 * r.wins / r.games)}</td>{isUni && <td>{r.members.length}</td>}</tr>)}
  </tbody></table>;
  return <section>
    <h2>University ranking</h2>
    {['all', 'week'].map(p => <button key={p} className={p === period ? 'on' : ''} onClick={() => setPeriod(p)}>{p === 'all' ? 'All time' : 'Last 7 days'}</button>)}
    {!d ? <p>Loading…</p> : !d.unis.length ? <p>No games yet. Play one to put your university on the board.</p> : table(d.unis, true)}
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
  return <div className="google"><p>Sign in with your university email (optional, no gmail.com).</p><div ref={box} />{err && <p role="alert">{err}</p>}</div>;
}

function Join({ unis, done, clientId }) {
  const [cred, setCred] = useState('');
  const [q, setQ] = useState(''), [uni, setUni] = useState(''), [name, setName] = useState(''), [err, setErr] = useState('');
  const shown = q ? unis.filter(u => u.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : popular;
  const submit = e => { e.preventDefault(); (cred ? call('/google', { credential: cred, university: uni, username: name }).then(() => location.reload()) : call('/join', { university: uni, username: name }).then(done)).catch(x => setErr(x.message)); };
  return <form className="join" onSubmit={submit}>
    <h2>Pick your university</h2>
    {clientId && !cred && <Google clientId={clientId} onNeed={setCred} />}
    {cred && <p role="status">We couldn’t tell your university from that email. Choose it below.</p>}
    <input aria-label="Search universities" placeholder="Search universities" value={q} onChange={e => setQ(e.target.value)} />
    <div className="picks">{shown.map(u => <button type="button" key={u} className={u === uni ? 'on' : ''} onClick={() => setUni(u)}><Badge name={u} /> {u}</button>)}</div>
    <label>Player name (optional)<input maxLength={16} value={name} onChange={e => setName(e.target.value)} /></label>
    {err && <p role="alert">{err}</p>}
    <button className="on big" disabled={!uni}>{uni ? `Play for ${uni}` : 'Choose a university to play'}</button>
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
    socket.connect();
    return () => { socket.off(); socket.disconnect(); setGame(null); };
  }, [user?._id]);
  return <>
    <nav><b><img src="/unichess-logo-512.png" alt="" className="navlogo" /><span> University Chess Bangladesh</span></b>{['Play', 'Leaderboard', 'Universities', ...(user ? ['Profile'] : [])].map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => setPage(p)}>{p}</button>)}<Install />{user?.avatar && <img className="navpic" src={user.avatar} alt="Your profile" title={user.username} referrerPolicy="no-referrer" onClick={() => setPage('Profile')} />}</nav>
    {page === 'Play' && !game && <Floaters />}
    <main>
      {page === 'Play' && <>
        {!game && <header className="hero"><div><h1>Your campus is on the board.</h1><p>Win games, earn points, take your university to number one.</p></div><div className="tile" aria-hidden="true">♞</div></header>}
        {!game && <Stats />}
        {user ? <Play socket={socket} game={game} user={user} clear={() => setGame(null)} /> : <Join unis={unis} done={setUser} clientId={clientId} />}
        {!game && clientId && user && !user.googleId && <Google clientId={clientId} />}
        {!game && <Board />}
        {!game && <section><h2>How points work</h2><p>Win: 3 points. Draw: 1. Beat someone rated 100+ higher: 1 extra.</p><p>Checkmates count at any length. Other wins need 20 half-moves. Bot games have their own points. Repeat games against the same person earn less.</p></section>}
      </>}
      {page === 'Leaderboard' && <Board full />}
      {page === 'Universities' && <section><h2>Universities</h2>{unis.map(u => <p key={u}><Badge name={u} /> {u}</p>)}</section>}
      {page === 'Profile' && user && <section>
        <h2><Badge name={user.username} /> {user.username}</h2>
        {user.avatar && <img className="avatar" src={user.avatar} alt="" referrerPolicy="no-referrer" />}<p>{user.university}</p>
        {user.googleId ? <button onClick={() => call('/logout', {}).then(() => location.reload())}>Sign out</button> : clientId && <Google clientId={clientId} />}
        <p>Bullet {user.ratings.bullet}, Blitz {user.ratings.blitz}, Rapid {user.ratings.rapid}</p>
        <p>{user.stats.w} wins, {user.stats.d} draws, {user.stats.l} losses</p>
      </section>}
      {!game && <Footer />}
    </main>
  </>;
}
