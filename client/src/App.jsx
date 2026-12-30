import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import Play, { Badge, LobbyBoard } from './Play.jsx';
import { Footer, Feedback, Install } from './Extras.jsx';
import Tournaments from './Tournaments.jsx';
import Admin from './Admin.jsx';
import Profile from './Profile.jsx';
import History from './History.jsx';
import Banner from './Banner.jsx';
import { isSfxMuted, setSfxMuted } from './sound.js';

// Vercel only forwards polling; Render uses a faster WebSocket
const socket = io({ ...(location.hostname.endsWith('vercel.app') && { addTrailingSlash: false, transports: ['polling'] }), autoConnect: false });
const call = async (url, body) => {
  const r = await fetch('/api' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Request failed. Try again shortly.');
  return data;
};

const IconMenu = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="7" y2="7"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="17" y2="17"/></svg>;
const IconClose = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>;
const IconBuilding = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>;
const IconCrown = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 18h20L20 7l-4.5 4.5L12 5l-3.5 6.5L4 7z"/><path d="M4 21h16"/></svg>;
const IconMedal = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 8.5L6 3h12l-2.5 5.5"/></svg>;
const IconTrophy = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>;
const IconSearch = () => <svg className="lb-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
const IconVolOn = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>;
const IconVolOff = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>;
const IconChat = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;

const kindOf = n => /university/i.test(n) ? 'University' : /polytechnic/i.test(n) ? 'Polytechnic' : /medical college/i.test(n) ? 'Medical College' : /college/i.test(n) ? 'College' : /school/i.test(n) ? 'School' : 'University';
const KINDS = ['University', 'College', 'Medical College', 'Polytechnic', 'School'];
const others = {
  'Medical College': ['Dhaka Medical College', 'Sir Salimullah Medical College', 'Shaheed Suhrawardy Medical College', 'Chittagong Medical College', 'Rajshahi Medical College', 'Mymensingh Medical College', 'Sher-e-Bangla Medical College', 'Rangpur Medical College'],
  Polytechnic: ['Dhaka Polytechnic Institute', 'Chittagong Polytechnic Institute', 'Rajshahi Polytechnic Institute', 'Khulna Polytechnic Institute', 'Tangail Polytechnic Institute', 'Mymensingh Polytechnic Institute', 'Bogura Polytechnic Institute', 'Barishal Polytechnic Institute'],
  College: ['Notre Dame College', 'Dhaka College', 'Holy Cross College', 'Viqarunnisa Noon School and College', 'Rajuk Uttara Model College', 'Adamjee Cantonment College', 'Chittagong College', 'Rajshahi College'],
  School: ['Ideal School and College', 'Motijheel Government Boys High School', 'St. Joseph Higher Secondary School', 'Rajshahi Collegiate School', 'Chittagong Collegiate School', 'Mymensingh Zilla School', 'Bindubashini Government Boys High School']
};

function Board({ full }) {
  const [period, setPeriod] = useState('season');
  const [uni, setUni] = useState('');
  const [kind, setKind] = useState('University');
  const [tab, setTab] = useState('unis');
  const [q, setQ] = useState('');
  const [d, setD] = useState();

  useEffect(() => {
    const load = () => call(`/leaderboard?period=${period}&uni=${encodeURIComponent(uni)}`).then(setD).catch(() => {});
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [period, uni]);

  const rankBadge = i => {
    const cls = i === 0 ? 'rank r1' : i === 1 ? 'rank r2' : i === 2 ? 'rank r3' : 'rank';
    return <span className={cls}>{i + 1}</span>;
  };

  const renderTable = (rows, isUni, offset = 0) => {
    if (!rows?.length) {
      return <p className="lb-empty">{isUni ? `No ${kind.toLowerCase()} has reached 5 points yet.` : 'No players ranked yet for this filter.'}</p>;
    }
    return (
      <div className="table-wrap">
        <table className="lb-table">
          <thead>
            <tr>
              <th className="col-rank">#</th>
              <th>{isUni ? 'Institution' : 'Player'}</th>
              <th className="col-num">Pts</th>
              <th className="col-num">Win %</th>
              {isUni && <th className="col-num">Active</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const rank = r.rank ?? i + offset + 1;
              return (
              <tr
                key={r._id}
                className={[isUni ? 'clickable' : '', rank === 1 ? 'top' : ''].filter(Boolean).join(' ')}
                onClick={isUni ? () => { setUni(r._id); setTab('players'); } : undefined}
                title={isUni ? `Show top players from ${r._id}` : undefined}
              >
                <td className="col-rank">{rankBadge(rank - 1)}</td>
                <td>
                  <div className="name-cell">
                    {isUni ? (
                      <>
                        <Badge name={r._id} />
                        <span>{r._id}</span>
                      </>
                    ) : (
                      <>
                        <span className="lb-avatar-fallback">{String(r._id).slice(0, 1).toUpperCase()}</span>
                        <div className="player-name-stack">
                          <span className="player-uname">{r._id}</span>
                        </div>
                      </>
                    )}
                  </div>
                </td>
                <td className="col-num"><b>{r.points}</b></td>
                <td className="col-num">{r.games ? Math.round(100 * r.wins / r.games) : 0}%</td>
                {isUni && <td className="col-num">{r.members.length}</td>}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderPodium = (rows, isUni) => {
    if (!rows || rows.length < 3) return null;
    const order = [
      { idx: 1, r: rows[1], cls: 'p2', label: '#2' },
      { idx: 0, r: rows[0], cls: 'p1', label: '#1' },
      { idx: 2, r: rows[2], cls: 'p3', label: '#3' },
    ];
    return (
      <div className="lb-podium" aria-label="Top 3 leaders">
        {order.map(({ r, cls, label }) => {
          const pct = r.games ? Math.round(100 * r.wins / r.games) : 0;
          return (
            <button
              key={r._id}
              type="button"
              className={`lb-pod-card ${cls}` + (isUni ? ' clickable' : '')}
              onClick={isUni ? () => { setUni(r._id); setTab('players'); } : undefined}
              title={isUni ? `Show top players from ${r._id}` : undefined}
            >
              <span className="lb-pod-ico">
                {cls === 'p1' ? <IconCrown /> : <IconMedal />}
              </span>
              <span className="lb-pod-rk">{label}</span>
              <div className="lb-pod-av">
                {isUni ? (
                  <Badge name={r._id} />
                ) : (
                  <span className="lb-avatar-fallback">{String(r._id).slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              <b className="lb-pod-name">{r._id}</b>
              {!isUni && r.uni && <small className="lb-pod-uni">{r.uni}</small>}
              <span className="lb-pod-meta">
                {pct}% wins{isUni ? ` · ${r.members.length} active` : ''}
              </span>
              <div className="lb-pod-pts">
                <b>{r.points}</b>
                <small>pts</small>
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  const uniRows = d ? d.unis.filter(r => kindOf(r._id) === kind && r.points >= 5) : [];
  const rawPlayers = d?.players || [];
  const qNorm = q.trim().toLowerCase();
  const rankedPlayers = rawPlayers.map((r, i) => ({ ...r, rank: i + 1 }));
  const filteredPlayers = qNorm ? rankedPlayers.filter(r => String(r._id).toLowerCase().includes(qNorm)) : rankedPlayers;
  const playerRows = full ? filteredPlayers : filteredPlayers.slice(0, 10);

  return (
    <section className="lb-card">
      <div className="lb-head">
        <div>
          <h2>Leaderboard</h2>
          <p className="lb-sub">Switch tabs to view campus or individual rankings. Click an institution to filter its players.</p>
        </div>
        <div className="pill-switch" role="group" aria-label="Time period">
          {['season', 'week', 'all'].map(p => (
            <button key={p} className={p === period ? 'on' : ''} onClick={() => setPeriod(p)}>
              {p === 'season' ? 'This season' : p === 'week' ? 'Last 7 days' : 'All time'}
            </button>
          ))}
        </div>
      </div>

      <div className="lb-tabs" role="tablist" aria-label="Ranking type">
        <button role="tab" aria-selected={tab === 'unis'} className={tab === 'unis' ? 'tab-btn on' : 'tab-btn'} onClick={() => setTab('unis')}>
          <IconBuilding /><span>Institutions</span>
        </button>
        <button role="tab" aria-selected={tab === 'players'} className={tab === 'players' ? 'tab-btn on' : 'tab-btn'} onClick={() => setTab('players')}>
          <IconTrophy /><span>Top players</span>
        </button>
        {tab === 'players' && uni && (
          <button className="filter-chip" onClick={() => setUni('')}>
            {uni} ✕
          </button>
        )}
      </div>

      {!d ? (
        <p className="lb-empty">Loading leaderboard…</p>
      ) : tab === 'unis' ? (
        <>
          <div className="kind-pills">
            {KINDS.map(k => (
              <button key={k} className={k === kind ? 'on' : ''} onClick={() => setKind(k)}>
                {k}
              </button>
            ))}
          </div>
          {(() => {
            const list = full ? uniRows : uniRows.slice(0, 10);
            const showPod = list.length >= 3;
            return (
              <>
                {showPod && renderPodium(list, true)}
                {(!showPod || list.length > 3) && renderTable(showPod ? list.slice(3) : list, true, showPod ? 3 : 0)}
              </>
            );
          })()}
        </>
      ) : (
        <>
          <div className="lb-search-row">
            <IconSearch />
            <input
              type="search"
              className="lb-search"
              aria-label="Search player"
              placeholder="Search player name…"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            {q && (
              <button type="button" className="lb-clear" onClick={() => setQ('')} aria-label="Clear search">
                ✕
              </button>
            )}
          </div>
          {(() => {
            const showPod = !q.trim() && playerRows.length >= 3;
            return (
              <>
                {showPod && renderPodium(playerRows, false)}
                {(!showPod || playerRows.length > 3) && renderTable(showPod ? playerRows.slice(3) : playerRows, false, showPod ? 3 : 0)}
              </>
            );
          })()}
        </>
      )}
    </section>
  );
}

const popular = ['University of Dhaka', 'BUET', 'University of Rajshahi', 'University of Chittagong', 'Jahangirnagar University', 'Mawlana Bhashani Science and Technology University', 'Shahjalal University of Science and Technology', 'Khulna University', 'Jagannath University', 'National University'];

function Google({ clientId, onNeed, compact }) {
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
  return (
    <div className={compact ? 'google google-banner' : 'google'}>
      <p>Sign in with your email to review your games and save your ratings (optional).</p>
      <div ref={box} className="google-btn" />
      {err && <p role="alert">{err}</p>}
    </div>
  );
}

function JoinModal({ unis, done, clientId }) {
  const [cred, setCred] = useState('');
  const [kind, setKind] = useState('University');
  const [q, setQ] = useState('');
  const [uni, setUni] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const all = kind === 'University' ? unis : others[kind];
  const found = all.filter(u => u.toLowerCase().includes(q.toLowerCase()));
  const typed = q.trim();
  const shown = q ? found.slice(0, 8) : kind === 'University' ? popular : all;
  if (typed.length >= 4 && new RegExp(kind, 'i').test(typed) && kindOf(typed) === kind && !found.includes(typed)) {
    shown.push(typed);
  }

  const submit = e => {
    e.preventDefault();
    if (!uni) {
      setErr('Please select your institute first.');
      return;
    }
    setBusy(true);
    setErr('');
    const req = cred
      ? call('/google', { credential: cred, university: uni, username: name }).then(() => location.reload())
      : call('/join', { university: uni, username: name }).then(done);
    req.catch(x => setErr(x.message)).finally(() => setBusy(false));
  };

  return (
    <div className="db-panel join-inline">
      <form className="auth-inline-form" onSubmit={submit}>
        <div className="auth-head">
          <img className="db-brand-logo" src="/unichess-logo-192.png" alt="UniChess BD logo" />
          <div>
            <h2>Welcome to UniChess BD</h2>
            <p>Select your institute &amp; name to play, or sign in to your existing account.</p>
          </div>
        </div>

        {clientId && !cred && (
          <>
            <div className="auth-login-box">
              <span className="auth-login-label">Already have an account?</span>
              <Google clientId={clientId} onNeed={setCred} />
            </div>
            <div className="auth-divider"><span>OR CREATE NEW PLAYER</span></div>
          </>
        )}

        {cred && (
          <p className="auth-info" role="status">
            We couldn’t detect your campus from that email. Choose your institute below to finish signing in.
          </p>
        )}

        <div className="kind-pills">
          {KINDS.map(k => (
            <button type="button" key={k} className={k === kind ? 'on' : ''} onClick={() => { setKind(k); setQ(''); setUni(''); }}>
              {k}
            </button>
          ))}
        </div>

        <input
          aria-label="Search institute"
          placeholder={`Search or type your ${kind.toLowerCase()} name…`}
          value={q}
          onChange={e => setQ(e.target.value)}
        />

        <div className="auth-picks">
          {shown.map(u => (
            <button type="button" key={u} className={u === uni ? 'auth-pick on' : 'auth-pick'} onClick={() => setUni(u)}>
              <Badge name={u} />
              <span>{u}</span>
            </button>
          ))}
        </div>

        <label className="auth-name-label">
          Player name <span className="opt">(optional, 3–16 chars)</span>
          <input maxLength={16} placeholder="e.g. Shifat" value={name} onChange={e => setName(e.target.value)} />
        </label>

        {err && <p className="auth-err" role="alert">{err}</p>}

        <button className="db-play-btn" disabled={!uni || busy}>
          {busy ? 'Joining…' : uni ? `Continue with ${uni.split(' ')[0]}` : 'Select your institute to continue'}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [page, setPage] = useState('Play');
  const [unis, setUnis] = useState([]);
  const [game, setGame] = useState(null);
  const [clientId, setClientId] = useState(null);
  const [stats, setStats] = useState(null);
  const [topUnis, setTopUnis] = useState([]);
  const [sfxMuted, setSfxMutedState] = useState(() => isSfxMuted());
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleSfx = () => {
    const next = !sfxMuted;
    setSfxMutedState(next);
    setSfxMuted(next);
  };

  const refresh = () => call('/me').then(setUser).catch(() => {}).finally(() => setCheckedAuth(true));

  useEffect(() => {
    refresh();
    call('/config').then(c => setClientId(c.googleClientId)).catch(() => {});
    call('/universities').then(setUnis).catch(() => {});
    const loadMeta = () => {
      fetch('/api/stats').then(r => r.ok && r.json()).then(d => d && setStats(d)).catch(() => {});
      call('/leaderboard?period=season').then(d => d?.unis && setTopUnis(d.unis)).catch(() => {});
    };
    loadMeta();
    const t = setInterval(loadMeta, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!user?._id) return;
    socket.on('game', g => { setGame(g); if (!g.over) setPage('Play'); });
    socket.on('board', refresh);
    socket.on('nogame', () => setGame(g => (g?.over ? g : null)));
    const code = new URLSearchParams(location.search).get('c');
    if (code) socket.once('connect', () => { socket.emit('accept', code); history.replaceState(null, '', '/'); });
    socket.on('notice', m => window.alert(m));
    socket.connect();
    return () => { socket.off(); socket.disconnect(); setGame(null); };
  }, [user?._id]);

  const navItems = ['Play', 'Leaderboard', 'Tournaments', ...(user ? ['History', 'Profile'] : []), ...(user?.email === 'st25013@mbstu.ac.bd' ? ['Analytics'] : [])];
  const goPage = p => { setPage(p); setMenuOpen(false); window.scrollTo(0, 0); };

  return <>
    <nav className="db-nav">
      <button className="db-brand" onClick={() => goPage('Play')}>
        <img className="db-brand-logo" src="/unichess-logo-192.png" alt="UniChess BD logo" />
        <b>UniChess</b>
        <span className="db-brand-bd">BD</span>
      </button>

      <div className="db-nav-links">
        {navItems.map(p => (
          <button key={p} className={p === page ? 'db-nav-btn on' : 'db-nav-btn'} onClick={() => goPage(p)}>
            {p}
          </button>
        ))}
      </div>

      <div className="db-nav-right">
        {user && (
          <button className="db-campus-pill" onClick={() => goPage('Profile')} title={user.university}>
            <i />
            <span className="db-cp-name">{user.university.split(' ')[0]}</span>
            <span className="db-cp-sep">|</span>
            <b>{user.ratings?.blitz ?? 1200}</b>
          </button>
        )}
        <div className="db-install-desktop"><Install /></div>
        <button
          className={'db-sfx-btn' + (sfxMuted ? ' muted' : '')}
          onClick={toggleSfx}
          title={sfxMuted ? 'Unmute sounds' : 'Mute sounds'}
          aria-label={sfxMuted ? 'Unmute sounds' : 'Mute sounds'}
        >
          {sfxMuted ? <IconVolOff /> : <IconVolOn />}
        </button>
        {user?.avatar && (
          <img className="navpic db-avatar-desktop" src={user.avatar} alt="Your profile" title={user.username} referrerPolicy="no-referrer" onClick={() => goPage('Profile')} />
        )}
        <button
          className="db-menu-toggle"
          onClick={() => setMenuOpen(o => !o)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <IconClose /> : <IconMenu />}
        </button>
      </div>
    </nav>

    {menuOpen && (
      <div className="mob-backdrop" onClick={() => setMenuOpen(false)}>
        <aside className="mob-drawer" onClick={e => e.stopPropagation()} aria-label="Mobile menu">
          {user && (
            <button className="mob-user-card" onClick={() => goPage('Profile')}>
              {user.avatar ? (
                <img className="lb-avatar" src={user.avatar} alt="" referrerPolicy="no-referrer" />
              ) : (
                <Badge name={user.university} />
              )}
              <div className="mob-user-meta">
                <b>{user.username}</b>
                <small>{user.university} · Blitz {user.ratings?.blitz ?? 1200}</small>
              </div>
            </button>
          )}
          <div className="mob-links">
            {[...navItems, 'Feedback'].map(p => (
              <button
                key={p}
                className={p === page ? 'mob-link on' : 'mob-link'}
                onClick={() => goPage(p)}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="mob-footer">
            <Install />
          </div>
        </aside>
      </div>
    )}

    <Banner socket={socket} playing={!!game} />

    <main className={page === 'Play' && !game ? 'db-main' : ''}>
      {page === 'Play' && (
        game ? (
          <Play
            socket={socket}
            game={game}
            user={user}
            clear={() => setGame(null)}
            sfxMuted={sfxMuted}
            onToggleSfx={toggleSfx}
          />
        ) : (
          <>
            <div className="db-home">
              <div className="db-home-board">
                <LobbyBoard />
              </div>
              <div className="db-home-side">
                {user ? (
                  <Play
                    socket={socket}
                    game={game}
                    user={user}
                    clear={() => setGame(null)}
                    stats={stats}
                    topUnis={topUnis}
                    onOpenLeaderboard={() => setPage('Leaderboard')}
                    sfxMuted={sfxMuted}
                    onToggleSfx={toggleSfx}
                  />
                ) : (
                  <JoinModal unis={unis} done={setUser} clientId={clientId} />
                )}
              </div>
            </div>

            <header className="db-hero-banner">
              <div>
                <h2>Your campus is on the board.</h2>
                <p>Win games, earn points, and take your university to number one.</p>
              </div>
              <img className="db-hero-logo" src="/unichess-logo-192.png" alt="" aria-hidden="true" />
            </header>

            {stats && (
              <section className="db-stats-bar" aria-label="Live stats">
                <div><b>{stats.online ?? 0}</b><span>Online now</span></div>
                <div><b>{stats.games ?? 0}</b><span>Games played</span></div>
              </section>
            )}

            <section className="db-how-card">
              <h3>How points work</h3>
              <p>Win: <b>3 points</b>. Draw: <b>1 point</b>. Beat someone rated 100+ higher: <b>1 extra point</b>.</p>
              <p className="muted-sm">Checkmates count at any length. Other wins need 20 half-moves. Bot games have their own points. Repeat games against the same person earn less.</p>
            </section>

            {clientId && user && !user.googleId && <Google clientId={clientId} compact />}
          </>
        )
      )}
      {page === 'Leaderboard' && <Board full />}
      {page === 'Tournaments' && <Tournaments user={user} socket={socket} call={call} />}
      {page === 'History' && user && <History user={user} call={call} />}
      {page === 'Feedback' && <Feedback />}
      {page === 'Analytics' && <Admin call={call} />}
      {page === 'Profile' && user && (
        <Profile user={user} call={call} refresh={refresh}>
          <div>{user.googleId ? <button onClick={() => call('/logout', {}).then(() => location.reload())}>Sign out</button> : clientId && <Google clientId={clientId} />}</div>
        </Profile>
      )}
      {!game && <Footer />}
    </main>

    {user && !game && page !== 'Feedback' && (
      <button className="db-fab-feedback" onClick={() => setPage('Feedback')}>
        <IconChat /><span>Feedback</span>
      </button>
    )}

  </>;
}
