# Torn reference for Rift City

## Read this first

This folder is the target for a rebuild. Rift City is built from it: every system file here is a
specification of one game system, and a build agent should be able to take one file, build that
system from it, and move to the next without asking a question.

- **Every number has a source tag on the line it belongs to.** `[api]` the Torn API, `[measured]`
  the live signed-in account, `[js]` the client JavaScript, `[wiki]` the Torn wiki, `[mohamed]`
  Mohamed's own play. The tag list and the precedence order are in the next section.
- **A line with no source tag is not to be trusted.** It is a defect in this folder, not a fact
  about Torn. Do not build from it.
- **A missing number is a gap, never a guess.** If a figure was not read from a source it is a
  line in `gaps.md` with what it blocks, not a plausible number in a system file. An empty cell is
  correct; an invented number is the one thing this folder must never contain.
- **Each system file stands alone.** It repeats the facts it needs rather than pointing at
  another file, because one file travels into one build command.
- **Read `network.md` before choosing an order.** It carries the dependencies and the build order
  that falls out of them.


This folder is the reference of Torn City that Rift City is built from. The target is
Torn's mechanics, rules, numbers, layouts and flows, exactly, under Rift City's own
names, art and text. Nothing here is copied into the game word for word.

It has two readers:

1. Mohamed and Instinct, now: the full picture of Torn in one place.
2. The build agent, later: one file per system, each written so it can be lifted whole
   into a build command and stand on its own.

## The rule that outranks every other rule

Nothing is invented. If a number, a rule or a layout has not been read from a source,
it does not appear in a system or page file. It goes to `gaps.md` with what it blocks
and how to get it.

An empty cell is correct. A plausible number is a defect: it will be built, it will be
wrong, and it will cost a rebuild.

## Sources, and what each one is good for

1. **Client JavaScript.** Every page we enter gets its JavaScript pulled, unminified
   and read. Standing rule from Mohamed, 20 Dec 2026 06:14. The JS is the only place
   that shows what a control actually does, as opposed to what the page says it does.
2. **The Torn API**, key in Instinct's vault. Authoritative for numbers: item values,
   shop prices, gym gains, education courses, stock data, bank rates, honour list.
   It gives numbers, never layouts.
3. **The signed-in account**, played and measured. Authoritative for layout, copy,
   states and gates: what the page looks like at 1280 and at 390, what every button
   does, what it says when it refuses.
4. **The Torn wiki**, marked `[wiki]`. Used for rules and formulas the first three do
   not expose. Never used for a number the API can answer.
5. **Mohamed's own play**, marked `[mohamed]`. Used where the other four are silent.
   When his memory and the wiki disagree, the account decides.

Precedence for a number: API, then measured page, then client JS, then wiki, then his
memory. When two sources disagree, both readings are recorded in the file with their
sources. The disagreement is never resolved silently.

## Layout

```
docs/torn/README.md              this file: the index and the rules
docs/torn/network.md             what depends on what, and the build order that falls out of it
docs/torn/gaps.md                every number or rule we do not have, one line each
docs/torn/pages/INDEX.md         every Torn page, its URL, its gate, its status
docs/torn/pages/<page>.md        one file per Torn page
docs/torn/systems/INDEX.md       every game system and where its numbers come from
docs/torn/systems/<system>.md    one file per game system
```

## Status words

Every page and system file carries one status line, using these words only:

| status | meaning |
| --- | --- |
| `measured` | read on the live account at 1280 and 390, every control and state recorded |
| `js-read` | client JavaScript pulled, unminified and read for this page or system |
| `api` | numbers come from the Torn API and are recorded with the endpoint |
| `wiki-only` | only the wiki covers it so far, and it says so line by line |
| `gated` | the account cannot reach it yet, with the reason and what it would take |
| `gap` | not covered at all yet, listed in `gaps.md` |

A file can carry more than one, for example `measured`, `js-read`, `api`.

