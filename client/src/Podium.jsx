import { Name } from './names.jsx';
import { useMemo } from 'react';
import { Crown, Medal, UserRound, ShieldCheck } from 'lucide-react';
import { Badge } from './Play.jsx';
import './podium.css';

export function Podium({ rows, isUni, onPick }) {
  return <ol className="podium">{rows.map((r, i) => <li key={r._id} className={'place' + (i + 1)} onClick={() => onPick(r._id)}>
    {!isUni && <UserRound className="seeicon" size={20} />}<span className="crown">{i ? <Medal size={28} /> : <Crown size={44} />}</span>{r.avatar ? <img className="logo" src={r.avatar} alt="" referrerPolicy="no-referrer" /> : <Badge name={r._id} />}
    <div><b>{isUni ? r._id : <Name u={r._id} />}{!isUni && r.online && <span className="dot" title="Online" />}{r._id === 'Sakib' && <span className="admin"><ShieldCheck size={14} /> Admin</span>}</b><small>{Math.round(100 * r.wins / r.games)}% wins{isUni && ` · ${r.members.length} active`}</small></div>
    <strong>{r.points}<small>points</small></strong>
  </li>)}</ol>;
}

export function Confetti() {
  const bits = useMemo(() => Array.from({ length: 90 }, () => ({ left: Math.random() * 100 + '%', animationDelay: Math.random() * 1.2 + 's', animationDuration: 2 + Math.random() * 2 + 's', background: ['#ffb627', '#5ee08a', '#f3ecd6', '#e05252', '#5ab0ff'][Math.floor(Math.random() * 5)] })), []);
  return <div className="confetti" aria-hidden="true">{bits.map((style, i) => <i key={i} style={style} />)}</div>;
}
