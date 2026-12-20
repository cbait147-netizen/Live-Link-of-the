/* M12 - systems/crime_data.js
 *
 * The tables the eight crime articles publish, imported as printed.
 *
 * Owns:  RC.crimeData (pickpocket, burglary, arson, scamming, cracking,
 *        disposal).
 * Needs: nothing. Pure data, loaded after the core and before crimes.js.
 *
 * Sources, one article per crime that has one:
 *   https://wiki.torn.com/wiki/Pickpocketing  - 22 target types, 256 item rows
 *   https://wiki.torn.com/wiki/Burglary       - 11 residential targets, 434 item rows
 *   https://wiki.torn.com/wiki/Arson          - fire starters, accelerants, dampeners,
 *                                               character introductions, unlock ladder
 *   https://wiki.torn.com/wiki/Scamming       - the scam types with their required
 *                                               skill and their min and max profit
 *   https://wiki.torn.com/wiki/Cracking       - rig components and the encrypted tier
 *   https://wiki.torn.com/wiki/Disposal       - the disposal methods with their nerve cost
 *
 * Issue #130 tables, beside RC.crimeData's rows:
 *   APPROACH_ODDS  - ours, seeded from live captures for Search for Cash (15 Dec:
 *                    Trash 15%, Subway 91%, Junkyard 51%, Beach 3%, Cemetery 75%;
 *                    16 Dec: Beach 23%, Cemetery 25%) and Graffiti (19 Dec: East
 *                    Side 78%, West Side 78%). Every other base is ours.
 *   APPROACH_CASH  - Search for Cash seeded from observed payouts 15 to 80 dollars;
 *                    Scamming from the wiki's min and max profit column above;
 *                    every other range is ours.
 *   APPROACH_ITEMS - Pickpocketing and Burglary from their wiki tables above;
 *                    Arson from its starter/accelerant/dampener rows; Scamming's
 *                    profit table is carried with its min and max profit.
 *   JAIL_RANGES    - per-crime critical-fail jail minutes from issue #130 section
 *                    2.5 (wiki where published; ours where Torn has not published
 *                    a range); null where the crime never jails.
 *   APPROACH_GATES - the three Torn gate kinds: null, {item}, {crimeLevel}, {day}.
 *   ENHANCERS      - the enhancer each crime prints in its stats chip.
 *   LOCKED_CELLS   - the three unnamed locked hub cells.
 *
 * What is NOT here, and why:
 *   - Card Skimming's article is a stub: it carries the Crimes 2.0 navbox and a
 *     patch history, and publishes no table at all.
 *   - Hustling's article prints its four games (Cornhole, Snail Racing, Find the
 *     Lady, Shell Game) as prose, with no table, so there is no table to import;
 *     the game names are recorded in crime_data.js's CRIME_UI instead.
 *   - Evidence rows on the Arson page and the confidence bars on the Scamming
 *     page are printed as images, so their names and requirements are not in the
 *     page text.
 * The wiki rows above are the page's own rows, with the page's own headers. The
 * issue #130 approach tables are explicitly ours except where a capture or the
 * wiki gives a seed.
 */
