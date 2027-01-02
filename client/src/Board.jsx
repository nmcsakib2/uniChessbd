import { Name } from './names.jsx';
import { useEffect, useState } from 'react';
import { Badge } from './Play.jsx';
import { PlayerCard, Dot } from './People.jsx';
import { UserRound } from 'lucide-react';
import { Podium } from './Podium.jsx';
import './home.css';
const KINDS = ['University', 'College', 'Medical College', 'Polytechnic', 'School'];

export default function Board({ full, call, kindOf, socket, user }) {
  const [who, setWho] = useState('');
  const [period, setPeriod] = useState('season'), [uni, setUni] = useState(''), [tab, setTab] = useState('unis'), [kind, setKind] = useState('University');
  const [q, setQ] = useState(''), [d, setD] = useState(), [prev, setPrev] = useState();
  useEffect(() => { if (full) call('/last-season').then(setPrev).catch(() => {}); }, [full]);
  useEffect(() => {
    const load = () => call(`/leaderboard?period=${period}&uni=${encodeURIComponent(uni)}`).then(setD).catch(() => {});
    load(); const t = setInterval(load, 10000); return () => clearInterval(t);
  }, [period, uni]);
  const isUni = tab === 'unis';
  const rows = !d ? [] : (isUni ? d.unis.filter(r => kindOf(r._id) === kind && r.points >= 5) : d.players).map((r, i) => ({ ...r, rank: i + 1 }));
  const found = rows.filter(r => r._id.toLowerCase().includes(q.toLowerCase()));
  const open = id => { setUni(id); setTab('players'); setQ(''); };
  const pills = (items, value, set) => <div className="pills">{items.map(([v, label]) => <button key={v} className={v === value ? 'on' : ''} onClick={() => set(v)}>{label}</button>)}</div>;
  const list = full ? (q ? found : rows.slice(3)) : [];
  return <section>
    <h2>Leaderboard</h2>
    <div className="seg">{[['unis', 'Institutes'], ['players', 'Top players']].map(([v, l]) => <button key={v} className={v === tab ? 'on' : ''} onClick={() => { setTab(v); setQ(''); }}>{l}</button>)}</div>
    <div className="filters">
      <select aria-label="Time period" value={period} onChange={e => setPeriod(e.target.value)}><option value="season">This season</option><option value="week">Last 7 days</option><option value="all">All time</option></select>
      {isUni && <select aria-label="Institution type" value={kind} onChange={e => setKind(e.target.value)}>{KINDS.map(k => <option key={k}>{k}</option>)}</select>}
    </div>
    {!isUni && uni && <button onClick={() => setUni('')}>{uni} ✕</button>}
    {full && <input aria-label="Search rankings" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />}
    {period === 'season' && <div className="season-box"><b>What is “This season”?</b><p>A season is one calendar month (Bangladesh time). Points here count from the 1st of this month and start again next month. All-time points are never reset.</p></div>}
    {full && prev && (() => { const best = (isUni ? prev.unis.filter(r => kindOf(r._id) === kind) : prev.players).slice(0, 3);
      return <div className="season-box"><b>Last season’s top 3{isUni && `: ${kind}`}</b>{!best.length && <p>No winners last season.</p>}
        <div className="prev3">{best.map((r, i) => <div key={r._id}>{r.avatar ? <img className="logo" src={r.avatar} alt="" referrerPolicy="no-referrer" /> : <Badge name={r._id} />}<b>{i + 1}. {isUni ? r._id : <Name u={r._id} />}</b><small>{r.points} points</small></div>)}</div></div>; })()}
    {!d ? <p>Loading…</p> : !rows.length ? <p>{isUni ? `No ${kind.toLowerCase()} has reached 5 points yet.` : 'No players ranked yet.'}</p> : <>
      {!q && <Podium rows={rows.slice(0, 3)} isUni={isUni} onPick={isUni ? open : setWho} />}
      {list.length > 0 && <table><thead><tr><th>#</th><th>Name</th><th>Points</th><th>Win %</th>{!isUni && <th />}</tr></thead><tbody>
        {list.map(r => <tr key={r._id} onClick={() => isUni ? open(r._id) : setWho(r._id)}><td>{r.rank}</td><td>{!isUni && r.avatar && <img className="mini-pic" src={r.avatar} alt="" referrerPolicy="no-referrer" />}{isUni ? r._id : <Name u={r._id} />}{!isUni && <Dot on={r.online} />}{r._id === 'Sakib' && <span className="admin">Admin</span>}</td><td>{r.points}</td><td>{Math.round(100 * r.wins / r.games)}</td>{!isUni && <td><button className="see" aria-label="View profile"><UserRound size={18} /></button></td>}</tr>)}
      </tbody></table>}</>}
    {who && <PlayerCard query={who} call={call} user={user} socket={socket} close={() => setWho('')} />}
  </section>;
}
