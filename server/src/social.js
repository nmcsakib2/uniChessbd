import { Chess } from 'chess.js';
import { User, Game, Tournament, Report, Hidden } from './models.js';
import { banned, notify, isOnline } from './game.js';
import { ADMIN } from './admin.js';

export const seasonStart = () => { const n = new Date(Date.now() + 6 * 36e5); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1) - 6 * 36e5); };
export const hidden = () => Hidden.distinct('_id');

export function social(api, verify, h) {
  const me = req => User.findById(verify(req.cookies.token));
  const admin = fn => h(async (req, res) => {
    const u = await me(req);
    if (!u?.googleId || u.email !== ADMIN) return res.status(403).json({ error: 'Admins only.' });
    await fn(req, res);
  });
  api.get('/last-season', h(async (req, res) => {
    const end = seasonStart(), m = new Date(end.getTime() + 6 * 36e5);
    const start = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() - 1, 1) - 6 * 36e5), off = await hidden();
    const top = field => [{ $group: { _id: field, points: { $sum: '$sides.points' } } }, { $match: { points: { $gt: 0 } } }, { $sort: { points: -1 } }];
    const [out] = await Game.aggregate([{ $match: { createdAt: { $gte: start, $lt: end } } }, { $unwind: '$sides' },
      { $match: { 'sides.user': { $nin: [...banned] }, 'sides.uni': { $nin: off } } },
      { $facet: { unis: top('$sides.uni'), players: [...top('$sides.username'), { $limit: 3 }] } }]);
    const pics = await User.find({ username: { $in: out.players.map(p => p._id) } }, 'username avatar').lean();
    out.players.forEach(p => { p.avatar = pics.find(u => u.username === p._id)?.avatar; });
    res.json(out);
  }));
  // patterns worth a human look; none of them proves cheating
  api.get('/admin/suspicious', admin(async (req, res) => {
    const games = await Game.find({ createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }).sort({ createdAt: -1 }).limit(1000).lean();
    const people = new Map(), pairs = new Map(), flags = [];
    const flag = (id, name, why) => flags.push({ id, name, why });
    for (const g of games) {
      let short = false;
      if (g.pgn) try { const c = new Chess(); c.loadPgn(g.pgn); short = c.history().length < 20; } catch { /* unreadable */ }
      const bot = g.players.includes('bot');
      for (const s of g.sides) {
        const p = people.get(s.user) || { name: s.username, games: 0, losses: 0, quick: 0 };
        p.games++; if (s.score === 0) { p.losses++; if (short) p.quick++; }
        people.set(s.user, p);
      }
      if (bot || g.sides.length < 2) continue;
      const [a, b] = [...g.sides].sort((x, y) => x.user.localeCompare(y.user)), key = a.user + b.user;
      const pair = pairs.get(key) || { a, b, n: 0, wins: {} };
      pair.n++; for (const s of [a, b]) if (s.score === 1) pair.wins[s.user] = (pair.wins[s.user] || 0) + 1;
      pairs.set(key, pair);
    }
    for (const [id, p] of people) {
      if (p.quick >= 3) flag(id, p.name, `${p.quick} losses in under 10 moves each side (7 days)`);
      if (p.games >= 8 && p.losses === p.games) flag(id, p.name, `Lost all ${p.games} games (7 days)`);
    }
    for (const { a, b, n, wins } of pairs.values()) {
      if (n < 5) continue;
      const winner = [a, b].find(s => (wins[s.user] || 0) >= n - 1), loser = winner === a ? b : a;
      if (winner) flag(loser.user, loser.username, `Lost ${wins[winner.user]} of ${n} games to ${winner.username}: possible point feeding`);
      else flag(a.user, a.username, `Played ${b.username} ${n} times (7 days)`);
    }
    const reported = await Report.aggregate([{ $group: { _id: '$against', n: { $sum: 1 } } }, { $match: { n: { $gte: 2 } } }]);
    for (const r of reported) flag(r._id, people.get(r._id)?.name || (await User.findById(r._id).catch(() => null))?.username || 'Deleted player', `Reported ${r.n} times`);
    res.json(flags);
  }));
  api.get('/champions', h(async (req, res) => res.json(await Game.aggregate([
    { $match: { createdAt: { $lt: seasonStart() } } }, { $unwind: '$sides' },
    { $match: { 'sides.user': { $nin: [...banned] }, 'sides.uni': { $nin: await hidden() } } },
    { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: '+06:00' } }, u: '$sides.uni' }, points: { $sum: '$sides.points' } } },
    { $sort: { points: -1 } }, { $group: { _id: '$_id.m', uni: { $first: '$_id.u' }, points: { $first: '$points' } } }, { $sort: { _id: -1 } }]))));
  api.get('/titles', h(async (req, res) => {
    const rows = await Game.aggregate([{ $match: { players: { $ne: 'bot' } } }, { $unwind: '$sides' }, { $match: { 'sides.score': 1, 'sides.points': { $gt: 0 } } },
      { $group: { _id: '$sides.username', n: { $sum: 1 } } }, { $match: { n: { $gte: 10 } } }]);
    res.json(Object.fromEntries(rows.map(r => [r._id, r.n])));
  }));
  api.get('/find', h(async (req, res) => {
    const q = String(req.query.u ?? '').trim().slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const list = q.length < 2 ? [] : await User.find({ username: new RegExp(q, 'i'), banned: { $ne: true } }, 'username university').limit(30).lean();
    res.json(list.map(u => ({ ...u, online: isOnline(u._id) })).sort((a, b) => b.online - a.online));
  }));
  api.get('/player', h(async (req, res) => {
    const u = await User.findOne({ username: String(req.query.u ?? '') }, 'username university ratings stats banned').lean();
    if (!u || u.banned) return res.status(404).json({ error: 'Player not found.' });
    res.json({ ...u, online: isOnline(u._id), games: await Game.find({ 'sides.user': String(u._id) }).sort({ createdAt: -1 }).limit(30).lean() });
  }));
  api.get('/friends', h(async (req, res) => {
    const u = await me(req);
    const list = async ids => (await User.find({ _id: { $in: ids } }, 'username university').lean()).map(f => ({ ...f, online: isOnline(f._id) }));
    res.json(u ? { friends: await list(u.friends), requests: await list(u.requests) } : { friends: [], requests: [] });
  }));
  api.post('/friend', h(async (req, res) => {
    const u = await me(req), other = u && await User.findById(String(req.body.id)).catch(() => null);
    if (!other || other.id === u.id) return res.status(400).json({ error: 'Player not found.' });
    if (u.requests.includes(other.id) || other.friends.includes(u.id)) { // accept
      await User.updateOne({ _id: u.id }, { $addToSet: { friends: other.id }, $pull: { requests: other.id } });
      await User.updateOne({ _id: other.id }, { $addToSet: { friends: u.id }, $pull: { requests: u.id } });
    } else {
      await User.updateOne({ _id: other.id }, { $addToSet: { requests: u.id } });
      notify(other.id, 'friendreq', { id: u.id, name: u.username });
    }
    res.json({});
  }));
  api.post('/report', h(async (req, res) => {
    const u = await me(req), { against, game, reason } = req.body;
    if (!u || !against) return res.status(400).json({ error: 'Could not report.' });
    await Report.updateOne({ by: u.id, game: String(game) }, { against: String(against), reason: String(reason).slice(0, 300) }, { upsert: true });
    res.json({});
  }));
  api.get('/admin/people', admin(async (req, res) => {
    const users = await User.find({}, 'username email university banned createdAt').sort({ createdAt: -1 }).limit(500).lean();
    const reports = await Report.find().sort({ createdAt: -1 }).limit(50).lean();
    const names = new Map((await User.find({ _id: { $in: reports.map(r => r.against) } }, 'username').lean()).map(x => [String(x._id), x.username]));
    res.json({ users, reports: reports.map(r => ({ ...r, name: names.get(r.against) })), hidden: await hidden(), tournaments: await Tournament.find({}, 'name hostName').sort({ createdAt: -1 }).lean(), institutions: await User.distinct('university') });
  }));
  // removes move records beyond everyone's last 30 games; results and points stay
  api.post('/admin/trim', admin(async (req, res) => {
    const keep = [];
    for (const id of await Game.distinct('sides.user')) if (id !== 'bot')
      keep.push(...(await Game.find({ 'sides.user': id }).sort({ createdAt: -1 }).limit(30).select('_id').lean()).map(x => x._id));
    const r = await Game.updateMany({ _id: { $nin: keep }, pgn: { $exists: true } }, { $unset: { pgn: 1 } });
    res.json({ trimmed: r.modifiedCount });
  }));
  api.post('/admin/ban', admin(async (req, res) => {
    const id = String(req.body.id), on = !!req.body.on;
    await User.updateOne({ _id: id }, { banned: on });
    on ? banned.add(id) : banned.delete(id);
    res.json({});
  }));
  api.post('/admin/hide', admin(async (req, res) => {
    const _id = String(req.body.name);
    req.body.on ? await Hidden.updateOne({ _id }, {}, { upsert: true }) : await Hidden.deleteOne({ _id });
    res.json({});
  }));
  api.post('/admin/delete-tournament', admin(async (req, res) => { await Tournament.deleteOne({ _id: String(req.body.id) }); res.json({}); }));
}
