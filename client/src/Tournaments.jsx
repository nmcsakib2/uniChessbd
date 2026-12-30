import { useEffect, useState } from 'react';
import './tournaments.css';

const IcoTrophy = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);
const IcoPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IcoClock = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
const IcoUsers = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export default function Tournaments({ user, socket, call }) {
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [tc, setTc] = useState('3+2');
  const [note, setNote] = useState('');
  const [info, setInfo] = useState('');

  const load = () => call('/tournaments').then(setList).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const post = (url, body = {}, onOk) =>
    call(url, body)
      .then(() => {
        setNote('');
        if (onOk) onOk();
        load();
      })
      .catch(e => {
        setInfo('');
        setNote(e.message);
      });

  const handleCreate = e => {
    e.preventDefault();
    if (!name.trim()) {
      setNote('Please enter a tournament name.');
      return;
    }
    post('/tournaments', { name: name.trim(), tc }, () => {
      setName('');
      setInfo('Tournament created!');
    });
  };

  return (
    <div className="tn-wrap">
      <section className="tn-card">
        <div className="tn-host-head">
          <span className="tn-ico-box"><IcoTrophy /></span>
          <div>
            <h2>Host a tournament</h2>
            <p>30-minute arena · Win 2, draw 1. Tap “Play next game” after each match.</p>
          </div>
        </div>

        {!user ? (
          <p className="tn-empty">Pick where you study first to create or join a tournament.</p>
        ) : (
          <form className="tn-form" onSubmit={handleCreate}>
            <input
              className="tn-input"
              placeholder="Tournament name (e.g. DU Friday Blitz)"
              value={name}
              maxLength={50}
              onChange={e => setName(e.target.value)}
            />
            <div className="tn-controls">
              <div className="tn-tcs" role="group" aria-label="Time control">
                {['1+1', '3+2', '10+2', '10+5'].map(x => (
                  <button
                    key={x}
                    type="button"
                    className={'tn-tc' + (x === tc ? ' on' : '')}
                    onClick={() => setTc(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <button type="submit" className="tn-create">
                <IcoPlus /><span>Create</span>
              </button>
            </div>
          </form>
        )}

        {note && <p className="tn-alert" role="alert">{note}</p>}
        {info && <p className="tn-info" role="status">{info}</p>}
      </section>

      {list.length === 0 ? (
        <section className="tn-card">
          <p className="tn-empty">No tournaments yet. Host the first campus arena above!</p>
        </section>
      ) : (
        list.map(t => {
          const joined = t.players.some(p => p.user === user?._id);
          const over = t.endsAt && new Date(t.endsAt) < new Date();
          const live = t.endsAt && !over;
          const sorted = [...t.players].sort((a, b) => b.score - a.score || b.games - a.games);

          return (
            <section className="tn-card" key={t._id}>
              <div className="tn-item-head">
                <h3>{t.name}</h3>
                {live ? (
                  <span className="tn-status live"><i />Live</span>
                ) : over ? (
                  <span className="tn-status done">Finished</span>
                ) : (
                  <span className="tn-status wait">Waiting</span>
                )}
              </div>

              <div className="tn-meta">
                <span className="tn-pill tc"><IcoClock />{t.tc}</span>
                <span className="tn-pill">Host: {t.hostName}</span>
                <span className="tn-pill"><IcoUsers />{t.players.length} {t.players.length === 1 ? 'player' : 'players'}</span>
                {live && (
                  <span className="tn-pill">Ends {new Date(t.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                )}
              </div>

              {(user && ((!over && !joined) || (!t.endsAt && t.host === user?._id) || (live && joined))) && (
                <div className="tn-actions">
                  {!over && !joined && (
                    <button type="button" className="tn-btn" onClick={() => post(`/tournaments/${t._id}/join`)}>
                      Join tournament
                    </button>
                  )}
                  {!t.endsAt && t.host === user?._id && (
                    <button
                      type="button"
                      className="tn-btn secondary"
                      disabled={t.players.length < 2}
                      onClick={() => post(`/tournaments/${t._id}/start`)}
                    >
                      Start now
                    </button>
                  )}
                  {live && joined && (
                    <button
                      type="button"
                      className="tn-btn"
                      onClick={() => {
                        socket.emit('seek', { tc: t.tc, tid: t._id });
                        setNote('');
                        setInfo('Looking for a tournament opponent… Stay on this page; your game opens automatically.');
                      }}
                    >
                      Play next game
                    </button>
                  )}
                </div>
              )}

              {sorted.length === 0 ? (
                <p className="tn-empty">No players joined yet.</p>
              ) : (
                <div className="tn-list" role="list" aria-label="Tournament standings">
                  {sorted.map((p, i) => (
                    <div
                      key={p.user}
                      role="listitem"
                      className={'tn-row' + (i === 0 ? ' r1' : i === 1 ? ' r2' : i === 2 ? ' r3' : '')}
                    >
                      <span className="tn-rk">{i + 1}</span>
                      <div className="tn-player">
                        <b>{p.name}</b>
                        <small>{p.uni}</small>
                      </div>
                      <div className="tn-score">
                        <b>{p.score} pts</b>
                        <small>{p.games} {p.games === 1 ? 'game' : 'games'}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
