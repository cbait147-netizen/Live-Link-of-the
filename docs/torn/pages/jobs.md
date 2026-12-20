# Page: Jobs

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Sidebar item: Job. Address: `/jobs.php` `[measured]`.

## 2. Page header

A heading reading Jobs, with a Quit Job control and a Tutorial control on the right
`[measured]`.

## 3. Top to bottom, as measured

1. A tutorial block: a job is one of the easiest ways to make money, jobs use working stats
   (manual labour, intelligence, endurance), raising those lets a player climb the ranks for
   more money and extra bonuses, and later a player may join or create a company
   `[measured]`.
2. A line describing the current employment and its daily reward: "You currently work in
   the Army. You receive $125 daily. You also get 3 manual labor, 1 intelligence, 2 endurance
   and 1 army point" `[measured]`.
3. A Job Information panel with four rows: Rank, Income, the job's points, and the player's
   three working stats. Measured: Private, $125, Army Points 9, Manual Labor 15,
   Intelligence 5, Endurance 10 `[measured]`.
4. A Rank and Benefits panel: one row per rank with the rank's name, its daily income, and
   the manual labour, intelligence and endurance it requires. Measured for Army: Private
   $125 with 2/2/2, Corporal $150 with 50/15/20, Sergeant $180 with 120/35/50, and so on to
   General at $2,500 with 10,000/2,000/4,000 `[measured]`.

## 4. Controls

- **Quit Job**: leaves the job `[measured as a control]`.
- **Tutorial**: toggles the tutorial text `[measured]`.
- Promotion and job-special actions live inside the job's own panels `[gap: not measured]`.

## 5. States

- **Employed**: the current job block and the rank table, as measured `[measured]`.
- **Unemployed**: the job centre listing instead `[gap]`.
- **Insufficient points to promote**: a refusal on the promote action `[gap]`.

## 6. What the build must reproduce

The current-job line with its exact numbers, the Job Information panel with its four rows,
and the rank table with income and the three requirements per rank. The numbers are in
`docs/torn/systems/jobs.md`.