(function (global) {
  "use strict";
  var RC = global.RC = global.RC || {};
  RC.crimeData = {"pickpocket":[{"target":"Businessman","items":[{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Gold Watch","qty":1},{"name":"Handkerchief","qty":1},{"name":"Headphones","qty":1},{"name":"Laptop","qty":1},{"name":"Leather Gloves (skinny only?)","qty":1},{"name":"MP3 Player","qty":1},{"name":"Syringe","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Businesswoman","items":[{"name":"Billfold (shorter only)","qty":1},{"name":"Cardholder","qty":1},{"name":"Coin Purse","qty":1},{"name":"Cosmetics Case","qty":1},{"name":"Clutch","qty":1},{"name":"Diamond Ring","qty":1},{"name":"Driver's License (shorter only)","qty":1},{"name":"Fountain Pen","qty":1},{"name":"Lipstick","qty":1},{"name":"Medical Bill","qty":1},{"name":"Notepad","qty":1},{"name":"Travel Mug","qty":1},{"name":"Vicodin","qty":1},{"name":"Vitamins","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Classy Lady","items":[{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Clutch","qty":1},{"name":"Cosmetics Case","qty":1},{"name":"Credit Card","qty":1},{"name":"Gold Ring","qty":1},{"name":"Leather Gloves","qty":1},{"name":"Morphine","qty":2},{"name":"Pearl Necklace","qty":1},{"name":"Umbrella","qty":1}]},{"target":"Cyclist","items":[{"name":"Cardholder","qty":1},{"name":"Cell Phone","qty":1},{"name":"Clutch","qty":1},{"name":"Coin Purse","qty":1},{"name":"Cricket Bat (male only)","qty":1},{"name":"Headphones","qty":1},{"name":"Small First Aid Kit","qty":1},{"name":"Speed","qty":1},{"name":"Sports Shades","qty":1},{"name":"Stainless Steel Watch","qty":1},{"name":"Trainers","qty":1},{"name":"Xanax","qty":1},{"name":"Zip Wallet","qty":1},{"name":"Stash Box","qty":1}]},{"target":"Drunk Man","items":[{"name":"Billfold","qty":1},{"name":"Bottle of Champagne","qty":1},{"name":"Bottle of Tequila","qty":2},{"name":"Cardholder (stumbling only)","qty":1},{"name":"Cell Phone","qty":1},{"name":"Coin Purse (stumbling only?)","qty":1},{"name":"Cough Syrup (stumbling only?)","qty":1},{"name":"Old Wallet","qty":1},{"name":"Stainless Steel Watch","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Drunk Woman","items":[{"name":"Bag of Candy Kisses (heavyset only)","qty":1},{"name":"Bag of Tootsie Rolls (heavyset only)","qty":1},{"name":"Billfold","qty":1},{"name":"Bottle of Tequila","qty":1},{"name":"Cardholder","qty":1},{"name":"Clutch","qty":1},{"name":"Coin Purse","qty":1},{"name":"Gold Necklace","qty":1},{"name":"Gold Ring","qty":1},{"name":"Lipstick","qty":1},{"name":"Lollipop (heavyset only)","qty":4},{"name":"Medical Bill","qty":1},{"name":"Mouthwash","qty":1},{"name":"Old Wallet","qty":1},{"name":"Pepper Spray","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Elderly Man","items":[{"name":"Billfold","qty":1},{"name":"Bottle of Beer","qty":2},{"name":"Coin Purse","qty":1},{"name":"Gold Watch","qty":1},{"name":"Old Wallet","qty":1},{"name":"Vicodin","qty":2},{"name":"Zip Wallet","qty":1}]},{"target":"Elderly Woman","items":[{"name":"Bikini","qty":1},{"name":"Cannabis","qty":6},{"name":"Clutch","qty":1},{"name":"Coin Purse","qty":1},{"name":"Cosmetics Case","qty":1},{"name":"Pearl Necklace","qty":1},{"name":"Perfume","qty":1},{"name":"Rosary Beads","qty":1}]},{"target":"Gang Member","items":[{"name":"N/A","qty":1},{"name":"Billfold","qty":1},{"name":"Cannabis","qty":4},{"name":"Glue","qty":1},{"name":"Gold Ring","qty":1},{"name":"Gold Watch","qty":1},{"name":"Kitchen Knife","qty":1},{"name":"PCP","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Homeless Person","items":[{"name":"Cardholder","qty":1},{"name":"Coin Purse","qty":1},{"name":"Double Cut File","qty":1},{"name":"Gold Tooth","qty":1},{"name":"Handkerchief","qty":1},{"name":"Old Wallet","qty":1},{"name":"Shrooms","qty":1},{"name":"Small First Aid Kit","qty":1},{"name":"Spoon","qty":1},{"name":"Syringe","qty":2},{"name":"Towel","qty":1}]},{"target":"Jogger","items":[{"name":"Bandana","qty":1},{"name":"Cardholder","qty":1},{"name":"Cell Phone","qty":1},{"name":"Coin Purse","qty":1},{"name":"First Aid Kit","qty":1},{"name":"Morphine","qty":2},{"name":"Old Wallet","qty":1},{"name":"Speed (walking only)","qty":1},{"name":"Trainers (walking only)","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Junkie","items":[{"name":"Billfold","qty":1},{"name":"Coin Purse","qty":1},{"name":"Credit Card","qty":1},{"name":"Ketamine","qty":1},{"name":"Morphine","qty":1},{"name":"Old Wallet","qty":1},{"name":"Shrooms","qty":1},{"name":"Spoon","qty":1},{"name":"Syringe","qty":1},{"name":"Vicodin (distracted only)","qty":2},{"name":"Zip Wallet","qty":1}]},{"target":"Laborer","items":[{"name":"Billfold","qty":1},{"name":"Box of Medical Supplies","qty":1},{"name":"Cardholder","qty":1},{"name":"Cell Phone","qty":1},{"name":"Construction Helmet","qty":1},{"name":"Double Cut File","qty":1},{"name":"Hand Drill","qty":1},{"name":"Hi-vis Vest","qty":1},{"name":"Igniter Cord","qty":1},{"name":"Old Wallet","qty":1},{"name":"Remote Detonator","qty":1},{"name":"Swiss Army Knife","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Mobster","items":[{"name":"Billfold","qty":1},{"name":"Blowtorch","qty":1},{"name":"Car Battery","qty":1},{"name":"Cigar Cutter","qty":1},{"name":"Clutch","qty":1},{"name":"Family Photo","qty":1},{"name":"Gold Watch","qty":1},{"name":"Hit Contract","qty":1},{"name":"Hydrochloric Acid","qty":4},{"name":"Lubricant","qty":1},{"name":"Opium","qty":1},{"name":"Pack of Cuban Cigars","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Police Officer","items":[{"name":"Smoke Grenade","qty":1},{"name":"N/A","qty":1},{"name":"Tear Gas","qty":2},{"name":"Zip Wallet","qty":2},{"name":"Billfold","qty":1}]},{"target":"Postal Worker","items":[{"name":"N/A","qty":1},{"name":"N/A","qty":1},{"name":"Bank Statement","qty":1},{"name":"Billfold","qty":1},{"name":"Box of Chocolate Bars","qty":1},{"name":"Credit Card","qty":1},{"name":"Driver's License","qty":1},{"name":"Empty Box","qty":1},{"name":"Insurance Policy","qty":1},{"name":"Magazine","qty":1},{"name":"Medical Bill","qty":1},{"name":"Messenger Bag","qty":1},{"name":"Phone Card","qty":1},{"name":"Printer","qty":1},{"name":"RS232 Cable","qty":1},{"name":"Subway Pass","qty":1},{"name":"Utility Bill","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Rich Kid","items":[{"name":"Bank Statement","qty":1},{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Clutch","qty":1},{"name":"Diamond Ring (female only)","qty":1},{"name":"Gold Watch","qty":1},{"name":"Headphones","qty":1},{"name":"MP3 Player","qty":1},{"name":"Proda Sunglasses","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Sex Worker","items":[{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Clutch (female only?)","qty":1},{"name":"Cosmetics Case (soliciting only)","qty":1},{"name":"Ketamine (soliciting only)","qty":1},{"name":"Lipstick","qty":1},{"name":"Lubricant","qty":1},{"name":"Medical Bill","qty":1},{"name":"Pepper Spray (soliciting only)","qty":1},{"name":"Vicodin (soliciting only)","qty":2},{"name":"Zip Wallet","qty":1}]},{"target":"Student","items":[{"name":"Bottle of Beer (female only)","qty":2},{"name":"Bottle of Tequila","qty":2},{"name":"Cannabis","qty":1},{"name":"Cardholder","qty":1},{"name":"Cell Phone","qty":1},{"name":"Cough Syrup","qty":1},{"name":"Fountain Pen","qty":1},{"name":"Lipstick (female only)","qty":1},{"name":"Notepad","qty":1},{"name":"Stainless Steel Watch","qty":1},{"name":"Tampon (female only)","qty":3},{"name":"Zip Wallet","qty":1}]},{"target":"Thug","items":[{"name":"Billfold","qty":1},{"name":"Cannabis","qty":4},{"name":"Cardholder","qty":1},{"name":"Knuckle Dusters","qty":1},{"name":"Old Wallet","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Young Man","items":[{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Cell Phone","qty":1},{"name":"Headphones (listening to music only)","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Young Woman","items":[{"name":"Billfold","qty":1},{"name":"Cardholder","qty":1},{"name":"Clutch","qty":1},{"name":"Cell Phone (on the phone only)","qty":1},{"name":"Pepper Spray","qty":1},{"name":"Zip Wallet","qty":1},{"name":"Pickpocketing Uniques","qty":1},{"name":"Level Req.","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"100","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"100","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"1","qty":1},{"name":"Crimes 2.0","qty":1},{"name":"Crimes","qty":1}]}],"burglary":[{"target":"Apartment","items":[{"name":"Afro Comb","qty":1},{"name":"Bag of Candy Kisses","qty":4},{"name":"Bikini","qty":1},{"name":"Blanket","qty":1},{"name":"Boob Tube","qty":1},{"name":"Bottle of Beer","qty":2},{"name":"Bottle of Champagne","qty":1},{"name":"Bottle of Kandy Kane","qty":2},{"name":"Bottle of Pumpkin Brew","qty":2},{"name":"CD Player","qty":1},{"name":"CPU","qty":5},{"name":"Can of Goose Juice","qty":1},{"name":"Cell Phone","qty":1},{"name":"Clutch","qty":1},{"name":"Computer Fan","qty":2},{"name":"Cosmetics Case","qty":1},{"name":"Crockpot","qty":1},{"name":"Elephant Statue","qty":1},{"name":"Empty Box","qty":1},{"name":"Floor Cleaner","qty":1},{"name":"Frying Pan","qty":1},{"name":"Game Console","qty":1},{"name":"Gold Ring","qty":1},{"name":"Gold Watch","qty":2},{"name":"Halterneck","qty":1},{"name":"Jacket","qty":1},{"name":"Knuckle Dusters","qty":1},{"name":"Laptop","qty":1},{"name":"MP3 Player","qty":1},{"name":"Maneki Neko","qty":1},{"name":"Microwave","qty":1},{"name":"Mix CD","qty":1},{"name":"Notepad","qty":1},{"name":"Old Wallet","qty":1},{"name":"Opium","qty":3},{"name":"Paperclips","qty":1},{"name":"Pearl Necklace","qty":1},{"name":"Pencil Skirt","qty":1},{"name":"Perforator","qty":1},{"name":"Perfume","qty":1},{"name":"Plain Silver Ring","qty":1},{"name":"Printer","qty":2},{"name":"Samurai Sword","qty":1},{"name":"Sensu","qty":1},{"name":"Silver Necklace","qty":1},{"name":"Stapler","qty":1},{"name":"Steel Drum","qty":1},{"name":"Television","qty":1},{"name":"Toothbrush","qty":1},{"name":"Toothpaste","qty":1},{"name":"Towel","qty":1},{"name":"Trainers","qty":1},{"name":"Vitamins","qty":2},{"name":"Yucca Plant","qty":1},{"name":"eCPU","qty":1}]},{"target":"Beach Hut","items":[{"name":"Afro Comb (requires Flashlight)","qty":1},{"name":"Beach Ball","qty":1},{"name":"Bermudas (requires Jemmy)","qty":1},{"name":"Bikini","qty":1},{"name":"Blanket","qty":1},{"name":"Boat Engine (requires Jemmy)","qty":1},{"name":"Bone","qty":3},{"name":"Bottle Cap","qty":4},{"name":"Bottle of Beer","qty":2},{"name":"Bottle of Beer (requires Jemmy)","qty":4},{"name":"Bottle of Tequila","qty":1},{"name":"Cannabis (requires Jemmy)","qty":5},{"name":"Car Keys","qty":1},{"name":"Coconut Bra","qty":1},{"name":"Coin Purse","qty":1},{"name":"Compass (requires Jemmy)","qty":1},{"name":"Crazy Straw","qty":2},{"name":"Crop Top (requires Jemmy)","qty":1},{"name":"Diving Gloves","qty":1},{"name":"Ecstasy (requires Jemmy)","qty":1},{"name":"First Aid Kit (requires Jemmy)","qty":1},{"name":"Fishing Rod","qty":1},{"name":"Flare Gun","qty":1},{"name":"Flippers (requires Jemmy)","qty":1},{"name":"Glock 17","qty":1},{"name":"Handkerchief","qty":1},{"name":"Hydrochloric Acid","qty":1},{"name":"LSD","qty":2},{"name":"MP3 Player","qty":1},{"name":"Net","qty":1},{"name":"Plain Silver Ring","qty":1},{"name":"Rope","qty":1},{"name":"Sextant (requires Jemmy)","qty":1},{"name":"Shampoo","qty":1},{"name":"Shaving Foam","qty":1},{"name":"Shovel","qty":1},{"name":"Slingshot (requires Jemmy)","qty":1},{"name":"Snorkel (requires Jemmy)","qty":1},{"name":"Snowboard","qty":1},{"name":"Soccer Ball (requires Flashlight)","qty":1},{"name":"Spear","qty":1},{"name":"Speedo","qty":1},{"name":"Tank Top","qty":1},{"name":"Tin Can (requires Jemmy)","qty":1},{"name":"Towel","qty":1},{"name":"Trainers","qty":1},{"name":"Trout (requires Jemmy)","qty":1},{"name":"Wetsuit (requires Flashlight or Jemmy)","qty":1},{"name":"Window Breaker (requires Jemmy)","qty":1},{"name":"Yucca Plant (requires Flashlight)","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Bungalow","items":[{"name":"N/A","qty":1},{"name":"Bag of Candy Kisses","qty":2},{"name":"Blank DVDs","qty":1},{"name":"Bleach","qty":1},{"name":"Bottle of Beer","qty":6},{"name":"Box of Chocolate Bars","qty":1},{"name":"Box of Sweet Hearts","qty":1},{"name":"Bucket","qty":1},{"name":"Butterfly Knife","qty":1},{"name":"Cannabis","qty":1},{"name":"Construction Helmet","qty":1},{"name":"Crockpot","qty":1},{"name":"DVD Player","qty":1},{"name":"Ecstasy","qty":2},{"name":"Game Console","qty":1},{"name":"Gasoline","qty":1},{"name":"Glow Stick","qty":2},{"name":"Gold Ring","qty":1},{"name":"Jacket","qty":1},{"name":"Laptop (requires Window Breaker)","qty":1},{"name":"Lollipop","qty":1},{"name":"Melatonin","qty":1},{"name":"Microwave","qty":1},{"name":"Morphine","qty":1},{"name":"Mountie Hat","qty":1},{"name":"Oxygen Tank","qty":1},{"name":"Television","qty":1},{"name":"Pearl Necklace","qty":1},{"name":"Perfume (requires Flashlight)","qty":5},{"name":"Plain Silver Ring","qty":1},{"name":"S&W Revolver","qty":1},{"name":"Safety Boots","qty":1},{"name":"Sapphire Ring","qty":1},{"name":"Stainless Steel Watch","qty":1},{"name":"Tampon","qty":6},{"name":"Toothpaste","qty":1},{"name":"Yoga Pants","qty":1},{"name":"Zip Wallet","qty":1}]},{"target":"Cottage","items":[{"name":"N/A","qty":1},{"name":"Bottle of Beer","qty":6},{"name":"Bottle of Minty Mayhem","qty":2},{"name":"Bottle of Sake","qty":4},{"name":"Bottle of Tequila","qty":1},{"name":"Cell Phone","qty":1},{"name":"Cricket Bat","qty":1},{"name":"Dart Board","qty":1},{"name":"Erotic DVD","qty":1},{"name":"Desert Eagle","qty":1},{"name":"Diamond Ring","qty":2},{"name":"Game Console","qty":1},{"name":"Gold Necklace","qty":1},{"name":"Handcuffs","qty":1},{"name":"Hiking Boots","qty":1},{"name":"Kabuki Mask","qty":2},{"name":"Laptop","qty":1},{"name":"Leather Bullwhip","qty":1},{"name":"Leather Gloves","qty":1},{"name":"Lockpicks","qty":1},{"name":"Microwave","qty":1},{"name":"Model Space Ship","qty":1},{"name":"Ninja Claws","qty":1},{"name":"Ninja Star","qty":1},{"name":"Pepper Spray","qty":1},{"name":"Perfume","qty":1},{"name":"Picture Frame","qty":1},{"name":"Plain Silver Ring","qty":1},{"name":"Printer","qty":1},{"name":"Receipt","qty":1},{"name":"RS232 Cable","qty":1},{"name":"Sewing Kit","qty":1},{"name":"Spy Camera","qty":1},{"name":"Television","qty":1},{"name":"Typewriter","qty":1},{"name":"Vicodin","qty":5}]},{"target":"Farmhouse","items":[{"name":"N/A","qty":1},{"name":"Axe","qty":1},{"name":"Benelli M4 Super (requires Window Breaker)","qty":1},{"name":"Bolt Cutters","qty":1},{"name":"Bottle of Beer","qty":6},{"name":"Bottle of Champagne","qty":1},{"name":"Bottle of Stinky Swamp Punch","qty":2},{"name":"Bottle of Tequila","qty":1},{"name":"C4 Explosive (requires Flashlight)","qty":1},{"name":"Cannabis (requires Flashlight)","qty":5},{"name":"Can of Goose Juice","qty":2},{"name":"CD Player","qty":1},{"name":"Chainsaw","qty":1},{"name":"Cigar Cutter","qty":1},{"name":"Cobra Derringer","qty":1},{"name":"Cosmetics Case","qty":1},{"name":"Crockpot","qty":1},{"name":"Drill","qty":1},{"name":"Fertilizer","qty":2},{"name":"First Aid Kit","qty":1},{"name":"Gasoline","qty":1},{"name":"Grain","qty":1},{"name":"Hammer","qty":1},{"name":"Horseshoe (requires Window Breaker)","qty":7},{"name":"Igniter Cord","qty":2},{"name":"Ithaca 37","qty":1},{"name":"Jemmy (requires Window Breaker)","qty":1},{"name":"Kama","qty":1},{"name":"Kitchen Knife","qty":1},{"name":"Leather Bullwhip","qty":1},{"name":"Lipstick","qty":1},{"name":"Microwave","qty":1},{"name":"Morphine","qty":4},{"name":"Pack of Cuban Cigars","qty":1},{"name":"Peplum Top","qty":1},{"name":"Permanent Marker","qty":1},{"name":"Razor Wire","qty":1},{"name":"Remote Detonator","qty":1},{"name":"Rope","qty":1},{"name":"Safety Boots","qty":1},{"name":"Skirt","qty":1},{"name":"Tractor Part","qty":1},{"name":"Wheelbarrow","qty":1}]},{"target":"Lake House","items":[{"name":"Bag of Candy Kisses (requires Jemmy)","qty":4},{"name":"Benelli M4 Super","qty":1},{"name":"Binoculars","qty":1},{"name":"Boat Engine (requires Flashlight)","qty":1},{"name":"Bottle of Beer","qty":2},{"name":"Bottle of Champagne","qty":4},{"name":"Bottle of Champagne (requires Flashlight)","qty":2},{"name":"Bottle of Mistletoe Madness (requires Flashlight)","qty":2},{"name":"Bottle of Sake (requires Jemmy)","qty":4},{"name":"Bottle of Tequila (requires Jemmy)","qty":2},{"name":"Box of Bon Bons (requires Jemmy)","qty":3},{"name":"Box of Medical Supplies (requires Jemmy)","qty":1},{"name":"Bucket","qty":1},{"name":"Bushmaster Carbon 15 (requires Jemmy)","qty":1},{"name":"Cobra Derringer (requires Jemmy)","qty":1},{"name":"Croquet Set","qty":1},{"name":"Diamond Ring (requires Jemmy)","qty":3},{"name":"Diesel (requires Jemmy)","qty":2},{"name":"Empty Box (requires Flashlight)","qty":1},{"name":"Fireworks (requires Flashlight)","qty":4},{"name":"Fishing Rod","qty":1},{"name":"Flare Gun (requires Jemmy)","qty":1},{"name":"Flippers","qty":1},{"name":"Gold Watch (requires Jemmy)","qty":1},{"name":"Harpoon","qty":1},{"name":"Jade Buddha","qty":1},{"name":"Lipstick (requires Jemmy)","qty":1},{"name":"Net","qty":1},{"name":"Nodding Turtle","qty":1},{"name":"Oxygen Tank","qty":1},{"name":"Pearl Necklace (requires Jemmy)","qty":1},{"name":"Scissors","qty":1},{"name":"Sewing Kit","qty":1},{"name":"Silver Bead","qty":1},{"name":"Silver Coin","qty":1},{"name":"Silver Cutlery Set","qty":1},{"name":"Silver Necklace (requires Jemmy)","qty":2},{"name":"Snorkel","qty":1},{"name":"Soap on a Rope (requires Jemmy)","qty":1},{"name":"Sports Shades","qty":1},{"name":"Swiss Army Knife","qty":1},{"name":"Thimble","qty":1},{"name":"Vanity Hand Mirror (requires Jemmy)","qty":1},{"name":"Wetsuit","qty":1},{"name":"Window Breaker (requires Jemmy)","qty":1}]},{"target":"Luxury Villa","items":[{"name":"N/A","qty":1},{"name":"Axe","qty":1},{"name":"Bikini","qty":1},{"name":"Bleach","qty":1},{"name":"Boob Tube","qty":1},{"name":"Bottle of Beer","qty":1},{"name":"Bottle of Kandy Kane (requires Window Breaker)","qty":3},{"name":"Bottle of Tequila","qty":1},{"name":"Broom","qty":1},{"name":"Bucket","qty":1},{"name":"Cosmetics Case","qty":1},{"name":"Gold Necklace","qty":1},{"name":"Gold Ring","qty":1},{"name":"Gold Watch","qty":2},{"name":"Golf Club","qty":1},{"name":"Gym Shorts","qty":1},{"name":"Headphones","qty":1},{"name":"Heckler & Koch SL8","qty":1},{"name":"Hoe","qty":1},{"name":"Kabuki Mask","qty":1},{"name":"Leather Gloves","qty":1},{"name":"Lipstick","qty":1},{"name":"LSD","qty":2},{"name":"Melatonin","qty":2},{"name":"Mix CD","qty":1},{"name":"Mop","qty":1},{"name":"Old Wallet","qty":1},{"name":"Pearl Necklace","qty":1},{"name":"Pillow","qty":1},{"name":"Qsz-92","qty":1},{"name":"Scalp Massager","qty":1},{"name":"Shovel","qty":1},{"name":"Shrooms","qty":1},{"name":"Silver Cutlery Set","qty":1},{"name":"Silver Necklace","qty":2},{"name":"Speed","qty":1},{"name":"Spoon","qty":1},{"name":"Stash Box","qty":1},{"name":"Syringe","qty":1},{"name":"Television","qty":2},{"name":"Trainers","qty":2},{"name":"Vicodin","qty":2},{"name":"Vitamins","qty":7},{"name":"Wire Cutters","qty":1},{"name":"Xanax","qty":2},{"name":"Zip Wallet","qty":1}]},{"target":"Manor House","items":[{"name":"N/A","qty":1},{"name":"Bottle of Champagne","qty":6},{"name":"Cardigan","qty":1},{"name":"Chainsaw","qty":1},{"name":"Clippers","qty":1},{"name":"Clutch","qty":2},{"name":"Cosmetics Case","qty":1},{"name":"Ecstasy","qty":1},{"name":"Hoe","qty":1},{"name":"Horse's Head","qty":1},{"name":"Horseshoe","qty":1},{"name":"Jacket","qty":1},{"name":"Ship in a Bottle","qty":1},{"name":"Shovel","qty":1},{"name":"Silver Cutlery Set","qty":2},{"name":"Skirt","qty":1},{"name":"Sweater","qty":2},{"name":"Tampon","qty":4},{"name":"Taser","qty":1},{"name":"Travel Socks","qty":2},{"name":"Umbrella","qty":1},{"name":"Vicodin","qty":1}]},{"target":"Mobile Home","items":[{"name":"Bag of Bloody Eyeballs","qty":1},{"name":"Bag of Candy Kisses","qty":1},{"name":"Bag of Tootsie Rolls","qty":2},{"name":"Baseball Bat","qty":1},{"name":"Big Box of Chocolate Bars","qty":1},{"name":"Blowtorch","qty":1},{"name":"Bottle of Beer","qty":6},{"name":"Bottle of Tequila","qty":1},{"name":"Bunch of Flowers","qty":1},{"name":"Candle","qty":4},{"name":"Car Keys","qty":1},{"name":"Diamond Ring","qty":1},{"name":"Dozen Roses","qty":1},{"name":"Drill","qty":1},{"name":"DVD Player","qty":1},{"name":"Ecstasy","qty":2},{"name":"Fireworks","qty":3},{"name":"Fiveseven","qty":1},{"name":"Floor Cleaner","qty":1},{"name":"Fruitcake","qty":1},{"name":"Game Console","qty":1},{"name":"Glue","qty":1},{"name":"Headphones","qty":1},{"name":"Hockey Stick","qty":1},{"name":"Jacket","qty":1},{"name":"Jemmy","qty":1},{"name":"Jigsaw Puzzle","qty":1},{"name":"Kitchen Knife","qty":1},{"name":"Knuckle Dusters","qty":1},{"name":"Mouthwash","qty":1},{"name":"Nitrous Tank","qty":1},{"name":"Opium","qty":1},{"name":"PCP","qty":2},{"name":"Rope (Casing only)","qty":1},{"name":"Single Red Rose","qty":3},{"name":"Spoon","qty":1},{"name":"Syringe","qty":1},{"name":"Teddy Bear Plushie","qty":1},{"name":"Television","qty":1},{"name":"Vicodin","qty":4},{"name":"Vitamins","qty":7},{"name":"Yakitori Lantern","qty":1}]},{"target":"Secluded Cabin","items":[{"name":"N/A","qty":1},{"name":"Axe","qty":1},{"name":"Binoculars","qty":1},{"name":"Blowgun","qty":1},{"name":"Bone Saw","qty":1},{"name":"Bottle of Beer","qty":6},{"name":"Box of Chocolate Bars","qty":1},{"name":"Chainsaw","qty":1},{"name":"Compass","qty":1},{"name":"Crockpot","qty":1},{"name":"Crossbow (requires Jemmy)","qty":1},{"name":"Dagger","qty":1},{"name":"Fishing Rod","qty":1},{"name":"Flash Grenade","qty":2},{"name":"Full Body Armor","qty":1},{"name":"Hammer","qty":1},{"name":"Heckler & Koch SL8","qty":1},{"name":"Hiking Boots","qty":1},{"name":"Horseshoe","qty":2},{"name":"Hunting Trophy","qty":1},{"name":"Ice Pick","qty":1},{"name":"Igniter Cord","qty":1},{"name":"Kerosene","qty":2},{"name":"Ketamine","qty":3},{"name":"Leather Gloves","qty":1},{"name":"Lockpicks","qty":1},{"name":"Mountie Hat","qty":1},{"name":"Pepper Spray","qty":3},{"name":"Remote Detonator","qty":1},{"name":"SKS Carbine","qty":1},{"name":"Small First Aid Kit","qty":1},{"name":"Smoke Grenade (requires Jemmy)","qty":2},{"name":"Spy Camera","qty":1},{"name":"Stick of Dynamite","qty":2},{"name":"Taser","qty":1}]},{"target":"Suburban Home","items":[{"name":"Advent Calendar","qty":1},{"name":"Bag of Candy Kisses","qty":1},{"name":"Bag of Chocolate Truffles","qty":3},{"name":"Bag of Tootsie Rolls","qty":1},{"name":"Bandana","qty":1},{"name":"Bikini","qty":1},{"name":"Blanket","qty":3},{"name":"Bleach","qty":1},{"name":"Bo Staff","qty":1},{"name":"Boob Tube","qty":1},{"name":"Bottle of Tequila","qty":2},{"name":"Bunch of Flowers","qty":1},{"name":"Candle","qty":4},{"name":"Cannabis","qty":4},{"name":"Car Battery","qty":1},{"name":"Cardigan","qty":1},{"name":"Cell Phone","qty":1},{"name":"Christmas Wrapping Paper","qty":1},{"name":"Coat Hanger","qty":1},{"name":"Cobra Derringer","qty":1},{"name":"Cough Syrup","qty":1}]}],"arson":{"Fire Starters":{"columns":["Lighter","Ignites a fire."],"rows":[["Windproof Lighter","Improves Arson crime exp & skill gains by 5%. Ignites a fire."],["Molotov Cocktail","Ignites a fire within the least affected area. Unlocked after successfully completing: Recording Studio (Roast Beef). Target available at CS30."],["Flamethrower","Dangerously and unpredictably ignites a fire with high spread, visibility, and suspicion. Unlocked after successfully completing: Pest Control Hub (Bugging Me). Target available at CS80."]]},"Accelerants":{"columns":["Gasoline","Dangerously fuels a fire with high suspicion in Arson."],"rows":[["Diesel","Safely fuels a fire with high visibility in Arson. Reduces a target's ignition risk in Arson. Unlocked after successfully completing: Gas Station (Blown to High Heaven). Target available at CS15."],["Kerosene","Fuels a fire with low suspicion in Arson. Boosts a fire's momentum in a single area in Arson. Unlocked after successfully completing: Aircraft Hanger (Plane and Simple). Target available at CS40."],["Potassium Nitrate","Safely accelerates a fire within a confined area with low suspicion in Arson. Boosts a fire's intensity in a single area in Arson. Unlocked after successfully completing: Barn (The Bolted Horse) . Target available at CS10."],["Magnesium Shavings","Accelerates a fire within a confined area with high suspicion and visibility in Arson. Reduces the effect of firefighters and dampening in Arson. Unlocked after successfully completing: Firework Store (Sky High Prices) Target available at CS20."],["Thermite","Dangerously accelerates a fire within a confined area in Arson. Increases the rate of damage sustained by targets in Arson. Used by the Engineer role during the Gone Fission scenario. Used by the Saboteur roles during the Dish It Out scenario. Unlocked after successfully completing: Foundry (Hot Under the Collar) Target available at CS50."],["Oxygen Tank","Safely intensifies a fire with high spread in Arson. Boosts a fire's intensity across all areas in Arson. Unlocked after successfully completing: Dental Surgery (A Bitter Taste)"],["Methane Tank","Intensifies a fire with high spread in Arson. Reduces a fire's accumulated suspicion in Arson. Unlocked after successfully completing: Restroom (Shit Happens). Target available at CS25."],["Hydrogen Tank","Dangerously intensifies a fire with high spread in Arson. Spreads a fire's existing intensity and momentum across multiple areas in Arson. Unlocked after successfully completing: Homeless Camp (Bummed Out). Target available at CS70."]]},"Dampeners":{"columns":[],"rows":[["Blanket","Dangerously dampens a fire's intensity and momentum with high risk in Arson."],["Sand","Dampens a fire's intensity and momentum with medium risk in Arson. Unlocked after successfully completing: Raceway (Finish Line). Target available at CS60."],["Fire Extinguisher","Safely dampens a fire's intensity and momentum with low risk in Arson. Unlocked after successfully completing: Fire Station (???). Target available at CS90."]]},"Character introductions":{"columns":["Skill","Target","Unlocks"],"rows":[["4","Shack (Cut to the Chase)","Chase Swindlehurst"],["5","Bordello (Hell Fire)","Marvelous Mudenda"],["48","Bookies (Improving the Odds)","Denise David"],["51","Clock Tower (Cooking Time)","Ethan McChad"]]},"Unlocking new igniters, accelerants and dampeners":{"columns":["Skill","Target","Unlocks"],"rows":[["5","Dental Surgery (A Bitter Taste)","Oxygen Tank"],["10","Barn (The Bolted Horse","Potassium Nitrate"],["15","Gas Station (Blown to High Heaven)","Diesel"],["20","Firework Store (Sky High Prices)","Magnesium Shavings"],["25","Restroom (Shit Happens)","Methane Tank"],["30","Recording Studio (Roast Beef)","Molotov Cocktail"],["40","Aircraft Hanger (Plane and Simple)","Kerosene"],["50","Foundry (Hot Under the Collar)","Thermite"],["60","Raceway (Finish Line)","Sand"],["70","Homeless Camp (Bummed Out)","Hydrogen Tank"],["80","Pest Control Hub (Bugging Me)","Flamethrower"],["90","Fire Station","Fire Extinguisher"]]}},"scamming":{"Scam Types":{"columns":["Scam Type","Crime Skill Required","Min Profit","Max Profit"],"rows":[["Delivery","None","$300","$4,050"],["Family","None","$9,000","$60,750"],["Prize","None","$6,000","$40,500"],["Charity","20","$15,000","$101,500"],["Tech support","20","$22,500","$121,500"],["Vacation","40","$21,000","$283,500"],["Tax","40","$33,750","$364,500"],["Advance-fee","60","$36,000","$486,000"],["Job","60","$30,000","$405,000"],["Romance","80","$72,000","$3,240,000"],["Investment","80","$78,000","$3,510,000"]]}},"cracking":{"Rig":{"columns":["Rig Components","","",""],"rows":[["CPU","Processing Unit","Consumes 70W, delivers 30,000 MIPS. Generates high heat. Standard overclocking capabilities."],["eCPU","Processing Unit","Consumes 30W, delivers 25,000 MIPS. Generates low heat. Limited overclocking capabilities."],["HPCPU","Processing Unit","Consumes 150W, delivers 50,000 MIPS. Generates very high heat. Enhanced overclocking capabilities."],["Computer Fan","Cooling","Consumes 5W, provides cooling across a broad area."],["Water Block","Cooling","Offers moderate cooling in a confined area."],["Heat Sink","Cooling","Draws heat away from directly adjacent components."],["PSU","Power Supply","Supplies 750W of power. Generates moderate heat."]]}},"disposal":{"Methods":{"columns":["Disposal Methods","","",""],"rows":[["Method","Explanation","Nerve Cost","Remarks"],["Abandoning","Drop the object somewhere around the city","6","No extra items needed unless job requires"],["Burying","Dig a hole and bury the object in it","8","Requires a Shovel (reusable)"],["Burning","Incinerate the object using gasoline","10","Consumes Gasoline"],["Sinking","Throw the object into a body of water","12","No extra items needed unless job requires"],["Dissolving","Dissolve the object using a strong acid","14","Consumes Hydrochloric Acid"]]}}};

  var CD = RC.crimeData;
  var PICK_ITEMS = CD.pickpocket.map(function (t) { return t.items; });
  var BURG_ITEMS = CD.burglary.map(function (t) { return t.items; });
  function dollars(v) { return Number(String(v).replace(/[^0-9.-]/g, "")) || 0; }
  var SCAM_ROWS = CD.scamming["Scam Types"].rows;
  var SCAM_PROFIT = SCAM_ROWS.map(function (r) {
    return { name: r[0], skill: r[1] === "None" ? 0 : Number(r[1]) || 0, min: dollars(r[2]), max: dollars(r[3]) };
  });

  CD.APPROACH_ODDS = {
    search_for_cash: [0.15, 0.91, 0.51, 0.23, 0.25, 0.45],
    bootlegging: [0.85, 0.80, 0.75, 0.90],
    graffiti: [0.78, 0.78, 0.70, 0.72, 0.68, 0.64, 0.60],
    shoplifting: [0.82, 0.80, 0.78, 0.74, 0.72, 0.68, 0.62, 0.58],
    pickpocketing: [0.86, 0.84, 0.82, 0.80, 0.78, 0.76, 0.74, 0.72, 0.70, 0.68, 0.66, 0.64, 0.62, 0.60, 0.58, 0.56, 0.54, 0.52, 0.50, 0.48, 0.46, 0.44],
    card_skimming: [0.65, 0.62, 0.70],
    burglary: [0.75, 0.70, 0.80, 0.60],
    hustling: [0.70, 0.65],
    disposal: [0.85, 0.82, 0.80, 0.78, 0.75],
    cracking: [0.55, 0.50],
    forgery: [0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70],
    scamming: [0.80, 0.70],
    arson: [0.68, 0.66, 0.64, 0.70, 0.70, 0.80]
  };

  CD.APPROACH_CASH = {
    search_for_cash: [[15, 80], [15, 80], [15, 80], [15, 80], [15, 80], [15, 80]],
    bootlegging: [[0, 0], [180, 360], [0, 0], [0, 0]],
    graffiti: [[80, 220], [90, 240], [70, 190], [85, 230], [95, 250], [110, 280], [120, 300]],
    shoplifting: [[120, 400], [110, 360], [130, 420], [160, 520], [140, 460], [180, 600], [220, 760], [240, 820]],
    pickpocketing: [[60, 260], [80, 300], [90, 340], [50, 220], [40, 180], [45, 190], [35, 160], [40, 170], [120, 420], [30, 140], [55, 240], [35, 150], [45, 180], [140, 480], [150, 520], [60, 260], [100, 380], [90, 350], [50, 220], [80, 320], [60, 280], [70, 300]],
    card_skimming: [[0, 0], [200, 900], [0, 0]],
    burglary: [[0, 0], [0, 0], [0, 0], [300, 1200]],
    hustling: [[0, 0], [100, 500]],
    disposal: [[150, 600], [180, 720], [200, 800], [220, 900], [250, 1000]],
    cracking: [[200, 900], [180, 800]],
    forgery: [[150, 700], [160, 740], [170, 780], [180, 820], [190, 860], [200, 900], [210, 940], [220, 980], [230, 1020], [240, 1060], [250, 1100], [260, 1140], [270, 1180], [280, 1220], [290, 1260], [300, 1300], [310, 1340], [320, 1380], [330, 1420]],
    scamming: [[0, 0], [300, 4050]],
    arson: [[250, 900], [180, 700], [200, 760], [220, 820], [240, 880], [260, 940]]
  };

  CD.APPROACH_ITEMS = {
    search_for_cash: [[], [], [], [], [], []],
    bootlegging: [[], [], [], []],
    graffiti: [[], [], [], [], [], [], []],
    shoplifting: [[], [], [], [], [], [], [], []],
    pickpocketing: PICK_ITEMS,
    card_skimming: [[], [], []],
    burglary: BURG_ITEMS,
    hustling: [[], []],
    disposal: [[], [], [], [], []],
    cracking: [[], []],
    forgery: [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []],
    scamming: [[], SCAM_PROFIT],
    arson: [[{ name: "Windproof Lighter", qty: 1 }], [{ name: "Gasoline", qty: 1 }], [{ name: "Diesel", qty: 1 }], [{ name: "Kerosene", qty: 1 }], [{ name: "Blanket", qty: 1 }], [{ name: "Sand", qty: 1 }]]
  };

  CD.JAIL_RANGES = {
    search_for_cash: [[45, 180], [45, 180], [45, 180], [45, 180], [45, 180], [45, 180]],
    bootlegging: [[114, 182], [104, 210], [60, 180], [30, 120]],
    graffiti: [[34, 68], [90, 191], [60, 180], [60, 180], [60, 180], [60, 323], [60, 240]],
    shoplifting: [[37, 920], [33, 240], [58, 959], [53, 101], [40, 600], [40, 600], [40, 600], [40, 600]],
    pickpocketing: [[195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360], [195, 360]],
    card_skimming: [[60, 180], [240, 420], [60, 180]],
    burglary: [[90, 300], [90, 300], [90, 300], [90, 300]],
    hustling: [[30, 120], [44, 108]],
    disposal: [[50, 206], [146, 667], [43, 164], [34, 1056], [56, 259]],
    cracking: [[196, 383], [196, 383]],
    forgery: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    scamming: [null, null],
    arson: [[375, 1005], [60, 240], [60, 240], [375, 1005], [375, 1005], [60, 240]]
  };

  CD.APPROACH_GATES = {
    search_for_cash: [null, null, null, { item: "Metal Detector" }, { item: "Cemetery Key" }, { crimeLevel: 75 }],
    bootlegging: [null, null, { crimeLevel: 50 }, null],
    graffiti: [null, null, null, { crimeLevel: 25 }, { crimeLevel: 50 }, { crimeLevel: 75 }, { crimeLevel: 100 }],
    shoplifting: [null, null, null, null, null, null, null, null],
    pickpocketing: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    card_skimming: [null, null, null],
    burglary: [null, null, null, null],
    hustling: [null, null],
    disposal: [null, { item: "Shovel" }, { item: "Gasoline" }, null, { item: "Hydrochloric Acid" }],
    cracking: [null, null],
    forgery: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    scamming: [null, null],
    arson: [null, null, null, null, null, null]
  };

  CD.ENHANCERS = {
    search_for_cash: "Glasses",
    bootlegging: "High-Speed Drive",
    graffiti: "Paint Mask",
    shoplifting: "Mountain Bike",
    pickpocketing: "Cut-Throat Razor",
    card_skimming: "Duct Tape",
    burglary: "Flashlight",
    hustling: "Megaphone",
    disposal: "Latex Gloves",
    cracking: "Office Chair",
    forgery: "Magnifying Glass",
    scamming: "Ergonomic Keyboard",
    arson: "Windproof Lighter"
  };

  CD.LOCKED_CELLS = 3;

  CD.CRIME_UI = {
    bootlegging: { genres: ["Action", "Comedy", "Drama", "Fantasy", "Horror", "Romance", "Thriller", "Sci-Fi"] },
    sprayPaints: ["Black", "Red", "Pink", "Purple", "Blue", "Green", "White", "Orange"],
    // Shops closed today: drawn with a no-entry mark instead of a button.
    closedShops: ["Super Store", "Jewelry Store"],
    hustleGames: ["Cornhole", "Snail Racing", "Find the Lady", "Shell Game"],
    hustleLocked: [{ name: "Shill", level: 60 }, { name: "Pickpocket", level: 80 }],
    // source: wiki Card Skimming - locations and unlock levels.
    cardLocations: [
      { name: "Bus Station", level: 1 }, { name: "Subway Station", level: 1 },
      { name: "College Campus", level: 1 }, { name: "Post Office", level: 1 },
      { name: "Gas Station", level: 25 }, { name: "Airport Terminal", level: 50 },
      { name: "Casino Lobby", level: 75 }, { name: "Bank Branch", level: 100 }
    ],
    // source: wiki Disposal - jobs and methods. Nerve costs are Torn's measured
    // Disposal buttons: Abandon 6, Bury 8, Burn 10, Sink 12, Dissolve 14.
    disposalMethods: [
      { name: "Abandon", nerve: 6 }, { name: "Bury", nerve: 8 }, { name: "Burn", nerve: 10 },
      { name: "Sink", nerve: 12 }, { name: "Dissolve", nerve: 14 }
    ],
    disposalJobs: [
      { name: "General Waste", methods: [0, 1, 2, 3, 4] },
      { name: "General Waste", methods: [0, 1, 2, 3, 4] },
      { name: "Building Debris", methods: [0, 1, 3] },
      { name: "Building Debris", methods: [0, 1, 3] },
      { name: "Old Furniture", methods: [0, 1, 2, 3, 4] },
      { name: "Old Furniture", methods: [0, 1, 2, 3, 4] },
      { name: "Old Furniture", methods: [0, 1, 2, 3, 4] },
      { name: "Industrial Waste", methods: [0, 1, 3] }
    ],
    disposalWaste: ["General Waste", "Building Debris", "Old Furniture", "Industrial Waste", "Dissolving Waste"],
    scamTypes: SCAM_PROFIT,
    // source: wiki Arson - the fourteen jobs in Torn's measured order. Payout uses
    // the wiki's stated Arson range $600-$160,000; the per-job range is not
    // published, so it is not invented here.
    arsonTargets: [
      { name: "Hunting Lodge (Hide and Seek)", property: "Hunting Lodge", site: "Hide and Seek", action: "breach", nerve: 3, min: 600, max: 160000 },
      { name: "Bazaar (Anon Starter)", property: "Bazaar", site: "Anon Starter", action: "breach", nerve: 3, min: 600, max: 160000 },
      { name: "Forgery Workshop (Fire Sale)", property: "Forgery Workshop", site: "Fire Sale", action: "breach", nerve: 3, min: 600, max: 160000 },
      { name: "Cottage (A Hot Lead)", property: "Cottage", site: "A Hot Lead", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Suburban Home (Twisted Firestarter)", property: "Suburban Home", site: "Twisted Firestarter", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Adult Store (Oh God, Yes)", property: "Adult Store", site: "Oh God, Yes", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Bazaar (Bang For Your Buck)", property: "Bazaar", site: "Bang For Your Buck", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Ranch (The Empyre Strikes Back)", property: "Ranch", site: "The Empyre Strikes Back", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Mobile Home (Cooked and Burned)", property: "Mobile Home", site: "Cooked and Burned", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Shack (Cut to the Chase)", property: "Shack", site: "Cut to the Chase", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Cottage (Fan the Flames)", property: "Cottage", site: "Fan the Flames", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Suburban Home (Cold Feet)", property: "Suburban Home", site: "Cold Feet", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Fertilizer Plant (Boom Industry)", property: "Fertilizer Plant", site: "Boom Industry", action: "inquire", nerve: 0, min: 600, max: 160000 },
      { name: "Waste Facility (Taking out the Trash)", property: "Waste Facility", site: "Taking out the Trash", action: "inquire", nerve: 0, min: 600, max: 160000 }
    ],
    // source: wiki Forgery - nineteen projects in the four level tiers.
    forgeryProjects: [
      { name: "Driver's License", level: 1, steps: 4, price: 5000 },
      { name: "Parking Permit", level: 1, steps: 4, price: 6500 },
      { name: "Concert Ticket", level: 1, steps: 4, price: 3250 },
      { name: "Collection Bucket", level: 1, steps: 5, price: 9500 },
      { name: "Diploma", level: 25, steps: 4, price: 50000 },
      { name: "Birth Certificate", level: 25, steps: 5, price: 62500 },
      { name: "License Plate", level: 25, steps: 6, price: 95000 },
      { name: "Ordination Certificate", level: 25, steps: 5, price: 80000 },
      { name: "Court Order", level: 25, steps: 5, price: 55000 },
      { name: "Skeleton Key", level: 50, steps: 5, price: 80000 },
      { name: "Prescription", level: 50, steps: 5, price: 75000 },
      { name: "Travel Visa", level: 50, steps: 5, price: 122500 },
      { name: "ID Badge", level: 50, steps: 5, price: 0 },
      { name: "Medical License", level: 50, steps: 5, price: 85000 },
      { name: "Bank Check", level: 75, steps: 5, price: 180000 },
      { name: "Police Badge", level: 75, steps: 5, price: 230000 },
      { name: "ATM Key", level: 75, steps: 5, price: 0 },
      { name: "Passport", level: 75, steps: 5, price: 580000 },
      { name: "Government Contract", level: 75, steps: 5, price: 175000 }
    ],
    crackingApps: ["My Computer", "VeilVPN", "Jobs", "Connect", "Terminal", "Netscan"],
    crackingReqs: ["Personal Computer or Laptop required", "Introduction to Computing module required"],
    // Required item cells for Search for Cash, from Torn's measured states.
    requiredItems: { search_for_cash: { 3: "Metal Detector", 4: "Cemetery Key" } },
    // Issue #136: Shoplifting row states. UNVERIFIED: the notoriety values per
    // shop and the slot counts are ours; Super Store's green security state is
    // the one measured on Torn. Nothing in Shoplifting animates.
    shoplifting: {
      notoriety: [0.18, 0.35, 0.42, 0.66, 0.28, 0.52, 0.74, 0.58],
      slots: [1, 2, 1, 2, 2, 1, 2, 1],
      security: { "Super Store": "green" }
    },
    // UNVERIFIED: 78% has no documented meaning; shown on East Side and West Side only.
    graffitiPct: { "East Side": 78, "West Side": 78 },
    // Fictional email previews shown in the Scamming banner. Copy is ours.
    emails: [
      { from: "delivery@parcel-alert.example", subject: "Your parcel is held", body: "A small fee releases the package today." },
      { from: "family.help@mailbox.example", subject: "Urgent: gift for the family", body: "Please keep this between us for now." },
      { from: "prize.desk@lucky-draw.example", subject: "You have won a prize", body: "Claim it before the office closes." },
      { from: "accounts@city-bank.example", subject: "Unusual sign-in", body: "Confirm your details to keep the account open." },
      { from: "holiday@sun-resort.example", subject: "Free weekend stay", body: "A short survey secures the booking." },
      { from: "support@tech-help.example", subject: "Your computer is at risk", body: "Call the helpline to remove the warning." }
    ],
    // source: wiki cash ranges for Search for Cash and the three known shops.
    // source: wiki Search for Cash - unique outcome counts per subcrime.
    searchUniques: [2, 7, 7, 9, 4, 5],
    cashRanges: {
      search_for_cash: [[7, 500], [1, 4820], [6, 2400], [3, 4000], [29, 690], [5, 316]],
      shoplifting: { "Bits 'n' Bobs": "$5 - $4,981", "Jewelry Store": "$500 - $3,890", "Sally's Sweet Shop": "Candy items" }
    },
    criminalRecordCategories: ["Vandalism", "Theft", "Counterfeiting", "Fraud", "Illicit Services", "Cybercrime", "Extortion", "Illegal Production"]
  };
})(typeof window !== "undefined" ? window : globalThis);
