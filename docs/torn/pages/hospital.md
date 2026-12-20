# Page: Hospital

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Sidebar item: Hospital. Address: `/hospitalview.php` `[measured]`.

## 2. Page header and text

A heading reading Hospital on the left, with Everyone, City and Tutorial controls on the
right `[measured]`.

The tutorial block states: this is the hospital, people who get attacked or fail a crime
may be sent here to recover, and a player who reaches the top rank of the medical
profession earns the ability to revive people from hospital `[measured]`.

## 3. The list

- A count line: "6140 People are in Hospital" `[measured]`.
- Pagination across 123 pages `[measured]`.
- A table with four columns: Time, Level, Reason, Method `[measured]`.
- One row per inmate: the player's name, the time remaining in the form 81h 23m, their
  level, the reason they are there, and the Method column carrying the revive action
  `[measured]`.

Measured reasons on the first page are all "Overdosed on Xanax", with times from 81h 23m
down to 73h 54m `[measured]`.

## 4. States

- **Revivable**: the Method column offers the revive action `[measured: the column exists
  for that purpose; the account cannot revive, so the refused state was not measured]`.
- **Not revivable**: the revive action is absent or refused for a player who cannot revive
  `[gap]`.

## 5. What the build must reproduce

The count, the four-column table with its column meanings, the pagination, and the revive
action in the Method column. The numbers behind the timers are in
`docs/torn/systems/hospital.md`.
