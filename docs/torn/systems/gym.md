# Gym

Status: `api` `js-read` `measured` (1280).

Self-contained. Everything needed to rebuild the gym is in this file.

## 1. What the system is

The only place battle stats are trained. The player picks a stat, spends energy, and gains
that stat. Each train also costs happiness, and every train adds gym experience, which is
what unlocks the next gym.

## 2. The numbers that matter

- 33 gyms in the API on 20 Dec 2026 `[api torn/gyms]`. The wiki describes them as 24
  standard gyms up to George's plus 9 special-use gyms `[wiki Gym]`.
- Energy per train: 5 in the lightweight gyms, 10 from the middleweight gyms upward
  `[api: energy_cost per gym; wiki Gym]`.
- Each gym has four modifiers, one per stat, and a stat the gym does not train has a null
  modifier `[api]`. The API stores a modifier ten times the displayed value: Premier
  Fitness is 20 in the API and 2.0 on the page `[wiki Gym]`.
- Every train costs happiness equal to 40 to 60 percent of the energy spent `[wiki Happy]`.
- Training adds gym experience. Enough gym experience unlocks the next gym, which is then
  bought with cash. After George's, gym experience stops `[wiki Gym]`. On the page the
  progress is drawn on the next gym's own tile as a percentage, measured at 8 percent on
  Beach Bods while training in Average Joes `[measured]`.
- The four stat descriptions, measured on the page: Strength "Damage you make on impact",
  Defense "Ability to withstand damage", Speed "Chance of hitting opponent", Dexterity
  "Ability to evade an attack" `[game]`.
- The jail gym, Crim's, has better Defense gains than any lightweight gym `[wiki Gym]`.

## 3. The thirty-three gyms

From the API on 20 Dec 2026. Modifiers are the API's own numbers, ten times the displayed
value. A null modifier means the gym does not train that stat.

