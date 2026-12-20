# Page: Log

Status: `measured` at 1280 on 20 Dec 2026. Self-contained. The log as a data source is described
in `README.md`; this file is the page.

## 1. Address and entry

- Sidebar item: Log, under the player's own menu. Address: `/page.php?sid=log` `[measured]`.
  The Settings page carries a "Log" link to the same place `[measured]`.

## 2. Header and filters

- Heading "Log", with two sibling pages linked beside it: "Personal stats" and "Events"
  `[measured]`.
- Three filters: "All Categories", "All Logs", and a "Date range" set to "all time" `[measured]`.
  So the log is filtered by category, by log type and by date range `[measured]`.

## 3. How the list reads

- Entries are grouped under a relative heading, measured as "1 HOUR AGO" `[measured]`.
- Each entry is one line: the absolute time and date first, measured as "04:26:17 - 20/12/26",
  then the sentence the game wrote `[measured]`.
- Some lines carry a link, measured as "[view]" on attack lines, which opens the fight
  `[measured]`.

## 4. The lines, as the game writes them

Measured on this account, one per line, verbatim in shape `[measured]`:

| kind | line shape |
| --- | --- |
| medal | "You were awarded the medal: <name> (<requirement>)" |
| honour | "You were awarded the honor: <name>" |
| rank | "You ranked up to #<n> <rank name>" |
| stocks | "You bought 500x Yazoo shares at $51.92 each for a total of $25,960" and "You sold 500x Yazoo shares at $51.92 each for a total of $25,934 after $26 in fees" |
| crimes | "You used 2 nerve successfully searching the trash gaining $35" and "Your search for cash skill level increased to 8" |
| attacks | "You used 25 energy attacking <name> and mugged them for $51 [view]" and "You used 25 energy attacking <name> and hospitalized them [view]" |
| item market | "You listed 3x <item> on the item market for $199,800" and "You sold 3x <item> on the item market to <name> at $199,800 each for a total of $569,430 after $29,970 in fees" |
| points | "You used 50 points acquiring a Stock Ticker" and "You bought 50x points from <name> on the points market at $33,499 each for a total of $1,674,950" |

Every line names the resource it spent (energy, nerve, points, money), the amount, and the
outcome, in one sentence `[measured]`. That is the property a build must keep: one line per
action, self-contained, with its own figures.

## 5. Paging and volume

The list pages back through time under its relative headings `[measured]`. The page's full depth
was not walked; the API's own log window is described in `README.md` `[gap]`.

## 6. States

- **Populated**: the list above `[measured]`.
- **Filtered to one category or type**: the filter exists; the filtered view was not opened
  `[gap]`.
- **Empty**: not reachable on this account `[gap]`.
