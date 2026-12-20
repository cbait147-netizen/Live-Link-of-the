# Page: Gym

Status: `measured` at 1280 on 20 Dec 2026, `js-read`.

Self-contained. Everything needed to rebuild this screen is in this file.

## 1. Address and entry

- Sidebar item: Gym.
- Address: `/gym.php` `[measured]`.
- The screen is a React app mounted on the PHP page, served from
  `torn.com/builds/gym/*.js` `[measured, js]`.

## 2. Page header

A heading reading Gym on the left. On the right, two controls: a link reading City that
goes to `/city.php`, and a Tutorial button that toggles the tutorial panel `[measured]`.

## 3. Top to bottom, as measured

1. The heading row described above, followed by a divider.
2. A tutorial title bar reading "Gym Tutorial" when the tutorial is on `[measured]`.
3. A notification banner. Measured text: "Welcome to Average Joes! You walk into the gym
   and begin browsing the exercises available. You have 10/100 energy available to use."
   It carries the gym's logo on the right `[measured]`.
4. A one-line prompt: "What would you like to train today?" `[measured]`.
5. Four stat blocks, one per stat, in this order: Strength, Defense, Speed, Dexterity.
   Each block holds a stat icon and name on the left, the player's current value on the
   right, the stat's description, the line "5 energy per train" (or 10 for the heavier
   gyms), an amount stepper, and a TRAIN button `[measured]`. Measured values on the
   account: Strength 65.45, Defense 11.97, Speed 11.30, Dexterity 11.06, each with
   "5 energy per train" `[measured]`. The stepper showed 1 on Strength, which the player
   could only afford once, and 5 on the other three, so its default follows what the
   player can afford `[measured]`.
6. A grid of gym tiles, one per gym in progression order, four to a row at 1280. The gym
   the player is in is highlighted with a coloured border and its own logo. The next gym
   in the ladder shows the player's gym experience as a percentage on its tile, measured
   as 8 percent on Beach Bods. Every gym beyond that is a grey padlock tile `[measured]`.

## 4. Controls

- **TRAIN**, once per stat block. It trains the chosen stat once, or as many times as the
  amount stepper is set to `[measured, js]`.
- **Amount stepper**, a small control with left and right arrows around a number, which
  sets how many trains one action performs. It defaults to what the player can afford,
  and the last amount is remembered in a `gymTrains` cookie `[measured, js]`.
- **Gym tiles**, which switch the view to a gym the player has unlocked, and which carry
  the next gym's progress percentage `[measured]`.
- **BUY MEMBERSHIP**, for a gym the player has the experience for. It asks "Are you sure
  you would like to buy this membership?" before buying. **ACTIVATE MEMBERSHIP** is the
  variant for the gym the player already qualifies for `[js]`.
- **Tutorial**, which toggles the tutorial panel `[measured]`.
- **City**, which leaves for the city page `[measured]`.

## 5. States

- **Locked gym**: a gym the player has not reached shows locked, with a distinct
  locked-purchased state for the next one `[js]`.
- **Unavailable**: a gym that cannot be used replaces its energy line with "Unavailable"
  `[js]`.
- **In jail**: the gym list switches to the jail's own gym `[js]`.
- **Result**: after a train, the server's message is printed in the result area
  `[js: trainInfo.message]`.

## 6. What the client JavaScript does that the DOM does not show

- Training posts to `gym.php?step=train` and the response carries a success flag and a
  message `[js]`.
- The gym preview can be disabled by a flag, and there is a gym preview state the page
  carries separately from the active gym `[js: DISABLE_GYM_PREVIEW]`.
- The amount stepper's state is kept between visits through the `gymTrains` cookie `[js]`.
- The energy cost shown per stat comes from the active gym object, not from a constant
  `[js]`.

## 7. What the build must reproduce

The four stat blocks with their descriptions and their energy line, the TRAIN action with
an amount stepper, the gym experience percentage, the membership purchase with its
confirmation, and the three states (locked, unavailable, in jail). The numbers behind all
of it are in `docs/torn/systems/gym.md`.
