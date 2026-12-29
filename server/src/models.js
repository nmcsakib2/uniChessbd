import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const rating = { type: Number, default: 1200 };
export const User = model('User', new Schema({
  username: { type: String, unique: true, required: true },
  email: String,
  googleId: { type: String, unique: true, sparse: true },
  avatar: String,
  university: { type: String, required: true },
  ratings: { bullet: rating, blitz: rating, rapid: rating },
  stats: { w: { type: Number, default: 0 }, d: { type: Number, default: 0 }, l: { type: Number, default: 0 } }
}, { timestamps: true }));
export const Game = model('Game', new Schema({
  players: [String], tc: String, pgn: String, reason: String,
  sides: [{ _id: false, user: String, username: String, uni: String, score: Number, points: Number }]
}, { timestamps: true }));
export const Feedback = model('Feedback', new Schema({ message: String, contact: String }, { timestamps: true }));
export const Tournament = model('Tournament', new Schema({ name: String, tc: String, host: String, hostName: String, endsAt: Date,
  players: [{ _id: false, user: String, name: String, uni: String, score: { type: Number, default: 0 }, games: { type: Number, default: 0 } }] }, { timestamps: true }));
