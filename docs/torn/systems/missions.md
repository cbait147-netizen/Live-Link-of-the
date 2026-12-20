# Missions

Status: `measured` (1280) `api` `wiki`.

Self-contained.

## 1. What the system is

Contract work. A mission giver hands the player a contract with a target or a task, a
deadline and a reward. Completing contracts earns money, mission credits and honours, and
the credits buy items, ammunition and weapon attachments from the mission shop.

## 2. The rules

- Every player starts on Easy difficulty with each giver, and difficulty rises with standing.
  The five tiers are Easy, Medium, Hard, Very hard and Expert, and each tier raises the money
  and credit reward `[wiki Missions]`.
- Before a new tier unlocks, the giver offers a special contract that must be completed; after
  that, higher-tier contracts can appear `[wiki Missions]`.
- Duke offers one contract per day, at midnight, and a player can hold three available or
  in-progress contracts at a time, or five when working in a Logistics Management company of
  three stars or better `[wiki Missions]`.
- Some contracts require attacking other players, usually players inactive for seven days
  `[wiki Missions]`.
- Anonymous is the introductory giver: one mission, ten contracts, and it opens Duke
  `[wiki Missions]`.

## 3. What the page shows, measured

Header: Missions, with a City link `[measured]`.

A strip of givers: George in the first slot with the number 5, then seven slots reading
LOCKED `[measured]`.

George's panel: a tutorial speech, then the contract list, measured as Getting Started,
Dummy Bashing, Exploring the City #1, Criminal Methods, Guns Ammo and Other Players,
Exploring the City #2, Effective Stat Building, Exploring the City #3, Well On Your Way
`[measured]`.

The selected contract's text, then the reward line: "The following will be credited upon
successful completion of the contract: $500, 2 Mission credits", then an ACCEPT MISSION
control `[measured]`.

An Available Rewards panel: the player's credit balance ("You have 8 mission credits"), a
line explaining credits come from missions and contracts and buy special items, ammunition
and attachments, then the reward cards, each with a cost in credits and a time left.
Measured cards: 5 credits with 2 days left, 619 credits with 22 hours left, 93 credits with
7 days left for 500 rounds of .45 TR ammunition, 76 credits with 6 days left, 89 credits
with a time left `[measured]`.

## 4. The API

`user/missions` returns the player's credit balance, the givers list and the reward
catalogue with each reward's type, its details, its amount, its credit cost and its expiry
timestamp `[api]`. Measured on the account: 8 credits, no givers listed, and five rewards
including an Ithaca 37 shotgun at 5 credits, an Extended Mags upgrade at 619, 500 rounds of
.45 Tracer at 93 and a Diamond Bladed Knife at 76 `[api]`.

## 5. Rift City notes

Our build has missions. This file adds Torn's tier ladder with its special-contract gate, the
one-contract-a-day rule with the three-or-five active limit, and the measured page structure
with its credit shop.

Missions are step 19 in the build order: they need combat and items, and level 5 for anything
beyond George's.

## 6. Open questions

- The full contract list per giver and per tier, with each contract's reward.
- The mission credit price of each shop item over time, which appears to rotate.

Both are lines in `gaps.md`.
