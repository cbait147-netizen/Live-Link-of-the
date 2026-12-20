# System: Clock and timers (S1)

Status: `api`, `wiki`, `measured`. Self-contained.

## 1. What it is

One shared clock drives every timed thing in the game: bar regeneration, cooldowns, the happy
reset, the daily resets, hospital and jail timers, travel, courses, dividends and event
windows. A build that gets the clock wrong makes every other system feel wrong, because the
player learns the game's rhythm from these timers.

## 2. The tick

- The server publishes its own time as `server_time` (a Unix timestamp), measured at
  1797742688 `[api user/?selections=…]`. Every timer in the client is computed against that,
  not against the device clock `[api]`.
- Every regenerating bar carries four numbers: `increment` (how much is added), `interval`
  (seconds between additions), `ticktime` (seconds until the next addition) and `fulltime`
  (seconds until the bar is full) `[api]`. Measured together on one call: energy increment 5,
  interval 900, ticktime 112, fulltime 15412; nerve increment 1, interval 300, ticktime 112,
  fulltime 2512; happy increment 5, interval 900, ticktime 112, fulltime 0 `[api]`.
- The three bars share one `ticktime` on a single call, so the tick is a single clock the
  bars read, not three independent timers `[api]`.
- The sidebar timers were changed to absolute times rather than countdown-only, so a timer
  survives a page reload without drifting `[wiki Energy, patch list #146]`.

## 3. Regeneration rules

| bar | increment | interval | cap behaviour | source |
| --- | --- | --- | --- | --- |
| energy | 5 | 900 s (15 min) | fills to maximum every five hours; 5 per 10 min up to 150 for a donator, 5 per 15 min up to 100 for a standard account | `[api]` `[wiki Energy]` |
| nerve | 1 | 300 s (5 min) | stops at the bar maximum; above the maximum it neither resets nor increments | `[api]` `[wiki Nerve]` |
| happy | 5 | 900 s (15 min) | regenerates to the base maximum, 480 in 24 hours | `[api]` `[wiki Happy]` |
| life | none | none | does not regenerate on a timer; healing is a separate system | `[api]` |

## 4. The quarter-hour happy reset

- Happy resets to the base maximum at :15, :30, :45 and :00 `[wiki Happy]`.
- Anything above the base maximum is therefore temporary, and the sidebar shows a timer to
  the reset `[wiki Happy]`.
- Nerve is the opposite case: above its maximum it neither resets nor increments `[wiki Nerve]`.
  A build must not reuse the happy reset logic for nerve.

## 5. Daily resets

- The job-point exchange for energy resets at 00:00 TCT every day `[wiki Energy]`.
- Point refills of energy and nerve are once a day each `[measured points page]`.
- Mission contracts refresh at midnight `[wiki Missions]`.
- Torn City Time (TCT) is the game clock the whole game is written against; the calendar page
  states a player setting in that unit, measured as "Event start time 12:15 TCT" `[measured]`.

## 6. Cooldowns

- The API reports three cooldowns as seconds remaining: `drug`, `medical`, `booster`,
  all zero on the measured account `[api]`.
- Booster cooldown rises by two hours per energy drink and by six hours per Feathery Hotel
  Coupon or coloured Easter egg `[wiki Energy]`.
- Drug cooldown: Ecstasy adds 200 to 231 minutes `[wiki Happy]`.

## 7. Gates and dependencies

- Nothing gates the clock. Every other system depends on it.
- The bars read it (energy, nerve, happy), as do hospital, jail, travel, education, stocks and
  events.

## 8. Open numbers

| # | missing | how to get it |
| --- | --- | --- |
| T1 | whether the tick is anchored to the epoch or to the player's own start, beyond the shared `ticktime` | sample two calls seconds apart and compare `ticktime` deltas |
| T2 | the exact server-side order of the happy reset against the happy increment at the same second | sample a bar across a quarter hour |
