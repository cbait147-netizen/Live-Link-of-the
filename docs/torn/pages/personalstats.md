# Page: Personal stats

Status: `measured` at 1280 on 20 Dec 2026. Self-contained.

## 1. Address and entry

- Sidebar item: Personal stats. Address: `/personalstats.php` `[measured]`.

## 2. Header

Three tabs: Log, Awards, Home `[measured]`.

## 3. The chart, as measured

A statistic selector showing the chosen statistic, measured as "Time played" with the player's
name and id beside it ("7abaleso [4591124]"), a "Clear all" control, a range selector
("1 month"), and an "Add another statistic" control `[measured]`.

The chart plots the statistic over the selected range with date labels along the bottom
(Nov 21 2026 through Dec 19 2026 in the measurement) and a value axis `[measured]`. Below the
chart, the same series is repeated as a table of time and value pairs, measured as
"02:00 4,450", "02:00 12,492", "02:00 34,988" `[measured]`.

## 4. Controls

- **Statistic selector**: picks the statistic to plot; more than one can be plotted at once,
  which is what "Add another statistic" adds `[measured]`.
- **Range selector**: measured at "1 month" `[measured]`.
- **Clear all**: removes the plotted series `[measured]`.

## 5. What the build must reproduce

A multi-series time chart per statistic, a range selector, and the paired table under the
chart `[measured]`. The full list of statistics the selector offers is `[gap]`.
