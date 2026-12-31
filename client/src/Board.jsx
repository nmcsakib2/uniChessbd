import { Name } from './names.jsx';
import { useEffect, useState } from 'react';
import { Podium } from './Podium.jsx';
import './home.css';
const KINDS = ['University', 'College', 'Medical College', 'Polytechnic', 'School'];

export default function Board({ full, call, kindOf }) {
  const [period, setPeriod] = useState('season'), [uni, setUni] = useState(''), [tab, setTab] = useState('unis'), [kind, setKind] = useState('University');
  const [q, setQ] = useState(''), [d, setD] = useState(), [champs, setChamps] = useState([]);
  useEffect(() => { if (full) call('/champions').then(setChamps).catch(() => {}); }, [full]);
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
    <div className="lb-head"><h2>Leaderboard</h2>{pills([['season', 'This season'], ['week', '7 days'], ['all', 'All time']], period, setPeriod)}</div>
    {pills([['unis', 'Institutions'], ['players', 'Top players']], tab, t => { setTab(t); setQ(''); })}
    {isUni && pills(KINDS.map(k => [k, k]), kind, setKind)}
    {!isUni && uni && <button onClick={() => setUni('')}>{uni} ✕</button>}
    {full && <input aria-label="Search rankings" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />}
    {!d ? <p>Loading…</p> : !rows.length ? <p>{isUni ? `No ${kind.toLowerCase()} has reached 5 points yet.` : 'No players ranked yet.'}</p> : <>
      {!q && <Podium rows={rows.slice(0, 3)} isUni={isUni} onPick={open} />}
      {list.length > 0 && <table><thead><tr><th>#</th><th>Name</th><th>Points</th><th>Win %</th></tr></thead><tbody>
        {list.map(r => <tr key={r._id} onClick={isUni ? () => open(r._id) : undefined}><td>{r.rank}</td><td>{isUni ? r._id : <Name u={r._id} />}{r._id === 'Sakib' && <span className="admin">Admin</span>}</td><td>{r.points}</td><td>{Math.round(100 * r.wins / r.games)}</td></tr>)}
      </tbody></table>}</>}
    {full && champs.length > 0 && <><h3>Past champions</h3>{champs.map(c => <p key={c._id}>{c._id}: <b>{c.uni}</b> ({c.points} points)</p>)}</>}
  </section>;
}
