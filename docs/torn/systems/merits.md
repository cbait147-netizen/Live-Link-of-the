# Merits, honours and medals

Status: `api` `measured` (1280) `wiki`.

Self-contained.

## 1. What the system is

The permanent upgrade layer. Honours and medals are awarded for achievements; each one
carries a merit, and merits are spent on 27 incremental upgrades that touch almost every
other system: nerve, life, crime gains, education length, bank interest, mug money, battle
stats and more.

## 2. The rules

- Merits are spent on upgrades that are incremental: the first level costs 1 merit, the next
  costs 2, then 3, and a full 10 levels cost 55 merits `[wiki Merits, measured on the page]`.
- A reset costs points, starting at 500 and rising by 250 each time to a cap of 5,000 per
  reset `[wiki Merits]`.
- Some upgrades give a flat amount per level and some a percentage per level, and the page
  states both `[measured]`.

## 3. The 27 merits, from the API

`torn/merits` returns every merit with its id, name and effect `[api, 20 Dec 2026]`. This is
the table to compare our own build against one for one.

| id | merit | effect |
| --- | --- | --- |
| id | merit | effect |
| --- | --- | --- |
| 1 | Nerve Bar | This upgrade will give you +1 extra nerve point on your maximum nerve. |
| 3 | Critical Hit Rate | This upgrade will give you an extra 0.5% chance at getting a critical hit during attacks. Critical hits are blows made on an opponent's head, throat or heart during an attack. |
| 4 | Awareness | This upgrade will increase the amount of items you can find in the city by 20%, however it will not necessarily increase their quality. |
| 5 | Masterful Looting | This upgrade will give you a 5% boost in money that you mug from opponents. Perfect for experienced muggers, looking for some extra cash. |
| 6 | Stealth | This upgrade will make you more likely to stay stealthed when beating an opponent by increasing your stealth level by +0.2. When you're stealthed, your name will be listed as 'Someone' so your enemy will not know who hit them. |
| 7 | Bank Interest | This upgrade will give you an increase of 5% to your investment bank interest. This upgrade will start working on your next investment. |
| 8 | Hospitalizing | This upgrade will increase the amount of time you hospitalize someone by 5%. Make sure they feel the burn with 50% extra hospital time when fully upgraded. |
| 9 | Brawn | This upgrade will give you a passive 3% bonus to your strength stat. This upgrade will not increase your actual viewable stat number, but you will notice the effects during attacks. |
| 10 | Sharpness | This upgrade will give you a passive 3% bonus to your speed stat. This upgrade will not increase your actual viewable stat number, but you will notice the effects during attacks. |
| 11 | Evasion | This upgrade will give you a passive 3% bonus to your dexterity stat. This upgrade will not increase your actual viewable stat number, but you will notice the effects during attacks. |
| 12 | Protection | This upgrade will give you a passive 3% bonus to your defense stat. This upgrade will not increase your actual viewable stat number, but you will notice the effects during attacks. |
| 13 | Life Points | This upgrade will increase your maximum life by 5%. This upgrade works great with your defense and might keep you going a little longer during attacks. |
| 14 | Crime XP | This upgrade will give you a passive boost of 3% (per upgrade) to your Crime XP resulting in increased success rates. |
| 15 | Education Length | This upgrade will decrease the amount of time you have to wait to complete an education course by 2%. This upgrade will start working on the next education course you start. |
| 16 | Heavy Artillery Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Heavy Artillery weapons include: Flamethrower, RPG Launcher, and Type 98 Anti Tank. |
| 17 | Machine Gun Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Machine Gun weapons include: M249 SAW, Rheinmetall MG 3, and Minigun. |
| 18 | Rifle Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Rifle weapons include: AK-47, Enfield SA-80, and ArmaLite M-15A4. |
| 19 | SMG Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. SMG weapons include: P90, MP5 Navy, and 9mm Uzi. |
| 20 | Shotgun Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Shotgun weapons include: Jackhammer, Mag 7, and Ithaca 37. |
| 21 | Pistol Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Pistol weapons include: Glock 17, Desert Eagle, and Flare Gun. |
| 22 | Club Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Clubbing weapons include: Baseball Bat, Frying Pan, and Axe (Melee weapons that usually just cause a heavy blow). |
| 23 | Piercing Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Piercing weapons include: Pen Knife and Dagger (Melee weapons that you stab with to pierce the skin). |
| 24 | Slashing Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Slashing weapons include: Samurai Sword and Scimitar (Swords and other weapons that you would slash with). |
| 25 | Mechanical Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Mechanical devices include: Chainsaw and Taser (Weapons with an electronic or engineered system). |
| 26 | Temporary Mastery | This upgrade will improve your proficiency with these weapons, increasing damage by 1% and accuracy by +0.2. Temporary weapons include: Grenade, Ninja Star, and Molotov Cocktail (Temporary weapons that cause damage). |
| 27 | Addiction Mitigation | This upgrade will reduce the negative effects that addiction causes by 2%. Addiction will have less of an impact on your battle stats, employee effectiveness, and education / gym access. |
| 28 | Employee Effectiveness | This upgrade will provide an additional +1 bonus to employee effectiveness, helping you to earn more money for the company you work for. |

## 4. The page, measured against the live account

The page states: "You have 5 merits to spend on anything you would like on the list below.
You've earned these merits by attaining 4 medals and 5 honors." It also states the
incremental rule in its own words and shows Available Merits 5 and Merits Used 4
`[measured]`.

The list then shows each merit as a name, a level out of 10, and its effect per level.
Measured rows include: Nerve Bar 2/10 for +1 maximum nerve, Critical Hit Rate 1/10 for +0.5
percent, Life Points 0/10 for +5 percent maximum life, Crime Progression 0/10 for +1 percent
crime experience and skill gain, Education Length 0/10 for -2 percent course length,
Awareness 0/10 for +20 percent item frequency, Bank Interest 0/10 for +5 percent, Masterful
Looting 0/10 for +5 percent mug money, Stealth 0/10 for +0.2, Hospitalizing 0/10 for +5
percent hospital time, Addiction Mitigation 0/10 for -2 percent addiction effects, Employee
Effectiveness 0/10 for +1, and Brawn, Protection, Sharpness and Evasion each 0/10 for a 3
percent passive bonus to strength, defense, speed and dexterity `[measured]`.

The API's per-player record agrees with the page: upgrades at id 1 level 2 and id 3 level 1,
5 available, 4 used, 4 medals and 5 honours `[api user/merits]`.

## 5. Honours and medals

- 532 honours `[api torn/honors]`, each with a name, a description of how it is earned, a
  type, a circulation count, how many players have it equipped, and a rarity word
  `[api]`.
- The honour types present in the data, by count: default 140, attacking 61, crimes 54,
  misc 38, competitions 33, gym 29, weapons 26, travel 21 `[api]`.
- 375 medals `[api torn/medals]`, each with a name, its requirement, a type and a rarity
  `[api]`.
- The account holds 5 honours and 4 medals `[api user/honors, user/medals]`.

## 6. Rift City notes

Our build carries 346 honours against Torn's 532, which is the largest single hole in the
reference and is recorded as a package-level gap. The 27-merit table is the list to check our
merit tree against, and the measured page gives the exact per-level effect wording for the
merits the account has touched.

Merits are step 20 in the build order: they are awarded by everything before them and spent
on things that already exist.

## 7. Open questions

- The full 532-honour set with each one's requirement text and merit value.
- Whether every honour grants exactly one merit.
- The medal set and its relation to honours.

All three are lines in `gaps.md`.
