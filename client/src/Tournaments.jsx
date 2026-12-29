import { useEffect, useState } from 'react';

export default function Tournaments({ user, socket, call }) {
  const [list, setList] = useState([]), [name, setName] = useState(''), [tc, setTc] = useState('3+2'), [note, setNote] = useState('');
  const load = () => call('/tournaments').then(setList).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const post = (url, body = {}) => call(url, body).then(() => { setNote(''); load(); }).catch(e => setNote(e.message));
  return <>
    <section><h2>Host a tournament</h2>
      {!user ? <p>Pick where you study on the Play page first.</p> : <>
        <input placeholder="Tournament name" value={name} maxLength={50} onChange={e => setName(e.target.value)} />
        {['1+1', '3+2', '10+2', '10+5'].map(x => <button key={x} className={x === tc ? 'on' : ''} onClick={() => setTc(x)}>{x}</button>)}
        <button className="go" onClick={() => post('/tournaments', { name, tc })}>Create</button></>}
      <p>30-minute arena. Win 2, draw 1. Tap “Play next game” after each game.</p>{note && <p role="alert">{note}</p>}
    </section>
    {list.map(t => {
      const joined = t.players.some(p => p.user === user?._id), over = t.endsAt && new Date(t.endsAt) < new Date(), live = t.endsAt && !over;
      return <section key={t._id}><h2>{t.name}</h2>
        <p>{t.tc} · host {t.hostName} · {over ? 'Finished' : live ? `Live until ${new Date(t.endsAt).toLocaleTimeString()}` : 'Waiting to start'}</p>
        {user && !over && !joined && <button className="on" onClick={() => post(`/tournaments/${t._id}/join`)}>Join</button>}
        {!t.endsAt && t.host === user?._id && <button className="go" disabled={t.players.length < 2} onClick={() => post(`/tournaments/${t._id}/start`)}>Start now</button>}
        {live && joined && <button className="go" onClick={() => { socket.emit('seek', { tc: t.tc, tid: t._id }); setNote(''); window.alert('Looking for a tournament opponent. Stay on this page; the game opens by itself.'); }}>Play next game</button>}
        <table><tbody>{[...t.players].sort((a, b) => b.score - a.score).map((p, i) => <tr key={p.user}><td>{i + 1}</td><td>{p.name}<br /><small>{p.uni}</small></td><td>{p.score} pts</td><td>{p.games} games</td></tr>)}</tbody></table>
      </section>;
    })}
  </>;
}
