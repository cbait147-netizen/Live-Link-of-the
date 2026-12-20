# Page: Hall of Fame

Status: `measured` at 1280 on 20 Dec 2026. Self-contained.

## 1. Address and entry

- Sidebar item: Hall of Fame. Address: `/page.php?sid=hof` `[measured]`.

## 2. Header

A heading "Hall of Fame" with a "Monthly positions" control and a Tutorial control
`[measured]`.

## 3. What the page states about itself

The page says it compares your live position in 12 different statistics to your positions up
to 30 days ago, and that a rank may take up to five minutes to update after an action
`[measured]`. It then reports how many leaderboards you gained places in, measured as "You've
managed to gain places in 7 different leaderboards" `[measured]`.

## 4. The boards, as measured

LEVEL, OFFENSES, RANK, ATTACKS, DEFENDS, BUSTS, REVIVES, TRAVEL TIME, NETWORTH, BATTLE STATS,
WORK STATS, AWARDS, FACTION RANK, FACTION RESPECT `[measured]`.

The page names 12 statistics; the board labels above are the ones drawn on the page, and a
board with no activity carries an instruction instead of a rank, measured as "Defend against
people to increase", "Bust people out of jail to increase", "Revive people to increase",
"Travel abroad to increase", "War with a faction to increase", "Join a faction to increase"
`[measured]`. Which of the labels count among the 12 is `[gap]`.

## 5. A board's row

A rank, then a movement line, measured as "#980710 Up 1,106,213 places this month" and
"#405871 Up 632,860 places in 6 days" `[measured]`. So a board row is: current rank, a
direction, a number of places, and a window that is either a month or a number of days
`[measured]`.

## 6. What the build must reproduce

Rank plus movement per board, the "increase by doing X" empty state, the monthly comparison
window, and the up-to-five-minutes rank lag `[measured]`.
