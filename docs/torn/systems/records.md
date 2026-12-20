# Read-only records: hall of fame, personal stats, newspaper, chronicle, log

Status: `measured` (1280) `api` `wiki`. The newspaper is measured in depth because our build
has no equivalent of it.

Self-contained.

## 1. What these systems are

Five views that report on the game rather than change it: the hall of fame's leaderboards,
the player's own personal statistics, the newspaper, the chronicle archive of in-world
articles, and the activity log. They are cheap to build and easy to get wrong, because each
one is only correct once the numbers behind it are final.

## 2. The newspaper, in detail

**Masthead and furniture, measured:** a heading reading Newspaper with a Tell your story
control and a Tutorial control; a masthead reading "Established 2004", the date in the form
"Sun, Dec 20, 2026 in Torn City", the line "An Illustrated Weekly Newspaper", and "Edited &
Published in Torn City" `[measured 20 Dec 2026]`.

**The tab strip, measured, in this order:** FRONT PAGE, ARCHIVE, JOB LISTING, PROPERTIES,
FREEBIES, CLASSIFIED ADS, PERSONALS, BOUNTIES, COMICS, CHRONICLES `[measured]`.

**What fills each section:**

| section | what fills it | who writes it |
| --- | --- | --- |
| Front page | the current headlines, each a headline with a standfirst, plus the market index, the weekly bazaar table, lottery winners, a bounty line and personal ads | generated headlines and player-written ads `[measured: headlines are editorial copy, personal ads carry player names and links]` |
| Archive | past front pages by date | generated `[gap: the archive's own layout was not opened]` |
| Job listing | the job and company listing where players take up work | generated from player-owned companies `[wiki Company, measured as a tab]` |
| Properties | property listings | generated from player listings `[measured as a tab]` |
| Freebies | free items or giveaways | mixed `[gap]` |
| Classified ads | player-written advertisements | player-written `[measured: the front page carries the same style of ad with a player name and a link]` |
| Personals | player-written personal advertisements | player-written `[measured: "Have you met Monkey_D_Lufffy?", "BiuBiu [1075060] Buying plushies..." with a link]` |
| Bounties | open bounties, as a line naming the target and the reward | generated from player bounties `[measured: "Hospitalize GucciGoose and earn a $7,000,000 reward!"]` |
| Comics | comic strips | generated `[gap]` |
| Chronicles | the in-world chronicle articles | generated `[gap]` |

**Turnover, measured:** the masthead calls itself a weekly paper, and the front page's
headlines are dated by the current event: today's lead is "CHRISTMAS TOWN OPENS ITS DOORS!"
with the note that the doors close on December 31st `[measured]`. The lottery and bounty
lines carry their own ages in hours and days, so they roll continuously rather than weekly
`[measured]`.

**Front-page furniture measured:** a market index block reading TCSE MARKET INDEX with three
values (16494, 16508, 16521) and a line "Price over last 24 hours 16,507.52" with a change of
1.95; a WEEKLY BAZAARS table of five shops with a number each (Deadringers 3819, MBS 2555,
Clouds 2168, KOMBA 2102, Groonya 1735); a LOTTERY block with three recent winners and their
ages; a BOUNTIES block with one line; and a TC PERSONALS block of player ads `[measured]`.

**API:** the API carries a `headlines` selection in the torn group, which is the generated
side of the front page `[api key/info]`.

## 3. The hall of fame

The API's `torn/hof` requires a category and answers "Incorrect category" without one, so it
is read one board at a time `[api, measured]`. The page lists the game's leaderboards by
category `[wiki Level: the Hall of Fame has a section dedicated to levels]`.

## 4. Personal statistics

The API's `user/personalstats` also requires a category `[api, measured]`. The game's
personal stats page reports every counter the game keeps, and the newspaper's own market
block and the game's `torn/stats` are the aggregate version of the same counters `[api
torn/stats: users, items, trading, currency blocks measured]`.

Measured from `torn/stats` on 20 Dec 2026: 3,258,080 users; 70,023,011 items found in the
city; 2,187 million items sold on the market and 5,411 million sold in bazaars; 3,252,768,558,034
in cash on hand; 140,694,156,752,097 in the bank `[api]`.

## 5. The activity log

`user/log` returns the player's own log with categories and types, and the API names the
categories and types separately in `torn/logcategories` and `torn/logtypes` `[api key/info]`.
The page shows the same entries `[gap: the log page was not opened]`.

## 6. Rift City notes

Our build has none of these except the log and a stats page. The newspaper is the one to
build from scratch, and this file describes its sections, what fills each and who writes
what, which is the part a build agent needs before it can lay the page out.

Records are step 21 in the build order: they read everything and change nothing.

## 7. Open questions

- The archive, freebies and comics sections' layouts.
- How often each generated headline rotates.
- Which personal-stat counters exist, in full.

All three are lines in `gaps.md`.
