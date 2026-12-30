import rateLimit from 'express-rate-limit';
import { User, Game, Tournament } from './models.js';

export function profile(api, verify, h) {
  api.get('/history', h(async (req, res) => {
    const id = verify(req.cookies.token);
    res.json(id ? await Game.find({ 'sides.user': id }).sort({ createdAt: -1 }).limit(100).lean() : []);
  }));
  api.post('/name', rateLimit({ windowMs: 3600000, limit: 30 }), h(async (req, res) => {
    const u = await User.findById(verify(req.cookies.token)), name = String(req.body.name ?? '').trim();
    if (!u || !/^[\w ]{3,16}$/.test(name)) return res.status(400).json({ error: 'Use 3-16 letters, numbers, spaces or _.' });
    const tag = u.username.split('#')[1];
    const username = tag ? `${name}#${tag}` : name;
    if (await User.exists({ username, _id: { $ne: u.id } })) return res.status(409).json({ error: 'That name is taken.' });
    u.username = username;
    await u.save();
    // keep old games and tournaments under the new name
    await Game.updateMany({ 'sides.user': u.id }, { $set: { 'sides.$[s].username': username } }, { arrayFilters: [{ 's.user': u.id }] });
    await Tournament.updateMany({ 'players.user': u.id }, { $set: { 'players.$.name': username } });
    res.json({});
  }));
  api.post('/university', rateLimit({ windowMs: 3600000, limit: 20 }), h(async (req, res) => {
    const u = await User.findById(verify(req.cookies.token));
    const uni = String(req.body.university ?? '').trim();
    if (!u) return res.status(401).json({ error: 'Please sign in first.' });
    if (uni.length < 3 || uni.length > 120) return res.status(400).json({ error: 'Please choose a valid institution name.' });
    u.university = uni;
    await u.save();
    res.json({ university: uni });
  }));
}
