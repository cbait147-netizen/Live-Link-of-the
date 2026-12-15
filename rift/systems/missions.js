/* M16 - systems/missions.js
 *
 * The mission agents, standing, the five difficulties, and the credits the
 * rewards are bought with.
 *
 * Owns:  AGENTS, DIFFICULTIES, CONTRACTS, BASE_PAY, CREDITS_FOR, MONEY_FOR,
 *        REWARD_SLOTS, REWARD_CATALOG, standingOf, difficultyOf, accept,
 *        complete, decline, refreshRewards, buyReward, and the "accept",
 *        "completeMission", "decline" and "buyReward" actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.missions.
 *
 * Torn numbers, with the page they came from:
 *   - The agents: George, Anonymous, Duke, Amanda, and the other agents.
 *   - Standing rises with a completed contract and falls with a failed or a
 *     declined one, and a decline costs less than a failure.
 *   - Five difficulties: Easy, Medium, Hard, Very hard, Expert. Everyone starts
 *     at Easy, and each new level is unlocked by a special contract: Three-Peat
 *     opens Medium, Hobgoblin opens Hard, Cut Them Down to Size opens Very hard
 *     and Bring It! opens Expert. A lower difficulty can still be offered after
 *     a higher one is unlocked.
 *   - Up to three contracts can be held at once, or five in a Logistics
 *     Management company of 3 stars or more.
 *   - A completed contract can be left with its reward unclaimed indefinitely.
 *   - Six rewards are on offer at a time; buying one replaces it, and every
 *     unpurchased reward is replaced every 7 days.
 *   Source: https://wiki.torn.com/wiki/Missions
 *           https://wiki.torn.com/wiki/List_of_Duke_Missions
 *           https://wiki.torn.com/wiki/Mission_shop
 *
 * Ours, not Torn's: the standing numbers, the middle multipliers for Medium,
 * Hard and Very hard, the base reward of a contract whose figure the list page
 * does not print, and the price of a reward whose row prints no number. The
 * pages publish the shape of the system, not those figures.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Duke's contract list, imported whole from
     https://wiki.torn.com/wiki/List_of_Duke_Missions, which prints one section
     per contract with an Objective line and sometimes a Note. Every contract
     below is one of those sections, verbatim.

     The list page publishes 88 contracts. The old Mission page still says 67;
     the list is the fuller page and is what is imported here. The list page
     prints the base credit and cash reward for 35 of them, in the table further
     down; the rest carry no figure and take ours.

     Rules the Mission page does publish, and this file keeps:
       - Duke offers one contract per day, at midnight.
       - Up to three contracts can be available or in progress at once, and that
         can be five when working in a Logistics Management company.
       - Anonymous's single mission is an introduction to Duke that needs 10
         completed contracts, and Anonymous unlocks at level 5.
       - Amanda is not released yet. */
  var CONTRACTS = [
    { id: 'show_some_muscle', name: 'Show Some Muscle', objective: 'Attack 1 Named Player', note: 'No need to defeat the target, just attack.' },
    { id: 'battering_ram', name: 'Battering Ram', objective: 'Attack 1 Named Player 3 times', note: 'No need to defeat the target, just attack.' },
    { id: 'new_kid_on_the_block', name: 'New Kid on the Block', objective: 'Defeat ANY 5 players', note: 'You need to defeat the target.' },
    { id: 'against_the_odds', name: 'Against the Odds', objective: 'Defeat 2 Named Players', note: 'Can use any weapon to defeat the named targets.' },
    { id: 'a_good_day_to_get_hard', name: 'A Good Day to Get Hard', objective: 'Achieve a kill streak of 10', note: 'Buying 10 defends works just as well as doing the attacks yourself. If you lose or are killed, you have to start over. See Kill streak' },
    { id: 'a_kimpossible_task', name: 'A Kimpossible Task', objective: 'Defeat 1 Named Player using only melee and temporary weapons', note: 'Guns don\'t have to be unequipped. DO NOT USE primary or secondary weapons.' },
    { id: 'an_honorary_degree', name: 'An Honorary Degree', objective: 'Defeat 1 Named Player without using any guns', note: 'Guns can stay equipped. Using a gun that does more than 0 damage will fail this mission! [1] Be aware: Flamethrower is also a gun and will fail this mission. But Blowgun, Crossbow and Harpoon can be used, since they are not a guns, they are Piercing weapons.' },
    { id: 'a_problem_at_the_tracks', name: 'A Problem at the Tracks', objective: 'Defeat 3 Named Players using only fist or melee weapons', note: 'You don\'t have to unequip your guns, but you can only attack with melee weapons, fists, kick, and non-damaging temporary weapons. You cannot soften the target attack earlier with a gun, it will fail the mission.' },
    { id: 'army_of_one', name: 'Army of One', objective: 'Attack 1 Named Player 3 times as normal, with mask and then with different mask', note: 'Duke sends you 2 random masks to wear. Make sure one of the attacks has neither of the sent masks on. There is no need to defeat the target for the mission to succeed.' },
    { id: 'a_thor_loser', name: 'A Thor Loser', objective: 'Use Duke\'s Hammer to hit (up to) 14 different body parts during attacks', note: 'Body Parts = Head, Throat, Chest, Heart, Stomach, Groin, Right and Left Arms, Right and Left Hands, Right and Left Legs, Right and Left Feet. Best to do when attacking NPC\'s(see looting), where you are able to do 25 hits in one attack.' },
    { id: 'bakeout_breakout', name: 'Bakeout Breakout', objective: 'Buy a Fruitcake, use Cake Frosting & Lock Picking Kit from inventory sent by Duke, then send Special Fruitcake to any player in Jail. Player now has random chance to instantly escape from jail.', note: 'Special Fruitcake is non tradeable, non sellable. A good way to do this is to have the Jail open in one tab and Items in another. Send special fruitcake to the person with the highest # of hours in jail, who is not likely to be busted or bailed any time soon.' },
    { id: 'bare_knuckle', name: 'Bare Knuckle', objective: 'Defeat 1 Named Player with NO weapons or armour equipped', note: 'Unequip all armour/weapons and fight only with fists or kicks. Debuffing utility temporary weapons are allowed. For example: Flash Grenade, Tear Gas and others. Being boosted by Needles from previous fight does not fail the mission.' },
    { id: 'batshit_crazy', name: 'Batshit Crazy', objective: 'Inflict damage between 1/2 to 6 times our max life using Duke\'s bat at different tiers of mission difficulty.', note: 'Duke sends you the bat Penelope, which you have to use to do damage. Please note: the counted damage is capped to whatever your target\'s current HP is. So say if you hit a Level 1 target with 100 HP for 17k damage, it only counts the 100 towards this mission, as technically one only took 100 HP from the user. This is an intended behaviour.' },
    { id: 'big_tub_of_muscle', name: 'Big Tub of Muscle', objective: 'Defeat 1 Named Player despite their gargantuan strength', note: 'If you have boosters(Needle) usage capability, Serotonin may help. Stacking boosters by attacking easy targets with different temporary boosters consecutively will really help, but may be overkill in terms of cost.' },
    { id: 'birthday_surprise', name: 'Birthday Surprise', objective: 'Obtain afro comb/edvd/laptop, place in empty box, use any Wrapping Paper on Parcel and send to Duke. Item may vary.', note: 'Cash prize is usually the average market price of the item. Empty Box and Wrapping Paper can be purchased from the Post Office or found from Item Market, if you have not bought your daily 100 item maximum.' },
    { id: 'bonnie_clyde', name: 'Bonnie & Clyde', objective: 'Defeat 1 Named Player and their SPOUSE (2 total)', note: 'Can use any weapon to defeat the named targets.' },
    { id: 'bountiful', name: 'Bountiful', objective: 'Claim 2, 3, or 5 bounties', note: 'Bounties are in Newspaper > Bounties tab. To claim a bounty, hospitalize target after defeating.' },
    { id: 'bounty_on_the_mutiny', name: 'Bounty on the Mutiny', objective: 'Bounty Named Player and wait for bounty to be fulfilled', note: 'Cash prize is still calculated based on old bounty system. Cannot claim your own.' },
    { id: 'bring_it', name: 'Bring It!', objective: 'Defeat Duke within 7 days of activating this mission.', note: 'Requirement to Unlock Expert Missions. Jump in when he gets looted 5-6 times a day, do not have to land finishing hit. You need to accept the mission before the group attack against Duke begins (not your attack, but the group attack as a whole).' },
    { id: 'candy_from_babies', name: 'Candy from Babies', objective: 'Collect $150k or $250k in bounties', note: 'Bounties are in Newspaper > Bounties tab. To claim a bounty, hospitalize target after defeating.' },
    { id: 'charity_work', name: 'Charity Work', objective: 'Mug 2 Named Players', note: 'Must be a successful mug. If target was recently mugged, I suggest sending $1,000 to the target, then mugging.' },
    { id: 'cracking_up', name: 'Cracking Up', objective: 'Defeat and interrogate a named player to find the code for Duke\'s Safe 1. Accept the mission. Duke sends you the Duke\'s Safe (a Supply Pack item). 2. Attack and defeat the named target, then use the interrogate option and choose to reveal the code. Interrogation is not guaranteed (community-reported around 40% per attempt), so you may need to defeat and interrogate the same target up to 5 times before they give up the combination. 3. Use the Duke\'s Safe from your inventory and enter the combination to open it. The contents vary; 4. Send that item to Duke from your Items page (open the item, choose Send, send it to Duke) to complete the mission.', note: 'Can take 5 times to get target to talk. Contents of the safe will vary. The Loan Shark is not the place to visit to complete or hand in a Duke mission. Sending the item to Duke from your inventory completes the mission.' },
    { id: 'critical_education', name: 'Critical Education', objective: 'Achieve 8 critical hits', note: 'A critical hit mod Laser can help with this.' },
    { id: 'cut_them_down_to_size', name: 'Cut Them Down to Size', objective: 'Defeat ANY Player your level or higher Requirement to Unlock Very Hard Missions', note: 'A friend can help by unequipping, dropping to 1 hp and/or turning all defending actions to 0%.' },
    { id: 'dirty_little_secret', name: 'Dirty Little Secret', objective: 'Put a bounty on 1 Named Player, wait for it to be claimed, attack the person who claimed the bounty', note: 'Cash prize is still calculated based on old bounty system. If the claimer is anonymous, their ID # still shows up in the mission screen. I usually just put a 100K bounty, so I can pocket most of the prize.' },
    { id: 'double_jeopardy', name: 'Double Jeopardy', objective: 'Put a bounty on ANY Player, then defeat them.', note: 'You cannot claim your own bounties, so may as well just put the bounty, then leave or mug.' },
    { id: 'drug_problem', name: 'Drug Problem', objective: 'Defeat 4-7 Named Players', note: 'Can use any weapon to defeat the named targets.' },
    { id: 'emotional_debt', name: 'Emotional Debt', objective: 'Hit 1 Named Player with tear gas or pepper spray', note: 'Equip a Tear Gas or Pepper Spray. Please note that Hazmat Suit and Delta Gas Mask blocks tear gas. If the temporary weapon misses, it still counts for this mission. Following helmets block pepper spray completely: Delta Gas Mask, EOD Helmet, Hazmat Suit, Marauder Face Mask, Motorcycle Helmet, Riot Helmet, Vanguard Respirator, Welding Helmet.' },
    { id: 'estranged', name: 'Estranged', objective: 'Injure one of 1 Named Player\'s legs', note: 'I use a pillow and smoke grenade. Feet count as legs.' },
    { id: 'family_ties', name: 'Family Ties', objective: 'Hospitalize 1 Named Player 3 times', note: 'If the target can be revived, this mission will be much faster.' },
    { id: 'fireworks', name: 'Fireworks', objective: 'Expend 250, 500, 750, 1250 rounds of ammunition', note: 'Use a gun that fires a lot of ammo such as Minigun, M249 SAW, or Rheinmetall MG 3 and chain or participate in NPC attacks on Duke, Jimmy or Leslie.' },
    { id: 'forgotten_bills', name: 'Forgotten Bills', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'get_things_jumping', name: 'Get Things Jumping', objective: 'Cause 2k, 8k, 10k, 40k, 50k dmg, receive 1k, 4k, 5k, 20k, 25k', note: 'The counted damage is capped to whatever your target\'s current HP is. So say if you hit a Level 1 target with 100 HP for 17k damage, it only counts the 100 towards this mission, as technically one only took 100 HP from the user. This is an intended behaviour.' },
    { id: 'frenzy', name: 'Frenzy', objective: 'Defeat ANY 5, 7, 11, 11, or 15 players', note: 'Can use any weapon to defeat your targets. Could claim bounties or mug people for this one. Objective: Cause 2k, 8k, 10k, 40k, 50k dmg, receive 1k, 4k, 5k, 20k, 25k Note: The counted damage is capped to whatever your target\'s current HP is. So say if you hit a Level 1 target with 100 HP for 17k damage, it only counts the 100 towards this mission, as technically one only took 100 HP from the user. This is an intended behaviour.' },
    { id: 'graffiti', name: 'Graffiti', objective: 'Hit 1 Named Player with pepper spray', note: 'Equip Pepper Spray temp item, if you miss, you must retry mission' },
    { id: 'guardian', name: 'Guardian', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'hammer_time', name: 'Hammer Time', objective: 'Defeat 1 Named Player using only a hammer', note: 'Dual Hammers and Sledgehammer don\'t count. You don\'t have to unequip other gear, non damaging temporary weapons ARE allowed, ie: stat booster, smoke grenade, flash grenade etc.' },
    { id: 'hands_off', name: 'Hands Off', objective: 'Defeat 3-5 Named Players', note: 'Can use any weapon to defeat the named targets' },
    { id: 'hare_meet_tortoise', name: 'Hare, Meet Tortoise', objective: 'Defeat 1 Named Player despite their lightening fast speed', note: 'Flash grenade and smoke grenade will reduce their speed, welding helmet blocks flash, but nothing blocks smoke' },
    { id: 'hide_and_seek', name: 'Hide and Seek', objective: 'Defeat the correct 1 Named Player out of 4 players, clues given', note: 'Can use any weapon to defeat the named target, example clues: only player not travelling, only player that is level X, only player not in a faction' },
    { id: 'hiding_in_plain_view', name: 'Hiding in Plain View', objective: 'Travel to the listed foreign country and defeat 1 Named Player', note: 'Other people with same mission can also attack target. Medicine cannot be used overseas, so plan your gear carefully.' },
    { id: 'high_fliers', name: 'High Fliers', objective: 'Defeat 3 Named Players in 3 listed foreign countries', note: 'Other people with same mission can also attack target. Medicine cannot be used overseas, so plan your gear carefully. Give yourself plenty of time in the 72 hour window to fly to 3 different countries. If running out of time, use business class ticket for fastest flight.' },
    { id: 'hobgoblin', name: 'Hobgoblin', objective: 'Defeat ANY player of your choice 5 times Requirement to Unlock Hard Missions.', note: 'Fast way: Pick a target that is easy & revivable, and beat them 5 times.' },
    { id: 'immovable_object', name: 'Immovable Object', objective: 'Defeat 1 Named Player despite their impenetrable defense', note: 'Can use Epinephrine to increase your strength to counter their defense or get a friend to start attack, throw a stat lowering temp such as smoke, tear, or flash, and take the defending temp if there is one' },
    { id: 'inside_job', name: 'Inside Job', objective: 'Attack ANY Player and secrete the Item into or onto them', note: 'Duke sends you an Item. You need to attack any player and use the Secrete option that will show up next to Hospitalize button, just ensure that you have at least one of the sent items in your inventory to complete the mission. Sometimes Duke sends a temporary weapon as well, this does not need to be equipped to succeed in the mission.' },
    { id: 'keeping_up_appearances', name: 'Keeping Up Appearances', objective: 'Successfully mug 1 Named Player then give everything you mugged back to them.', note: 'If the target was attacked recently and you\'re unsure whether they were mugged, you can send them $1,000, then perform the mugging, and return whatever you mug afterward. Also money sent prior to accepting the mission counts as well. If you have sent them more than you mugged, then the mission will be instantly completed. If target has you in their ignore list, which usually prevents you sending them money, but once the mission is accepted and active you are then able to send them money.' },
    { id: 'kiss_of_death', name: 'Kiss of Death', objective: 'Defeat 1 Named Player and use only the kiss option', note: 'A kiss option shows up below leave/mug/hosp' },
    { id: 'lack_of_awareness', name: 'Lack of Awareness', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'lost_and_found', name: 'Lost and Found', objective: 'Put 1 Named Player in hospital for 12 hours', note: 'Takes at minimum 3 attacks, unless player has max merits/faction perks' },
    { id: 'loud_and_clear', name: 'Loud and Clear', objective: 'Use 3, 5, 7 or 11 explosive grenades', note: 'Following items are Explosive Grenades. Using Explosive Grenades while defending also counts.' },
    { id: 'loyal_customer', name: 'Loyal Customer', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'make_it_slow', name: 'Make it Slow', objective: 'Defeat 1 Named Player in no fewer than 9 turns in a single attack*', note: 'Survive for at least 9 turns using a very weak weapon IE: pillow, plastic sword, or rusty sword to prolong the fight, then defeat the target' },
    { id: 'marriage_counselling', name: 'Marriage Counselling', objective: 'Defeat the SPOUSE of 1 Named Player', note: 'Can use any weapon to defeat the spouse of the named target' },
    { id: 'massacrist', name: 'Massacrist', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'meeting_the_challenge', name: 'Meeting the Challenge', objective: 'Mug ANY players for a listed total amount. Expert level tends to be 16m', note: 'Amount varies. Fastest way is to have friend to hold 20x the amount that needs to be mugged, since average player without merits mugs 5%. If it looks like you\'re about to win, time out so this mission doesn\'t fail. To make losing easier, if you have the ability, you can use the wrong blood bag to drop your health to 1 or fill up empty blood bags until 1 HP.' },
    { id: 'motivator', name: 'Motivator', objective: 'Lose or stalemate to 1 Named Player', note: 'If it looks like you\'re about to win, time out so this mission doesn\'t fail. To make losing easier, if you have the ability, you can use the wrong blood bag to drop your health to 1 or fill up empty blood bags until 1 HP.' },
    { id: 'no_man_is_an_island', name: 'No Man is an Island', objective: 'Mug at least 2 of 3 Named Players', note: 'The mission does NOT require you to successfully mug the target, you just need to click the mug button.' },
    { id: 'no_second_chances', name: 'No Second Chances', objective: 'Defeat 1 Named Player on FIRST attempt', note: 'Get a friend to throw a stat lowering temp if needed' },
    { id: 'out_of_the_frying_pan', name: 'Out of the Frying Pan', objective: 'Use Felovax while in jail, Zylkene while in hospital', note: 'Duke sends you the Felovax and Zylkene. You can try to bust someone out from the Jail if you know that you fail. Then when jailed from failure, use quickly Felovax before someone else busts you out.' },
    { id: 'painleth_dentitht', name: 'Painleth Dentitht', objective: 'Defeat 1 Named Player with a baseball bat', note: 'Using any other weapon results in failure, cannot use any damaging temporary weapons. You can use Debuffing utility temporary weapons. For example Tear Gas. Or Needles can be also used.' },
    { id: 'party_tricks', name: 'Party Tricks', objective: 'Defeat 1 Named Player despite their nimble dexterity', note: 'Can use Melatonin to counter their dexterity.' },
    { id: 'pass_the_word', name: 'Pass the Word', objective: 'Send 1 Named Player a mail message with keyword included', note: 'Needs to be at least 40 characters long and include the keyword.' },
    { id: 'peak_experience', name: 'Peak Experience', objective: 'Defeat 1 Named Player despite their high level', note: 'Get a friend to throw a stat lowering temp if needed' },
    { id: 'proof_of_the_pudding', name: 'Proof of the Pudding', objective: 'Acquire a mentioned gun, use the gun to achieve a damaging hit on 1 Named Player with it, send it to Named Player', note: 'You don\'t have to send the exact same gun you used to attack with, just same type. Putting a gun into a parcel will not complete the mission, you must send the gun directly. ![](https://wiki-images.torn.com/thumb/3/32/Send_item.png/700px-Send_item.png)' },
    { id: 'rabbit_response', name: 'Rabbit Response', objective: 'Defeat 3 Named Players within 30, 20, 15, and 10 minutes', note: 'You get 3 days to complete the mission after accepting the mission. The 30/20/15/10 minutes timer starts after you do the first attack, so only begin your attacks when you can see all of your targets being out of hospital. You can try multiple times.' },
    { id: 'reconstruction', name: 'Reconstruction', objective: 'Equip kitchen knife/leather gloves, defeat 1 Named Player then trash both items in the dump', note: 'Don\'t have to actually use the kitchen knife' },
    { id: 'red_faced', name: 'Red Faced', objective: 'Defeat 1 Named Player using a Trout as finishing hit', note: 'This mission is highly annoying. I recommend teaming up with someone who can throw a smoke grenade or some other temp, and can stay in the attack if your trout misses so you can escape and jump back in again for a second attempt.' },
    { id: 'rising_costs', name: 'Rising Costs', objective: 'Hit 1 Named Player with a brick', note: 'If the brick misses, you will have to retry this mission. Could get a friend to throw a smoke so the chance of the brick hitting is greater' },
    { id: 'rolling_in_it', name: 'Rolling in It', objective: 'Mug 1 Named Player', note: 'Must be a successful mug. If target was recently mugged, I suggest sending $1,000 to the target, then mugging.' },
    { id: 'safari', name: 'Safari', objective: 'Travel to South Africa and defeat 1 Named Player with a rifle', note: 'Accept contract, equip a Rifle, buy abundant ammo, use ONLY the rifle, do not have to unequip other weapon types. Tip: If you think they may be difficult, use Vicodin, attach accuracy and/or crit mods, special ammo, business class ticket to get there before vicodin runs out. Non damaging temps ARE allowed, ie: stat booster, smoke, flash' },
    { id: 'scammer', name: 'Scammer', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'sellout_slayer', name: 'Sellout Slayer', objective: 'Buy a gun from item market or bazaar, use gun on ANY 3 to 6 players, sell gun in item market or bazaar', note: 'Doesn\'t matter if the gun is primary or secondary. You can satisfy the mission requirements by purchasing a standard weapon and using a weapon of same type with bonuses. For example, buy a standard Taurus but complete the objective using a Taurus (Execute or any other). You can sell the standard version afterward at Item Market, your Bazaar or at Big Al\'s Gun Shop.' },
    { id: 'sending_a_message', name: 'Sending a Message', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'sleep_aid', name: 'Sleep Aid', objective: 'Defeat 1 Named Player', note: 'Can use any weapon to defeat the named target' },
    { id: 'some_people', name: 'Some People', objective: 'Send ANY item (found in the dump) as a parcel to 1 Named Player', note: 'Search the dump, and if it\'s junk, box it up and send it to the target. To box an item, go to the Post Office, buy an empty box, open empty box, add item you found then close it. If you don\'t want to search the dump, confirmed items are bottle of beer, box of tissues.' },
    { id: 'standard_routine', name: 'Standard Routine', objective: 'Defeat 1 Named Player with a Clubbing weapon, fists or kick', note: 'Non-damaging temporary weapons ARE allowed, ie: stat booster(Needles), Smoke Grenade, Flash Grenade, Tear Gas (etc), but damage over time(DOT) effects are not allowed. [2]' },
    { id: 'stomach_upset', name: 'Stomach Upset', objective: 'Injure 1 Named Player\'s stomach', note: 'Easiest with a pillow' },
    { id: 'swan_step_too_far', name: 'Swan Step Too Far', objective: 'Search the dump for any previously owned item and defeat the previous owner', note: 'You can keep searching till you find an item previously owned by someone you can actually defeat' },
    { id: 'the_executive_game', name: 'The Executive Game', objective: 'Defeat 1 Named Player using only fists or kick', note: 'Weapons can stay equipped. You can use non-damaging temporary weapons, for example Tear Gas, Smoke Grenade or other similar.' },
    { id: 'the_tattoo_artist', name: 'The Tattoo Artist', objective: 'Defeat 1 Named Player using only a slashing or piercing weapon', note: 'Attack only with a Slashing or Piercing weapon, armor other weapons, can remain equipped. non-damaging temporary weapons ARE allowed, ie: Needles, Smoke Grenade, Flash Grenade' },
    { id: 'three_peat', name: 'Three-Peat', objective: 'Defeat ANY 3 players by leave 1, mug 1, hosp 1 Requirement to Unlock Medium Missions', note: 'Can use any weapon to defeat your targets' },
    { id: 'training_day', name: 'Training Day', objective: 'Spend 250e, 500e, 750e, 1000e, 1250e gym training', note: 'Training with natural energy max 100-150, LSD 50, Xanax 250, Points Refill 100-150, FHC 100-150, Cans 5 to 30. Results may increase with the use of Company/Faction/Book perks. 100 = non donator, 150 = donator' },
    { id: 'tree_huggers', name: 'Tree Huggers', objective: 'Defeat 6 to 8 Named Players', note: 'Can use any weapon to defeat the named targets' },
    { id: 'undercutters', name: 'Undercutters', objective: 'Defeat 3 Named Players', note: 'Can use any weapon to defeat the named targets' },
    { id: 'unwanted_attention', name: 'Unwanted Attention', objective: 'Hospitalize 4 Named Players', note: 'Can use any weapon to defeat the named targets, must hospitalize all targets, leave or mug will not complete this contract' },
    { id: 'withdrawal', name: 'Withdrawal', objective: 'Injure both arms of 1 Named Player', note: 'Can be easier with a pillow, hands count as arms' },
    { id: 'wrath_of_duke', name: 'Wrath of Duke', objective: 'Defeat 3 to 4 Named Players', note: 'Can use any weapon to defeat the named targets Missions Guide: update May 25/17 1. ↑ Using a gun at An Honorary Degree(27/01/26) 2. ↑ Cloudjumper DOT damage is not allowed' }
  ];

  var AGENTS = ["George", "Anonymous", "Duke", "Amanda", "Other agents"];
  var DIFFICULTIES = ["Easy", "Medium", "Hard", "Very hard", "Expert"];
  var REWARD_SLOTS = 6;
  var REWARD_REFRESH_MS = 7 * util.DAY;

  /* The base pay at Easy, credits and cash, from the reward column of the Duke
     list. A dash on that page is a figure Torn does not print, not a zero; the
     half marked "ours" is the fill. The 53 contracts the list leaves out take
     DEFAULT_PAY, which is ours too. */
  var BASE_PAY = {
    against_the_odds:        { credits: 9,  money: 5500 },
    emotional_debt:          { credits: 7,  money: 4500 },  // credits ours
    undercutters:            { credits: 14, money: 8000 },
    unwanted_attention:      { credits: 18, money: 11000 },
    wrath_of_duke:           { credits: 16, money: 10000 },
    drug_problem:            { credits: 22, money: 14000 },
    tree_huggers:            { credits: 26, money: 16000 },
    an_honorary_degree:      { credits: 7,  money: 4000 },  // money ours
    graffiti:                { credits: 7,  money: 4500 },  // credits ours
    a_problem_at_the_tracks: { credits: 16, money: 10000 },
    charity_work:            { credits: 9,  money: 4000 },  // money ours
    rabbit_response:         { credits: 14, money: 8000 },
    hands_off:               { credits: 17, money: 10500 },
    bare_knuckle:            { credits: 16, money: 12000 },
    candy_from_babies:       { credits: 15, money: 4000 },  // money ours
    get_things_jumping:      { credits: 14, money: 4000 },  // money ours
    big_tub_of_muscle:       { credits: 7,  money: 4000 },
    hare_meet_tortoise:      { credits: 7,  money: 4000 },
    party_tricks:            { credits: 7,  money: 4000 },
    immovable_object:        { credits: 7,  money: 4000 },
    batshit_crazy:           { credits: 10, money: 4000 },  // money ours
    cracking_up:             { credits: 11, money: 6500 },
    loud_and_clear:          { credits: 17, money: 10000 },
    a_thor_loser:            { credits: 12, money: 4000 },  // money ours
    keeping_up_appearances:  { credits: 7,  money: 5000 },
    swan_step_too_far:       { credits: 9,  money: 5500 },
    dirty_little_secret:     { credits: 12, money: 4000 },  // money ours
    proof_of_the_pudding:    { credits: 8,  money: 4500 },
    army_of_one:             { credits: 16, money: 10000 },
    family_ties:             { credits: 15, money: 9500 },
    lost_and_found:          { credits: 17, money: 10500 },
    pass_the_word:           { credits: 6,  money: 3500 },
    some_people:             { credits: 6,  money: 3500 },
    birthday_surprise:       { credits: 8,  money: 5000 },
    bakeout_breakout:        { credits: 7,  money: 5000 }
  };
  /* Ours: the page prints no reward for 53 contracts, and none at all for
     Motivator. This is the lowest published pair, so an unknown contract pays
     like the cheapest one the page does print. */
  var DEFAULT_PAY = { credits: 7, money: 4000 };

  /* Ours: the step from Easy to Expert. Torn's ends are 5x for credits and 16x
     for cash; the three middle steps are ours. */
  var CREDITS_FOR = [1, 2, 3, 4, 5];
  var MONEY_FOR = [1, 5, 8, 12, 16];

  /* Torn: four contracts open a difficulty. Everyone starts with Easy only. */
  var UNLOCK_LEVEL = { three_peat: 1, hobgoblin: 2, cut_them_down_to_size: 3, bring_it: 4 };
  var DEFAULT_UNLOCKS = [true, false, false, false, false];

  var STANDING_GAIN = 6;
  var STANDING_FAIL = 8;
  var STANDING_DECLINE = 3;

  function contractById(id) {
    for (var i = 0; i < CONTRACTS.length; i++) if (CONTRACTS[i].id === id) return CONTRACTS[i];
    return null;
  }

  function payOf(id) { return BASE_PAY[id] || DEFAULT_PAY; }

  /* The contracts a player holds. Older saves kept one object here; the
     migration below lifts it into this list. */
  function contractsOf(s) {
    if (!Array.isArray(s.player.mission)) s.player.mission = [];
    return s.player.mission;
  }

  /* Duke's daily contract: one a day, and at most three held at once, or five
     in a Logistics Management company of 3 stars or more. Torn does not print a
     star figure for our company yet, so a company without one counts as 3. */
  function dukeSlots(s) {
    var c = s.player.company;
    if (!c || c.type !== "logistics_management") return 3;
    var stars = typeof c.stars === "number" ? c.stars : 3;
    return stars >= 3 ? 5 : 3;
  }

  function offerDuke(s, now) {
    var day = RC.clock.dayKey(now);
    if (s.player.dukeDay === day) return null;
    var open = contractsOf(s);
    if (open.length >= dukeSlots(s)) return null;
    s.player.dukeDay = day;
    var c = CONTRACTS[Math.floor(RC.env.rnd() * CONTRACTS.length)];
    open.push({ id: c.id, day: day });
    return c;
  }

  function standingOf(s, agent) {
    s.player.standing = s.player.standing || {};
    return s.player.standing[agent] || 0;
  }

  function unlockedOf(s) {
    var u = s.player.missionsUnlocked;
    if (!Array.isArray(u) || u.length !== DIFFICULTIES.length) {
      u = DEFAULT_UNLOCKS.slice();
      s.player.missionsUnlocked = u;
    }
    return u;
  }

  /* Torn: the highest difficulty a contract has opened. Standing no longer
     decides it, so the agent is only there for the caller's convenience. */
  function difficultyOf(s, agent) {
    var u = unlockedOf(s), i, out = 0;
    for (i = 0; i < u.length; i++) if (u[i]) out = i;
    return out;
  }

  function shift(s, agent, n) {
    s.player.standing = s.player.standing || {};
    s.player.standing[agent] = Math.max(0, standingOf(s, agent) + n);
    return s.player.standing[agent];
  }

  function findContract(s, id) {
    var list = contractsOf(s), i;
    if (id == null) {
      for (i = 0; i < list.length; i++) if (list[i].active) return list[i];
      return null;
    }
    for (i = 0; i < list.length; i++) if (list[i].id === id && list[i].active) return list[i];
    return null;
  }

  function accept(s, agent, contractId) {
    if (AGENTS.indexOf(agent) < 0) throw new util.Fail("There is no agent by that name.");
    var list = contractsOf(s), open = 0, i;
    for (i = 0; i < list.length; i++) if (list[i].active) open++;
    if (open >= dukeSlots(s)) throw new util.Fail("You already hold all the contracts you can.");
    var c = contractId == null ? null : contractById(contractId);
    if (contractId != null && !c) throw new util.Fail("There is no contract by that name.");
    if (!c) c = CONTRACTS[Math.floor(RC.env.rnd() * CONTRACTS.length)];
    var level = difficultyOf(s, agent);
    list.push({ id: c.id, name: c.name, agent: agent, level: level, active: true, done: false, at: RC.env.now() });
    return { ok: true, agent: agent, contract: c.id, difficulty: DIFFICULTIES[level] };
  }

  /* A completed contract can sit unclaimed: the credits and the cash are only
     paid when the player clicks complete, which is what the page says. */
  function complete(s, claimed, contractId) {
    var m = findContract(s, contractId);
    if (!m) throw new util.Fail("You have no contract to complete.");
    if (claimed === false) {
      m.done = true;
      return { ok: true, left: true, contract: m.id };
    }
    if (!m.done) throw new util.Fail("That contract is not finished yet.");
    var level = Math.max(0, Math.min(DIFFICULTIES.length - 1, m.level | 0));
    var pay = payOf(m.id);
    /* M22: the LOS stock benefit pays 25% more on both. */
    var los = 1 + (RC.exchange && RC.exchange.bonus(s, "LOS") > 0 ? 0.25 : 0);
    var credits = Math.round(pay.credits * CREDITS_FOR[level] * los);
    var money = Math.round(pay.money * MONEY_FOR[level] * los);
    /* M42: Winking To Win doubles contract credits and cash. */
    var wink = 1 + util.bonus(s, "contract");
    credits = Math.round(credits * wink);
    money = Math.round(money * wink);
    s.player.credits = (s.player.credits || 0) + credits;
    s.player.cash = (s.player.cash || 0) + money;
    shift(s, m.agent, STANDING_GAIN);
    if (UNLOCK_LEVEL[m.id] != null) unlockedOf(s)[UNLOCK_LEVEL[m.id]] = true;
    var list = contractsOf(s);
    for (var i = 0; i < list.length; i++) if (list[i] === m) { list.splice(i, 1); break; }
    return { ok: true, contract: m.id, credits: credits, money: money, standing: standingOf(s, m.agent), difficulty: DIFFICULTIES[difficultyOf(s, m.agent)] };
  }

  function decline(s, contractId) {
    var m = findContract(s, contractId);
    if (!m) throw new util.Fail("You have no contract to decline.");
    shift(s, m.agent, -STANDING_DECLINE);
    var list = contractsOf(s);
    for (var i = 0; i < list.length; i++) if (list[i] === m) { list.splice(i, 1); break; }
    return { ok: true, contract: m.id, standing: standingOf(s, m.agent) };
  }

  /* The Mission shop, https://wiki.torn.com/wiki/Mission_shop: the item, the
     quantity and the printed credit price. A row prints a price range; the low
     end is the price here, marked ours. Rows without a number are left out,
     because a blank is not a zero. */
  var REWARD_CATALOG = [
    { item: '9mm_uzi', qty: 1, price: 64 },
    { item: 'axe', qty: 1, price: 4 },
    { item: 'bt_mp9', qty: 1, price: 6 },
    { item: 'bushmaster_carbon_15', qty: 1, price: 4 },
    { item: 'chain_whip', qty: 1, price: 4 },
    { item: 'claymore_sword', qty: 1, price: 10 },
    { item: 'cobra_derringer', qty: 1, price: 9 },
    { item: 'combat_boots', qty: 1, price: 203 },
    { item: 'combat_gloves', qty: 1, price: 159 },
    { item: 'combat_helmet', qty: 1, price: 259 },
    { item: 'combat_pants', qty: 1, price: 238 },
    { item: 'combat_vest', qty: 1, price: 269 },
    { item: 'construction_helmet', qty: 1, price: 5 },
    { item: 'crossbow', qty: 1, price: 3 },
    { item: 'flak_jacket', qty: 1, price: 4 },
    { item: 'knuckle_dusters', qty: 1, price: 4 },
    { item: 'm249_saw', qty: 1, price: 59 },
    { item: 'macana', qty: 1, price: 13 },
    { item: 'minigun', qty: 1, price: 124 },
    { item: 'morphine', qty: 25, price: 39 },
    { item: 'outer_tactical_vest', qty: 1, price: 59 },
    { item: 'qsz_92', qty: 1, price: 9 },
    { item: 'safety_boots', qty: 1, price: 10 },
    { item: 'samurai_sword', qty: 1, price: 8 },
    { item: 'sfak', qty: 5, price: 5 },
    { item: 'sfak', qty: 25, price: 13 },
    { item: 'sfak', qty: 50, price: 23 },
    { item: 'swiss_army_knife', qty: 1, price: 4 },
    { item: 'tavor_tar_21', qty: 1, price: 36 },
    { item: 'vektor_cr_21', qty: 1, price: 5 },
    { item: 'wwii_helmet', qty: 1, price: 13 }
  ];

  /* Ours: the chance a reward row is a book. Low enough that a book is the
     rare row among the six. */
  var BOOK_REWARD_CHANCE = 0.05;

  function catalogRow(skipItem, s) {
    /* M42: a book is rolled first, drawn from the books the player does not
       own, priced inside its player-observed band. */
    if (RC.books && RC.books.missionRow && s) {
      var bk = RC.books.missionRow(s, RC.env.now(), skipItem);
      if (bk) return bk;
    }
    var rows = REWARD_CATALOG, i, pick = null;
    for (i = 0; i < 12; i++) {
      pick = rows[Math.floor(RC.env.rnd() * rows.length)];
      if (pick.item !== skipItem) break;
    }
    return pick || rows[0];
  }

  function rewardRow(slot, row) {
    var out = { slot: slot, item: row.item, qty: row.qty, price: row.price, taken: false };
    if (row.kind) {
      out.kind = row.kind;
      if (row.band) out.band = row.band;
      if (row.min != null) out.min = row.min;
      if (row.max != null) out.max = row.max;
    }
    return out;
  }

  /* Six rewards, each with its item, quantity and price; buying one replaces
     it, and all unpurchased rewards are replaced every 7 days. */
  function refreshRewards(s, now) {
    var stamp = now || RC.env.now();
    s.player.rewards = s.player.rewards || { at: stamp, items: [] };
    if (!s.player.rewards.items.length || stamp - (s.player.rewards.at || 0) >= REWARD_REFRESH_MS) {
      s.player.rewards.at = stamp;
      s.player.rewards.items = [];
      for (var i = 0; i < REWARD_SLOTS; i++) {
        s.player.rewards.items.push(rewardRow(i, catalogRow(null, s)));
      }
    }
    return s.player.rewards.items;
  }

  function buyReward(s, slot) {
    var items = refreshRewards(s), row = null, i;
    for (i = 0; i < items.length; i++) if (items[i].slot === slot) { row = items[i]; break; }
    if (!row) throw new util.Fail("There is no reward in that slot.");
    if (row.taken) throw new util.Fail("That reward is already gone.");
    if ((s.player.credits || 0) < row.price) throw new util.Fail("You do not have enough credits.");
    s.player.credits -= row.price;
    if (row.kind === "book" && RC.books) RC.books.grant(s, row.item, RC.env.now(), "the mission shop");
    else RC.items.invAdd(s, row.item, row.qty);
    var next = rewardRow(row.slot, catalogRow(row.item, s));
    for (var k in next) row[k] = next[k];
    return { ok: true, slot: row.slot, item: row.item, qty: row.qty, price: row.price, credits: s.player.credits };
  }

  RC.clock.onTick(refreshRewards);

  RC.save.onInit(function (s) {
    s.player.mission = [];
    s.player.missionsUnlocked = DEFAULT_UNLOCKS.slice();
    s.player.rewards = { at: 0, items: [] };
  });

  RC.save.onMigrate(function (s) {
    var p = s.player;
    if (!p) return s;
    if (!Array.isArray(p.mission)) {
      var old = p.mission;
      p.mission = [];
      if (old && old.active) {
        p.mission.push({ id: old.id || null, name: old.name || "", agent: old.agent || "Duke",
          level: old.level || 0, active: true, done: !!old.done, at: 0 });
      }
    }
    if (!Array.isArray(p.missionsUnlocked) || p.missionsUnlocked.length !== DIFFICULTIES.length) {
      p.missionsUnlocked = DEFAULT_UNLOCKS.slice();
    }
    return s;
  });

  RC.actions.register("accept", function (s, body) { return accept(s, body.agent, body.contract); });
  RC.actions.register("completeMission", function (s, body) { return complete(s, body.claimed, body.contract); });
  RC.actions.register("decline", function (s, body) { return decline(s, body.contract); });
  RC.actions.register("buyReward", function (s, body) { return buyReward(s, body.slot); });

  RC.missions = {
    AGENTS: AGENTS,
    CONTRACTS: CONTRACTS,
    contractById: contractById,
    BASE_PAY: BASE_PAY,
    DEFAULT_PAY: DEFAULT_PAY,
    payOf: payOf,
    dukeSlots: dukeSlots,
    offerDuke: offerDuke,
    DIFFICULTIES: DIFFICULTIES,
    UNLOCK_LEVEL: UNLOCK_LEVEL,
    CREDITS_FOR: CREDITS_FOR,
    MONEY_FOR: MONEY_FOR,
    REWARD_SLOTS: REWARD_SLOTS,
    REWARD_REFRESH_MS: REWARD_REFRESH_MS,
    REWARD_CATALOG: REWARD_CATALOG,
    BOOK_REWARD_CHANCE: BOOK_REWARD_CHANCE,
    contractsOf: contractsOf,
    standingOf: standingOf,
    difficultyOf: difficultyOf,
    accept: accept,
    complete: complete,
    decline: decline,
    refreshRewards: refreshRewards,
    buyReward: buyReward
  };
})(typeof window !== "undefined" ? window : globalThis);