| id | gym | class | unlock cost | energy per train | str | spd | def | dex | note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| id | gym | class | unlock cost | energy per train | str | spd | def | dex | note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Premier Fitness | Lightweight | 10 | 5 | 2 | 2 | 2 | 2 |  |
| 2 | Average Joes | Lightweight | 100 | 5 | 2.4 | 2.4 | 2.8 | 2.4 |  |
| 3 | Woody's Workout Club | Lightweight | 250 | 5 | 2.8 | 3.2 | 3 | 2.8 |  |
| 4 | Beach Bods | Lightweight | 500 | 5 | 3.2 | 3.2 | 3.2 | 0 |  |
| 5 | Silver Gym | Lightweight | 1000 | 5 | 3.4 | 3.6 | 3.4 | 3.2 |  |
| 6 | Pour Femme | Lightweight | 2500 | 5 | 3.4 | 3.6 | 3.6 | 3.8 |  |
| 7 | Davies Den | Lightweight | 5000 | 5 | 3.7 | 0 | 3.7 | 3.7 |  |
| 8 | Global Gym | Lightweight | 10000 | 5 | 4 | 4 | 4 | 4 |  |
| 9 | Knuckle Heads | Middleweight | 50000 | 10 | 4.8 | 4.4 | 4 | 4.2 |  |
| 10 | Pioneer Fitness | Middleweight | 100000 | 10 | 4.4 | 4.6 | 4.8 | 4.4 |  |
| 11 | Anabolic Anomalies | Middleweight | 250000 | 10 | 5 | 4.6 | 5.2 | 4.6 |  |
| 12 | Core | Middleweight | 500000 | 10 | 5 | 5.2 | 5 | 5 |  |
| 13 | Racing Fitness | Middleweight | 1000000 | 10 | 5 | 5.4 | 4.8 | 5.2 |  |
| 14 | Complete Cardio | Middleweight | 2000000 | 10 | 5.5 | 5.8 | 5.5 | 5.2 |  |
| 15 | Legs, Bums and Tums | Middleweight | 3000000 | 10 | 0 | 5.6 | 5.6 | 5.8 |  |
| 16 | Deep Burn | Middleweight | 5000000 | 10 | 6 | 6 | 6 | 6 |  |
| 17 | Apollo Gym | Heavyweight | 7500000 | 10 | 6 | 6.2 | 6.4 | 6.2 |  |
| 18 | Gun Shop | Heavyweight | 10000000 | 10 | 6.6 | 6.4 | 6.2 | 6.2 |  |
| 19 | Force Training | Heavyweight | 15000000 | 10 | 6.4 | 6.6 | 6.4 | 6.8 |  |
| 20 | Cha Cha's | Heavyweight | 20000000 | 10 | 6.4 | 6.4 | 6.8 | 7 |  |
| 21 | Atlas | Heavyweight | 30000000 | 10 | 7 | 6.4 | 6.4 | 6.6 |  |
| 22 | Last Round | Heavyweight | 50000000 | 10 | 6.8 | 6.6 | 7 | 6.6 |  |
| 23 | The Edge | Heavyweight | 75000000 | 10 | 6.8 | 7 | 7 | 6.8 |  |
| 24 | George's | Heavyweight | 100000000 | 10 | 7.3 | 7.3 | 7.3 | 7.3 |  |
| 25 | Balboas Gym | Specialist | 50000000 | 25 | 0 | 0 | 7.5 | 7.5 | Requirements must be maintained to preserve access to this gym |
| 26 | Frontline Fitness | Specialist | 50000000 | 25 | 7.5 | 7.5 | 0 | 0 | Requirements must be maintained to preserve access to this gym |
| 27 | Gym 3000 | Specialist | 100000000 | 50 | 8 | 0 | 0 | 0 | Requirements must be maintained to preserve access to this gym |
| 28 | Mr. Isoyamas | Specialist | 100000000 | 50 | 0 | 0 | 8 | 0 | Requirements must be maintained to preserve access to this gym |
| 29 | Total Rebound | Specialist | 100000000 | 50 | 0 | 8 | 0 | 0 | Requirements must be maintained to preserve access to this gym |
| 30 | Elites | Specialist | 100000000 | 50 | 0 | 0 | 0 | 8 | Requirements must be maintained to preserve access to this gym |
| 31 | The Sports Science Lab | Specialist | 500000000 | 25 | 9 | 9 | 9 | 9 | The use of drugs may result in the loss of membership without refunds |
| 32 | Unknown | Specialist | 2147483647 | 10 | 10 | 10 | 10 | 10 | Membership by invite only |
| 33 | The Jail Gym | Basic | 0 | 5 | 3.4 | 3.4 | 4.6 | 0 |  |

## 4. What a train does

1. The player chooses a stat and an amount. The amount is a stepper: the page can train
   more than once in one action, and the last amount is remembered in a `gymTrains`
   cookie `[js]`.
2. The action posts to `gym.php?step=train` `[js]`.
3. The server answers with a train result carrying a message, and the page prints it in
   the result area `[js: trainInfo.message]`.
4. Energy falls by the gym's cost times the number of trains; happiness falls by 40 to 60
   percent of the energy spent; the chosen stat rises by the gym's modifier times the
   number of trains, adjusted by happiness and by any multipliers the player has
   `[wiki Gym, wiki Happy]`.
5. Gym experience rises, and at the threshold the next gym becomes buyable `[wiki Gym]`.

## 5. Buying a gym membership

A gym the player has the gym experience for is bought with cash, at the unlock cost in the
table above. The button reads BUY MEMBERSHIP, or ACTIVATE MEMBERSHIP for the gym the
player already qualifies for, and buying asks "Are you sure you would like to buy this
membership?" before it completes `[js]`.

## 6. Refusal states

- A gym the player has not reached shows as locked, with a locked-purchased variant for
  the one that is next `[js: locked, lockedPurchased classes]`.
- A gym that cannot be used shows "Unavailable" in place of its energy line `[js]`.
- While in jail the gym list switches to the jail's own gym `[js: gyms.jail]`.

## 7. Rift City notes

Our build has the gym with 32 gym rows and its own EXP percentage, built in package 5 of
the 26. This file is the source for the numbers: the 33 gyms, their unlock costs, their
energy costs and their per-stat modifiers, plus the train amount stepper and the buy
confirmation, which our current screen does not have.

