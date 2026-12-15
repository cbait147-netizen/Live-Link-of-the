/* M34 - systems/places.js
 *
 * The twenty-four Torn city places that had no page in this city (issue #60),
 * in the issue's own order: Pharmacy, Big Al's Gun Shop, Dump, Recycling
 * Center, Pawn Shop, Loan Shark, Docks, Bits 'n' Bobs, Super Store, Print
 * Store, Cyber Force, Jewelry Store, Nikeh Performance, Sweet Shop (Sally's),
 * TC Clothing, Post Office, Estate Agents, City Hall, Staff, Player Committee,
 * Chronicle Archives, Community Center, Visitor Center, Donator House.
 *
 * Owns:  CONFIG, PLACES, PLACE_BY_ID, buy, sell, dumpSearch, dumpTrash,
 *        loanBorrow, loanRepay, dockBuy, dockSell, placeAction, itemById,
 *        the "placeBuy", "placeSell", "dumpSearch", "dumpTrash", "loanBorrow",
 *        "loanRepay", "dockBuy", "dockSell" and "placeNote" actions.
 * Needs: RC.util, RC.items, RC.gear, RC.actions, RC.clock, RC.events,
 *        RC.property, RC.racing, RC.education, RC.crimes.
 * Exposes: RC.places.
 *
 * Every shelf and buy-back row below is copied from the issue, which copied
 * the Torn wiki page named on each place. Figures the issue marks «not
 * published» are NOT invented in a table: they sit in CONFIG below, in one
 * visible block, each with a comment saying it is configurable and not from
 * Torn. Items the wiki does not give to a Torn shop are not added.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MIN = util.MIN, HOUR = util.HOUR, DAY = util.DAY;

  /* ------------------------------------------------------------------ CONFIG
     The figures Torn does not publish (the issue says so for each one), plus
     the two published totals the code needs as a name. Change a number here
     and every screen and action follows it. None of these is claimed to be a
     Torn number. */
  var CONFIG = {
    /* Issue #60: Big Al's Bunker link opens after spending 2,500 points in
       the Points Building (torn.com Points page, published). */
    BIG_AL_BUNKER_POINTS: 2500,
    /* Issue: "You cannot purchase more than 100 items per day" from the
       shops in the City's East Side (wiki City, published). */
    EAST_ALLOWANCE: 100,
    /* Issue: Dump opens at level 2 and each search costs 5 energy (published). */
    DUMP_LEVEL: 2,
    DUMP_ENERGY: 5,
    /* Not published: the Dump's item pool. Ours, configurable: the starter
       pool is the junk the Recycling Center buys. A player's trashed items
       join the pool, one type each, as the wiki's chance rule describes. */
    DUMP_STARTER: ["Bunch of Flowers", "Clippers", "Hard Drive",
      "Dozen Roses", "Single Red Rose", "Soap on a Rope", "Vitamins"],
    /* Not published: the Pawn Shop's Donator Pack price. The wiki says only
       "a static, below market price (which can be adjusted when necessary)".
       Ours, configurable: 0 means "not sold here yet". */
    PAWN_PACK_PRICE: 0,
    /* Published: Loan Shark 2.5% a week, cap 20% of crime earnings, max loan
       $2,500,000,000, 20% of crime money, cap fees at the loan amount, about
       eight weeks of unpaid fees before Duke attacks. */
    LOAN_WEEK_RATE: 0.025,
    LOAN_CRIME_SHARE: 0.20,
    LOAN_MAX: 2500000000,
    LOAN_ATTACK_WEEKS: 8,
    /* Not published: how much Duke's mug takes when he attacks. Ours,
       configurable: 25% of the wallet up to $50,000, from CONFIG only. */
    LOAN_ATTACK_TAKE_PCT: 0.25,
    LOAN_ATTACK_TAKE_CAP: 50000,
    /* Not published: the Sweet Shop's Trick or Treat basket price. Ours,
       configurable: null keeps the basket as an event note only. */
    HALLOWEEN_BASKET_PRICE: null,
    /* Published: Nikeh Performance unlocks on Sports Administration (course
       id from RC.education), four stat items cost $450,000,000 each and share
       a 6 hour cooldown. */
    NIKEH_COURSE: "spt2126",
    NIKEH_COOLDOWN_HOURS: 6,
    /* Published: Estate Agents rules from the Property page. */
    ESTATE_STAFF_FEE: "not published",
    /* Published: City Hall snapshot every 24 hours at 00:00 TCT. */
    CITY_HALL_SNAPSHOT_HOURS: 24
  };

  function rows(text) {
    var out = [], lines = String(text || "").split("\n"), i, parts;
    for (i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      parts = lines[i].split("|");
      out.push({ name: parts[0].trim(), price: Number(parts[1]), status: (parts[2] || "").trim() });
    }
    return out;
  }

  /* --------------------------------------------------------------- the places
     The issue's order is the array order. `kind` picks the screen shape. */
  var RAW = [
    { id: "pharmacy", name: "Pharmacy", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Pharmacy",
      summary: "A buy shelf and a sell-back shelf for medicine.",
      rules: [
        "You cannot sell back Disposable Mask and already filled blood bags.",
        "Though you can sell Neumune Tablet to Pharmacy, you cannot buy it from Pharmacy."
      ],
      notPublished: ["Button names."],
      buy: "Disposable Mask|5\nEmpty Blood Bag|15000\nEpinephrine|900000\nFirst Aid Kit|15000\nMelatonin|300000\nMorphine|20000\nSerotonin|1300000\nSmall First Aid Kit|7500\nTyrosine|600000",
      sell: "Empty Blood Bag|11250\nEphedrine Powder|27000\nEpinephrine|675000\nErgotamine Ampoule|20000\nFirst Aid Kit|7500\nInsulin|9000\nMelatonin|225000\nMorphine|10000\nNeumune Tablet|700000\nSafrole Oil|16000\nSerotonin|975000\nSmall First Aid Kit|3750\nTyrosine|450000" },
    { id: "bigal", name: "Big Al's Gun Shop", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Big_Al%27s_Gun_Shop",
      summary: "Guns, melee weapons and armour at fixed prices.",
      rules: [
        "Buying items from this shop is subject to the Daily Items Allowance.",
        "You can only purchase 1 non-stackable gun or armor per transaction.",
        "The Big Al's Bunker link appears after spending 2,500 points at the Points Building."
      ],
      notPublished: ["Button names.", "Shelf stock and its refill time."],
      maxPerTransaction: 1,
      bunker: true,
      buy: "Hammer|75\nBaseball Bat|200\nCrowbar|400\nGlock 17|400\nRaven MP25|550\nLeather Gloves|750\nPepper Spray|800\nLeather Boots|900\nRuger 57|975\nPen Knife|1000\nLeather Pants|1100\nLeather Helmet|1250\nKitchen Knife|1500\nButterfly Knife|1750\nBeretta M9|2000\nDagger|2250\nSawed-Off Shotgun|2400\nLeather Vest|2500\nUSP|2750\nChain Mail|4000\nBenelli M1 Tactical|4900\nMP5-Navy|5600\nHiking Boots|6700\nScimitar|8600\nP90|9800\nFiveseven|9950\nPolice Vest|10000\nXM8 Rifle|12500\nChainsaw|15000\nM4A1 Colt Carbine|19500\nMagnum|23000\nBenelli M4 Super|32000\nBulletproof Vest|50000\nM16 A2 Rifle|53000\nFull Body Armor|75000\nSteyr AUG|99500" },
    { id: "dump", name: "Dump", zone: "Red-Light", kind: "dump",
      wiki: "https://wiki.torn.com/wiki/Dump",
      summary: "Search the trash for what other players threw away.",
      rules: [
        "The Dump opens at level 2.",
        "A search costs 5 energy.",
        "Items trashed from the Items page go into the Dump and can be found by another player.",
        "Chances are based on how many different item types are in the Dump: with 333 types and one dumped donator pack, the chance is 1 in 334.",
        "Awareness does not affect the Dump.",
        "Awards: find 1,000 items, trash 5,000 items, trash an item worth $1,000,000 or more."
      ],
      notPublished: ["The item list that can appear, its rate, and any table."],
      buttons: ["Search the dump (5 energy)", "Trash an item"] },
    { id: "recycling", name: "Recycling Center", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Recycling_Center",
      summary: "Buys junk only. It sells nothing.",
      rules: [
        "Junk items where a player is more likely to get a high price on the Item Market are not accepted.",
        "Rows marked No longer bought stay on the table because the status is part of the rule."
      ],
      notPublished: ["Button names.", "The rule that decides junk (market value, no figure)."],
      note: "The issue says the table has 94 rows; the live wiki table returned 87 rows, 11 of them No longer bought.",
      buy: "",
      sortBuy: true,
      sell: "Afro Comb|30000\nBeach Ball|10\nBlanket|200|No longer bought\nBleaching Tray|200\nBunch of Flowers|3\nCar Battery|450\nCigar Cutter|300\nClippers|220\nCompass|1750\nCosmetics Case|200\nCrazy Straw|10\nCrockpot|600|No longer bought\nDaffodil|5\nDart Board|500\nDentures|2200\nDetergent|35\nDozen Roses|250\nDVD Player|25\nFamily Photo|1\nFire Hydrant|15000\nFishing Rod|8000\nFloor Cleaner|35\nFormaldehyde|125\nFuneral Wreath|75\nGarden Gnome|400|No longer bought\nGrain|150\nHard Drive|65\nHockey Stick|300\nHeadphones|250\nJade Buddha|10000\nJigsaw Puzzle|30\nLipstick|10\nLubricant|15\nMagazine|5\nManeki Neko|35000\nMayan Statue|350\nMicrowave|150\nMix CD|5\nModel Space Ship|13000\nModel Spine|4000\nMop|20\nMouthwash|10\nNodding Turtle|500\nNitrous Tank|350|No longer bought\nNotepad|10\nOxygen Tank|200\nPack of Cuban Cigars|295\nPack of Music CDs|20\nPaperclips|15|No longer bought\nPele Charm|1800\nPerfume|2000\nPersian Rug|22000\nPhone Card|30\nPicture Frame|200\nPlunger|25|No longer bought\nRazor Wire|4325\nRS232 Cable|15\nScalp Massager|700\nScrap Metal|50\nSensu|300\nSextant|15000\nShampoo|20\nShaving Foam|15\nShip in a Bottle|25000\nSilver Cutlery Set|2700\nSingle Red Rose|100\nSnowboard|4000\nSoap on a Rope|10\nSoccer Ball|30\nSpoon|3|No longer bought\nStamp Collection|30000\nStapler|20\nSteel Drum|1000\nSubway Pass|2000\nTampon|5|No longer bought\nTailor's Dummy|7500\nTin Can|1\nTire|90\nToothbrush|5|No longer bought\nToothpaste|5|No longer bought\nTowel|20\nTractor Part|6500\nTravel Mug|30\nUmbrella|75\nVitamins|50\nYakitori Lantern|3000\nYucca Plant|7500" },
    { id: "pawnshop", name: "Pawn Shop", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Pawn_Shop",
      summary: "A quick sale for Donator Packs and high-value items.",
      rules: [
        "Donator Packs sell at a static, below market price (which can be adjusted when necessary) — the number is not published.",
        "Since 04/06/2024 it no longer buys Points (it used to pay $45,000 a point)."
      ],
      notPublished: ["The Donator Pack price at the Pawn Shop.", "Button names."],
      buy: "",
      sell: "Donator Pack|0|Price not published (CONFIG.PAWN_PACK_PRICE)\nBearer Bond|90000\nCounterfeit Manga|70000\nPriceless Painting|70000000\nRaw Ivory|70000" },
    { id: "loanshark", name: "Loan Shark", zone: "Red-Light", kind: "loan",
      wiki: "https://wiki.torn.com/wiki/Loan_Shark",
      summary: "Duke lends cash against what you have earned from crimes.",
      rules: [
        "You can borrow up to 20% of the money you have earned from crimes.",
        "The cap rises as your credit rating improves by paying fees on time.",
        "Interest is 2.5% a week on the outstanding balance; the largest loan is $2,500,000,000.",
        "Duke only increases your fees until they match your current loan amount.",
        "After about 8 weeks of unpaid fees Duke starts to attack and place bounties. His attacks mug cash, and anything stolen is not taken off the loan.",
        "Duke's line: \"Duke's special rate is 2.5% interest every week… don't forget to pay me in four weeks\"."
      ],
      notPublished: ["The credit rating formula.", "Bounty and attack figures."] },
    { id: "docks", name: "Docks", zone: "East Side", kind: "docks",
      wiki: "https://wiki.torn.com/wiki/Docks",
      summary: "Buy the sixteen Docks cars and sell any car back.",
      rules: [
        "Sixteen cars are sold here, and every car is bought back at a different price.",
        "Some cars can be purchased here, not all cars are sold at the Docks. Occasionally some of them could be temporarily out of stock.",
        "Where the Docks page and the Cars page differ, the Docks page is used because it is the page for this place."
      ],
      notPublished: ["Button names.", "Stock and restock time."],
      carBuy: "Alpha Milano 156|14000\nBavaria X5|35000\nBedford Racer|9000\nChevalier CZ06|75000\nCoche Basurero|17500\nCosmos EX|40000\nEcho Quadrato|85000\nEdomondo S2|40000\nNano Pioneer|9500\nPapani Colé|11000\nSturmfahrt 111|95000\nTsubasa Impressor|55000\nVerpestung Sport|12500\nVolt MNG|38000\nVolt RS|55000\nÇagoutte 10-6|8000",
      carSell: "Alpha Milano 156|9000\nBavaria M5|43000\nBavaria X5|20000\nBavaria Z8|80000\nBedford Nova|8500\nBedford Racer|7000\nChevalier CVR|5600\nChevalier CZ06|50000\nCoche Basurero|11000\nColina Tanprice|22000\nCosmos EX|19000\nDart Rampager|69000\nEcho Quadrato|55000\nEcho R8|810000\nEcho S4|13000\nEdomondo ACD|23000\nEdomondo IR|15000\nEdomondo Localé|9000\nEdomondo NSX|40000\nEdomondo S2|21000\nInvader H3|21000\nKnight Firebrand|59000\nLambrini Torobravo|3600000\nLimoen Saxon|8000\nLolo 458|1075000\nMercia SLR|1900000\nNano Cavalier|27000\nNano Pioneer|7500\nOceania SS|25000\nPapani Colé|8000\nStormatti Casteon|1800000\nSturmfahrt 111|60000\nStålhög 860|5500\nTabata RM2|29000\nTrident|7000\nTsubasa Impressor|28000\nVeloria LFA|4700000\nVerpestung Insecta|7600\nVerpestung Sport|7300\nVita Bravo|8000\nVolt GT|150000\nVolt MNG|17000\nVolt RS|30000\nWeston Marlin 177|2100000\nWington GGU|32000\nYotsuhada EVX|27000\nZaibatsu GT-R|170000\nZaibatsu Macro|7500\nÇagoutte 10-6|6500" },
    { id: "bitsnbobs", name: "Bits 'n' Bobs", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Bits_%27n%27_Bobs",
      summary: "Cheap consumables: beer, flowers, plushies and bricks.",
      rules: ["Bits 'n' Bobs will regularly sell out of items, but will restock at its own fixed time."],
      notPublished: ["Stock and restock time.", "Button names."],
      buy: "Bottle of Beer|10\nBottle of Champagne|4500\nBox of Tissues|20\nBrick|5\nBunch of Black Roses|500\nBunch of Flowers|5\nDozen Roses|300\nFruitcake|30\nGasoline|95\nKitten Plushie|50\nLead Pipe|150\nPack of Cuban Cigars|400\nSheep Plushie|25\nSingle Red Rose|175\nSoap on a Rope|50\nTeddy Bear Plushie|30",
      sell: "" },
    { id: "superstore", name: "Super Store", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Super_Store",
      summary: "Electronics, Blank DVDs and Spy Cameras.",
      rules: [
        "Spy Cameras from here feed Card Skimming; Blank DVDs from here feed Bootlegging (Patch History)."
      ],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Personal Computer|1350\nRS232 Cable|30\nSpy Camera|130\nBlank DVDs|80",
      sell: "CD Player|20\nCell Phone|125\nClippers|220\nGame Console|200\nHard Drive|65\nHeadphones|250\nLaptop|400\nMicrowave|150\nMP3 Player|25\nRS232 Cable|15\nSpy Camera|80\nTelevision|250" },
    { id: "printstore", name: "Print Store", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Print_Store",
      summary: "Spray paints and forgery supplies, and buys forged documents.",
      rules: [
        "The Print Store purchases items produced through Forgery, except for the Credit Card, which is not forged but can still be sold here."
      ],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Spray Paint : Black|10\nSpray Paint : Blue|10\nSpray Paint : Pink|10\nSpray Paint : Green|10\nSpray Paint : White|10\nSpray Paint : Orange|10\nSpray Paint : Red|10\nSpray Paint : Purple|10\nGlue|15\nAdhesive Plastic|25\nCardstock|30\nCrushed Enamel|45\nPerforator|60\nFountain Pen|95\nToner|800\nLanyard|20",
      sell: "ATM Key|195000\nAdhesive Plastic|15\nBank Check|180000\nBirth Certificate|62500\nCardstock|25\nCollection Bucket|9500\nConcert Ticket|3250\nCourt Order|55000\nCredit Card|75\nCrushed Enamel|35\nDiploma|50000\nDriver's License|5000\nFountain Pen|60\nGlue|10\nGovernment Contract|175000\nID Badge|105000\nLanyard|15\nLicense Plate|95000\nMedical License|85000\nOrdination Certificate|80000\nParking Permit|6500\nPassport|580000\nPerforator|45\nPolice Badge|230000\nPrescription|75000\nSewing Kit|20\nSkeleton Key|80000\nTravel Visa|122500" },
    { id: "cyberforce", name: "Cyber Force", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Cyber_Force",
      summary: "Buys viruses and computer parts. It sells nothing right now.",
      rules: ["The wiki table says: currently no items available for purchase."],
      notPublished: ["Button names."],
      buy: "",
      sell: "Armored Virus|75000\nCPU|180\nComputer Fan|20\nECPU|255\nFirewalk Virus|100\nPSU|175\nPolymorphic Virus|4500\nSimple Virus|500\nStealth Virus|200000\nTunneling Virus|10000" },
    { id: "jewelry", name: "Jewelry Store", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Jewelry_Store",
      summary: "Rings on the shelf and seventeen valuables bought back.",
      rules: [],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Diamond Ring|5000\nGold Ring|530\nSapphire Ring|300\nPlain Silver Ring|100",
      sell: "Alexandrite Manchette|30000000\nAmbergris Lump|430000\nDiamond Ring|2700\nEmerald Plastron|70000000\nGold Necklace|185\nGold Ring|260\nGold Watch|225\nNatural Pearls|150000\nPearl Necklace|35\nPlain Silver Ring|55\nPlastic Watch|20\nRuby Brooch|130000000\nSapphire Ring|125\nSilver Necklace|95\nStainless Steel Watch|70\nTurtle Shell|98000\nUncut Diamonds|240000" },
    { id: "nikeh", name: "Nikeh Performance", zone: "East Side", kind: "nikeh",
      wiki: "https://wiki.torn.com/wiki/Nikeh_Performance",
      summary: "Stat boosters, unlocked by the Sports Administration course.",
      rules: [
        "Nikeh Performance is unlocked upon completing the Sports Administration course.",
        "Boxing Gloves $450,000,000: +1% Defense. Dumbbells $450,000,000: +1% Strength. Parachute $450,000,000: +1% Dexterity. Skateboard $450,000,000: +1% Speed.",
        "The four boosters share a 6 hour cooldown.",
        "Vitamins $80 are sold with no use."
      ],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Vitamins|80\nBoxing Gloves|450000000\nDumbbells|450000000\nParachute|450000000\nSkateboard|450000000",
      sell: "Bear Gall|35000\nPangolin Scales|205000\nShark Fin|66000\nTiger Bone Powder|70000\nVitamins|50\nWhale Meat|40000",
      boosts: { "Boxing Gloves": "defense", "Dumbbells": "strength", "Parachute": "dexterity", "Skateboard": "speed" } },
    { id: "sweetshop", name: "Sally's Sweet Shop", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Sally%27s_Sweet_Shop",
      summary: "Sally's candy counter (not the player company called Sweet Shop).",
      rules: [
        "The shop is Sally's Sweet Shop; the wiki page /wiki/Sweet_Shop is a player company.",
        "It regularly sells out and restocks at its own fixed time.",
        "During the Trick or Treat event, Halloween baskets may also be purchased.",
        "It does not buy: Bag of Reindeer Droppings, Birthday Cupcake, Chocolate Egg."
      ],
      notPublished: ["Stock and restock time.", "The Halloween basket price.", "Button names."],
      buy: "Box of Sweet Hearts|500\nBag of Chocolate Kisses|150\nLollipop|25",
      sell: "Bag of Bloody Eyeballs|5\nBag of Bon Bons|16\nBag of Candy Kisses|20\nBag of Chocolate Kisses|100\nBag of Chocolate Truffles|75\nBag of Humbugs|40\nBag of Sherbet|45\nBag of Tootsie Rolls|25\nBig Box of Chocolate Bars|20\nBox of Bon Bons|20\nBox of Chocolate Bars|15\nBox of Extra Strong Mints|22\nBox of Sweet Hearts|250\nJawbreaker|55\nLollipop|10\nPixie Sticks|50",
      eventNote: "Trick or Treat: Halloween baskets (1,000 baskets every 15 minutes in event data). Price not published — CONFIG.HALLOWEEN_BASKET_PRICE." },
    { id: "tcclothing", name: "TC Clothing", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/TC_Clothing",
      summary: "One bandana on the shelf and twenty-eight clothing items bought back.",
      rules: [],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Bandana|500",
      sell: "Bandana|300\nBikini|6000\nBloody Apron|5\nCoconut Bra|300000\nDiving Gloves|3000\nFestive Socks|17\nFlippers|7500\nJacket|40\nKabuki Mask|7000\nMediocre T-Shirt|7\nMountie Hat|22500\nPeg Leg|15\nProda Sunglasses|2000\nSanta Boots|80\nSanta Gloves|30\nSanta Hat|60\nSanta Jacket|120\nSanta Trousers|70\nSnorkel|15000\nSpeedo|4000\nSports Shades|3000\nStraitjacket|200\nSweater|25\nTank Top|32\nTrainers|35\nTrench Coat|325000\nWetsuit|20000\nWitch's Hat|75" },
    { id: "postoffice", name: "Post Office", zone: "East Side", kind: "shop",
      wiki: "https://wiki.torn.com/wiki/Post_Office",
      summary: "Boxes, wrapping paper and player parcels and presents.",
      rules: [
        "Steps: (1) buy an Empty Box, (2) put items in it from the Items page, (3) close it and pick Parcel or Present, (4) a Present needs Wrapping Paper, (5) go to the Post Office and enter the player's ID."
      ],
      notPublished: ["Button names.", "Stock and restock time."],
      buy: "Birthday Wrapping Paper|30\nChristmas Wrapping Paper|30\nGeneric Wrapping Paper|20\nEmpty Box|5",
      sell: "Birthday Wrapping Paper|20\nChristmas Wrapping Paper|20\nGeneric Wrapping Paper|15\nEmpty Box|3" },
    { id: "estateagents", name: "Estate Agents", zone: "Residential", kind: "estate",
      wiki: "https://wiki.torn.com/wiki/Estate_Agents",
      summary: "Buy, sell and move into property, and the tenancy market.",
      rules: [
        "Deals in buying and selling property; reached from the Properties tab or East Side.",
        "Rental Market: a landlord sets the term and price before acceptance; after that the price, term and upgrades cannot change.",
        "The vault is not allowed in a rented property.",
        "Rent is paid up front; there are staff fees on the tenant.",
        "Unpaid rent at the end of the tenancy goes to Duke."
      ],
      notPublished: ["Button names."] },
    { id: "cityhall", name: "City Hall", zone: "City Center", kind: "cityhall",
      wiki: "https://wiki.torn.com/wiki/City_Hall",
      summary: "The city's public statistics, a snapshot every 24 hours.",
      rules: [
        "This information is a snapshot of the city every 24 hours, some details may not be accurate.",
        "It updates at 00:00 TCT, not live.",
        "City Statistics ranges: 1 month / 3 months / 6 months / 1 year / 3 years / All.",
        "Sections: User · Item · Trading · Currency · Attacking · Job · Jail · Hospital · Drug · Travel · Bounty · Crime · Communication · Other."
      ],
      notPublished: ["The figures themselves depend on live play; no Torn table is copied."] },
    { id: "staff", name: "Staff", zone: "City Center", kind: "info",
      wiki: "https://wiki.torn.com/wiki/Staff",
      summary: "The game's administration, developers and staff.",
      rules: [
        "Sections: Administration (Chedburn, bogie, CloudJumper, PrincessJulie with their roles), Developers, Staff (Helper, Moderator, Officer…).",
        "If it is an issue or some advice then you're after, please ask your question to a Helper.",
        "Payment and support emails are listed on the page."
      ],
      notPublished: ["Exact roles and emails beyond the published list."],
      groups: [
        ["Administration", "Chedburn · bogie · CloudJumper · PrincessJulie"],
        ["Developers", "The development team"],
        ["Staff", "Helper · Moderator · Officer"]
      ],
      note: "This is an information page about the game team. This local city has no real team behind it; the page keeps the published structure and names." },
    { id: "committee", name: "Player Committee", zone: "City Center", kind: "info",
      wiki: "https://wiki.torn.com/wiki/Committee",
      summary: "The player committee under City Center.",
      rules: [
        "Role: balancing updates, interface experience, beta testing.",
        "Applications are rarely opened, in the announcement forums.",
        "Votes on contentious topics are advisory, not binding.",
        "The page shows member names."
      ],
      notPublished: ["Number of committee members."],
      note: "No member names are published in the issue, so none are invented here." },
    { id: "chronicle", name: "Chronicle Archives", zone: "City Center", kind: "chronicle",
      wiki: "",
      summary: "Read the city chronicles.",
      rules: [
        "The wiki has no page for this place.",
        "Listed in City Center on the City page and Template:City.",
        "The Historian award ('Read a chronicle') is tied to it."
      ],
      notPublished: ["The shape, count and any other reward."] },
    { id: "community", name: "Community Center", zone: "City Center", kind: "info",
      wiki: "",
      summary: "No Torn wiki page exists for this place.",
      rules: ["Listed in the City page only.", "All details are not published."],
      notPublished: ["Everything beyond the name and zone."],
      note: "The owner decides the content. This page keeps the place open and says what is not published." },
    { id: "visitor", name: "Visitor Center", zone: "City Center", kind: "info",
      wiki: "",
      summary: "No Torn wiki page exists for this place.",
      rules: ["Listed in the City page only.", "All details are not published."],
      notPublished: ["Everything beyond the name and zone."],
      note: "The owner decides the content. This page keeps the place open and says what is not published." },
    { id: "donator", name: "Donator House", zone: "Financial", kind: "info",
      wiki: "https://wiki.torn.com/wiki/Donator",
      summary: "Donator Packs and subscription, paid with real money.",
      rules: [
        "Donator Packs: $5.00 a pack, 31 days of Donator Status and 60 points; the pack appears as an item to use.",
        "Benefits: 60 Points · 150 energy bar · 5 energy every 10 minutes · Advanced search · Notebook · Donator forum · medals for cumulative days.",
        "Subscription: $4.85 a month or $48.50 a year → 31 days and 90 points every 31 days, Subscriber Rewards on the first of each month, a daily draw (10,000 / 5,000 / 2,500 / 1,000 / 1,000).",
        "Bitcoin gets a 20% discount."
      ],
      notPublished: ["No Donator House wiki page exists; the closest page is Donator."],
      note: "All of this is real money. This local city has no real payment, so the page is information only and nothing is sold." }
  ];

  /* --------------------------------------------------------- item resolution */
  var ITEMS = {};          /* id -> row for every item a place names */
  var NAME_ID = {};        /* normalized name -> id */
  var GEAR_NAME = {};

  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }

  (function () {
    var G = RC.gear;
    if (!G) return;
    (G.WEAPONS || []).forEach(function (w) { GEAR_NAME[norm(w.name)] = { id: w.id, type: "weapon" }; });
    (G.ARMOR || []).forEach(function (a) { GEAR_NAME[norm(a.name)] = { id: a.id, type: "armor" }; });
  })();

  /* Names that already exist in the items module (the 172-row city table or
     Torn's consumable table) keep that id so the bag, use/equip and the
     price curve all see one row. */
  var KNOWN = {
    "First Aid Kit": "fak", "Small First Aid Kit": "sfak", "Morphine": "morphine"
  };

  function itemRow(name, price, placeId) {
    var key = norm(name);
    if (NAME_ID[key]) return NAME_ID[key];
    var g = GEAR_NAME[key];
    if (g) {
      var grow = { id: g.id, name: name, type: g.type, weight: g.type === "weapon" ? 2.5 : 2.0,
        price: price, role: "equip", cat: g.type };
      ITEMS[g.id] = grow;
      NAME_ID[key] = g.id;
      return g.id;
    }
    var id = KNOWN[name] || slug(name);
    if (ITEMS[id]) { NAME_ID[key] = id; return id; }
    /* A row the city catalogue already holds with a different name gets a
       place-prefixed id so the two do not overwrite each other. */
    var existing = RC.items && RC.items.itemById ? RC.items.itemById(id) : null;
    if (existing && norm(existing.name) !== key) id = placeId + "_" + slug(name);
    if (ITEMS[id]) { NAME_ID[key] = id; return id; }
    var row = { id: id, name: name, type: "material", weight: 0.2, price: price,
      role: "sell", cat: "material", source: placeId };
    ITEMS[id] = row;
    NAME_ID[key] = id;
    return id;
  }

  var PLACES = [], PLACE_BY_ID = {};

  function build() {
    RAW.forEach(function (raw) {
      var p = { id: raw.id, name: raw.name, zone: raw.zone, kind: raw.kind, wiki: raw.wiki,
        summary: raw.summary, rules: raw.rules || [], notPublished: raw.notPublished || [],
        note: raw.note || "", eventNote: raw.eventNote || "", groups: raw.groups || [],
        buttons: raw.buttons || [], maxPerTransaction: raw.maxPerTransaction || 0,
        bunker: !!raw.bunker, boosts: raw.boosts || null,
        buy: rows(raw.buy), sell: rows(raw.sell), carBuy: [], carSell: [] };
      p.buy.forEach(function (r) { r.id = itemRow(r.name, r.price, p.id); r.priceLabel = r.price; });
      p.sell.forEach(function (r) { r.id = itemRow(r.name, r.price, p.id); r.status = r.status || ""; });
      rows(raw.carBuy).forEach(function (r) {
        r.id = carIdFor(r.name, r.price); p.carBuy.push(r);
      });
      rows(raw.carSell).forEach(function (r) {
        r.id = carIdFor(r.name, 0); p.carSell.push(r);
      });
      if (p.id === "pawnshop") {
        p.sell.forEach(function (r) {
          if (r.name === "Donator Pack") {
            r.price = CONFIG.PAWN_PACK_PRICE || 0;
            r.unpriced = !r.price;
            r.status = r.unpriced ? "Price not published" : "";
          }
        });
      }
      PLACES.push(p);
      PLACE_BY_ID[p.id] = p;
    });
    /* The dump's starter pool names become ids in the same registry. */
    CONFIG.DUMP_STARTER = CONFIG.DUMP_STARTER.map(function (n) { return itemRow(n, 1, "dump"); });
  }

  function carIdFor(name, price) {
    var list = (RC.racing && RC.racing.CARS) || [], i;
    for (i = 0; i < list.length; i++) if (norm(list[i].name) === norm(name)) return list[i].id;
    var id = slug(name);
    return id;
  }

  function itemById(id) {
    if (ITEMS[id]) return ITEMS[id];
    return null;
  }

  function placeById(id) { return PLACE_BY_ID[id] || null; }
  function isEast(p) { return p && p.zone === "East Side"; }
  function placeState(s) {
    if (!s.places || typeof s.places !== "object") s.places = {};
    var st = s.places;
    if (!st.east || typeof st.east !== "object") st.east = { day: "", count: 0 };
    if (typeof st.east.count !== "number") st.east.count = 0;
    if (typeof st.crimeEarnings !== "number") st.crimeEarnings = 0;
    if (!st.dump || !Array.isArray(st.dump)) st.dump = [];
    if (!st.loan || typeof st.loan !== "object") st.loan = { principal: 0, fees: 0, weeks: 0, unpaidWeeks: 0, attacks: 0, lastWeek: 0 };
    if (!st.nikehCooldown || typeof st.nikehCooldown !== "object") st.nikehCooldown = {};
    if (!st.notes || typeof st.notes !== "object") st.notes = {};
    return st;
  }

  function dayKeyOf(now) {
    return String(Math.floor(now / DAY));
  }

  function eastUsed(s, now) {
    var st = placeState(s), key = dayKeyOf(now || RC.env.now());
    if (st.east.day !== key) { st.east.day = key; st.east.count = 0; }
    return st.east.count;
  }

  /* ------------------------------------------------------------------ buying */
  function buy(s, placeId, itemId, qty) {
    qty = Math.max(1, Math.floor(Number(qty) || 1));
    var p = placeById(placeId);
    if (!p) throw new util.Fail("There is no such place.");
    var now = RC.env.now();
    /* Issue: when a Dirty Bomb goes off, the Airport and all of the East Side
       close except Estate Agents and the Points shop. The event is not built
       in this city yet; the rule reads s.dirtyBombUntil when a future event
       sets it, so the gate is here. */
    if (isEast(p) && s.dirtyBombUntil && now < s.dirtyBombUntil && p.id !== "estateagents") {
      throw new util.Fail("The East Side is closed after a dirty bomb.");
    }
    var row = null, i;
    for (i = 0; i < p.buy.length; i++) if (p.buy[i].id === itemId) row = p.buy[i];
    if (!row) throw new util.Fail("That shop does not sell that.");
    if (row.price <= 0) throw new util.Fail("That item has no published price yet.");

    /* Nikeh Performance: course gate, shared 6 hour cooldown for the four
       stat boosters, and the boost itself. */
    if (p.kind === "nikeh" && p.boosts && p.boosts[row.name]) {
      var done = (s.player && s.player.courses) || [];
      if (done.indexOf(CONFIG.NIKEH_COURSE) < 0) {
        throw new util.Fail("Nikeh Performance unlocks after the Sports Administration course.");
      }
      var st0 = placeState(s), until = st0.nikehCooldown[row.name] || 0;
      if (until > now) throw new util.Fail("That booster is still working. " + util.countdown(until) + " left.");
      var total0 = row.price * qty;
      if ((s.player.cash || 0) < total0) throw new util.Fail("Not enough cash.");
      s.player.cash -= total0;
      var stat = p.boosts[row.name];
      s.player.battle = s.player.battle || {};
      s.player.battle[stat] = Math.round((s.player.battle[stat] || 10) * 1.01 * 100) / 100;
      st0.nikehCooldown[row.name] = now + CONFIG.NIKEH_COOLDOWN_HOURS * HOUR;
      if (RC.events && RC.events.append) {
        RC.events.append(s, "info", "You used " + row.name + ": +1% " + stat + " for 6 hours.");
      }
      return { ok: true, place: p.id, item: row.id, qty: qty, total: total0, boost: stat };
    }

    if (p.maxPerTransaction && qty > p.maxPerTransaction) {
      throw new util.Fail("You can only purchase " + p.maxPerTransaction + " non-stackable gun or armor per transaction.");
    }
    if (isEast(p)) {
      var used = eastUsed(s, now);
      if (used + qty > CONFIG.EAST_ALLOWANCE) {
        throw new util.Fail("You cannot purchase more than " + CONFIG.EAST_ALLOWANCE + " items per day.");
      }
    }
    var total = row.price * qty;
    if ((s.player.cash || 0) < total) throw new util.Fail("Not enough cash.");
    s.player.cash -= total;
    if (isEast(p)) placeState(s).east.count += qty;
    RC.items.invAdd(s, row.id, qty);
    return { ok: true, place: p.id, item: row.id, qty: qty, total: total };
  }

  /* ----------------------------------------------------------------- selling */
  function sell(s, placeId, itemId, qty) {
    qty = Math.max(1, Math.floor(Number(qty) || 1));
    var p = placeById(placeId);
    if (!p) throw new util.Fail("There is no such place.");
    var itemRow = itemById(itemId);
    if (p.id === "pharmacy" && ((itemRow && itemRow.name === "Disposable Mask") || itemId === "blood")) {
      throw new util.Fail("You cannot sell back Disposable Mask and already filled blood bags.");
    }
    var row = null, i;
    for (i = 0; i < p.sell.length; i++) if (p.sell[i].id === itemId) row = p.sell[i];
    if (!row) throw new util.Fail("That place does not buy that.");
    if (row.status === "No longer bought") throw new util.Fail("The Recycling Center no longer buys that.");
    if (p.id === "pawnshop" && row.name === "Donator Pack" && !row.price) {
      throw new util.Fail("The Pawn Shop's Donator Pack price is not published yet (CONFIG.PAWN_PACK_PRICE).");
    }
    if (row.price <= 0) throw new util.Fail("That item has no buy-back price.");
    if (p.id === "pharmacy" && (row.name === "Disposable Mask" || row.id === "blood")) {
      throw new util.Fail("You cannot sell back Disposable Mask and already filled blood bags.");
    }
    if (p.id === "sweetshop") {
      var bad = ["Bag of Reindeer Droppings", "Birthday Cupcake", "Chocolate Egg"].map(norm);
      if (bad.indexOf(norm(row.name)) >= 0) throw new util.Fail("Sally's Sweet Shop does not buy that.");
    }
    if (RC.items.invCount(s, row.id) < qty) throw new util.Fail("You do not have that many.");
    var gross = row.price * qty;
    RC.items.invTake(s, row.id, qty);
    s.player.cash = (s.player.cash || 0) + gross;
    return { ok: true, place: p.id, item: row.id, qty: qty, gross: gross };
  }

  /* --------------------------------------------------------------------- dump */
  function dumpPool(s) {
    var st = placeState(s), seen = {}, out = [], i;
    for (i = 0; i < st.dump.length; i++) {
      if (!seen[st.dump[i]]) { seen[st.dump[i]] = 1; out.push(st.dump[i]); }
    }
    for (i = 0; i < CONFIG.DUMP_STARTER.length; i++) {
      if (!seen[CONFIG.DUMP_STARTER[i]]) { seen[CONFIG.DUMP_STARTER[i]] = 1; out.push(CONFIG.DUMP_STARTER[i]); }
    }
    return out;
  }

  function dumpSearch(s) {
    if ((s.player.level || 1) < CONFIG.DUMP_LEVEL) {
      throw new util.Fail("The Dump opens at level " + CONFIG.DUMP_LEVEL + ".");
    }
    if ((s.player.energy || 0) < CONFIG.DUMP_ENERGY) {
      throw new util.Fail("You need " + CONFIG.DUMP_ENERGY + " energy to search the Dump.");
    }
    s.player.energy -= CONFIG.DUMP_ENERGY;
    var pool = dumpPool(s), pick = pool[Math.floor((RC.env.rnd ? RC.env.rnd() : 0.5) * pool.length)] || pool[0];
    RC.items.invAdd(s, pick, 1);
    var row = itemById(pick);
    var text = "You found the item " + ((row && row.name) || pick) + " in the dump!";
    if (RC.events && RC.events.append) RC.events.append(s, "info", text);
    return { ok: true, item: pick, name: (row && row.name) || pick, energy: s.player.energy };
  }

  function dumpTrash(s, itemId, qty) {
    qty = Math.max(1, Math.floor(Number(qty) || 1));
    if (!itemId) throw new util.Fail("Pick an item to trash.");
    /* M42: a book cannot be traded, sold or dumped. */
    if (RC.books && RC.books.isBook(itemId)) throw new util.Fail("A book cannot be traded, sold or dumped.");
    if (RC.items.invCount(s, itemId) < qty) throw new util.Fail("You do not have that many.");
    var row = itemById(itemId) || (RC.items.itemById(itemId));
    RC.items.invTake(s, itemId, qty);
    var st = placeState(s);
    for (var i = 0; i < qty; i++) st.dump.push(itemId);
    if (RC.events && RC.events.append) {
      RC.events.append(s, "info", "You trashed " + ((row && row.name) || itemId) + " in the Dump.");
    }
    return { ok: true, item: itemId, qty: qty };
  }

  /* --------------------------------------------------------------- loan shark */
  function loanState(s) { return placeState(s).loan; }

  function creditLimit(s) {
    var st = placeState(s);
    return Math.min(CONFIG.LOAN_MAX, Math.floor(st.crimeEarnings * CONFIG.LOAN_CRIME_SHARE));
  }

  function loanBorrow(s, amount) {
    amount = Math.floor(Number(amount) || 0);
    if (!(amount > 0)) throw new util.Fail("Enter an amount to borrow.");
    var l = loanState(s), limit = creditLimit(s);
    if (l.principal + amount > limit) {
      throw new util.Fail("Duke can lend you up to " + "$" + limit.toLocaleString("en-US") + " (20% of your crime earnings).");
    }
    if (l.principal + amount > CONFIG.LOAN_MAX) throw new util.Fail("The largest loan Duke gives is $" + CONFIG.LOAN_MAX.toLocaleString("en-US") + ".");
    l.principal += amount;
    if (!l.lastWeek) l.lastWeek = RC.env.now();
    s.player.cash = (s.player.cash || 0) + amount;
    if (RC.events && RC.events.append) RC.events.append(s, "info", "You borrowed $" + amount.toLocaleString("en-US") + " from Duke.");
    return { ok: true, principal: l.principal, fees: l.fees, cash: s.player.cash };
  }

  function loanRepay(s, amount) {
    amount = Math.floor(Number(amount) || 0);
    var l = loanState(s);
    if (l.principal <= 0 && l.fees <= 0) throw new util.Fail("You do not owe Duke anything.");
    if (!(amount > 0)) amount = l.principal + l.fees;
    amount = Math.min(amount, (s.player.cash || 0));
    if (amount <= 0) throw new util.Fail("Not enough cash.");
    var payFees = Math.min(l.fees, amount);
    l.fees -= payFees;
    amount -= payFees;
    var payLoan = Math.min(l.principal, amount);
    l.principal -= payLoan;
    var paid = payFees + payLoan;
    s.player.cash -= paid;
    if (paid > 0) l.unpaidWeeks = 0;
    if (RC.events && RC.events.append) RC.events.append(s, "info", "You paid Duke $" + paid.toLocaleString("en-US") + ".");
    return { ok: true, paid: paid, principal: l.principal, fees: l.fees };
  }

  /* Weekly interest: 2.5% on the outstanding principal, fees capped at the
     principal amount, and after about 8 unpaid weeks Duke starts to attack. */
  function loanTick(s, dt, now) {
    var st = placeState(s), l = st.loan;
    if (l.principal <= 0 && l.fees <= 0) { l.lastWeek = now; return; }
    if (!l.lastWeek) l.lastWeek = now;
    var week = 7 * DAY;
    while (l.lastWeek + week <= now) {
      l.lastWeek += week;
      if (l.principal > 0) {
        var add = Math.max(1, Math.round(l.principal * CONFIG.LOAN_WEEK_RATE));
        l.fees = Math.min(l.principal, l.fees + add);
      }
      l.weeks += 1;
      l.unpaidWeeks += 1;
      if (l.unpaidWeeks >= CONFIG.LOAN_ATTACK_WEEKS) {
        l.attacks += 1;
        var take = Math.min(Math.floor((s.player.cash || 0) * CONFIG.LOAN_ATTACK_TAKE_PCT), CONFIG.LOAN_ATTACK_TAKE_CAP);
        s.player.cash = Math.max(0, (s.player.cash || 0) - take);
        if (RC.events && RC.events.append) {
          RC.events.append(s, "attack", "Duke sent collectors after " + CONFIG.LOAN_ATTACK_WEEKS + " weeks of unpaid fees. They took $" + take.toLocaleString("en-US") + ".");
        }
      }
    }
  }

  /* -------------------------------------------------------------------- docks */
  function dockCarBy(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function dockBuy(s, carId) {
    var p = placeById("docks");
    var row = dockCarBy(p.carBuy, carId);
    if (!row) throw new util.Fail("The Docks does not sell that car.");
    if ((s.player.cash || 0) < row.price) throw new util.Fail("Not enough cash.");
    s.player.cash -= row.price;
    var r = RC.racing.stateOf(s);
    var c = null, i;
    for (i = 0; i < RC.racing.CARS.length; i++) if (RC.racing.CARS[i].id === carId) c = RC.racing.CARS[i];
    var car = { key: RC.env.newId("car"), carId: carId, name: row.name,
      cls: (c && c.cls) || "D", tunes: [] };
    r.cars.push(car);
    return { ok: true, car: car, cost: row.price, cash: s.player.cash };
  }

  function dockSell(s, key) {
    var p = placeById("docks");
    var r = RC.racing.stateOf(s), car = null, i;
    for (i = 0; i < r.cars.length; i++) if (r.cars[i].key === key) car = r.cars[i];
    if (!car) throw new util.Fail("You do not own that car.");
    var row = dockCarBy(p.carSell, car.carId);
    if (!row) throw new util.Fail("The Docks does not buy that car.");
    if (r.enlisted === car.key) r.enlisted = null;
    r.cars.splice(r.cars.indexOf(car), 1);
    s.player.cash = (s.player.cash || 0) + row.price;
    return { ok: true, car: car.carId, key: key, gross: row.price, cash: s.player.cash };
  }

  /* ------------------------------------------------------------- info actions */
  function noteAction(s, placeId, body) {
    var p = placeById(placeId);
    if (!p) throw new util.Fail("There is no such place.");
    var st = placeState(s);
    if (placeId === "chronicle") {
      if (!Array.isArray(s.player.awards)) s.player.awards = [];
      if (s.player.awards.indexOf("historian") < 0) s.player.awards.push("historian");
      st.notes.chronicle = RC.env.now();
      return { ok: true, award: "historian" };
    }
    if (placeId === "committee") {
      st.notes.committee = RC.env.now();
      if (RC.events && RC.events.append) {
        RC.events.append(s, "info", "Player Committee applications are rarely opened; watch the announcement forums.");
      }
      return { ok: true };
    }
    if (placeId === "donator") {
      throw new util.Fail("Donator Packs cost real money and are not sold in this local city.");
    }
    if (placeId === "staff") {
      st.notes.staff = RC.env.now();
      if (RC.events && RC.events.append) {
        RC.events.append(s, "info", "For an issue or advice, ask a Helper first.");
      }
      return { ok: true };
    }
    if (placeId === "cityhall") {
      st.notes.cityhall = RC.env.now();
      return { ok: true, snapshot: snapshotStats(s) };
    }
    st.notes[placeId] = RC.env.now();
    if (RC.events && RC.events.append) {
      RC.events.append(s, "info", "You visited " + p.name + ".");
    }
    return { ok: true };
  }

  /* The City Hall figures: each one read from the module that owns it. */
  function snapshotStats(s) {
    var out = [];
    function add(group, label, value) { out.push({ group: group, label: label, value: value }); }
    add("Item", "Item kinds in this city's catalogue", RC.items && RC.items.CITY ? Object.keys(RC.items.CITY).length : 0);
    add("Item", "Place item kinds", Object.keys(ITEMS).length);
    add("Crime", "Crime types", RC.crimes && RC.crimes.CRIMES ? RC.crimes.CRIMES.length : 0);
    add("Travel", "Destinations", RC.travel && RC.travel.DESTS ? RC.travel.DESTS.length : 0);
    add("Job", "Job ladders", RC.jobs && RC.jobs.LADDERS ? RC.jobs.LADDERS.length : 0);
    add("Other", "Courses", RC.education && RC.education.COURSES ? RC.education.COURSES.length : 0);
    add("Item", "Properties", RC.property && RC.property.PROPERTIES ? RC.property.PROPERTIES.length : 0);
    add("Attacking", "Your attacks", (s.player.stats && s.player.stats.attacks) || 0);
    add("Crime", "Your crimes won", (s.player.stats && s.player.stats.crimeWins) || 0);
    add("Jail", "Times jailed", (s.player.stats && s.player.stats.jailed) || 0);
    add("Hospital", "Medicines used", (s.player.stats && s.player.stats.meds) || 0);
    add("Drug", "Drugs taken", (s.player && s.player.drugsTaken) || 0);
    add("Travel", "Trips taken", (s.player.stats && s.player.stats.travelled) || 0);
    add("Trading", "Items sold", (s.player.stats && s.player.stats.sold) || 0);
    add("Other", "City events written", (s.eventSeq || 0));
    return out;
  }

  /* ----------------------------------------------------------------- actions */
  RC.actions.register("placeBuy", function (s, body) { return buy(s, body.place, body.item, body.qty); });
  RC.actions.register("placeSell", function (s, body) { return sell(s, body.place, body.item, body.qty); });
  RC.actions.register("dumpSearch", function (s) { return dumpSearch(s); });
  RC.actions.register("dumpTrash", function (s, body) { return dumpTrash(s, body.item, body.qty); });
  RC.actions.register("loanBorrow", function (s, body) { return loanBorrow(s, body.amount); });
  RC.actions.register("loanRepay", function (s, body) { return loanRepay(s, body.amount); });
  RC.actions.register("dockBuy", function (s, body) { return dockBuy(s, body.car); });
  RC.actions.register("dockSell", function (s, body) { return dockSell(s, body.key); });
  RC.actions.register("placeNote", function (s, body) { return noteAction(s, body.place, body); });

  if (RC.clock && RC.clock.onTick) RC.clock.onTick(loanTick);

  build();

  RC.places = {
    CONFIG: CONFIG,
    PLACES: PLACES,
    ITEMS: ITEMS,
    placeById: placeById,
    itemById: itemById,
    eastUsed: eastUsed,
    creditLimit: creditLimit,
    loanState: loanState,
    dumpPool: dumpPool,
    snapshotStats: snapshotStats,
    buy: buy,
    sell: sell,
    dumpSearch: dumpSearch,
    dumpTrash: dumpTrash,
    loanBorrow: loanBorrow,
    loanRepay: loanRepay,
    dockBuy: dockBuy,
    dockSell: dockSell,
    noteAction: noteAction
  };
})(typeof window !== "undefined" ? window : globalThis);
