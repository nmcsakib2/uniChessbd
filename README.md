# University Chess Bangladesh (Phase 1)
## Run locally
Needs Node 20.11+ and MongoDB (local or a free Atlas cluster).

    npm run setup
    cp server/.env.example server/.env    # edit MONGO_URI and JWT_SECRET
    npm run dev --prefix server           # terminal 1
    npm run dev --prefix client           # terminal 2, open http://localhost:5173

## Test with two players
Use one normal window and one private window (two tabs share a cookie). Join as two players
from different universities and pick the same time control. Refresh one to test reconnect.
Points need a game of at least 20 half-moves.

## Common errors
- "Set MONGO_URI and JWT_SECRET": create server/.env and use `npm run dev`.
- ECONNREFUSED 27017: start MongoDB or use an Atlas URI.
- Atlas timeout: add your IP (or the host's) under Network Access.
- Not remembered after joining: NODE_ENV=production needs HTTPS. Use development locally.
- Port 4000 busy: change PORT and the targets in client/vite.config.js.

## Deploy (one free service, same origin)
1. Database: create a free MongoDB Atlas cluster and database user; copy its URI.
2. Push this folder to GitHub.
3. Render > New Web Service. Build: `npm run build`. Start: `npm start`.
4. Set MONGO_URI, JWT_SECRET, NODE_ENV=production.
The server serves the built frontend, so no separate frontend host is needed.
Free instances sleep when idle. Live games are in memory: run one instance; a restart drops them.

## Rules in this build
Win 3 (+1 if opponent is rated 100+ higher), draw 1. Same pair within 24h: games 1-3 full,
4-5 half, then 0. Elo K=32 per category. Match range starts at 150 and widens after 30s.

## Not built yet
Sign-up and verification (by choice: players are guests, so clearing cookies makes a new player), avatar upload, premoves,
Stockfish (free, GPL).

## Phase 2 files
server/src/: admin.js, tournaments.js, seasons.js, anticheat.js
client/src/: Admin.jsx, Tournaments.jsx
