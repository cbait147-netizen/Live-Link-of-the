/* Generated from data/awards.json (issue #128 delivery). Do not edit by hand. */
(function (global) { global.RC_AWARDS_DATA = [
 {
  "kind": "honour",
  "id": 1,
  "name": "I'm Watching You",
  "description": "Find 50 items in the city",
  "category": "items",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "items.found",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 2,
  "name": "Smokin' Barrels",
  "description": "Achieve 5,000 theft crimes",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 3,
  "name": "Moneybags",
  "description": "Invest $100,000,000 in the stock market",
  "category": "money",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "stock.invested",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 4,
  "name": "Intern",
  "description": "Use 100 job points",
  "category": "misc",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "jobs.pointsUsed",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 5,
  "name": "Journalist",
  "description": "Have an article accepted in the newspaper",
  "category": "misc",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "flag",
   "flag": "newspaperArticle"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 6,
  "name": "Find A Penny, Pick It Up",
  "description": "Achieve 5,000 other crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.other",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 7,
  "name": "Magical Veins",
  "description": "Use 5,000 medical items",
  "category": "hospital",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "items.usedMedical",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 8,
  "name": "Loan Shark",
  "description": "Achieve a high credit score with Duke",
  "category": "money",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "no threshold published"
 },
 {
  "kind": "honour",
  "id": 9,
  "name": "Luxury Real Estate",
  "description": "Own an airstrip",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "properties.owned[airstrip]"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 10,
  "name": "Green, Green Grass",
  "description": "Make an investment in the city bank of $1,000,000,000 or more",
  "category": "money",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "money.bankInvested",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 11,
  "name": "Mile High Club",
  "description": "Travel 100 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.times",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 12,
  "name": "Pocket Money",
  "description": "Make an investment in the city bank",
  "category": "money",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "bankInvested"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 13,
  "name": "The Beautiful City",
  "description": "Reach level 75",
  "category": "level",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 75
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 14,
  "name": "Slow Bomb",
  "description": "Use a dirty bomb",
  "category": "misc",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "flag",
   "flag": "usedDirtyBomb"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 15,
  "name": "Kill Streaker 1",
  "description": "Achieve a best kill streak of 10",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 16,
  "name": "Kill Streaker 2",
  "description": "Achieve a best kill streak of 100",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 17,
  "name": "Kill Streaker 3",
  "description": "Achieve a best kill streak of 500",
  "category": "attacking",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 18,
  "name": "Another Brick In The Wall",
  "description": "Reach level 10",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 19,
  "name": "Stock Analyst",
  "description": "Achieve excellent success in the stock market",
  "category": "money",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "vague: 'excellent success in the stock market' states no threshold"
 },
 {
  "kind": "honour",
  "id": 20,
  "name": "Precision",
  "description": "Achieve 25 critical hits",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.criticalHits",
   "need": 25
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 21,
  "name": "Driving Elite",
  "description": "Reach racing class A",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "racingClassA"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 22,
  "name": "Self Defense",
  "description": "Win 50 defends",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 23,
  "name": "Florence Nightingale",
  "description": "Revive 500 people",
  "category": "hospital",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "hospital.revives",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 24,
  "name": "Fire Starter",
  "description": "Achieve 5,000 arson/fraud crimes",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.arsonOrFraud",
   "need": 5000
  },
  "merit": null,
  "note": "desc groups two crime types"
 },
 {
  "kind": "honour",
  "id": 25,
  "name": "Candy Man",
  "description": "Achieve 1,000 theft crimes",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 26,
  "name": "Spaced Out",
  "description": "Overdose on Cannabis",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "drugs.overdoses[cannabis]"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 27,
  "name": "Night Walker",
  "description": "Make 100 stealthed attacks",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.stealthed",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 28,
  "name": "Machinist",
  "description": "Achieve 100 finishing hits with mechanical weapons",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[mechanical]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 29,
  "name": "Who's Frank?",
  "description": "Use 50 Cannabis",
  "category": "drugs",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[cannabis]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 30,
  "name": "Party Animal",
  "description": "Use 50 Ecstasy",
  "category": "drugs",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[ecstasy]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 31,
  "name": "Horse Tranquilizer",
  "description": "Use 50 Ketamine",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[ketamine]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 32,
  "name": "Acid Dream",
  "description": "Use 50 LSD",
  "category": "drugs",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[lsd]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 33,
  "name": "The Fields Of Opium",
  "description": "Use 50 Opium",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[opium]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 34,
  "name": "I See Dead People",
  "description": "Use 50 Shrooms",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[shrooms]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 35,
  "name": "Crank It Up",
  "description": "Use 50 Speed",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[speed]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 36,
  "name": "Angel Dust",
  "description": "Use 50 PCP",
  "category": "drugs",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[pcp]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 37,
  "name": "Free Energy",
  "description": "Use 50 Xanax",
  "category": "drugs",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[xanax]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 38,
  "name": "Painkiller",
  "description": "Use 50 Vicodin",
  "category": "drugs",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "drugs.used[vicodin]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 39,
  "name": "Woodland Camo",
  "description": "Win 5 attacks",
  "category": "camo",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 5
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 40,
  "name": "Desert Camo",
  "description": "Win 20 attacks",
  "category": "camo",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 20
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 41,
  "name": "Urban Camo",
  "description": "Win 50 attacks",
  "category": "camo",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 42,
  "name": "Arctic Camo",
  "description": "Win 100 attacks",
  "category": "camo",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 43,
  "name": "Fall Camo",
  "description": "Win 250 attacks",
  "category": "camo",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 44,
  "name": "Yellow Camo",
  "description": "Win 500 attacks",
  "category": "camo",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 45,
  "name": "Digital Camo",
  "description": "Win 1,000 attacks",
  "category": "camo",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 46,
  "name": "Red Camo",
  "description": "Win 2,000 attacks",
  "category": "camo",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 2000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 47,
  "name": "Blue Camo",
  "description": "Win 3,000 attacks",
  "category": "camo",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 3000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 48,
  "name": "Orange Camo",
  "description": "Win 4,000 attacks",
  "category": "camo",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 4000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 49,
  "name": "Pink Camo",
  "description": "Win 5,000 attacks",
  "category": "camo",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 50,
  "name": "Zebra Skin",
  "description": "Achieve 50 skill in hunting",
  "category": "camo",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.hunting",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 51,
  "name": "Leopard Skin",
  "description": "Achieve 75 skill in hunting",
  "category": "camo",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "skills.hunting",
   "need": 75
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 52,
  "name": "Tiger Skin",
  "description": "Achieve 100 skill in hunting",
  "category": "camo",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "skills.hunting",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 53,
  "name": "Biology Bachelor",
  "description": "Complete all classes in Biology",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[biology]",
   "need": 10
  },
  "merit": null,
  "note": "10 courses in Biology in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 54,
  "name": "Business Bachelor",
  "description": "Complete all classes in Business",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[business]",
   "need": 13
  },
  "merit": null,
  "note": "13 courses in Business Management in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 55,
  "name": "Combat Bachelor",
  "description": "Complete all classes in Combat",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[combat]",
   "need": 11
  },
  "merit": null,
  "note": "11 courses in Combat Training in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 56,
  "name": "ICT Bachelor",
  "description": "Complete all classes in ICT",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[ict]",
   "need": 16
  },
  "merit": null,
  "note": "16 courses in Computer Science in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 57,
  "name": "Defense Bachelor",
  "description": "Complete all classes in Defense",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[defense]",
   "need": 8
  },
  "merit": null,
  "note": "8 courses in Self Defense in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 58,
  "name": "General Bachelor",
  "description": "Complete all classes in General Studies",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[general_studies]",
   "need": 12
  },
  "merit": null,
  "note": "12 courses in General Studies in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 59,
  "name": "Fitness Bachelor",
  "description": "Complete all classes in Health & Fitness",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[health_fitness]",
   "need": 9
  },
  "merit": null,
  "note": "9 courses in Health & Fitness in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 60,
  "name": "History Bachelor",
  "description": "Complete all classes in History",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[history]",
   "need": 8
  },
  "merit": null,
  "note": "8 courses in History in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 61,
  "name": "Law Bachelor",
  "description": "Complete all classes in Law",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[law]",
   "need": 15
  },
  "merit": null,
  "note": "15 courses in Law in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 62,
  "name": "Mathematics Bachelor",
  "description": "Complete all classes in Mathematics",
  "category": "education",
  "rarity": "Uncommon",
  "condition": {
   "type": "set",
   "counter": "education.completed[mathematics]",
   "need": 11
  },
  "merit": null,
  "note": "11 courses in Mathematics in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 63,
  "name": "Psychology Bachelor",
  "description": "Complete all classes in Psychology",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[psychology]",
   "need": 8
  },
  "merit": null,
  "note": "8 courses in Psychology in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 64,
  "name": "Sports Bachelor",
  "description": "Complete all classes in Sports Science",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "education.completed[sports_science]",
   "need": 10
  },
  "merit": null,
  "note": "10 courses in Sports Science in rift/systems/education.js"
 },
 {
  "kind": "honour",
  "id": 65,
  "name": "United States",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 66,
  "name": "Argentina",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 67,
  "name": "Australia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 68,
  "name": "Austria",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 69,
  "name": "Bangladesh",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 70,
  "name": "Belgium",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 71,
  "name": "Bosnia & Herzegovina",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 72,
  "name": "Brazil",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 73,
  "name": "Brunei",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 74,
  "name": "Bulgaria",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 75,
  "name": "Canada",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 76,
  "name": "China",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 77,
  "name": "Croatia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 78,
  "name": "Czech Republic",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 79,
  "name": "Denmark",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 80,
  "name": "Egypt",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 81,
  "name": "El Salvador",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 82,
  "name": "Estonia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 83,
  "name": "Finland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 84,
  "name": "France",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 85,
  "name": "Germany",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 86,
  "name": "Greece",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 87,
  "name": "Guyana",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 88,
  "name": "Hong Kong",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 89,
  "name": "Hungary",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 90,
  "name": "India",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 91,
  "name": "Indonesia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 92,
  "name": "Iran",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 93,
  "name": "Iraq",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 94,
  "name": "Ireland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 95,
  "name": "Israel",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 96,
  "name": "Italy",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 97,
  "name": "Japan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 98,
  "name": "Latvia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 99,
  "name": "Lebanon",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 100,
  "name": "Lithuania",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 101,
  "name": "Malaysia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 102,
  "name": "Malta",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 103,
  "name": "Mauritius",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 104,
  "name": "Mexico",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 105,
  "name": "Myanmar",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 106,
  "name": "Netherlands",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 107,
  "name": "New Zealand",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 108,
  "name": "Norway",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 109,
  "name": "Pakistan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 110,
  "name": "Philippines",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 111,
  "name": "Poland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 112,
  "name": "Portugal",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 113,
  "name": "Russia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 114,
  "name": "Saudi Arabia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 115,
  "name": "Serbia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 116,
  "name": "Singapore",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 117,
  "name": "Slovakia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 118,
  "name": "Slovenia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 119,
  "name": "South Africa",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 120,
  "name": "South Korea",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 121,
  "name": "Spain",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 122,
  "name": "Sweden",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 123,
  "name": "Switzerland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 124,
  "name": "Thailand",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 125,
  "name": "Turkiye",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 126,
  "name": "United Arab Emirates",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 127,
  "name": "United Kingdom",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 128,
  "name": "Vietnam",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 129,
  "name": "Wales",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 130,
  "name": "Maradona",
  "description": "Travel to Argentina 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[argentina]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 131,
  "name": "Cascado",
  "description": "Travel to Mexico 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[mexico]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 132,
  "name": "Land Of Promise",
  "description": "Travel to the United Arab Emirates 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[uae]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 133,
  "name": "Hula",
  "description": "Travel to Hawaii 50 times",
  "category": "travel",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[hawaii]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 134,
  "name": "The Rising Sun",
  "description": "Travel to Japan 50 times",
  "category": "travel",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[japan]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 135,
  "name": "British Pride",
  "description": "Travel to the United Kingdom 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[uk]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 136,
  "name": "Cape Town",
  "description": "Travel to South Africa 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[south_africa]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 137,
  "name": "Like The Celebs",
  "description": "Travel to Switzerland 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[switzerland]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 138,
  "name": "Year Of The Dragon",
  "description": "Travel to China 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[china]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 139,
  "name": "Toronto",
  "description": "Travel to Canada 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[canada]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 140,
  "name": "Spray And Pray",
  "description": "Fire 1,000 rounds",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.roundsFired",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 141,
  "name": "Stumped",
  "description": "Achieve 100 finishing hits with heavy artillery",
  "category": "weapons",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[heavy_artillery]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 142,
  "name": "Axe Wound",
  "description": "Achieve 100 finishing hits with clubbing weapons",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[clubbing]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 143,
  "name": "Pin Puller",
  "description": "Achieve 100 finishing hits with temporary weapons",
  "category": "weapons",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[temporary]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 144,
  "name": "Lend A Hand",
  "description": "Achieve 100 finishing hits with machine guns",
  "category": "weapons",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[machine_guns]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 145,
  "name": "Yours Says Replica",
  "description": "Achieve 100 finishing hits with pistols",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[pistols]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 146,
  "name": "2800 Ft/S",
  "description": "Achieve 100 finishing hits with rifles",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[rifles]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 147,
  "name": "Cartridge Packer",
  "description": "Achieve 100 finishing hits with shotguns",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[shotguns]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 148,
  "name": "Act Of Faith",
  "description": "Achieve 100 finishing hits with SMGs",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[smgs]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 149,
  "name": "The Stabbist",
  "description": "Achieve 100 finishing hits with piercing weapons",
  "category": "weapons",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[piercing]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 150,
  "name": "Slasher",
  "description": "Achieve 100 finishing hits with slashing weapons",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[slashing]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 151,
  "name": "Two Halves Make A Hole",
  "description": "Fire 10,000 rounds",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.roundsFired",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 152,
  "name": "Civil Offence",
  "description": "Achieve 5,000 bootlegging crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.bootlegging",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 153,
  "name": "Escobar",
  "description": "Achieve 5,000 drug dealing crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 154,
  "name": "Stroke Bringer",
  "description": "Achieve 10,000 theft crimes",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 155,
  "name": "We Have A Breach",
  "description": "Achieve 5,000 computer crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 156,
  "name": "RDD",
  "description": "Use a dirty bomb",
  "category": "misc",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "flag",
   "flag": "usedDirtyBomb"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 157,
  "name": "Smile, You're On Camera",
  "description": "Achieve 2,500 theft crimes",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 158,
  "name": "Breaking And Entering",
  "description": "Achieve 7,500 theft crimes",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 7500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 159,
  "name": "Professional",
  "description": "Achieve 5,000 murder crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 160,
  "name": "Joy Rider",
  "description": "Achieve 5,000 auto theft crimes",
  "category": "crimes",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 161,
  "name": "Bug",
  "description": "Achieve 1,000 computer crimes",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 162,
  "name": "Chasm",
  "description": "Stay married for 750 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 750
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 163,
  "name": "Fascination",
  "description": "Stay married for 250 days",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 164,
  "name": "Stuck in a Rut",
  "description": "Use 1,000 job points",
  "category": "misc",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "jobs.pointsUsed",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 165,
  "name": "There And Back Again",
  "description": "Travel 1,000 times",
  "category": "travel",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "travel.times",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 166,
  "name": "Stairway To Heaven",
  "description": "Stay married for 1,500 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 1500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 167,
  "name": "Velutinous",
  "description": "Have a comic accepted in the newspaper",
  "category": "misc",
  "rarity": "Very Rare",
  "condition": {
   "type": "flag",
   "flag": "newspaperComic"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 168,
  "name": "Standard Bar",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 169,
  "name": "Default",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 170,
  "name": "England",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 171,
  "name": "Afghanistan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 172,
  "name": "Albania",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 173,
  "name": "Andorra",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 174,
  "name": "Bahrain",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 175,
  "name": "Barbados",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 176,
  "name": "Belarus",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 177,
  "name": "Cambodia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 178,
  "name": "Chile",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 179,
  "name": "Colombia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 181,
  "name": "Cyprus",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 182,
  "name": "Former USSR",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 183,
  "name": "Ghana",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 184,
  "name": "Greenland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 186,
  "name": "Haiti",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 188,
  "name": "Iceland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 189,
  "name": "Jamaica",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 190,
  "name": "Jolly Roger",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 191,
  "name": "Kazakhstan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 192,
  "name": "Kuwait",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 193,
  "name": "Laos",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 194,
  "name": "Morocco",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 196,
  "name": "Nepal",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 197,
  "name": "Nigeria",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 198,
  "name": "Northern Ireland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 199,
  "name": "Oman",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 200,
  "name": "Palestine",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 201,
  "name": "Peru",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 202,
  "name": "Puerto Rico",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 203,
  "name": "Qatar",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 204,
  "name": "Pride",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 205,
  "name": "Romania",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 206,
  "name": "Scotland",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 207,
  "name": "Sri Lanka",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 208,
  "name": "Taiwan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 209,
  "name": "Tunisia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 210,
  "name": "Ukraine",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 211,
  "name": "United Nations",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 212,
  "name": "Mission Accomplished",
  "description": "Finish the Elimination competition with your team in 1st, 2nd or 3rd",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "competitionEliminationTop3"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 213,
  "name": "Allure",
  "description": "Participate in the Mr & Ms Torn competition",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "competitionMrMs"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 214,
  "name": "Jack Of All Trades",
  "description": "Complete the 4th stage of the TC endurance challenge",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "tcEnduranceStage4"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 215,
  "name": "Labyrinth",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 216,
  "name": "Silicon Valley",
  "description": "Code 100 viruses",
  "category": "misc",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.virusesCoded",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 217,
  "name": "Two's Company",
  "description": "Refer one friend to Torn who goes on to reach level 10",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "referrals.level10",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 218,
  "name": "Three's a Crowd",
  "description": "Refer two friends to Torn who go on to reach level 10",
  "category": "commitment",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "referrals.level10",
   "need": 2
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 219,
  "name": "Social Butterfly",
  "description": "Refer three friends to Torn who go on to reach level 10",
  "category": "commitment",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "referrals.level10",
   "need": 3
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 220,
  "name": "The Affronted",
  "description": "Infuriate all interviewers in starter jobs",
  "category": "misc",
  "rarity": "Limited",
  "condition": {
   "type": "flag",
   "flag": "infuriatedInterviewers"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 221,
  "name": "KIA",
  "description": "Get 50 or more tags in the Dog Tag competition",
  "category": "competitions",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "competitions.dogTags",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 222,
  "name": "Good Friday",
  "description": "Find and collect 10 Easter eggs",
  "category": "competitions",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "events.easterEggs",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 223,
  "name": "The Socialist",
  "description": "Achieve level 5 on facebook Torn",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "facebookTornLevel5"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 224,
  "name": "Proven Capacity",
  "description": "Complete the 5th stage of the TC endurance challenge",
  "category": "competitions",
  "rarity": "Limited",
  "condition": {
   "type": "flag",
   "flag": "tcEnduranceStage5"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 225,
  "name": "Master Of One",
  "description": "Complete the endurance challenge bonus task",
  "category": "competitions",
  "rarity": "Limited",
  "condition": {
   "type": "flag",
   "flag": "tcEnduranceBonus"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 226,
  "name": "Purple Heart",
  "description": "Achieve 50 attacks against enemy team members in the Elimination competition",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "competitions.eliminationAttacks",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 227,
  "name": "50 Cal",
  "description": "Achieve 1,000 critical hits",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.criticalHits",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 228,
  "name": "007",
  "description": "Achieve 1,000 attacks and 1,000 defends",
  "category": "attacking",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.attacksAndDefends",
   "need": 1000
  },
  "merit": null,
  "note": "1,000 attacks and 1,000 defends; both required"
 },
 {
  "kind": "honour",
  "id": 229,
  "name": "Seeker",
  "description": "Achieve 250 total awards",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "awards.total",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 230,
  "name": "Domino Effect",
  "description": "Defeat someone displaying the Domino honor",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedDominoHolder"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 231,
  "name": "Discovery",
  "description": "Be in a faction which starts making a dirty bomb",
  "category": "misc",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "factionDirtyBomb"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 232,
  "name": "Bounty Hunter",
  "description": "Collect 250 bounties",
  "category": "attacking",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.bountiesCollected",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 233,
  "name": "Bronze Belt",
  "description": "Own all lightweight gym memberships",
  "category": "gym",
  "rarity": "Very Common",
  "condition": {
   "type": "set",
   "counter": "gym.memberships[lightweight]",
   "need": 8
  },
  "merit": null,
  "note": "8 lightweight gyms"
 },
 {
  "kind": "honour",
  "id": 234,
  "name": "Silver Belt",
  "description": "Own all middleweight gym memberships",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "gym.memberships[middleweight]",
   "need": 8
  },
  "merit": null,
  "note": "8 middleweight gyms"
 },
 {
  "kind": "honour",
  "id": 235,
  "name": "Gold Belt",
  "description": "Own all heavyweight gym memberships",
  "category": "gym",
  "rarity": "Limited",
  "condition": {
   "type": "set",
   "counter": "gym.memberships[heavyweight]",
   "need": 8
  },
  "merit": null,
  "note": "8 heavyweight gyms"
 },
 {
  "kind": "honour",
  "id": 236,
  "name": "Dead Or Alive",
  "description": "Earn $10,000,000 from bounty hunting",
  "category": "attacking",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "money.bountyEarned",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 238,
  "name": "Optimist",
  "description": "Find 1,000 items in the dump",
  "category": "items",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "items.foundInDump",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 239,
  "name": "Middleman",
  "description": "Have 100 customers buy from your bazaar",
  "category": "items",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "bazaar.customers",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 240,
  "name": "Behemoth",
  "description": "Gain 1,000,000 defense",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[defense]",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 241,
  "name": "Draco",
  "description": "Gain 1,000,000 dexterity",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[dexterity]",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 242,
  "name": "Supersonic",
  "description": "Gain 1,000,000 speed",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[speed]",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 243,
  "name": "Abaddon",
  "description": "Gain 1,000,000 strength",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[strength]",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 244,
  "name": "Web Of Perks",
  "description": "Achieve 100 personal perks",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "merits.perks",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 245,
  "name": "Couch Potato",
  "description": "Achieve 1,000 hours of activity on Torn",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "player.activeHours",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 246,
  "name": "Pyramid Scheme",
  "description": "Have one of your referrals refer another player who goes on to reach level 10",
  "category": "commitment",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "referrals.secondLevel10",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 247,
  "name": "Blood Money",
  "description": "Make $1,000,000 from a single mugging",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestMug",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 248,
  "name": "Bar Breaker",
  "description": "Bust 1,000 people from the Torn City jail",
  "category": "jail",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 249,
  "name": "Aiding And Abetting",
  "description": "Bust 2,500 people from the Torn City jail",
  "category": "jail",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 250,
  "name": "Don't Drop It",
  "description": "Bust 10,000 people from the Torn City jail",
  "category": "jail",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 251,
  "name": "Society's Worst",
  "description": "Commit 10,000 criminal offenses",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 252,
  "name": "Freedom Isn't Free",
  "description": "Make 500 bails from jail",
  "category": "jail",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.bails",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 253,
  "name": "Chainer 1",
  "description": "Participate in a 10 length chain",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.chainMax",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 254,
  "name": "Flatline",
  "description": "Achieve a one hit kill on a target from full life",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "oneHitKillFullLife"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 255,
  "name": "Chainer 2",
  "description": "Participate in a 100 length chain",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.chainMax",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 256,
  "name": "Carnage",
  "description": "Make a single hit that earns your faction 10 or more respect",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestRespectHit",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 257,
  "name": "Chainer 3",
  "description": "Participate in a 1,000 length chain",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.chainMax",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 258,
  "name": "High Life",
  "description": "Own a yacht",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "properties.owned[yacht]"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 259,
  "name": "Half Way There",
  "description": "Reach level 50",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 263,
  "name": "Survivor",
  "description": "Finish the Torn of the Dead competition as a civilian",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "totdCivilian"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 264,
  "name": "The Whole Nine Yards",
  "description": "Reach level 100",
  "category": "level",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 265,
  "name": "To The Limit",
  "description": "Reach level 100",
  "category": "level",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 266,
  "name": "Energize",
  "description": "Refill your energy bar 250 times",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "energy.refills",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 267,
  "name": "Second Chance",
  "description": "Revive 1,000 people",
  "category": "hospital",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "hospital.revives",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 268,
  "name": "Wholesaler",
  "description": "Sell 1,000 points on the market",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "points.sold",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 270,
  "name": "Deadlock",
  "description": "Stalemate 100 times",
  "category": "attacking",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.stalemates",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 271,
  "name": "Eco Friendly",
  "description": "Trash 5,000 items",
  "category": "items",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "items.trashed",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 272,
  "name": "Shark Bait",
  "description": "Travel to Cayman Islands 50 times",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.countryVisits[cayman_islands]",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 273,
  "name": "Bargain Hunter",
  "description": "Win 10 auctions",
  "category": "items",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "auctions.won",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 274,
  "name": "Redline",
  "description": "Win 250 races with a single car",
  "category": "misc",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "racing.winsSingleCar",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 277,
  "name": "Departure",
  "description": "Get 250 or more tags in the Dog Tag competition",
  "category": "competitions",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "competitions.dogTags",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 278,
  "name": "Globally Effective",
  "description": "Complete the 6th stage of the TC endurance challenge",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "tcEnduranceStage6"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 279,
  "name": "Domination",
  "description": "Finish the Elimination competition with your team in 1st place",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "competitionEliminationFirst"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 280,
  "name": "Supremacy",
  "description": "Finish the Elimination competition within the top 5% of attacks in your team",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "competitionEliminationTop5Pct"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 281,
  "name": "Parallel",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 283,
  "name": "Globule",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 284,
  "name": "Electric Dream",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Rare",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 288,
  "name": "Fresh Start",
  "description": "Reset your merits",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "meritsReset"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 294,
  "name": "Pepperoni",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Rare",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 297,
  "name": "Constellations",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 298,
  "name": "Acute",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 306,
  "name": "Resistance",
  "description": "Attack 50 zombies in the Torn of the Dead competition",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "competitions.zombiesAttacked",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 308,
  "name": "Retro",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 309,
  "name": "Christmas in Torn",
  "description": "Login on Christmas Day",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "date",
   "month": 12,
   "day": 25
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 311,
  "name": "Brainz",
  "description": "Infect 50 civilians in the Torn of the Dead competition",
  "category": "competitions",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "competitions.civiliansInfected",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 312,
  "name": "Time Traveler",
  "description": "Survive a Torn City rollback",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "survivedRollback"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 313,
  "name": "Serenity",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 315,
  "name": "Glimmer",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 316,
  "name": "Forgiven",
  "description": "Be truly forgiven for all of your sins",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "sinsForgiven"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 317,
  "name": "Phoenix",
  "description": "Defeat someone after losing to them within 10 minutes",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "revengeWithin10Min"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 318,
  "name": "Futurity",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 321,
  "name": "Supernova",
  "description": "Purchased from Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Rare",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 322,
  "name": "Miracle Worker",
  "description": "Revive 10 people within 10 minutes",
  "category": "hospital",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "hospital.revivesIn10Min",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 328,
  "name": "Crown Jewel",
  "description": "Steal a Cluster Ring from the Jewelry Store in Shoplifting",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "stoleClusterRing"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 330,
  "name": "Champion",
  "description": "Win a community event",
  "category": "competitions",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "flag",
   "flag": "communityEventWon"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 367,
  "name": "Clotted",
  "description": "Hospitalize yourself by using the wrong blood bag or drinking some Ipecac Syrup.",
  "category": "hospital",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "selfHospitalizedBloodBag"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 371,
  "name": "Protege",
  "description": "Complete the mission Introduction: Duke",
  "category": "missions",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "missions.done",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 375,
  "name": "Resolution",
  "description": "Login on New Year's Day",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "date",
   "month": 1,
   "day": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 380,
  "name": "Ecstatic",
  "description": "Achieve the maximum of 99,999 happiness",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "happiness.max",
   "need": 99999
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 395,
  "name": "Energetic",
  "description": "Achieve the maximum of 1,000 energy",
  "category": "misc",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "energy.max",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 398,
  "name": "Anaemic",
  "description": "Fill 1,000 empty blood bags",
  "category": "hospital",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "hospital.bloodBagsFilled",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 406,
  "name": "Vampire",
  "description": "Random chance upon using a blood bag",
  "category": "hospital",
  "rarity": "Common",
  "condition": null,
  "merit": null,
  "note": "random chance on using a blood bag, no counter"
 },
 {
  "kind": "honour",
  "id": 414,
  "name": "Triple Tap",
  "description": "Achieve three headshots in a row",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "threeHeadshotsInARow"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 418,
  "name": "Transfusion",
  "description": "Fill 250 empty blood bags",
  "category": "hospital",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "hospital.bloodBagsFilled",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 443,
  "name": "Trick or Treat",
  "description": "Login on Halloween",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "date",
   "month": 10,
   "day": 31
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 459,
  "name": "Torniversary",
  "description": "Login on November 15th",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "date",
   "month": 11,
   "day": 15
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 475,
  "name": "Chainer 4",
  "description": "Participate in a 10,000 length chain",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.chainMax",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 476,
  "name": "Chainer 5",
  "description": "Participate in a 100,000 length chain",
  "category": "attacking",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.chainMax",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 477,
  "name": "Massacre",
  "description": "Make a single hit that earns your faction 100 or more respect",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestRespectHit",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 478,
  "name": "Genocide",
  "description": "Make a single hit that earns your faction 1,000 or more respect",
  "category": "attacking",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestRespectHit",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 481,
  "name": "Semper Fortis",
  "description": "Defeat someone who has more battle stats than you in a solo attack",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "beatStrongerPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 488,
  "name": "Vengeance",
  "description": "Successfully perform a faction retaliation hit",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "factionRetaliation"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 490,
  "name": "Sidekick",
  "description": "Assist in 250 attacks",
  "category": "attacking",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.assists",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 491,
  "name": "Modded",
  "description": "Equip two tier 3 or tier 4 mods to a single weapon",
  "category": "weapons",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "equippedTwoHighTierMods"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 497,
  "name": "Reinforced",
  "description": "Gain 10,000,000 defense",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[defense]",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 498,
  "name": "Shielded",
  "description": "Gain 1,000,000,000 defense",
  "category": "gym",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[defense]",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 500,
  "name": "Survivalist",
  "description": "Win an attack with only 1% life remaining",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "wonAtOnePercentLife"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 505,
  "name": "Turbocharged",
  "description": "Gain 10,000,000 speed",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[speed]",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 506,
  "name": "Lightspeed",
  "description": "Gain 100,000,000 speed",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[speed]",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 515,
  "name": "Unarmed",
  "description": "Achieve 100 finishing hits with fists or kick",
  "category": "weapons",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[fists_or_kick]",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 517,
  "name": "Pressure Point",
  "description": "Achieve 100 one hit kills",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.oneHitKills",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 525,
  "name": "Tireless",
  "description": "Attain 100,000 endurance",
  "category": "education",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "stats.endurance",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 527,
  "name": "Worth it",
  "description": "Use a stat enhancer",
  "category": "items",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "usedStatEnhancer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 530,
  "name": "Talented",
  "description": "Attain 100,000 intelligence",
  "category": "education",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "stats.intelligence",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 533,
  "name": "Tough",
  "description": "Attain 100,000 manual labor",
  "category": "education",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "stats.manual_labor",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 534,
  "name": "Alcoholic",
  "description": "Drink 500 bottles of alcohol",
  "category": "items",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "items.consumed[alcohol]",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 537,
  "name": "Diabetic",
  "description": "Eat 500 bags of candy",
  "category": "items",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "items.consumed[candy]",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 538,
  "name": "Sodaholic",
  "description": "Drink 500 cans of energy drink",
  "category": "items",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "items.consumed[energy_drink]",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 539,
  "name": "Bibliophile",
  "description": "Read 10 books",
  "category": "items",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "items.consumed[book]",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 541,
  "name": "Mule",
  "description": "Import 100 items from abroad",
  "category": "travel",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "travel.itemsImported",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 542,
  "name": "Smuggler",
  "description": "Import 1,000 items from abroad",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.itemsImported",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 543,
  "name": "Trafficker",
  "description": "Import 10,000 items from abroad",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.itemsImported",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 544,
  "name": "City Slicker",
  "description": "Make a profit of $10,000,000 in a single Stock Market sale",
  "category": "money",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "stock.bestSaleProfit",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 545,
  "name": "Diamond Hands",
  "description": "Make a profit of $1,000,000,000 in a single Stock Market sale",
  "category": "money",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "stock.bestSaleProfit",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 546,
  "name": "Dividend",
  "description": "Receive 100 stock payouts",
  "category": "money",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "stock.payouts",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 548,
  "name": "Tendies",
  "description": "Make a profit of $100,000,000 in a single Stock Market sale",
  "category": "money",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "stock.bestSaleProfit",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 549,
  "name": "Tourist",
  "description": "Spend 7 days in the air",
  "category": "travel",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "travel.daysInAir",
   "need": 7
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 550,
  "name": "Arrowshot",
  "description": "Gain 1,000,000,000 speed",
  "category": "gym",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[speed]",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 552,
  "name": "Mastermind",
  "description": "Participate in 100 organized crimes",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.organized",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 557,
  "name": "Globetrotter",
  "description": "Spend 365 days in the air",
  "category": "travel",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "travel.daysInAir",
   "need": 365
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 566,
  "name": "You've Got Some Nerve",
  "description": "Refill your nerve bar 250 times",
  "category": "misc",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "nerve.refills",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 567,
  "name": "Frequent Flyer",
  "description": "Spend 31 days in the air",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.daysInAir",
   "need": 31
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 571,
  "name": "Checkered Past",
  "description": "Win 100 races",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "racing.wins",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 572,
  "name": "Motorhead",
  "description": "Reach a racing skill of 10",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "racing.skill",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 581,
  "name": "On Track",
  "description": "Earn 2,500 racing points",
  "category": "misc",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "racing.points",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 601,
  "name": "Fury",
  "description": "Achieve 10,000 hits",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.hits",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 605,
  "name": "Friendly Fire",
  "description": "Defeat a fellow faction member",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedFactionMember"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 606,
  "name": "Decorated",
  "description": "Achieve 100 total awards",
  "category": "misc",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "awards.total",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 607,
  "name": "Buffed",
  "description": "Achieve 50 personal perks",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "merits.perks",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 608,
  "name": "1337",
  "description": "Deal exactly 1,337 damage to an opponent in a single hit",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "dealt1337Damage"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 611,
  "name": "War Machine",
  "description": "Achieve 1,000 finishing hits in every category",
  "category": "weapons",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[all]",
   "need": 1000
  },
  "merit": null,
  "note": "1,000 in each weapon category"
 },
 {
  "kind": "honour",
  "id": 614,
  "name": "Honored",
  "description": "Achieve 500 total awards",
  "category": "misc",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "awards.total",
   "need": 500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 615,
  "name": "Guardian Angel",
  "description": "Defeat someone while they are attacking someone else",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedWhileAttackingOther"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 617,
  "name": "10-Stack",
  "description": "Increase a merit upgrade to its maximum",
  "category": "misc",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "meritMaxed"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 620,
  "name": "OP",
  "description": "Achieve 150 personal perks",
  "category": "misc",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "merits.perks",
   "need": 150
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 627,
  "name": "Manu Forti",
  "description": "Defeat someone who has at least double your battle stats in a solo attack",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "beatDoubleStatsPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 629,
  "name": "Alpinist",
  "description": "Gain 100,000,000 dexterity",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[dexterity]",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 631,
  "name": "Vae Victis",
  "description": "Defeat someone who has five times more battle stats than you in a solo attack",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "beatFiveTimesStatsPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 635,
  "name": "Freerunner",
  "description": "Gain 10,000,000 dexterity",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[dexterity]",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 636,
  "name": "Task Master",
  "description": "Earn 10,000 mission credits",
  "category": "missions",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "missions.credits",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 638,
  "name": "Funambulist",
  "description": "Gain 1,000,000,000 dexterity",
  "category": "gym",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[dexterity]",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 639,
  "name": "Double Dragon",
  "description": "Assist in a single attack",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.assists",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 640,
  "name": "Bulletproof",
  "description": "Gain 100,000,000 defense",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[defense]",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 641,
  "name": "Strongest Link",
  "description": "Make 100 hits in a single chain",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.hitsInChain",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 643,
  "name": "Powerhouse",
  "description": "Gain 10,000,000 strength",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[strength]",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 646,
  "name": "Mighty Roar",
  "description": "Gain 100,000,000 strength",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[strength]",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 647,
  "name": "Well Built",
  "description": "Gain 1,000,000,000 strength",
  "category": "gym",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "gym.gainedStats[strength]",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 651,
  "name": "Wise Guy",
  "description": "Complete 50 education courses",
  "category": "education",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "education.completed",
   "need": 50
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 653,
  "name": "Smart Alec",
  "description": "Complete 10 education courses",
  "category": "education",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "education.completed",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 656,
  "name": "Whiz Kid",
  "description": "Complete 100 education courses",
  "category": "education",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "education.completed",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 659,
  "name": "Clever Dick",
  "description": "Complete 25 education courses",
  "category": "education",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "education.completed",
   "need": 25
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 664,
  "name": "Mercenary",
  "description": "Complete 1,000 contracts",
  "category": "missions",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "missions.contracts",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 665,
  "name": "Boss Fight",
  "description": "Participate in the defeat of a lootable NPC",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedLootableNpc"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 670,
  "name": "Giant Slayer",
  "description": "Receive loot from a defeated NPC",
  "category": "attacking",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "receivedNpcLoot"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 676,
  "name": "Key to the City",
  "description": "Successfully burgle all 34 areas",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "set",
   "counter": "crimes.burglaryAreas",
   "need": 34
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 678,
  "name": "Stinker",
  "description": "Successfully prank someone with Stink Bombs",
  "category": "items",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "prankedWithStinkBomb"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 679,
  "name": "Pumped",
  "description": "Attain 100,000,000 total stats",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 686,
  "name": "Healthy",
  "description": "Attain 10,000 total stats",
  "category": "gym",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 687,
  "name": "Lean",
  "description": "Attain 100 total stats",
  "category": "gym",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 690,
  "name": "Ripped",
  "description": "Attain 10,000,000,000 total stats",
  "category": "gym",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 10000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 694,
  "name": "Athletic",
  "description": "Attain 1,000,000 total stats",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 699,
  "name": "Collector",
  "description": "Maintain an impressive display case of collectible items",
  "category": "items",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "impressiveDisplayCase"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 700,
  "name": "Leaderboard",
  "description": "Achieve top 250 in one of the personal Hall of Fame leaderboards",
  "category": "misc",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "awards.hofTop250",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 704,
  "name": "Shredded",
  "description": "Attain 100,000,000,000 total stats",
  "category": "gym",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 100000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 708,
  "name": "Conditioned",
  "description": "Attain 10,000,000 total stats",
  "category": "gym",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 716,
  "name": "Wipeout",
  "description": "Successfully prank someone with Toilet Paper",
  "category": "items",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "prankedWithToiletPaper"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 717,
  "name": "Foul Play",
  "description": "Successfully prank someone with Dog Poop",
  "category": "items",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "prankedWithDogPoop"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 719,
  "name": "Invictus",
  "description": "Successfully defend against someone who has at least double your battle stats",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "defendedDoubleStatsPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 720,
  "name": "Fit",
  "description": "Attain 1,000 total stats",
  "category": "gym",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 721,
  "name": "Jacked",
  "description": "Attain 1,000,000,000 total stats",
  "category": "gym",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 723,
  "name": "Toned",
  "description": "Attain 100,000 total stats",
  "category": "gym",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "gym.totalStats",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 725,
  "name": "Cuba",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 726,
  "name": "Uruguay",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 729,
  "name": "Hairy",
  "description": "Unlock a hairstyle from the Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Common",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 730,
  "name": "Backdrop",
  "description": "Unlock a backdrop from the Token Shop or Points Building",
  "category": "competitions",
  "rarity": "Common",
  "condition": null,
  "merit": null,
  "note": "bought from Token Shop or Points Building, not earned by play"
 },
 {
  "kind": "honour",
  "id": 731,
  "name": "Tornication",
  "description": "Login on Valentine's Day",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "date",
   "month": 2,
   "day": 14
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 734,
  "name": "Wrecked",
  "description": "Crash a car while racing",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "racing.crashes",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 739,
  "name": "Church Mouse",
  "description": "Be mugged for exactly $1",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "muggedForExactly1"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 740,
  "name": "Devastation",
  "description": "Deal at least 5,000 damage in a single hit",
  "category": "attacking",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestHitDamage",
   "need": 5000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 741,
  "name": "Obliteration",
  "description": "Deal at least 10,000 damage in a single hit",
  "category": "attacking",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestHitDamage",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 742,
  "name": "Overtime",
  "description": "Use 10,000 job points",
  "category": "misc",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "jobs.pointsUsed",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 743,
  "name": "Lavish",
  "description": "Dump an item with a current market value of at least $1,000,000",
  "category": "items",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "dumpedItemWorth1M"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 763,
  "name": "Bare",
  "description": "Win 250 unarmored fights",
  "category": "attacking",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.unarmoredWins",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 774,
  "name": "Sierra Leone",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 775,
  "name": "Cayman Islands",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 778,
  "name": "Specialist",
  "description": "Achieve 100% EXP on 25 different weapons",
  "category": "weapons",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "weapons.fullExpCount",
   "need": 25
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 781,
  "name": "Riddled",
  "description": "Defeat an opponent after hitting at least 10 different body parts in a single attack",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "hitTenBodyParts"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 786,
  "name": "Annihilation",
  "description": "Deal at least 15,000 damage in a single hit",
  "category": "attacking",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestHitDamage",
   "need": 15000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 787,
  "name": "Venezuela",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 791,
  "name": "Quartermaster",
  "description": "Use 10,000 rounds of special ammunition",
  "category": "weapons",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 793,
  "name": "Bandolier",
  "description": "Use 1,000 rounds of special ammunition",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed",
   "need": 1000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 800,
  "name": "Surplus",
  "description": "Use 100 rounds of special ammunition",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 801,
  "name": "Algeria",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 802,
  "name": "Bolivia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 803,
  "name": "Botswana",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 804,
  "name": "Costa Rica",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 805,
  "name": "Dominican Republic",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 806,
  "name": "Ethiopia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 807,
  "name": "Fiji",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 808,
  "name": "Honduras",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 809,
  "name": "Jordan",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 810,
  "name": "Kenya",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 811,
  "name": "Libya",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 812,
  "name": "Luxembourg",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 813,
  "name": "Maldives",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 814,
  "name": "Moldova",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 815,
  "name": "Mongolia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 816,
  "name": "Montenegro",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 817,
  "name": "Namibia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 818,
  "name": "North Macedonia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 819,
  "name": "Panama",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 820,
  "name": "Somalia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 821,
  "name": "Suriname",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 822,
  "name": "Tanzania",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 823,
  "name": "Uganda",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 824,
  "name": "Zambia",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 825,
  "name": "Zimbabwe",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 827,
  "name": "Deadly Duo",
  "description": "Attack and defeat an opponent with your spouse",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedWithSpouse"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 828,
  "name": "Finale",
  "description": "Defeat someone on the 25th turn of an attack",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "wonOnTurn25"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 834,
  "name": "Lead Salad",
  "description": "Fire 100,000 rounds",
  "category": "attacking",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.roundsFired",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 836,
  "name": "Peppered",
  "description": "Fire 1,000,000 rounds",
  "category": "attacking",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "weapons.roundsFired",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 838,
  "name": "Lovestruck",
  "description": "Defeat a married couple",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedMarriedCouple"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 839,
  "name": "RNG",
  "description": "Who knows?",
  "category": "misc",
  "rarity": "Common",
  "condition": null,
  "merit": null,
  "note": "vague: description reads only 'Who knows?', no condition stated"
 },
 {
  "kind": "honour",
  "id": 843,
  "name": "Hands Solo",
  "description": "Defeat someone using only your fists on May 4th",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "fistsOnlyWinOnMay4"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 844,
  "name": "Worker Bee",
  "description": "Achieve 10,000 in any working stat",
  "category": "education",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "stats.workingMax",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 845,
  "name": "Historian",
  "description": "Read a chronicle",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "readChronicle"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 846,
  "name": "International",
  "description": "Defeat 100 people while abroad",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.abroadAttacks",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 851,
  "name": "Mod Boss",
  "description": "Own at least 20 weapon mods",
  "category": "weapons",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "weapons.modsOwned",
   "need": 20
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 853,
  "name": "Souvenir",
  "description": "Purchase the perfect souvenir abroad",
  "category": "travel",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.souvenirs",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 857,
  "name": "Philistine",
  "description": "In memory of our dear friend Philistine",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "memorial honour for a named player, not earnable"
 },
 {
  "kind": "honour",
  "id": 858,
  "name": "Biccy",
  "description": "In memory of our dear friend Biccy",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "memorial honour for a named player, not earnable"
 },
 {
  "kind": "honour",
  "id": 859,
  "name": "787thWarDog",
  "description": "In memory of our dear friend 787thWarDog",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "memorial honour for a named player, not earnable"
 },
 {
  "kind": "honour",
  "id": 860,
  "name": "Landlord",
  "description": "Lease one of your properties to someone",
  "category": "misc",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "leasedProperty"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 863,
  "name": "Crucifixion",
  "description": "Defeat someone you've just revived",
  "category": "hospital",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "defeatedRevivedPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 869,
  "name": "Monopoly",
  "description": "Own every stock benefit and dividend at the same time",
  "category": "money",
  "rarity": "Very Rare",
  "condition": {
   "type": "flag",
   "flag": "allStockBenefits"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 870,
  "name": "Resurrection",
  "description": "Revive someone you've just defeated",
  "category": "hospital",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "revivedDefeatedPlayer"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 871,
  "name": "Leonidas",
  "description": "Achieve a finishing hit with Kick",
  "category": "weapons",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "weapons.finishingHits[kick]",
   "need": 1
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 873,
  "name": "Welcome",
  "description": "Be online every day for 100 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.loginStreak",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 882,
  "name": "Radaway",
  "description": "Use a Neumune Tablet to reduce radiation poisoning",
  "category": "items",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "usedNeumune"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 888,
  "name": "Nice",
  "description": "Nice",
  "category": "misc",
  "rarity": "Limited",
  "condition": null,
  "merit": null,
  "note": "vague: description reads only 'Nice', no condition stated"
 },
 {
  "kind": "honour",
  "id": 896,
  "name": "Going Postal",
  "description": "Defeat a company co-worker",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedCoworker"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 902,
  "name": "Gone Fishing",
  "description": "Be defeated by a trout",
  "category": "weapons",
  "rarity": "Very Common",
  "condition": {
   "type": "flag",
   "flag": "defeatedByTrout"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 903,
  "name": "Booboo",
  "description": "Go to hospital 250 times",
  "category": "hospital",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "hospital.times",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 906,
  "name": "Repeat Offender",
  "description": "Go to jail 250 times",
  "category": "jail",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "jail.times",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 916,
  "name": "Chain Saver",
  "description": "Save a 100+ chain 10 seconds before it breaks",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "savedChain"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 942,
  "name": "Maimed",
  "description": "Use 2,500 Hollow Point rounds",
  "category": "weapons",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed[hollow_point]",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 943,
  "name": "Penetrated",
  "description": "Use 2,500 Piercing rounds",
  "category": "weapons",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed[piercing]",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 944,
  "name": "Scorched",
  "description": "Use 2,500 Incendiary rounds",
  "category": "weapons",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed[incendiary]",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 945,
  "name": "Marked",
  "description": "Use 2,500 Tracer rounds",
  "category": "weapons",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "weapons.specialAmmoUsed[tracer]",
   "need": 2500
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 951,
  "name": "Dragon's Breath",
  "description": "Use a 12 Gauge Incendiary round",
  "category": "weapons",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "firedDragonBreath"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 955,
  "name": "Yoink",
  "description": "Successfully mug someone who just mugged someone else",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "muggedMugger"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 956,
  "name": "Kosovo",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 964,
  "name": "Something Humerus",
  "description": "Upgrade your Halloween Basket to Terrifying",
  "category": "competitions",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "halloweenBasketTerrifying"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 966,
  "name": "Oh My Gourd!",
  "description": "Upgrade your Halloween Basket to Nightmarish",
  "category": "competitions",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "halloweenBasketNightmarish"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 969,
  "name": "Phantastic",
  "description": "Upgrade your Halloween Basket to Frightful",
  "category": "competitions",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "halloweenBasketFrightful"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1001,
  "name": "Boom!",
  "description": "Deal over 10,000,000 total damage",
  "category": "attacking",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.totalDamage",
   "need": 10000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1002,
  "name": "Bam!",
  "description": "Deal over 1,000,000 total damage",
  "category": "attacking",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.totalDamage",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1003,
  "name": "Kapow!",
  "description": "Deal over 100,000,000 total damage",
  "category": "attacking",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.totalDamage",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1004,
  "name": "Wham!",
  "description": "Deal over 100,000 total damage",
  "category": "attacking",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.totalDamage",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1005,
  "name": "Bullish",
  "description": "Achieve $1,000,000,000 in total profits in the stock market",
  "category": "money",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "stock.profit",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1006,
  "name": "Bearish",
  "description": "Achieve $1,000,000,000 in total losses in the stock market",
  "category": "money",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "stock.loss",
   "need": 1000000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1007,
  "name": "Stonks",
  "description": "Make a loss of $100,000,000 in a single Stock Market sale",
  "category": "money",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "stock.worstSaleLoss",
   "need": 100000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1008,
  "name": "Vatican City",
  "description": "A default honor bar available to everyone",
  "category": "default",
  "rarity": "not returned",
  "condition": null,
  "merit": null,
  "note": "country honour, shown in the honour bar, not earned"
 },
 {
  "kind": "honour",
  "id": 1012,
  "name": "Spoiled Rotten",
  "description": "Find all seven rotten food & drink",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "set",
   "counter": "crimes.rottenFoodFound",
   "need": 7
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1014,
  "name": "Pay Dirt",
  "description": "Achieve a skill level of 100 in Search for Cash",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "skills.search_for_cash",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1025,
  "name": "Box Office",
  "description": "Achieve a skill level of 100 in Bootlegging",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "skills.bootlegging",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1028,
  "name": "Cinephile",
  "description": "Sell 10,000 DVDs of each movie genre in Bootlegging",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.dvdsSoldPerGenre",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1029,
  "name": "Retail Therapy",
  "description": "Achieve a skill level of 100 in Shoplifting",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "skills.shoplifting",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1031,
  "name": "Online Entrepreneur",
  "description": "Acquire 10,000 customers on your online counterfeit DVD store",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.dvdCustomers",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1032,
  "name": "Fresh Blud",
  "description": "Become initiated into one of Torn's five graffiti crews",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "initiatedGraffitiCrew"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1034,
  "name": "Let Us Spray",
  "description": "Achieve a skill level of 100 in Graffiti",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "skills.graffiti",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1038,
  "name": "Notorious",
  "description": "Achieve 100% notoriety at all stores at the same time in Shoplifting",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "set",
   "counter": "stores",
   "need": 8
  },
  "merit": null,
  "note": "8 shoplifting stores in rift/systems/crimes.js"
 },
 {
  "kind": "honour",
  "id": 1053,
  "name": "King PIN",
  "description": "Achieve a skill level of 100 in Card Skimming",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.card_skimming",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1054,
  "name": "Zero Liability",
  "description": "Recover a skimmer which has accumulated at least 250 card details",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.skimmerDetails",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1064,
  "name": "Breaking and Entering",
  "description": "Achieve a skill level of 100 in Burglary",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.burglary",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1076,
  "name": "Pig Rustler",
  "description": "Pickpocket a police officer's badge",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "pickpocketedPoliceBadge"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1078,
  "name": "Pocketeer",
  "description": "Achieve a skill level of 100 in Pickpocketing",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.pickpocketing",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1083,
  "name": "Crowd Teaser",
  "description": "Achieve a skill level of 100 in Hustling",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.hustling",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1097,
  "name": "Tekkers",
  "description": "Achieve maximum technique in all four Hustling confidence tricks",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "set",
   "counter": "crimes.hustlingTricks",
   "need": 4
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1104,
  "name": "Trash Bandit",
  "description": "Achieve a skill level of 100 in Disposal",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.disposal",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1106,
  "name": "Dissolving Agent",
  "description": "Dissolve a Dead Body in Acid",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "dissolvedBodyInAcid"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1118,
  "name": "Cryptographer",
  "description": "Achieve a skill level of 100 in Cracking",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.cracking",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1129,
  "name": "Character Assassination",
  "description": "Successfully guess 250 password characters in Cracking",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.crackingPasswordChars",
   "need": 250
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1130,
  "name": "Documented Success",
  "description": "Achieve a skill level of 100 in Forgery",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "skills.forgery",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1136,
  "name": "Assembly Line",
  "description": "Have ten of the same project in a state of cooldown at the same time in Forgery",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.forgeryProjectsCooldown",
   "need": 10
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1166,
  "name": "Decepticon",
  "description": "Respond to a single target's Temptation, Sensitivity, Concern, and Hesitation",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "set",
   "counter": "crimes.scamResponses",
   "need": 4
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1218,
  "name": "Grift Horse",
  "description": "Earn $1,000,000 from a single scam in Scamming",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.scamMax",
   "need": 1000000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1229,
  "name": "Line of Credit",
  "description": "Sell at least 10,000 card details at once in Card Skimming",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.cardDetailsSoldAtOnce",
   "need": 10000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1241,
  "name": "Overclocked",
  "description": "Run a rig at 2,500,000 MIPS in Cracking",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.crackingMips",
   "need": 2500000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1243,
  "name": "Papers Please",
  "description": "Create a passport in Forgery",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "flag",
   "flag": "createdPassport"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1271,
  "name": "Urban Legend",
  "description": "Achieve 5/5 reputation in all seven Graffiti locations",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "set",
   "counter": "crimes.graffitiLocationsMax",
   "need": 7
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1277,
  "name": "Alpha Mail",
  "description": "Achieve a skill level of 100 in Scamming",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "skills.scamming",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1284,
  "name": "Snake Oil",
  "description": "Win $100,000 on a single bet in Hustling",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.hustlingBestBet",
   "need": 100000
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1326,
  "name": "Shore Thing",
  "description": "Find sand while searching the beach",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "foundSand"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1328,
  "name": "Slim Pickings",
  "description": "Steal exclusively from skinny targets in Pickpocketing",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "pickpocketedSkinnyOnly"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1349,
  "name": "Homing",
  "description": "Use Focused Scouting to scout a specific target of your choice in Burglary",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "flag",
   "flag": "scoutedSpecificTarget"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1360,
  "name": "Clean Slate",
  "description": "Successfully clear all of the day's jobs in Disposal",
  "category": "crimes",
  "rarity": "Uncommon",
  "condition": {
   "type": "flag",
   "flag": "clearedDisposalJobs"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1371,
  "name": "Cooking With Gas",
  "description": "Destroy the largest size of building in under 30 seconds",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "flag",
   "flag": "destroyedLargestBuildingFast"
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1374,
  "name": "Hotshot",
  "description": "Achieve a skill level of 100 in Arson",
  "category": "crimes",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "skills.arson",
   "need": 100
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1387,
  "name": "Arsonal",
  "description": "Use all fifteen ignitors, accelerants, and dampeners in Arson",
  "category": "crimes",
  "rarity": "Rare",
  "condition": {
   "type": "set",
   "counter": "crimes.arsonTools",
   "need": 15
  },
  "merit": null,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 1,
  "name": "Beginner",
  "description": "Reach the rank of Beginner",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 1
  },
  "merit": 1,
  "note": "rank ladder position 1; description states no number"
 },
 {
  "kind": "medal",
  "id": 2,
  "name": "Inexperienced",
  "description": "Reach the rank of Inexperienced",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 2
  },
  "merit": 1,
  "note": "rank ladder position 2; description states no number"
 },
 {
  "kind": "medal",
  "id": 3,
  "name": "Rookie",
  "description": "Reach the rank of Rookie",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 3
  },
  "merit": 1,
  "note": "rank ladder position 3; description states no number"
 },
 {
  "kind": "medal",
  "id": 4,
  "name": "Novice",
  "description": "Reach the rank of Novice",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 4
  },
  "merit": 1,
  "note": "rank ladder position 4; description states no number"
 },
 {
  "kind": "medal",
  "id": 5,
  "name": "Below Average",
  "description": "Reach the rank of Below Average",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 5
  },
  "merit": 1,
  "note": "rank ladder position 5; description states no number"
 },
 {
  "kind": "medal",
  "id": 6,
  "name": "Average",
  "description": "Reach the rank of Average",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 6
  },
  "merit": 1,
  "note": "rank ladder position 6; description states no number"
 },
 {
  "kind": "medal",
  "id": 7,
  "name": "Reasonable",
  "description": "Reach the rank of Reasonable",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 7
  },
  "merit": 1,
  "note": "rank ladder position 7; description states no number"
 },
 {
  "kind": "medal",
  "id": 8,
  "name": "Above Average",
  "description": "Reach the rank of Above Average",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 8
  },
  "merit": 1,
  "note": "rank ladder position 8; description states no number"
 },
 {
  "kind": "medal",
  "id": 9,
  "name": "Competent",
  "description": "Reach the rank of Competent",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 9
  },
  "merit": 1,
  "note": "rank ladder position 9; description states no number"
 },
 {
  "kind": "medal",
  "id": 10,
  "name": "Highly Competent",
  "description": "Reach the rank of Highly Competent",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 10
  },
  "merit": 1,
  "note": "rank ladder position 10; description states no number"
 },
 {
  "kind": "medal",
  "id": 11,
  "name": "Veteran",
  "description": "Reach the rank of Veteran",
  "category": "rank",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 11
  },
  "merit": 1,
  "note": "rank ladder position 11; description states no number"
 },
 {
  "kind": "medal",
  "id": 12,
  "name": "Distinguished",
  "description": "Reach the rank of Distinguished",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 12
  },
  "merit": 1,
  "note": "rank ladder position 12; description states no number"
 },
 {
  "kind": "medal",
  "id": 13,
  "name": "Highly Distinguished",
  "description": "Reach the rank of Highly Distinguished",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 13
  },
  "merit": 1,
  "note": "rank ladder position 13; description states no number"
 },
 {
  "kind": "medal",
  "id": 14,
  "name": "Professional",
  "description": "Reach the rank of Professional",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 14
  },
  "merit": 1,
  "note": "rank ladder position 14; description states no number"
 },
 {
  "kind": "medal",
  "id": 15,
  "name": "Star",
  "description": "Reach the rank of Star",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 15
  },
  "merit": 1,
  "note": "rank ladder position 15; description states no number"
 },
 {
  "kind": "medal",
  "id": 16,
  "name": "Master",
  "description": "Reach the rank of Master",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 16
  },
  "merit": 1,
  "note": "rank ladder position 16; description states no number"
 },
 {
  "kind": "medal",
  "id": 17,
  "name": "Outstanding",
  "description": "Reach the rank of Outstanding",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 17
  },
  "merit": 1,
  "note": "rank ladder position 17; description states no number"
 },
 {
  "kind": "medal",
  "id": 18,
  "name": "Celebrity",
  "description": "Reach the rank of Celebrity",
  "category": "rank",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 18
  },
  "merit": 1,
  "note": "rank ladder position 18; description states no number"
 },
 {
  "kind": "medal",
  "id": 19,
  "name": "Supreme",
  "description": "Reach the rank of Supreme",
  "category": "rank",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 19
  },
  "merit": 1,
  "note": "rank ladder position 19; description states no number"
 },
 {
  "kind": "medal",
  "id": 20,
  "name": "Idolized",
  "description": "Reach the rank of Idolized",
  "category": "rank",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 20
  },
  "merit": 1,
  "note": "rank ladder position 20; description states no number"
 },
 {
  "kind": "medal",
  "id": 21,
  "name": "Champion",
  "description": "Reach the rank of Champion",
  "category": "rank",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 21
  },
  "merit": 1,
  "note": "rank ladder position 21; description states no number"
 },
 {
  "kind": "medal",
  "id": 22,
  "name": "Heroic",
  "description": "Reach the rank of Heroic",
  "category": "rank",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 22
  },
  "merit": 1,
  "note": "rank ladder position 22; description states no number"
 },
 {
  "kind": "medal",
  "id": 23,
  "name": "Legendary",
  "description": "Reach the rank of Legendary",
  "category": "rank",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 23
  },
  "merit": 1,
  "note": "rank ladder position 23; description states no number"
 },
 {
  "kind": "medal",
  "id": 24,
  "name": "Elite",
  "description": "Reach the rank of Elite",
  "category": "rank",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 24
  },
  "merit": 1,
  "note": "rank ladder position 24; description states no number"
 },
 {
  "kind": "medal",
  "id": 25,
  "name": "Invincible",
  "description": "Reach the rank of Invincible",
  "category": "rank",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "rank.max",
   "need": 25
  },
  "merit": 1,
  "note": "rank ladder position 25; description states no number"
 },
 {
  "kind": "medal",
  "id": 26,
  "name": "Apprentice Faction Member",
  "description": "Serve 100 days in a single faction",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 100
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 27,
  "name": "Committed Faction Member",
  "description": "Serve 200 days in a single faction",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 200
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 28,
  "name": "Loyal Faction Member",
  "description": "Serve 300 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 300
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 29,
  "name": "Dedicated Faction Member",
  "description": "Serve 400 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 400
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 30,
  "name": "Novice Buster",
  "description": "Bust 250 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 31,
  "name": "Intermediate Buster",
  "description": "Bust 500 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 32,
  "name": "Advanced Buster",
  "description": "Bust 1,000 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 33,
  "name": "Professional Buster",
  "description": "Bust 2,000 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 34,
  "name": "Level Five",
  "description": "Reach level Five",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 5
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 35,
  "name": "Level Ten",
  "description": "Reach level Ten",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 10
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 36,
  "name": "Level Fifteen",
  "description": "Reach level Fifteen",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 15
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 37,
  "name": "Level Twenty",
  "description": "Reach level Twenty",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 20
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 38,
  "name": "Level Twenty Five",
  "description": "Reach level Twenty Five",
  "category": "level",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 25
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 39,
  "name": "Level Thirty",
  "description": "Reach level Thirty",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 30
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 40,
  "name": "Level Thirty Five",
  "description": "Reach level Thirty Five",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 35
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 41,
  "name": "Level Forty",
  "description": "Reach level Forty",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 40
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 42,
  "name": "Level Forty Five",
  "description": "Reach level Forty Five",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 45
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 43,
  "name": "Level Fifty",
  "description": "Reach level Fifty",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 44,
  "name": "Level Fifty Five",
  "description": "Reach level Fifty Five",
  "category": "level",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 55
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 45,
  "name": "Level Sixty",
  "description": "Reach level Sixty",
  "category": "level",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 60
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 46,
  "name": "Level Sixty Five",
  "description": "Reach level Sixty Five",
  "category": "level",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 65
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 47,
  "name": "Level Seventy",
  "description": "Reach level Seventy",
  "category": "level",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 70
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 48,
  "name": "Level Seventy Five",
  "description": "Reach level Seventy Five",
  "category": "level",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 75
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 49,
  "name": "Level Eighty",
  "description": "Reach level Eighty",
  "category": "level",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 80
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 50,
  "name": "Level Eighty Five",
  "description": "Reach level Eighty Five",
  "category": "level",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 85
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 51,
  "name": "Level Ninety",
  "description": "Reach level Ninety",
  "category": "level",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 90
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 52,
  "name": "Level Ninety Five",
  "description": "Reach level Ninety Five",
  "category": "level",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 95
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 53,
  "name": "Level One Hundred",
  "description": "Reach level One Hundred",
  "category": "level",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "level.max",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 54,
  "name": "Ub3rn00b Hacker",
  "description": "Commit 500 Computer crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 55,
  "name": "N00b Hacker",
  "description": "Commit 1,000 Computer crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 56,
  "name": "1337n00b Hacker",
  "description": "Commit 1,500 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 57,
  "name": "Ph34r3dn00b Hacker",
  "description": "Commit 2,000 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 58,
  "name": "Ph34r3d Hacker",
  "description": "Commit 2,500 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 59,
  "name": "Ph34r3d1337 Hacker",
  "description": "Commit 3,000 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 60,
  "name": "Ub3rph34r3d Hacker",
  "description": "Commit 3,500 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 3500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 61,
  "name": "Ub3r Hacker",
  "description": "Commit 4,000 Computer crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 62,
  "name": "1337 Hacker",
  "description": "Commit 4,500 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 4500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 63,
  "name": "Ub3r1337 Hacker",
  "description": "Commit 5,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 64,
  "name": "Beginner Assassin",
  "description": "Commit 1,000 Murder crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 65,
  "name": "Novice Assassin",
  "description": "Commit 2,000 Murder crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 66,
  "name": "Competent Assassin",
  "description": "Commit 3,000 Murder crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 67,
  "name": "Elite Assassin",
  "description": "Commit 4,000 Murder crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 68,
  "name": "Deadly Assassin",
  "description": "Commit 5,000 Murder crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 69,
  "name": "Gone In 300 Seconds",
  "description": "Commit 200 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 70,
  "name": "Gone In 240 Seconds",
  "description": "Commit 400 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 400
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 71,
  "name": "Gone In 180 Seconds",
  "description": "Commit 600 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 600
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 72,
  "name": "Gone In 120 Seconds",
  "description": "Commit 800 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 800
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 73,
  "name": "Gone In 60 Seconds",
  "description": "Commit 1,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 74,
  "name": "Silver Anniversary",
  "description": "Stay married to a single person for 50 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 50
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 75,
  "name": "Ruby Anniversary",
  "description": "Stay married to a single person for 100 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 100
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 76,
  "name": "Sapphire Anniversary",
  "description": "Stay married to a single person for 150 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 150
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 77,
  "name": "Emerald Anniversary",
  "description": "Stay married to a single person for 200 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 200
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 78,
  "name": "Gold Anniversary",
  "description": "Stay married to a single person for 250 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 250
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 79,
  "name": "Diamond Anniversary",
  "description": "Stay married to a single person for 300 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 300
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 80,
  "name": "Platinum Anniversary",
  "description": "Stay married to a single person for 350 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 350
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 81,
  "name": "Sneak Thief",
  "description": "Commit 1,000 Theft crimes",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 82,
  "name": "Prowler",
  "description": "Commit 2,500 Theft crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 83,
  "name": "Safe Cracker",
  "description": "Commit 5,000 Theft crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 84,
  "name": "Cat Burglar",
  "description": "Commit 10,000 Theft crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 85,
  "name": "Drug Pusher",
  "description": "Commit 250 Drug dealing crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 86,
  "name": "Drug Runner",
  "description": "Commit 500 Drug dealing crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 87,
  "name": "Drug Dealer",
  "description": "Commit 1,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 88,
  "name": "Drug Lord",
  "description": "Commit 2,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 89,
  "name": "Apprentice",
  "description": "Have a recorded networth value of $100,000 for at least 3 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 100000
  },
  "merit": 1,
  "note": "threshold only; must be held for 3 days"
 },
 {
  "kind": "medal",
  "id": 90,
  "name": "Entrepreneur",
  "description": "Have a recorded networth value of $250,000 for at least 3 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 250000
  },
  "merit": 1,
  "note": "threshold only; must be held for 3 days"
 },
 {
  "kind": "medal",
  "id": 91,
  "name": "Executive",
  "description": "Have a recorded networth value of $500,000 for at least 3 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 500000
  },
  "merit": 1,
  "note": "threshold only; must be held for 3 days"
 },
 {
  "kind": "medal",
  "id": 92,
  "name": "Millionaire",
  "description": "Have a recorded networth value of $1,000,000 for at least 3 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 1000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 3 days"
 },
 {
  "kind": "medal",
  "id": 93,
  "name": "Multimillionaire",
  "description": "Have a recorded networth value of $2,500,000 for at least 7 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 2500000
  },
  "merit": 1,
  "note": "threshold only; must be held for 7 days"
 },
 {
  "kind": "medal",
  "id": 94,
  "name": "Capitalist",
  "description": "Have a recorded networth value of $10,000,000 for at least 7 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 10000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 7 days"
 },
 {
  "kind": "medal",
  "id": 95,
  "name": "Plutocrat",
  "description": "Have a recorded networth value of $25,000,000 for at least 14 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 25000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 14 days"
 },
 {
  "kind": "medal",
  "id": 96,
  "name": "Aristocrat",
  "description": "Have a recorded networth value of $100,000,000 for at least 14 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 100000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 14 days"
 },
 {
  "kind": "medal",
  "id": 97,
  "name": "Fake",
  "description": "Commit 300 Fraud crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 98,
  "name": "Counterfeit",
  "description": "Commit 600 Fraud crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 600
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 99,
  "name": "Pretender",
  "description": "Commit 900 Fraud crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 900
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 100,
  "name": "Imposter",
  "description": "Commit 1,500 Fraud crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 101,
  "name": "Pseudo",
  "description": "Commit 2,000 Fraud crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 102,
  "name": "Gone in 45 Seconds",
  "description": "Commit 1,200 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 1200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 103,
  "name": "Gone in 30 Seconds",
  "description": "Commit 1,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 104,
  "name": "Gone in 15 Seconds",
  "description": "Commit 2,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 105,
  "name": "Expert Buster",
  "description": "Bust 4,000 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 106,
  "name": "Master Buster",
  "description": "Bust 6,000 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 107,
  "name": "Guru Buster",
  "description": "Bust 8,000 people from the Torn City jail",
  "category": "miscellaneous",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "jail.busts",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 108,
  "name": "Faithful Faction Member",
  "description": "Serve 500 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 500
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 109,
  "name": "Allegiant Faction Member",
  "description": "Serve 600 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 600
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 110,
  "name": "Double Silver Anniversary",
  "description": "Stay married to a single person for 400 days without divorce",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 400
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 111,
  "name": "Double Ruby Anniversary",
  "description": "Stay married to a single person for 450 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 450
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 112,
  "name": "Double Sapphire Anniversary",
  "description": "Stay married to a single person for 500 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 500
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 113,
  "name": "Double Emerald Anniversary",
  "description": "Stay married to a single person for 550 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 550
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 114,
  "name": "Double Gold Anniversary",
  "description": "Stay married to a single person for 600 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 600
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 115,
  "name": "Double Diamond Anniversary",
  "description": "Stay married to a single person for 650 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 650
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 116,
  "name": "Double Platinum Anniversary",
  "description": "Stay married to a single person for 700 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 700
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 117,
  "name": "Imitation",
  "description": "Commit 2,500 Fraud crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 118,
  "name": "Simulated",
  "description": "Commit 3,000 Fraud crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 119,
  "name": "Hoax",
  "description": "Commit 3,500 Fraud crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 3500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 120,
  "name": "Faux",
  "description": "Commit 4,000 Fraud crimes",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 121,
  "name": "Booster",
  "description": "Commit 2,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 122,
  "name": "Joyrider",
  "description": "Commit 3,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 123,
  "name": "Super Booster",
  "description": "Commit 3,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 3500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 124,
  "name": "Master Carjacker",
  "description": "Commit 4,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 125,
  "name": "Lethal Assassin",
  "description": "Commit 6,000 Murder crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 126,
  "name": "Fatal Assassin",
  "description": "Commit 7,000 Murder crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 7000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 127,
  "name": "Poser",
  "description": "Commit 5,000 Fraud crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 128,
  "name": "Deception",
  "description": "Commit 6,000 Fraud crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 129,
  "name": "Phony",
  "description": "Commit 7,000 Fraud crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 7000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 130,
  "name": "Parody",
  "description": "Commit 8,000 Fraud crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 131,
  "name": "Travesty",
  "description": "Commit 9,000 Fraud crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 9000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 132,
  "name": "Pyro",
  "description": "Commit 10,000 Fraud crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 133,
  "name": "Slim Jim",
  "description": "Commit 4,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 4500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 134,
  "name": "Novice Joy Rider",
  "description": "Commit 5,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 135,
  "name": "Novice Slim Jim",
  "description": "Commit 5,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 5500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 136,
  "name": "Professional Joy Rider",
  "description": "Commit 6,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 137,
  "name": "Professional Booster",
  "description": "Commit 6,500 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 6500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 138,
  "name": "Professional Slim Jim",
  "description": "Commit 7,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 7000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 139,
  "name": "Master Joy Rider",
  "description": "Commit 8,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 140,
  "name": "Master Booster",
  "description": "Commit 9,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 9000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 141,
  "name": "Master Slim Jim",
  "description": "Commit 10,000 Grand theft auto crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.grand_theft_auto",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 142,
  "name": "Key Puncher",
  "description": "Commit 5,500 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 5500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 143,
  "name": "Script Kid",
  "description": "Commit 6,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 144,
  "name": "Geek Speak",
  "description": "Commit 7,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 7000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 145,
  "name": "Techie",
  "description": "Commit 8,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 146,
  "name": "Cyber Punk",
  "description": "Commit 9,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 9000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 147,
  "name": "Programmer",
  "description": "Commit 10,000 Computer crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.computer",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 148,
  "name": "Devoted Faction Member",
  "description": "Serve 700 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 700
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 149,
  "name": "Dutiful Faction Member",
  "description": "Serve 800 days in a single faction",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 800
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 150,
  "name": "Flawless Faction Member",
  "description": "Serve 900 days in a single faction",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 900
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 151,
  "name": "Honorable Faction Member",
  "description": "Serve 1,000 days in a single faction",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "faction.daysServed",
   "need": 1000
  },
  "merit": 1,
  "note": "days in a single faction"
 },
 {
  "kind": "medal",
  "id": 152,
  "name": "Candy Man",
  "description": "Commit 4,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 153,
  "name": "The Connection",
  "description": "Commit 6,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 154,
  "name": "King Pin",
  "description": "Commit 8,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 155,
  "name": "Supplier",
  "description": "Commit 10,000 Drug dealing crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.drug_dealing",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 156,
  "name": "Triple Silver Anniversary",
  "description": "Stay married to a single person for 750 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 750
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 157,
  "name": "Triple Ruby Anniversary",
  "description": "Stay married to a single person for 800 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 800
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 158,
  "name": "Triple Sapphire Anniversary",
  "description": "Stay married to a single person for 850 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 850
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 159,
  "name": "Triple Emerald Anniversary",
  "description": "Stay married to a single person for 900 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 900
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 160,
  "name": "Triple Gold Anniversary",
  "description": "Stay married to a single person for 1,000 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 1000
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 161,
  "name": "Triple Diamond Anniversary",
  "description": "Stay married to a single person for 1,500 days without divorce",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 1500
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 162,
  "name": "Triple Platinum Anniversary",
  "description": "Stay married to a single person for 2,000 days without divorce",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "commitment.marriedDays",
   "need": 2000
  },
  "merit": 1,
  "note": "days married to one person"
 },
 {
  "kind": "medal",
  "id": 163,
  "name": "Trigger Man",
  "description": "Commit 8,000 Murder crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 8000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 164,
  "name": "Hit Man",
  "description": "Commit 9,000 Murder crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 9000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 165,
  "name": "Executioner",
  "description": "Commit 10,000 Murder crimes",
  "category": "crime",
  "rarity": "Extremely Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.murder",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 166,
  "name": "Marauder",
  "description": "Commit 7,500 Theft crimes",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 167,
  "name": "Pilferer",
  "description": "Commit 12,500 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 12500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 168,
  "name": "Desperado",
  "description": "Commit 15,000 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 15000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 169,
  "name": "Rustler",
  "description": "Commit 17,500 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 17500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 170,
  "name": "Pick-Pocket",
  "description": "Commit 20,000 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 20000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 171,
  "name": "Vandal",
  "description": "Commit 22,500 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 22500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 172,
  "name": "Kleptomaniac",
  "description": "Commit 25,000 Theft crimes",
  "category": "crime",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 25000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 173,
  "name": "Clandestine",
  "description": "Commit 1,200 Fraud crimes",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 1200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 174,
  "name": "Anti Social",
  "description": "Win 50 attacks",
  "category": "combat",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 175,
  "name": "Happy Slapper",
  "description": "Win 250 attacks",
  "category": "combat",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 176,
  "name": "Scar Maker",
  "description": "Win 500 attacks",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 177,
  "name": "Tooth and Nail",
  "description": "Win 2,500 attacks",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 178,
  "name": "Somebody Call 911",
  "description": "Win 10,000 attacks",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.won",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 179,
  "name": "Bouncer",
  "description": "Successfully defend against 50 attacks",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 180,
  "name": "Brick Wall",
  "description": "Successfully defend against 250 attacks",
  "category": "combat",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 181,
  "name": "Turtle",
  "description": "Successfully defend against 500 attacks",
  "category": "combat",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 182,
  "name": "Solid as a Rock",
  "description": "Successfully defend against 2,500 attacks",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 183,
  "name": "Fortress",
  "description": "Successfully defend against 10,000 attacks",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.defended",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 184,
  "name": "Close Escape",
  "description": "Successfully escape from 50 foes",
  "category": "combat",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.escaped",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 185,
  "name": "Blind Judgement",
  "description": "Successfully escape from 250 foes",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.escaped",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 186,
  "name": "Overzealous",
  "description": "Successfully escape from 1,000 foes",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.escaped",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 187,
  "name": "Ego Smashing",
  "description": "Have 50 enemies escape from you during an attack",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.enemiesEscaped",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 188,
  "name": "Underestimated",
  "description": "Have 250 enemies escape from you during an attack",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.enemiesEscaped",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 189,
  "name": "Run Forrest Run",
  "description": "Have 1,000 enemies escape from you during an attack",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.enemiesEscaped",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 190,
  "name": "Strike",
  "description": "Acquire a kill streak of 25",
  "category": "combat",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 25
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 191,
  "name": "Barrage",
  "description": "Acquire a kill streak of 50",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 192,
  "name": "Skirmish",
  "description": "Acquire a kill streak of 100",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 193,
  "name": "Blitzkrieg",
  "description": "Acquire a kill streak of 250",
  "category": "combat",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 194,
  "name": "Onslaught",
  "description": "Acquire a kill streak of 500",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.bestKillStreak",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 195,
  "name": "Boom Headshot",
  "description": "Deal 500 critical hits to enemies during combat",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.criticalHits",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 196,
  "name": "Pwned in the Face",
  "description": "Deal 2,500 critical hits to enemies during combat",
  "category": "combat",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.criticalHits",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 197,
  "name": "Lee Harvey Oswald",
  "description": "Deal 10,000 critical hits to enemies during combat",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.criticalHits",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 198,
  "name": "Pin Cushion",
  "description": "Use 500 medical items",
  "category": "miscellaneous",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "items.usedMedical",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 199,
  "name": "Painkiller Abuse",
  "description": "Use 5,000 medical items",
  "category": "miscellaneous",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "items.usedMedical",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 200,
  "name": "Attention Seeker",
  "description": "Use 25,000 medical items",
  "category": "miscellaneous",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "items.usedMedical",
   "need": 25000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 201,
  "name": "Hired Gun",
  "description": "Collect 25 bounties",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "attacks.bountiesCollected",
   "need": 25
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 202,
  "name": "Bone Collector",
  "description": "Collect 100 bounties",
  "category": "combat",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "attacks.bountiesCollected",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 203,
  "name": "The Fett",
  "description": "Collect 500 bounties",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "attacks.bountiesCollected",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 204,
  "name": "Watchful",
  "description": "Find 10 items in the city",
  "category": "miscellaneous",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "items.found",
   "need": 10
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 205,
  "name": "Finders Keepers",
  "description": "Find 50 items in the city",
  "category": "miscellaneous",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "items.found",
   "need": 50
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 206,
  "name": "Eagle Eye",
  "description": "Find 100 items in the city",
  "category": "miscellaneous",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "items.found",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 207,
  "name": "Frequent Flyer",
  "description": "Travel abroad 25 times",
  "category": "miscellaneous",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "travel.times",
   "need": 25
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 208,
  "name": "Jetlagged",
  "description": "Travel abroad 100 times",
  "category": "miscellaneous",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.times",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 209,
  "name": "Mile High Club",
  "description": "Travel abroad 500 times",
  "category": "miscellaneous",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "travel.times",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 210,
  "name": "Citizenship",
  "description": "Be a donator for 30 days",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "player.donatorDays",
   "need": 30
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 211,
  "name": "Devoted",
  "description": "Be a donator for 100 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.donatorDays",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 212,
  "name": "Diligent",
  "description": "Be a donator for 250 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.donatorDays",
   "need": 250
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 213,
  "name": "Valiant",
  "description": "Be a donator for 500 days",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.donatorDays",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 214,
  "name": "Patriotic",
  "description": "Be a donator for 1,000 days",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "player.donatorDays",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 215,
  "name": "Recruit",
  "description": "Earn 100 respect for your faction",
  "category": "combat",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 216,
  "name": "Associate",
  "description": "Earn 500 respect for your faction",
  "category": "combat",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 217,
  "name": "Picciotto",
  "description": "Earn 1,000 respect for your faction",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 218,
  "name": "Soldier",
  "description": "Earn 2,500 respect for your faction",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 219,
  "name": "Capo",
  "description": "Earn 5,000 respect for your faction",
  "category": "combat",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 220,
  "name": "Contabile",
  "description": "Earn 10,000 respect for your faction",
  "category": "combat",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 221,
  "name": "Consigliere",
  "description": "Earn 25,000 respect for your faction",
  "category": "combat",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 25000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 222,
  "name": "Underboss",
  "description": "Earn 50,000 respect for your faction",
  "category": "combat",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 50000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 223,
  "name": "Boss",
  "description": "Earn 75,000 respect for your faction",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 75000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 224,
  "name": "Boss Of All Bosses",
  "description": "Earn 100,000 respect for your faction",
  "category": "combat",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "faction.respectEarned",
   "need": 100000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 225,
  "name": "One Year of Service",
  "description": "Live in Torn for one year",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 365
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 226,
  "name": "Two Years of Service",
  "description": "Live in Torn for two years",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 730
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 227,
  "name": "Three Years of Service",
  "description": "Live in Torn for three years",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 1095
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 228,
  "name": "Four Years of Service",
  "description": "Live in Torn for four years",
  "category": "commitment",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 1460
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 229,
  "name": "Five Years of Service",
  "description": "Live in Torn for five years",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 1825
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 230,
  "name": "Six Years of Service",
  "description": "Live in Torn for six years",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 2190
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 231,
  "name": "Seven Years of Service",
  "description": "Live in Torn for seven years",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 2555
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 232,
  "name": "Eight Years of Service",
  "description": "Live in Torn for eight years",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 2920
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 234,
  "name": "Nine Years of Service",
  "description": "Live in Torn for nine years",
  "category": "commitment",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 3285
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 235,
  "name": "Ten Years of Service",
  "description": "Live in Torn for ten years",
  "category": "commitment",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "player.ageDays",
   "need": 3650
  },
  "merit": 1,
  "note": "1 year = 365 days"
 },
 {
  "kind": "medal",
  "id": 236,
  "name": "Mogul",
  "description": "Have a recorded networth value of $250,000,000 for at least 28 days",
  "category": "networth",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 250000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 28 days"
 },
 {
  "kind": "medal",
  "id": 237,
  "name": "Billionaire",
  "description": "Have a recorded networth value of $1,000,000,000 for at least 28 days",
  "category": "networth",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 1000000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 28 days"
 },
 {
  "kind": "medal",
  "id": 238,
  "name": "Multibillionaire",
  "description": "Have a recorded networth value of $2,500,000,000 for at least 56 days",
  "category": "networth",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 2500000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 56 days"
 },
 {
  "kind": "medal",
  "id": 239,
  "name": "Baron",
  "description": "Have a recorded networth value of $10,000,000,000 for at least 56 days",
  "category": "networth",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 10000000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 56 days"
 },
 {
  "kind": "medal",
  "id": 240,
  "name": "Oligarch",
  "description": "Have a recorded networth value of $25,000,000,000 for at least 112 days",
  "category": "networth",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 25000000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 112 days"
 },
 {
  "kind": "medal",
  "id": 241,
  "name": "Tycoon",
  "description": "Have a recorded networth value of $100,000,000,000 for at least 112 days",
  "category": "networth",
  "rarity": "Very Rare",
  "condition": {
   "type": "counter",
   "counter": "money.networthMax",
   "need": 100000000000
  },
  "merit": 1,
  "note": "threshold only; must be held for 112 days"
 },
 {
  "kind": "medal",
  "id": 242,
  "name": "Trainee Troublemaker",
  "description": "Commit a total of 100 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 100
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 243,
  "name": "Budding Bandit",
  "description": "Commit a total of 200 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 200
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 244,
  "name": "Aspiring Assailant",
  "description": "Commit a total of 300 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 300
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 245,
  "name": "Fledgling Felon",
  "description": "Commit a total of 500 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 500
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 246,
  "name": "Freshman Fiend",
  "description": "Commit a total of 750 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 750
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 247,
  "name": "Despicable Deviant",
  "description": "Commit a total of 1,000 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 1000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 248,
  "name": "Conniving Culprit",
  "description": "Commit a total of 1,500 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 1500
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 249,
  "name": "Sordid Sinner",
  "description": "Commit a total of 2,000 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 2000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 250,
  "name": "Polished Perpetrator",
  "description": "Commit a total of 2,500 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 2500
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 251,
  "name": "Relentless Reprobate",
  "description": "Commit a total of 3,000 criminal offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 3000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 252,
  "name": "Resolute Rogue",
  "description": "Commit a total of 4,000 criminal offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 4000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 253,
  "name": "Veteran Villain",
  "description": "Commit a total of 5,000 criminal offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 5000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 254,
  "name": "Masterful Miscreant",
  "description": "Commit a total of 6,000 criminal offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 6000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 255,
  "name": "Merciless Malefactor",
  "description": "Commit a total of 7,500 criminal offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 7500
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 256,
  "name": "Legendary Lawbreaker",
  "description": "Commit a total of 10,000 criminal offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.won",
   "need": 10000
  },
  "merit": 1,
  "note": "total criminal offenses"
 },
 {
  "kind": "medal",
  "id": 257,
  "name": "Sinister Scoundrel",
  "description": "Commit 100 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 258,
  "name": "Devious Delinquent",
  "description": "Commit 200 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 259,
  "name": "Rebellious Ruffian",
  "description": "Commit 300 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 260,
  "name": "Artistic Anarchist",
  "description": "Commit 500 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 261,
  "name": "Renegade Rascal",
  "description": "Commit 750 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 262,
  "name": "Decisive Defacer",
  "description": "Commit 1,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 263,
  "name": "Villainous Vandal",
  "description": "Commit 1,500 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 264,
  "name": "Menacing Misfit",
  "description": "Commit 2,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 265,
  "name": "Radical Rebel",
  "description": "Commit 2,500 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 266,
  "name": "Urban Upsetter",
  "description": "Commit 3,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 267,
  "name": "Malicious Maverick",
  "description": "Commit 4,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 268,
  "name": "Reckless Renovator",
  "description": "Commit 5,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 269,
  "name": "Dynamic Destructor",
  "description": "Commit 6,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 270,
  "name": "Infernal Instigator",
  "description": "Commit 7,500 Vandalism offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 271,
  "name": "Nefarious Nihilist",
  "description": "Commit 10,000 Vandalism offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.vandalism",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 272,
  "name": "Petty Pilferer",
  "description": "Commit 100 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 273,
  "name": "Crafty Crook",
  "description": "Commit 200 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 274,
  "name": "Nifty Nicker",
  "description": "Commit 300 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 275,
  "name": "Sneaky Snatcher",
  "description": "Commit 500 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 276,
  "name": "Brazen Booster",
  "description": "Commit 750 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 277,
  "name": "Stealthy Stealer",
  "description": "Commit 1,000 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 278,
  "name": "Rampant Robber",
  "description": "Commit 1,500 Theft offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 279,
  "name": "Bold Burglar",
  "description": "Commit 2,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 280,
  "name": "Invisible Intruder",
  "description": "Commit 2,500 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 281,
  "name": "Lucrative Larcenist",
  "description": "Commit 3,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 282,
  "name": "Looting Luminary",
  "description": "Commit 4,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 283,
  "name": "Formidable Filcher",
  "description": "Commit 5,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 284,
  "name": "Sophisticated Swiper",
  "description": "Commit 6,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 285,
  "name": "Notorious Nabber",
  "description": "Commit 7,500 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 286,
  "name": "Prolific Plunderer",
  "description": "Commit 10,000 Theft offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.theft",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 287,
  "name": "Digital Duplicator",
  "description": "Commit 100 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 288,
  "name": "Covert Copier",
  "description": "Commit 200 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Very Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 289,
  "name": "Resourceful Replicator",
  "description": "Commit 300 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 290,
  "name": "Mimicking Maestro",
  "description": "Commit 500 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 291,
  "name": "Faux Fabricator",
  "description": "Commit 750 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 292,
  "name": "Mock Manufacturer",
  "description": "Commit 1,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 293,
  "name": "Furtive Faker",
  "description": "Commit 1,500 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 294,
  "name": "Duplicitous Designer",
  "description": "Commit 2,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 295,
  "name": "Counterfeit Crafter",
  "description": "Commit 2,500 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 296,
  "name": "Emphatic Emulator",
  "description": "Commit 3,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 297,
  "name": "Meticulous Maker",
  "description": "Commit 4,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 298,
  "name": "Artificial Artisan",
  "description": "Commit 5,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 299,
  "name": "Impeccable Imitator",
  "description": "Commit 6,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 300,
  "name": "Bogus Buccaneer",
  "description": "Commit 7,500 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 301,
  "name": "Famed Forger",
  "description": "Commit 10,000 Counterfeiting offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.counterfeiting",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 302,
  "name": "Troublesome Trickster",
  "description": "Commit 100 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 303,
  "name": "Shameless Shyster",
  "description": "Commit 200 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 304,
  "name": "Greedy Grifter",
  "description": "Commit 300 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 305,
  "name": "Daring Deceiver",
  "description": "Commit 500 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 306,
  "name": "Provocative Persuader",
  "description": "Commit 750 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 307,
  "name": "Dexterous Defrauder",
  "description": "Commit 1,000 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 308,
  "name": "Enterprising Enticer",
  "description": "Commit 1,500 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 309,
  "name": "Blackhearted Bluffer",
  "description": "Commit 2,000 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 310,
  "name": "Scheming Scammer",
  "description": "Commit 2,500 Fraud offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 311,
  "name": "Swanky Swindler",
  "description": "Commit 3,000 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 312,
  "name": "Impressive Imposter",
  "description": "Commit 4,000 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 313,
  "name": "Canny Conman",
  "description": "Commit 5,000 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 314,
  "name": "Frenzied Fraudster",
  "description": "Commit 6,000 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 315,
  "name": "Bankrupting Bilker",
  "description": "Commit 7,500 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 316,
  "name": "Misdirection Master",
  "description": "Commit 10,000 Fraud offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.fraud",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 317,
  "name": "Underworld Upstart",
  "description": "Commit 100 Illicit Service offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 318,
  "name": "Murky Middleman",
  "description": "Commit 200 Illicit Service offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 319,
  "name": "Grievous Goon",
  "description": "Commit 300 Illicit Service offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 320,
  "name": "Heinous Henchman",
  "description": "Commit 500 Illicit Service offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 321,
  "name": "Hardworking Heavy",
  "description": "Commit 750 Illicit Service offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 322,
  "name": "Intrepid Intermediary",
  "description": "Commit 1,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 323,
  "name": "Crooked Connector",
  "description": "Commit 1,500 Illicit Service offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 324,
  "name": "Belligerent Broker",
  "description": "Commit 2,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 325,
  "name": "Criminal Contractor",
  "description": "Commit 2,500 Illicit Service offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 326,
  "name": "Dark Dealmaker",
  "description": "Commit 3,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 327,
  "name": "Lawless Liaison",
  "description": "Commit 4,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 328,
  "name": "Clandestine Collaborator",
  "description": "Commit 5,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 329,
  "name": "Felonious Facilitator",
  "description": "Commit 6,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 330,
  "name": "Amoral Arbitrator",
  "description": "Commit 7,500 Illicit Service offenses",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 331,
  "name": "Vice Vendor",
  "description": "Commit 10,000 Illicit Service offenses",
  "category": "crime",
  "rarity": "Rare",
  "condition": {
   "type": "counter",
   "counter": "crimes.illicit_service",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 332,
  "name": "Web Wizard",
  "description": "Commit 100 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 333,
  "name": "Digital Desperado",
  "description": "Commit 200 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 334,
  "name": "Tech Tinkerer",
  "description": "Commit 300 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 335,
  "name": "Virtual Virtuoso",
  "description": "Commit 500 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 336,
  "name": "Phishing Phenom",
  "description": "Commit 750 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 337,
  "name": "Network Ninja",
  "description": "Commit 1,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 338,
  "name": "Expert Exploiter",
  "description": "Commit 1,500 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 339,
  "name": "Data Dynamo",
  "description": "Commit 2,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 340,
  "name": "Code Commando",
  "description": "Commit 2,500 Cybercrime offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 341,
  "name": "Online Outlaw",
  "description": "Commit 3,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 342,
  "name": "Malware Mogul",
  "description": "Commit 4,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 343,
  "name": "System Saboteur",
  "description": "Commit 5,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Uncommon",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 344,
  "name": "Heinous Hacker",
  "description": "Commit 6,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 345,
  "name": "Backdoor Baron",
  "description": "Commit 7,500 Cybercrime offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 346,
  "name": "Byte Boss",
  "description": "Commit 10,000 Cybercrime offenses",
  "category": "crime",
  "rarity": "Limited",
  "condition": {
   "type": "counter",
   "counter": "crimes.cybercrime",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 347,
  "name": "Budding Bully",
  "description": "Commit 100 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 348,
  "name": "Novice Negotiator",
  "description": "Commit 200 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 349,
  "name": "Cunning Coercer",
  "description": "Commit 300 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 350,
  "name": "Professional Pressurer",
  "description": "Commit 500 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 351,
  "name": "Haughty Harasser",
  "description": "Commit 750 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 352,
  "name": "Calculating Coaxer",
  "description": "Commit 1,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 353,
  "name": "Exceptional Extortionist",
  "description": "Commit 1,500 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 354,
  "name": "Polished Persuader",
  "description": "Commit 2,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 355,
  "name": "Effective Enforcer",
  "description": "Commit 2,500 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 356,
  "name": "Industrious Intimidator",
  "description": "Commit 3,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 357,
  "name": "Ruthless Racketeer",
  "description": "Commit 4,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 358,
  "name": "Ominous Oppressor",
  "description": "Commit 5,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 359,
  "name": "Vindictive Victimizer",
  "description": "Commit 6,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 360,
  "name": "Master Manipulator",
  "description": "Commit 7,500 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 361,
  "name": "Tyrannical Terrorizer",
  "description": "Commit 10,000 Extortion offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.extortion",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 362,
  "name": "Grass Grower",
  "description": "Commit 100 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 100
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 363,
  "name": "Dope Developer",
  "description": "Commit 200 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 200
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 364,
  "name": "Seedy Supplier",
  "description": "Commit 300 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 300
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 365,
  "name": "Blackmarket Botanist",
  "description": "Commit 500 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 366,
  "name": "Narcotics Nurturer",
  "description": "Commit 750 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 750
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 367,
  "name": "Revered Refiner",
  "description": "Commit 1,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 1000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 368,
  "name": "Forbidden Fabricator",
  "description": "Commit 1,500 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 1500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 369,
  "name": "Back-alley Builder",
  "description": "Commit 2,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 2000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 370,
  "name": "Contraband Creator",
  "description": "Commit 2,500 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 2500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 371,
  "name": "Covert Craftsman",
  "description": "Commit 3,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 3000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 372,
  "name": "Illicit Innovator",
  "description": "Commit 4,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 4000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 373,
  "name": "Prohibited Producer",
  "description": "Commit 5,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 5000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 374,
  "name": "Workshop Wizard",
  "description": "Commit 6,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 6000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 375,
  "name": "Synthetic Scientist",
  "description": "Commit 7,500 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 7500
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "medal",
  "id": 376,
  "name": "Production Prodigy",
  "description": "Commit 10,000 Illegal Production offenses",
  "category": "crime",
  "rarity": "Unknown Rarity",
  "condition": {
   "type": "counter",
   "counter": "crimes.illegal_production",
   "need": 10000
  },
  "merit": 1,
  "note": ""
 },
 {
  "kind": "honour",
  "id": 1388,
  "name": "Sticky Fingers",
  "description": "Win 10 crimes",
  "category": "crimes",
  "rarity": "Common",
  "condition": {
   "type": "counter",
   "counter": "crimeWins",
   "need": 10
  },
  "merit": null,
  "note": ""
 }
]; })(typeof window !== "undefined" ? window : globalThis);