The single most important coupling: happiness is set by the property, and the gym's gains
read it. Building the gym without the property numbers means the gains get rebuilt. The
property side is in `docs/torn/systems/properties.md`.

## 8. Open questions

- The gym experience threshold for each gym, in exp points, and the exp granted per train.
- The exact happy-to-gain formula (the wiki says the effect is significant and not
  published in full).
- Whether the amount stepper is capped, and by what.

All three are lines in `gaps.md`.

## 12. The train log, as a measured series (49 trains)

Source: the account's own log, pulled through the API at `user/?selections=log&log=5300`, which
returns one entry per gym train with the fields the page shows plus the before and after values
`[api log 5300]`. Every train in this series is a single train (`trains: 1`), all of them
strength, across 15 to 19 Dec 2026, in two gyms: Premier Fitness (id 1, 17 trains) and Average
Joes (id 2, 32 trains). Times are TCT. The series is the window the log retains, not every
train ever made: strength jumps from 10.2004 on 15 Dec to 35.5504 on the next entry, so trains
between them are no longer in the log `[api log 5300]`.

| # | timestamp (TCT) | gym | energy | happiness | strength before | gain | strength after | gain per energy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 15 Dec 16:36:27 | 1 Premier Fitness | 5 | 3 | 10.0000 | 0.200421 | 10.2004 | 0.040084 |
| 2 | 15 Dec 16:51:54 | 1 Premier Fitness | 25 | 13 | 35.5504 | 1.031588 | 36.5820 | 0.041264 |
| 3 | 15 Dec 18:01:26 | 1 Premier Fitness | 25 | 11 | 36.5820 | 1.144062 | 37.7261 | 0.045762 |
| 4 | 15 Dec 18:01:33 | 1 Premier Fitness | 25 | 12 | 37.7261 | 1.033868 | 38.7599 | 0.041355 |
| 5 | 15 Dec 18:01:34 | 1 Premier Fitness | 25 | 13 | 39.7588 | 0.956834 | 40.7156 | 0.038273 |
| 6 | 15 Dec 18:01:34 | 1 Premier Fitness | 25 | 12 | 38.7599 | 0.998843 | 39.7588 | 0.039954 |
| 7 | 15 Dec 18:01:35 | 1 Premier Fitness | 25 | 14 | 40.7156 | 0.983455 | 41.6991 | 0.039338 |
| 8 | 15 Dec 18:01:36 | 1 Premier Fitness | 10 | 6 | 41.6991 | 0.348098 | 42.0472 | 0.034810 |
| 9 | 16 Dec 10:28:31 | 1 Premier Fitness | 25 | 13 | 42.0472 | 1.007254 | 43.0544 | 0.040290 |
| 10 | 16 Dec 10:28:35 | 1 Premier Fitness | 25 | 15 | 43.0544 | 1.007663 | 44.0621 | 0.040307 |
| 11 | 16 Dec 10:40:46 | 1 Premier Fitness | 25 | 11 | 44.0621 | 1.024065 | 45.0861 | 0.040963 |
| 12 | 16 Dec 18:10:30 | 1 Premier Fitness | 25 | 14 | 45.0861 | 1.074853 | 46.1610 | 0.042994 |
| 13 | 16 Dec 18:11:04 | 1 Premier Fitness | 25 | 13 | 46.1610 | 1.043847 | 47.2049 | 0.041754 |
| 14 | 16 Dec 22:08:51 | 1 Premier Fitness | 15 | 9 | 47.2049 | 0.622449 | 47.8273 | 0.041497 |
| 15 | 17 Dec 08:28:00 | 2 Average Joes | 55 | 31 | 47.8273 | 2.782086 | 50.6094 | 0.050583 |
| 16 | 17 Dec 08:28:07 | 2 Average Joes | 45 | 23 | 50.6094 | 2.072210 | 52.6816 | 0.046049 |
| 17 | 18 Dec 10:54:52 | 2 Average Joes | 100 | 58 | 52.6816 | 4.898122 | 57.5797 | 0.048981 |
| 18 | 19 Dec 10:53:59 | 2 Average Joes | 5 | 3 | 57.5797 | 0.269309 | 57.8490 | 0.053862 |
| 19 | 19 Dec 10:55:35 | 1 Premier Fitness | 5 | 3 | 57.8490 | 0.195291 | 58.0443 | 0.039058 |
| 20 | 19 Dec 10:57:58 | 1 Premier Fitness | 10 | 6 | 58.0443 | 0.410949 | 58.4553 | 0.041095 |
| 21 | 19 Dec 11:09:27 | 1 Premier Fitness | 5 | 3 | 58.4553 | 0.215663 | 58.6709 | 0.043133 |
| 22 | 19 Dec 17:28:48 | 2 Average Joes | 5 | 3 | 58.6709 | 0.252932 | 58.9239 | 0.050586 |
| 23 | 19 Dec 17:28:50 | 2 Average Joes | 5 | 2 | 58.9239 | 0.291964 | 59.2158 | 0.058393 |
| 24 | 19 Dec 17:28:52 | 2 Average Joes | 5 | 3 | 59.2158 | 0.245196 | 59.4610 | 0.049039 |
| 25 | 19 Dec 17:28:54 | 2 Average Joes | 5 | 3 | 59.4610 | 0.272745 | 59.7338 | 0.054549 |
| 26 | 19 Dec 17:28:56 | 2 Average Joes | 5 | 3 | 59.7338 | 0.243478 | 59.9772 | 0.048696 |
| 27 | 19 Dec 17:28:59 | 2 Average Joes | 5 | 3 | 59.9772 | 0.274568 | 60.2518 | 0.054914 |
| 28 | 19 Dec 17:29:01 | 2 Average Joes | 5 | 3 | 60.2518 | 0.234215 | 60.4860 | 0.046843 |
| 29 | 19 Dec 17:29:03 | 2 Average Joes | 5 | 2 | 60.4860 | 0.238743 | 60.7248 | 0.047749 |
| 30 | 19 Dec 23:25:16 | 2 Average Joes | 5 | 2 | 60.7248 | 0.289884 | 61.0147 | 0.057977 |
| 31 | 19 Dec 23:25:18 | 2 Average Joes | 5 | 3 | 61.0147 | 0.235415 | 61.2501 | 0.047083 |
| 32 | 19 Dec 23:25:20 | 2 Average Joes | 5 | 3 | 61.2501 | 0.238856 | 61.4889 | 0.047771 |
| 33 | 19 Dec 23:25:22 | 2 Average Joes | 5 | 3 | 61.4889 | 0.234117 | 61.7230 | 0.046823 |
| 34 | 19 Dec 23:25:24 | 2 Average Joes | 5 | 3 | 61.7230 | 0.260227 | 61.9833 | 0.052045 |
| 35 | 19 Dec 23:25:26 | 2 Average Joes | 5 | 3 | 61.9833 | 0.224860 | 62.2081 | 0.044972 |
| 36 | 19 Dec 23:25:28 | 2 Average Joes | 5 | 3 | 62.2081 | 0.231155 | 62.4393 | 0.046231 |
| 37 | 19 Dec 23:25:30 | 2 Average Joes | 5 | 2 | 62.4393 | 0.261374 | 62.7007 | 0.052275 |
| 38 | 19 Dec 23:25:32 | 2 Average Joes | 5 | 3 | 62.7007 | 0.236918 | 62.9376 | 0.047384 |
| 39 | 19 Dec 23:25:34 | 2 Average Joes | 5 | 3 | 62.9376 | 0.256942 | 63.1945 | 0.051388 |
| 40 | 19 Dec 23:25:36 | 2 Average Joes | 5 | 2 | 63.1945 | 0.222266 | 63.4168 | 0.044453 |
| 41 | 19 Dec 23:25:38 | 2 Average Joes | 5 | 2 | 63.4168 | 0.241507 | 63.6583 | 0.048301 |
| 42 | 19 Dec 23:25:40 | 2 Average Joes | 5 | 3 | 63.6583 | 0.245456 | 63.9037 | 0.049091 |
| 43 | 19 Dec 23:25:42 | 2 Average Joes | 5 | 3 | 63.9037 | 0.215028 | 64.1188 | 0.043006 |
| 44 | 19 Dec 23:25:44 | 2 Average Joes | 5 | 3 | 64.1188 | 0.235698 | 64.3545 | 0.047140 |
| 45 | 19 Dec 23:25:46 | 2 Average Joes | 5 | 2 | 64.3545 | 0.225184 | 64.5797 | 0.045037 |
| 46 | 19 Dec 23:25:48 | 2 Average Joes | 5 | 3 | 64.5797 | 0.226211 | 64.8059 | 0.045242 |
| 47 | 19 Dec 23:25:50 | 2 Average Joes | 5 | 2 | 64.8059 | 0.235381 | 65.0412 | 0.047076 |
| 48 | 19 Dec 23:25:52 | 2 Average Joes | 5 | 3 | 65.0412 | 0.212265 | 65.2535 | 0.042453 |
| 49 | 19 Dec 23:25:54 | 2 Average Joes | 5 | 3 | 65.2535 | 0.200779 | 65.4543 | 0.040156 |

