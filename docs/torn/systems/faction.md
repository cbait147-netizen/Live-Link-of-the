# Faction

Status: `api` (global tables) `wiki-only` (rules). The faction pages are gated behind
membership and have NOT been opened. Nothing here describes their layout. Every wiki line is
marked so it can be confirmed when the account joins a faction.

Self-contained.

## 1. What the system is

A group of players under one name and banner, with a shared armory, shared respect, a map of
territory they hold, organised crimes they run together, and ranked wars against other
factions. Faction is the endgame layer above combat: respect comes from attacks, attacks
come from battle stats, and the territory map pays the faction a daily income.

## 2. The rules

- Respect is gained and lost through attacks on other players, scaled by the modifiers on
  the attack record: fair fight, war, retaliation, group, overseas, chain, warlord
  `[api user/attacks, wiki Faction]`.
- Chains: consecutive attacks build a chain, which the faction tracks as a group effort
  `[wiki Faction]`.
- Raids: a faction can raid another, and the raid report is its own record
  `[wiki Faction, api torn/raidreport]`.
- Territory: the map is divided into sectors and blocks; holding blocks pays respect and
  income daily, and a racket block pays an extra daily resource `[wiki Territory]`.
- Ranked wars: scheduled wars between factions with their own report `[wiki Faction]`.
- Upgrades: the faction spends its respect on branches, including Toleration, Steadfast,
  Aggression, Excursion, Fortitude, Voracity, Criminality and Suppression `[wiki Faction]`.
- The armory lets members share items and points `[wiki Faction]`.
- Organised crimes are planned by the faction, need a set number of members and a planning
  time, and pay out on completion `[wiki Organized Crime, api torn/organisedcrimes]`.

## 3. The territory map, from the API

`torn/territory` returns 250 territory entries `[api, 20 Dec 2026]`. Each entry carries: an
id, a sector, a size, a density, a slot count, a respect value, coordinates, and the ids of
its neighbouring blocks. Measured first entry: id BAA, sector 6, size 3, density 1, 11
slots, 28 respect, at 502.67 by 297.33, neighbours PUB, QUB, RUB, MUB, TCG `[api]`.

`torn/organisedcrimes` returns 8 organised crime definitions `[api]`.

## 4. Where the wiki and the API could disagree

- **Respect per block.** The API gives a respect value per block; the wiki describes the
  income rule in prose. Where they differ, I would trust the API's number and the wiki's
  rule for how it is paid, and record the conflict at that point rather than choosing.
- **Nothing else conflicts today**, because the wiki is the only source for the war and
  upgrade rules and the API is the only source for the map.

## 5. Rift City notes

Our build has factions, respect, territory and organised crime. What this file adds: the
250-block map with its fields, the eight organised crimes, and the eight upgrade branches by
name. What it cannot add yet: how any faction screen looks, because the account is in no
faction.

Faction is step 16 in the build order: it needs combat for respect and members for anything
else.

## 6. Open questions

- The respect formula, including how each modifier scales it.
- The faction page layouts: home, armory, OC panel, territory, upgrades, ranked wars.
- The minimum level to join a faction.

All three are lines in `gaps.md`.
