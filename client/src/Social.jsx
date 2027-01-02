import { Name } from './names.jsx';
import { useEffect, useState } from 'react';

export async function shareCard(title, line, uni) {
  const c = document.createElement('canvas'); c.width = c.height = 1080;
  const x = c.getContext('2d'); x.fillStyle = '#0b1a15'; x.fillRect(0, 0, 1080, 1080);
  x.strokeStyle = '#ffb627'; x.lineWidth = 16; x.strokeRect(40, 40, 1000, 1000); x.textAlign = 'center';
  [['♛', 190, 380], [title, 90, 540], [line, 52, 660], [uni, 46, 760], [location.host, 36, 960]].forEach(([text, size, y], i) => {
    x.fillStyle = i % 2 ? '#f3ecd6' : '#ffb627'; x.font = `bold ${size}px sans-serif`; x.fillText(text, 540, y, 940);
  });
  const blob = await new Promise(r => c.toBlob(r)), file = new File([blob], 'result.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], text: `${line} ${location.origin}` }).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'result.png' });
  a.click();
}

export function Friends({ call, socket }) {
  const [d, setD] = useState({ friends: [], requests: [] });
  const load = () => call('/friends').then(setD).catch(() => {});
  useEffect(() => { load(); }, []);
  return <section><h2>Friends</h2>
    {d.requests.map(f => <p key={f._id}><Name u={f.username} /> wants to be friends <button className="on" onClick={() => call('/friend', { id: f._id }).then(load)}>Accept</button></p>)}
    {!d.friends.length && <p>Add friends from the result popup after a game.</p>}
    {d.friends.map(f => <p key={f._id}><b><Name u={f.username} /></b>{f.online && <span className="dot" title="Online" />} · {f.university} <button onClick={() => { socket.emit('challenge', { to: f._id, tc: '3+2' }); window.alert('Challenge sent (3+2).'); }}>Challenge</button></p>)}
  </section>;
}

export function AdminTools({ call }) {
  const [d, setD] = useState();
  const load = () => call('/admin/people').then(setD).catch(() => {});
  useEffect(() => { load(); }, []);
  if (!d) return null;
  const act = (url, body, ask) => (!ask || window.confirm(ask)) && call(url, body).then(load);
  const ban = (id, on) => <button onClick={() => act('/admin/ban', { id, on }, on && 'Ban this player?')}>{on ? 'Ban' : 'Unban'}</button>;
  return <>
    <details className="fold"><summary>Storage</summary><button onClick={() => window.confirm('Permanently delete moves of games older than each player’s last 30?') && call('/admin/trim', {}).then(r => window.alert(`${r.trimmed} old games trimmed. Rankings are unchanged.`))}>Delete old game moves</button></details>
    <details className="fold"><summary>Reports</summary>{!d.reports.length && <p>None.</p>}{d.reports.map(r => <p key={r._id}>{r.name}: {r.reason} {ban(r.against, true)}</p>)}</details>
    <details className="fold"><summary>Accounts ({d.users.length})</summary><div style={{ maxHeight: 360, overflow: 'auto' }}>{d.users.map(u => <p key={u._id}><b>{u.username}</b> {u.email || '(guest)'}<br /><small>{u.university}</small> {ban(u._id, !u.banned)}</p>)}</div></details>
    <details className="fold"><summary>Institutions</summary>{d.institutions.map(n => { const off = d.hidden.includes(n); return <p key={n}>{n} <button onClick={() => act('/admin/hide', { name: n, on: !off }, !off && `Remove ${n}?`)}>{off ? 'Restore' : 'Remove'}</button></p>; })}</details>
    <details className="fold"><summary>Tournaments</summary>{d.tournaments.map(t => <p key={t._id}>{t.name} · {t.hostName} <button onClick={() => act('/admin/delete-tournament', { id: t._id }, `Delete ${t.name} permanently?`)}>Delete</button></p>)}</details>
  </>;
}
