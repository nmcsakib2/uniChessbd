import { useEffect, useState } from 'react';
import { AdminTools } from './Social.jsx';

export default function Admin(props) {
  const [tab, setTab] = useState('Overview');
  return <>
    <div className="pills">{['Overview', 'Suspicious'].map(t => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
    {tab === 'Overview' ? <Overview {...props} /> : <Suspicious {...props} />}
  </>;
}

function Suspicious({ call }) {
  const [list, setList] = useState(), [err, setErr] = useState('');
  const load = () => call('/admin/suspicious').then(setList).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  if (!list) return <section><p>{err || 'Checking the last 7 days…'}</p></section>;
  return <section><h2>Suspicious activity</h2><p>These are patterns to check, not proof. Watch the games before banning.</p>
    {!list.length && <p>Nothing unusual found.</p>}
    {list.map((f, i) => <p key={i} className="flag"><b>{f.name}</b><span>{f.why}</span><button onClick={() => window.confirm(`Ban ${f.name}?`) && call('/admin/ban', { id: f.id, on: true }).then(() => window.alert('Banned. Unban from Accounts.'))}>Ban</button></p>)}
  </section>;
}

function Overview({ call }) {
  const [d, setD] = useState(), [err, setErr] = useState(''), [text, setText] = useState(''), [sent, setSent] = useState('');
  useEffect(() => { call('/admin').then(setD).catch(e => setErr(e.message)); }, []);
  if (!d) return <section><p>{err || 'Loading…'}</p></section>;
  const bars = (title, rows) => <details className="fold"><summary>{title}</summary>{rows.map(r => <div key={r._id}>{r._id}: <b>{r.n}</b>
    <div style={{ height: 8, borderRadius: 4, background: '#ffb627', width: `${100 * r.n / Math.max(...rows.map(x => x.n))}%` }} /></div>)}</details>;
  return <>
    <details className="fold"><summary>Message everyone</summary>
      <input maxLength={200} placeholder="Updating in 5 minutes…" value={text} onChange={e => setText(e.target.value)} />
      <button className="go" onClick={() => call('/broadcast', { text }).then(() => { setText(''); setSent('Sent.'); }).catch(e => setSent(e.message))}>Send notification</button> {sent}</details>
    <details className="fold"><summary>Analytics</summary><div className="modes">{Object.entries(d.totals).map(([k, v]) => <div className="mode" key={k}><b>{v}</b><small>{k}</small></div>)}</div></details>
    {bars('Games per day (last 14)', d.daily)}{bars('Time controls', d.controls)}{bars('Players by institution', d.places)}
    <AdminTools call={call} />
    <details className="fold"><summary>Feedback</summary>{d.feedback.map(f => <p key={f._id}>{f.message}<br /><small>{f.contact} {new Date(f.createdAt).toLocaleString()}</small></p>)}</details>
  </>;
}
