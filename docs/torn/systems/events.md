# Events and calendar

Status: `api` `measured` (1280) `wiki`.

Self-contained.

## 1. What the system is

The game's calendar. Competitions and seasonal events run on fixed windows, each with its
own start and end, and each event changes numbers elsewhere in the game: double racing
points, increased awareness, a Christmas town with free loot.

## 2. Where the calendar comes from, measured

The calendar is driven by the API, not by the page: `torn/calendar` returns the competitions
and the events, each with a title, a description, a start, an end, an earliest start, a
latest end, and a flag for whether the start time is fixed `[api]`. The page renders that
data into month grids `[measured: the page's own month blocks match the API's windows]`.

The player's own side is one value: `user/calendar` returns a start time, measured as
"12:15 TCT" `[api]`. That is the event start time the page shows at the top `[measured]`.

## 3. What the API carries today

Measured on 20 Dec 2026 `[api torn/calendar]`:

- **Competitions**: Elimination, described as twelve teams entering and one surviving, with a
  fixed start time.
- **Events**: a list including Awareness Awareness Week ("Increased awareness for one week")
  and Weekend Road Trip ("Double racing points & racing skill"), each with its own window
  `[api]`.

The API separates the two lists, so a build should treat competitions and seasonal events as
two kinds of calendar entry with the same shape `[api]`.

## 4. The rules

- An event's window has a fixed start, a fixed end, an earliest start and a latest end, which
  is how a repeated event is described before its exact dates are set `[api]`.
- Each event's effect is its own: the calendar entry states the effect in one line, and the
  effect itself lives in the system it touches `[api, measured]`.
- Competitions are entered from their own pages, and the calendar is where their windows are
  announced `[wiki]`.

## 5. Rift City notes

Our build has a calendar with 21 event rows and a start-time slot. This file adds the API's
shape for both kinds of entry, the four date fields, the fixed-start flag, and the rule that
the calendar is data-driven rather than hand-written.

Events are step 22 in the build order: each one is a modifier on a number that must already
exist.

## 6. Open questions

- The complete list of seasonal events and their exact effects, year to year.
- Whether competitions and seasonal events share a page or two.
- How the page decides which months to draw.

All three are lines in `gaps.md`.