### What the series shows

1. **Gain is proportional to energy, with no batch bonus.** Per-energy gain is flat across
   train sizes: 0.0407 at 5 energy, 0.0380 at 10, 0.0415 at 15 and 0.0411 at 25 in Premier;
   0.0486 at 5, 0.0460 at 45, 0.0506 at 55 and 0.0490 at 100 in Average Joes `[api log 5300]`.
   A hundred-energy train earns exactly a hundred energy's worth.
2. **Gain per energy tracks the gym's API modifier at a fixed ratio.** The API gives Premier
   Fitness a strength modifier of 2 and Average Joes 2.4, a ratio of 1.2 `[api torn/gyms]`. The
   measured means are 0.040702 and 0.048630 per energy, a ratio of 1.195 `[api log 5300]`. Both
   sit about 1.5 percent above modifier divided by 50 (0.040 and 0.048), which is the size of a
   small upward multiplier rather than noise `[api]`.
3. **The stat's own level does not reduce the gain.** The earliest train the log retains, at
   strength 10.000, gained 0.200421 for 5 energy: 0.040084 per energy `[api log 5300]`. Trains
   at strength 58 in the same gym averaged 0.040758 per energy. A 48-point difference in the
   stat changed the gain by under 2 percent, so between 10 and 65 strength there is no
   measurable diminishing return from the stat itself.
