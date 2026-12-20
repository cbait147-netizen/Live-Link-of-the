# System: XP and levels (S4)

Status: `wiki`, `api`, `measured`. Self-contained.

## 1. What it is

Experience is an invisible counter. When it crosses the next level's threshold an `[Upgrade]`
link appears beside the level, and the player chooses to level up. Level then gates places,
games and jobs across the whole game, which is why the level table below is a build
requirement rather than flavour.

## 2. Measured state

- Level 3, rank "Inexperienced Accomplice", honor 169, awards 9, age 54 days `[api]`.
- The API exposes `level` and `rank` but no experience figure at all; the response carries no
  `exp` field `[api]`. So XP is server-side only and a build may keep it hidden the same way.

## 3. What grants experience

The wiki states there is no visible experience bar, that almost everything is thought to
count, and that only these are known `[wiki Level]`:

| action | experience |
| --- | --- |
| attacking and leaving | 100% (the baseline); a higher-levelled victim yields more |
| mugging | 55 to 60% of leaving |
| hospitalising | 40% of leaving |
| committing crimes | grants experience, amount unpublished |
| gym training | grants experience, amount unpublished |
| holding a job, gaining work stats | grants experience, amount unpublished |
| company specials that trade job points for experience (Clothing Store, Nightclub, Hair Salon, Theater) | grants experience |

Busting, gambling, flying and racing are explicitly listed as unknown `[wiki Level]`.

## 4. Levelling up

- When enough experience is gained, an `[Upgrade]` link appears beside the level and the player
  clicks it to level `[wiki Level]`.
- Level holding is allowed: a player can keep gaining experience without upgrading and can then
  upgrade several levels at once `[wiki Level]`. A build must therefore store experience and
  level separately, and must not auto-level.
- Progress toward the next level can be read two ways: the Fortune Teller in China for $75,000,
  or working at a 7* Game Shop `[wiki Level]`.

## 5. What level unlocks

`[wiki Level]`, and each line is a gate a build has to reproduce:

| level | unlock |
| --- | --- |
| 2 | Bookies |
| 3 | join a company; the lottery |
| 4 | Blackjack |
| 5 | Auction House; missions beyond George's; Poker |
| 6 | Russian Roulette |
| 7 | Spin The Wheel |
| 10 | become a company Director |
| 13 | global chat; loss of the new-player chat and forum |
| 15 | the Travel Agency |

Levels 2, 6, 11, 26, 31, 50, 71 and 100 also raise the player's rank `[wiki Level]`.

## 6. Rank

- Rank is a named tier shown with the level, measured as "Inexperienced Accomplice" at level 3
  `[api]`.
- Ranks change at the levels listed above `[wiki Level]`. The full name ladder is not published
  in the wiki page read; the measured value is one rung `[api]`.

## 7. Open numbers

| # | missing | how to get it |
| --- | --- | --- |
| L1 | the experience required per level, or a formula for it | not published; sample the Fortune Teller across levels |
| L2 | experience per crime, per train, per work stat point | not published |
| L3 | the full rank name ladder with its level boundaries | read the profile of players at each tier, or the wiki's rank page |
| L4 | whether experience is lost on anything | no source found |
