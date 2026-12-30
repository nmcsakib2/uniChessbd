import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import rateLimit from 'express-rate-limit';
import { online, latest, banned } from './game.js';
import jwt from 'jsonwebtoken';
import { User, Game, Feedback } from './models.js';
import { mount } from './admin.js';
import { profile } from './profile.js';
import { social, seasonStart, hidden } from './social.js';
import unis, { detect } from './universities.js';

// universities come from the list; school and college names may be typed
const allowed = n => unis.includes(n) || /^(?=.*\b(school|college|polytechnic|university)\b)[a-z0-9 .,'&()-]{4,60}$/i.test(n);
export const verify = t => { try { return jwt.verify(t, process.env.JWT_SECRET).id; } catch { return null; } };
const opts = () => ({ httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 365 * 864e5 });
const h = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'Server error' }); });
export const api = Router();
api.get('/universities', h(async (req, res) => { const off = await hidden(); res.json(unis.filter(u => !off.includes(u))); }));
// Guest identity: no sign-up. A signed cookie remembers the player and locks their university.
api.post('/join', h(async (req, res) => {
  let u = await User.findById(verify(req.cookies.token));
  if (!u) {
    const university = String(req.body.university ?? ''), name = String(req.body.username ?? '').trim();
    if (!allowed(university) || (await hidden()).includes(university)) return res.status(400).json({ error: 'Choose your university from the list.' });
    const username = `${/^[\w ]{3,16}$/.test(name) ? name : 'Player'}#${Math.floor(1000 + Math.random() * 9000)}`;
    u = await User.create({ username, university });
  }
  res.cookie('token', jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '365d' }), opts());
  res.json(u);
}));
const google = new OAuth2Client();
const remember = (res, u) => res.cookie('token', jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '365d' }), opts()).json(u);
api.get('/config', (req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null }));
api.post('/google', h(async (req, res) => {
  const ticket = await google.verifyIdToken({ idToken: String(req.body.credential), audience: process.env.GOOGLE_CLIENT_ID }).catch(() => null);
  if (!process.env.GOOGLE_CLIENT_ID || !ticket) return res.status(401).json({ error: 'Google sign-in failed.' });
  const { sub, picture, email = '', email_verified } = ticket.getPayload();
  const domain = email.split('@')[1] || '';
  const known = detect(domain.toLowerCase());
  if (!email_verified) return res.status(403).json({ error: 'Your Google email is not verified.' });
  let u = await User.findOne({ googleId: sub });
  if (!u) {
    u = await User.findById(verify(req.cookies.token));
    if (!u || u.googleId) {
      const university = known || String(req.body.university ?? '');
      if (!allowed(university)) return res.json({ needUniversity: true });
      const name = String(req.body.username ?? '').trim();
      u = new User({ username: `${/^[\w ]{3,16}$/.test(name) ? name : 'Player'}#${Math.floor(1000 + Math.random() * 9000)}`, university });
    }
    u.googleId = sub;
  }
  if (known) u.university = known; // the verified email decides the university
  u.avatar = picture;
  u.email = email.toLowerCase();
  await u.save();
  remember(res, u);
}));
api.post('/logout', (req, res) => res.clearCookie('token', opts()).json({}));
mount(api, verify, h);
social(api, verify, h);
profile(api, verify, h);
api.get('/stats', h(async (req, res) => res.json({ games: await Game.estimatedDocumentCount(), online: online(), notice: latest() })));
api.post('/feedback', rateLimit({ windowMs: 3600000, limit: 20 }), h(async (req, res) => {
  const message = String(req.body.message ?? '').trim().slice(0, 1000);
  if (message.length < 5) return res.status(400).json({ error: 'Too short' });
  await Feedback.create({ message, contact: String(req.body.contact ?? '').slice(0, 100) });
  res.json({});
}));
api.get('/me', h(async (req, res) => {
  const u = await User.findById(verify(req.cookies.token));
  u ? res.json(u) : res.status(401).json({ error: 'Not logged in' });
}));
api.get('/leaderboard', h(async (req, res) => {
  const match = req.query.period === 'week' ? { createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } } : req.query.period === 'season' ? { createdAt: { $gte: seasonStart() } } : {};
  const uni = req.query.uni ? [{ $match: { 'sides.uni': String(req.query.uni) } }] : [];
  const rawQ = String(req.query.q ?? '').trim().slice(0, 40);
  const escQ = rawQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const qMatch = escQ ? [{ $match: { $or: [{ 'sides.username': { $regex: escQ, $options: 'i' } }, { 'sides.uni': { $regex: escQ, $options: 'i' } }] } }] : [];
  const sum = id => ({ $group: { _id: id, points: { $sum: '$sides.points' }, games: { $sum: 1 }, wins: { $sum: { $cond: [{ $eq: ['$sides.score', 1] }, 1, 0] } }, members: { $addToSet: '$sides.user' }, uni: { $first: '$sides.uni' } } });
  const [out] = await Game.aggregate([{ $match: match }, { $unwind: '$sides' }, { $match: { 'sides.user': { $nin: [...banned] }, 'sides.uni': { $nin: await hidden() } } }, { $facet: {
    unis: [sum('$sides.uni'), { $sort: { points: -1 } }],
    players: [...uni, ...qMatch, sum('$sides.username'), { $sort: { points: -1 } }, { $limit: 20 }]
  } }]);
  const ids = [...new Set((out?.players || []).flatMap(p => p.members || []).filter(id => /^[a-f\d]{24}$/i.test(String(id))))];
  if (ids.length) {
    const users = await User.find({ _id: { $in: ids } }, { avatar: 1, university: 1 }).lean();
    const byId = new Map(users.map(u => [String(u._id), u]));
    out.players = out.players.map(p => {
      const u = byId.get(String(p.members?.[0]));
      return { ...p, avatar: u?.avatar || '', uni: u?.university || p.uni || '' };
    });
  }
  res.json(out);
}));
