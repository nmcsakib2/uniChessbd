import { useEffect, useState } from 'react';
import { AdminTools } from './Social.jsx';

export default function Admin({ call }) {
  const [d, setD] = useState(), [err, setErr] = useState(''), [text, setText] = useState(''), [sent, setSent] = useState('');
  useEffect(() => { call('/admin').then(setD).catch(e => setErr(e.message)); }, []);
  if (!d) return <section><p>{err || 'Loading…'}</p></section>;
  const bars = (title, rows) => <section><h2>{title}</h2>{rows.map(r => <div key={r._id}>{r._id}: <b>{r.n}</b>
    <div style={{ height: 8, borderRadius: 4, background: '#ffb627', width: `${100 * r.n / Math.max(...rows.map(x => x.n))}%` }} /></div>)}</section>;
  return <>
    <section><h2>Message everyone</h2>
      <input maxLength={200} placeholder="Updating in 5 minutes…" value={text} onChange={e => setText(e.target.value)} />
      <button className="go" onClick={() => call('/broadcast', { text }).then(() => { setText(''); setSent('Sent.'); }).catch(e => setSent(e.message))}>Send notification</button> {sent}</section>
    <section><h2>Analytics</h2><div className="modes">{Object.entries(d.totals).map(([k, v]) => <div className="mode" key={k}><b>{v}</b><small>{k}</small></div>)}</div></section>
    {bars('Games per day (last 14)', d.daily)}{bars('Time controls', d.controls)}{bars('Players by institution', d.places)}
    <AdminTools call={call} />
    <section><h2>Feedback</h2>{d.feedback.map(f => <p key={f._id}>{f.message}<br /><small>{f.contact} {new Date(f.createdAt).toLocaleString()}</small></p>)}</section>
  </>;
}
