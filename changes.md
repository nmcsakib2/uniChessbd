# UniChess BD — Changelog & PR Summary

All UI, mobile responsiveness, match history, sound effects, and backend enhancements made across **11 files** while preserving UniChess BD's original **deep emerald + warm cream + gold** color palette.

## Modified & Added Files

| File | Type | Description |
| --- | --- | --- |
| `client/src/sound.js` | Added | Web Audio synthesized chess SFX engine |
| `client/src/History.jsx` | Added | Dedicated `My Games` / Match History page |
| `client/src/history.css` | Added | Standalone styles for the History page |
| `client/src/Play.jsx` | Modified | Home lobby redesign, game layout, SFX wiring, Moves card, Flip Board, scroll fix |
| `client/src/App.jsx` | Modified | Slim navbar, mobile drawer menu, 2-tab leaderboard, mandatory auth modal, Feedback page |
| `client/src/Profile.jsx` | Modified | Redesigned profile page & campus switcher |
| `client/src/profile.css` | Modified | Responsive styles for the Profile page |
| `client/src/Extras.jsx` | Modified | Delegated sound helper to `sound.js`, extracted `Feedback` page, single-line footer |
| `client/src/style.css` | Modified | Contrast fixes, viewport-fit game layout, Moves card & mobile horizontal strip, drawer styles |
| `server/src/auth.js` | Modified | Leaderboard search (`?q=`), `avatar` and `uni` enrichment on `Top players` |
| `server/src/profile.js` | Modified | Rate-limited `POST /api/university` endpoint for switching campus |

---

## Summary of Changes

### 1. Sound Effects Engine (`client/src/sound.js`, `client/src/Play.jsx`)
- Added zero-dependency Web Audio API synthesized sound effects:
  - Move, Capture, Castle, Check (with optional capture layering), **Checkmate**, Promote (with capture layering), Stalemate, Timeout, Abort, Draw, Win/Lose, Low-time warning (`< 10s`), Premove, Illegal/Cancel, Board Flip, Move Navigation, UI Click, Quick-chat Notify, and Draw Offer.
- Added automatic `AudioContext` unlock on first `pointerdown` / `touchstart` / `keydown` so sounds work reliably on mobile browsers.
- Added `localStorage` mute toggle (`unichess_sfx_muted`).
- Delayed game-over fanfare by `280ms` when triggered on the same update as a move so checkmate and win/lose sounds do not overlap.

### 2. Home Lobby & Active Game Screen (`client/src/Play.jsx`, `client/src/style.css`)
- Redesigned Home into a 2-column layout (preview board + sleek control panel with `Defending [uni]`, online indicator, `BLITZ ELO / YOUR GAMES / WINS` strip, 2x2 time-control cards with SVG icons, `Humans Only` toggle, `Challenge a Friend (1v1 Link)`, Bot level selector, and `Top Campuses` top-3 preview).
- Added **captured pieces tray** (`.cap-tray`) and material advantage badge (`+N`) inside both player bars.
- Added corner quick-chat bubble (`.said-bubble`) and check/checkmate pill (`.check-pill`, showing red **Checkmate!** badge on checkmate).
- Redesigned the desktop **Moves card / side panel**:
  - Matchup header (`vs`, time control, mode, `Bot`/campus) + SFX toggle.
  - `MOVES (count)` header with turn indicator and `ELO` badge.
  - Move notation with crisp piece glyphs (`♘ f3`, `♗ d3`, `♕ g7#`), active highlight pill, gold checks (`+`), and red checkmates (`#`).
  - Bottom-tucked thin SVG navigation bar (`|<`, `<`, `>`, `>|`, and `Live` pill when viewing history).
  - Working **Flip Board** button (flips both board orientation and player bars), `Resign` / `Abort`, `Offer draw`, `QUICK REACT` pills (human vs human), and Game Over action stack (`Play Next Match`, `Flip Board`, `Back to Lobby`).
- Fixed the mobile page jump on move by replacing `scrollIntoView()` with internal container scrolling (`scrollTop` on desktop, `scrollLeft` on mobile).

### 3. Dedicated Match History Page (`client/src/History.jsx`, `client/src/history.css`)
- Added a dedicated `My Games` page inspired by clean card-based match histories (in UniChess BD's emerald + gold theme).
- Displays `SAVED MATCHES`, `WIN RATE`, `W · L · D`, and `HUMAN / BOT` stats.
- Added result filters, working **`All / Human / Bot` filter** (fixed bot detection when `bot` is omitted from `g.sides`), search bar, colored left-stripe match cards, and a `Watch & Replay` modal.
- Directly imports `./history.css` to avoid CSS caching mismatches.

### 4. Leaderboard, Profile, Auth Modal & Feedback (`client/src/App.jsx`, `client/src/Profile.jsx`, `client/src/Extras.jsx`, `server/src/auth.js`, `server/src/profile.js`)
- Built a clean 2-tab Leaderboard (`Institutions` / `Top players`) with SVG icons, zero clipping, full-width search bar with clear button, Google profile images (or initials fallback), and **each player's institute name displayed under their name**.
- Added `POST /api/university` (rate-limited, 3–120 char validation) and a searchable campus switcher on the Profile page across 5 categories (University, College, Medical, Polytechnic, School).
- Added a non-dismissible **Welcome / Login popup** for signed-out visitors (Google login or select institute + optional name; closes only after account creation or login).
- Moved Feedback to its own dedicated page with a floating bottom-right button, and streamlined the footer to a single line.

### 5. Mobile Responsiveness & Navigation (`client/src/App.jsx`, `client/src/style.css`, `client/src/history.css`, `client/src/profile.css`)
- Added a **mobile hamburger menu & slide-in drawer** with user profile summary card, all nav links (`Play`, `Leaderboard`, `Tournaments`, `History`, `Profile`, `Feedback`), and `Install` button.
- Converted the Moves section on mobile (`<= 860px`) into a compact **single-line horizontal move ticker strip** with side-swipe scrolling and inline `<` `>` arrows.
- Flipped Home page order on mobile (`Control Panel` above the fold, preview board below).
- Fixed contrast bugs on selected `Medium` bot button and selected `3+2 Blitz` card.
- Added `overflow-x: clip`, `font-size: 16px` inputs (prevents iOS auto-zoom), horizontally scrollable category pills, truncated institute subtitles, hidden `Active` column below `480px`, safe-area floating Feedback button spacing, and compact auth modal sizing.