4. **Happiness cost is 40 to 60 percent of the energy spent.** Across all 49 trains the ratio
   ranged from 0.400 to 0.600 with a mean near 0.56 `[api log 5300]`, which matches the wiki's
   statement `[wiki Happy]`.
5. **Gain falls during a session, and the log cannot say why.** In the run of 29 identical
   trains in Average Joes at 5 energy, per-energy gain fell from 0.0539 to 0.0402, a fall of
   about 25 percent, with a correlation of -0.675 against the train's position in the run
   `[api log 5300]`. Point 3 rules out the stat's level as the cause over this range. The
   remaining candidate is the happiness bar draining as the session goes on, and the log does
   not record the bar, only the happy spent.
6. **There is a random component per train.** Within one gym, one energy size and one stat, the
   standard deviation is 0.0043 on a mean of 0.0486, about 9 percent `[api log 5300]`. Two
   trains with identical inputs do not give identical gains.

### What the series does not settle

- The happiness multiplier's shape. Point 5 points at the happy bar and point 2 leaves a 1.5
  percent residue, but with the bar unrecorded the two cannot be separated, and fitting a
  formula to 49 points from one stat and two gyms would be invention rather than measurement
  `[gap]`.
- Whether the same ratios hold for speed, defense and dexterity. Every train in the log is
  strength `[api log 5300]`.
- Whether a gym's class changes the ratio independently of its modifier. The two gyms measured
  are both Lightweight `[api torn/gyms]`.
- Whether happiness above the base maximum changes the gain `[gap]`.
