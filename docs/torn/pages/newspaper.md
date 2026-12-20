# Page: Newspaper

Status: `measured` at 1280 on 20 Dec 2026. The front page and its furniture are measured in
full; the inner sections are listed from the tab strip and marked where not opened.

Self-contained.

## 1. Address and entry

- Sidebar item: Newspaper. Address: `/newspaper.php` `[measured]`.

## 2. Page header

A heading reading Newspaper, with a Tell your story control and a Tutorial control on the
right `[measured]`.

## 3. The masthead

Under the heading, a newspaper masthead block: "Established 2004", then the date in the form
"Sun, Dec 20, 2026 in Torn City", then "An Illustrated Weekly Newspaper", then "Edited &
Published in Torn City" `[measured]`.

## 4. The tab strip

Ten tabs in this order: FRONT PAGE, ARCHIVE, JOB LISTING, PROPERTIES, FREEBIES, CLASSIFIED
ADS, PERSONALS, BOUNTIES, COMICS, CHRONICLES `[measured]`.

## 5. The front page, as measured

1. A lead headline with a standfirst: "CHRISTMAS TOWN OPENS ITS DOORS!" followed by a line
   about twelve days of free loot and the doors closing on December 31st `[measured]`.
2. A column of further headlines: THE ONYX OC OPERATING SYSTEM, DUKE'S GIVEAWAY RETURNS!,
   CASHFLOW PROBLEMS IN YABA, HOW TO USE SLASH WEDNESDAY, THE SEALION'S SHARE, TORN WRAPPED
   2026 `[measured]`.
3. A market block: TCSE MARKET INDEX with three values (16494, 16508, 16521), the line
   "Price over last 24 hours 16,507.52" and a change of 1.95 `[measured]`.
4. A WEEKLY BAZAARS table: five shops with a number each, measured as Deadringers 3819, MBS
   2555, Clouds 2168, KOMBA 2102, Groonya 1735 `[measured]`.
5. A LOTTERY block: three recent winners, each a name, a prize and an age in hours or days
   `[measured]`.
6. A BOUNTIES block: one line naming a target and a reward, measured as "Hospitalize
   Goose and earn a $7,000,000 reward!" `[measured]`.
7. A TC PERSONALS block: player-written ads, each with a player name, an id, the ad text and
   sometimes a link `[measured]`.

## 6. Sections not opened

The archive, job listing, properties, freebies, classified ads, personals, bounties, comics
and chronicles tabs each open their own view, which has not been measured. Their content is
described in `docs/torn/systems/records.md` and marked there where it is a gap.

## 7. What the build must reproduce

The masthead, the ten-tab strip, and the front page's seven blocks with their own data
sources. What is player-written and what is generated is set out in
`docs/torn/systems/records.md`, and that distinction is the part that decides the build.