## What a page file must contain

1. URL, and how you reach it in the game (sidebar, City place, menu, or a link inside
   another page).
2. Layout at 1280, then at 390: what is in each column, what stacks, what scrolls,
   what is hidden.
3. Every section and box, in page order, with its title and its content.
4. Every control: its label, its type, what it does, what it costs, what it needs, and
   the exact words it refuses with.
5. Every state the page can be in: empty, at a limit, in hospital, in jail, traveling,
   locked, error.
6. What the client JavaScript does that the DOM does not show: timers, polling,
   keyboard shortcuts, confirmations, optimistic updates, hidden fields.
7. Copy: headings, buttons, labels and messages, verbatim.
8. Sub-views and dialogs, each with its own section.

## What a system file must contain

1. What the system is and what a player does in it.
2. Inputs and outputs: what it consumes (energy, nerve, happy, money, items, time,
   level, education, points) and what it produces (money, items, XP, stats, skill,
   unlocks, respect).
3. Rules and formulas, each line with its source tag.
4. A numbers table: every constant, with its source.
5. Gates: what must be true before the system is usable at all.
6. Open questions, pointing at the line in `gaps.md`.
7. Rift City notes: what our current build does today and where it differs. These are
   measured from our own code or live build, and they are the work list for the package.

## The self-contained rule

Each system file must be usable on its own. A build command carries one file, so a
sentence like "see network.md" or "as in the gym file" is not allowed inside a system
file. Repeat the fact, or write the source line, even if it appears in another file.
Cross-references belong in `network.md` and `pages/INDEX.md` only.

## The log as a measurement instrument

Torn's personal log is the best instrument found for any number the game shows only as a total.
Pull it with `user/?selections=log`, add `log=<type id>` to filter to one kind of action, and
`limit` to widen the page `[api]`.

- **What it returns**: one entry per action, carrying the game's own arithmetic rather than a
  summary: `title`, `category`, a server `timestamp`, and a `data` object with the figures that
  action moved `[api]`.
- **What it covers, measured on 20 Dec 2026, in the same shape** `[api]`: gym trains (log type
  5300, with energy, happiness, the stat before, after and the gain, and the gym id); crimes
  (9050, 9015, 9005); jail and busting (5350, 5361, 5362); attacks and mugs (8155); item market
  listings and sales (1110, 1113); merits, medals and honours (5100, 5110, 5120); rank changes;
  stock trades; event grants.
- **How far back it reaches**: an unfiltered pull returns the most recent 100 entries, about
  thirteen hours of play on this account; filtering by log type reaches further, five days back
  for gym trains. The retention limit itself is not published `[gap]`.
- **The rule**: when a page shows only a total, the log holds the per-action arithmetic, so read
  the log before modelling anything. The gym gain figures in `systems/gym.md` came from here,
  and no page shows them.


## Where the reference stands, 20 Dec 2026

Twenty-seven system files and 30 page files are written, plus this file,
`network.md`, `gaps.md`, the two indexes and `MANIFEST.txt`: 63 files, of which
twenty-seven are system files and 30 are page files.

Covered in full, each line source-tagged: the City map and its places, Home, the city shops,
items, the profile, settings, the log, the clock and timers, the bars, money and the bank,
XP and levels, battle stats, crimes, gym, properties, education, items, shops, combat, hospital,
jail, points, stocks, markets, travel, faction, jobs, companies, racing, missions, merits and
honours, the read-only records, events and the calendar, and social.

Still absent by decision: the casino and the church, both removed from Rift City by Mohamed's
decision of 15 Dec 2026. The museum has no file because the account cannot reach it until the
History bachelor is completed; it is a recorded gap, not an omission.

Every number that could not be closed from the API, the account or the wiki is a line in
`gaps.md`, with what it blocks and what it would take to get it. Nothing in this folder is
written from memory; where a source was silent, the line says so instead of guessing.
