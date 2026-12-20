# Page: Attack

Status: `measured` at 1280 on 20 Dec 2026, read-only against a target already in hospital.
`js-read`.

Self-contained. Everything needed to rebuild the fight screen is in this file.

## 1. Address and entry

- Address: `/page.php?sid=attack&user2ID=<id>` `[measured]`. The old loader URL
  (`loader.php?sid=attack`) answers "This endpoint is no longer available" and must not be
  used `[measured]`.
- Reached from another player's profile, and from any attack link on a list or a forum.
- A React app served from `torn.com/builds/attack/*.js`, with a second bundle for the hit
  animations at `torn.com/builds/attacking-effects/*.js` `[measured, js]`.

## 2. Page header

A heading reading Attacking on the left, and a link with a back arrow reading Back to
profile on the right `[measured]`.

## 3. The two combatant panels

Two panels side by side, the attacker on the left and the defender on the right
`[measured]`.

Each panel, top to bottom:

1. A header strip with the player's name on the left, then three counters, each an icon and
   a number: hits, damage, and health as "current / maximum", and a health bar under the
   name `[measured]`. Measured: attacker 7abaleso, hits 0, damage 0, health 150 / 150;
   defender gubnajohn, hits 0, damage 0, health 31 / 100.
2. A body area: a painted human figure showing the hit locations, with a vertical slider on
   its left `[measured]`.
3. A column of four weapon slot cards on the right of the figure: Primary, Secondary,
   Melee, Temporary, each with the weapon's picture, its damage, its accuracy, and its ammo
   state `[measured]`. Measured attacker slots: Primary 39.95 damage with 20/20 loaded and
   2 spare, accuracy 44.40; Secondary 14.38, "No ammo", 56.36; Melee 19.95, 56.51;
   Temporary empty `[measured]`.
4. A bonus strip under the figure: five cells reading + 0% for STRENGTH, SPEED, DEXTERITY,
   DEFENSE and DAMAGE `[measured]`.

The defender's panel hides what the attacker should not see: each weapon slot reads
"Unknown" instead of a weapon `[measured]`.

## 4. Below the panels

- A log table with two columns, Action and Time, filled row by row as the fight runs
  `[measured, js]`.
- A stats panel headed with the attack type, measured as "Solo attack" with a count, and a
  participants list underneath `[measured]`.
- A debug line printing turn time and total time `[measured]`.

## 5. Controls

- **Weapon slots**: selecting a slot chooses the weapon for the next attack `[measured,
  js]`.
- **Start fight**: begins the fight `[js]`.
- **Attack with <weapon>**: the per-turn attack action `[js]`.
- **Back to profile**: leaves without fighting `[measured]`.
- **Group attack**: the join-a-group path, with a queue `[js]`.

## 6. States

- **Target in hospital**: a pale overlay across the defender's panel reading "THIS PERSON
  IS CURRENTLY IN HOSPITAL AND CANNOT BE ATTACKED" `[measured]`.
- **In the queue**: "YOU ARE IN THE QUEUE" and "Preparing to join attack..." `[js]`.
- **Fight over**: "The fight is over" `[js]`.
- **Cannot attack**: "You can't attack while in hospital" `[js]`.
- **Weapon unavailable**: "This weapon is not available" `[js]`.
- **Missing ammo or funds**: "You don't have " and "They don't have " prefixes `[js]`.
- **Errors**: separate messages for the initial load, fight start, attack request, poll,
  fight end and background update, plus "Too many requests" `[js]`.

## 7. What the client JavaScript does that the DOM does not show

- The fight is polled: the client asks for state repeatedly while a fight runs, and each
  request type has its own error message `[js]`.
- Finishing-hit effects come from the attack record's finishing_hit_effects list and are
  played by the separate attacking-effects bundle `[api, js]`.
- The log's Time column is the time within the fight, not the wall clock `[measured: the
  log fills one row per action]`.
- A temporary debuff on the defender can print "Defender stats decreased" `[js]`.

## 8. What the build must reproduce

The two-panel layout with the body figure and the four weapon slots per side, the three
counters and health bar per side, the bonus strip, the Action and Time log, the attack-type
stats panel, and every state in section 6. The numbers behind the slots are in
`docs/torn/systems/combat.md`.
