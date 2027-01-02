import { Chess } from 'chess.js';
import { randomUUID } from 'crypto';
import { User, Game, Tournament, Live } from './models.js';

const TC = { '1+1': 'bullet', '3+2': 'blitz', '10+2': 'rapid', '10+5': 'rapid' };
const queue = new Map(), games = new Map(), busy = new Map();
let io;
let notice = { text: '', at: 0 };
export const latest = () => Date.now() - notice.at < 600000 ? notice.text : '';
export const announce = text => { notice = { text, at: Date.now() }; io.emit('announce', text); };

function save(g) {
  if (g.over) return;
  const { tc, inc, players, clock, turnStart, offer, pre, tid, bot, times } = g;
  Live.updateOne({ _id: g.id }, { players: [players.w.id, players.b.id], data: { tc, inc, players, clock, running: !!turnStart, offer, pre, tid, bot, times, pgn: g.chess.pgn() } }, { upsert: true })
    .then(() => g.over && Live.deleteOne({ _id: g.id })).catch(e => console.error('live save', e.message));
}
// a player who disconnects has 60 seconds to return, or the game is resigned for them
const GRACE = 60000;
const colorOf = (g, id) => g.players.w.id === id ? 'w' : 'b';
function setAway(g, c) {
  if (g.over || g.bot || g.away?.[c]) return;
  const t = setTimeout(() => g.chess.history().length < 2 ? end(g, null, 'aborted') : end(g, c === 'w' ? 'b' : 'w', 'disconnected'), GRACE);
  (g.away ||= {})[c] = { until: Date.now() + GRACE, t };
  send(g);
}
function back(g, c) {
  if (!g.away?.[c]) return;
  clearTimeout(g.away[c].t);
  delete g.away[c];
  send(g);
}
async function restore(id) {
  const doc = await Live.findOne({ players: id }).lean();
  if (!doc || busy.has(id) || games.has(doc._id)) return;
  const { pgn, running, ...d } = doc.data, chess = new Chess();
  if (pgn) chess.loadPgn(pgn);
  // downtime is not charged to either clock
  const g = { offer: null, pre: { w: [], b: [] }, ...d, id: doc._id, chess, turnStart: running ? Date.now() : null };
  games.set(g.id, g);
  Object.values(g.players).filter(p => p.id !== 'bot').forEach(p => busy.set(p.id, g.id));
  arm(g); send(g); think(g);
  // after a restart, start the countdown for anyone who hasn't come back
  setTimeout(() => ['w', 'b'].forEach(c => io.sockets.adapter.rooms.has(g.players[c].id) || setAway(g, c)), 5000);
}
const QUICK = ['Good luck!', 'Vai, eto valo khelen?', 'Checkmate miss!', 'Nice move', 'Ektu taratari vai', 'Oops!', 'Good game', 'Abar khelben?'];
const invites = new Map(), last = new Map();
export const banned = new Set();
export const isOnline = id => !!io?.sockets.adapter.rooms.has(String(id));
export const notify = (user, event, data) => io?.to(user).emit(event, data);
export const online = () => io ? new Set([...io.sockets.sockets.values()].map(s => s.data.id)).size : 0;

function clocks(g) {
  const c = { ...g.clock };
  if (g.turnStart) c[g.chess.turn()] = Math.max(0, c[g.chess.turn()] - (Date.now() - g.turnStart));
  return c;
}
const view = g => ({ id: g.id, tc: g.tc, fen: g.chess.fen(), players: g.players, clock: clocks(g), turn: g.chess.turn(), running: !!g.turnStart && !g.over, ply: g.chess.history().length, away: Object.fromEntries(Object.entries(g.away || {}).map(([c, a]) => [c, a.until - Date.now()])), same: !g.bot && g.players.w.uni === g.players.b.uni, moves: g.chess.history(), times: g.times, last: g.chess.history({ verbose: true }).slice(-1).map(h => [h.from, h.to])[0], bot: !!g.bot, offer: g.offer, over: g.over, result: g.result, reason: g.reason });
const send = g => ['w', 'b'].forEach(c => io.to(g.players[c].id).emit('game', { ...view(g), pre: g.pre[c] }));

function arm(g) {
  clearTimeout(g.timer);
  if (!g.turnStart) g.timer = setTimeout(() => end(g, null, 'aborted'), 30000);
  else g.timer = setTimeout(() => flag(g), g.clock[g.chess.turn()]);
}
function flag(g) {
  const winner = g.chess.turn() === 'w' ? 'b' : 'w';
  const left = g.chess.board().flat().filter(p => p && p.color === winner && p.type !== 'k');
  const cannotMate = !left.length || (left.length === 1 && 'bn'.includes(left[0].type));
  end(g, cannotMate ? 'draw' : winner, 'timeout');
}

