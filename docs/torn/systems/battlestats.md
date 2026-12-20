# System: Battle stats (S5)

Status: `api`, `wiki`. Self-contained.

## 1. What it is

Four battle stats decide combat: strength, speed, defense and dexterity. They grow only from
gym training, they are the number other players judge a target by, and their total is the
figure the game ranks players on.

## 2. The four stats, measured

| stat | value | source |
| --- | --- | --- |
| strength | 65 | `[api user/?selections=battlestats]` |
| speed | 11 | `[api]` |
| defense | 11 | `[api]` |
| dexterity | 11 | `[api]` |
| total | 98 | `[api]` |

The total is the plain sum: 65 + 11 + 11 + 11 = 98 `[api]`. A build should compute it rather
than store it.

## 3. Modifiers

- Each stat has its own modifier field: `strength_modifier`, `speed_modifier`,
  `defense_modifier`, `dexterity_modifier`, all 0 on this account `[api]`.
- Each also has an info array explaining the modifier, measured as
  `["No strength modifiers"]` `[api]`. So the displayed stat is the base stat plus the
  modifiers the info list names, and a build must show both `[api]`.

## 4. How they grow

- Gym training is the only way a battle stat rises `[wiki Gym]`.
- A train costs energy and happiness: 5 to 50 energy depending on the gym, and 40 to 60
  percent of the energy spent in happiness `[wiki Happy]` `[wiki Energy]`.
- The gain is the gym's per-stat modifier times the number of trains, adjusted by happiness and
  by any multipliers the player holds `[wiki Gym]`.
- The exact happy-to-gain formula is unpublished `[wiki Happy]` `[wiki Gym]`.

## 5. Where battle stats surface

- The Hall of Fame ranks players on a BATTLE STATS board, measured as "#921988 Up 921,353
  places this month" on this account `[measured hof page]`.
- The API exposes the four stats and the total directly, so any profile view can be built from
  one call `[api]`.

## 6. Rules a build must keep

- Four separate stats, one derived total `[api]`.
- Base plus modifier, with the modifier explained to the player rather than hidden `[api]`.
- Growth only through gym training, never through fighting `[wiki Gym]`.
- Nothing in any source read shows battle stats decaying `[api]` `[wiki Gym]`.

## 7. Open numbers

| # | missing | how to get it |
| --- | --- | --- |
| S1a | the damage formula that turns the four stats into a fight outcome | not published anywhere read; the wiki has no combat formula |
| S1b | how speed and dexterity weigh against strength and defense in a hit | same |
| S1c | whether battle stats can be lost, and by what | no source found |
| S1d | the stat caps, if any | no source found |
| S1e | what the modifier sources are in practice (merits, faction, company, books) | read each system's own page and record the modifier strings the API returns |
