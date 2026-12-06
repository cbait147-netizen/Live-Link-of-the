# Agent notes

## 2026-12-06 22:33 UTC
What I changed:
- Phase 1 of the Industry brief: next-day countdown in the header and on Home, settlement card for the first load after a day settles, 14-day net chart, confirm dialog before selling a company, company naming on founding.
- Phase 2: 30-story news pool with sector demand multipliers and 1-2 day durations, ticker on Industry and one headline on Home, 1-3 buyer contracts per company per settlement with deadlines and penalties, 3 rival firms per sector, and a Market tab ranking every sector by book value.
- Industry world uses its own seeded RNG so news and rivals never shift the game's shared random sequence.
Files touched:
- shim.js
- test/industry.js
- README.md
- AGENT_NOTES.md
Not done yet:
- Phases 3 and 4 of the brief (named staff, XP, milestones, starter company).
Known bugs or risks:
- No browser review; layout checked only in jsdom.
- `/api/room/create` still returns 500 on production because no D1 binding is attached.
What I need from the user:
- Say go for Phase 3, or attach the D1 database named DB to production if player-vs-player rooms matter first.