async function end(g, winner, reason) {
  if (g.over) return;
  g.clock = clocks(g);
  Object.assign(g, { over: true, result: winner, reason, offer: null });
  clearTimeout(g.timer);
  Object.values(g.away || {}).forEach(a => clearTimeout(a.t));
  g.away = {};
  games.delete(g.id);
  [g.players.w, g.players.b].forEach(p => last.set(p.id, g));
  Live.deleteOne({ _id: g.id }).catch(() => {});
  ['w', 'b'].forEach(c => busy.delete(g.players[c].id));
  send(g);
  if (reason === 'aborted') return;
  try {
    const { w, b } = g.players, cat = TC[g.tc];
    const recent = await Game.countDocuments({ players: { $all: [w.id, b.id] }, createdAt: { $gte: new Date(Date.now() - 864e5) } });
    // anti-farming: short games earn nothing; repeat opponents earn less
    const factor = g.bot ? (recent < 7 ? 1 : 0) : w.uni === b.uni ? 0 : g.chess.history().length < 20 && reason !== 'checkmate' ? 0 : recent < 3 ? 1 : recent < 5 ? 0.5 : 0;
    const sides = [];
    for (const [me, op, color] of [[w, b, 'w'], [b, w, 'b']]) {
      if (me.id === 'bot') continue;
      const score = winner === 'draw' ? 0.5 : winner === color ? 1 : 0;
      const expected = 1 / (1 + 10 ** ((op.rating - me.rating) / 400));
      const counts = g.chess.history().length >= 20 || reason === 'checkmate';
      const base = g.bot ? (score === 1 ? (counts ? { Easy: 0, Medium: 1, Hard: 1 }[op.username.split(' ')[0]] : 0) : score === 0 ? -1 : 0) : score === 1 ? 3 + (op.rating - me.rating >= 100 ? 1 : 0) : score === 0.5 ? 1 : 0;
      sides.push({ user: me.id, username: me.username, uni: me.uni, score, points: base * factor });
      const delta = Math.round(32 * (score - expected));
      sides.at(-1).rating = me.rating + delta;
      io.to(me.id).emit('summary', { id: g.id, points: sides.at(-1).points, delta });
      await User.updateOne({ _id: me.id }, { $inc: { [`ratings.${cat}`]: delta, [`stats.${score === 1 ? 'w' : score ? 'd' : 'l'}`]: 1 } });
    }
    await Game.create({ players: [w.id, b.id], tc: g.tc, pgn: g.chess.pgn(), reason, sides });
    if (g.tid && (g.chess.history().length >= 20 || reason === 'checkmate'))
      for (const s of sides) await Tournament.updateOne({ _id: g.tid, 'players.user': s.user }, { $inc: { 'players.$.score': s.score * 2, 'players.$.games': 1 } });
    io.emit('board');
  } catch (e) { console.error('save failed', e); }
}

function start(w, b, tc, bot) {
  const [min, inc] = tc.split('+').map(Number);
  const g = { id: randomUUID(), tc, bot, inc: inc * 1000, chess: new Chess(), players: { w, b }, clock: { w: min * 60000, b: min * 60000 }, turnStart: null, offer: null, pre: { w: [], b: [] } };
  games.set(g.id, g);
  [w, b].filter(p => p.id !== 'bot').forEach(p => { queue.delete(p.id); busy.set(p.id, g.id); });
  arm(g); send(g);
  setImmediate(save, g); // after the tournament id is set
  think(g);
  return g;
}
const pair = (a, b, tc, bot) => Math.random() < 0.5 ? start(a, b, tc, bot) : start(b, a, tc, bot);
function startBot(p, tc, level) {
  const names = ['Rani', 'Tuhin', 'Mitu', 'Shuvo', 'Nila', 'Arif', 'Joya', 'Rocky', 'Moyna', 'Bagha'];
  // the first word stays the level; the label still says it is a bot
  const bot = { id: 'bot', username: `${level[0].toUpperCase() + level.slice(1)} Bot ${names[Math.floor(Math.random() * names.length)]}`, uni: 'Bot', rating: { easy: 800, medium: 1100, hard: 1400 }[level] };
  pair(p, bot, tc, level);
}

