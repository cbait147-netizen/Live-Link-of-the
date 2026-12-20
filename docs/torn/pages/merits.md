# Page: Merits

Status: `measured` at 1280 on 20 Dec 2026, against the live account.

Self-contained.

## 1. Address and entry

- Address: `/page.php?sid=awards&tab=merits`, reached from the Awards page's three tabs
  `[measured]`.
- Sidebar shortcut: the [use] link beside Merits in the information panel `[measured]`.

## 2. Page header

Three tabs: HONORS, MEDALS, MERITS, with MERITS selected, and a Tutorial control
`[measured]`.

## 3. Top to bottom, as measured

1. A sentence naming the merits available and where they came from: "You have 5 merits to
   spend on anything you would like on the list below. You've earned these merits by
   attaining 4 medals and 5 honors." `[measured]`.
2. A sentence explaining that the enhancements are incremental and cost more each time, with
   the 1 then 2 then 3 example `[measured]`.
3. A line showing Available Merits 5 and Merits Used 4 `[measured]`.
4. The list: one row per merit with its name, its current level out of 10, its effect per
   level, and the upgrade control `[measured]`.

## 4. Controls

- **Upgrade**, on a merit row: spends merits to raise that merit one level `[measured as a
  control]`.
- **HONORS** and **MEDALS** tabs: the other two lists `[measured]`.
- **Tutorial**: toggles the tutorial text `[measured]`.

## 5. States

- **No merits available**: the upgrade control refuses `[gap]`.
- **Merit at 10 of 10**: the row shows a maximum `[gap]`.
- **Reset**: the reset control and its point cost `[measured as available, price from the
  system file]`.

## 6. What the build must reproduce

The three tabs, the earned-from line with its counts, the incremental-cost sentence, the
available and used counters, and the row of name, level out of ten and effect per level. The
27 merits and their effects are in `docs/torn/systems/merits.md`.
