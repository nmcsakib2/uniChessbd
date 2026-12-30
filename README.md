# University Chess Bangladesh: Progress Report

**As of 30 December 2026**

## Overview

A web platform where students play live online chess and earn points for their institution. No gambling, money matches or cash prizes.

**Stack:** React + Vite, Node.js + Express, Socket.io, MongoDB (Mongoose), chess.js, react-chessboard, Google sign-in.

**Hosting:** Render (server and website), Vercel (alternative front end), MongoDB Atlas (database).

## Completed features

### Accounts and profile
- Instant guest play, no registration required
- Optional Google sign-in, with automatic university detection from the email domain
- Profile with name change, win/draw/loss record, rating graphs and game replays

### Gameplay
- Time controls: 1+1, 3+2, 10+2, 10+5
- Server-validated moves and clocks
- Matchmaking by rating, preferring different institutions
- Bot opponents (Easy, Medium, Hard), “Humans only” switch and friend invite links
- Premoves (up to 3), move review, legal-move dots and check highlighting
- Draw offers, resign, abort and reconnect
- Quick messages with mute
- Recovery of live games after a server restart

### Competition
- Separate Bullet, Blitz and Rapid ratings
- Institution points with anti-farming limits
- University, medical college, college, polytechnic and school rankings
- All-time and 7-day leaderboards
- User-hosted 30-minute arena tournaments

### Administration
- Private analytics dashboard
- Feedback collection
- Site-wide announcements

### Interface
- Responsive dark theme, animations, sounds and result popups
- Feature ticker, game and online-player counters
- Install-as-app button and creator footer

## Testing status

| Area | Status |
|---|---|
| Website production build | Passed on the latest packaged update |
| Premoves | Passed a simulated server test |
| Game recovery after restart | Passed a simulated server test |
| Tournaments, invites, analytics, profile, quick messages | Live testing needed |
| Browser and mobile compatibility | Testing needed |
| Load capacity | Not tested |

## Pending work

### Confirm
- [ ] Latest update (profile, messages, game recovery) deployed
- [ ] Gmail sign-in edit applied
- [ ] Creator details filled in

### Planned
- [ ] Move the bot to the player’s browser (needs a decision: bot games now affect points, and browser results can be faked)
- [ ] Seasons and past champions
- [ ] University-versus-university team matches
- [ ] Anti-cheat flags and account banning
- [ ] Student verification and one account per student
- [ ] Leaderboard caching for higher traffic

## Known limitations
- Guests can create multiple accounts by clearing browser data.
- Games between students of the same institution still earn points.
- Typed institution names may produce duplicates or fake entries.
- Free hosting sleeps when idle and has limited processing power.