// Small built-in bot: material plus centre control, with a short capture-aware search.
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function score(x) {
  let s = 0;
  x.board().forEach((row, r) => row.forEach((p, f) => {
    if (p) s += (p.color === x.turn() ? 1 : -1) * (VAL[p.type] + (p.type === 'k' ? 0 : 14 - 2 * (Math.abs(3.5 - r) + Math.abs(3.5 - f))));
  }));
  return s;
}
// Uses chess.js internals (much faster than its public API), so chess.js is pinned in package.json.
function search(x, depth, alpha, beta) {
  if (depth <= 0) return score(x);
  const moves = x._moves();
  if (!moves.length) return x.inCheck() ? -100000 - depth : 0;
  for (const m of moves.sort((a, b) => !!b.captured - !!a.captured)) {
    x._makeMove(m); const v = -search(x, depth - 1, -beta, -alpha); x._undoMove();
    if (v >= beta) return beta;
    alpha = Math.max(alpha, v);
  }
  return alpha;
}

// common openings, so bot games don't all start the same way
const OPENINGS = ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'e4 e5 Nf3 Nc6 Bb5 a6', 'e4 c5 Nf3 d6 d4 cxd4', 'e4 c5 Nc3 Nc6 g3 g6', 'e4 e6 d4 d5 Nc3 Nf6', 'e4 c6 d4 d5 e5 Bf5', 'e4 d5 exd5 Qxd5 Nc3 Qa5',
  'd4 d5 c4 e6 Nc3 Nf6', 'd4 d5 Bf4 Nf6 e3 c5', 'd4 Nf6 c4 g6 Nc3 Bg7', 'd4 Nf6 c4 e6 Nf3 b6', 'c4 e5 Nc3 Nf6 g3 d5', 'Nf3 d5 g3 Nf6 Bg2 c6'].map(l => l.split(' '));
const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

function think(g) {
  const c = g.chess.turn();
  if (g.over || g.players[c].id !== 'bot') return;
  setTimeout(() => {
    if (g.over) return;
    const x = g.chess, level = g.players[c].username.split(' ')[0];
    const played = x.history(), legal = x.moves({ verbose: true });
    const lines = OPENINGS.filter(l => l.length > played.length && played.every((m, k) => l[k] === m));
    const book = lines.length && legal.find(m => m.san === shuffle(lines)[0][played.length]);
    if (book) return apply(g, c, book);
    const history = x.history({ verbose: true }), seen = new Set(history.map(h => h.after.split(' ')[0])), mine = history.at(-2);
    const scored = [], until = Date.now() + 300; // don't stall other games
    // shuffle first: if time runs out, it isn't always the same moves that get looked at
    for (const m of shuffle(legal).sort((a, b) => !!b.captured - !!a.captured)) {
      if (scored.length && Date.now() > until) break;
      x.move(m);
      let v = x.isCheckmate() ? 1e6 : -search(x, level === 'Hard' ? 2 : level === 'Medium' ? 1 : 0, -Infinity, Infinity);
      x.undo();
      if (/[kqr]/.test(m.piece) && played.length < 20 && !m.captured && !m.san.startsWith('O')) v -= 40;
      if (m.san.startsWith('O')) v += 50;
      if (m.piece === 'p') v += 8;
      if ((m.piece === 'n' || m.piece === 'b') && /[18]/.test(m.from[1])) v += 30; // develop pieces
      if (mine && m.from === mine.to && !m.captured) v -= 25; // same piece twice
      if (seen.has(m.after.split(' ')[0])) v -= 70; // shuffling back and forth
      scored.push({ m, v });
    }
    const top = Math.max(...scored.map(s => s.v)), margin = { Easy: 150, Medium: 40, Hard: 20 }[level];
    const best = shuffle(scored.filter(s => s.v >= top - margin))[0].m;
    apply(g, c, best);
  }, g.tc === '1+0' ? 500 : 700 + Math.random() * 1800); // natural pace
}
function apply(g, c, m) {
  const left = clocks(g)[c];
  if (left <= 0) return flag(g);
  try { g.chess.move({ from: String(m?.from), to: String(m?.to), promotion: m?.promotion }); } catch { return send(g); }
  (g.times ||= []).push(g.turnStart ? Date.now() - g.turnStart : 0);
  if (g.turnStart) g.clock[c] = left + g.inc;
  g.turnStart = g.chess.history().length >= 2 ? Date.now() : null;
  g.offer = null;
  const x = g.chess;
  if (x.isCheckmate()) return end(g, c, 'checkmate');
  const draw = x.isStalemate() ? 'stalemate' : x.isInsufficientMaterial() ? 'insufficient material' : x.isThreefoldRepetition() ? 'repetition' : x.isDraw() ? '50-move rule' : null;
  if (draw) return end(g, 'draw', draw);
  arm(g); send(g); save(g);
  const next = g.pre[g.chess.turn()].shift(); // server-side premove
  if (next) {
    const turn = g.chess.turn();
    if (g.chess.moves({ verbose: true }).some(v => v.from === next.from && v.to === next.to)) return apply(g, turn, { ...next, promotion: 'q' });
    g.pre[turn] = []; send(g);
  }
  think(g);
}
let counts = '{}';
function match() {
  const now = {};
  for (const x of queue.values()) if (!x.tid) now[x.tc] = (now[x.tc] || 0) + 1;
  if (JSON.stringify(now) !== counts) { counts = JSON.stringify(now); io.emit('waiting', now); }
  const list = [...queue.values()];
  const range = x => 150 + Math.max(0, (Date.now() - x.since) / 1000 - 5) * 40;
  for (const a of list) {
    if (!queue.has(a.p.id)) continue;
    const gap = x => Math.abs(x.p.rating - a.p.rating);
    const b = list.filter(x => x !== a && queue.has(x.p.id) && x.tc === a.tc && x.tid === a.tid && (a.tid || gap(x) <= Math.max(range(a), range(x))))
      .sort((x, y) => (x.p.uni === a.p.uni) - (y.p.uni === a.p.uni) || gap(x) - gap(y))[0];
    if (b) pair(a.p, b.p, a.tc).tid = a.tid;
    else if (!a.human && Date.now() - a.since > 25000) startBot(a.p, a.tc, 'medium');
  }
}

