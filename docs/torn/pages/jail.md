# Page: Jail

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Sidebar item: Jail. Address: `/jailview.php` `[measured]`.

## 2. Page header and text

A heading reading Jail on the left, with City and Tutorial controls on the right
`[measured]`.

The tutorial block explains that people caught doing crimes are jailed here, that busting
someone of a high level or with a lot of time left risks being jailed yourself, that
busting too many in a row is noticed by the guards, and that a busted player may thank you
with a gift `[measured]`.

## 3. The list

- A count line: "95 People are in Jail" `[measured]`.
- Pagination across 2 pages `[measured]`.
- One row per inmate: the player's name, the time remaining in the form 37h 56m, their
  level, the reason, and two actions: BUY and BUST `[measured]`.

Measured reasons: "Aggravated robbery and assault", "Assassination of a public official",
"Discharging a firearm in a public place", "Armed robbery and hostage taking"
`[measured]`.

## 4. Controls

- **BUST**: try to free the inmate, at the nerve cost in `docs/torn/systems/jail.md`
  `[measured, wiki]`.
- **BUY**: pay the buy-out price, which the system file gives as a formula
  `[measured, wiki]`.

## 5. States

- **Bust failed and caught**: the player lands in jail, which is the risk the tutorial
  warns about `[measured text, gap for the exact message]`.
- **Insufficient nerve or cash**: a refusal on the action `[gap]`.

## 6. What the build must reproduce

The count, the row with name, time, level, reason and the two actions, and the pagination.
The numbers behind them are in `docs/torn/systems/jail.md`.
