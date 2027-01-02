import './result.css';

const signed = n => n === undefined ? '…' : (n > 0 ? '+' : '') + n;

export default function ResultCard({ state, title, reason, color, points, delta, uni, done, rematch, onRematch, onNew, onShare, onView, onFriend, onReport, onAnalyse, onCopy }) {
  const tone = n => state === 'draw' || !n ? 'grey' : n > 0 ? 'green' : 'red';
  return <div className="rc-back"><div className={'rc ' + state} role="dialog" aria-label={title}>
    <div className="rc-knight"><img src={`/pieces/${color}N.png`} alt="" /></div>
    <h2>{title}</h2><p className="rc-sub">{reason}</p>
    {state !== 'aborted' && <div className="rc-chips">
      <div><small>UNIVERSITY</small><b className={tone(points)}>{signed(points)}{points !== undefined && (Math.abs(points) === 1 ? ' pt' : ' pts')}</b></div>
      <div><small>YOUR RATING</small><b className={tone(delta)}>{signed(delta)}</b></div></div>}
    <p className="rc-uni">{uni}</p>
    <button autoFocus className="rc-main" onClick={onRematch}>{rematch}</button>
    <div className="rc-two"><button onClick={onNew}>New game</button><button onClick={onShare}>Share result</button></div>
    <div className="rc-links"><button onClick={onView}>View board</button>{onAnalyse && <button onClick={onAnalyse}>Analyse</button>}{onCopy && <button onClick={onCopy}>Copy PGN</button>}{onFriend && <button onClick={onFriend}>Add friend</button>}{onReport && <button onClick={onReport}>Report</button>}</div>
    {done && <p role="status" className="rc-sub">{done}</p>}
  </div></div>;
}
