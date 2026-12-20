# Page: Missions

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Sidebar item: Missions. Address: `/page.php?sid=missions` `[measured]`.
- Gate: level 2 for George's missions, level 5 for the rest `[wiki Level]`.

## 2. Page header

A heading reading Missions, with a City link on the right `[measured]`.

## 3. Top to bottom, as measured

1. A giver strip: one slot per mission giver. The first holds George with the number 5; the
   other seven read LOCKED `[measured]`.
2. The selected giver's panel: a speech, then a list of that giver's contracts. Measured list
   under George: Getting Started, Dummy Bashing, Exploring the City #1, Criminal Methods, Guns
   Ammo and Other Players, Exploring the City #2, Effective Stat Building, Exploring the City
   #3, Well On Your Way `[measured]`.
3. The selected contract's body, then its reward line: "The following will be credited upon
   successful completion of the contract: $500, 2 Mission credits" `[measured]`.
4. An ACCEPT MISSION control `[measured]`.
5. An Available Rewards panel: the credit balance, one explanatory sentence, then a card per
   reward with its picture, its cost in credits and its time left `[measured]`.

## 4. Controls

- **Giver slot**: switches to that giver `[measured]`.
- **Contract row**: selects the contract and fills the panel `[measured]`.
- **ACCEPT MISSION**: takes the contract `[measured]`.
- **BUY**, on a reward card: spends mission credits on that reward `[measured]`.
- **City**: leaves for the city page `[measured]`.

## 5. States

- **Locked giver**: the slot reads LOCKED `[measured]`.
- **No credits**: the reward cards refuse the purchase `[gap]`.
- **Reward expired**: a card whose time left reaches zero disappears `[gap]`.

## 6. What the build must reproduce

The giver strip with its locked slots, the contract list, the reward line, the accept action,
and the reward shop with its costs and countdowns. The rules are in
`docs/torn/systems/missions.md`.