export function attach(server) {
  io = server;
  setInterval(match, 1000);
  User.find({ banned: true }).distinct('_id').then(ids => ids.forEach(i => banned.add(String(i)))).catch(e => console.error(e));
  io.on('connection', socket => {
    const id = socket.data.id;
    socket.join(id);
    socket.use((packet, next) => banned.has(id) ? socket.emit('notice', 'This account has been banned.') : next());
    const mine = () => games.get(busy.get(id));
    (async () => {
      if (!mine()) await restore(id);
      if (mine()) back(mine(), colorOf(mine(), id));
      if (mine()) socket.emit('game', { ...view(mine()), pre: mine().pre[mine().players.w.id === id ? 'w' : 'b'] });
      else socket.emit('nogame');
    })().catch(e => console.error(e));
    const player = async tc => {
      const u = await User.findById(id);
      return u && { id, username: u.username, uni: u.university, rating: u.ratings[TC[tc]] };
    };
    socket.on('seek', async o => {
      try {
        let tc = o?.tc, t;
        if (o?.tid) {
          t = await Tournament.findById(o.tid);
          if (!t?.endsAt || t.endsAt < new Date() || !t.players.some(p => p.user === id)) return;
          tc = t.tc;
        }
        if (!Object.hasOwn(TC, tc) || mine()) return;
        const p = await player(tc);
        if (p && !mine() && socket.connected) queue.set(id, { tc, tid: t?.id, human: !!(o.human || t), since: Date.now(), p });
      } catch (e) { console.error(e); }
    });
    // challenge links: the game starts as soon as the friend opens the link
    socket.on('invite', tc => {
      if (!Object.hasOwn(TC, tc) || mine()) return;
      queue.delete(id);
      for (const [code, v] of invites) if (v.host === id || Date.now() - v.at > 900000) invites.delete(code);
      const code = randomUUID().slice(0, 8);
      invites.set(code, { host: id, tc, at: Date.now() });
      socket.emit('invite', code);
    });
    socket.on('accept', async code => {
      try {
        const v = invites.get(code);
        if (!v || Date.now() - v.at > 900000) return socket.emit('notice', 'This challenge link has expired.');
        if (v.host === id) return socket.emit('notice', 'This is your own link. Send it to a friend.');
        const [a, b] = await Promise.all([User.findById(v.host), player(v.tc)]);
        if (!a || !b || mine() || busy.has(v.host) || !io.sockets.adapter.rooms.has(v.host) || !invites.delete(code))
          return socket.emit('notice', 'Your friend is not available right now. Ask them to stay on the site.');
        pair({ id: v.host, username: a.username, uni: a.university, rating: a.ratings[TC[v.tc]] }, b, v.tc);
      } catch (e) { console.error(e); }
    });
    socket.on('cancel', () => queue.delete(id));
    socket.on('move', m => {
      const g = mine();
      if (g && g.players[g.chess.turn()].id === id) apply(g, g.chess.turn(), m);
    });
    socket.on('bot', async o => {
      try {
        if (!Object.hasOwn(TC, o?.tc) || !['easy', 'medium', 'hard'].includes(o.level) || mine()) return;
        const u = await User.findById(id);
        if (u && !mine()) startBot({ id, username: u.username, uni: u.university, rating: u.ratings[TC[o.tc]] }, o.tc, o.level);
      } catch (e) { console.error(e); }
    });
    // quick phrases and short chat. Nothing is stored, so it costs no database space.
    let lastSaid = 0, count = 0, countFor;
    const speak = text => {
      const g = mine() || last.get(id);
      if (!g || g.bot || Date.now() - lastSaid < 2000) return;
      if (countFor !== g.id) [countFor, count] = [g.id, 0];
      if (++count > 15) return socket.emit('notice', 'Message limit reached for this game.');
      lastSaid = Date.now();
      for (const p of [g.players.w, g.players.b]) io.to(p.id).emit('said', { game: g.id, from: g.players.w.id === id ? 'w' : 'b', text });
    };
    socket.on('say', i => QUICK[i] && speak(QUICK[i]));
    socket.on('chat', t => {
      const text = String(t ?? '').trim().slice(0, 60);
      if (text && !/https?:|www\.|\.com/i.test(text)) speak(text);
    });
    const fresh = async (uid, tc) => {
      const u = await User.findById(uid);
      return u && !banned.has(uid) && { id: uid, username: u.username, uni: u.university, rating: u.ratings[TC[tc]] };
    };
    socket.on('rematch', async () => {
      try {
        const g = last.get(id);
        if (!g || mine()) return;
        const mineWas = g.players.w.id === id ? 'w' : 'b', opp = g.players[mineWas === 'w' ? 'b' : 'w'];
        if (g.bot) { const p = await fresh(id, g.tc); return p && !mine() && startBot(p, g.tc, opp.username.split(' ')[0].toLowerCase()); }
        (g.again ||= new Set()).add(id);
        if (!g.again.has(opp.id)) return io.to(opp.id).emit('rematch', g.id);
        const [a, b] = await Promise.all([fresh(id, g.tc), fresh(opp.id, g.tc)]);
        if (a && b && !mine() && !busy.has(opp.id) && io.sockets.adapter.rooms.has(opp.id)) mineWas === 'w' ? start(b, a, g.tc) : start(a, b, g.tc); // swap colours
      } catch (e) { console.error(e); }
    });
    let lastChallenge = 0;
    socket.on('challenge', async o => {
      try {
        const u = await User.findById(id);
        if (!u || !Object.hasOwn(TC, o?.tc) || o.to === id || banned.has(o.to) || mine() || Date.now() - lastChallenge < 10000) return;
        lastChallenge = Date.now();
        if (busy.has(o.to)) return socket.emit('notice', 'That player is in a game right now.');
        if (!io.sockets.adapter.rooms.has(o.to)) return socket.emit('notice', 'Your friend is offline right now.');
        const code = randomUUID().slice(0, 8);
        invites.set(code, { host: id, tc: o.tc, at: Date.now() });
        io.to(o.to).emit('challenged', { code, tc: o.tc, name: u.username });
      } catch (e) { console.error(e); }
    });
    socket.on('waiting', () => socket.emit('waiting', JSON.parse(counts)));
    socket.on('premove', m => {
      const g = mine(); if (!g) return;
      const c = g.players.w.id === id ? 'w' : 'b';
      if (!m) g.pre[c] = [];
      else if (g.chess.turn() === c) return apply(g, c, { from: m.from, to: m.to, promotion: 'q' }); // arrived just after the opponent moved
      else if (g.pre[c].length < 3) g.pre[c].push({ from: String(m.from), to: String(m.to) });
      send(g);
    });
    socket.on('action', type => {
      const g = mine(); if (!g) return;
      const c = g.players.w.id === id ? 'w' : 'b';
      if (type === 'resign') end(g, c === 'w' ? 'b' : 'w', 'resignation');
      else if (type === 'abort' && g.chess.history().length < 2) end(g, null, 'aborted');
      else if (type === 'decline' && g.offer && g.offer !== c) { g.offer = null; send(g); }
      else if (type === 'draw' && !g.bot) {
        if (g.offer && g.offer !== c) end(g, 'draw', 'agreement');
        else { g.offer = c; send(g); }
      }
    });
    socket.on('disconnect', () => {
      if (io.sockets.adapter.rooms.has(id)) return; // still connected in another tab
      queue.delete(id);
      if (mine()) setAway(mine(), colorOf(mine(), id));
    });
  });
}
