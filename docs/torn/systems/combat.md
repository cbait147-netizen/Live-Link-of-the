# Combat

Status: `api` `js-read` `measured` (1280, read-only attack screen) `wiki-only` for XP rates.

Self-contained. Everything needed to rebuild combat is in this file.

## 1. What the system is

Player against player. An attack opens a turn-based fight between two players: each side
has a health bar, a set of weapon slots and battle stats, and each turn resolves one
action. The fight ends when one side is hospitalised, when the attacker leaves, or when it
times out. Combat is the other half of the money and experience loop, next to crimes: it
pays mugs, it pays respect, and it is the only way to hurt another player.

## 2. The measured outcome set

From the account's own 30 attacks on 20 Dec 2026 `[api user/attacks]`, the result field
takes these values, with how often each appeared:

| result | meaning | seen |
| --- | --- | --- |
| Mugged | attacker won and took cash | 12 |
| Attacked | attacker attacked without mugging | 10 |
| Lost | the attacker lost the fight | 3 |
| Timeout | the fight ran out of turns or time | 3 |
| Hospitalized | the defender was sent to hospital | 1 |
| Assist | a group attack where the attacker assisted the kill | 1 |

Each attack record also carries: attacker and defender with level and faction, respect
gained and lost, the chain counter, whether it was interrupted, stealthed, a raid, a
ranked war or a territory war, and a modifiers block with fair_fight, war, retaliation,
group, overseas, chain and warlord multipliers `[api]`.

## 3. The rules

- An attack costs 25 energy. Measured on the account on 20 Dec 2026 by the play agent:
  energy read 75 of 100 at 06:18:36, three attacks were fought through START FIGHT to a
  win, and energy read 0 of 100 at 06:21:06. That is 75 energy across three attacks inside
  a window with no energy tick, so 25 each. The fight screen states the cost nowhere, so
  the method that established it is this before-and-after reading, and it is not an open
  question any more. Do not confuse the 25 with the fight screen's own turn counter, which
  counts turns in a round, not energy `[measured]`.
- An attack cannot be started while the attacker is in hospital: the client refuses with
  "You can't attack while in hospital" `[js]`.
- A player in hospital cannot be attacked: the screen states "THIS PERSON IS CURRENTLY IN
  HOSPITAL AND CANNOT BE ATTACKED" `[measured]`.
- A lost fight sends the loser to hospital. The hospital timer is in the hospital system
  file when it exists; until then the wiki's hospital page is the source `[wiki Hospital]`.
- XP from fighting differs by action: attacking and leaving gives full XP, mugging 55 to
  60 percent of it, hospitalising 40 percent `[wiki Level]`.
- Respect is gained and lost per attack, scaled by the modifiers block `[api]`.
- Chains: consecutive attacks build a chain counter on the attack record `[api]`.
- Group attacks: more than one attacker on the same target, which produces an Assist
  result for the helper `[api, js: Group attack]`.

## 4. The four weapon slots

Each combatant has four slots, in this order: Primary, Secondary, Melee, Temporary
`[measured]`. Each slot shows the equipped item's image, its damage, its accuracy, and its
ammo state; a slot with nothing equipped shows the slot name and an empty frame
`[measured]`. A slot whose weapon the player cannot use states "This weapon is not
available" `[js]`.

Ammunition is per weapon: a slot shows the loaded rounds and the spare count, and a weapon
with none says "No ammo" `[measured]`.

## 5. Ammunition

21 ammo types, each with a price and five variants `[api torn/itemammo]`. The variants are
Standard, Hollow Point, Piercing, Tracer and Incendiary.

| ammo | price | variants |
| --- | --- | --- |
| ammo | price | variants |
| --- | --- | --- |
| 9mm Parabellum Round | 9 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| 12 Gauge Cartridge | 35 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| 5.7mm High Vel. Round | 22 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| 7.62mm Rifle Round | 12 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| 5.56mm Rifle Round | 18 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| 5.45mm Rifle Round | 13 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| .45 ACP Round | 17 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| .25 ACP Round | 26 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| .380 ACP Round | 15 | Standard, Hollow Point, Piercing, Tracer, Incendiary |
| .44 Special Round | 37 | Standard, Hollow Point |
| 40mm Grenade | 1000 | Standard |
| RPG | 3000 | Standard, Piercing, Incendiary |
| Warhead | 14800 | Standard, Piercing, Incendiary |
| Liter of Fuel | 66 | Standard |
| Flare | 100 | Standard |
| Taser Cartridge | 45 | Standard |
| Bolt | 84 | Standard |
| Dart | 7 | Standard |
| Snow Ball | 2 | Standard |
| Egg | 2 | Standard |
| Stone | 1 | Standard |

