# Hospital

Status: `measured` (1280) `wiki-only` for the revive numbers.

Self-contained. Everything needed to rebuild hospital is in this file.

## 1. What the system is

A timer that takes a player out of play. A player lands in hospital by being beaten in a
fight, by failing a crime, or by an overdose, and stays there for a fixed time. While in
hospital the player cannot attack, and several actions are closed to them. Hospital is the
cost side of combat and of drug use.

## 2. How a player gets there

- Being attacked and hospitalised `[measured: the hospital page's own tutorial text says
  people who get attacked or fail a crime may be sent here]`.
- Failing a crime `[measured: same sentence; wiki Nerve]`.
- An overdose, which is the most common reason on the page today: every visible row on the
  first page reads "Overdosed on Xanax", with times from 81 hours down `[measured]`.

## 3. The numbers that matter

- A revive costs the reviver 75 energy, reduced by 5 for every faction upgrade in the
  relevant branch `[wiki Hospital]`.
- Only a player at the top rank of the medical profession can revive others `[measured:
  the page's tutorial text]`.
- Medical items cut hospital time. Using one adds to a medical cooldown; past 6 hours of
  cooldown no more medical items can be used, and faction upgrades raise that cap to 9
  hours `[wiki Hospital]`.
- Education improves medical item effectiveness by up to 20 percent, and faction specials
  by another 30 percent `[wiki Hospital]`.
- A Neumune Tablet cuts 3 hours of hospital time and 3 hours of medical cooldown
  `[wiki Hospital]`.

## 4. What hospital blocks

- Attacking: the fight screen refuses with "You can't attack while in hospital" `[js]`.
- Buying and selling stocks: stocks cannot be traded while in hospital `[wiki Stock
  Market]`.
- Blood withdrawal and some boosters `[wiki Hospital, wiki Jail]`.
- The full list of blocked pages is a gap: our build has its own list, which is our
  decision and not evidence of Torn's.

## 5. Rift City notes

Our build has the hospital gate with two sentences and a list of blocked areas, chosen by
us. This file records the parts that are Torn's: the causes, the revive energy cost, the
medical cooldown and its caps, and the two actions that are certainly blocked. The rest of
the blocked list must be measured, not assumed.

## 6. Open questions

- The full list of pages and actions Torn blocks while in hospital.
- How the hospital time is calculated for each cause.
- Whether a player can be attacked while in hospital, or only revived.

All three are lines in `gaps.md`.
