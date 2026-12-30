import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const rating = { type: Number, default: 1200 };
export const User = model('User', new Schema({
  username: { type: String, unique: true, required: true },
  friends: [String],
  requests: [String],
  banned: Boolean,
  email: String,
  googleId: { type: String, unique: true, sparse: true },
  avatar: String,
  university: { type: String, required: true },
  ratings: { bullet: rating, blitz: rating, rapid: rating },
  stats: { w: { type: Number, default: 0 }, d: { type: Number, default: 0 }, l: { type: Number, default: 0 } }
}, { timestamps: true }));
export const Game = model('Game', new Schema({
  players: [String], tc: String, pgn: String, reason: String,
  sides: [{ _id: false, user: String, username: String, uni: String, score: Number, points: Number, rating: Number }]
}, { timestamps: true }));
export const Feedback = model('Feedback', new Schema({ message: String, contact: String }, { timestamps: true }));
export const Tournament = model('Tournament', new Schema({ name: String, tc: String, host: String, hostName: String, endsAt: Date,
  players: [{ _id: false, user: String, name: String, uni: String, score: { type: Number, default: 0 }, games: { type: Number, default: 0 } }] }, { timestamps: true }));
// games in progress, so a server restart or update doesn't lose them
const live = new Schema({ _id: String, players: [String], data: Schema.Types.Mixed }, { timestamps: true });
live.index({ updatedAt: 1 }, { expireAfterSeconds: 7200 });
export const Live = model('Live', live);
export const Report = model('Report', new Schema({ by: String, against: String, game: String, reason: String }, { timestamps: true }));
export const Hidden = model('Hidden', new Schema({ _id: String }));