## 6. Weapon mods

30 mods, each with its effect and the weapon types it fits `[api torn/itemmods]`.

| mod | effect | fits |
| --- | --- | --- |
| mod | effect | fits |
| --- | --- | --- |
| Reflex Sight | +1.00 Accuracy | Machine gun, Pistol, Rifle, SMG |
| Holographic Sight | +1.25 Accuracy | Machine gun, Pistol, Rifle, SMG |
| ACOG Sight | +1.50 Accuracy | Machine gun, Pistol, Rifle, SMG |
| Thermal Sight | +1.75 Accuracy | Machine gun, Pistol, Rifle, SMG |
| 1mW Laser | +2% critical hit rate | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| 5mW Laser | +3% critical hit rate | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| 30mW Laser | +4% critical hit rate | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| 100mW Laser | +5% critical hit rate | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| Small Suppressor | +3 stealth, -5% damage | Pistol, Rifle, SMG |
| Standard Suppressor | +4 stealth, -5% damage | Pistol, Rifle, SMG |
| Large Suppressor | +5 stealth, -5% damage | Pistol, Rifle, SMG |
| Extended Mags | +20% ammo per mag | Machine gun, Pistol, Rifle, SMG |
| High Capacity Mags | +30% ammo per mag | Machine gun, Pistol, Rifle, SMG |
| Extra Magazine | +1 extra magazine | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| Extra Magazines x2 | +2 extra magazines | Heavy artillery, Machine gun, Pistol, Rifle, Shotgun, SMG, Mechanical |
| Bipod | +1.75 Accuracy -30% Dexterity | Heavy artillery, Machine gun, Rifle |
| Tripod | +2.00 Accuracy -30% Dexterity | Heavy artillery, Machine gun, Rifle |
| Adjustable Trigger | +5.00 Accuracy on first turn | Machine gun, Pistol, Rifle, Shotgun, SMG |
| Hair Trigger | +7.50 Accuracy on first turn | Machine gun, Pistol, Rifle, Shotgun, SMG |
| Custom Grip | +0.75 Accuracy | Machine gun, Pistol, Rifle, Shotgun, SMG |
| Skeet Choke | +6% damage | Shotgun |
| Improved Choke | +8% damage | Shotgun |
| Full Choke | +10% damage | Shotgun |
| Recoil Pad | +25% ammo conservation | Machine gun, Rifle, Shotgun |
| Standard Brake | +1.00 Accuracy -3 stealth | Machine gun, Pistol, Rifle, SMG |
| Heavy Duty Brake | +1.25 Accuracy -3 stealth | Machine gun, Pistol, Rifle, SMG |
| Tactical Brake | +1.50 Accuracy -3 stealth | Machine gun, Pistol, Rifle, SMG |
| Small Light | -3.00 Opp Acc -2 Opp stealth | Pistol, Rifle, Shotgun, SMG, Mechanical |
| Precision Light | -4.00 Opp Acc -2.5 Opp stealth | Pistol, Rifle, Shotgun, SMG, Mechanical |
| Tactical Illuminator | -5.00 Opp Acc -3 Opp stealth | Pistol, Rifle, Shotgun, SMG, Mechanical |

## 7. The fight screen's own mechanics

- The screen polls for state while a fight runs; it has separate error paths for the
  initial load, the fight start, the attack request, the poll, the fight end and the
  background update, each with its own message `[js]`.
- There is a queue: joining a group attack shows "YOU ARE IN THE QUEUE" and "Preparing to
  join attack..." `[js]`.
- The fight ends with "The fight is over" `[js]`.
- One finishing-hit effect list exists on the attack record, which the screen reads to
  play the killing animation `[api finishing_hit_effects, js: attacking-effects bundle]`.
- "Defender stats decreased" is a state the client can print, tied to a temporary
  debuff `[js]`.

## 8. Rift City notes

Our build has a fight screen with a painted body, weapon buttons, hit locations and a log,
which Mohamed asked to keep as reusable code. What this file adds: the six result values
as Torn names them, the modifiers block, the four slots with ammo state, the 21 ammo types
with their five variants, and the 30 mods with their effects.

Combat is step 10 in the build order: it needs the item stats (settled), the gym's battle
stats (settled) and the hospital timer.

## 9. Open questions

- The damage and accuracy formulas, which the client does not compute.
- How the respect formula uses the modifiers block.
- The exact turn limit that produces a Timeout. The screen carries a turn counter during a
  round; its maximum was not captured.
- Whether a mug can also hospitalise.

All five are lines in `gaps.md`.
