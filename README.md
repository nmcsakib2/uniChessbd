# University Chess Bangladesh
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

---

> The progress report below is newer. Where it differs from the sections above, follow the report.


## Progress report (30 December 2026)

### Overview

A web platform where students play live online chess and earn points for their institution. No gambling, money matches or cash prizes.

**Stack:** React + Vite, Node.js + Express, Socket.io, MongoDB (Mongoose), chess.js, react-chessboard, Google sign-in.

**Hosting:** Render (server and website), Vercel (alternative front end), MongoDB Atlas (database).

### Completed features

#### Accounts and profile
- Instant guest play, no registration required
- Optional Google sign-in, with automatic university detection from the email domain
- Profile with name change, win/draw/loss record, rating graphs and game replays

#### Gameplay
- Time controls: 1+1, 3+2, 10+2, 10+5
- Server-validated moves and clocks
- Matchmaking by rating, preferring different institutions
- Bot opponents (Easy, Medium, Hard), “Humans only” switch and friend invite links
- Premoves (up to 3), move review, legal-move dots and check highlighting
- Draw offers, resign, abort and reconnect
- Quick messages with mute
- Recovery of live games after a server restart

#### Competition
- Separate Bullet, Blitz and Rapid ratings
- Institution points with anti-farming limits
- University, medical college, college, polytechnic and school rankings
- All-time and 7-day leaderboards
- User-hosted 30-minute arena tournaments

#### Administration
- Private analytics dashboard
- Feedback collection
- Site-wide announcements

#### Interface
- Responsive dark theme, animations, sounds and result popups
- Feature ticker, game and online-player counters
- Install-as-app button and creator footer

### Testing status

| Area | Status |
|---|---|
| Website production build | Passed on the latest packaged update |
| Premoves | Passed a simulated server test |
| Game recovery after restart | Passed a simulated server test |
| Tournaments, invites, analytics, profile, quick messages | Live testing needed |
| Browser and mobile compatibility | Testing needed |
| Load capacity | Not tested |

### Pending work

#### Confirm
- [ ] Latest update (profile, messages, game recovery) deployed
- [ ] Gmail sign-in edit applied
- [ ] Creator details filled in

#### Planned
- [ ] Move the bot to the player’s browser (needs a decision: bot games now affect points, and browser results can be faked)
- [ ] Seasons and past champions
- [ ] University-versus-university team matches
- [ ] Anti-cheat flags and account banning
- [ ] Student verification and one account per student
- [ ] Leaderboard caching for higher traffic

### Known limitations
- Guests can create multiple accounts by clearing browser data.
- Games between students of the same institution still earn points.
- Typed institution names may produce duplicates or fake entries.
- Free hosting sleeps when idle and has limited processing power.
