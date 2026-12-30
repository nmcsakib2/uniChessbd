import { User, Game, Feedback, Tournament } from './models.js';
import { online, announce } from './game.js';
export const ADMIN = (process.env.ADMIN_EMAIL || 'st25013@mbstu.ac.bd').toLowerCase();

export function mount(api, verify, h) {
  const me = req => User.findById(verify(req.cookies.token));
  api.get('/admin', h(async (req, res) => {
    const u = await me(req);
    if (!u?.googleId || u.email !== ADMIN) return res.status(403).json({ error: 'Admins only. Sign out, then sign in with the admin Google account.' });
    const ago = d => ({ createdAt: { $gte: new Date(Date.now() - d * 864e5) } });
    const group = (model, id, extra = []) => model.aggregate([...extra, { $group: { _id: id, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 30 }]);
    const [players, google, newPlayers, games, today, botGames, daily, controls, places, feedback] = await Promise.all([
      User.countDocuments(), User.countDocuments({ googleId: { $exists: true } }), User.countDocuments(ago(7)),
      Game.countDocuments(), Game.countDocuments(ago(1)), Game.countDocuments({ players: 'bot' }),
      group(Game, { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+06:00' } }, [{ $match: ago(14) }]),
      group(Game, '$tc'), group(User, '$university'), Feedback.find().sort({ createdAt: -1 }).limit(30).lean()]);
    res.json({ totals: { 'Players': players, 'Google accounts': google, 'New (7 days)': newPlayers, 'Online now': online(), 'Games': games, 'Games (24h)': today, 'Bot games': botGames },
      daily: daily.sort((a, b) => a._id.localeCompare(b._id)), controls, places, feedback });
  }));

  api.post('/broadcast', h(async (req, res) => {
    const u = await me(req), text = String(req.body.text ?? '').trim().slice(0, 200);
    if (!u?.googleId || u.email !== ADMIN || !text) return res.status(403).json({ error: 'Admins only.' });
    announce(text);
    res.json({});
  }));
  api.get('/tournaments', h(async (req, res) => {
    await Tournament.deleteMany({ endsAt: null, createdAt: { $lt: new Date(Date.now() - 3600000) } }); // never started
    res.json(await Tournament.find().sort({ createdAt: -1 }).limit(20).lean());
  }));
  api.post('/tournaments', h(async (req, res) => {
    const u = await me(req), name = String(req.body.name ?? '').trim(), tc = String(req.body.tc);
    if (!u || name.length < 3 || name.length > 50 || !['1+1', '3+2', '10+2', '10+5'].includes(tc)) return res.status(400).json({ error: 'Join first, then give a name of 3-50 characters.' });
    if (await Tournament.exists({ host: u.id, $or: [{ endsAt: null }, { endsAt: { $gt: new Date() } }] })) return res.status(409).json({ error: 'You already host an unfinished tournament.' });
    res.json(await Tournament.create({ name, tc, host: u.id, hostName: u.username, players: [{ user: u.id, name: u.username, uni: u.university }] }));
  }));
  api.post('/tournaments/:id/:action', h(async (req, res) => {
    const u = await me(req), t = await Tournament.findById(req.params.id);
    if (!u || !t) return res.status(400).json({ error: 'Join the site first.' });
    if (req.params.action === 'join' && (!t.endsAt || t.endsAt > new Date()) && !t.players.some(p => p.user === u.id)) t.players.push({ user: u.id, name: u.username, uni: u.university });
    if (req.params.action === 'start') {
      if (t.host !== u.id || t.endsAt || t.players.length < 2) return res.status(400).json({ error: 'Only the host can start, with at least 2 players.' });
      t.endsAt = new Date(Date.now() + 30 * 60000);
    }
    await t.save();
    res.json(t);
  }));
}
