/* ===========================================================================
   Rift City, a local game server (drop-in for /api/me and /api/action)
   ---------------------------------------------------------------------------
   The published app is a React client whose game logic lived on its own
   server. This shim implements that same contract in the browser so the
   original UI runs unchanged: same sections, same content tables, same
   numbers, same look. Saves live in localStorage, so it works offline and
   identically on phone and desktop.

   Contract:
     GET  /api/me      -> { state, user }
     POST /api/action  -> { state, result } | { error }
   =========================================================================== */
(function () {
  "use strict";

  // M24: the host owns the clock and the dice. Every module under rift/ asks
  // RC.env for them, so a server or a test can hand in a fixed stamp and a
  // seeded generator and get the same run twice.
  RC.env.provide(function () { return Date.now(); }, function () { return Math.random(); });

  // M2: core/save.js owns the key names and the ladder; this file borrows them.
  var SAVE_KEY = RC.save.SAVE_KEY, SAVE_KEY_V2 = RC.save.SAVE_KEY_V2;
  // M3: core/util.js owns the durations, core/clock.js the day key.
  var HOUR = RC.util.HOUR, MIN = RC.util.MIN, DAY = RC.util.DAY;
  var dayKey = RC.clock.dayKey;

  /* ---------------------------------------------------------------- content
     Exact tables from the app (crimes, items, shops, gyms, jobs, courses,
     properties, factions, destinations, merits, awards, missions). */

  var ITEMS = {
    knife: { id: "knife", name: "Switchblade", cat: "weapon", price: 350, damage: 5, desc: "Small, quiet, always in your pocket." },
    bat: { id: "bat", name: "Baseball Bat", cat: "weapon", price: 700, desc: "Aluminium. Dented in the right places." },
    pistol: { id: "pistol", name: "Glock 17", cat: "weapon", price: 4800, desc: "Reliable, unregistered, untraceable." },
    smg: { id: "smg", name: "MP5", cat: "weapon", price: 16000, damage: 29, desc: "Spray and pray, mostly spray." },
    /* An American blowback SMG with a double-row box magazine that slots in
       from below. The numbers are the gun at Custom grade: 30.085 damage and
       38.4077 accuracy off its base, raised by the quality factor to 39.11 and
       49.93, which is what the counter and the lane show. */
    thompson: { id: "thompson", name: "The Thompson", cat: "weapon", price: 34000, quality: "custom",
      damage: 30.085, accuracy: 38.4077, desc: "American blowback SMG, double-row box magazine from below." },

    /* The Weapon Shop's primary wall: real service rifles and SMGs, all in the
       long lane. Every one is graded, so its base numbers below are the grade
       taken back out, and none of them reaches the armory's red long-range
       primary (45 damage): premium gear stays the ceiling. */
    akm: { id: "akm", name: "AKM", cat: "weapon", price: 26000, quality: "custom",
      damage: 16.53846, accuracy: 35.38462, desc: "Soviet stamped-receiver rifle. Loose tolerances, hard hits." },
    m4a1: { id: "m4a1", name: "M4A1 Carbine", cat: "weapon", price: 24000, quality: "tuned",
      damage: 16.95652, accuracy: 45.21739, desc: "Carbine-length AR with a flat-top rail." },
    m16: { id: "m16", name: "M16A4", cat: "weapon", price: 17000, quality: "standard",
      damage: 18.0, accuracy: 48.0, desc: "Full-length service rifle, three-round burst." },
    g36: { id: "g36", name: "G36", cat: "weapon", price: 20000, quality: "tuned",
      damage: 15.21739, accuracy: 47.82609, desc: "German polymer rifle with a red-dot carry handle." },
    aug: { id: "aug", name: "Steyr AUG", cat: "weapon", price: 23000, quality: "custom",
      desc: "Austrian bullpup with an integrated optic." },
    famas: { id: "famas", name: "FAMAS", cat: "weapon", price: 15500, quality: "standard",
      damage: 16.0, accuracy: 50.0, desc: "French bullpup with a wire carry handle." },
    scar: { id: "scar", name: "SCAR-L", cat: "weapon", price: 32000, quality: "masterwork",
      damage: 15.66667, accuracy: 38.66667, desc: "Special forces carbine in 5.56." },
    tavor: { id: "tavor", name: "Tavor TAR-21", cat: "weapon", price: 25000, quality: "custom",
      desc: "Israeli bullpup, compact and balanced." },
    mp5a3: { id: "mp5a3", name: "MP5A3", cat: "weapon", price: 14000, quality: "custom",
      damage: 11.15385, accuracy: 43.07692, desc: "Roller-delayed SMG with a retractable stock." },
    uzi: { id: "uzi", name: "Uzi", cat: "weapon", price: 7500, quality: "standard",
      damage: 11.0, accuracy: 42.0, desc: "Israeli open-bolt SMG, magazine in the grip." },
    p90: { id: "p90", name: "FN P90", cat: "weapon", price: 16000, quality: "tuned",
      damage: 11.30435, accuracy: 50.43478, desc: "Belgian bullpup PDW with a fifty-round top magazine." },
    vector: { id: "vector", name: "KRISS Vector", cat: "weapon", price: 19000, quality: "custom",
      damage: 11.92308, accuracy: 40.76923, desc: "Super-V recoil system, very little muzzle climb." },
    mp40: { id: "mp40", name: "MP40", cat: "weapon", price: 4800, quality: "scrap",
      damage: 12.0, accuracy: 42.5, desc: "German stamped SMG with a folding stock." },
    sten: { id: "sten", name: "Sten", cat: "weapon", price: 5200, quality: "scrap",
      damage: 13.0, accuracy: 45.0, desc: "British pipe-gun, cheap and everywhere." },
    /* The Weapon Shop's secondary wall: real pistols, revolvers, a machine
       pistol and a combat shotgun, all in the short lane. Graded the same way,
       and again none of them reaches the armory's red short-range piece (50
       damage), so premium gear stays the ceiling. */
    reichs: { id: "reichs", name: "Reichsrevolver", cat: "weapon", price: 3800, quality: "scrap",
      damage: 10.625, accuracy: 27.5, desc: "Single-action antique revolver, gate-loaded by hand." },
    luger: { id: "luger", name: "Luger P08", cat: "weapon", price: 5400, quality: "scrap",
      damage: 11.875, accuracy: 42.5, desc: "Toggle-locked German sidearm, accurate for its age." },
    c96: { id: "c96", name: "Mauser C96", cat: "weapon", price: 6000, quality: "scrap",
      damage: 13.125, accuracy: 40.0, desc: "Broomhandle Mauser, stripper-fed and muzzle-light." },
    ppk: { id: "ppk", name: "Walther PPK", cat: "weapon", price: 7000, quality: "standard",
      damage: 10.0, accuracy: 46.0, desc: "Small blowback pistol that disappears in a coat pocket." },
    glock17: { id: "glock17", name: "Glock 17", cat: "weapon", price: 9500, quality: "standard",
      desc: "Polymer-frame nine, seventeen rounds, no ceremony." },
    m9: { id: "m9", name: "Beretta M9", cat: "weapon", price: 10200, quality: "standard",
      desc: "Open-slide service pistol, fifteen rounds." },
    m1911: { id: "m1911", name: "M1911A1", cat: "weapon", price: 11500, quality: "standard",
      damage: 15.0, accuracy: 40.0, desc: "Forty-five automatic. Seven rounds, all of them loud." },
    cz75: { id: "cz75", name: "CZ 75", cat: "weapon", price: 12800, quality: "tuned",
      damage: 12.6087, accuracy: 41.73913, desc: "Czech steel-frame nine with a slide that rides inside it." },
    usp: { id: "usp", name: "HK USP", cat: "weapon", price: 15500, quality: "tuned",
      damage: 13.91304, accuracy: 44.34783, desc: "German polymer pistol, overbuilt and soft-shooting." },
    p30l: { id: "p30l", name: "HK P30L", cat: "weapon", price: 17000, quality: "tuned",
      damage: 14.34783, accuracy: 45.21739, desc: "Long-slide P30 with an ambidextrous everything." },
    sw19: { id: "sw19", name: "S&W Model 19", cat: "weapon", price: 18500, quality: "custom",
      damage: 14.23077, accuracy: 32.30769, desc: "Six-inch .357 revolver, hand-tuned trigger." },
    m712: { id: "m712", name: "Mauser M712", cat: "weapon", price: 19500, quality: "custom",
      damage: 10.76923, accuracy: 40.0, desc: "Select-fire C96 with a detachable box magazine." },
    rem870: { id: "rem870", name: "Remington 870", cat: "weapon", price: 21500, quality: "custom",
      damage: 16.92308, accuracy: 25.38462, desc: "Pump shotgun with a short barrel and a side saddle." },
    deagle: { id: "deagle", name: "Desert Eagle", cat: "weapon", price: 24000, quality: "custom",
      desc: "Gas-operated .50, mostly a very loud statement." },
    mp7: { id: "mp7", name: "HK MP7", cat: "weapon", price: 30000, quality: "masterwork",
      damage: 13.0, accuracy: 38.66667, desc: "Armour-piercing PDW that fits in a shoulder rig." },
    /* The melee wall: fifteen real hand weapons in the melee lane, graded the
       same way as the guns and again none of them reaches the armory's red
       melee piece (56 damage), so a commissioned blade is still the ceiling. */
    fs: { id: "fs", name: "Fairbairn-Sykes", cat: "weapon", price: 2600, quality: "scrap",
      damage: 9.375, accuracy: 37.5, desc: "Fairbairn-Sykes fighting knife, balanced for the throat." },
    knuckles: { id: "knuckles", name: "Brass Knuckles", cat: "weapon", price: 2200, quality: "scrap",
      damage: 10.0, accuracy: 30.0, desc: "Cast brass, four fingers of bad news." },
    cricket: { id: "cricket", name: "Cricket Bat", cat: "weapon", price: 3200, quality: "scrap",
      desc: "Willow cricket bat, taped grip and a long follow-through." },
    kabar: { id: "kabar", name: "KA-BAR", cat: "weapon", price: 6500, quality: "standard",
      damage: 13.0, accuracy: 36.0, desc: "US combat knife, clipped point and a stacked leather grip." },
    machete: { id: "machete", name: "Machete", cat: "weapon", price: 5600, quality: "standard",
      damage: 14.0, accuracy: 26.0, desc: "Long blade for clearing brush and arguments." },
    bayonet: { id: "bayonet", name: "Bayonet", cat: "weapon", price: 7400, quality: "standard",
      damage: 15.0, accuracy: 32.0, desc: "Rifle bayonet with a blood groove and a wire cutter." },
    crowbar: { id: "crowbar", name: "Crowbar", cat: "weapon", price: 9800, quality: "tuned",
      desc: "Forged steel pry bar, all the weight at the hook." },
    kukri: { id: "kukri", name: "Kukri", cat: "weapon", price: 11500, quality: "tuned",
      damage: 15.21739, accuracy: 33.04348, desc: "Nepalese kukri, forward-weighted for a chopping cut." },
    tomahawk: { id: "tomahawk", name: "Tomahawk", cat: "weapon", price: 13000, quality: "tuned",
      damage: 16.52174, accuracy: 29.56522, desc: "Throwing tomahawk, hickory handle and a flat poll." },
    nunchaku: { id: "nunchaku", name: "Nunchaku", cat: "weapon", price: 16000, quality: "custom",
      damage: 15.38462, accuracy: 35.38462, desc: "Two sticks on a chain, fast in the right hands." },
    pickaxe: { id: "pickaxe", name: "Pickaxe", cat: "weapon", price: 14500, quality: "custom",
      damage: 16.92308, accuracy: 15.38462, desc: "Miner's pick, one swing and the fight is over." },
    fireaxe: { id: "fireaxe", name: "Fire Axe", cat: "weapon", price: 18000, quality: "custom",
      damage: 18.07692, accuracy: 23.07692, desc: "Fire brigade axe with a pick on the back." },
    wakizashi: { id: "wakizashi", name: "Wakizashi", cat: "weapon", price: 19500, quality: "custom",
      damage: 17.30769, accuracy: 41.53846, desc: "Short Japanese sword, drawn and cut in one motion." },
    longsword: { id: "longsword", name: "Longsword", cat: "weapon", price: 23000, quality: "custom",
      damage: 19.61538, accuracy: 32.30769, desc: "Two-handed longsword, crossguard and full tang." },
    katana: { id: "katana", name: "Katana", cat: "weapon", price: 31000, quality: "masterwork",
      desc: "Folded katana, single edge and a long curve." },
    rifle: { id: "rifle", name: "AK-47", cat: "weapon", price: 42000, desc: "Loud enough to end an argument." },
    chainsaw: { id: "chainsaw", name: "Chainsaw", cat: "weapon", price: 120000, desc: "Theatre. Expensive, terrifying theatre." },
    /* Armour is a category of its own: a shell worn over the body, not a thing
       swung with a hand, so it fills the suit slot and never a weapon lane. Its
       rating comes straight off every hit that lands, and it is capped together
       with the armory's pieces, so a suit is an edge and never a licence to
       stand still. The armory's commissioned pieces are armour of this same
       type; they are priced in coins because they are not sold for cash. */
    /* The suit wall: fifteen real coats and suits, graded like the guns and
       kept under the armory's green suit (7.5 armour), so a commissioned coat
       is still the ceiling on what can be bought over a counter. */
    denim: { id: "denim", name: "Denim Jacket", cat: "armor", price: 700, quality: "scrap",
      armor: 1.75, desc: "Blue denim trucker jacket, copper rivets and a stiff collar." },
    bomber: { id: "bomber", name: "Bomber Jacket", cat: "armor", price: 900, quality: "scrap",
      armor: 2.0, desc: "MA-1 bomber, orange lining and a zip sleeve pocket." },
    windbreaker: { id: "windbreaker", name: "Windbreaker", cat: "armor", price: 1150, quality: "scrap",
      armor: 2.25, desc: "Nylon shell with a hood folded into the collar." },
    motoleather: { id: "motoleather", name: "Motorcycle Jacket", cat: "armor", price: 3200, quality: "standard",
      armor: 2.6, desc: "Asymmetric Perfecto, thick hide and a belt at the hem." },
    fieldjacket: { id: "fieldjacket", name: "M-65 Field Jacket", cat: "armor", price: 3900, quality: "standard",
      armor: 2.8, desc: "Olive sateen field jacket with four bellows pockets." },
    peacoat: { id: "peacoat", name: "Peacoat", cat: "armor", price: 4600, quality: "standard",
      armor: 3.0, desc: "Heavy melton wool, double-breasted, wide lapels." },
    trench: { id: "trench", name: "Trench Coat", cat: "armor", price: 7200, quality: "tuned",
      armor: 3.47826, desc: "Gabardine trench, storm flap and a buckled belt." },
    chorecoat: { id: "chorecoat", name: "Chore Coat", cat: "armor", price: 8400, quality: "tuned",
      armor: 3.82609, desc: "French canvas chore coat, three patch pockets and a square hem." },
    parka: { id: "parka", name: "Parka", cat: "armor", price: 9500, quality: "tuned",
      armor: 4.0, desc: "Olive fishtail parka, fur hood and a pocket for everything." },
    blazer: { id: "blazer", name: "Blazer", cat: "armor", price: 14000, quality: "custom",
      armor: 4.46154, desc: "Single-breasted blazer, notch lapel and patch pockets." },
    frockcoat: { id: "frockcoat", name: "Frock Coat", cat: "armor", price: 16500, quality: "custom",
      armor: 4.76923, desc: "Victorian frock coat, full skirt and a velvet collar." },
    tuxedo: { id: "tuxedo", name: "Tuxedo", cat: "armor", price: 18000, quality: "custom",
      armor: 4.92308, desc: "Black tie with satin lapels and a single button." },
    bespoke: { id: "bespoke", name: "Bespoke Suit", cat: "armor", price: 23000, quality: "masterwork",
      armor: 4.53333, desc: "Cut to the wearer: canvassed front, working cuffs." },
    threepiece: { id: "threepiece", name: "Three-Piece Suit", cat: "armor", price: 26000, quality: "masterwork",
      armor: 4.66667, desc: "Worsted three-piece: jacket, waistcoat and a knife-edge crease." },
    tailcoat: { id: "tailcoat", name: "Tailcoat", cat: "armor", price: 28000, quality: "masterwork",
      armor: 4.8, desc: "White tie tailcoat, cut away at the waist and lined in silk." },
    /* Five more walls behind the suit: helmet, gloves, chest, boots and
       trousers. Each carries fifteen real pieces, graded like everything else
       and kept under the armory's green piece for its slot (helmet 4.5,
       gloves 3.0, chest 7.5, boots 3.0, trousers 4.5), so a commission is
       still the best thing that slot can hold. */
    bikehelmet: { id: "bikehelmet", name: "Bicycle Helmet", cat: "armor", price: 400, quality: "scrap",
      armor: 1.0, desc: "Moulded foam and vents, good for one bad decision." },
    roadhelmet: { id: "roadhelmet", name: "Retro Helmet", cat: "armor", price: 520, quality: "scrap",
      armor: 1.25, desc: "Aero road helmet, straps and a cracked shell." },
    climbhelmet: { id: "climbhelmet", name: "Climbing Helmet", cat: "armor", price: 700, quality: "scrap",
      armor: 1.5, desc: "Cracked-egg shell that shrugs off rockfall." },
    hardhat: { id: "hardhat", name: "Hard Hat", cat: "armor", price: 1400, quality: "standard",
      armor: 1.6, desc: "High-vis site helmet with a ratchet band." },
    openface: { id: "openface", name: "Open-Face Helmet", cat: "armor", price: 2000, quality: "standard",
      armor: 1.8, desc: "Three-quarter lid with a snap-on visor." },
    footballhelmet: { id: "footballhelmet", name: "Football Helmet", cat: "armor", price: 2800, quality: "standard",
      armor: 2.0, desc: "Face cage, ear holes and a chipped paint job." },
    goaliemask: { id: "goaliemask", name: "Hockey Helmet", cat: "armor", price: 4600, quality: "tuned",
      armor: 2.26087, desc: "Caged goalie mask, built to take a puck." },
    motohelmet: { id: "motohelmet", name: "Motorcycle Helmet", cat: "armor", price: 5800, quality: "tuned",
      desc: "Full-face shell with a pinlock visor." },
    riothelmet: { id: "riothelmet", name: "Riot Helmet", cat: "armor", price: 7200, quality: "tuned",
      desc: "Police riot lid with a full face shield." },
    tacticalhelmet: { id: "tacticalhelmet", name: "Tactical Helmet", cat: "armor", price: 9500, quality: "custom",
      armor: 2.53846, desc: "Hard shell helmet with a strap and a visor." },
    combathelmet: { id: "combathelmet", name: "Combat Helmet", cat: "armor", price: 11000, quality: "custom",
      desc: "Ballistic shell with a night-vision mount." },
    steelhelmet: { id: "steelhelmet", name: "Steel Helmet", cat: "armor", price: 13500, quality: "custom",
      armor: 3.0, desc: "Pressed steel pot with a chin strap." },
    weldinghelmet: { id: "weldinghelmet", name: "Welding Helmet", cat: "armor", price: 18000, quality: "masterwork",
      desc: "Auto-darkening shield with a leather bib." },
    firehelmet: { id: "firehelmet", name: "Fire Helmet", cat: "armor", price: 20000, quality: "masterwork",
      armor: 2.86667, desc: "Leather fire helmet with a long rear brim." },
    kendomen: { id: "kendomen", name: "Kendo Men", cat: "armor", price: 22000, quality: "masterwork",
      armor: 2.93333, desc: "Lacquered kendo helmet, steel bars and a throat flap." },
    workgloves: { id: "workgloves", name: "Work Gloves", cat: "armor", price: 180, quality: "scrap",
      armor: 0.625, desc: "Canvas gloves with a leather palm." },
    gardengloves: { id: "gardengloves", name: "Garden Gloves", cat: "armor", price: 220, quality: "scrap",
      armor: 0.75, desc: "Rubber-dipped cotton, thorn proof." },
    dressgloves: { id: "dressgloves", name: "Dress Gloves", cat: "armor", price: 300, quality: "scrap",
      armor: 0.875, desc: "White cotton gloves, cuffed and clean." },
    leathergloves: { id: "leathergloves", name: "Leather Gloves", cat: "armor", price: 900, quality: "standard",
      desc: "Thin kidskin, stitched at the back of the hand." },
    knitmittens: { id: "knitmittens", name: "Knit Mittens", cat: "armor", price: 1100, quality: "standard",
      armor: 1.3, desc: "Wool mittens with a folded cuff." },
    cyclinggloves: { id: "cyclinggloves", name: "Cycling Gloves", cat: "armor", price: 1300, quality: "standard",
      armor: 1.4, desc: "Fingerless mitts with gel palms." },
    boxinggloves: { id: "boxinggloves", name: "Boxing Gloves", cat: "armor", price: 3400, quality: "tuned",
      armor: 1.65217, desc: "Padded gloves, laced at the wrist." },
    motogloves: { id: "motogloves", name: "Motorcycle Gloves", cat: "armor", price: 3900, quality: "tuned",
      armor: 1.73913, desc: "Knuckle-armoured leather gauntlets." },
    tacticalgloves: { id: "tacticalgloves", name: "Tactical Gloves", cat: "armor", price: 4300, quality: "tuned",
      armor: 1.82609, desc: "Hard-knuckle gloves with a cut-resistant palm." },
    weldinggloves: { id: "weldinggloves", name: "Snowboard Gloves", cat: "armor", price: 6800, quality: "custom",
      armor: 1.92308, desc: "Snowboard mitts with kevlar panels across the knuckles." },
    firegloves: { id: "firegloves", name: "Firefighter Gloves", cat: "armor", price: 7900, quality: "custom",
      armor: 2.0, desc: "Heat-resistant gloves with a reflective cuff." },
    fencingglove: { id: "fencingglove", name: "Kevlar Glove", cat: "armor", price: 9200, quality: "custom",
      armor: 2.07692, desc: "Single kevlar-lined glove, cut resistant across the palm." },
    gauntlets: { id: "gauntlets", name: "Gauntlets", cat: "armor", price: 11500, quality: "masterwork",
      armor: 1.86667, desc: "Plate gauntlets, articulated across the fingers." },
    plategauntlet: { id: "plategauntlet", name: "Plate Gauntlet", cat: "armor", price: 13000, quality: "masterwork",
      armor: 1.9, desc: "Single plate gauntlet on a museum stand." },
    riotgloves: { id: "riotgloves", name: "Riot Gloves", cat: "armor", price: 14500, quality: "masterwork",
      desc: "Police riot gloves with a hard knuckle guard." },
    windvest: { id: "windvest", name: "Cycling Gilet", cat: "armor", price: 380, quality: "scrap",
      armor: 1.5, desc: "Thin cycling gilet, windproof and loud." },
    paddedshirt: { id: "paddedshirt", name: "Quilted Jacket", cat: "armor", price: 620, quality: "scrap",
      armor: 1.875, desc: "Quilted jacket, stitched in squares." },
    denimvest: { id: "denimvest", name: "Denim Vest", cat: "armor", price: 900, quality: "scrap",
      armor: 2.25, desc: "Sleeveless denim cut with a frayed hem." },
    leathervest: { id: "leathervest", name: "Leather Vest", cat: "armor", price: 2500, quality: "standard",
      desc: "Thick hide vest, laced at the sides." },
    quiltedgilet: { id: "quiltedgilet", name: "Quilted Vest", cat: "armor", price: 3100, quality: "standard",
      armor: 2.6, desc: "Padded gilet with a high collar." },
    motoguard: { id: "motoguard", name: "Moto Chest Guard", cat: "armor", price: 3800, quality: "standard",
      armor: 2.9, desc: "Moulded plastic chest protector on a mesh vest." },
    flakjacket: { id: "flakjacket", name: "Flak Jacket", cat: "armor", price: 6800, quality: "tuned",
      desc: "Canvas flak jacket with a frag collar." },
    platecarrier: { id: "platecarrier", name: "Plate Carrier", cat: "armor", price: 8200, quality: "tuned",
      armor: 3.56522, desc: "Plate carrier with three mag pouches." },
    stabvest: { id: "stabvest", name: "Stab Vest", cat: "armor", price: 9600, quality: "tuned",
      armor: 3.82609, desc: "Chain-mail lined vest, made for knives." },
    riotvest: { id: "riotvest", name: "Riot Vest", cat: "armor", price: 14000, quality: "custom",
      armor: 4.23077, desc: "Hard riot shell over foam padding." },
    ballisticvest: { id: "ballisticvest", name: "Ballistic Vest", cat: "armor", price: 16000, quality: "custom",
      armor: 4.46154, desc: "Ballistic vest with ceramic inserts." },
    bombsuit: { id: "bombsuit", name: "Bomb Suit", cat: "armor", price: 18500, quality: "custom",
      armor: 4.69231, desc: "EOD suit chest piece, thick and heavy." },
    aramidvest: { id: "aramidvest", name: "Aramid Vest", cat: "armor", price: 23000, quality: "masterwork",
      armor: 4.4, desc: "Full aramid vest, cut to the wearer." },
    hardplate: { id: "hardplate", name: "Hard Plate Rig", cat: "armor", price: 26000, quality: "masterwork",
      armor: 4.6, desc: "Hard plate rig with side plates and a collar." },
    ceramicrig: { id: "ceramicrig", name: "Ceramic Plate", cat: "armor", price: 29000, quality: "masterwork",
      armor: 4.8, desc: "Ceramic plate, rated for a rifle round." },
    sneakers: { id: "sneakers", name: "Sneakers", cat: "armor", price: 150, quality: "scrap",
      armor: 0.625, desc: "Canvas trainers with a rubber toe cap." },
    canvasboots: { id: "canvasboots", name: "Canvas Boots", cat: "armor", price: 260, quality: "scrap",
      armor: 0.875, desc: "Jungle boots in olive canvas and rubber." },
    workboots: { id: "workboots", name: "Work Boots", cat: "armor", price: 420, quality: "scrap",
      armor: 1.125, desc: "Brown leather work boots, scuffed toes." },
    hikingboots: { id: "hikingboots", name: "Hiking Boots", cat: "armor", price: 1200, quality: "standard",
      desc: "Suede hiking boots with a lugged sole." },
    cowboyboots: { id: "cowboyboots", name: "Cowboy Boots", cat: "armor", price: 1800, quality: "standard",
      armor: 1.6, desc: "Tooled leather boots with a stacked heel." },
    combatboots: { id: "combatboots", name: "Combat Boots", cat: "armor", price: 2600, quality: "standard",
      desc: "Black combat boots, speed-laced and sturdy." },
    steeltoe: { id: "steeltoe", name: "Steel-Toe Boots", cat: "armor", price: 4200, quality: "tuned",
      armor: 1.91304, desc: "Steel caps under oiled leather." },
    engineerboots: { id: "engineerboots", name: "Engineer Boots", cat: "armor", price: 5400, quality: "tuned",
      armor: 2.08696, desc: "Engineer boots with a buckled strap." },
    motoboots: { id: "motoboots", name: "Motorcycle Boots", cat: "armor", price: 6300, quality: "tuned",
      armor: 2.17391, desc: "Armoured road boots with a shift pad." },
    jumpboots: { id: "jumpboots", name: "Jump Boots", cat: "armor", price: 9000, quality: "custom",
      armor: 2.07692, desc: "Paratrooper boots, laced to the knee." },
    riotboots: { id: "riotboots", name: "Riot Boots", cat: "armor", price: 10500, quality: "custom",
      desc: "Tall police boots with a steel shank." },
    tacticalboots: { id: "tacticalboots", name: "Tactical Boots", cat: "armor", price: 12000, quality: "custom",
      armor: 2.15385, desc: "Tactical boots with a side zip and a hard toe." },
    mountainboots: { id: "mountainboots", name: "Mountaineering Boots", cat: "armor", price: 15000, quality: "masterwork",
      armor: 1.9, desc: "Crampon-ready boots, rigid and warm." },
    fireboots: { id: "fireboots", name: "Firefighter Boots", cat: "armor", price: 17000, quality: "masterwork",
      armor: 1.92, desc: "Rubber fire boots with a steel midsole." },
    racingboots: { id: "racingboots", name: "Racing Boots", cat: "armor", price: 19000, quality: "masterwork",
      armor: 1.93333, desc: "Track boots with sliders on the toe and heel." },
    jeans: { id: "jeans", name: "Jeans", cat: "armor", price: 300, quality: "scrap",
      armor: 1.0, desc: "Blue jeans, worn at the knee." },
    cargopants: { id: "cargopants", name: "Cargo Pants", cat: "armor", price: 450, quality: "scrap",
      armor: 1.25, desc: "Cargo pants with six pockets." },
    workpants: { id: "workpants", name: "Work Pants", cat: "armor", price: 600, quality: "scrap",
      armor: 1.5, desc: "Heavy cotton work trousers." },
    chinos: { id: "chinos", name: "Chinos", cat: "armor", price: 1200, quality: "standard",
      armor: 1.6, desc: "Cotton chinos with a crease." },
    bikerjeans: { id: "bikerjeans", name: "Biker Jeans", cat: "armor", price: 1800, quality: "standard",
      armor: 1.8, desc: "Denim with aramid panels at the knee." },
    trackpants: { id: "trackpants", name: "Track Pants", cat: "armor", price: 2100, quality: "standard",
      armor: 1.9, desc: "Tracksuit trousers with taped seams." },
    breeches: { id: "breeches", name: "Riding Breeches", cat: "armor", price: 3600, quality: "tuned",
      armor: 2.08696, desc: "Leather-seated riding breeches." },
    motopants: { id: "motopants", name: "Motorcycle Pants", cat: "armor", price: 4600, quality: "tuned",
      armor: 2.26087, desc: "Textile riding trousers with knee armour." },
    skipants: { id: "skipants", name: "Ski Pants", cat: "armor", price: 5600, quality: "tuned",
      armor: 2.43478, desc: "Insulated ski trousers with reinforced hems." },
    riottrousers: { id: "riottrousers", name: "Riot Trousers", cat: "armor", price: 9000, quality: "custom",
      armor: 2.61538, desc: "Police riot trousers with shin guards." },
    tacticalpants: { id: "tacticalpants", name: "Tactical Pants", cat: "armor", price: 10500, quality: "custom",
      armor: 2.76923, desc: "Tactical trousers with knee pads." },
    firetrousers: { id: "firetrousers", name: "Firefighter Trousers", cat: "armor", price: 12000, quality: "custom",
      armor: 2.92308, desc: "Turnout trousers with reflective trim." },
    kevlartrousers: { id: "kevlartrousers", name: "Kevlar Trousers", cat: "armor", price: 16000, quality: "masterwork",
      armor: 2.66667, desc: "Kevlar-lined trousers, cut for the street." },
    racingleathers: { id: "racingleathers", name: "Racing Leathers", cat: "armor", price: 19000, quality: "masterwork",
      armor: 2.8, desc: "Leather racing trousers with knee sliders." },
    bombtrousers: { id: "bombtrousers", name: "Bomb Suit Trousers", cat: "armor", price: 22000, quality: "masterwork",
      armor: 2.93333, desc: "EOD trousers, padded and impossibly heavy." },
    jacket: { id: "jacket", name: "Leather Jacket", cat: "armor", price: 900, armor: 6, desc: "Better than skin. Barely." },
    vest: { id: "vest", name: "Kevlar Vest", cat: "armor", price: 8500, armor: 18, desc: "Stops most of the small stuff." },
    riot: { id: "riot", name: "Riot Gear", cat: "armor", price: 35000, armor: 34, desc: "Borrowed from a very unlucky cop." },
    exo: { id: "exo", name: "Exo-Frame", cat: "armor", price: 110000, armor: 60, desc: "Military surplus with the serials filed off." },
    /* The numbers on the consumables below live in systems/items.js (M6), so a
       dose is read from one place. Only the save id, the shelf price and the
       line the screen prints stay here. */
    sfak: { id: "sfak", name: "Small First Aid Kit", cat: "medical", price: 260, desc: "Heals 5% life, cuts 20m of hospital time." },
    fak: { id: "fak", name: "First Aid Kit", cat: "medical", price: 620, desc: "Heals 10% life, cuts 40m of hospital time." },
    morphine: { id: "morphine", name: "Morphine", cat: "medical", price: 1250, desc: "Heals 15% life, cuts 70m of hospital time." },
    blood: { id: "blood", name: "Blood Bag", cat: "medical", price: 980, desc: "Heals 30% life, cuts 2h of hospital time." },
    beer: { id: "beer", name: "Beer", cat: "drug", price: 18, desc: "+1 nerve. Cheap courage." },
    weed: { id: "weed", name: "Cannabis", cat: "drug", price: 400, desc: "Numb, quick, and it costs you later." },
    lsd: { id: "lsd", name: "LSD", cat: "drug", price: 1600, desc: "Hours of colour and a lung of nerve." },
    xanax: { id: "xanax", name: "Xanax", cat: "drug", price: 150000, desc: "A full bar and a soft head. Only the Swiss counter has it." },
    speed: { id: "speed", name: "Amphetamine", cat: "drug", price: 900, desc: "Cheap, fast, and it sends a bill." },
    edrink: { id: "edrink", name: "Energy Drink", cat: "booster", price: 1100, desc: "+5 energy." },
    /* Priced between the first aid kit and the amphetamine: five attacks is
       half an energy bar, and the swing it buys is worth well under the
       energy those attacks already cost. */
    smoke: { id: "smoke", name: "Smoke Grenade", cat: "booster", price: 450, smokeCover: 1,
      desc: "Thrown into one fight: +10% speed and -10% target dexterity for fifteen seconds." },
    fhc: { id: "fhc", name: "Feathery Hotel Coupon", cat: "booster", price: 4500, energy: 30, happiness: 260, desc: "+30 energy, +260 happiness." },
    uk_plush: { id: "uk_plush", name: "Union Jack Plushie", cat: "collectible", price: 7570, desc: "A tourist trinket worth money back home." },
    uk_watch: { id: "uk_watch", name: "Pocket Watch", cat: "collectible", price: 18920, desc: "Antique, engraved, probably stolen." },
    mx_figurine: { id: "mx_figurine", name: "Aztec Figurine", cat: "collectible", price: 15100, desc: "Clay, old, and worth a flight." },
    mx_bracelet: { id: "mx_bracelet", name: "Silver Bracelet", cat: "collectible", price: 33300, desc: "Sterling silver with a story attached." },
    ca_syrup: { id: "ca_syrup", name: "Maple Syrup", cat: "collectible", price: 7420, desc: "Bottled contraband of the breakfast kind." },
    ca_moose: { id: "ca_moose", name: "Moose Plushie", cat: "collectible", price: 14350, desc: "Absurd and therefore collectible." },
    jp_sword: { id: "jp_sword", name: "Katana", cat: "collectible", price: 56600, desc: "Folded steel, export banned." },
    jp_neon: { id: "jp_neon", name: "Neon Sign", cat: "collectible", price: 23300, desc: "A bar sign that hums." },
    ch_gold: { id: "ch_gold", name: "Gold Bar", cat: "collectible", price: 227300, desc: "Heavy. Very, very heavy." },
    za_diamond: { id: "za_diamond", name: "Rough Diamond", cat: "collectible", price: 143900, desc: "Uncut and entirely undocumented." },
    mx_sombrero: { id: "mx_sombrero", name: "Charro Sombrero", cat: "collectible", price: 11000, desc: "Felt and gold braid. Impossible to fold." },
    jp_lacquer: { id: "jp_lacquer", name: "Lacquer Box", cat: "collectible", price: 38000, desc: "Urushi, thirty coats, brittle as glass." },
    za_beads: { id: "za_beads", name: "Trade Beads", cat: "collectible", price: 7200, desc: "Glass beads older than the borders." },
    za_wine: { id: "za_wine", name: "Pinotage Crate", cat: "collectible", price: 16000, desc: "Six bottles, no export stamp." },
    ch_watch: { id: "ch_watch", name: "Chronograph", cat: "collectible", price: 96000, desc: "Swiss, numbered, on no register anywhere." }
  };

  /* M7: systems/gear.js owns Torn's weapon and armour numbers, and that file's
     header cites the page each one came from (146 weapons across four slots and
     67 armour pieces in five slots). The ids on the left are this save's ids and
     they do not change, so a v2 or a v3 save opens with the same gear in the
     same slots. Only a piece with a Torn twin reads its figures there: the
     bottom of Torn's published range is the base, the grade still multiplies it,
     and a piece Torn does not list keeps its own numbers. No row and no id is
     removed either way. */
  var RC_GEAR = {
    bat: "baseball_bat", pistol: "glock_17", glock17: "glock_17", m9: "beretta_m9",
    aug: "steyr_aug", tavor: "tavor_tar_21", deagle: "desert_eagle",
    cricket: "cricket_bat", crowbar: "crowbar", katana: "katana",
    rifle: "ak_47", chainsaw: "chainsaw",
    motohelmet: "motorcycle_helmet", riothelmet: "riot_helmet",
    combathelmet: "combat_helmet", weldinghelmet: "welding_helmet",
    leathergloves: "leather_gloves", riotgloves: "riot_gloves",
    leathervest: "leather_vest", flakjacket: "flak_jacket",
    hikingboots: "hiking_boots", combatboots: "combat_boots", riotboots: "riot_boots"
  };
  function tornGear(id) {
    var key = RC_GEAR[id];
    if (!key || !RC.gear) return null;
    return RC.gear.weaponById(key) || RC.gear.armorById(key);
  }
  function tornBase(id, key) {
    var g = tornGear(id);
    var range = g && (key === "armor" ? g.rating : g[key]);
    return range && range.length ? range[0] : 0;
  }
  /* A bridged row drops its own figure and reads Torn's when a screen asks, so
     the module is free to load after this file. */
  (function () {
    var id, row, stat;
    for (id in RC_GEAR) {
      if (!Object.prototype.hasOwnProperty.call(RC_GEAR, id) || !ITEMS[id]) continue;
      row = ITEMS[id];
      delete row.damage; delete row.accuracy; delete row.armor;
      stat = row.cat === "armor" ? "armor" : "damage";
      (function (pieceId, field) {
        Object.defineProperty(row, field, {
          enumerable: true,
          get: function () { return tornBase(pieceId, field); }
        });
      })(id, stat);
      if (row.cat === "weapon") {
        (function (pieceId) {
          Object.defineProperty(row, "accuracy", {
            enumerable: true,
            get: function () { return tornBase(pieceId, "accuracy"); }
          });
        })(id);
      }
    }
  })();

  /* Quality is the lever every weapon and every piece of armour shares: the
     grade on an item multiplies what it is worth in a fight, so the same
     design at Custom hits harder, aims straighter and stops more than it does
     at Standard. Anything without a grade is Standard, so stock added before
     the grades existed keeps the numbers it always had; the armory's Green-to-
     Red ladder is its own quality scale and is not counted twice. */
  /* Torn's 24 item categories, mapped to the six the game models. Weapons and
     armour are the only categories that fit a slot; everything else is used or
     sold. The map is read by the item page and by the equip action. */
  var ITEM_TYPES = [
    { id: "melee", name: "Melee", group: "equipment", slot: "melee" },
    { id: "primary", name: "Primary", group: "equipment", slot: "primary" },
    { id: "secondary", name: "Secondary", group: "equipment", slot: "secondary" },
    { id: "temporary", name: "Temporary", group: "equipment", slot: "temporary" },
    { id: "armor", name: "Armor", group: "equipment", slot: "chest" },
    { id: "medical", name: "Medical", group: "supplies", slot: null },
    { id: "drugs", name: "Drugs", group: "supplies", slot: null },
    { id: "energy", name: "Energy Drinks", group: "supplies", slot: null },
    { id: "alcohol", name: "Alcohol", group: "supplies", slot: null },
    { id: "candy", name: "Candy", group: "supplies", slot: null },
    { id: "boosters", name: "Other Boosters", group: "supplies", slot: null },
    { id: "enhancers", name: "Enhancers", group: "supplies", slot: null },
    { id: "special", name: "Special", group: "supplies", slot: null },
    { id: "tools", name: "Tools", group: "supplies", slot: null },
    { id: "materials", name: "Materials", group: "supplies", slot: null },
    { id: "packs", name: "Supply Packs", group: "supplies", slot: null },
    { id: "clothing", name: "Clothing", group: "shopping", slot: null },
    { id: "jewelry", name: "Jewelry", group: "shopping", slot: null },
    { id: "flowers", name: "Flowers", group: "shopping", slot: null },
    { id: "plushies", name: "Plushies", group: "shopping", slot: null },
    { id: "cars", name: "Cars", group: "shopping", slot: null },
    { id: "artifacts", name: "Artifacts", group: "shopping", slot: null },
    { id: "collectibles", name: "Collectibles", group: "shopping", slot: null },
    { id: "misc", name: "Miscellaneous", group: "shopping", slot: null }
  ];
  function itemTypeOf(id) {
    var it = ITEMS[id];
    if (!it) return ITEM_TYPES[23];
    if (it.cat === "weapon") {
      var kind = String(id);
      if (/(sten|mp40|uzi|mp5a3|p90|vector|smg|thompson|mp7)/.test(kind)) return ITEM_TYPES[3];
      if (/(pistol|glock|m9|m1911|cz75|usp|p30l|sw19|m712|deagle|reichs|luger|c96|ppk)/.test(kind)) return ITEM_TYPES[2];
      return ITEM_TYPES[0];
    }
    if (it.cat === "armor") return ITEM_TYPES[4];
    if (it.cat === "medical") return ITEM_TYPES[5];
    if (it.cat === "drug") return it.id === "beer" ? ITEM_TYPES[8] : ITEM_TYPES[6];
    if (it.cat === "booster") return it.id === "edrink" ? ITEM_TYPES[7] : ITEM_TYPES[10];
    if (it.cat === "collectible") return ITEM_TYPES[22];
    return ITEM_TYPES[23];
  }

  var QUALITY = [
    { id: "scrap", name: "Scrap", mult: 0.8 },
    { id: "standard", name: "Standard", mult: 1 },
    { id: "tuned", name: "Tuned", mult: 1.15 },
    { id: "custom", name: "Custom", mult: 1.3 },
    { id: "masterwork", name: "Masterwork", mult: 1.5 }
  ];
  function qualityGrade(id) {
    var it = ITEMS[id], grade = it && it.quality, i;
    for (i = 0; i < QUALITY.length; i++) if (QUALITY[i].id === grade) return QUALITY[i];
    return QUALITY[1];
  }
  function qualityMult(it) {
    var i;
    if (!it) return 1;
    for (i = 0; i < QUALITY.length; i++) if (QUALITY[i].id === it.quality) return QUALITY[i].mult;
    return 1;
  }
  // Base numbers scaled by the grade, to two decimals, so a factor of 1.3 on
  // 30.08 reads as 39.11 instead of a hidden fraction of a point.
  // Every commissioned piece gets its own 0.00 to 5.00 roll on top of its
  // grade. Shop stock has no serial and therefore no roll.
  var QUALITY_ROLL = 0.05;
  function gearStat(it, key, piece) {
    if (!it) return 0;
    var roll = piece && typeof piece.roll === "number" ? 1 + piece.roll / 100 : 1;
    return Math.round((it[key] || 0) * qualityMult(it) * roll * 100) / 100;
  }
  function itemDamage(it, piece) { return gearStat(it, "damage", piece); }
  function itemAccuracy(it, piece) { return gearStat(it, "accuracy", piece); }
  /* Shop armour that Torn does not list was written on a 1.5-4.8 scale; Torn's
     ratings are percentages in the 20-60 band, so those small values are lifted
     there. A bridged piece already carries Torn's rating, and the armory's own
     pieces are ratings too, so neither is touched. */
  function itemArmor(it, piece) {
    var v = gearStat(it, "armor", piece);
    if (it && it.cat === "armor" && v > 0 && v < 10) v = Math.round(v * 10 * 100) / 100;
    return v;
  }

  /* M9: systems/shops.js owns the fourteen counters, the district each one
     stands in, and the shelf every family keeps. The shim reads that list and
     keeps nothing of its own but this city's item table. */
  RC.shops.source = ITEMS;
  var SHOPS = {}, SHOP_DISTRICTS = {}, SHOP_STOCK = RC.shops.SHOP_STOCK;
  (function () {
    var list = RC.shops.SHOPS, i, s;
    for (i = 0; i < list.length; i++) {
      s = list[i];
      SHOPS[s.name] = s.items;
      SHOP_DISTRICTS[s.name] = s.district;
    }
  })();
  function shopCatalog() {
    var list = RC.shops.SHOPS, out = [], i, j, s, it, items;
    for (i = 0; i < list.length; i++) {
      s = list[i];
      items = [];
      for (j = 0; j < s.items.length; j++) {
        it = ITEMS[s.items[j]];
        if (!it) continue;
        items.push({ id: s.items[j], price: it.price, type: itemTypeOf(s.items[j]).name });
      }
      out.push({ name: s.name, district: s.district, items: items });
    }
    return out;
  }

  /* M5: systems/gym.js owns the 33 rows and their gates; the shim is done
     holding a second copy of them. */

  var JOBS = [
    {
      id: "grocery", name: "Grocery Store", req: 1, blurb: "Stacking shelves for people who will never thank you.",
      ranks: [
        { title: "Bagger", pay: 220, gain: { manual: 1.2, intelligence: 0.3, endurance: 0.8 }, promote: 0 },
        { title: "Cashier", pay: 520, gain: { manual: 1.4, intelligence: 0.7, endurance: 1 }, promote: 160 },
        { title: "Shift Lead", pay: 1100, gain: { manual: 1.8, intelligence: 1.2, endurance: 1.4 }, promote: 620 },
        { title: "Store Manager", pay: 2400, gain: { manual: 2.2, intelligence: 2, endurance: 1.8 }, promote: 1900 }
      ]
    },
    {
      id: "army", name: "Army", req: 3, blurb: "Discipline for people who cannot afford therapy.",
      ranks: [
        { title: "Recruit", pay: 380, gain: { manual: 2, intelligence: 0.4, endurance: 2.2 }, promote: 0 },
        { title: "Private", pay: 820, gain: { manual: 2.4, intelligence: 0.6, endurance: 2.6 }, promote: 240 },
        { title: "Sergeant", pay: 1800, gain: { manual: 2.8, intelligence: 1, endurance: 3 }, promote: 900 },
        { title: "Major", pay: 3800, gain: { manual: 3.2, intelligence: 1.6, endurance: 3.4 }, promote: 2600 }
      ]
    },
    {
      id: "medical", name: "Medical", req: 5, blurb: "Stitch up the city so someone else can break it again.",
      ranks: [
        { title: "Orderly", pay: 460, gain: { manual: 1, intelligence: 2.2, endurance: 1.2 }, promote: 0 },
        { title: "Nurse", pay: 1050, gain: { manual: 1.2, intelligence: 2.6, endurance: 1.5 }, promote: 300 },
        { title: "Resident", pay: 2300, gain: { manual: 1.4, intelligence: 3.2, endurance: 1.8 }, promote: 1100 },
        { title: "Surgeon", pay: 5200, gain: { manual: 1.6, intelligence: 3.8, endurance: 2.2 }, promote: 3200 }
      ]
    },
    {
      id: "law", name: "Law", req: 8, blurb: "Learn the rules well enough to charge for breaking them.",
      ranks: [
        { title: "Clerk", pay: 600, gain: { manual: 0.4, intelligence: 2.6, endurance: 0.8 }, promote: 0 },
        { title: "Paralegal", pay: 1400, gain: { manual: 0.5, intelligence: 3, endurance: 1 }, promote: 360 },
        { title: "Attorney", pay: 3100, gain: { manual: 0.6, intelligence: 3.6, endurance: 1.2 }, promote: 1300 },
        { title: "Partner", pay: 7000, gain: { manual: 0.8, intelligence: 4.2, endurance: 1.6 }, promote: 3800 }
      ]
    },
    {
      id: "education", name: "Education", req: 10, blurb: "No one respects you, but the holidays are excellent.",
      ranks: [
        { title: "Teaching Assistant", pay: 700, gain: { manual: 0.3, intelligence: 3, endurance: 0.6 }, promote: 0 },
        { title: "Teacher", pay: 1600, gain: { manual: 0.4, intelligence: 3.4, endurance: 0.8 }, promote: 400 },
        { title: "Head of Year", pay: 3400, gain: { manual: 0.5, intelligence: 3.8, endurance: 1 }, promote: 1500 },
        { title: "Principal", pay: 7600, gain: { manual: 0.6, intelligence: 4.4, endurance: 1.4 }, promote: 4200 }
      ]
    }
  ];

  var FACTIONS = [
    { id: "crew", name: "The Wrecking Crew", req: 1, blurb: "Street level muscle with a very short fuse.", perks: { gym: 0.03, crime: 0.02 } },
    { id: "syndicate", name: "Silent Syndicate", req: 3, blurb: "Quiet men, quiet money, quiet disappearances.", perks: { crime: 0.06, cash: 0.05 } },
    { id: "ironrow", name: "Iron Row", req: 6, blurb: "Old dock families who still pay their debts.", perks: { gym: 0.08, life: 0.1 } },
    { id: "nightfall", name: "Nightfall", req: 10, blurb: "Nobody has met the top of the chain and come back.", perks: { gym: 0.05, crime: 0.05, xp: 0.1, life: 0.05 } }
  ];

  /* A destination buys at 68% of what the item is worth at home, and the flight
     is now long enough that a return trip is a decision rather than a reflex.
     Fifteen foreign items exist across the six countries, which is exactly one
     manifest: the exchange centre wants one of each, so a full manifest is a
     world tour, not a shopping trip to the cheapest shelf. */
  var DESTS = [
    { id: "uk", name: "United Kingdom", minutes: 18, blurb: "Rain, history, and cheap antiques.", items: [{ id: "uk_plush", price: 5148 }, { id: "uk_watch", price: 12866 }] },
    { id: "canada", name: "Canada", minutes: 15, blurb: "Polite borders and easily resold kitsch.", items: [{ id: "ca_syrup", price: 5046 }, { id: "ca_moose", price: 9758 }] },
    { id: "mexico", name: "Mexico", minutes: 32, blurb: "Craft goods and a relaxed customs office.", items: [{ id: "mx_figurine", price: 10268 }, { id: "mx_bracelet", price: 22644 }, { id: "mx_sombrero", price: 7480 }] },
    { id: "japan", name: "Japan", minutes: 55, blurb: "Export-controlled steel and neon.", items: [{ id: "jp_sword", price: 38488 }, { id: "jp_neon", price: 15844 }, { id: "jp_lacquer", price: 25840 }] },
    { id: "southafrica", name: "South Africa", minutes: 95, blurb: "Rough stones with clean paperwork.", items: [{ id: "za_diamond", price: 97852 }, { id: "za_beads", price: 4896 }, { id: "za_wine", price: 10880 }] },
    { id: "switzerland", name: "Switzerland", minutes: 120, blurb: "A clinic that fixes your head for a fee.", items: [{ id: "ch_gold", price: 154564 }, { id: "ch_watch", price: 65280 }, { id: "xanax", price: 150000 }] }
  ];

  /* What is actually on the table when you land abroad. Three or four big
     pieces and a heap of trinkets, refilling on a clock: one trip cannot empty
     a country, and a player cannot run the same route from dawn to dusk. It is
     the same idea as a shop shelf, and it is what stops an unlimited abroad
     supply from pumping the home price every time somebody books a flight. */
  var DEST_STOCK = {
    uk_plush: { cap: 6, every: 40 },
    uk_watch: { cap: 3, every: 100 },
    ca_syrup: { cap: 6, every: 40 },
    ca_moose: { cap: 3, every: 100 },
    mx_figurine: { cap: 5, every: 50 },
    mx_bracelet: { cap: 2, every: 150 },
    mx_sombrero: { cap: 5, every: 50 },
    jp_sword: { cap: 2, every: 170 },
    jp_neon: { cap: 4, every: 90 },
    jp_lacquer: { cap: 2, every: 170 },
    za_diamond: { cap: 2, every: 300 },
    za_beads: { cap: 5, every: 60 },
    za_wine: { cap: 3, every: 100 },
    ch_gold: { cap: 2, every: 300 },
    ch_watch: { cap: 2, every: 300 },
    /* One shipment a day rather than a trickle: a hundred boxes land when the
       day turns, and when the last one goes there is nothing on that table
       until tomorrow no matter how long you stand there. */
    xanax: { cap: 100, every: 24 * 60, daily: true }
  };

  var AWARDS = [
    { id: "blooded", name: "First Blood", desc: "Win your first fight." },
    { id: "thief", name: "Sticky Fingers", desc: "Commit 10 successful crimes." },
    { id: "iron", name: "Iron Addict", desc: "Train 50 times." },
    { id: "earner", name: "Working Class", desc: "Work 25 shifts." },
    { id: "jailbird", name: "Jailbird", desc: "Spend time behind bars." },
    { id: "medic", name: "Field Medic", desc: "Use 20 medical items." },
    { id: "bust", name: "Bail Bondsman", desc: "Bust 10 people out of jail." },
    { id: "mugger", name: "Street Tax", desc: "Mug 15 players." },
    { id: "traveller", name: "Frequent Flyer", desc: "Travel abroad 10 times." },
    { id: "trader", name: "Market Maker", desc: "Sell 100 items." },
    { id: "student", name: "Perpetual Student", desc: "Complete 5 courses." },
    { id: "rich", name: "Seven Figures", desc: "Hold $1,000,000 in cash." },
    { id: "tough", name: "Hard Target", desc: "Win 100 fights." },
    { id: "level", name: "Climbing", desc: "Reach level 10." },
    { id: "veteran", name: "City Veteran", desc: "Reach level 20." },
    { id: "bare", name: "Bare", desc: "Land or take 250 hits with no armour on." }
  ];

  /* Agents and their contract board. Six offers turn over every seven days,
     and each difficulty only opens once an agent's standing reaches the number
     Torn prints for it: medium at 4, hard at 7, very hard at 11. */
  var AGENTS = [
    { id: "a1", name: "Agent One" },
    { id: "a2", name: "Agent Two" },
    { id: "a3", name: "Agent Three" },
    { id: "a4", name: "Agent Four" }
  ];
  var DIFFICULTY = [
    { id: "veryeasy", name: "Very easy", mult: 0.6, standing: 1 },
    { id: "easy",     name: "Easy",      mult: 0.8, standing: 2 },
    { id: "medium",   name: "Medium",    mult: 1.0, standing: 4 },
    { id: "hard",     name: "Hard",      mult: 1.4, standing: 7 },
    { id: "veryhard", name: "Very hard", mult: 1.9, standing: 11 }
  ];
  var MISSION_OFFERS = 6;
  var MISSION_ROTATE = 7 * 24 * 60 * MIN;

  var MISSIONS = [
    { id: "m1", name: "Learn the Ropes", desc: "Commit 3 crimes.", counter: "crimes", target: 3, cash: 1500, xp: 40 },
    { id: "m2", name: "Sweat Equity", desc: "Train 5 times at the gym.", counter: "trains", target: 5, cash: 1200, xp: 35, item: "sfak" },
    { id: "m3", name: "First Blood", desc: "Win a fight.", counter: "won", target: 1, cash: 2000, xp: 50, item: "knife" },
    { id: "m4", name: "Honest Work", desc: "Work 3 shifts.", counter: "work", target: 3, cash: 2600, xp: 55 },
    { id: "m5", name: "Night School", desc: "Complete an education course.", counter: "courses", target: 1, cash: 4000, xp: 80, item: "fak" },
    { id: "m6", name: "Good Citizen", desc: "Bust someone out of jail.", counter: "busts", target: 1, cash: 5000, xp: 90 },
    { id: "m7", name: "Loose Change", desc: "Sell 10 items on the market.", counter: "sold", target: 10, cash: 8000, xp: 110 },
    { id: "m8", name: "Passport Control", desc: "Travel abroad once.", counter: "travelled", target: 1, cash: 12000, xp: 140, item: "pistol" },
    { id: "m9", name: "Made", desc: "Join a faction.", counter: "faction", target: 1, cash: 20000, xp: 200 },
    { id: "m10", name: "Street Legend", desc: "Win 25 fights.", counter: "won", target: 25, cash: 60000, xp: 400, item: "smg" }
  ];

  // M5: systems/gym.js owns the gain formula; the attack cost stays here.
  var ATTACK_ENERGY = 10;
  // M3: core/clock.js owns the stack ceiling.
  // How long a smoke grenade covers you. It is fifteen seconds of the fight,
  // not fifteen swings: throw it and the clock is what spends it, whether you
  // stand still behind it or swing through it.
  var SMOKE_MS = 15000;
  // Losing a fight costs a slice of the cash you are carrying. Banked money is safe.
  var FIGHT_MUG_PCT = 0.15;
  // A fight has no clock over it any more: it ends when one of you is on the
  // floor, when someone breaks for the crowd, or when the turns run out.
  var RIFT_COMBAT = {
    maxTurns: 25,
    multipliers: {
      head: 3.5, throat: 3.5, heart: 3.5,
      chest: 2.0, stomach: 2.0, groin: 2.0,
      arm: 1.0, leg: 1.0, hand: 0.7, foot: 0.7
    },
    tempDebuff: { defense: 0.30, dexterity: 0.30 },
    groupDebuffPerExtra: 0.50
  };

  var TRAVEL_COST = 1200, TRAVEL_CAP = 15, TRAVEL_LEVEL = 15, REHAB_COST = 8000;

  /* ------------------------------------------------------------- mercenary
     Travel pays through the player market: you buy abroad at 68% of home
     value, carry it home and ask a real buyer a real price. The exchange
     centre is the reason the whole tour is worth flying: one of every foreign
     item, all fifteen, becomes a Mercenary Coin manifest.

     Coins buy the only gear in the game that is never sold for cash. That is
     the whole trick. A trip's profit is made on the player market, where a
     buyer pays; coins are spend-only, account-bound and never convert back to
     dollars, so the armory cannot become a printer no matter how good it gets.

     Supply and profit are both elastic, and both grow slower than the city:
       - quantity: each design opens 4 commissions, plus one for every 4
         manifests exchanged, capped at 24. Supply follows the sink, always
         trailing it.
       - profit: each piece of a design costs 10% more than the last, so the
         early buyer pockets the spread and the late one pays fair value, while
         a piece that has actually been carried into fights is worth more back
         (to a cap) than one that sat in the locker. */
  var SET_ITEMS = [
    "uk_plush", "uk_watch", "ca_syrup", "ca_moose",
    "mx_figurine", "mx_bracelet", "mx_sombrero",
    "jp_sword", "jp_neon", "jp_lacquer",
    "za_diamond", "za_beads", "za_wine",
    "ch_gold", "ch_watch"
  ];
  var SET_COINS = 120;
  var MERC_LEVEL = TRAVEL_LEVEL;

  /* No gear touches a trained battle stat and none of its numbers is a
     percentage. A weapon carries `acc` (a flat accuracy rating, read against
     the defender's dexterity in the hit roll) and `dmg` (flat damage); armour
     carries `armor` (a rating, one point is one percent off every hit). All of
     them climb with the tier, so green is the weakest and red the best, and a
     full suit of a tier is worth that tier's total. */
  var GEAR_TIERS = [
    { id: "green", name: "Green", armor: 30, acc: 350, dmg: 32, coins: 15, color: "#46c46a" },
    { id: "blue", name: "Blue", armor: 38, acc: 550, dmg: 38, coins: 30, color: "#4a9dff" },
    { id: "purple", name: "Purple", armor: 46, acc: 750, dmg: 44, coins: 50, color: "#a86bff" },
    { id: "yellow", name: "Yellow", armor: 52, acc: 1000, dmg: 50, coins: 75, color: "#ffc447" },
    // Issue #30: the red tier has to beat the best ordinary piece in the same
    // slot. The best armour sold over a counter is the Tailcoat at 7.2, and a
    // full red set is 70; the yellow tier's 52 stays put.
    { id: "red", name: "Red", armor: 70, acc: 1300, dmg: 56, coins: 110, color: "#ff5a4d" }
  ];

  /* Weapons trade strength against speed by kind, never above their tier: a
     red blade is the best thing in its lane, not a replacement for the shop's
     AK-47. Armory pieces trade defence against dexterity the same way. */
  // Issue #30: the red tier's damage is per lane, because one GEAR_TIERS.dmg
  // cannot clear the best counter weapon in every lane at once: melee 83 over
  // the Katana's 78, long 92 over the SCAR-L's 84.5, short 84 over the MP7's
  // 76.7. The other tiers keep the share formula.
  var GEAR_KINDS = [
    { id: "melee", name: "Melee", share: 0.6, redDmg: 83,
      names: ["Katana", "Katana", "Katana", "Katana", "Katana"] },
    { id: "long", name: "Long Range", share: 0.4, redDmg: 92,
      names: ["Sawn-Off .22", "Marksman Carbine", "Longslide .50", "Railpiercer", "Helios Beam Rifle"] },
    { id: "short", name: "Short Range", share: 0.5, redDmg: 84,
      names: ["Bone Shiv", "Stun Baton", "Auto-9 Machine Pistol", "Ripcore Shotgun", "Singularity Cutter"] }
  ];
  /* Armour comes in six slots and one piece of each fits at a time: the coat
     over everything, then the helmet, chest, gloves, boots and trousers. The
     weights add up to 1, so a full red suit is exactly as strong as the single
     red suit used to be: six commissions to reach it, one coin sink either
     way. */
  var ARMOR_KINDS = [
    { id: "coat", name: "Suit", share: 0.25,
      names: ["Canvas Duster", "Leather Trench", "Circuit Coat", "Nightsuit Trench", "Wraith Overcoat"] },
    { id: "helmet", name: "Helmet", share: 0.15,
      names: ["Scrap Helm", "Riot Helmet", "Spotter's Visor", "Bastion Crest", "Warlord's Aegis"] },
    { id: "chest", name: "Chest", share: 0.25,
      names: ["Padded Longcoat", "Kevlar Weave", "Reactive Plate", "Bulwark Exoshell", "Aegis Bastion"] },
    { id: "gloves", name: "Gloves", share: 0.1,
      names: ["Work Gloves", "Grip Tape Wraps", "Shock Knuckles", "Ripper Gauntlets", "Voidgrip Talons"] },
    { id: "boots", name: "Boots", share: 0.1,
      names: ["Steel Toes", "Runner Boots", "Silent Treads", "Talon Greaves", "Riftwalkers"] },
    { id: "trousers", name: "Trousers", share: 0.15,
      names: ["Denim Plates", "Armoured Cargos", "Flex Weave Legs", "Servo Greaves", "Titan Greaves"] }
  ];

  var GEAR = {};
  (function () {
    var i, t, tier;
    for (i = 0; i < GEAR_KINDS.length; i++) {
      var kind = GEAR_KINDS[i];
      for (t = 0; t < GEAR_TIERS.length; t++) {
        tier = GEAR_TIERS[t];
        GEAR["w_" + kind.id + "_" + tier.id] = {
          key: "w_" + kind.id + "_" + tier.id,
          slot: "weapon", kind: kind.id, name: kind.names[t], tier: tier.id,
          coins: tier.coins,
          // Every weapon gets the same two stats, scaled by its kind: melee
          // trades accuracy for damage, long range trades damage for accuracy,
          // and short range sits in the middle. A new kind or a new tier is
          // given its numbers here, never a percentage of the trained stats.
          accuracy: Math.round(tier.acc * (1.4 - kind.share) / 5) * 5,
          damage: (tier.id === "red" && kind.redDmg) ? kind.redDmg : Math.round(tier.dmg * (0.4 + kind.share)),
          blurb: "Tier " + tier.name + " " + kind.name.toLowerCase() + " piece."
        };
      }
    }
    for (i = 0; i < ARMOR_KINDS.length; i++) {
      var akind = ARMOR_KINDS[i];
      for (t = 0; t < GEAR_TIERS.length; t++) {
        tier = GEAR_TIERS[t];
        GEAR["a_" + akind.id + "_" + tier.id] = {
          key: "a_" + akind.id + "_" + tier.id, slot: "armor", kind: akind.id,
          name: akind.names[t], tier: tier.id,
          coins: tier.coins,
          // The tier's rating split by the slot's weight, so the six pieces
          // together are worth the whole tier: a full red suit is 60 armour.
          armor: Math.round(tier.armor * akind.share * 100) / 100,
          blurb: "Tier " + tier.name + " " + akind.name.toLowerCase() + " piece."
        };
      }
    }
  })();

  var GEAR_PRICE_STEP = 0.1, GEAR_PRICE_CAP = 2.5;
  var GEAR_CAP_BASE = 4, GEAR_SETS_PER_SLOT = 4, GEAR_CAP_MAX = 24;
  var GEAR_REFUND_SHARE = 0.7, GEAR_REFUND_MAX = 1.2, GEAR_SERVICE_FULL = 300;

  function gearTier(id) {
    for (var i = 0; i < GEAR_TIERS.length; i++) if (GEAR_TIERS[i].id === id) return GEAR_TIERS[i];
    return GEAR_TIERS[0];
  }
  function gearMade(s, key) { return (s.merc.made && s.merc.made[key]) || 0; }
  // Every piece of a design costs a little more than the last, up to 2.5x, so
  // the profit is front-loaded and the back of the run is a fair purchase.
  function gearCost(s, key) {
    var g = GEAR[key];
    if (!g) return 0;
    var mult = Math.min(GEAR_PRICE_CAP, 1 + GEAR_PRICE_STEP * gearMade(s, key));
    return Math.max(1, Math.round(g.coins * mult));
  }
  // Supply trails the sink: more manifests, more commissions, never faster.
  function gearCap(s) {
    return Math.min(GEAR_CAP_MAX, GEAR_CAP_BASE + Math.floor((s.merc.sets || 0) / GEAR_SETS_PER_SLOT));
  }
  // Profit growth: service on the piece raises what the agency pays back, to a
  // hard cap, so gear rewards use and can never become a savings account.
  function gearRefund(piece) {
    var paid = piece.paid || 0;
    var bonus = Math.min(1, (piece.service || 0) / GEAR_SERVICE_FULL);
    return Math.max(1, Math.round(paid * (GEAR_REFUND_SHARE + (GEAR_REFUND_MAX - GEAR_REFUND_SHARE) * bonus)));
  }
  function gearBonus(s) {
    var out = { strength: 0, speed: 0, defense: 0, dexterity: 0 };
    if (!s.merc || !s.merc.gear || !s.merc.gear.length) return out;
    var eq = s.merc.equipped || {};
    for (var i = 0; i < s.merc.gear.length; i++) {
      var piece = s.merc.gear[i], g = GEAR[piece.key];
      if (!g) continue;
      if (piece.serial !== eq[gearSlotId(g)]) continue;
      // Gear does not touch the four trained stats at all: a weapon's perks are
      // read per lane in laneGearBonus(), and armour is a rating read in
      // armourShare() as a cut on every hit that lands.
    }
    return out;
  }
  /* What a weapon lends the lane it is worn in: its flat accuracy rating and
     its flat damage on top of the shop weapon's own. Kept per lane so a blade
     improves the blade's swing, not every swing. */
  function laneGearBonus(s, lane) {
    var found = laneGear(s, lane), g = found && found.gear, piece = found && found.piece;
    var roll = piece && typeof piece.roll === "number" ? 1 + piece.roll / 100 : 1;
    return g
      ? { accuracy: (g.accuracy || 0) * roll, damage: Math.round((g.damage || 0) * roll * 100) / 100 }
      : { accuracy: 0, damage: 0 };
  }
  // One fight won while a piece is equipped is one unit of service.
  function gearService(s, wins) {
    if (!s.merc || !s.merc.gear) return;
    var eq = s.merc.equipped || {};
    for (var i = 0; i < s.merc.gear.length; i++) {
      var piece = s.merc.gear[i], g = GEAR[piece.key];
      if (g && piece.serial === eq[gearSlotId(g)]) piece.service = (piece.service || 0) + (wins || 1);
    }
  }
  // A lane is a lane: the three weapon kinds hang side by side and each armour
  // kind has a ring of its own, so a long gun, a pistol and a blade are worn
  // together instead of taking turns in one hand.
  function gearSlotId(g) { return g.kind; }
  function emptyEquipped() {
    return { long: null, short: null, melee: null,
      coat: null, helmet: null, chest: null, gloves: null, boots: null, trousers: null };
  }
  function mercOf(s) {
    if (!s.merc) s.merc = { coins: 0, sets: 0, gear: [], made: {}, equipped: emptyEquipped() };
    if (!s.merc.made) s.merc.made = {};
    if (!s.merc.gear) s.merc.gear = [];
    if (!s.merc.equipped) s.merc.equipped = emptyEquipped();
    var k;
    for (k in emptyEquipped()) if (!(k in s.merc.equipped)) s.merc.equipped[k] = null;
    // saves from before the armory had slots kept one suit keyed "a_<tier>"
    if (s.merc.equipped.armor) {
      if (!s.merc.equipped.chest) s.merc.equipped.chest = s.merc.equipped.armor;
      delete s.merc.equipped.armor;
    }
    // and before the three lanes they kept one weapon under "weapon"
    if (s.merc.equipped.weapon !== undefined) {
      var oldWeapon = s.merc.equipped.weapon, oldPiece = null;
      for (var oi = 0; oi < s.merc.gear.length; oi++) {
        if (s.merc.gear[oi].serial === oldWeapon) oldPiece = s.merc.gear[oi];
      }
      var oldGear = oldPiece ? GEAR[oldPiece.key] : null;
      if (oldGear && oldGear.slot === "weapon" && !s.merc.equipped[oldGear.kind]) {
        s.merc.equipped[oldGear.kind] = oldWeapon;
      }
      delete s.merc.equipped.weapon;
    }
    for (var gi = 0; gi < s.merc.gear.length; gi++) {
      var gp = s.merc.gear[gi];
      if (/^a_(green|blue|purple|yellow|red)$/.test(gp.key)) gp.key = "a_chest_" + gp.key.slice(2);
    }
    for (k in s.merc.made) {
      if (/^a_(green|blue|purple|yellow|red)$/.test(k)) {
        s.merc.made["a_chest_" + k.slice(2)] = (s.merc.made["a_chest_" + k.slice(2)] || 0) + s.merc.made[k];
        delete s.merc.made[k];
      }
    }
    if (typeof s.merc.coins !== "number") s.merc.coins = 0;
    if (typeof s.merc.sets !== "number") s.merc.sets = 0;
    return s.merc;
  }
  function gearPiece(s, serial) {
    var m = mercOf(s);
    for (var i = 0; i < m.gear.length; i++) if (m.gear[i].serial === serial) return m.gear[i];
    return null;
  }

  /* ------------------------------------------------------- foreign shelves */
  function destStockCfg(id) { return DEST_STOCK[id] || { cap: 6, every: 60 }; }
  function destShelf(s, id) {
    if (!s.destStock) s.destStock = {};
    var row = s.destStock[id];
    if (!row) row = s.destStock[id] = { qty: destStockCfg(id).cap, at: Date.now() };
    return row;
  }
  // The day a foreign table's shipment belongs to. Whole days since the epoch,
  // so the shipment lands at midnight whoever is looking.
  function destDay(ts) { return Math.floor((ts || Date.now()) / DAY); }
  function restockDests(s, now) {
    now = now || Date.now();
    if (!s.destStock) s.destStock = {};
    for (var id in DEST_STOCK) {
      if (!Object.prototype.hasOwnProperty.call(DEST_STOCK, id)) continue;
      var cfg = DEST_STOCK[id], row = s.destStock[id];
      if (!row) { s.destStock[id] = { qty: cfg.cap, at: now }; continue; }
      if (cfg.daily) {
        if (destDay(row.at) !== destDay(now)) { row.qty = cfg.cap; row.at = now; }
        continue;
      }
      if (row.qty >= cfg.cap) { row.qty = cfg.cap; row.at = now; continue; }
      var every = cfg.every * MIN, since = now - (row.at || now);
      var n = Math.floor(since / every);
      if (n > 0) {
        row.qty = Math.min(cfg.cap, (row.qty || 0) + n);
        row.at = (row.at || now) + n * every;
      }
      if (row.qty >= cfg.cap) { row.qty = cfg.cap; row.at = now; }
    }
  }
  // Whole units on the table, and how long until the next one is laid out.
  function destHave(s, id) {
    restockDests(s);
    return Math.max(0, Math.floor(destShelf(s, id).qty + 1e-9));
  }
  function destNextMs(s, id) {
    var cfg = destStockCfg(id), row = destShelf(s, id);
    if (cfg.daily) return DAY - (Date.now() % DAY);
    if (row.qty >= cfg.cap) return cfg.every * MIN;
    var passed = Date.now() - (row.at || Date.now());
    return Math.max(0, cfg.every * MIN - (passed % (cfg.every * MIN)));
  }

  /* ------------------------------------------------------------ the city's cut
     Money used to flow in and stay in: wages and crime paid out several times
     what the shelf and the bail desk took back, so a thousand players finished
     six months sitting on billions. These four drains are what keeps the money
     supply honest, and every one of them climbs with level so a new player
     still gets off the ground. */
  var WAGE_TAX_BASE = 0.10;       // a tenth of every payday, from level 1
  var WAGE_TAX_STEP = 0.01;       // plus a point for every three levels
  var WAGE_TAX_MAX = 0.25;

  /* ------------------------------------------------------- The Rift Exchange
     A share market with eight listed companies, priced the way a real one
     moves: every stock walks through quiet, running-hot, sliding and
     correcting phases, the step is scaled by how volatile that company is,
     a long absence is caught up a step at a time, and a holding pays a
     dividend once a game day. Buying and selling only move money between the
     pocket and the shares - the broker takes a cut each way - so the one
     thing the exchange creates is that dividend. */
  var STOCK_STEP_MS = 1 * 1000;   // one price step every second of real time
  var STOCK_SYNC_MS = 5 * 1000;   // how often the Exchange tab pulls a fresh tick
  // A week away is caught up and no further: the Exchange promises that coming
  // back after seven days finds the book where the market left it, so seven
  // days of steps are replayed. A short absence is walked on the spot; a long
  // one is walked in slices, a few milliseconds at a time, so the page keeps
  // painting and taking taps while it catches up instead of freezing on a
  // phone. Nothing is ever walked twice: a request that lands mid-catch-up
  // waits on the same run.
  var STOCK_CATCHUP = 7 * DAY / STOCK_STEP_MS;
  var STOCK_CATCHUP_SYNC = 2 * HOUR / STOCK_STEP_MS;   // up to two hours walks at once
  var STOCK_CATCHUP_SLICE_STEPS = 10000;               // steps per batch: a fixed rate, not a race against a stopwatch
  var STOCK_HISTORY = 90;         // steps kept for the chart
  // The drifts and volatilities below were tuned for a ten-minute window. Each
  // step scales that drift down to its own length, takes a matching slice of
  // the noise and gives a phase more steps to run, so the market still travels
  // the same distance over an hour - it simply shows you every step.
  var STOCK_TUNE_MS = 10 * MIN;
  var STOCK_DRIFT_K = STOCK_STEP_MS / STOCK_TUNE_MS;
  var STOCK_NOISE_K = Math.sqrt(STOCK_DRIFT_K);
  var STOCK_PHASE_K = 1 / STOCK_DRIFT_K;
  var STOCK_MAX_ORDER = 100000;   // shares the desk fills in one order
  var STOCK_FEE = 0.02;           // the desk's default commission, charged each way
  // A gap is not on a schedule: every step draws its own small chance, so the
  // wait between two of them is random too - minutes, then an hour or two. It
  // lands at any price and either way, and it is a real move, not a drift.
  var STOCK_JUMP_RATE = 1 / (90 * 60);   // a gap per listing every ninety minutes on average
  var STOCK_JUMP_MIN = 0.04;             // the smallest gap, this way ...
  var STOCK_JUMP_MAX = 0.12;             // ... or that way, drawn fresh every time

  // A market downturn wave. It is drawn from the save's own seed, so the same
  // save sees the same slides however it is walked: one arrives every six to
  // ten days, runs two to three days, and gives up fifteen to twenty-five
  // percent of the book. It is the market and nothing else - the tide pulls
  // every listing down a path and the holdings follow the tape - so no dollar
  // is ever taken off the account to pay for it.
  var STOCK_BEAR_MIN_GAP = 6 * DAY / STOCK_STEP_MS;
  var STOCK_BEAR_MAX_GAP = 10 * DAY / STOCK_STEP_MS;
  var STOCK_BEAR_MIN_RUN = 2 * DAY / STOCK_STEP_MS;
  var STOCK_BEAR_MAX_RUN = 3 * DAY / STOCK_STEP_MS;
  var STOCK_BEAR_MIN_DROP = 0.15;
  var STOCK_BEAR_MAX_DROP = 0.25;
  var STOCK_BEAR_PULL = 0.05;            // how hard the tide holds the book to its path

  // The four phases a listing cycles through, and the drift each one gives a
  // house of a given risk grade. A boom lifts everything; a dip hurts the wild
  // names far more than the steady ones, and news lands harder on them too.
  var STOCK_PHASES = {
    accumulation: { label: "quiet" },
    boom: { label: "running hot" },
    dip: { label: "sliding" },
    correction: { label: "correcting" }
  };
  var STOCK_RISK = {
    moderate: { accumulation: 0.0006, boom: 0.019, dip: -0.022, correction: -0.014, news: 0.03 },
    high: { accumulation: 0, boom: 0.028, dip: -0.033, correction: -0.019, news: 0.045 },
    extreme: { accumulation: 0, boom: 0.037, dip: -0.045, correction: -0.027, news: 0.065 }
  };
  var STOCK_SURGES = [
    "quarterly numbers beat the street and the buyers pile in",
    "a product nobody expected is selling faster than it can be made",
    "a sovereign fund quietly takes a position",
    "a rival stumbles and the business takes its customers"
  ];
  var STOCK_CRASHES = [
    "a regulator opens a file and the sellers do not wait",
    "the quarter missed, and the miss was large",
    "institutions are dumping the sector and this is in the way",
    "a false dawn: the whales sold the top to everybody else"
  ];

  // The twenty-four houses quoted on the Rift Exchange. Tickers, sectors and risk
  // grades are the desk's own; the prices are scaled to this city's money, so
  // the cheapest share is pocket change and the dearest is a serious position.
  var STOCKS = [
    { id: "applex", name: "Applex", ticker: "APLX", sector: "Devices and smart tech", risk: "moderate", group: "tech", riskLabel: "Moderate risk · steady demand", price: 48, min: 16, max: 140, vol: 0.052, fee: 0.018, div: 0.06 },
    { id: "macrosoft", name: "Macrosoft", ticker: "MCRS", sector: "Cloud and enterprise software", risk: "moderate", group: "tech", riskLabel: "Moderate risk · steady demand", price: 82, min: 27, max: 240, vol: 0.052, fee: 0.019, div: 0.09 },
    { id: "googol", name: "Googol", ticker: "GOGL", sector: "Search and artificial intelligence", risk: "high", group: "tech", riskLabel: "High risk · sharp swings", price: 135, min: 45, max: 390, vol: 0.062, fee: 0.02, div: 0.08 },
    { id: "amazoon", name: "Amazoon", ticker: "AMZNX", sector: "Online trade and cloud", risk: "high", group: "tech", riskLabel: "High risk · fast growth", price: 225, min: 75, max: 650, vol: 0.068, fee: 0.022, div: 0.14 },
    { id: "meto", name: "Meto", ticker: "METO", sector: "Social networks and virtual worlds", risk: "high", group: "social", riskLabel: "High risk · big moves either way", price: 390, min: 130, max: 1130, vol: 0.082, fee: 0.024, div: 0.2 },
    { id: "teslo", name: "Teslo", ticker: "TSLO", sector: "Electric cars and power", risk: "extreme", group: "industry", riskLabel: "Extreme risk · news and violence", price: 640, min: 210, max: 1850, vol: 0.102, fee: 0.027, div: 0.22 },
    { id: "nvidio", name: "Nvidio", ticker: "NVDO", sector: "AI processors", risk: "extreme", group: "ai", riskLabel: "Extreme risk · huge AI runs", price: 1050, min: 350, max: 3050, vol: 0.096, fee: 0.026, div: 0.3 },
    { id: "tsmx", name: "TSMX", ticker: "TSMX", sector: "Chip fabrication", risk: "high", group: "ai", riskLabel: "High risk · global supply chains", price: 1700, min: 560, max: 4900, vol: 0.076, fee: 0.022, div: 0.65 },
    { id: "aramko", name: "Aramko", ticker: "ARMK", sector: "Oil and petrochemicals", risk: "moderate", group: "energy", riskLabel: "Moderate risk · strong payouts, lower commission", price: 2750, min: 900, max: 7950, vol: 0.054, fee: 0.017, div: 3.2 },
    { id: "lvmx", name: "LVMX", ticker: "LVX", sector: "Global luxury houses", risk: "high", group: "consumer", riskLabel: "High risk · luxury markets", price: 4300, min: 1400, max: 12500, vol: 0.068, fee: 0.022, div: 2.4 },
    { id: "openia", name: "OpenIA", ticker: "OIA", sector: "Frontier AI models", risk: "extreme", group: "ai", riskLabel: "Extreme risk · an AI listing with a fuse", price: 6600, min: 2200, max: 19000, vol: 0.108, fee: 0.03, div: 1.8 },
    { id: "spacox", name: "SpacoX", ticker: "SPXO", sector: "Space and satellites", risk: "extreme", group: "space", riskLabel: "Extreme risk · a launch, or a delay", price: 10500, min: 3500, max: 30500, vol: 0.104, fee: 0.029, div: 2.6 },
    { id: "berkshyre", name: "Berkshyre Global", ticker: "BRKX", sector: "Global investment conglomerate", risk: "moderate", group: "finance", riskLabel: "Moderate risk · heavy institutional money", price: 16500, min: 5500, max: 48000, vol: 0.06, fee: 0.02, div: 9.5 },
    { id: "blackrokk", name: "BlackRokk", ticker: "BLRK", sector: "Asset management and funds", risk: "high", group: "finance", riskLabel: "High risk · the trillion-dollar gate", price: 26000, min: 8600, max: 76000, vol: 0.074, fee: 0.024, div: 12 },
    { id: "walmrt", name: "Walmrt", ticker: "WLMT", sector: "Discount retail and groceries", risk: "moderate", group: "retail", riskLabel: "Moderate risk · thin margins, steady footfall", price: 74, min: 25, max: 215, vol: 0.048, fee: 0.016, div: 0.42 },
    { id: "sheinx", name: "Sheinx", ticker: "SHNX", sector: "Online fast fashion", risk: "high", group: "retail", riskLabel: "High risk · a trend can turn in a week", price: 33, min: 11, max: 96, vol: 0.078, fee: 0.024, div: 0.05 },
    { id: "pfizor", name: "Pfizor", ticker: "PFZR", sector: "Pharmaceuticals", risk: "moderate", group: "health", riskLabel: "Moderate risk · patent cliffs and pipelines", price: 58, min: 19, max: 168, vol: 0.05, fee: 0.017, div: 0.9 },
    { id: "genetek", name: "Genetek", ticker: "GNTK", sector: "Gene therapy", risk: "extreme", group: "health", riskLabel: "Extreme risk · one trial decides it", price: 380, min: 125, max: 1100, vol: 0.112, fee: 0.03, div: 0.15 },
    { id: "unihlth", name: "UniHealth", ticker: "UNHL", sector: "Hospitals and health cover", risk: "moderate", group: "health", riskLabel: "Moderate risk · regulated, defensive demand", price: 620, min: 205, max: 1800, vol: 0.046, fee: 0.016, div: 5.4 },
    { id: "dronex", name: "Dronex", ticker: "DRNX", sector: "Autonomous systems and drones", risk: "extreme", group: "defence", riskLabel: "Extreme risk · a contract, or a crash", price: 210, min: 70, max: 610, vol: 0.108, fee: 0.029, div: 0.12 },
    { id: "lockmart", name: "Lockmart", ticker: "LKMT", sector: "Defence and aerospace", risk: "moderate", group: "defence", riskLabel: "Moderate risk · long contracts, small swings", price: 1450, min: 480, max: 4200, vol: 0.05, fee: 0.018, div: 6.8 },
    { id: "aurum", name: "Aurum", ticker: "AURM", sector: "Gold and precious metals", risk: "moderate", group: "metals", riskLabel: "Moderate risk · a hedge that pays a little", price: 3200, min: 1050, max: 9300, vol: 0.058, fee: 0.019, div: 7.5 },
    { id: "coinstack", name: "Coinstack", ticker: "CNST", sector: "Crypto exchange and custody", risk: "extreme", group: "crypto", riskLabel: "Extreme risk · the whole book follows it", price: 260, min: 85, max: 760, vol: 0.115, fee: 0.031, div: 0.3 },
    { id: "ironhelm", name: "Ironhelm", ticker: "IRHM", sector: "Heavy machinery and mining", risk: "high", group: "industry", riskLabel: "High risk · a cycle, not a story", price: 880, min: 290, max: 2550, vol: 0.072, fee: 0.021, div: 4.1 }
  ];

  function stockDef(id) {
    for (var i = 0; i < STOCKS.length; i++) if (STOCKS[i].id === id) return STOCKS[i];
    return null;
  }

  // How hard a market-wide move bites each risk grade. A theme factor rides on
  // top, so the houses in one theme move together the way a real sector does.
  var STOCK_BETA = { moderate: 0.75, high: 1.1, extreme: 1.35 };

  // One step of the shared tape: a market factor and one per theme, both an
  // AR(1) so a wave builds and fades instead of arriving as white noise.
  function stockFactors(x) {
    // A near random walk, not an oscillation: market beta drifts for a while,
    // so the whole book leans one way for a stretch and then the other.
    x.mkt = clamp((x.mkt || 0) * 0.996 + (stockRnd(x) - 0.5) * 2 * 0.0001, -0.0008, 0.0008);
    x.themes = x.themes || {};
    var seen = {}, i, g;
    for (i = 0; i < STOCKS.length; i++) seen[STOCKS[i].group] = 1;
    for (g in seen) {
      if (!Object.prototype.hasOwnProperty.call(seen, g)) continue;
      x.themes[g] = clamp((x.themes[g] || 0) * 0.994 + (stockRnd(x) - 0.5) * 2 * 0.00012, -0.001, 0.001);
    }
    // A slow read of the same factors: the tide the desk checks before it swims.
    x.tide = (x.tide || 0) * 0.95 + x.mkt * 0.05;
    // A downturn wave leans the whole tide one way while it runs.
    if (x.bear) x.tide = Math.min(x.tide, -0.0004);
    x.themeTide = x.themeTide || {};
    for (g in seen) {
      if (!Object.prototype.hasOwnProperty.call(seen, g)) continue;
      x.themeTide[g] = (x.themeTide[g] || 0) * 0.95 + x.themes[g] * 0.05;
    }
    return x;
  }

  // A seeded draw for the wave schedule. The same seed draws the same gap, the
  // same length and the same depth every time; Math.random is never used, so a
  // wave cannot depend on how many other draws the tape happened to make.
  function stockBearDraw(seed, n) {
    var h = (seed + Math.imul(n + 1, 0x9e3779b1)) >>> 0;
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0;
    h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0;
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  // Issue #42: every draw the market makes comes from this one stream, built on
  // the same hash the wave schedule uses. It used to come from Math.random, so
  // one seed and one appetite filled a different book on every load: 55 trades
  // on one, 64 on the next, with the tape clock landing on the same value both
  // times. The count is saved with the tape, so a catch-up that resumes after a
  // reload carries on drawing where it stopped.
  function stockRnd(x) {
    x.draw = (x.draw || 0) + 1;
    return stockBearDraw(x.marketSeed, x.draw);
  }
  function stockBearGap(x, i) {
    return Math.round(STOCK_BEAR_MIN_GAP + stockBearDraw(x.bearSeed, i * 4) * (STOCK_BEAR_MAX_GAP - STOCK_BEAR_MIN_GAP));
  }
  function stockBearRun(x, i) {
    return Math.round(STOCK_BEAR_MIN_RUN + stockBearDraw(x.bearSeed, i * 4 + 1) * (STOCK_BEAR_MAX_RUN - STOCK_BEAR_MIN_RUN));
  }
  function stockBearDrop(x, i) {
    return Math.round((STOCK_BEAR_MIN_DROP + stockBearDraw(x.bearSeed, i * 4 + 2) *
      (STOCK_BEAR_MAX_DROP - STOCK_BEAR_MIN_DROP)) * 1000) / 1000;
  }
  // The seed belongs to the save: the day the book opened and who owns it, hashed
  // once and kept, so a reload or a catch-up cannot reshuffle the schedule.
  function stockBearSeedOf(s, x) {
    var str = String((s.player && s.player.name) || "") + "|" + String(x.at || 0);
    var h = 0x811c9dc5, i;
    for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    h ^= h >>> 13;
    return (h >>> 0) || 0x2f6e2b1;
  }

  // Start, end or clear a wave on its own schedule, once per walked step.
  function stockBearStep(x, at) {
    var i, d, row;
    if (!x.bear) {
      if ((x.steps || 0) < (x.bearNext || 0)) return;
      var idx = x.bearIdx || 0;
      x.bear = {
        idx: idx, start: x.steps, until: x.steps + stockBearRun(x, idx),
        drop: stockBearDrop(x, idx), from: {},
        headline: "Market downturn: the book has turned and the sellers are in charge."
      };
      for (i = 0; i < STOCKS.length; i++) {
        d = STOCKS[i]; row = x.rows[d.id];
        if (!row) continue;
        x.bear.from[d.id] = row.p;
        row.headline = d.name + " is sliding with the whole market, and there are no buyers left.";
        row.newsAt = at; row.newsDir = -1;
      }
      return;
    }
    if ((x.steps || 0) >= x.bear.until) {
      x.bearIdx = (x.bear.idx || 0) + 1;
      x.bearNext = x.bear.until + stockBearGap(x, x.bearIdx);
      x.bear = null;
    }
  }

  // Issue #39: the book's clock is built on the tape's own step grid, not on the
  // millisecond the first row happened to be created. A tape that starts at a
  // step boundary reads the same prices for the same number of steps, so two
  // runs of one seed over one week stamp the same times and fill the same book.
  // Issue #40: it also starts at the beginning of a tape day. A book that opened
  // at 14:07 landed its dividends on a different step in every run, and that
  // alone moved the desk's equity and every trade sized off it.
  function stockTapeNow() {
    return Math.floor(Date.now() / DAY) * DAY;
  }
  function exchangeOf(s) {
    var x = s.exchange;
    if (!x) x = s.exchange = { at: stockTapeNow(), divAt: stockTapeNow(), rows: {}, shares: {} };
    if (!x.rows) x.rows = {};
    if (!x.shares) x.shares = {};
    if (!x.at) x.at = stockTapeNow();
    if (!x.divAt) x.divAt = stockTapeNow();
    // When the save was last looked at on the wall clock. This is the only
    // wall-clock question the tape asks (issue #40); everything the book does is
    // stamped on `x.at`.
    if (!(x.seen > 0)) x.seen = Date.now();
    if (!x.orders) x.orders = [];
    if (!x.shorts) x.shorts = {};
    if (!x.bot) x.bot = { on: false, step: 0, trades: 0, used: {}, last: null };
    if (!x.history) x.history = [];
    // How many steps this book has walked, so a wave's schedule is measured in
    // the tape's own time rather than in how long the page was open.
    if (typeof x.steps !== "number") x.steps = 0;
    // The downturn schedule belongs to the save, drawn once and kept.
    if (!x.bearSeed) x.bearSeed = stockBearSeedOf(s, x);
    // The market's own draws belong to the tape's start, so pinning `at` pins the
    // book, and two loads of one save draw the same prices. Built from both
    // halves of the millisecond stamp so two tapes a 32-bit wrap apart cannot
    // share a stream, and never 0, which would draw a flat zero every time.
    if (!(x.marketSeed > 0)) {
      var tape = x.at || 0;
      x.marketSeed = ((((tape / 4294967296) | 0) ^ (tape >>> 0)) >>> 0) || 1;
    }
    if (!(x.bearNext > 0)) x.bearNext = stockBearGap(x, 0);
    // What every fill the book has taken since it opened adds up to. The record
    // below is capped at 240 rows, so once a session runs past that the sum can
    // no longer be rebuilt from it: the running total lives beside the fills in
    // the save and takes each one as it closes. A save written before the
    // counter existed starts from the fills it still holds.
    if (typeof x.realised !== "number") {
      var seeded = 0;
      for (var hx = 0; hx < x.history.length; hx++) seeded += x.history[hx].pl || 0;
      x.realised = cents2(seeded);
    }
    for (var i = 0; i < STOCKS.length; i++) {
      var d = STOCKS[i], row = x.rows[d.id];
      if (!row) {
        row = x.rows[d.id] = {
          p: d.price, prev: d.price, left: 8 + (i % 5) * 3,
          phase: ["accumulation", "boom", "dip", "correction"][i % 4],
          hist: [d.price], headline: d.name + " opened the book at " + fmt(d.price) + "."
        };
        continue;
      }
      if (typeof row.p !== "number" || !(row.p > 0)) row.p = d.price;
      if (typeof row.prev !== "number" || !(row.prev > 0)) row.prev = row.p;
      if (!STOCK_PHASES[row.phase]) row.phase = "accumulation";
      if (!(row.left >= 0)) row.left = 8;
      if (!row.hist || !row.hist.length) row.hist = [row.p];
      row.p = clamp(row.p, d.min, d.max);
    }
    // A save written before a short was carried as a mark has no mark on its
    // shorts. Start them from where the tape stands right now and leave the
    // wallet exactly as it is, so the shares in the position never move the
    // cash: from here on it only follows the profit or the loss.
    for (var sid in x.shorts) {
      if (!Object.prototype.hasOwnProperty.call(x.shorts, sid)) continue;
      var sd = stockDef(sid), sh = x.shorts[sid];
      if (!sd || !sh || !(sh.qty > 0) || sh.mark !== undefined) continue;
      sh.mark = stockShortMark(sd, x.rows[sid], sh);
    }
    return x;
  }

  function stockRowOf(s, d) { return exchangeOf(s).rows[d.id]; }

  // When a phase runs out the desk picks the next one. A price under the
  // listing price makes a turn upward more likely, a price well over it makes
  // a top more likely, and the wilder grades turn faster.
  function stockCycle(row, d, m, x) {
    var roll = stockRnd(x);
    var left = Math.round((10 + Math.floor(stockRnd(x) * 12)) * STOCK_PHASE_K);
    var lift = m < 0.78 ? 0.16 : m > 1.28 ? -0.16 : 0;
    if (row.phase === "accumulation") return { phase: roll < 0.55 + lift ? "boom" : "dip", left: left };
    if (row.phase === "boom") return { phase: roll < 0.55 + lift ? "correction" : roll < 0.88 ? "dip" : "accumulation", left: left };
    if (row.phase === "correction") return { phase: roll < 0.6 ? "dip" : "accumulation", left: left };
    return { phase: m < 0.64 || roll < 0.5 ? "boom" : "accumulation", left: left };
  }

  // One price step. The phase sets the drift, the risk grade sets how hard the
  // drift bites and how often news lands, being far above or below the listing
  // price pulls the stock back, and the company's own volatility sets the noise.
  function stockStep(row, d, at, mkt, theme, bear, stepNow, x) {
    var m = row.p / d.price;
    var risk = STOCK_RISK[d.risk] || STOCK_RISK.high;
    if (!(row.left > 0)) {
      var next = stockCycle(row, d, m, x);
      row.phase = next.phase;
      row.left = next.left;
    }
    row.left -= 1;
    var drift = risk[row.phase] * STOCK_DRIFT_K;
    if (m > 1.48) drift -= 0.018 * STOCK_DRIFT_K;
    if (m < 0.72) drift += 0.017 * STOCK_DRIFT_K;
    if (m > 1.95) drift -= 0.022 * STOCK_DRIFT_K;
    if (m < 0.45) drift += 0.02 * STOCK_DRIFT_K;

    var shock = 0, roll = stockRnd(x), news = risk.news * STOCK_DRIFT_K;
    if (m > 1.3 && roll < news) {
      shock = -(0.09 + stockRnd(x) * 0.16);
      row.phase = "dip"; row.left = Math.round(8 * STOCK_PHASE_K);
      row.headline = d.name + ": " + STOCK_CRASHES[Math.floor(stockRnd(x) * STOCK_CRASHES.length)] + ".";
      row.newsAt = at || Date.now(); row.newsDir = -1;
    } else if (m < 0.7 && roll < news * 1.25) {
      shock = 0.09 + stockRnd(x) * 0.15;
      row.phase = "boom"; row.left = Math.round(8 * STOCK_PHASE_K);
      row.headline = d.name + ": " + STOCK_SURGES[Math.floor(stockRnd(x) * STOCK_SURGES.length)] + ".";
      row.newsAt = at || Date.now(); row.newsDir = 1;
    } else if (roll < 0.014 * STOCK_DRIFT_K) {
      shock = 0.08 + stockRnd(x) * 0.12;
      row.phase = "boom"; row.left = Math.round(8 * STOCK_PHASE_K);
      row.headline = d.name + ": " + STOCK_SURGES[Math.floor(stockRnd(x) * STOCK_SURGES.length)] + ".";
      row.newsAt = at || Date.now(); row.newsDir = 1;
    } else if (roll > 1 - 0.014 * STOCK_DRIFT_K) {
      shock = -(0.1 + stockRnd(x) * 0.16);
      row.phase = "dip"; row.left = Math.round(8 * STOCK_PHASE_K);
      row.headline = d.name + ": " + STOCK_CRASHES[Math.floor(stockRnd(x) * STOCK_CRASHES.length)] + ".";
      row.newsAt = at || Date.now(); row.newsDir = -1;
    }

    // A gap can land at any moment the extreme-news draws above missed: no
    // phase, price or clock decides it, and both ways and every size are drawn
    // fresh, so the tape can lurch out of a quiet stretch with no warning.
    if (!shock && stockRnd(x) < STOCK_JUMP_RATE) {
      var up = stockRnd(x) < 0.5;
      shock = (up ? 1 : -1) * (STOCK_JUMP_MIN + stockRnd(x) * (STOCK_JUMP_MAX - STOCK_JUMP_MIN));
      row.headline = d.name + ": " + (up ? STOCK_SURGES : STOCK_CRASHES)[Math.floor(stockRnd(x) * 4)] + ".";
      row.newsAt = at || Date.now(); row.newsDir = up ? 1 : -1;
      // A gap is kept apart from a headline: it is not a story the desk can fade
      // but a hole in the tape, and it is tradeable in its own direction.
      row.gapAt = at || Date.now(); row.gapDir = up ? 1 : -1; row.gapPct = Math.abs(shock);
    }
    if (shock) row.jumps = (row.jumps || 0) + 1;

    var noise = (stockRnd(x) - 0.5) * 2 * d.vol * STOCK_NOISE_K;
    // Volatility clusters, as it does on a real tape: a busy stretch keeps the
    // next steps busy and a quiet one keeps them quiet. The state is an AR(1)
    // around one, so the market calms down again rather than staying wild.
    row.vs = clamp(1 + (row.vs == null ? 0 : row.vs - 1) * 0.9 + (stockRnd(x) - 0.5) * 0.28, 0.45, 2.6);
    noise *= row.vs;
    // Fat tails: now and then a step is far bigger than the noise alone allows.
    if (stockRnd(x) < 0.03) noise *= 2.5;
    var beta = STOCK_BETA[d.risk] || 1;
    var shared = beta * (mkt || 0) + (theme || 0);
    var price = row.p * (1 + drift + noise + shock + shared);
    if (!(price > 0)) price = d.price;
    // The downturn wave is the market's own tide: while it runs, the whole book
    // is pulled down a path that gives up the wave's share, so a holding loses
    // value because the tape fell, never because the account was charged.
    if (bear && bear.until > (stepNow || 0) && bear.from && bear.from[d.id] > 0) {
      var waveRun = Math.max(1, bear.until - bear.start);
      var waveAt = clamp(((stepNow || 0) - bear.start) / waveRun, 0, 1);
      var wavePath = bear.from[d.id] * (1 - bear.drop * waveAt);
      price = price + (wavePath - price) * STOCK_BEAR_PULL;
    }
    price = Math.round(clamp(price, d.min, d.max) * 100) / 100;
    row.prev = row.p;
    row.p = price;
    row.hist.push(price);
    if (row.hist.length > STOCK_HISTORY) row.hist.shift();
    return price;
  }

  // A dividend is a fixed amount per share, not a slice of the price, so a
  // holding pays the same on a bad day as on a good one.
  function stockDividendOf(d, qty) { return Math.round(d.div * qty * 100) / 100; }

  function exchangeValue(s) {
    var x = exchangeOf(s), v = 0;
    for (var id in x.shares) {
      if (!Object.prototype.hasOwnProperty.call(x.shares, id)) continue;
      var d = stockDef(id), h = x.shares[id];
      if (!d || !h || !(h.qty > 0)) continue;
      v += h.qty * (x.rows[id] ? x.rows[id].p : d.price);
    }
    // A short is not a negative holding here: its mark is carried in the wallet
    // itself (stockMarkShorts), so the book's value is the shares held outright.
    return Math.round(v);
  }

  // What all the cash on you is: the wallet plus every long at the tape now.
  // Opening a holding moves money into shares rather than spending it, so it does
  // not cost the total the price of the shares, and a step of the tape moves
  // this figure by exactly what it moves the shares - which is what the desk's
  // Open P/L moves by. Shorts are already marked into the wallet, so their
  // side is not counted twice.
  function stockTotalCash(s) {
    return cents2(s.player.cash + exchangeValue(s));
  }

  // The state the screens are painted from. They read the header and every
  // "cash" label off player.cash, so that is the total, while the wallet stays
  // the money actually on you and spendable is what may leave it: the wallet
  // less a profit still riding on a short that has to be bought back first.
  function clientState(s) {
    var out = {}, k;
    for (k in s) if (Object.prototype.hasOwnProperty.call(s, k)) out[k] = s[k];
    out.player = {};
    for (k in s.player) if (Object.prototype.hasOwnProperty.call(s.player, k)) out.player[k] = s.player[k];
    out.player.cash = stockTotalCash(s);
    out.shopCatalog = shopCatalog();
    out.itemTypes = ITEM_TYPES;
    out.storeCatalog = STORE_OFFERS;
    out.player.wallet = cents2(s.player.cash);
    out.player.spendable = stockCashOnHand(s);
    return out;
  }

  // One walked step of the tape: the factors move, a downturn wave may start or
  // end on its own schedule, every listing steps, the order book works and the
  // auto-desk takes its pass.
  // The day's brake, checked on every step rather than on the desk's own pass.
  // A pass runs thirty steps apart, and a book already up could clear the cap
  // twice over inside that gap; one step of tape is a moment, so the cap holds.
  // The day is counted off the tape, so a catch-up that walks a week sees seven.
  var STOCK_DAY_MS = 24 * 3600 * 1000;
  function stockBotDay(s, x, b) {
    var n = Math.floor((x.at || 0) / STOCK_DAY_MS);
    if (!b.day || b.day.n !== n) {
      // Issue #23: the day opens with the equity the previous step closed on,
      // not with whatever the book is worth after the first step of the new day
      // has already traded. The lazy figure could put the line above the real
      // open, and a day's close could then land past 1.2x without the brake
      // seeing it.
      var open = b.lastEq != null ? b.lastEq : cents2(s.player.cash + exchangeValue(s));
      b.day = { n: n, open: open, hit: 0 };
    }
    return b.day;
  }
  // What the book can move in one step of tape: every holding, long or short,
  // at the tape's price. A step multiplies the notional, so this is the size
  // that decides how far the mark can jump before the next check.
  function stockBotExposure(x) {
    var v = 0, id, h, sh, d;
    for (id in x.shares) {
      h = x.shares[id]; d = stockDef(id);
      if (!h || !(h.qty > 0) || !d) continue;
      v += h.qty * (x.rows[id] ? x.rows[id].p : d.price);
    }
    for (id in x.shorts) {
      sh = x.shorts[id];
      if (!sh || !(sh.qty > 0)) continue;
      v += sh.qty * (x.rows[id] ? x.rows[id].p : 0);
    }
    return v;
  }

  // The day is made: the book goes flat at the tape and the desk stands down
  // until the next day opens. Stopping new entries alone would not hold the
  // rule, because a loaded book keeps gaining while it is held; closing it is
  // what makes the cap observable. Every exit pays its commission like any
  // other, so the day lands a touch under the cap it tripped.
  function stockBotFlatten(s, x, day, now, eq, note) {
    var b = x.bot, id, closed = 0;
    // Working entries are called off first: a buy stop left in the book would
    // fill after the desk stood down and put a fresh book on a day that is
    // already decided.
    for (var i = 0; i < STOCKS.length; i++) stockBotClear(s, "bot-" + STOCKS[i].id);
    for (id in x.shares) {
      var h = x.shares[id], d = stockDef(id);
      if (!h || !(h.qty > 0) || !d) continue;
      if (stockLongSell(s, d, x.rows[id], h.qty, note, "bot", h.kind || "day")) closed++;
    }
    for (id in x.shorts) {
      var sh = x.shorts[id], sd = stockDef(id);
      if (!sh || !(sh.qty > 0) || !sd) continue;
      if (stockShortCover(s, sd, x.rows[id], sh.qty, note, "bot", sh.kind || "day")) closed++;
    }
    day.hit = 1;
    day.at = now;
    day.took = cents2(eq - day.open);
    b.days = (b.days || 0) + 1;
    if (closed) b.last = { text: "Day made: " + closed + " closed at " + fmt(eq), at: now };
    return closed;
  }

  function stockBotDayBrake(s, x, now) {
    var b = x.bot;
    if (!b || !b.on) return;
    var eq = cents2(s.player.cash + exchangeValue(s));
    var day = stockBotDay(s, x, b);
    // Issue #27: the cap is literal. A step of tape cannot be interrupted and a
    // loaded book can jump a percent on one, so the brake cannot wait for the
    // mark to reach 1.2x and then close it there: the step past the line would
    // already have happened. Instead the room a step can take on this save is
    // measured from the mark itself - the largest gain any step has made - and
    // reserved ahead of the line. Nothing else is reserved, and the day close
    // still lands under the cap because the book is closed before it.
    var prev = b.markAt;
    if (prev > 0 && !day.hit) {
      var gain = eq / prev - 1;
      if (gain > (b.stepGain || 0)) b.stepGain = gain;
    }
    b.markAt = eq;
    // Remember this step's mark for the next day's opening line, whichever way
    // this one ends.
    b.lastEq = eq;
    if (day.hit || !(day.open > 0)) return;
    // The room to reserve is whichever is larger: a step like the biggest this
    // save has taken (three of them, so a doubling of the worst still fits), or
    // a step on the book as it stands. A book can carry several times the
    // equity early in a day, and then a half-percent step of tape is a few
    // percent of the mark, so the exposure is the term that holds the first
    // day; the measured gain is the term that holds a save already walking.
    var byStep = 5 * (b.stepGain || 0);
    var reserve = day.open * clamp(byStep, 0.03, 0.1);
    var room = day.open * STOCK_BOT.dayCap - eq;
    // The book's own exposure only has to be measured where it can matter: the
    // reserve is never above ten percent, so a day with more room than twelve is
    // nowhere near the line and the pass over the positions is skipped. That
    // keeps the per-step cost of the brake down to the one mark it already
    // took, which is what the catch-up walk pays for.
    // Issue #32: the same measurement is taken near the floor as near the cap,
    // because a loaded book falls by the same step on the way down.
    if (room < day.open * 0.12 || eq < day.open * 0.78) {
      var expo = stockBotExposure(x) / day.open * STOCK_BOT.stepBook;
      reserve = day.open * clamp(Math.max(byStep, expo), 0.03, 0.1);
    }
    // A day has a floor as well as a cap. Without one a quarter-of-the-book
    // appetite can be carried through a slide until the wallet itself goes
    // negative, which is not a drawdown but a debt the game has no way to pay;
    // at this line the book goes flat and the desk stands down.
    // Issue #32: the floor takes the same head start the cap does. Measured on
    // the deployed build, days still closed at 0.50x-0.59x against a 0.6x floor,
    // because the check ran on the mark after a step that had already jumped
    // past the line. Reserving the room a step can take trips it before the
    // line instead of after it.
    if (eq <= day.open * STOCK_BOT.dayLoss + reserve) {
      stockBotFlatten(s, x, day, now, eq, "the day's loss limit");
      return;
    }
    if (eq < day.open * STOCK_BOT.dayCap - reserve) return;
    stockBotFlatten(s, x, day, now, eq, "the day is made");
  }

  function stockWalkStep(s, x, at) {
    x.steps = (x.steps || 0) + 1;
    stockFactors(x);
    stockBearStep(x, at);
    for (var i = 0; i < STOCKS.length; i++) {
      stockStep(x.rows[STOCKS[i].id], STOCKS[i], at, x.mkt, x.themes[STOCKS[i].group], x.bear, x.steps, x);
    }
    stockOrdersRun(s, x, at);
    // The shorts' mark moves the wallet, so it has to land before the desk's
    // pass and before the day's brake: a step that gains on a short is a step
    // the cap has to see, not one that arrives after it has checked (issue #27).
    stockMarkShorts(s);
    stockBotRun(s, x, at);
    stockBotDayBrake(s, x, at);
  }

  function stockWalk(s, x, steps) {
    for (var k = 0; k < steps; k++) {
      x.at += STOCK_STEP_MS;
      stockWalkStep(s, x, x.at);
    }
  }

  // A week away is walked a slice at a time, never in one blocking loop: a slice
  // walks a fixed ten thousand steps, saves what it has walked, and hands the
  // page back so it keeps painting and taking taps on a phone. Issue #40: the
  // slice used to stop at a stopwatch, so the same seven days took four seconds
  // on one run and ninety-five on the next. A request that lands mid-catch-up
  // waits on the same run rather than walking the tape twice.
  function exchangeCatchUp(s, x) {
    if (x.catchJob) return x.catchJob;
    x.catchJob = new Promise(function (resolve) {
      function slice() {
        var walked = 0;
        while (x.catchLeft > 0) {
          x.at += STOCK_STEP_MS;
          stockWalkStep(s, x, x.at);
          x.catchLeft--;
          walked++;
          if ((x.steps % 6000) === 0) save(s);
          if (walked >= STOCK_CATCHUP_SLICE_STEPS) break;
        }
        if (x.catchLeft > 0) { setTimeout(slice, 0); return; }
        x.catchJob = null;
        x.catchTotal = 0;
        save(s);
        resolve();
      }
      setTimeout(slice, 0);
    });
    return x.catchJob;
  }

  // Prices only move as time does. A player who has been away a week is caught
  // up a step at a time, capped at that week, and then the day's dividends are
  // paid on whatever shares are still held.
  //
  // Issue #40: how long the player was gone is a wall-clock question asked once,
  // against `x.seen`, the last moment the save was looked at. The tape's own
  // position (`x.at`) is only ever moved by steps walked. It used to be read off
  // `x.at` itself, so pinning the tape to a date was impossible: the first tick
  // walked it straight back to now, and two runs of one seed could not be
  // compared because their tapes started on two different days.
  function exchangeTick(s, now) {
    var x = exchangeOf(s);
    now = now || Date.now();
    if (x.catchJob) {
      return x.catchJob.then(function () { return exchangeAfter(s, x); });
    }
    if (x.seen > now) x.seen = now;
    var steps = Math.floor((now - x.seen) / STOCK_STEP_MS);
    x.seen = now;
    if (steps > STOCK_CATCHUP) steps = STOCK_CATCHUP;
    if (!(steps > 0)) return exchangeAfter(s, x);
    if (steps <= STOCK_CATCHUP_SYNC) {
      stockWalk(s, x, steps);
      return exchangeAfter(s, x);
    }
    x.catchTotal = steps;
    x.catchLeft = steps;
    return exchangeCatchUp(s, x).then(function () { return exchangeAfter(s, x); });
  }

  // The day's dividends, once the tape has caught up. They fall on the tape's
  // own day boundaries (issue #40), not on the wall clock's, so a week of steps
  // pays the same seven days whenever it is walked.
  function exchangeAfter(s, x) {
    var days = Math.floor((x.at - x.divAt) / DAY);
    if (days <= 0) return;
    x.divAt += days * DAY;
    if (days > 30) days = 30;
    var paid = 0;
    for (var id in x.shares) {
      if (!Object.prototype.hasOwnProperty.call(x.shares, id)) continue;
      var d = stockDef(id), h = x.shares[id];
      if (!d || !h || !(h.qty > 0)) continue;
      // The dividend is income on the position: the basis it was bought at
      // falls by the same cents the wallet is credited, so the reported long
      // P/L moves with the cash.
      var got = cents2(stockDividendOf(d, h.qty) * days);
      h.cost = cents2(h.cost - got);
      paid += got;
    }
    paid = Math.round(paid * 100) / 100;
    if (paid > 0) {
      s.player.cash = Math.round((s.player.cash + paid) * 100) / 100;
      pointsAdd(s, Math.min(10, days), "dividends");
      logEvent(s, "money", "Dividends: " + fmt(paid) + " from your shares.");
    }
    // A short pays the dividend out instead of collecting it.
    var owed = 0;
    for (var sid in x.shorts) {
      if (!Object.prototype.hasOwnProperty.call(x.shorts, sid)) continue;
      var sd = stockDef(sid), srow = x.shorts[sid];
      if (!sd || !srow || !(srow.qty > 0)) continue;
      var due = stockDividendOf(sd, srow.qty) * days;
      owed += due;
      // The payout comes out of the short's own money: the basis it is measured
      // against falls by the same amount, so the mark the wallet is carrying
      // takes the loss rather than the wallet paying it a second time.
      srow.cost = cents2(stockShortBasis(sd, srow) - due);
    }
    owed = Math.round(owed * 100) / 100;
    if (owed > 0) logEvent(s, "money", "Dividends: " + fmt(owed) + " charged against your short positions.");
    stockMarkShorts(s);
  }
  /* ------------------------------------------------------- the Exchange desk
     Beyond the buy and sell buttons the desk keeps a book of working orders
     and it will take the other side of a short. A buy limit waits under the
     tape, a buy stop triggers over it, a sell limit waits over it and a sell
     stop triggers under it; a sell order can open a short instead of closing
     a long, and a buy can cover one. On top of that sits the auto-desk: eleven
     rules off one ninety-step tape: trend, breakout, momentum rotation, swing
     pullbacks, news follow-through, mean reversion, a gap, a squeeze and a
     relative-strength pick, a pairs filter and a dividend carry tilt. Each
     labelled on the trade it makes, entering on a
     stop just beyond the tape and bracketing the position with a trailed stop
     and a take-profit. */
  var STOCK_MARGIN = 0.30;        // cash behind a short before it may open
  var STOCK_ORDERS_MAX = 24;      // working orders the desk holds at once
  var STOCK_ORDER_LABEL = {
    buy_limit: "buy limit", buy_stop: "buy stop",
    sell_limit: "sell limit", sell_stop: "sell stop"
  };
  var STOCK_BOT = {
    fast: 30, slow: 80, every: 30,  // slow averages and one pass every 30 steps
    size: 0.09,                     // most of the book one position may take: a tenth, fees counted
    maxPositions: 10,
    // A one-second tape's average move is a fifth of a percent, so an ATR-sized
    // stop would sit inside the noise while the round trip costs about two
    // percent. The desk therefore risks at least eight percent of the price,
    // takes profit in parts, and trails the stop behind the best price the
    // trade has seen, which keeps the winners big enough to pay the commission
    // on the many small stops that a trend system takes. Waiting at a far
    // target is what hands a paper gain back: a tenth ahead banks 40% of the
    // trade, a fifth banks another 35%, and the rest rides to a quarter, so a
    // run that turns round after the first slice has already paid the desk.
    stopPct: 0.12, minRiskPct: 0.08, stopAtr: 4,
    targetPct: 0.30, breakPct: 0.004,
    // The slices, in the order the tape reaches them: the price the trade has
    // to be ahead by, against the entry the books carry with the commission
    // already in it, and the share of the position that comes off there.
    // One slice, taken far out. The desk used to bank 40% of a trade a tenth
    // ahead and another 35% a fifth ahead, which put three closed orders on the
    // record for every position and two of them were nearly always green: it
    // won 74% of its closed trades and the wins were small. The trade now rides
    // to a stop that trails behind its best price, and the one slice comes off
    // far enough out that most positions never reach it. The desk wins less
    // often and the wins it does take are the runs that paid for the stops.
    tpTiers: [
      { at: 0.45, frac: 0.50, why: "a good run, so half of it comes off" }
    ],
    // The day's brake: the cap the guard trips at and the rule it shows. There
    // is no slip allowance (issue #27): the guard trips on the mark at 1.2x and
    // the exposure guard below keeps the mark from reaching it on a step.
    dayCap: 1.2, dayLimit: 1.2,
    // The day's floor: the share of the opening equity the book may still be
    // holding when it is carried through a loss. At this line it goes flat.
    dayLoss: 0.6,
    // The share of the book's own notional that one step of tape is assumed to
    // move when the brake reserves room for it. One and a quarter percent is
    // several times a quiet step, so the term only binds on a book that carries
    // more than the equity.
    stepBook: 0.04,
    // How much of the book's own equity the desk may hold as notional at once.
    // Not a trading rule but the cap that makes a daily mark cap hold: a book
    // of N times equity moves N times as far on the same step of tape.
    notionalCap: 1.5,
    // No new position goes on while the day has less than this much room left.
    // Four percent of the open is about two steps at the brake's own reserve,
    // so the desk is not opening a trade it would thin again immediately.
    entryRoom: 0.04,
    // Risk controls. Size comes from the stop, not from a round number: a
    // trade carries a fixed slice of equity of risk, so a wild name takes a
    // smaller position than a quiet one for the same money at stake. The heat
    // cap is the slot count times the per-trade budget, so ten positions can
    // sit on the book at once; a theme may hold at most three positions (sized
    // down again for the correlation), and three straight losses halve the
    // size until the desk wins one back. The thirteen themes hold enough names
    // that three a theme leaves room for the full ten.
    riskPerTrade: 0.01, heatCap: 0.10,
    groupMax: 3, groupRho: 0.6,
    lossStreak: 3, throttle: 0.5,
    // Averaging down, done the only way that does not raise the risk: the trade
    // is planned at the size the budget allows and entered in part, and the
    // rest is added once, halfway to the stop, under the same stop. The whole
    // position still risks what a single entry would have.
    firstFill: 0.8, addAt: 0.5,
    // A rule that has lost three times in a row in the same kind of tape sits
    // that tape out for a while. The desk keeps the lesson from its own closes.
    learnCold: 3, learnMs: 15 * 60 * 1000,
    // A name that has just been closed is left alone for a while: even at a
    // percent a side the commission is the biggest cost the desk pays, and
    // re-entering the same whipsaw is how a trend system bleeds to death. The
    // long blackout only applies while the book is full; with a slot spare the
    // name is back on the list sooner, which is how the ten get filled.
    coolMs: 10 * 60 * 1000,
    warmMs: 2 * 60 * 1000,
    carryMs: 20 * 60 * 1000,       // buy the top yield this close to the payout
    carryHoldMs: 25 * 60 * 1000,   // and hold through it
    newsMs: 10 * 60 * 1000,        // how long a headline is worth fading
    meanMs: 90 * 60 * 1000,
    pairMs: 120 * 60 * 1000,
    pairSigma: 3,
    // A gap and a squeeze are the two trades that do not wait for a phase to
    // settle: a hole in the tape is traded in its own direction while it holds,
    // and a range that has gone quiet is traded the way it breaks. Neither
    // needs the eight percent a trend needs, because the tape has already told
    // the desk where the trade is wrong.
    gapMs: 20 * 60 * 1000, gapStopPct: 0.07,
    squeezeBox: 0.04, squeezeStopPct: 0.10,
    rsEdge: 0.02                  // points of sixty-step return over the book
  };
  // The desk is sold in four appetites: the one percent it was built on, which
  // the plain switch runs, and three copies at five, ten and twenty-five. The
  // rules, the stops and the brackets are the same in every copy; only the slice
  // of equity a trade risks, the heat the book may carry and the notional a slot
  // may spend scale with it. The choice lives on the desk's own book, so a save
  // keeps it.
  var STOCK_BOT_RISK = [0.05, 0.1, 0.25];
  function stockBotRiskPct(x) {
    var r = Number((x && x.bot && x.bot.risk) || 0);
    return r > 0 && r <= 1 ? r : STOCK_BOT.riskPerTrade;
  }
  // The heat the book may carry is the desk's own cap scaled by the appetite it
  // is running at: the built-in tenth is what a one-percent desk does, and a
  // five-percent copy carries five times that, 50%. It stays a multiple of the
  // config, so a sweep that re-prices heatCap still moves it, and it never climbs
  // past the whole book: at twenty-five percent it is the cash, not the cap, that
  // stops the desk.
  function stockBotHeatCap(x) {
    return Math.min(1, STOCK_BOT.heatCap * stockBotRiskPct(x) / STOCK_BOT.riskPerTrade);
  }
  // The notional a slot may spend, scaled the way the risk was: a five-percent
  // copy carries five times the position against the same stop, so the money at
  // stake at the bracket really is five times as much and not a label.
  function stockBotSize(x) { return Math.min(1, STOCK_BOT.size * stockBotRiskPct(x) / STOCK_BOT.riskPerTrade); }
  // Issue #32: the book's notional cap scales with the appetite too. Left fixed
  // at 1.5x, it bound the ten- and twenty-five-percent copies to the same book
  // as the five-percent one, so all their extra risk bought was bigger stops:
  // return fell as risk rose. It still caps - four times equity at most - so the
  // desk cannot build a book the day's brake cannot measure.
  function stockBotNotionalCap(x) {
    return clamp(STOCK_BOT.notionalCap * stockBotRiskPct(x) / STOCK_BOT_RISK[0],
      STOCK_BOT.notionalCap, 4);
  }
  // The take-profit runs the other way to the appetite, on purpose. A copy that
  // risks a quarter of the book on a trade has five times the money riding on
  // the same move, so it banks a smaller move and banks it sooner: a stall at
  // twenty-five percent is worth five times as much as the same stall at one,
  // and a run that turns back hands the whole of it over. The cube root keeps
  // the four appetites apart without letting a swept target fall inside the
  // commission - the quarter at one percent becomes fifteen at five, twelve at
  // ten and nine at twenty-five.
  function stockBotTargetScale(x) {
    return clamp(Math.cbrt(STOCK_BOT.riskPerTrade / stockBotRiskPct(x)), 0.34, 1);
  }
  // The exit geometry is the same in every appetite: the target, the one slice
  // and the trailing stop are the desk's rules, and the appetite says how much
  // of the book a trade carries, not how far the trade aims. Widening the target
  // with the risk was tried and lost the twenty-five percent book outright: a
  // quarter of the equity riding to a wider target is a stop-out, not a trade.
  function stockBotTargetPct(x) {
    return STOCK_BOT.targetPct;
  }
  // The slices ride the same scale, so the first one comes off sooner in a
  // bigger appetite too. Each label is built from the move it actually banks.
  function stockBotTpTiers(x) {
    var k = 1, out = [], base = STOCK_BOT.tpTiers, i;
    for (i = 0; i < base.length; i++) {
      var at = Math.round(base[i].at * k * 1000) / 1000;
      out.push({ at: at, frac: base[i].frac,
        why: Math.round(at * 1000) / 10 + "% ahead, so the " + (i === 0 ? "first" : "second") + " slice comes off" });
    }
    return out;
  }

  function stockSma(hist, n) {
    if (!hist || hist.length < n) return 0;
    var sum = 0;
    for (var i = hist.length - n; i < hist.length; i++) sum += hist[i];
    return sum / n;
  }

  // The average move over the last n steps as a fraction of the price: the
  // desk's stand-in for a real average true range.
  function stockAtrPct(hist, n) {
    if (!hist || hist.length < 2) return 0;
    var k = Math.min(n, hist.length - 1), sum = 0;
    for (var i = hist.length - k; i < hist.length; i++) {
      sum += Math.abs(hist[i] - hist[i - 1]) / (hist[i - 1] || 1);
    }
    return sum / k;
  }

  // The distance to the stop the bracket would use, in money per share. Sizing,
  // the heat cap and the bracket itself all read this one line. The bracket
  // never places the stop wider than stopPct below the entry, so a wild tape's
  // ATR must not size the trade as if it could: sizing off a stop that cannot
  // happen is what shrank an expensive name to nothing on a modest account,
  // while the risk actually taken at the bracket's stop was unchanged.
  function stockBotRisk(row, hist) {
    var wide = Math.max(row.p * STOCK_BOT.minRiskPct, stockAtrPct(hist, 14) * row.p * STOCK_BOT.stopAtr);
    return Math.min(wide, row.p * STOCK_BOT.stopPct);
  }

  // Open risk on the book: every position's size times the distance to its
  // stop right now. This is the number the heat cap limits.
  function stockBotHeat(x) {
    var heat = 0, id;
    for (id in x.shares) {
      var h = x.shares[id];
      if (!h || !(h.qty > 0) || !x.rows[id]) continue;
      heat += h.qty * (h.risk0 > 0 ? h.risk0 : stockBotRisk(x.rows[id], x.rows[id].hist));
    }
    for (id in x.shorts) {
      var sh = x.shorts[id];
      if (!sh || !(sh.qty > 0) || !x.rows[id]) continue;
      heat += sh.qty * (sh.risk0 > 0 ? sh.risk0 : stockBotRisk(x.rows[id], x.rows[id].hist));
    }
    return Math.round(heat * 100) / 100;
  }

  // How many positions the book holds right now. A working entry is not a
  // position: it may wait for the tape while the desk is already full, and the
  // fill is what the ten actually limits.
  function stockBotOpen(x) {
    var n = 0, id;
    for (id in x.shares) if (x.shares[id] && x.shares[id].qty > 0) n++;
    for (id in x.shorts) if (x.shorts[id] && x.shorts[id].qty > 0) n++;
    return n;
  }

  // Whether a working order would open a position rather than close one.
  function stockOpens(o) {
    if (!o) return false;
    if (o.type === "buy_limit" || o.type === "buy_stop") return !o.cover;
    return !!o.short;
  }

  // How many positions the book already holds in one theme.
  function stockBotGroupOpen(x, group) {
    var n = 0, id, d;
    for (id in x.shares) {
      d = stockDef(id);
      if (d && d.group === group && x.shares[id] && x.shares[id].qty > 0) n++;
    }
    for (id in x.shorts) {
      d = stockDef(id);
      if (d && d.group === group && x.shorts[id] && x.shorts[id].qty > 0) n++;
    }
    return n;
  }

  // The commission a trade pays, chosen by what opened it: the auto-desk pays
  // half that listing's own rate on the legs it works, so one of its round
  // trips costs the listing's single rate, and a trade a person opened pays the
  // full rate each way. The rate belongs to the trade rather than to the hand
  // that works a later leg, so a position the desk opened is carried and closed
  // at the desk's half rate and every screen agrees with the wallet. It comes
  // off the notional and is rounded to the cent.
  function stockFeeRate(d, by) {
    var rate = (d && d.fee) || STOCK_FEE;
    return by === "bot" ? rate / 2 : rate;
  }
  function stockFeeOn(d, gross, by) { return Math.round(gross * stockFeeRate(d, by) * 100) / 100; }
  function cents2(n) { return Math.round((n || 0) * 100) / 100; }

  // The rate a position pays on its way out: the one it was opened at. The
  // desk's own trades back out at the half rate they went on at and a
  // hand-bought one at the full listing rate, so the counter, the cards and the
  // close buttons all read one number and a green figure is the money a close
  // really leaves on the wallet.
  function stockHoldRate(by) { return by === "bot" ? "bot" : "player"; }

  // What an open position would leave once the commission on the way out is
  // paid, which is the money a close actually puts back on the wallet.
  function stockLongPl(d, row, h) {
    if (!h || !(h.qty > 0)) return 0;
    var gross = row.p * h.qty;
    return cents2(gross - h.cost - stockFeeOn(d, gross, stockHoldRate(h.by)));
  }
  // What a short actually banked: the sale proceeds less the commission on the
  // way in, less every dividend paid out on the borrowed shares since. Old saves
  // carry no basis, so it is rebuilt from the average sale price the first time
  // it is read, and written back on the next cover or dividend.
  function stockShortBasis(d, sh) {
    if (!sh || !(sh.qty > 0)) return 0;
    if (sh.cost === undefined || sh.cost === null) {
      return cents2(sh.entry * sh.qty - stockFeeOn(d, sh.entry * sh.qty, sh.by));
    }
    return sh.cost;
  }

  // A short's profit is what the sale banked against the cost of buying the
  // shares back now, so the commission on both legs and any dividend paid sit
  // inside the one figure the cards, the desk's rows, the panel and the two
  // buttons read. Like the long side, the cover carries the rate the short was
  // opened at.
  function stockShortPl(d, row, sh) {
    if (!sh || !(sh.qty > 0)) return 0;
    var avg = stockShortBasis(d, sh) / sh.qty;
    return cents2(avg * sh.qty - row.p * sh.qty - stockFeeOn(d, row.p * sh.qty, stockHoldRate(sh.by)));
  }

  // What a short is carried at: the net proceeds of the sale against the price
  // the shares would cost back now. It is a mark, not a wallet credit - the sale
  // price of borrowed shares is never added to the cash - so the exit commission
  // is left to the cover, where the trade is actually priced.
  function stockShortMark(d, row, sh) {
    if (!sh || !(sh.qty > 0)) return 0;
    return cents2(stockShortBasis(d, sh) - row.p * sh.qty);
  }

  // Every open short is marked against the tape and the change is carried into
  // the wallet as the step moves. That is what makes the cash on the player a
  // live figure that rises and falls with the position: it holds the trade's
  // profit or loss, never the price of the shares that were sold.
  function stockMarkShorts(s) {
    var x = exchangeOf(s), moved = false;
    for (var id in x.shorts) {
      if (!Object.prototype.hasOwnProperty.call(x.shorts, id)) continue;
      var d = stockDef(id), sh = x.shorts[id];
      if (!d || !sh || !(sh.qty > 0)) continue;
      var mark = stockShortMark(d, x.rows[id], sh), was = sh.mark || 0;
      if (mark === was) continue;
      s.player.cash = cents2(s.player.cash + mark - was);
      sh.mark = mark;
      moved = true;
    }
    if (moved) s.player.cash = Math.round(s.player.cash * 100) / 100;
  }

  // What is really in the pocket. The wallet carries every open short as a live
  // mark, and a mark is not money until the shares are bought back: a profit
  // still on the tape cannot be spent ahead of the trade that has to pay for
  // it, and a loss still on the tape has already been charged to the wallet, so
  // what is left here is never more than the headline cash. Everything that
  // takes cash out - a share purchase, a deposit at the bank, a repayment -
  // reads this instead of the raw wallet.
  function stockCashOnHand(s) {
    var x = exchangeOf(s), marked = 0;
    for (var id in x.shorts) {
      if (!Object.prototype.hasOwnProperty.call(x.shorts, id)) continue;
      marked += x.shorts[id].mark || 0;
    }
    return Math.max(0, Math.min(s.player.cash, cents2(s.player.cash - marked)));
  }

  // A long buy: the same arithmetic the buy button uses, so the two agree to
  // the cent. Returns null when the cash is not there.
  function stockLongBuy(s, d, row, qty, note, by) {
    if (!(qty > 0)) return null;
    var x = exchangeOf(s), h = x.shares[d.id];
    var gross = row.p * qty, fee = stockFeeOn(d, gross, by);
    var total = Math.round((gross + fee) * 100) / 100;
    // Only settled money buys shares: a profit still open on a short is not
    // cash yet, and spending it would leave the loss that follows unpaid.
    if (total > stockCashOnHand(s)) return null;
    s.player.cash = Math.round((s.player.cash - total) * 100) / 100;
    h = h || (x.shares[d.id] = { qty: 0, cost: 0 });
    if (!(h.qty > 0) && by === "bot") h.by = "bot";
    h.qty += qty;
    h.cost = Math.round((h.cost + total) * 100) / 100;
    logEvent(s, "money", "Exchange: bought " + qty + " " + d.ticker + " at " + fmt(row.p) + ". Paid " + fmt(total) + (note ? " (" + note + ")" : "") + ".");
    return { qty: qty, price: row.p, fee: fee, total: total };
  }

  // One line per closed trade, newest first, so the desk can answer what an
  // order actually made after the commission.
  function stockHistoryPush(s, r) {
    var x = exchangeOf(s), d = stockDef(r.stock);
    // The tape clock, not the wall clock: the entry gate holds a name for a cool
    // period measured against the tape, so a close stamped with wall time would
    // block that name for the rest of a catch-up walk.
    var tape = x.at || Date.now();
    x.history.unshift({
      id: uid("fill"), stock: r.stock, ticker: d ? d.ticker : "", name: d ? d.name : "",
      side: r.side === "short" ? "short" : "long", qty: r.qty,
      entry: cents2(r.entry), exit: cents2(r.exitPrice), pl: cents2(r.pl),
      fee: cents2(r.fee || 0), by: r.by === "bot" ? "bot" : "player",
      kind: r.kind || "manual", at: tape
    });
    // The running total is the one figure the record cannot lose: it has every
    // closed order in it, including the ones the cap below pushes out, so the
    // History tab can always put the session's real profit beside the balance.
    x.realised = cents2((x.realised || 0) + (r.pl || 0));
    // The record holds a session, not a sample of one: a book twice the size
    // closes twice the trades, and a history that dropped the start of the run
    // could no longer say what an order it still listed was made of.
    if (x.history.length > 240) x.history.length = 240;
    if (r.by === "bot") {
      var b = x.bot;
      if (b) {
        // The win rate is not counted here: an order is a slice, not a trade.
        // It is counted when the position it belongs to closes, in
        // stockBotRoundTrip, so a tenth banked early cannot be scored as a win
        // on its own while the rest of the position goes on to lose.
        b.fills = (b.fills || 0) + 1;
        if (r.pl > 0) b.fillWins = (b.fillWins || 0) + 1;
        stockBotLearn(b, r.rule || r.kind, r.band, r.pl, tape);
        if (r.pl > 0) b.streak = 0;
        else b.streak = (b.streak || 0) + 1;
        b.closed = b.closed || {};
        b.closed[r.stock] = tape;
      }
    }
  }

  // The desk's accuracy, counted the way a player reads it: one trade is one
  // position from the fill that opened it to the exit that took its last share,
  // with every partial exit and both commissions in the number. Net P&L over
  // all closed trades is the win rate; a trade that only wins before the
  // commission is a loss. Counting each partial exit as its own trade read far
  // better than the desk really was, because the slice it banks early is nearly
  // always green.
  function stockBotRoundTrip(s, pl) {
    var b = exchangeOf(s).bot;
    if (!b) return;
    b.closes = (b.closes || 0) + 1;
    if (pl > 0) b.wins = (b.wins || 0) + 1;
  }

  // A sale banks the shares at the tape less the commission the position
  // carries - the rate it was opened at - so the wallet settles at the figure
  // the card and the counter were already showing for it. `by` only records who
  // worked the leg.
  function stockLongSell(s, d, row, qty, note, by, kind) {
    var x = exchangeOf(s), h = x.shares[d.id], held = h ? h.qty : 0;
    if (!(held > 0)) return null;
    if (!(qty > 0) || qty > held) qty = held;
    var gross = row.p * qty, fee = stockFeeOn(d, gross, stockHoldRate(h.by));
    var net = Math.round((gross - fee) * 100) / 100;
    var avg = h.cost / held;
    s.player.cash = Math.round((s.player.cash + net) * 100) / 100;
    var pl = net - avg * qty;
    stockHistoryPush(s, { stock: d.id, side: "long", qty: qty, entry: avg,
      exitPrice: row.p, pl: pl, fee: fee, by: by, kind: kind,
      rule: h.kind, band: h.band });
    h.run = cents2((h.run || 0) + pl);
    h.qty -= qty;
    h.cost = h.qty > 0 ? Math.round((h.cost - avg * qty) * 100) / 100 : 0;
    if (h.qty <= 0) {
      if (h.by === "bot") stockBotRoundTrip(s, h.run);
      delete x.shares[d.id];
    }
    logEvent(s, "money", "Exchange: sold " + qty + " " + d.ticker + " at " + fmt(row.p) + ". Banked " + fmt(net) + (note ? " (" + note + ")" : "") + ".");
    return { qty: qty, price: row.p, fee: fee, net: net };
  }

  // Selling shares the desk does not have: the shares are owed back and the
  // position pays the dividend instead of receiving it. The sale price never
  // reaches the wallet - only the trade's own mark does, so the cash on the
  // player moves by the profit or the loss and by nothing else.
  function stockShortOpen(s, d, row, qty, note, by) {
    if (!(qty > 0)) return null;
    var x = exchangeOf(s), sh = x.shorts[d.id];
    var gross = row.p * qty, fee = stockFeeOn(d, gross, by);
    var net = Math.round((gross - fee) * 100) / 100;
    if (s.player.cash < Math.round(gross * STOCK_MARGIN)) return null;
    sh = sh || (x.shorts[d.id] = { qty: 0, entry: 0, cost: 0 });
    if (!(sh.qty > 0) && by === "bot") sh.by = "bot";
    // The wallet carries the mark the book last stored, not one priced again
    // here: the tape may have moved since it was stored, and pricing it fresh
    // would drop that move out of the cash while the mark kept it.
    var was = sh.mark || 0;
    // The basis is what the sale would really have banked, commission taken: it
    // is what the cover is measured against, not money sitting in the wallet.
    sh.cost = cents2(stockShortBasis(d, sh) + net);
    sh.entry = Math.round(((sh.entry * sh.qty + gross) / (sh.qty + qty)) * 100) / 100;
    sh.qty += qty;
    var mark = stockShortMark(d, row, sh);
    s.player.cash = cents2(s.player.cash + mark - was);
    sh.mark = mark;
    logEvent(s, "money", "Exchange: shorted " + qty + " " + d.ticker + " at " + fmt(row.p) + ". " + qty +
      " share" + (qty === 1 ? "" : "s") + " owed; only the profit or loss touches the wallet" + (note ? " (" + note + ")" : "") + ".");
    return { qty: qty, price: row.p, fee: fee, net: net };
  }

  function stockShortCover(s, d, row, qty, note, by, kind) {
    var x = exchangeOf(s), sh = x.shorts[d.id];
    if (!sh || !(sh.qty > 0)) return null;
    if (!(qty > 0) || qty > sh.qty) qty = sh.qty;
    var gross = row.p * qty, fee = stockFeeOn(d, gross, stockHoldRate(sh.by));
    var total = Math.round((gross + fee) * 100) / 100;
    var avg = stockShortBasis(d, sh) / sh.qty;
    var pl = Math.round((avg * qty - gross - fee) * 100) / 100;
    // The wallet has already been carrying the whole position's mark, priced at
    // the step before this one. The cover banks the slice's own profit and puts
    // what is left of the mark back at this step's tape, so a slice never
    // swallows the move the shares still held made on the way: the mark and the
    // cash stay the same money. Charged in full, never rounded up to zero: a
    // loss that outgrew the wallet is a debt the player carries, not money made
    // out of nothing.
    var was = sh.mark || 0;
    stockHistoryPush(s, { stock: d.id, side: "short", qty: qty, entry: sh.entry,
      exitPrice: row.p, pl: pl, fee: fee, by: by, kind: kind,
      rule: sh.kind, band: sh.band });
    sh.run = cents2((sh.run || 0) + pl);
    sh.cost = cents2(avg * (sh.qty - qty));
    sh.qty -= qty;
    var left = sh.qty > 0 ? stockShortMark(d, row, sh) : 0;
    s.player.cash = cents2(s.player.cash + pl + left - was);
    if (sh.qty <= 0) {
      if (sh.by === "bot") stockBotRoundTrip(s, sh.run);
      delete x.shorts[d.id];
    }
    else sh.mark = left;
    logEvent(s, "money", "Exchange: covered " + qty + " " + d.ticker + " at " + fmt(row.p) + ". " +
      (pl >= 0 ? "+" : "−") + fmt(Math.abs(pl)) + " on the short" + (note ? " (" + note + ")" : "") + ".");
    return { qty: qty, price: row.p, fee: fee, total: total, pl: pl };
  }

  function stockOrderPublic(o) {
    var d = stockDef(o.stock);
    return {
      id: o.id, stock: o.stock, ticker: d ? d.ticker : "", name: d ? d.name : "",
      type: o.type, label: STOCK_ORDER_LABEL[o.type] || o.type,
      qty: o.qty, price: o.price, cover: !!o.cover, short: !!o.short,
      by: o.by || "player", group: o.group || "", kind: o.kind || (o.by === "bot" ? "trend" : "order"), placedAt: o.at || 0
    };
  }

  function stockOrderPush(s, o) {
    var x = exchangeOf(s);
    if (x.orders.length >= STOCK_ORDERS_MAX) return null;
    var order = {
      id: uid("ord"), stock: o.stock, type: o.type, qty: Math.floor(o.qty),
      price: Math.round(o.price * 100) / 100, cover: !!o.cover, short: !!o.short,
      by: o.by || "player", group: o.group || "", kind: o.kind || (o.by === "bot" ? "trend" : "order"),
      // Issue #39: an order is stamped by the tape it was placed on, the way a
      // close already is, so an order's time never disagrees with the fills it
      // made in a catch-up walk.
      plan: o.plan || null, at: x.at || stockTapeNow()
    };
    x.orders.push(order);
    if (order.by === "bot" && x.bot) {
      x.bot.used = x.bot.used || {};
      x.bot.used[order.type] = 1;
    }
    return order;
  }

  // Orders work off the tape, one step at a time. A limit fills at its own
  // price or better, a stop fills at the market the step it is touched, and
  // the bracket's other leg is pulled the moment one leg fills.
  function stockOrdersRun(s, x, now) {
    var orders = x.orders || [], i;
    if (!orders.length) return;
    for (i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (!o || o.drop) continue;
      var d = stockDef(o.stock), row = d && x.rows[d.id];
      if (!d || !row) { o.drop = true; continue; }
      var p = row.p, hit = false, fill = p;
      if (o.type === "buy_limit") { hit = p <= o.price; fill = Math.min(p, o.price); }
      else if (o.type === "buy_stop") { hit = p >= o.price; fill = p; }
      else if (o.type === "sell_limit") { hit = p >= o.price; fill = Math.max(p, o.price); }
      else if (o.type === "sell_stop") { hit = p <= o.price; fill = p; }
      if (!hit) continue;
      // A working entry is not a position: while it waited the book may have
      // filled, and then the desk pulls the order instead of letting the fill
      // push it past its ten.
      if (o.by === "bot" && stockOpens(o) && stockBotOpen(x) >= STOCK_BOT.maxPositions) {
        o.drop = true;
        continue;
      }
      var at = { p: fill }, done = null, note = STOCK_ORDER_LABEL[o.type] || o.type;
      if (o.type === "buy_limit" || o.type === "buy_stop") {
        done = o.cover ? stockShortCover(s, d, at, o.qty, note, o.by, o.kind) : stockLongBuy(s, d, at, o.qty, note, o.by);
      } else {
        done = o.short ? stockShortOpen(s, d, at, o.qty, note, o.by) : stockLongSell(s, d, at, o.qty, note, o.by, o.kind);
      }
      if (!done) {
        if (o.by === "player") {
          logEvent(s, "info", "Exchange: " + note + " on " + d.ticker + " cancelled. " +
            (o.type.indexOf("sell") === 0 ? (o.short ? "no cash behind a short" : "no shares held") : "no cash") + ".");
        }
        o.drop = true;
        continue;
      }
      o.drop = true;
      if (o.by === "bot") {
        var b = x.bot;
        if (b) {
          b.trades = (b.trades || 0) + 1;
          b.used = b.used || {};
          b.used[o.type] = 1;
          var opened = null;
          if ((o.type === "buy_stop" || o.type === "buy_limit") && !o.cover) opened = x.shares[o.stock];
          if ((o.type === "sell_stop" || o.type === "sell_limit") && o.short) opened = x.shorts[o.stock];
          if (opened) {
            opened.kind = o.kind || (o.by === "bot" ? "trend" : "order");
            opened.at = now;
            b.strats = b.strats || {};
            b.strats[opened.kind] = (b.strats[opened.kind] || 0) + 1;
            // The entry was planned before it filled: its stop, its tape and the
            // room left for one add travel with the order and land here.
            if (o.plan) stockBotPlan(opened, row, row.hist, o.plan.qty, o.plan.budget, opened.kind, o.type.indexOf("buy") === 0 ? "long" : "short", o.plan.dist);
          }
          b.last = { text: (o.type.indexOf("buy") === 0 ? "Bought " : "Sold ") + done.qty + " " + d.ticker +
            " at " + fmt(fill) + " · " + note, at: now };
        }
      }
      if (o.group) {
        for (var j = 0; j < orders.length; j++) {
          if (orders[j] && orders[j].group && orders[j].group === o.group) orders[j].drop = true;
        }
      }
    }
    var keep = [];
    for (i = 0; i < orders.length; i++) if (orders[i] && !orders[i].drop) keep.push(orders[i]);
    x.orders = keep;
  }

  function stockBotClear(s, group) {
    var x = exchangeOf(s), keep = [];
    for (var i = 0; i < x.orders.length; i++) {
      if (x.orders[i].group !== group) keep.push(x.orders[i]);
    }
    x.orders = keep;
  }

  // Every strategy reads the same ninety steps: averages, a Bollinger
  // z-score, an RSI, the forty-step channel and the sixty-step momentum.
  function stockIndicators(hist) {
    var n = hist.length, last = hist[n - 1], i;
    var k = Math.min(20, n), mean = 0;
    for (i = n - k; i < n; i++) mean += hist[i];
    mean /= k;
    var varSum = 0;
    for (i = n - k; i < n; i++) varSum += (hist[i] - mean) * (hist[i] - mean);
    var sd = Math.sqrt(varSum / k) || last * 0.005;
    var m = Math.min(14, n - 1), gains = 0, losses = 0;
    for (i = n - m; i < n; i++) {
      var ch = hist[i] - hist[i - 1];
      if (ch > 0) gains += ch; else losses -= ch;
    }
    var w = Math.min(40, n), hi = -Infinity, lo = Infinity;
    for (i = n - w; i < n; i++) { if (hist[i] > hi) hi = hist[i]; if (hist[i] < lo) lo = hist[i]; }
    // The sixty-step return every rule reads: a breakout needs momentum behind
    // it, and relative strength needs the book's own return to sit against.
    var rk = Math.min(60, n - 1), rocBase = hist[n - 1 - rk];
    return {
      price: last, mean: mean, sd: sd, z: (last - mean) / sd,
      rsi: losses > 0 ? 100 - 100 / (1 + gains / losses) : 100,
      high: hi, low: lo,
      roc: rocBase > 0 ? (last - rocBase) / rocBase : 0,
      pullback: hi > lo ? (last - lo) / (hi - lo) : 0.5,
      fast: stockSma(hist, Math.min(STOCK_BOT.fast, n)),
      slow: stockSma(hist, Math.min(STOCK_BOT.slow, n)),
      atr: stockAtrPct(hist, 14) * last
    };
  }

  // The box a listing has been sitting in: the high and low of the forty steps
  // before the last one, and how wide that box is against the price. A tape that
  // has stopped moving has usually stopped because one side is finished, so a
  // break out of a very narrow box is worth a trade and says where it is wrong.
  function stockSqueeze(hist) {
    var n = hist.length;
    if (n < 41) return null;
    var hi = -Infinity, lo = Infinity, sum = 0, i;
    for (i = n - 41; i < n - 1; i++) {
      if (hist[i] > hi) hi = hist[i];
      if (hist[i] < lo) lo = hist[i];
      sum += hist[i];
    }
    var mean = sum / 40;
    if (!(mean > 0) || !(hi > lo)) return null;
    return { hi: hi, lo: lo, mean: mean, width: (hi - lo) / mean };
  }

  // What the whole market is saying: the momentum leaders and laggards, the
  // best dividend yields, and the widest market-neutral pair among same-risk
  // houses whose prices have drifted apart against their own means.
  function stockBotContext(s, x, now) {
    var i, j, d, row, hist, roc = [], yields = [], yieldRank = {};
    for (i = 0; i < STOCKS.length; i++) {
      d = STOCKS[i]; row = x.rows[d.id]; hist = row.hist;
      if (hist.length > 61) {
        roc.push({ id: d.id, v: (hist[hist.length - 1] - hist[hist.length - 61]) / hist[hist.length - 61] });
      }
      yields.push({ id: d.id, v: d.div / row.p });
    }
    roc.sort(function (p, q) { return q.v - p.v; });
    yields.sort(function (p, q) { return q.v - p.v; });
    // The book's own sixty-step return, the line relative strength is read
    // against: a name that is up while the whole book is flat is not the same
    // trade as one carried up by everything else.
    var mktRoc = 0;
    for (i = 0; i < roc.length; i++) mktRoc += roc[i].v;
    mktRoc = roc.length ? mktRoc / roc.length : 0;
    for (i = 0; i < yields.length; i++) yieldRank[yields[i].id] = i;
    var ctx = {
      best: roc.slice(0, 2).map(function (r) { return r.id; }),
      worst: roc.slice(-2).map(function (r) { return r.id; }),
      mktRoc: mktRoc,
      yieldRank: yieldRank,
      divIn: (x.divAt + DAY) - x.at,
      pair: null,
      pairZ: 0,
      tide: {}
    };
    for (i = 0; i < STOCKS.length; i++) {
      ctx.tide[STOCKS[i].id] = (STOCK_BETA[STOCKS[i].risk] || 1) * (x.tide || 0) +
        ((x.themeTide || {})[STOCKS[i].group] || 0);
    }
    for (i = 0; i < STOCKS.length; i++) {
      for (j = i + 1; j < STOCKS.length; j++) {
        var a = STOCKS[i], b = STOCKS[j];
        if (a.risk !== b.risk) continue;
        var ha = x.rows[a.id].hist, hb = x.rows[b.id].hist;
        if (ha.length < 62 || hb.length < 62) continue;
        var ma = 0, mb = 0, k;
        for (k = ha.length - 60; k < ha.length; k++) { ma += ha[k]; mb += hb[k]; }
        ma /= 60; mb /= 60;
        var spread = [], sum = 0;
        for (k = ha.length - 60; k < ha.length; k++) {
          var v = ha[k] / ma - hb[k] / mb;
          spread.push(v); sum += v;
        }
        var avg = sum / spread.length, varSum = 0;
        for (k = 0; k < spread.length; k++) varSum += (spread[k] - avg) * (spread[k] - avg);
        var sd = Math.sqrt(varSum / spread.length) || 1;
        var z = (spread[spread.length - 1] - avg) / sd;
        if (Math.abs(z) >= STOCK_BOT.pairSigma && Math.abs(z) > Math.abs(ctx.pairZ)) {
          ctx.pairZ = z;
          ctx.pair = { long: z > 0 ? b.id : a.id, short: z > 0 ? a.id : b.id, z: z };
        }
      }
    }
    return ctx;
  }

  // The strategies, in the order the desk prefers them. Each returns the side,
  // the rule that fired, and whether it is a market entry or a stop entry.
  function stockBotSignal(d, row, ind, ctx, now) {
    // News: trade the shock with the tape, not against it. The headline sets
    // the phase, so this is an early entry into the move it started.
    if (row.newsAt && now - row.newsAt <= STOCK_BOT.newsMs && row.newsDir) {
      var withRun = row.newsDir > 0
        ? row.phase === "boom" && ind.fast >= ind.slow * 0.995 && ind.price >= ind.high
        : row.phase === "dip" && ind.fast <= ind.slow * 1.005 && ind.price <= ind.low;
      if (withRun) {
        return { side: row.newsDir > 0 ? "long" : "short", kind: "news",
          why: "trading the headline " + (row.newsDir > 0 ? "surge" : "crash") + " once it confirms" };
      }
    }
    // A gap is a hole in the tape left by a repricing rather than by noise, so
    // the desk takes it in its own direction while the name holds the move,
    // and puts a tighter stop on the far side of the hole than a trend gets.
    if (row.gapAt && now - row.gapAt <= STOCK_BOT.gapMs && row.gapDir) {
      var gapPct = Math.round((row.gapPct || 0) * 1000) / 10;
      if (row.gapDir > 0 && row.p > ind.mean && ind.fast >= ind.slow * 0.995) {
        return { side: "long", kind: "gap", why: "holding a " + gapPct + "% gap up" };
      }
      if (row.gapDir < 0 && row.p < ind.mean && ind.fast <= ind.slow * 1.005) {
        return { side: "short", kind: "gap", why: "holding a " + gapPct + "% gap down" };
      }
    }
    // A squeeze: forty steps held inside a box narrower than four percent, and
    // then a break out of it. The side that wins the box is the side the desk
    // takes, and the box itself says where the trade is wrong.
    var box = stockSqueeze(row.hist);
    if (box && box.width <= STOCK_BOT.squeezeBox) {
      var boxPct = Math.round(box.width * 1000) / 10;
      if (row.p >= box.hi * (1 + STOCK_BOT.breakPct) && ind.fast >= ind.slow * 0.995) {
        return { side: "long", kind: "squeeze", why: "breaking up out of a " + boxPct + "% box" };
      }
      if (row.p <= box.lo * (1 - STOCK_BOT.breakPct) && ind.fast <= ind.slow * 1.005) {
        return { side: "short", kind: "squeeze", why: "breaking down out of a " + boxPct + "% box" };
      }
    }
    // Relative strength: how far this name has outrun the whole book over sixty
    // steps. It is the one read that does not care which way the market is
    // going, only whether this house is beating it.
    var rs = (ind.roc || 0) - (ctx.mktRoc || 0);
    var rsPct = Math.round(Math.abs(rs) * 1000) / 10;
    // Mean reversion in a range. The move back to the mean has to be worth
    // more than the commission both ways, so only a real displacement counts.
    if (row.phase === "accumulation" || row.phase === "correction") {
      if (ind.z <= -1.6 && row.p <= ind.mean * 0.9) {
        return { side: "long", kind: "meanrev", market: true, why: "a tenth under the 20-step mean" };
      }
      if (ind.z >= 1.6 && row.p >= ind.mean * 1.1) {
        return { side: "short", kind: "meanrev", market: true, why: "a tenth over the 20-step mean" };
      }
    }
    if (row.phase === "boom" && ind.fast > ind.slow) {
      if (ctx.pair && ctx.pair.short === d.id) return null;
      // a breakout is only worth the commission if the name is not already
      // rolling over; momentum rank decides which leader gets the slot
      if (ind.price >= ind.high && ind.roc >= 0) return { side: "long", kind: "breakout", why: "breaking the 40-step high" };
      if (rs >= STOCK_BOT.rsEdge) return { side: "long", kind: "rs", why: "beating the book by " + rsPct + " points over sixty steps" };
      if (ctx.best.indexOf(d.id) !== -1) {
        return { side: "long", kind: "momentum", why: "strongest 60-step momentum in the city" };
      }
      if (ind.pullback >= 0.2 && ind.pullback <= 0.55) {
        return { side: "long", kind: "swing", why: "buying a pullback inside the run" };
      }
      return { side: "long", kind: "trend", why: "uptrend in a running-hot phase" };
    }
    if (row.phase === "dip" && ind.fast < ind.slow) {
      // Carry works as a filter here rather than a trade: a payout does not
      // pay for the commission, but shorting into one is paying it twice.
      if (ctx.divIn > 0 && ctx.divIn <= STOCK_BOT.carryMs && (ctx.yieldRank[d.id] || 99) <= 2) return null;
      if (ctx.pair && ctx.pair.long === d.id) return null;
      if (ind.price <= ind.low && ind.roc <= 0) return { side: "short", kind: "breakout", why: "breaking the 40-step low" };
      if (rs <= -STOCK_BOT.rsEdge) return { side: "short", kind: "rs", why: "falling behind the book by " + rsPct + " points over sixty steps" };
      if (ctx.worst.indexOf(d.id) !== -1) {
        return { side: "short", kind: "momentum", why: "weakest 60-step momentum in the city" };
      }
      if (ind.pullback >= 0.45 && ind.pullback <= 0.8) {
        return { side: "short", kind: "swing", why: "selling a bounce inside the slide" };
      }
      return { side: "short", kind: "trend", why: "downtrend in a sliding phase" };
    }
    return null;
  }

  // The stop a bracket would sit at: the trail behind the best price, held up
  // by the floor the position was opened with. That floor is what stops an add
  // from widening the stop, which is the one thing that turns averaging down
  // into a bigger loss.
  function stockBotStop(kind, side, entry, best, risk, floor) {
    if (side === "long") {
      var pct = kind === "meanrev" ? 0.10 : kind === "news" ? 0.05 : kind === "carry" ? 0.06 : kind === "gap" ? STOCK_BOT.gapStopPct : kind === "squeeze" ? STOCK_BOT.squeezeStopPct : STOCK_BOT.stopPct;
      return Math.round(Math.max(best - risk, floor || entry * (1 - pct)) * 100) / 100;
    }
    var pctS = kind === "meanrev" ? 0.10 : kind === "news" ? 0.05 : kind === "gap" ? STOCK_BOT.gapStopPct : kind === "squeeze" ? STOCK_BOT.squeezeStopPct : STOCK_BOT.stopPct;
    return Math.round(Math.min(best + risk, floor || entry * (1 + pctS)) * 100) / 100;
  }

    // The stop a fresh trade is opened with, priced off its own entry rather than
  // the tape's latest print, so the floor is the same number the bracket uses.
  function stockBotStopPrice(entry, hist, side, kind) {
    var wide = Math.max(entry * STOCK_BOT.minRiskPct, stockAtrPct(hist, 14) * entry * STOCK_BOT.stopAtr);
    var risk = Math.min(wide, entry * STOCK_BOT.stopPct);
    return stockBotStop(kind, side, entry, entry, risk, null);
  }

  // The kind of tape a trade was taken in, from the name's own ATR. It is half
  // of a lesson's key: a rule that fails on a wild tape is not discredited on a
  // calm one, and the other way round.
  function stockTapeBand(hist) {
    var atr = stockAtrPct(hist, 14);
    if (atr < 0.002) return "calm";
    if (atr > 0.0035) return "wild";
    return "normal";
  }

  // The lesson book: one line per rule and tape band, written from the desk's
  // own closed trades. A loss is counted against the rule and the tape it was
  // taken in; two in a row with no win since and that rule sits that tape out
  // for a while, so the desk stops repeating the trade that just cost it money.
  var BOT_RULES = { trend: 1, breakout: 1, momentum: 1, swing: 1, news: 1, meanrev: 1, gap: 1, squeeze: 1, rs: 1, pairs: 1, carry: 1 };
  // The rules that live and die with the phase they were taken in: a gap, a
  // squeeze and a relative-strength pick are momentum entries, so the run
  // ending is their exit too.
  var BOT_TREND = { trend: 1, breakout: 1, momentum: 1, swing: 1, gap: 1, squeeze: 1, rs: 1 };
  function stockBotLearn(b, kind, band, pl, tape) {
    if (!b || !kind || !BOT_RULES[kind]) return;
    band = band || "normal";
    b.lessons = b.lessons || {};
    var key = kind + "|" + band;
    var l = b.lessons[key] || (b.lessons[key] = { kind: kind, band: band, wins: 0, losses: 0, cold: 0, last: 0 });
    // The rule's own clock runs on the tape it traded, the same clock the entry
    // gate reads. A wall-clock stamp here would leave a rule sitting out for the
    // rest of a week's catch-up, which walks a whole week in a few seconds.
    l.last = tape || Date.now();
    if (pl >= 0) { l.wins++; l.losses = 0; l.cold = 0; }
    else {
      l.losses++;
      if (l.losses >= STOCK_BOT.learnCold) l.cold = l.last + STOCK_BOT.learnMs;
    }
  }

  function stockBotLessonCold(b, kind, band, tape) {
    var l = b && b.lessons && b.lessons[kind + "|" + (band || "normal")];
    return !!(l && l.cold && (tape || Date.now()) < l.cold);
  }

  // What the desk may add: only what is left of the trade's own risk budget at
  // the shared stop, never more than the first fill, never past the heat cap and
  // never past the tenth of equity a slot may hold. The stop never moves down to
  // make room for it.
  function stockBotAddQty(x, d, row, pos, side, equity) {
    if (!pos.plan || pos.plan.added) return 0;
    var stop = pos.stop0;
    if (!(stop > 0)) return 0;
    var perShare = side === "long" ? row.p - stop : stop - row.p;
    if (!(perShare > 0)) return 0;
    var used = Math.abs(pos.plan.entry0 - stop) * pos.qty;
    var left = Math.max(0, pos.plan.budget - used);
    var byRisk = Math.floor(left / perShare);
    var room = equity * stockBotHeatCap(x) - stockBotHeat(x);
    // The add is sized against the shared stop and nothing else: it is the rest
    // of the trade's own budget, which is what makes the loss at that stop the
    // appetite the button sold. Pricing the slot again here would stop the
    // position short of it.
    var byHeat = room > 0 ? Math.floor(room / perShare) : 0;
    return Math.max(0, Math.min(byRisk, byHeat, pos.qty, STOCK_MAX_ORDER));
  }

  // The plan a fresh trade carries: the size it was allowed, the cash it may
  // risk at the stop, the stop it was opened with, and the price its one add
  // waits at. Everything about averaging down is decided here, before the
  // trade has gone against anything.
  function stockBotPlan(pos, row, hist, planned, budget, kind, side, dist) {
    // The stop is the distance the budget was sized against: the ATR one, or the
    // wider one the notional cap forced, never the other way round. A stop the
    // trade was not sized against would make the button's percentage a guess.
    var stop = dist > 0
      ? Math.round((side === "long" ? row.p - dist : row.p + dist) * 100) / 100
      : stockBotStopPrice(row.p, hist, side, kind);
    var dist = Math.abs(row.p - stop) * STOCK_BOT.addAt;
    pos.stop0 = stop;
    pos.risk0 = Math.round(Math.abs(row.p - stop) * 100) / 100;
    pos.band = stockTapeBand(hist);
    pos.plan = {
      qty: planned, budget: budget, entry0: row.p, added: 0,
      addAt: Math.round((side === "long" ? row.p - dist : row.p + dist) * 100) / 100
    };
    if (side === "long") pos.peak = row.p;
    else pos.trough = row.p;
  }

  // How each rule is closed: a trailing stop and a take-profit for the trend
  // family, the mean for a mean-reversion trade, a short clock for a news
  // fade, and the payout for a dividend capture.
  function stockBotBracket(s, d, row, ind, side, qty, entry, best, kind, group, floor, riskFix) {
    var p = row.p, risk = riskFix > 0 ? riskFix : stockBotRisk(row, row.hist);
    if (side === "long") {
      var target = kind === "meanrev" ? Math.max(entry * 1.02, ind.mean)
        : entry * (1 + stockBotTargetPct(exchangeOf(s)));
      // The ATR distance alone sets the stop. A fixed percentage would be too
      // tight on a wild tape and sit inside the noise; the size is scaled to the
      // stop, so widening it lowers the shares rather than raising the risk.
      // The floor is the stop the position was opened with, so an add can never
      // push it down.
      var stopL = stockBotStop(kind, "long", entry, best, risk, floor);
      var targetL = Math.round(Math.max(target, p + risk) * 100) / 100;
      stockOrderPush(s, { stock: d.id, type: "sell_stop", qty: qty, price: stopL, group: group, by: "bot", kind: kind });
      stockOrderPush(s, { stock: d.id, type: "sell_limit", qty: qty, price: targetL, group: group, by: "bot", kind: kind });
      return;
    }
    var targetS = kind === "meanrev" ? Math.min(entry * 0.98, ind.mean)
      : entry * (1 - stockBotTargetPct(exchangeOf(s)));
    var stopS = stockBotStop(kind, "short", entry, best, risk, floor);
    var targetS2 = Math.round(Math.min(targetS, p - risk) * 100) / 100;
    stockOrderPush(s, { stock: d.id, type: "buy_stop", qty: qty, price: stopS, cover: true, group: group, by: "bot", kind: kind });
    stockOrderPush(s, { stock: d.id, type: "buy_limit", qty: qty, price: targetS2, cover: true, group: group, by: "bot", kind: kind });
  }

  // Profit is banked in parts, the way a desk banks it, rather than in one lump
  // at a far target: a slice comes off as soon as the trade is a tenth ahead,
  // another at a fifth, and the rest rides to the target. A position too small
  // to split comes off whole at the tier it has reached, since half a share is
  // no slice. The gain is read against the entry the books carry, commission
  // included, so no slice is taken on a move the exit fee would turn back into
  // a loss. This is what makes the desk quicker at a profit: the run only has
  // to get a tenth ahead once for the trade to have paid for itself.
  function stockBotBankProfit(s, d, row, pos, side, kind, b, now) {
    if (!pos || !(pos.qty > 0)) return false;
    var entry = side === "long" ? pos.cost / pos.qty : stockShortBasis(d, pos) / pos.qty;
    if (!(entry > 0)) return false;
    var gain = side === "long" ? (row.p - entry) / entry : (entry - row.p) / entry;
    var taken = pos.tp || 0, tier = stockBotTpTiers(exchangeOf(s))[taken];
    if (!tier || gain < tier.at) return false;
    var qty = Math.floor(pos.qty * tier.frac);
    if (qty < 1 || qty >= pos.qty) qty = pos.qty;
    var done = side === "long"
      ? stockLongSell(s, d, row, qty, tier.why, "bot", kind)
      : stockShortCover(s, d, row, qty, tier.why, "bot", kind);
    if (!done) return false;
    pos.tp = taken + 1;
    b.last = { text: (side === "long" ? "Sold " : "Covered ") + done.qty + " " + d.ticker +
      " at " + fmt(done.price) + " \u00b7 " + tier.why, at: now };
    return true;
  }

  // The auto-desk. Every pass it prices the market, manages what it holds by
  // the rule that opened it, then looks for a new trade: dividend carry, a
  // headline fade, mean reversion in a range, a fresh gap, a squeeze breaking,
  // relative strength, trend, breakout, momentum, swing pullback, or a
  // market-neutral pair.
  function stockBotRun(s, x, now) {
    var b = x.bot;
    if (!b || !b.on) return;
    b.step = (b.step || 0) + 1;
    if (b.step % STOCK_BOT.every !== 0) return;
    // The wallet and what the tape holds: the bank is never capital for the
    // desk, so a fortune on deposit buys it nothing while it trades.
    var cash = s.player.cash, equity = s.player.cash + exchangeValue(s);
    // A day whose cap has been taken is over: nothing new goes on the book
    // until the next day opens, so the day cannot compound past its limit.
    var dayNow = stockBotDay(s, x, b);
    if (dayNow.hit) return;
    // Issue #27: no new risk while the day's line is close. A position opened a
    // percent under the cap would only be there to be carried over it by the
    // next step, and the brake has already reserved the room that step needs.
    if (dayNow.open > 0) {
      var roomNow = dayNow.open * STOCK_BOT.dayCap - equity;
      if (roomNow < dayNow.open * STOCK_BOT.entryRoom) return;
    }
    var open = stockBotOpen(x);
    var ctx = stockBotContext(s, x, now);

    // momentum rotation: the strongest and weakest names get first refusal on
    // the slots, which is what makes this a rotation rather than a stock pick
    var order = STOCKS.slice().sort(function (p, q) {
      var hp = x.rows[p.id].hist, hq = x.rows[q.id].hist;
      var rp = hp.length > 61 ? hp[hp.length - 1] / hp[hp.length - 61] : 1;
      var rq = hq.length > 61 ? hq[hq.length - 1] / hq[hq.length - 61] : 1;
      return rq - rp;
    });
    for (var i = 0; i < order.length; i++) {
      var d = order[i], row = x.rows[d.id], hist = row.hist;
      if (!row || hist.length < STOCK_BOT.slow + 3) continue;
      var ind = stockIndicators(hist);
      var longH = x.shares[d.id], sh = x.shorts[d.id];
      var heldQty = longH ? longH.qty : 0, shortQty = sh ? sh.qty : 0;
      var kind = heldQty > 0 ? (longH.kind || "trend") : shortQty > 0 ? (sh.kind || "trend") : "";
      var group = "bot-" + d.id;
      stockBotClear(s, group);
      var age = now - ((longH && longH.at) || (sh && sh.at) || now);

      if (heldQty > 0) {
        longH.peak = Math.max(longH.peak || 0, row.p);
        var exitL = "";
        if (BOT_TREND[kind]) {
          if (row.phase !== "boom") exitL = "the run ended";
        } else if (kind === "pairs") {
          if (Math.abs(ctx.pairZ) < 0.6) exitL = "the pair converged";
          else if (age > STOCK_BOT.pairMs) exitL = "the pair timed out";
        } else if (kind === "meanrev") {
          if (row.p >= ind.mean) exitL = "back at the mean";
          else if (age > STOCK_BOT.meanMs) exitL = "the reversion timed out";
        } else if (kind === "news") {
          if (age > STOCK_BOT.newsMs) exitL = "the headline faded";
        } else if (kind === "carry") {
          if (age > STOCK_BOT.carryHoldMs) exitL = "dividend captured";
        }
        if (exitL) {
          var sold = stockLongSell(s, d, row, heldQty, exitL, "bot", kind);
          if (sold) b.last = { text: "Sold " + sold.qty + " " + d.ticker + " at " + fmt(sold.price) + " · " + exitL, at: now };
          continue;
        }
        // A gain worth banking is banked now, and the rest of the trade rides
        // on in a bracket of its own size.
        if (stockBotBankProfit(s, d, row, longH, "long", kind, b, now)) {
          if (!(longH.qty > 0)) continue;
        }
        // Planned averaging: one add, at the level set when the trade was
        // planned, under the stop it was opened with. Nothing else has to hold.
        // The add is sized against that stop, so the whole position still loses
        // at most the trade's budget if the stop is hit, and the bracket is
        // given the same stop as its floor, so the add cannot move it. A check
        // on the ATR here would only re-price a stop that cannot move, and it
        // read as a veto on the short side, whose add sits above the sale.
        if (longH.plan && !longH.plan.added && row.p <= longH.plan.addAt && row.p > longH.stop0) {
          var addQtyL = stockBotAddQty(x, d, row, longH, "long", equity);
          if (addQtyL > 0) {
            var addL = stockLongBuy(s, d, row, addQtyL, "adding at " + fmt(longH.plan.addAt), "bot");
            if (addL) {
              longH.plan.added = 1;
              b.avgDown = (b.avgDown || 0) + 1;
              b.trades = (b.trades || 0) + 1;
              b.last = { text: "Added " + addL.qty + " " + d.ticker + " at " + fmt(row.p) +
                ". Average now " + fmt(longH.cost / longH.qty), at: now };
            }
          }
        }
        stockBotBracket(s, d, row, ind, "long", longH.qty, longH.cost / longH.qty, longH.peak, kind, group, longH.stop0, longH.risk0);
        continue;
      }

      if (shortQty > 0) {
        sh.trough = Math.min(sh.trough || Infinity, row.p);
        var exitS = "";
        if (BOT_TREND[kind]) {
          if (row.phase !== "dip") exitS = "the slide ended";
        } else if (kind === "pairs") {
          if (Math.abs(ctx.pairZ) < 0.6) exitS = "the pair converged";
          else if (age > STOCK_BOT.pairMs) exitS = "the pair timed out";
        } else if (kind === "meanrev") {
          if (row.p <= ind.mean) exitS = "back at the mean";
          else if (age > STOCK_BOT.meanMs) exitS = "the reversion timed out";
        } else if (kind === "news") {
          if (age > STOCK_BOT.newsMs) exitS = "the headline faded";
        }
        if (exitS) {
          var covered = stockShortCover(s, d, row, shortQty, exitS, "bot", kind);
          if (covered) b.last = { text: "Covered " + covered.qty + " " + d.ticker + " at " + fmt(covered.price) + " · " + exitS, at: now };
          continue;
        }
        // The same staged take on the short side: a slice comes off a tenth
        // under the sale, another a fifth under it, and the rest rides on.
        if (stockBotBankProfit(s, d, row, sh, "short", kind, b, now)) {
          if (!(sh.qty > 0)) continue;
        }
        // The same planned add on the short side: sold again at the planned
        // level above the sale, under the stop the trade was opened with, and
        // sized against that same stop by the same call.
        if (sh.plan && !sh.plan.added && row.p >= sh.plan.addAt && row.p < sh.stop0) {
          var addQtyS = stockBotAddQty(x, d, row, sh, "short", equity);
          if (addQtyS > 0) {
            var addS = stockShortOpen(s, d, row, addQtyS, "adding at " + fmt(sh.plan.addAt), "bot");
            if (addS) {
              sh.plan.added = 1;
              b.avgDown = (b.avgDown || 0) + 1;
              b.trades = (b.trades || 0) + 1;
              b.last = { text: "Added " + addS.qty + " " + d.ticker + " short at " + fmt(row.p) +
                ". Average now " + fmt(sh.entry), at: now };
            }
          }
        }
        stockBotBracket(s, d, row, ind, "short", sh.qty, sh.entry, sh.trough, kind, group, sh.stop0, sh.risk0);
        continue;
      }

      if (open >= STOCK_BOT.maxPositions) continue;
      if (stockBotGroupOpen(x, d.group) >= STOCK_BOT.groupMax) continue;
      var cool = open >= STOCK_BOT.maxPositions ? STOCK_BOT.coolMs : STOCK_BOT.warmMs;
      if (now - ((b.closed && b.closed[d.id]) || 0) < cool) continue;
      var band = stockTapeBand(hist);
      var sig = stockBotSignal(d, row, ind, ctx, now);
      if (!sig) continue;
      // What the desk has learned from its own losses: a rule that has just lost
      // twice in this kind of tape sits it out until it has had time to be wrong
      // again for another reason.
      if (stockBotLessonCold(b, sig.kind, band, now)) continue;
      // Never against the tide: a name being bought into a falling market or
      // shorted into a rising one is the trade that pays the commission twice.
      var tide = ctx.tide[d.id] || 0;
      if (sig.side === "long" && tide <= 0) continue;
      if (sig.side === "short" && tide >= 0) continue;
      // Risk-based sizing: the trade risks a fixed slice of equity at the stop
      // the bracket will use, so a wild name takes fewer shares than a quiet
      // one. Size is then trimmed by what the book may still carry, by the
      // concentration in this theme and by a losing run.
      // Honest sizing: the money at risk at the stop is the appetite printed on
      // the button, whole. Nothing trims the budget, so a quiet name does not
      // get a bigger stake than a wild one and a losing run does not quietly
      // halve it. The stop is the ATR one, widened only when the notional a
      // slot may carry is what binds: the trade never spends more than the whole
      // of the book, so no leverage is needed, and the loss at the stop is still
      // exactly what the button says. A trade the budget cannot carry at its
      // stop - one share of a dear listing on a thin wallet, or a book already
      // at its heat cap - is not taken at all rather than taken smaller.
      var risk = stockBotRisk(row, hist);
      var riskBudget = equity * stockBotRiskPct(x);
      var room = equity * stockBotHeatCap(x) - stockBotHeat(x);
      if (!(riskBudget > 0) || riskBudget > room) continue;
      // Size comes from the risk first, then from what a slot may carry: an
      // expensive share whose own stop fits the budget is still worth taking
      // when the slot cannot buy more than one, which is how a thin wallet still
      // fills its slots. The stop is then priced at the budget over the shares,
      // so the loss at that stop is the appetite however the cap landed.
      var slot = equity * stockBotSize(x);
      var riskQty = Math.floor(riskBudget / risk);
      var slotQty = Math.floor(slot / (row.p * (1 + stockFeeRate(d, "bot"))));
      var qty = Math.min(riskQty, slotQty);
      if (qty < 1 && riskQty >= 1) qty = 1;
      qty = Math.min(qty, STOCK_MAX_ORDER);
      // Issue #27: the book carries at most its own equity and a half. A step of
      // tape multiplies what is held, so a book several times the equity can
      // move the mark past the day's line between two checks; with this cap no
      // single step can, and the brake's reserve is small enough to keep the
      // desk trading. A trade that does not fit is left, not shrunk.
      var notionalRoom = equity * stockBotNotionalCap(x) - stockBotExposure(x);
      if (!(notionalRoom > 0)) continue;
      if (qty * row.p > notionalRoom) qty = Math.floor(notionalRoom / (row.p * (1 + stockFeeRate(d, "bot"))));
      if (!(qty > 0)) continue;
      var riskDist = riskBudget / qty;
      // The order cap can leave the budget with too few shares to carry it, and
      // a stop priced out of that would sit under the floor: that is no stop at
      // all, so the name is left for one the cap can carry honestly.
      if (!(riskDist > 0) || riskDist > row.p * 0.4) continue;
      // Only settled cash buys shares: a size the wallet cannot pay for is no
      // trade, because paying for part of it would risk less than the button
      // promises and paying for it on credit is a leverage the desk does not do.
      var affordable = Math.floor(stockCashOnHand(s) / (row.p * (1 + stockFeeRate(d, "bot"))));
      if (affordable < qty) continue;
      // The trade is planned at the size the budget allows and entered in part:
      // the rest is the one planned add, taken under the same stop if the name
      // goes against the entry without breaking it. This is the only form of
      // averaging down that does not raise the risk of the trade.
      var planned = qty;
      qty = Math.max(1, Math.floor(planned * STOCK_BOT.firstFill));
      if (sig.side === "short" && cash < Math.round(row.p * qty * STOCK_MARGIN)) continue;
      if (sig.market) {
        var got = sig.side === "long" ? stockLongBuy(s, d, row, qty, sig.why, "bot") : stockShortOpen(s, d, row, qty, sig.why, "bot");
        if (!got) continue;
        var pos = sig.side === "long" ? x.shares[d.id] : x.shorts[d.id];
        if (pos) {
          pos.kind = sig.kind; pos.at = now;
          stockBotPlan(pos, row, hist, planned, riskBudget, sig.kind, sig.side, riskDist);
        }
        b.strats = b.strats || {};
        b.strats[sig.kind] = (b.strats[sig.kind] || 0) + 1;
        b.trades = (b.trades || 0) + 1;
        b.last = { text: sig.why + " · bought " + got.qty + " " + d.ticker + " at " + fmt(row.p), at: now };
        open++;
        continue;
      }
      stockOrderPush(s, {
        stock: d.id, type: sig.side === "long" ? "buy_stop" : "sell_stop", qty: qty,
        price: Math.round(row.p * (1 + (sig.side === "long" ? STOCK_BOT.breakPct : -STOCK_BOT.breakPct)) * 100) / 100,
        short: sig.side === "short", group: group, by: "bot", kind: sig.kind,
        plan: { qty: planned, budget: riskBudget, dist: riskDist }
      });
    }
  }

  // One read for the screen: what the desk is holding, what is working, and
  // how the auto-desk is doing.
  function stockBotInfo(s) {
    var x = exchangeOf(s), b = x.bot || {}, i, id;
    var positions = [], orders = [], shortPl = 0;
    for (id in x.shares) {
      var h = x.shares[id], d = stockDef(id);
      if (!d || !h || !(h.qty > 0)) continue;
      var row = x.rows[id];
      positions.push({ id: id, ticker: d.ticker, group: d.group, side: "long", qty: h.qty,
        entry: Math.round((h.cost / h.qty) * 100) / 100, price: row.p, tp: h.tp || 0,
        stop: h.stop0 || 0,
        // What the position really loses if the bracket's stop is hit: the cost
        // it carries against the stop, so an add taken at a better price counts
        // what it actually risks rather than the first entry's distance.
        riskAtStop: h.stop0 > 0 ? Math.round((h.cost - h.qty * h.stop0) * 100) / 100 : 0,
        budget: h.plan ? h.plan.budget : 0, pl: stockLongPl(d, row, h) });
    }
    for (id in x.shorts) {
      var sh = x.shorts[id], sd = stockDef(id);
      if (!sd || !sh || !(sh.qty > 0)) continue;
      var srow = x.rows[id], spl = stockShortPl(sd, srow, sh);
      shortPl += spl;
      positions.push({ id: id, ticker: sd.ticker, group: sd.group, side: "short", qty: sh.qty,
        entry: sh.entry, price: srow.p, tp: sh.tp || 0, stop: sh.stop0 || 0,
        riskAtStop: sh.stop0 > 0 ? Math.round((sh.qty * sh.stop0 - stockShortBasis(sd, sh)) * 100) / 100 : 0,
        budget: sh.plan ? sh.plan.budget : 0, pl: spl });
    }
    for (i = 0; i < x.orders.length; i++) orders.push(stockOrderPublic(x.orders[i]));
    return {
      on: !!b.on, fast: STOCK_BOT.fast, slow: STOCK_BOT.slow, size: stockBotSize(x),
      targetPct: stockBotTargetPct(x), tpTiers: stockBotTpTiers(x),
      maxPositions: STOCK_BOT.maxPositions, margin: STOCK_MARGIN,
      riskPerTrade: stockBotRiskPct(x), heatCap: stockBotHeatCap(x), riskLevels: STOCK_BOT_RISK,
      heat: stockBotHeat(x), groupMax: STOCK_BOT.groupMax,
      streak: b.streak || 0, lossStreak: STOCK_BOT.lossStreak,
      trades: b.trades || 0, wins: b.wins || 0, used: b.used || {}, strats: b.strats || {}, last: b.last || null,
      lessons: b.lessons || {}, avgDown: b.avgDown || 0, firstFill: STOCK_BOT.firstFill, addAt: STOCK_BOT.addAt,
      // The cash line is what may leave the wallet; equity is the wallet plus
      // the shares at the tape. The two were the same number before, which made
      // the card look like it counted the same money twice.
      cash: stockCashOnHand(s), equity: Math.round(s.player.cash + exchangeValue(s)),
      // The tape the lessons were stamped on, so the card's countdown reads the
      // same clock the entry gate does.
      tapeAt: x.at || 0,
      shortPl: shortPl, positions: positions, orders: orders
    };
  }


  var FENCE_CUT = 0.10;           // the fence's share of every crime payout
  var FENCE_FLOOR = 500;          // takings under this are not worth fencing
  var LIVING_BASE = 250;          // rent, food and utilities, per game day
  var LIVING_PER_LEVEL = 550;
  var VAULT_FEE_WEEKLY = 0.0025;  // on the part of the account above the free line
  var VAULT_FEE_FREE = 250000;

  var FIRST = ["Vex", "Dex", "Rook", "Nyx", "Kade", "Silas", "Mara", "Juno", "Otis", "Wren", "Cato", "Iris", "Bram", "Sable", "Tess", "Enzo", "Rhea", "Milo", "Vera", "Ash"];
  var LAST = ["Marlow", "Kane", "Voss", "Reyes", "McCabe", "Lindqvist", "Doyle", "Okafor", "Prieto", "Novak", "Shaw", "Bellamy", "Ito", "Krause", "Duval", "Serrano", "Mercer", "Hale"];
  var HOF_NAMES = ["Vex Marlow", "Iris Kane", "Cato Voss", "Sable Reyes", "Milo McCabe", "Wren Doyle", "Enzo Okafor", "Nyx Prieto", "Bram Novak", "Rhea Shaw"];

  /* ------------------------------------------------------------------ utils
     M1: core/util.js owns these four. The screens below keep their short
     names, and util.js loads before this file, so the names point at the one
     copy of the rule. */
  var clamp = window.RC.util.clamp, rnd = window.RC.util.rnd, irnd = window.RC.util.irnd, pick = window.RC.util.pick;

  /* ------------------------------------------------------------------ economy
     Every tradable item has its own market: `d` is how badly the city wants
     it, `s` how much of it is floating around, and `p` the price shops
     charge. Buying drains supply and stokes demand, so the price climbs;
     selling floods the shelves, so it falls. Both drift back to normal, which
     means prices also move on their own while you are away. */
  var MARKET_MID = 100;
  var PRICE_FLOOR = 0.45;
  var PRICE_CEIL = 2.8;
  // How hard an item reacts to being tight. Cheap consumables are twitchy,
  // gear is sticky, because nobody panic-buys a $4,800 pistol.
  var ELASTICITY = { weapon: 0.62, armor: 0.66, medical: 1.05, drug: 1.3, booster: 1.15, collectible: 0.95 };
  var DEMAND_HALFLIFE = 7;   // hours for demand to fall halfway back to normal
  var SUPPLY_HALFLIFE = 11;  // hours for supply to refill halfway

  // The price curve reaches its rails asymptotically instead of being cut off
  // by a clamp, so extra supply or demand always shows up in the number.
  function softKnee(x, lo, hi) {
    if (x >= 1) return 1 + (hi - 1) * (1 - Math.exp(-(x - 1) / (hi - 1)));
    return 1 - (1 - lo) * (1 - Math.exp(-(1 - x) / (1 - lo)));
  }
  function halfLife(cur, mid, hours, hl) {
    var k = clamp(1 - Math.pow(0.5, hours / hl), 0, 1);
    return cur + (mid - cur) * k;
  }

  function marketOf(s, id) {
    if (!s.market) s.market = {};
    var m = s.market[id];
    if (!m) {
      var it = ITEMS[id];
      m = s.market[id] = { d: MARKET_MID, s: MARKET_MID, p: it ? it.price : 1 };
    }
    return m;
  }

  // The UI multiplies each item's base price by state.prices[id], so that
  // map is the single source of truth for what anything costs.
  function priceMult(s, id) {
    var it = ITEMS[id];
    if (!it || !it.price) return 1;
    return marketOf(s, id).p / it.price;
  }

  function itemPrice(s, id) {
    if (!ITEMS[id]) return 0;
    return Math.max(1, Math.round(ITEMS[id].price * priceMult(s, id)));
  }

  /* What a shop pays for an item you hand over the counter. Shops are a dump,
     not a market: they pay half of what the item is worth on a normal day, and
     never more than half of what they are charging for it right now. So
     buy-then-sell-back at the same shop is always a 50% loss however hot the
     market is, and no version of buy-low-dump-high at a counter pays. The full
     price only exists on the player market, where you can ask what you like and
     wait for a buyer, and that is where trading is supposed to pay. */
  var PAWN_FLOOR = RC.shops.PAWN_FLOOR;   // the pawn buys at half the day's price
  function sellPrice(s, id) {
    var it = ITEMS[id];
    if (!it) return 0;
    return Math.max(1, Math.round(Math.min(itemPrice(s, id), it.price) * PAWN_FLOOR));
  }

  /* Torn takes 5% of a player-to-player sale on the market. The cut is on your
     own listing only: an NPC listing was never going to become your cash. */
  var MARKET_FEE = RC.shops.MARKET_FEE;

  // Which shop's shelf an item comes off when the caller does not say.
  function shopOfItem(id) {
    var shop = RC.shops.shopOf(id);
    return shop ? shop.name : null;
  }

  /* M9: systems/shops.js owns the shelf, its caps, its refill and the view the
     screen paints. The shim keeps the name a bare buy needs. */
  var shopShelf = RC.shops.shelf, shopHave = RC.shops.have, shopNextMs = RC.shops.nextMs;
  function restockShops(s, now) { RC.shops.restock(s, now); }
  function syncShops(s) { return RC.shops.view(s); }

  function syncPrices(s) {
    if (!s.market) return {};
    var out = {};
    for (var id in s.market) {
      if (!Object.prototype.hasOwnProperty.call(s.market, id) || !ITEMS[id]) continue;
      out[id] = Math.round(priceMult(s, id) * 10000) / 10000;
    }
    s.prices = out;
    return out;
  }

  function marketTarget(s, id) {
    var it = ITEMS[id], m = marketOf(s, id);
    var ratio = m.d / Math.max(1, m.s);
    return it.price * softKnee(Math.pow(ratio, ELASTICITY[it.cat] || 0.9), PRICE_FLOOR, PRICE_CEIL);
  }

  // Close part of the gap to fair value. This only runs when something has
  // actually happened or time has passed, so a price never drifts on its own
  // just because you looked at a screen.
  function stepPrice(s, id, k) {
    var m = marketOf(s, id), it = ITEMS[id];
    m.p += (marketTarget(s, id) - m.p) * k;
    m.p = clamp(m.p, Math.max(1, it.price * PRICE_FLOOR * 0.95), it.price * PRICE_CEIL);
    return m.p;
  }

  // dir +1 = a buyer took stock, -1 = a seller added stock. The price slides
  // part of the way to the new equilibrium rather than jumping to it.
  function trade(s, id, dir, qty, weight) {
    var m = marketOf(s, id);
    var q = Math.max(0, qty) * (weight === undefined ? 1 : weight);
    if (!(q > 0)) return m.p;
    var before = m.p;
    // Buying drains stock and fires demand; selling restocks the shelves and
    // cools demand, so a buy-then-sell round trip lands back near the base.
    // Buying drains stock and fires demand; selling restocks the shelves and
    // cools demand, so a buy-then-sell round trip lands back near the base.
    if (dir > 0) { m.s -= q; m.d += q * 1.2; }
    else { m.s += q * 1.5; m.d -= q * 1.2; }
    m.s = clamp(m.s, 15, 400);
    m.d = clamp(m.d, 20, 400);
    // A 200-unit dump should move the price most of the way, a single beer
    // barely at all, so the step scales with how big the trade was.
    var after = stepPrice(s, id, clamp(0.4 + q / 250, 0.4, 0.95));
    // Selling can never lift a price and buying can never cut one, however
    // much the market was already drifting: the trade's own direction wins.
    m.p = dir > 0 ? Math.max(before, after) : Math.min(before, after);
    return m.p;
  }

  function driftMarket(s, dt) {
    if (!s.market) return;
    var hours = dt / HOUR;
    if (!(hours > 0)) return;
    var kp = 1 - Math.pow(0.5, hours / 2);   // prices settle within a couple of hours
    for (var id in s.market) {
      if (!Object.prototype.hasOwnProperty.call(s.market, id)) continue;
      var m = s.market[id];
      m.d = halfLife(m.d, MARKET_MID, hours, DEMAND_HALFLIFE);
      m.s = halfLife(m.s, MARKET_MID, hours, SUPPLY_HALFLIFE);
      if (!ITEMS[id]) continue;
      stepPrice(s, id, Math.min(0.9, kp));
    }
  }
  function uid(prefix) { return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function npcName() { return pick(FIRST) + " " + pick(LAST); }

  /* ------------------------------------------------------------- derived math */

  function bonus(s, key) {
    // M11: the merit slice is systems/merits.js's, through the util registry.
    // M14: the course tree is systems/education.js's, and its rows carry no
    // perks, so a finished course adds nothing here.
    var total = RC.util.bonus(s, key);
    var f = null;
    for (var i = 0; i < FACTIONS.length; i++) if (FACTIONS[i].id === s.player.faction) f = FACTIONS[i];
    if (f && f.perks[key]) total += f.perks[key];
    return total;
  }

  // M3: core/clock.js owns the energy and nerve ceilings.
  var ENERGY_CAP = RC.clock.ENERGY_CAP, ENERGY_CAP_DONATOR = RC.clock.ENERGY_CAP_DONATOR;
  var donator = RC.clock.donator, maxEnergy = RC.clock.maxEnergy, maxNerve = RC.clock.maxNerve;
  /* One recipe for both life bars. The street sizes a fighter off the weight it
     is carrying - its four battle stats - so a body's hit points have to come
     from the same two things: the level it has reached, and the weight it has
     trained into. Built separately, the player's bar only ever grew with level
     while a trained street grew four times faster, and every fight past the
     middle of the game was lost on arrival. */
  function lifeBase(level, total) { return 100 + level * 12 + total * 0.5; }
  function maxLife(s) {
    // M11: Life Points pays a share of the base, not a flat number of hit
    // points, and the share is the merits module's.
    return Math.round(lifeBase(s.player.level, battleTotal(s)) * (1 + bonus(s, "life")));
  }
  // M3: core/clock.js owns the happy ceiling.
  var comfort = RC.clock.comfort, happyBase = RC.clock.happyBase,
      comfortScale = RC.clock.comfortScale, maxHappy = RC.clock.maxHappy,
      HAPPY_TEMP_MAX = RC.clock.HAPPY_TEMP_MAX;
  function happyCeiling(s) { return RC.clock.happyBase(s); }
  // Whether a drug or booster would still move a meter. When energy is at the
  // 1,500 stack cap and happiness is at its ceiling, a pill that only feeds
  // those two would be eaten for nothing.
  function itemUseHasEffect(s, item) {
    var p = s.player, eff = itemEffect(item.id);
    if (!eff.energy && !eff.happy && !eff.happyMax && !eff.nerve && !eff.nerveMax && !eff.lifePct) return true;
    if (eff.lifePct && p.life < maxLife(s)) return true;
    if (eff.minutes && p.hospitalUntil > Date.now()) return true;
    if (eff.energy > 0 && p.energy < RC.clock.ENERGY_STORAGE) return true;
    if ((eff.happy || eff.happyMax) && p.happiness < HAPPY_TEMP_MAX) return true;
    if ((eff.nerve || eff.nerveMax) && p.nerve < 100) return true;
    return false;
  }
  function xpForLevel(level) { return Math.round(80 * Math.pow(level, 1.55)); }
  function battleTotal(s) {
    var b = s.player.battle;
    return b.strength + b.defense + b.speed + b.dexterity;
  }
  // M5: systems/gym.js owns the table, the gate and the gain.
  var gymFor = RC.gym.gymFor, gymGainAt = RC.gym.gymGainAt,
      gymGain = RC.gym.gymGain, gymHappyCost = RC.gym.gymHappyCost;
  // Momentum: a Max Train pays 2% of the stat as it stood before the run, so a
  // bigger stat keeps training worthwhile. It is paid once per run, never per
  // click, and capped at four sessions of base gain so a huge stat cannot turn
  // the percentage into a runaway.
  function statMomentum(value, cap) { return Math.min(Math.floor(value * 0.02), cap); }
  function attackChance(s, rival) {
    return Math.round(clamp(44 + (s.player.level - rival.level) * 5, 20, 90));
  }
  /* --------------------------------------------------------- solo attack view
     Find Targets hands a fight straight to the call that resolves it, so there
     is nowhere to see who you are about to hit. This returns both sides as
     display data - names, bars, loadout, stats, odds and the reason a fight is
     refused - for the attack screen the UI opens. Each refusal is attributed to
     a side so only that card has to explain itself. */

  /* The attack strip is Torn's: Primary, Secondary, Melee, Temporary. A shop
     weapon only says what it is by its category, so the lanes are declared
     here rather than on every item. */
  var WEAPON_CLASS = {
    rifle: "long", thompson: "long", pistol: "short", smg: "short",
    akm: "long", m4a1: "long", m16: "long", g36: "long", aug: "long",
    famas: "long", scar: "long", tavor: "long", mp5a3: "long",
    uzi: "long", p90: "long", vector: "long", mp40: "long", sten: "long",
    reichs: "short", luger: "short", c96: "short", ppk: "short", glock17: "short",
    m9: "short", m1911: "short", cz75: "short", usp: "short", p30l: "short",
    sw19: "short", m712: "short", rem870: "short", deagle: "short", mp7: "short",
    knife: "melee", bat: "melee", chainsaw: "melee",
    fs: "melee", knuckles: "melee", cricket: "melee", kabar: "melee", machete: "melee",
    bayonet: "melee", crowbar: "melee", kukri: "melee", tomahawk: "melee", nunchaku: "melee",
    pickaxe: "melee", fireaxe: "melee", wakizashi: "melee", longsword: "melee", katana: "melee"
  };
  var SLOT_LABEL = { long: "Primary", short: "Secondary", melee: "Melee" };
  var SLOT_ICON = { long: "w_long", short: "w_short", melee: "w_melee" };
  var SLOT_ORDER = ["long", "short", "melee"];

  /* What a thrown temp item is worth, written once because two things read it:
     the stat boxes that show the trade and the fight maths that applies it.
     Your side takes the plus, theirs the minus, always as a fraction of the
     number already there - so a boost is worth the same at level 3 and level
     40, and a marker on the card can never disagree with the hit chance
     underneath it. */
  var TEMP_BUFFS = {
    smoke: {
      label: "Smoke cover", seconds: 15,
      me: { speed: 0.1 },
      them: { dexterity: -0.1 }
    }
  };

  /* How a rival carries themselves. Three tempers, and each one turns the same
     two decisions a person makes in a fight - when to spend the thing they
     brought, and when this is no longer worth the hospital bill. A brawler
     throws late and stays until the floor; a trickster opens with the item; a
     cautious one reaches for the door while there is still time to use it. */
  var RIVAL_STYLES = {
    brawler: { label: "Brawler", throwAt: 0.75, fleeAt: 0.16 },
    tricky: { label: "Trickster", throwAt: 1.01, fleeAt: 0.28 },
    cautious: { label: "Cautious", throwAt: 0.85, fleeAt: 0.4 }
  };
  var RIVAL_STYLE_ODDS = { brawler: 0.5, tricky: 0.25, cautious: 0.25 };
  function rivalStyle() {
    var roll = Math.random(), key;
    for (key in RIVAL_STYLE_ODDS) {
      roll -= RIVAL_STYLE_ODDS[key];
      if (roll <= 0) return key;
    }
    return "brawler";
  }
  /* The grenade itself, not a silhouette of it. */
  var TEMP_ART = { smoke: "/assets/items/smoke-grenade.png" };
  function tempArt(id) {
    var src = TEMP_ART[id];
    return src ? '<img class="rf-item-art" src="' + src + '" alt="">' : "";
  }
  function buffFactor(buff, side, key) {
    var f = buff && buff[side] ? buff[side][key] : 0;
    return 1 + (f || 0);
  }
  /* Just the stat swaps, as fractions, for the card to colour in. */
  function buffMarks(buff, side) {
    var out = {}, src = buff && buff[side], k;
    for (k in src || {}) if (src[k]) out[k] = src[k];
    return out;
  }

  /* The armory's other half: six armour slots, one piece each, worn together -
     the commissioned coat and the five pieces under it. The strip gives them
     six boxes of their own so a fight shows the suit you actually built rather
     than a single line naming the last thing bought. */
  var ARMOUR_ORDER = ["coat", "helmet", "chest", "gloves", "boots", "trousers"];
  var ARMOUR_LABEL = { coat: "Suit", helmet: "Helmet", chest: "Chest", gloves: "Gloves", boots: "Boots", trousers: "Trousers" };

  function gearRank(tierId) {
    for (var i = 0; i < GEAR_TIERS.length; i++) if (GEAR_TIERS[i].id === tierId) return i;
    return 0;
  }
  function gearArtOf(key) {
    var fn = window.__rift && window.__rift.gearArt;
    return fn ? fn(key) : "";
  }
  /* Issue #29/#30: the ordinary shop's own picture for an item, which is what
     the shelf and the marketplace cards draw. A shop piece has no armory key,
     so gearArtOf() returns nothing for it and the strip used to fall back to a
     generic glyph. */
  function itemArtOf(id) {
    if (!id) return "";
    return '<img src="/assets/items/' + String(id).replace(/[^a-z0-9_-]/gi, "") + '.png" alt="">';
  }

  /* The armory piece worn in a lane, if any. The three lanes are worn together,
     which is why the slot is read off the piece's kind rather than a single
     "weapon" ring. */
  function laneGear(s, lane) {
    var m = s.merc || {}, eq = m.equipped || {}, gear = m.gear || [], i;
    var serial = eq[lane];
    if (!serial) return null;
    for (i = 0; i < gear.length; i++) {
      if (gear[i].serial !== serial) continue;
      var g = GEAR[gear[i].key];
      if (g && g.slot === "weapon" && g.kind === lane) return { piece: gear[i], gear: g };
    }
    return null;
  }
  /* The shop weapon in the player's hands, and which lane it belongs to. It is
     the one thing that actually deals damage, so it is the one marked as swung. */
  function shopLane(p, lane) {
    var it = ITEMS[p.equipped && p.equipped.weapon];
    if (!it || it.cat !== "weapon") return null;
    if (WEAPON_CLASS[p.equipped.weapon] !== lane) return null;
    return { id: p.equipped.weapon, item: it };
  }

  /* Issue #30: one weapon per lane. A worn armory piece takes the lane and the
     shop weapon contributes nothing there; with no piece worn, the shop weapon
     is the lane's weapon; with neither the lane is empty. The box, its art, its
     ACC/DMG and the log all read this one answer, which is why they can no
     longer disagree about what is in the lane. */
  function laneWeapon(s, lane) {
    var gear = laneGear(s, lane);
    if (gear) {
      return {
        source: "gear", name: gear.gear.name, damage: gear.gear.damage || 0,
        accuracy: gear.gear.accuracy || 0, art: gearArtOf(gear.piece.key),
        tier: gearTier(gear.gear.tier)
      };
    }
    var shop = shopLane(s.player, lane);
    if (shop) {
      return {
        source: "shop", name: shop.item.name, damage: itemDamage(shop.item),
        accuracy: itemAccuracy(shop.item), art: itemArtOf(shop.id), tier: null
      };
    }
    return null;
  }

  /* One box per lane, drawn from laneWeapon(): the piece or the shop weapon,
     its own picture, its own ACC and DMG, or nothing at all. */
  function laneBox(s, lane) {
    var w = laneWeapon(s, lane);
    if (!w) {
      return {
        slot: lane, label: SLOT_LABEL[lane], icon: SLOT_ICON[lane], kind: "",
        name: "Empty", note: "not equipped", art: "", filled: false, hand: false, extra: ""
      };
    }
    return {
      slot: lane, label: SLOT_LABEL[lane], icon: SLOT_ICON[lane],
      kind: w.source === "gear" ? "gear" : "shop",
      name: w.name, note: "ACC " + w.accuracy + " \u00b7 DMG " + w.damage,
      tier: w.tier ? w.tier.name : "", color: w.tier ? w.tier.color : "",
      rank: w.tier ? gearRank(w.tier.id) : 0,
      art: w.art, filled: true, hand: w.source === "shop", extra: ""
    };
  }

  /* The fourth box only fills while a temp weapon is actually in force: a
     grenade in the bag is a grenade in the bag, not something already thrown.
     An unused slot draws no picture and no note at all - a grenade silhouette
     in a slot nothing has been used from reads as "smoke already equipped". */
  function tempBox(smoke) {
    var on = smoke.left > 0;
    return {
      slot: "temp", label: "Temporary", icon: on ? "grenade" : "", kind: on ? "temp" : "",
      name: on ? "Smoke Grenade" : "Empty", note: on ? TEMP_BUFFS.smoke.seconds + "s" : "",
      art: on ? tempArt("smoke") : "", filled: on, hand: false, extra: ""
    };
  }

  /* The armory piece worn in an armour slot, if any. */
  function armourGear(s, slot) {
    var m = s.merc || {}, eq = m.equipped || {}, gear = m.gear || [], i;
    var serial = eq[slot];
    if (!serial) return null;
    for (i = 0; i < gear.length; i++) {
      if (gear[i].serial !== serial) continue;
      var g = GEAR[gear[i].key];
      if (g && g.slot === "armor" && g.kind === slot) return { piece: gear[i], gear: g };
    }
    return null;
  }
  /* One compact box per set piece: its own picture and tier glow when worn, the
     bare slot name when not, so five boxes always say what the suit is. */
  function armourBox(s, slot) {
    var found = armourGear(s, slot), label = ARMOUR_LABEL[slot];
    if (!found && slot === "coat") return suitBox(s.player && s.player.equipped && s.player.equipped.armor);
    if (found) {
      var g = found.gear, tier = gearTier(g.tier);
      return {
        slot: slot, label: label, icon: "armory", kind: "gear", compact: true,
        name: g.name, note: "ARM " + (g.armor || 0),
        tier: tier.name, color: tier.color, rank: gearRank(g.tier),
        art: gearArtOf(found.piece.key), filled: true, hand: false, extra: ""
      };
    }
    return {
      slot: slot, label: label, icon: "armory", kind: "", compact: true,
      name: "Empty", note: "", art: "", filled: false, hand: false, extra: ""
    };
  }
  /* The suit is the one slot with two ways in: the commissioned coat the armory
     makes, or an armour item off a shelf. Both are armour of the same type, so
     they share the box - the paid-for coat first, because it is the better of
     the two, and the shop's suit only when no coat is worn. Six boxes, six
     pieces: suit, helmet, chest, gloves, boots, trousers. */
  function suitBox(id) {
    var it = ITEMS[id];
    if (!it || it.cat !== "armor") {
      return {
        slot: "coat", label: ARMOUR_LABEL.coat, icon: "armory", kind: "", compact: true,
        name: "Empty", note: "", art: "", filled: false, hand: false, extra: ""
      };
    }
    // Issue #29: a shop suit draws its own picture in the strip, exactly as a
    // commissioned coat draws its own, instead of falling back to a generic
    // glyph. A shop armour item is worn in the game's one armour slot, so the
    // suit slot is the only one it can reach; the other five hold armory pieces.
    return {
      slot: "coat", label: ARMOUR_LABEL.coat, icon: "armory", kind: "shop", compact: true,
      name: it.name, note: "ARM " + itemArmor(it), art: itemArtOf(id), filled: true,
      hand: false, extra: ""
    };
  }
  function armourOf(s) {
    var out = [], i;
    for (i = 0; i < ARMOUR_ORDER.length; i++) out.push(armourBox(s, ARMOUR_ORDER[i]));
    return out;
  }
  function armourEmpty(suitId) {
    var out = [], i;
    for (i = 0; i < ARMOUR_ORDER.length; i++) out.push({
      slot: ARMOUR_ORDER[i], label: ARMOUR_LABEL[ARMOUR_ORDER[i]], icon: "armory",
      kind: "", compact: true, name: "Empty", note: "", art: "",
      filled: false, hand: false, extra: ""
    });
    if (suitId && ITEMS[suitId] && ITEMS[suitId].cat === "armor") out[0] = suitBox(suitId);
    return out;
  }

  function boxesOf(s, smoke) {
    var out = [], i;
    for (i = 0; i < SLOT_ORDER.length; i++) out.push(laneBox(s, SLOT_ORDER[i]));
    out.push(tempBox(smoke));
    return out;
  }

  function fightPreview(s, targetId) {
    var p = s.player, rival = null, i;
    for (i = 0; i < (s.rivals || []).length; i++) {
      if (s.rivals[i].id === targetId) rival = s.rivals[i];
    }
    if (!rival) return null;

    var gb = gearBonus(s);
    var mine = ITEMS[p.equipped.weapon] || null;
    var handWeapon = mine && mine.cat === "weapon" ? laneWeapon(s, WEAPON_CLASS[mine.id] || "") : null;
    var worn = ITEMS[p.equipped.armor] || null;
    var theirs = ITEMS[rival.weapon] || null;
    var theirSuit = ITEMS[rival.armor] || null;
    var smokeLeft = Math.max(0, p.smoke || 0);
    var smokeQty = qtyOf(s, "smoke");
    function four(o) {
      return {
        strength: Math.round(o.strength), defense: Math.round(o.defense),
        speed: Math.round(o.speed), dexterity: Math.round(o.dexterity)
      };
    }
    // Nothing is applied until the grenade is actually thrown: a loaded slot is
    // just something you are carrying, and the cards show the numbers you walk
    // in with. The trade appears on the round the throw lands, not before.
    var buff = null;
    var me = four({
      strength: p.battle.strength * (1 + gb.strength),
      defense: p.battle.defense * (1 + gb.defense),
      speed: p.battle.speed * (1 + gb.speed) * buffFactor(buff, "me", "speed"),
      dexterity: p.battle.dexterity * (1 + gb.dexterity)
    });
    var them = four({
      strength: rival.stats.strength, defense: rival.stats.defense,
      speed: rival.stats.speed,
      dexterity: rival.stats.dexterity * buffFactor(buff, "them", "dexterity")
    });

    var reason = "", blockSide = "";
    var b = busy(s);
    if (b) { reason = b; blockSide = "me"; }
    else if (p.energy < ATTACK_ENERGY) {
      reason = "An attack costs " + ATTACK_ENERGY + " energy and you have " + Math.floor(p.energy) + ".";
      blockSide = "me";
    } else if (rival.status !== "ok") {
      reason = rival.name + (rival.status === "jail" ? " is in jail for another " : " is in hospital for another ") +
        Math.max(1, Math.ceil(((rival.until || 0) - Date.now()) / MIN)) + " minutes.";
      blockSide = "them";
    }

    var smoke = { qty: smokeQty, left: smokeLeft, active: smokeLeft > 0 };
    // A rival has one weapon, so only its own lane fills.
    var theirSlots = [], theirLane = WEAPON_CLASS[rival.weapon];
    for (i = 0; i < SLOT_ORDER.length; i++) {
      var on = theirLane === SLOT_ORDER[i] && !!theirs;
      theirSlots.push({
        slot: SLOT_ORDER[i], label: SLOT_LABEL[SLOT_ORDER[i]], icon: SLOT_ICON[SLOT_ORDER[i]],
        kind: on ? "shop" : "", name: on ? theirs.name : "Empty",
        note: on ? "ACC " + itemAccuracy(theirs) + " \u00b7 DMG " + itemDamage(theirs) : "not equipped",
        art: "", filled: on, hand: on, extra: ""
      });
    }
    // What they brought to throw at you is on the card before the first punch,
    // so a temp item is something to plan around instead of an ambush.
    var rivalTemp = rival.temp && TEMP_BUFFS[rival.temp] ? rival.temp : "";
    theirSlots.push({
      slot: "temp", label: "Temporary", icon: "", kind: rivalTemp ? "shop" : "",
      name: rivalTemp ? ITEMS[rivalTemp].name : "Empty",
      note: rivalTemp ? "carried" : "",
      art: rivalTemp ? tempArt(rivalTemp) : "",
      filled: !!rivalTemp, hand: false, extra: ""
    });

    return {
      cost: ATTACK_ENERGY,
      ready: !reason,
      reason: reason,
      blockSide: blockSide,
      odds: attackChance(s, rival),
      smoke: smoke,
      me: {
        name: p.name || "You", level: p.level,
        hp: Math.max(0, Math.round(p.life)), maxHp: maxLife(s),
        energy: Math.max(0, Math.round(p.energy)), maxEnergy: maxEnergy(s),
        power: me.strength + me.defense + me.speed + me.dexterity,
        weapon: mine ? mine.name : "Bare hands",
        // Issue #30: the card's damage is the lane's one weapon, read from the
        // same answer the box and the swing use - not the gun and the piece
        // added together.
        damage: handWeapon ? handWeapon.damage : (mine ? itemDamage(mine) : 0),
        armour: worn ? worn.name : "",
        armourValue: itemArmor(worn),
        stats: me,
        bonus: { strength: gb.strength, defense: gb.defense, speed: gb.speed, dexterity: gb.dexterity },
        effects: buffMarks(buff, "me"),
        effect: buff ? buff.label : "",
        slots: boxesOf(s, smoke),
        armourSlots: armourOf(s)
      },
      them: {
        id: rival.id, name: rival.name, level: rival.level,
        hp: rival.hp || 110, maxHp: rival.hp || 110,
        energy: 0, maxEnergy: 0,
        power: them.strength + them.defense + them.speed + them.dexterity,
        weapon: theirs ? theirs.name : "Bare hands",
        damage: theirs ? itemDamage(theirs) : 0,
        armour: theirSuit ? theirSuit.name : "",
        armourValue: itemArmor(theirSuit),
        style: (RIVAL_STYLES[rival.style] || RIVAL_STYLES.brawler).label,
        cash: rival.cash || 0, holds: rival.holds || 0,
        status: rival.status, until: rival.until || 0,
        stats: them,
        bonus: { strength: 0, defense: 0, speed: 0, dexterity: 0 },
        effects: buffMarks(buff, "them"),
        effect: buff ? buff.label : "",
        slots: theirSlots,
        armourSlots: armourEmpty(rival.armor)
      }
    };
  }
  /* === end solo attack preview === */


















  // Rent, food and the bills, per game day. A bigger name lives in a bigger
  // flat, so the bill follows the level rather than the wallet.
  function livingCost(s) {
    return LIVING_BASE + LIVING_PER_LEVEL * Math.max(1, s.player.level);
  }
  /* Torn prices bail at a hundred a minute per level, so an hour at level 10 is
     sixty thousand and the cell is a real bill. */
  function bailCost(s, now) {
    var mins = Math.ceil(Math.max(0, s.player.jailUntil - now) / MIN);
    return Math.max(100, mins * 100 * Math.max(1, s.player.level));
  }
  function netWorth(s) {
    var v = s.player.cash, inv = s.player.inventory.slice();
    if (s.player.travel && s.player.travel.bag) inv = inv.concat(s.player.travel.bag);
    for (var i = 0; i < inv.length; i++) {
      var it = ITEMS[inv[i].id];
      v += (it ? itemPrice(s, inv[i].id) : 0) * inv[i].qty;
    }
    v += RC.property.netWorthValue(s);
    // The bank is part of what you are worth: the current account, every locked
    // deposit read out to its maturity payout, and - with a minus sign - what
    // you still owe. Leaving the debt out let borrowing raise your own credit
    // limit, and counting a deposit at the interest accrued so far made locking
    // money look like a loss on the day it was locked.
    v += exchangeValue(s);
    v += bankWealthAtMaturity(s);
    return Math.round(v);
  }

  /* -------------------------------------------------------------------- bank
     Rift City Mutual, in the shape a real bank has: a current account, a
     four fixed-term deposits that lock money away for a set number of weeks
     at a daily rate, and borrowing against a credit score. A week is the
     city's unit of time, so rates are quoted per week and the annualised
     equivalent sits beside them in the UI.

     The rules that matter:
       - a transfer between players costs the sender 3% (minimum $25) on top;
       - loan instalments are direct-debited weekly: the bank account first,
         then the cash in your pocket;
       - a missed instalment adds a 3% penalty, costs 35 credit points and puts
         you in arrears, where the bank offsets 35% of your deposits each week
         until the debt is clear;
       - a deposit is locked for its whole term and pays out automatically at
         maturity; breaking one early costs 2% of the principal and the profit. */

  var WEEK = 7 * 24 * HOUR;
  var BANK_TRANSFER_FEE = 0.03;
  var BANK_TRANSFER_MIN = 25;
  var BANK_TERM_PENALTY = 0.02;
  var BANK_MIN_INVEST = 1000;
  // What the current account itself pays on the money parked in it. It is a
  // safe place to keep cash, not an investment: every fixed term on the rate
  // card pays more, and a loan always costs more than the account earns, so
  // the borrow-and-deposit round trip is a loss instead of free money.
  var BANK_ACCOUNT_DAILY = 0.0004;
  var BANK_CITY = ["Elias Voss", "Mona Reyes", "Pike Delaney", "Ada Kwan", "Rufus Hale", "Nell Okafor"];

  /* Four fixed terms, shortest to longest. The longer the lock, the better the
     weekly rate. Nothing here is bought, sold or repriced. */
  var BANK_PLANS = [
    {
      id: "bond4", name: "2-week Bond", short: "2-week bond", weekly: 0.0045, lock: 2,
      verb: "Lock up",
      blurb: "Short and sweet. Two weeks locked, then the principal and its profit paid back."
    },
    {
      id: "term", name: "4-week Term Deposit", short: "Term deposit", weekly: 0.007, lock: 4,
      verb: "Lock up",
      blurb: "The bank's standard term. Four weeks locked, paid in one go at the end."
    },
    {
      id: "bond16", name: "8-week City Bond", short: "City bond", weekly: 0.0095, lock: 8,
      verb: "Lock up",
      blurb: "Lending to the city itself. Eight weeks locked, compounding the whole way."
    },
    {
      id: "bond26", name: "13-week Long Bond", short: "Long bond", weekly: 0.012, lock: 13,
      verb: "Lock up",
      blurb: "A full quarter locked. Nothing comes out before the end."
    }
  ];

  function bankPlan(id) {
    for (var i = 0; i < BANK_PLANS.length; i++) if (BANK_PLANS[i].id === id) return BANK_PLANS[i];
    return null;
  }

  function bankInit(s) {
    var now = Date.now();
    s.bank = {
      accountNo: "RC-" + irnd(1000, 9999) + "-" + irnd(1000, 9999),
      balance: 0,        // current account
      positions: [],
      tx: [],
      contacts: [],
      lastAccrual: now,
      schema: 3
    };
    return s.bank;
  }

  // The auto-desk trades the wallet and nothing else: while it runs the bank is
  // shut in both directions, so every action that moves money through the
  // account refuses and the page draws its controls disabled.
  function bankBotOn(s) { return !!(s.exchange && s.exchange.bot && s.exchange.bot.on); }
  function bankMoveGate(s) {
    if (bankBotOn(s)) fail("The auto-desk is trading. Switch it off before you move money in or out of the bank.");
    // The bank is the only storage this city opens, so the lease's one vault
    // check stands at this door: while a lease runs, its tenant does not get
    // the vault. rentals.js owns the rule; nothing is decided here.
    var rent = RC.rentals;
    if (rent && typeof rent.canUseVault === "function" && !rent.canUseVault(s, s.player.id)) {
      fail("Your vault is locked while the lease runs: a tenant does not get the vault.");
    }
  }

  function bankOf(s) {
    if (!s.bank) return bankInit(s);
    var b = s.bank;
    bankMigrate(s, b);
    if (!b.positions) b.positions = [];
    if (!b.tx) b.tx = [];
    if (!b.contacts) b.contacts = [];
    if (typeof b.balance !== "number") b.balance = 0;
    if (!b.lastAccrual) b.lastAccrual = Date.now();
    if (!b.feeAt) b.feeAt = Date.now();
    if (!b.accountNo) b.accountNo = "RC-" + irnd(1000, 9999) + "-" + irnd(1000, 9999);
    return b;
  }

  // Saves from before the priced funds were dropped still hold units of the
  // City Gilt and the Rift Index: they are closed out at their last market
  // value, in cash, into the current account. Saves from before the savings
  // account was dropped still park a balance in `savings`: that moves into the
  // current account too. Both one-time, then the fields are gone for good.
  function bankMigrate(s, b) {
    if (!(b.schema >= 3)) {
      b.schema = 3;
      var refund = 0, closed = 0, keep = [];
      for (var i = 0; i < (b.positions || []).length; i++) {
        var pos = b.positions[i];
        if (bankPlan(pos.plan)) { keep.push(pos); continue; }
        var level = 100;
        if (b.market) level = pos.plan === "gilt" ? b.market.gilt : b.market.index;
        refund += Math.round((pos.units || 0) * (level || 100));
        closed++;
      }
      b.positions = keep;
      delete b.market;
      if (refund > 0) {
        b.balance = Math.round((b.balance + refund) * 100) / 100;
        bankTx(s, "in", "Old fund holdings closed", refund);
        logEvent(s, "money", closed + " old fund holding" + (closed === 1 ? "" : "s") +
          " closed at market value: " + fmt(refund) + " is back in your current account.");
      }
    }
    if (!(b.schema >= 4)) {
      b.schema = 4;
      var parked = b.savings || 0;
      delete b.savings;
      if (parked > 0) {
        b.balance = Math.round((b.balance + parked) * 100) / 100;
        bankTx(s, "in", "Savings account closed", parked);
        logEvent(s, "money", "The savings account is gone: " + fmt(parked) +
          " moved into your current account.");
      }
    }
  }

  // What a deposit is worth on the way through its term, and what it pays on
  // the day it matures. The rate is fixed, so both are arithmetic.
  // A deposit remembers the term it was sold at, so shortening the rate card
  // never rewrites a deal a player has already locked in.
  function bankTerm(pos, plan) {
    return pos.weeks || (plan ? plan.lock : 0);
  }

  function bankPositionValue(s, pos, now) {
    var plan = bankPlan(pos.plan);
    if (!plan) return 0;
    now = now || Date.now();
    var weeks = clamp((now - pos.openedAt) / WEEK, 0, bankTerm(pos, plan));
    return Math.round(pos.principal * Math.pow(1 + bankRate(s, plan), weeks));
  }

  /* M22: the TCI stock block adds 10% to the bank's rate while it is held. */
  function bankRate(s, plan) {
    var up = s && window.RC && RC.exchange && RC.exchange.bonus(s, "TCI") > 0 ? 0.10 : 0;
    return plan.weekly * (1 + up);
  }

  function bankPayout(pos, s) {
    var plan = bankPlan(pos.plan);
    if (!plan) return 0;
    return Math.round(pos.principal * Math.pow(1 + bankRate(s, plan), bankTerm(pos, plan)));
  }

  function bankInvested(s) {
    var b = bankOf(s), total = 0;
    for (var i = 0; i < b.positions.length; i++) total += bankPositionValue(s, b.positions[i]);
    return total;
  }

  // What the bank is worth once every locked term is read out to its last day:
  // the current account plus each deposit's payout, principal and return
  // together. Net worth reads it this way, so a player who locks money away is
  // not told they lost the interest they have not collected yet.
  function bankWealthAtMaturity(s) {
    var b = bankOf(s), total = b.balance;
    for (var i = 0; i < b.positions.length; i++) total += bankPayout(b.positions[i], s);
    return total;
  }

  function bankTx(s, kind, text, amount) {
    var b = bankOf(s);
    b.tx.unshift({ id: uid("tx"), t: Date.now(), kind: kind, text: text, amount: Math.round(amount || 0) });
    if (b.tx.length > 60) b.tx.length = 60;
  }

  // The current account pays BANK_ACCOUNT_DAILY (0.04% a day) on whatever is
  // sitting in it, compounded daily. Time offline counts, up to 120 days.
  function bankAccrue(s, now) {
    var b = bankOf(s);
    var last = b.lastAccrual || now;
    var dt = clamp(now - last, 0, 120 * 24 * HOUR);
    b.lastAccrual = now;
    if (dt > 0 && b.balance > 0) {
      b.balance = Math.round(b.balance * Math.pow(1 + BANK_ACCOUNT_DAILY, dt / (24 * HOUR)) * 100) / 100;
    }
  }

  function bankTake(s, pool, amount) {
    // Draws `amount` from the current account, then the cash in your pocket.
    var b = bankOf(s), left = Math.min(amount, Math.round(pool));
    var fromBalance = Math.min(b.balance, left);
    b.balance -= fromBalance;
    left -= fromBalance;
    if (left > 0) { s.player.cash -= left; left = 0; }
    b.balance = Math.round(b.balance * 100) / 100;
    s.player.cash = Math.round(s.player.cash);
    return amount;
  }

  function processBank(s) {
    var b = bankOf(s), now = Date.now(), p = s.player;
    bankAccrue(s, now);

    // A vault is not free. Whatever sits above the free line pays a small weekly
    // fee, which is what stops idle millions from resting there untouched.
    if (!b.feeAt) b.feeAt = now;
    var feeRounds = 0;
    while (b.feeAt + WEEK <= now && feeRounds < 26) {
      b.feeAt += WEEK;
      feeRounds++;
      var chargeable = Math.max(0, b.balance - VAULT_FEE_FREE);
      var fee = Math.round(chargeable * VAULT_FEE_WEEKLY);
      if (fee > 0) {
        b.balance = Math.round((b.balance - fee) * 100) / 100;
        bankTx(s, "out", "Vault fee", -fee);
        logEvent(s, "money", "Vault fee: " + fmt(fee) + " taken from your current account.");
      }
    }
    if (b.feeAt > now) b.feeAt = now;

    // A deposit that has reached its day pays itself back, whether or not the
    // player is looking: principal plus the fixed profit, into the account.
    var open = [];
    for (var j = 0; j < b.positions.length; j++) {
      var pos = b.positions[j], plan = bankPlan(pos.plan);
      if (!plan) continue;
      if (pos.maturesAt && pos.maturesAt <= now) {
        var payout = bankPayout(pos, s);
        b.balance = Math.round((b.balance + payout) * 100) / 100;
        bankTx(s, "good", plan.name + " matured", payout);
        logEvent(s, "good", plan.name + " matured: " + fmt(payout) + " paid into your account, " +
          fmt(payout - pos.principal) + " of it profit.");
      } else {
        open.push(pos);
      }
    }
    b.positions = open;
  }

  function bankPeople(s) {
    var out = [], seen = {};
    function add(n) {
      if (!n) return;
      var k = String(n).toLowerCase();
      if (k === String(s.player.name).toLowerCase() || seen[k]) return;
      seen[k] = 1;
      out.push(String(n));
    }
    for (var i = 0; i < BANK_CITY.length; i++) add(BANK_CITY[i]);
    for (var r = 0; r < s.rivals.length; r++) add(s.rivals[r].name);
    for (var h = 0; h < s.hof.length; h++) add(s.hof[h].name);
    for (var pr = 0; pr < s.prisoners.length; pr++) add(s.prisoners[pr].name);
    return out;
  }

  function bankRecipient(s, name) {
    var wanted = String(name || "").trim().toLowerCase();
    if (!wanted) return null;
    var people = bankPeople(s);
    for (var i = 0; i < people.length; i++) if (people[i].toLowerCase() === wanted) return people[i];
    return null;
  }

  function qtyOf(s, id) {
    for (var i = 0; i < s.player.inventory.length; i++) if (s.player.inventory[i].id === id) return s.player.inventory[i].qty;
    return 0;
  }

  /* -------------------------------------------------------------- mutations */
  function addItem(list, id, qty) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { list[i].qty += qty; return; }
    list.push({ id: id, qty: qty });
  }
  function takeItem(list, id, qty) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      list[i].qty -= qty;
      if (list[i].qty <= 0) list.splice(i, 1);
      return true;
    }
    return false;
  }
  function giveItem(s, id, qty) { addItem(s.player.inventory, id, qty || 1); }

  function logEvent(s, kind, text) {
    var at = RC.env.now();
    var ev = { id: uid("e"), kind: kind, text: text, at: at };
    s.events.unshift(ev);
    if (s.events.length > 120) s.events.length = 120;
    /* Ours: one log. The city's log is RC.events; this feed stays only because
       the stamps and the old screen read it, and every new line is written to
       both under the same time and text, so the fold in logOf never doubles. */
    if (RC.events && !(s.eventLog || []).some(function (r) { return r.at === at && r.text === text; })) {
      RC.events.append(s, kind, text, { at: at });
    }
    // Issue #34: the stamps are driven by the events the game actually wrote,
    // so a stamp can only land on something that happened. The subscriber is
    // optional and never breaks a real action.
    if (window.__riftEvent) { try { window.__riftEvent(ev); } catch (e) {} }
  }
  function addNews(s, headline, body) {
    s.news.unshift({ id: uid("n"), headline: headline, body: body, at: Date.now() });
    if (s.news.length > 12) s.news.length = 12;
  }

  function missionAdd(s, counter, n) {
    var m = MISSIONS[s.mission.idx];
    if (!m || m.counter !== counter) return;
    s.mission.progress += n || 1;
  }

  /* ------------------------------------------------------------- agents
     Four agents hold a board of six contracts. The board is fixed for a week,
     then the offers change. A contract pays cash and XP scaled by its
     difficulty and adds that difficulty's standing to the agent who gave it. */
  function agentOf(s, id) {
    if (!s.agents) s.agents = [];
    for (var i = 0; i < s.agents.length; i++) if (s.agents[i].id === id) return s.agents[i];
    return null;
  }
  function agentStanding(s, id) {
    var a = agentOf(s, id);
    return a ? (a.standing || 0) : 0;
  }
  function missionWeek(now) { return Math.floor((now || Date.now()) / MISSION_ROTATE); }
  function contractCount(s, key) {
    var p = s.player;
    if (key === "courses") return p.courses.length;
    if (key === "faction") return p.faction ? 1 : 0;
    return (p.stats && p.stats[key]) || 0;
  }
  function ensureOffers(s) {
    var week = missionWeek();
    if (s.missionOffers && s.missionOffers.week === week) return s.missionOffers;
    var list = [];
    for (var i = 0; i < MISSION_OFFERS; i++) {
      var agent = AGENTS[i % AGENTS.length];
      var diff = DIFFICULTY[i % DIFFICULTY.length];
      var base = MISSIONS[(week * MISSION_OFFERS + i * 3) % MISSIONS.length];
      list.push({
        id: "c" + week + "_" + i,
        agentId: agent.id, agentName: agent.name,
        diff: diff.id, diffName: diff.name,
        missionId: base.id, name: base.name, desc: base.desc,
        counter: base.counter, target: base.target,
        cash: Math.round(base.cash * diff.mult),
        xp: Math.round(base.xp * diff.mult),
        standing: diff.standing,
        // The easiest board is open to everybody; every other difficulty opens
        // at the standing number Torn prints for it.
        need: diff.id === "veryeasy" ? 0 : diff.standing,
        taken: false
      });
    }
    s.missionOffers = { week: week, list: list };
    return s.missionOffers;
  }
  function offerById(s, id) {
    var board = ensureOffers(s);
    for (var i = 0; i < board.list.length; i++) if (board.list[i].id === id) return board.list[i];
    return null;
  }

  function checkLevel(s) {
    var levelled = 0;
    while (s.player.xp >= xpForLevel(s.player.level)) {
      s.player.xp -= xpForLevel(s.player.level);
      s.player.level += 1;
      s.player.merits += 1;
      levelled++;
      if (s.player.level % 5 === 0) pointsAdd(s, 1, "level " + s.player.level);
    }
    if (levelled) {
      s.player.life = Math.min(maxLife(s), s.player.life + levelled * 12);
      logEvent(s, "good", "You reached level " + s.player.level + ". One merit to spend.");
      addNews(s, "Local name climbs to level " + s.player.level, s.player.name + " was seen leaving a gym at an hour no honest person keeps. The city has started to notice.");
    }
    return levelled;
  }

  function checkAwards(s) {
    var p = s.player, earned = 0;
    function has(id) { return p.awards.indexOf(id) !== -1; }
    function give(id) { p.awards.push(id); p.merits += 1; earned++; 
      logEvent(s, "good", "Award unlocked: " + AWARDS.filter(function (a) { return a.id === id; })[0].name + " (+1 merit)"); }
    if (!has("blooded") && p.stats.won >= 1) give("blooded");
    if (!has("thief") && p.stats.crimeWins >= 10) give("thief");
    if (!has("iron") && p.stats.trains >= 50) give("iron");
    if (!has("earner") && p.stats.work >= 25) give("earner");
    if (!has("jailbird") && p.stats.jailed >= 1) give("jailbird");
    if (!has("medic") && p.stats.meds >= 20) give("medic");
    if (!has("bust") && p.stats.busts >= 10) give("bust");
    if (!has("mugger") && p.stats.mugs >= 15) give("mugger");
    if (!has("traveller") && p.stats.travelled >= 10) give("traveller");
    if (!has("trader") && p.stats.sold >= 100) give("trader");
    if (!has("student") && p.courses.length >= 5) give("student");
    if (!has("rich") && p.cash >= 1000000) give("rich");
    if (!has("tough") && p.stats.won >= 100) give("tough");
    if (!has("level") && p.level >= 10) give("level");
    if (!has("veteran") && p.level >= 20) give("veteran");
    if (!has("bare") && p.stats.bare >= 250) give("bare");
    return earned;
  }

  /* ------------------------------------------------------------------- clock */
  function tick(s) {
    var now = Date.now();
    if (!s.lastTick) s.lastTick = now;
    var dt = clamp(now - s.lastTick, 0, 12 * HOUR);
    s.lastTick = now;
    // The tape may have a week to catch up, in slices: the rest of the clock
    // runs once it has, so a panel never reads a price from before the week.
    var walked = exchangeTick(s, now);
    if (walked && walked.then) return walked.then(function () { return tickRest(s, dt, now); });
    return tickRest(s, dt, now);
  }

  function tickRest(s, dt, now) {
    driftMarket(s, dt);
    restockShops(s, now);
    restockDests(s, now);
    processListings(s);
    processBank(s);
    // M3: core/clock.js runs the phases and the bars, at the end of this
    // function. M15: the house upkeep belongs to systems/property.js. The tick only hands
    // the clock over; the module decides the day, the price and the debt.
    RC.property.chargeUpkeep(s, dt, now);
    var p = s.player;

    // Living costs: rent, food and the utilities the city never stops billing.
    // Charged once a game day, out of the current account first and then the
    // pocket - which is where a landlord would look.
    // County jail covers room and board: the bill pauses for as long as the
    // player is inside, and the part-day already banked is kept rather than
    // wiped, so a short stretch does not erase a week of rent. A tick that
    // crosses the release time counts only the part after it.
    var costMs = dt;
    if (p.jailUntil > now) costMs = 0;
    else if (p.jailUntil > now - dt) costMs = now - p.jailUntil;
    p.costAcc = (p.costAcc || 0) + costMs;
    var costDays = 0;
    // Nothing is collected while the player is locked up, even a day they
    // had already banked before the arrest.
    if (!(p.jailUntil > now)) {
      while (p.costAcc >= 24 * HOUR && costDays < 8) { p.costAcc -= 24 * HOUR; costDays++; }
    }
    if (s.contract) s.contract.progress = contractCount(s, s.contract.counter) - s.contract.base;
    if (costDays > 0) {
      for (var at in p.addiction) {
        if (Object.prototype.hasOwnProperty.call(p.addiction, at)) {
          p.addiction[at] = Math.max(0, (p.addiction[at] || 0) - costDays);
        }
      }
      var bill = livingCost(s) * costDays;
      var pool = p.cash + bankOf(s).balance;
      var paid = Math.min(bill, Math.round(pool));
      if (paid > 0) {
        bankTake(s, pool, paid);
        logEvent(s, "money", "Cost of living: " + fmt(paid) + " for rent, food and utilities.");
      }
    }

    // hospital
    if (p.hospitalUntil && p.hospitalUntil <= now) {
      p.hospitalUntil = 0;
      p.life = maxLife(s);
      logEvent(s, "good", "Discharged from St. Agnes. Patched up and free to move.");
    }
    // jail
    if (p.jailUntil && p.jailUntil <= now) {
      p.jailUntil = 0;
      logEvent(s, "good", "Released from county jail. Keep your head down.");
    }
    if (p.bustUntil && p.bustUntil <= now) p.bustUntil = 0;

    // education: M14 hands the finish to the module that owns the tree.
    if (p.education && p.education.endsAt <= now) {
      var modCourse = RC.education ? RC.education.courseById(p.education.id) : null;
      if (modCourse) {
        RC.education.graduate(s, now);
        logEvent(s, "good", "Course complete: " + modCourse.name + ".");
        missionAdd(s, "courses", 1);
        addNews(s, "Night school pays off", "A local graduate of " + modCourse.name + " now knows things nobody taught them on the street.");
      } else {
        // A save from before the module's table: keep its id and finish it.
        if (p.courses.indexOf(p.education.id) === -1) p.courses.push(p.education.id);
        p.education = null;
        logEvent(s, "good", "Course complete: unknown.");
        missionAdd(s, "courses", 1);
        addNews(s, "Night school pays off", "A local graduate of an unnamed course now knows things nobody taught them on the street.");
      }
    }

    // travel
    if (p.travel && p.travel.endsAt && p.travel.endsAt <= now) {
      var dest = null;
      for (var d = 0; d < DESTS.length; d++) if (DESTS[d].id === p.travel.dest) dest = DESTS[d];
      if (p.travel.phase === "outbound") {
        p.travel.phase = "abroad";
        p.travel.endsAt = 0;
        logEvent(s, "info", "You landed in " + (dest ? dest.name : "somewhere") + ".");
        p.stats.travelled += 1;
        missionAdd(s, "travelled", 1);
      } else if (p.travel.phase === "inbound") {
        var bag = p.travel.bag || [];
        for (var b = 0; b < bag.length; b++) addItem(p.inventory, bag[b].id, bag[b].qty);
        p.travel = null;
        pointsAdd(s, 2, "return flight");
        logEvent(s, "info", "You landed back in Rift City. Your bag was stowed. Two points for the trip.");
      }
    }

    /* M3: the clock runs its phases here, after the shim's own daily work, so
       a module phase never finds a finish the shim's block has already
       logged and cleared. M17: the job day is one of those phases, so the
       shim hands the clock over instead of counting job points of its own. */
    s.lastTick = now - dt;
    RC.clock.tick(s, now);

    // The UI prices a course's progress bar from this number, so the reduction
    // the server actually applied and the one the bar draws can never differ.
    p.eduCut = Math.round(RC.education.reductionFor(s) * 10000) / 10000;

    checkLevel(s);
    checkAwards(s);
    topUpCity(s);
    clampTimers(s);
    return s;
  }

  // A few minutes of hospital time do not need sub-second precision in the UI.
  function clampTimers(s) {
    var p = s.player;
    p.energy = Math.round(p.energy * 100) / 100;
    p.nerve = Math.round(p.nerve * 100) / 100;
    p.life = Math.round(p.life * 10) / 10;
    p.happiness = Math.round(p.happiness * 10) / 10;
  }

  function fmt(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  /* M8: systems/combat.js owns the hospital curve - two hundred points is an
     hour's rest and twenty thousand is the full ten. The name stays here so
     every screen and every test reads the same edge. */
  /* A doctor will stitch you up once and then wants no more of you for a while,
     so a stack of kits cannot cut a ten hour stay to nothing in one screen.
     M6: systems/items.js owns the clock - 10, 15, 20 and 30 minutes a kit and a
     6 hour ceiling, Torn's own figures. */
  var MED_COOLDOWN_MAX = RC.items.MED_COOLDOWN_MAX * MIN;
  function hospitalMs(taken) { return RC.combat.hospitalMs(taken); }
  function hospitalText(ms) {
    var mins = Math.max(1, Math.round((ms || 0) / MIN));
    var hours = Math.floor(mins / 60), rest = mins % 60;
    return hours ? hours + "h" + (rest ? " " + rest + "m" : "") : rest + "m";
  }

  /* -------------------------------------------------------------- city fabric */
  function makeRival(s, i) {
    if (RC.online) return null;
    var lvl = clamp(s.player.level + irnd(-2, 2), 1, 99);
    // Scale to what the player can actually fight: same weight class, some
    // easier, some harder. A fresh character should win roughly half.
    var mine = Math.max(40, battleTotal(s));
    var pool = mine * rnd(0.78, 1.05);
    var weights = [rnd(0.8, 1.2), rnd(0.8, 1.2), rnd(0.8, 1.2), rnd(0.8, 1.2)];
    var sum = weights[0] + weights[1] + weights[2] + weights[3];
    // Nobody on the street starts with an AK: hardware tracks what the
    // player is carrying, so fights stay a contest instead of a formality.
    var mineDmg = itemDamage(ITEMS[s.player.equipped.weapon]) || 5;
    var weapons = Object.keys(ITEMS).filter(function (k) {
      var it = ITEMS[k];
      return it.cat === "weapon" && itemDamage(it) <= mineDmg * 1.15 && itemDamage(it) >= mineDmg * 0.45;
    });
    if (!weapons.length) weapons = ["knife"];
    // Issue #23: a rival may never draw the player's own name. The bank refuses
    // a transfer to yourself by name, so a collision made one transfer test fail
    // at random; the name is drawn again until it is somebody else.
    var rivalName = npcName();
    for (var guard = 0; guard < 12 &&
      rivalName.toLowerCase() === String(s.player.name).toLowerCase(); guard++) {
      rivalName = npcName();
    }
    return {
      id: "r" + i + "_" + Math.random().toString(36).slice(2, 6),
      name: rivalName,
      level: lvl,
      stats: {
        strength: Math.max(1, Math.round((pool * weights[0]) / sum)),
        defense: Math.max(1, Math.round((pool * weights[1]) / sum)),
        speed: Math.max(1, Math.round((pool * weights[2]) / sum)),
        dexterity: Math.max(1, Math.round((pool * weights[3]) / sum))
      },
      hp: Math.round(lifeBase(lvl, pool)),
      cash: irnd(150, 900) * Math.max(1, lvl),
      holds: 0,
      weapon: pick(weapons),
      // Nobody in the street wears a suit any more: the shop shelves are
      // weapons and supplies, and the armory's pieces are the player's alone.
      armor: "",
      style: rivalStyle(),
      // Some of them bring a temp item of their own. It comes off the same table
      // the player's items use, so a new temp item is something they can throw
      // too instead of a second list to keep in step.
      temp: Math.random() < 0.45 ? pick(Object.keys(TEMP_BUFFS)) : "",
      status: Math.random() < 0.08 ? "jail" : "ok",
      until: Date.now() + irnd(1, 9) * MIN
    };
  }

  /* St. Agnes always has somebody in a bed. Two of the city's faces start the
     day laid up, so the ward is something to walk into and test against rather
     than an empty list waiting on a lucky fight. */
  function seedWard(s, want) {
    if (RC.online) return;
    if (!s.rivals) return;
    var now = Date.now(), have = 0, i, r;
    for (i = 0; i < s.rivals.length; i++) {
      if (s.rivals[i] && s.rivals[i].status === "hospital" && s.rivals[i].until > now) have++;
    }
    if (have >= want) return;
    // One admittance round an hour at most: a revive has to visibly empty a bed
    // rather than have somebody carried straight back in on the next read.
    var p = s.player || (s.player = {});
    if ((p.wardSeedAt || 0) + HOUR > now) return;
    for (i = 0; i < s.rivals.length && have < want; i++) {
      r = s.rivals[i];
      if (!r || r.status !== "ok" || r.holds > 0) continue;
      // Anybody you patched up yourself stays on the street for the day; the
      // ward takes somebody else instead.
      if ((r.revivedAt || 0) + 24 * HOUR > now) continue;
      r.status = "hospital";
      r.since = now;
      r.until = now + irnd(1, 6) * HOUR;
      have++;
    }
    p.wardSeedAt = now;
  }

  function refreshRivals(s) {
    // Online the city makes no faces: every actor is a real player.
    if (RC.online) { s.rivals = s.rivals || []; return s.rivals; }
    // Somebody still carrying money they took off you stays on the street
    // until it is won back, so losing a fight is never a one-way loss and
    // pressing New targets cannot make your cash vanish.
    var now = Date.now(), kept = [], laid = 0;
    var old = s.rivals || [];
    for (var k = 0; k < old.length; k++) {
      var r = old[k];
      if (!r) continue;
      if (r.status !== "ok" && (r.until || 0) <= now) { r.status = "ok"; r.until = 0; }
      // A target in a bed is still a person: they keep their name, their cash
      // and any of your money they are sitting on, and come back when the timer
      // runs down. The ward is capped though, because a whole hospital's worth
      // of patients would leave nothing to hit; past that they are replaced.
      if (r.status !== "ok") {
        if (!(r.holds > 0) && laid >= 3) continue;
        laid++;
      }
      kept.push(r);
    }
    s.rivals = kept.slice(0, 6);
    for (var i = s.rivals.length; i < 6; i++) s.rivals.push(makeRival(s, i));
    return s.rivals;
  }

  function makePrisoner() {
    if (RC.online) return null;
    var lvl = irnd(1, 18), now = Date.now();
    return {
      id: uid("p"),
      name: npcName(),
      level: lvl,
      reward: irnd(4, 30) * 100 + lvl * 250,
      since: now,
      until: now + irnd(120, 1440) * MIN
    };
  }

  function refreshPrisoners(s) {
    if (RC.online) { s.prisoners = s.prisoners || []; return s.prisoners; }
    s.prisoners = [];
    for (var i = 0; i < 4; i++) s.prisoners.push(makePrisoner());
    return s.prisoners;
  }

  // How long an asking price takes to find a buyer: at market it is minutes,
  // double the going rate it is most of the day.
  function listingFillDelay(s, l) {
    var live = Math.max(1, itemPrice(s, l.itemId));
    var ratio = l.unitPrice / live;
    if (ratio > 2.2) return 12 * HOUR;
    return clamp(7 * Math.pow(ratio, 6), 2, 12 * 60) * MIN * rnd(0.7, 1.4);
  }

  /* Buyers actually turn up now. They work the shelf cheapest-first, so an
     undercutting ask clears and a greedy one waits; big lots fill in tranches
     rather than vanishing all at once. Runs on every tick, so your listings
     sell while you are away. */
  function processListings(s) {
    if (!s.listings) s.listings = [];
    var now = Date.now(), sold = 0;
    for (var i = 0; i < s.listings.length; i++) {
      if (!(s.listings[i].sellsAt > 0)) s.listings[i].sellsAt = now + listingFillDelay(s, s.listings[i]);
    }
    var due = s.listings.filter(function (l) { return now >= l.sellsAt; });
    due.sort(function (a, b) { return a.unitPrice - b.unitPrice || (a.at || 0) - (b.at || 0); });
    // Every listing that is due has already waited its own price-dependent time,
    // so each one may fill. The old six-a-tick cap let a stream of cheap asks
    // starve an expensive but fair listing forever.
    for (var j = 0; j < due.length && sold < 25; j++) {
      var l = due[j], idx = s.listings.indexOf(l);
      if (idx < 0 || !ITEMS[l.itemId]) continue;
      var live = Math.max(1, itemPrice(s, l.itemId));
      if (l.unitPrice > live * 2.2) { l.sellsAt = now + 6 * HOUR; continue; }
      var chunk = l.qty > 8 ? irnd(3, 8) : l.qty;
      var gross = chunk * l.unitPrice;
      if (l.mine) {
        var fee = Math.round(gross * MARKET_FEE);
        s.player.cash += gross - fee;
        logEvent(s, "money", "Sold " + chunk + "x " + ITEMS[l.itemId].name + " at " + fmt(l.unitPrice) + " each for " + fmt(gross) + ", less " + fmt(fee) + " market fee (" + (MARKET_FEE * 100) + "%).");
      }
      trade(s, l.itemId, 1, chunk, l.mine ? 1 : 0.3);
      l.qty -= chunk;
      sold++;
      if (l.qty <= 0) s.listings.splice(idx, 1);
      else l.sellsAt = now + listingFillDelay(s, l);
    }
  }

  function seedListings(s, affectMarket) {
    if (RC.online) return;
    var pool = ["knife", "bat", "sfak", "beer", "weed", "edrink", "pistol", "fak", "jacket", "vest"];
    for (var i = 0; i < 7; i++) {
      var id = pick(pool);
      var qty = irnd(1, 4);
      var born = Date.now() - irnd(1, 300) * MIN;
      var listing = {
        listingId: uid("l"),
        sellerId: "npc_" + uid("n"),
        itemId: id,
        qty: qty,
        unitPrice: Math.max(1, Math.round(itemPrice(s, id) * rnd(0.88, 1.14))),
        sellerName: npcName(),
        mine: false,
        at: born, createdAt: born
      };
      listing.sellsAt = Date.now() + listingFillDelay(s, listing);
      s.listings.push(listing);
      // Another seller's stock is supply, exactly like a player's listing,
      // except for the shelf a brand-new player walks up to, which is simply
      // the state of the world and must not start off the prices at a discount.
      if (affectMarket) trade(s, id, -1, qty, 0.35);
    }
  }

  function topUpCity(s) {
    // Online the city adds nobody: no rival, no prisoner, no seller and no hall
    // of fame full of invented names. The rest of the tick is unchanged.
    if (RC.online) { if (!s.listings) s.listings = []; return s; }
    if ((s.targetsAt || 0) < Date.now()) {
      refreshRivals(s);
      s.targetsAt = Date.now() + 2 * MIN;
    }
    /* A sentence that has run out is a released prisoner, so the name comes off
       the jail list on the next tick and a new face takes the cell. Nothing that
       has walked out ever waits on that screen to be bailed. */
    var jailNow = Date.now();
    if (s.prisoners) {
      var stillInside = [];
      for (var pi = 0; pi < s.prisoners.length; pi++) {
        if (s.prisoners[pi] && s.prisoners[pi].until > jailNow) stillInside.push(s.prisoners[pi]);
      }
      while (stillInside.length < 4) stillInside.push(makePrisoner());
      s.prisoners = stillInside;
    }
    if ((s.prisonersAt || 0) < jailNow) {
      s.prisoners = s.prisoners && s.prisoners.length ? s.prisoners : refreshPrisoners(s);
      if (s.prisoners.length < 3) refreshPrisoners(s);
      s.prisonersAt = jailNow + 5 * MIN;
    }
    if (!s.listings) s.listings = [];
    var live = s.listings.filter(function (l) { return l.mine || l.at > Date.now() - 6 * HOUR; });
    s.listings = live;
    var shelf = live.filter(function (l) { return !l.mine; }).length;
    if (shelf < 6) seedListings(s, shelf > 0);
    if (!s.hof || !s.hof.length) {
      s.hof = HOF_NAMES.map(function (n, i) {
        return { name: n, level: 30 - i * 2, power: Math.round(260000 / (i + 1) + 900), cash: (i + 1) * 240000 };
      });
    }
    if (!s.news) s.news = [];
    if (!s.events) s.events = [];
    if (!s.market) s.market = {};
  }

  /* ------------------------------------------------------------------ skills
     Four things a player gets good at by doing them rather than buying them:
     pulling somebody back off the floor, watching a mark, catching a crook and
     building something with their hands. They are counts, not items and not a
     shelf, and no page shows them - the only way in is awardSkill. */
  var SKILLS = [
    { id: "revive", name: "Revive" },
    { id: "crime", name: "Crime" },
    { id: "spy", name: "Spy" },
    { id: "bust", name: "Bust" },
    { id: "craft", name: "Craft" }
  ];

  /* Every player carries all four counters, at nothing, whether or not the
     save they loaded ever heard of them. */
  function skillsOf(s) {
    var p = s && s.player;
    if (!p) return {};
    if (!p.skills || typeof p.skills !== "object") p.skills = {};
    for (var i = 0; i < SKILLS.length; i++) {
      var cur = p.skills[SKILLS[i].id];
      if (typeof cur !== "number" || !isFinite(cur) || cur < 0) p.skills[SKILLS[i].id] = 0;
    }
    return p.skills;
  }

  /* A point is earned, never spent back: this returns the new total, or null
     when the name is not one of the four. */
  function awardSkill(s, id, n) {
    var known = false;
    for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) known = true;
    if (!known) return null;
    var pts = skillsOf(s);
    var add = n === undefined ? 1 : Math.floor(Number(n));
    if (!isFinite(add) || add < 0) add = 0;
    pts[id] += add;
    return pts[id];
  }

  /* Bust is the one skill play has reached. A crime you get away with is one
     point; a crime that goes wrong costs a fifth of them, so the level can fall
     as well as rise. It stops at thirty levels. Busting somebody out of jail
     pays a bounty and changes none of this: only crimes move the count. */
  /* The bust skill is earned the hard way: one point for every job you get away
     with, a fifth of the points gone when a job goes wrong, and each level
     costing more than the one before it. */
  var BUST_SKILL = {
    max: 30,             // levels, and nothing goes past them
    base: 45,            // odds the moment somebody is locked up
    ceiling: 75,         // the odds on the way out, and gear never passes it
    nerveCost: 5,        // what an attempt costs, in nerve (Torn)
    minutesPerLevel: 48, // a longer sentence needs a better thief
    levelCost: 10,       // points for a level in the first stretch
    stepEvery: 5         // every five levels, a level costs this much more again
  };

  // Ten points a level to start; every five levels after that, ten more.
  function bustCost(level) {
    return BUST_SKILL.levelCost * (1 + Math.floor((Math.max(1, level) - 1) / BUST_SKILL.stepEvery));
  }
  // Points banked in total once a level is earned.
  function bustTotal(level) {
    var total = 0;
    for (var i = 1; i <= level; i++) total += bustCost(i);
    return total;
  }
  var BUST_MAX_POINTS = bustTotal(BUST_SKILL.max);

  function bustPoints(s) { return Math.min(BUST_MAX_POINTS, Math.floor(skillsOf(s).bust) || 0); }
  function bustLevel(s) {
    var pts = bustPoints(s), level = 0;
    while (level < BUST_SKILL.max && pts >= bustTotal(level + 1)) level += 1;
    return level;
  }
  // Points still missing for the next level; zero when the skill is maxed.
  function bustNext(s) {
    var level = bustLevel(s);
    return level >= BUST_SKILL.max ? 0 : bustTotal(level + 1) - bustPoints(s);
  }
  /* A job pays the bust points its risk is worth, and nothing ever takes them
     back: the skill only climbs. */
  function bustEarn(s, crime) {
    var pts = skillsOf(s), before = bustLevel(s);
    var pay = Math.max(1, crime && crime.bust ? crime.bust : 1);
    pts.bust = Math.min(BUST_MAX_POINTS, bustPoints(s) + pay);
    return { points: pts.bust, level: bustLevel(s), up: bustLevel(s) > before, pay: pay };
  }
  /* Items and courses that make a good thief will put their points in here. */
  function bustBonus() { return 0; }
  /* How much of the sentence is already served. A prisoner with no start time
     is treated as halfway through, which is the sixty percent the odds used to
     sit at. */
  function bustServed(prisoner, now) {
    var until = prisoner && prisoner.until ? prisoner.until : 0;
    var since = prisoner && prisoner.since ? prisoner.since : 0;
    var total = until - since;
    if (!(total > 0)) return 0.5;
    return clamp(1 - Math.max(0, until - now) / total, 0, 1);
  }
  /* The clock does most of the work: fresh out of the arrest is the worst time
     to try and the last hour the best, sliding from the base to the ceiling.
     Gear and courses add on top but never lift it past seventy-five. */
  function bustChance(s, prisoner, now) {
    var served = prisoner ? bustServed(prisoner, now) : 0.5;
    var chance = BUST_SKILL.base + (BUST_SKILL.ceiling - BUST_SKILL.base) * served + bustBonus(s);
    return Math.round(clamp(chance, BUST_SKILL.base, BUST_SKILL.ceiling));
  }
  /* The longer somebody is still inside, the better a thief has to be: three
     quarters of an hour of sentence per level, so the longest stretch in the
     game wants the whole thirty. */
  function bustNeed(prisoner, now) {
    var left = Math.max(0, (prisoner && prisoner.until ? prisoner.until : 0) - now);
    return clamp(Math.ceil(Math.ceil(left / MIN) / BUST_SKILL.minutesPerLevel), 1, BUST_SKILL.max);
  }
  /* Bail is the safe way out, and it is priced the way the clock runs: cash a
     minute on the same two frames as the sentence. Two hours on the clock is
     a hundred and fifty grand, a full day is one and a half million, and the
     price slides dollar for dollar with every minute still to serve, so the
     number on the button and the timer under the name come down together. */
  var BAIL_CHEAP = 150000, BAIL_DEAR = 1500000;
  var BAIL_SHORTEST = 2 * 60, BAIL_LONGEST = 24 * 60;
  function bailFor(prisoner, now) {
    var until = prisoner && prisoner.until ? prisoner.until : 0;
    var minutes = Math.max(0, (until - now) / MIN);
    var inFrame = clamp(minutes, BAIL_SHORTEST, BAIL_LONGEST);
    var share = (inFrame - BAIL_SHORTEST) / (BAIL_LONGEST - BAIL_SHORTEST);
    return Math.round(BAIL_CHEAP + (BAIL_DEAR - BAIL_CHEAP) * share);
  }

  /* Level, the points it costs, the points banked at it, and the longest
     sentence it can spring. */
  function bustTable() {
    var rows = [];
    for (var i = 1; i <= BUST_SKILL.max; i++) {
      rows.push({ level: i, cost: bustCost(i), points: bustTotal(i), minutes: i * BUST_SKILL.minutesPerLevel });
    }
    return rows;
  }
  function bustProgress(s) {
    var level = bustLevel(s), pts = bustPoints(s);
    var into = level >= BUST_SKILL.max ? pts : pts - bustTotal(level);
    var cap = level >= BUST_SKILL.max ? BUST_MAX_POINTS : bustCost(level + 1);
    return "level " + level + " · " + into + "/" + cap + " points";
  }

  /* ---------------------------------------------------------------- revive
     The medic's half of the same idea. Anybody in a bed can be pulled back out
     of it, and the odds are two things multiplied together: how much of their
     stay is already behind them (the shorter the timer, the closer they are to
     walking out anyway) and how good the player is with their hands. It stops at
     thirty levels and no roll ever beats seventy percent. */
  var REVIVE_SKILL = {
    max: 30,             // levels, and nothing goes past them
    base: 20,            // odds with no skill and a full stay still to serve
    ceiling: 70,         // the best any revive can ever be
    levelBonus: 30,      // what the whole thirty levels add on top of the base
    timeBonus: 20,       // what an empty timer adds on top of that
    stay: 600,           // minutes of stay that count as a full ten hours
    pointsPerRevive: 1,  // one success, one point
    levelCost: 3,        // points for a level in the first stretch
    stepEvery: 5,        // every five levels, a level costs this much more again
    energy: 50,          // what laying hands on somebody costs, win or lose
    cooldown: 5 * MIN    // and what a failure shuts the ward for
  };

  // Three points a level to start; every five levels after that, three more.
  // A life brought back is worth a great deal, so the ladder is long: the last
  // five levels cost eighteen revives apiece.
  function reviveCost(level) {
    return REVIVE_SKILL.levelCost * (1 + Math.floor((Math.max(1, level) - 1) / REVIVE_SKILL.stepEvery));
  }
  // Points banked in total once a level is earned.
  function reviveTotal(level) {
    var total = 0;
    for (var i = 1; i <= level; i++) total += reviveCost(i);
    return total;
  }
  var REVIVE_MAX_POINTS = reviveTotal(REVIVE_SKILL.max);

  function revivePoints(s) {
    return Math.min(REVIVE_MAX_POINTS, Math.floor(skillsOf(s).revive) || 0);
  }
  function reviveLevel(s) {
    var pts = revivePoints(s), level = 0;
    while (level < REVIVE_SKILL.max && pts >= reviveTotal(level + 1)) level += 1;
    return level;
  }
  // Points still missing for the next level; zero when the skill is maxed.
  function reviveNext(s) {
    var level = reviveLevel(s);
    return level >= REVIVE_SKILL.max ? 0 : reviveTotal(level + 1) - revivePoints(s);
  }
  /* A success pays points and nothing ever takes them back: a failed revive is
     free, which is the whole point of trying on somebody already down. */
  function reviveEarn(s) {
    var pts = skillsOf(s), before = reviveLevel(s);
    pts.revive = Math.min(REVIVE_MAX_POINTS, revivePoints(s) + REVIVE_SKILL.pointsPerRevive);
    return { points: pts.revive, level: reviveLevel(s), up: reviveLevel(s) > before };
  }
  /* Ten hours of bed is the long end of a stay and worth nothing; a patient due
     out in minutes is nearly on their feet and worth the whole time bonus. */
  var REVIVE_PENALTY = 8;                 // points off for each revive of the same body
  var REVIVE_PENALTY_WINDOW = 24 * HOUR;

  /* Picking the same body off the floor over and over used to be free odds, so
     every revive of one person inside a day takes eight points off the next
     attempt on them. The record goes stale on its own after the window. */
  function revivePenalty(s, targetId, now) {
    if (!s.player.revivesOn) s.player.revivesOn = {};
    var rec = s.player.revivesOn[targetId];
    if (!rec || now - rec.at > REVIVE_PENALTY_WINDOW) return 0;
    return Math.min(100, rec.n * REVIVE_PENALTY);
  }
  function reviveChance(s, patient, now) {
    var level = reviveLevel(s);
    var left = Math.max(0, ((patient && patient.until) || 0) - now) / MIN;
    var clock = REVIVE_SKILL.timeBonus * (1 - clamp(left / REVIVE_SKILL.stay, 0, 1));
    var chance = REVIVE_SKILL.base + REVIVE_SKILL.levelBonus * (level / REVIVE_SKILL.max) + clock +
      bonus(s, "revive") * 100 - revivePenalty(s, patient && patient.id, now);
    return Math.round(clamp(chance, REVIVE_SKILL.base, REVIVE_SKILL.ceiling));
  }
  /* Level, what it costs on its own, the points banked at it, and the best odds
     that level can reach. */
  function reviveTable() {
    var rows = [];
    for (var i = 0; i <= REVIVE_SKILL.max; i++) {
      rows.push({
        level: i,
        cost: i >= REVIVE_SKILL.max ? 0 : reviveCost(i + 1),
        points: reviveTotal(i),
        chance: Math.round(REVIVE_SKILL.base + REVIVE_SKILL.levelBonus * (i / REVIVE_SKILL.max))
      });
    }
    return rows;
  }

  /* --------------------------------------------------------------- new player */
  function newGame() {
    var now = Date.now();
    var s = {
      player: {
        id: RC.save.newId(),
        name: "",
        level: 1,
        xp: 0,
        cash: 2500,
        energy: 100,
        nerve: 20,
        happiness: 500,
        life: 112,
        battle: { strength: 10, defense: 10, speed: 10, dexterity: 10 },
        equipped: { weapon: "knife", armor: null },
        inventory: [{ id: "knife", qty: 1 }, { id: "sfak", qty: 1 }],
        job: null,
        work: { manual: 0, intelligence: 0, endurance: 0 },
        education: null,
        courses: [],
        eduPerk: 0,
        owned: [{ propertyId: "shack", upgrades: [], upkeepOwed: 0, since: now }],
        residence: "shack",
        property: "shack",
        ownedProperty: "shack",
        upkeepDay: 0,
        faction: null,
        respect: 0,
        chain: 0,
        chainUntil: 0,
        travel: null,
        jailUntil: 0,
        hospitalUntil: 0,
        smoke: 0,
        bustUntil: 0,
        reviveUntil: 0,
        merits: 1,
        points: 0,
        credits: 0,
        crimeXp: 0,
        donator: false,
        consumeAt: {},
        addiction: {},
        equipSlots: { primary: null, secondary: null, melee: null, temporary: null, helmet: null, chest: null, hands: null, legs: null, feet: null },
        meritSpent: {},
        skills: { revive: 0, spy: 0, bust: 0, craft: 0 },
        awards: [],
        stats: { attacks: 0, won: 0, lost: 0, crimes: 0, crimeWins: 0, mugs: 0, busts: 0, trains: 0, work: 0, jailed: 0, meds: 0, travelled: 0, sold: 0 }
      },
      mission: { idx: 0, progress: 0 },
      rivals: [],
      prisoners: [],
      listings: [],
      events: [],
      news: [],
      hof: [],
      market: {},
      destStock: {},
      merc: { coins: 0, sets: 0, gear: [], made: {}, equipped: { weapon: null, armor: null } },
      lastTick: now,
      targetsAt: 0,
      prisonersAt: 0
    };
    topUpCity(s);
    refreshRivals(s);
    refreshPrisoners(s);
    logEvent(s, "info", "You arrived in Rift City with $2,500, a switchblade and no reputation.");
    addNews(s, "Another name for the ledgers", "Rift City swallowed somebody new today. The smart money says six weeks until the hospital, the dumb money says payday.");
    RC.save.shape(s);
    return s;
  }

  /* ------------------------------------------------------------------- storage */
  /* One save ladder: v2 is read once, lifted to v3 in memory, written back as
     v3, and the old key is then dropped. Nothing in the old save is discarded. */
  function migrate(s) {
    if (!s || !s.player) return s;
    var from = s.saveVersion || 2;
    if (from < 3) {
      var p = s.player;
      if (typeof p.crimeXp !== "number") p.crimeXp = 0;
      if (!p.consumeAt || typeof p.consumeAt !== "object") p.consumeAt = {};
      if (!p.addiction || typeof p.addiction !== "object") p.addiction = {};
      if (typeof p.donator !== "boolean") p.donator = false;
      if (!p.equipSlots || typeof p.equipSlots !== "object") {
        p.equipSlots = { primary: null, secondary: null, melee: null, temporary: null, helmet: null, chest: null, hands: null, legs: null, feet: null };
      }
      for (var i = 0; s.merc && s.merc.gear && i < s.merc.gear.length; i++) {
        if (typeof s.merc.gear[i].roll !== "number") s.merc.gear[i].roll = 0;
      }
      s.saveVersion = RC.save.SAVE_VERSION;
      s.migratedAt = Date.now();
    }
    return s;
  }

  // M2: core/save.js owns the read, the migration ladder and the write.
  function load() { return RC.save.load(); }
  function save(s) { RC.save.save(s); }

  var state = null;

  function upgradeState(s) {
    // Items that no longer exist leave no trace: the shop suits (jacket, vest,
    // riot gear, exo-frame) were deleted outright, so a save that still holds
    // one loses the row, the equipped slot and any listing of it.
    (function dropDeadItems() {
      var p = s.player;
      if (p.inventory) p.inventory = p.inventory.filter(function (row) { return row && ITEMS[row.id]; });
      if (p.equipped) {
        if (p.equipped.armor && !ITEMS[p.equipped.armor]) p.equipped.armor = null;
        if (p.equipped.weapon && !ITEMS[p.equipped.weapon]) p.equipped.weapon = "knife";
      }
      if (s.listings) s.listings = s.listings.filter(function (l) { return l && ITEMS[l.itemId]; });
      (s.rivals || []).forEach(function (r) { if (r.armor && !ITEMS[r.armor]) r.armor = ""; });
    })();
    exchangeOf(s);
    bankOf(s);
    mercOf(s);
    skillsOf(s);
    // Points and their ledger: a save from before the module has a balance but
    // no history, and a delivery key it has never used.
    if (typeof s.player.points !== "number") s.player.points = 0;
    if (!s.pointsLog) s.pointsLog = [];
    if (s.deliveryKey === undefined) s.deliveryKey = null;
    if (!s.deliveries || typeof s.deliveries !== "object") s.deliveries = {};
    if (typeof s.player.refillDay !== "number") s.player.refillDay = -1;
    if (typeof s.player.medicalCooldown !== "number") s.player.medicalCooldown = 0;
    if (!s.player.revivesOn || typeof s.player.revivesOn !== "object") s.player.revivesOn = {};
    if (typeof s.player.crimeXp !== "number") s.player.crimeXp = 0;
    if (!s.player.consumeAt || typeof s.player.consumeAt !== "object") s.player.consumeAt = {};
    if (!s.player.addiction || typeof s.player.addiction !== "object") s.player.addiction = {};
    if (!s.player.activeDrugs || typeof s.player.activeDrugs !== "object") s.player.activeDrugs = {};
    if (typeof s.player.boosterUntil !== "number") s.player.boosterUntil = 0;
    if (!s.player.equipSlots || typeof s.player.equipSlots !== "object") {
      s.player.equipSlots = { primary: null, secondary: null, melee: null, temporary: null, helmet: null, chest: null, hands: null, legs: null, feet: null };
    }
    if (typeof s.player.donator !== "boolean") s.player.donator = false;
    // v4: one player id, made once and kept. A save from before it gets one here.
    if (!s.player.id) s.player.id = RC.save.newId();
    s.saveVersion = RC.save.SAVE_VERSION;
    RC.save.shape(s);
    // Agent contracts: a board per week, a balance of credits, and the one
    // contract the player is working on.
    if (typeof s.player.credits !== "number") s.player.credits = 0;
    if (!Array.isArray(s.agents) || !s.agents.length) {
      s.agents = AGENTS.map(function (a) { return { id: a.id, name: a.name, standing: 0 }; });
    }
    if (s.contract === undefined) s.contract = null;
    ensureOffers(s);
    // Revive used to sell a level for two points. A save that had climbed that
    // way keeps the level it earned and starts climbing the dearer ladder from
    // there, so nobody's work is taken back.
    if (s.player.reviveScale !== 2) {
      var earned = Math.floor(skillsOf(s).revive) || 0;
      var kept = Math.min(REVIVE_SKILL.max, Math.floor(earned / 2));
      skillsOf(s).revive = reviveTotal(kept) + (earned % 2);
      s.player.reviveScale = 2;
    }
    seedWard(s, 2);
    restockDests(s);
    RC.property.migrate(s);
    return s;
  }

  function getState() {
    if (!state) {
      try {
        state = upgradeState(load() || newGame());
        // One holder: RC.actor and every later system read the state here.
        RC.save.setState(state);
        // A save that reads but cannot be ticked is just as unreadable: the
        // warm-up and /api/me would both fail on it and the city would never
        // open. The file is left where it is, so the next save writes over it
        // and the v2 backup is never touched.
        tick(state);
      } catch (err) {
        // One unreadable save must not take the city down for good. Without
        // this the game answered /api/me with a throw, the page painted that as
        // "The server did not answer", and its Retry asked the same question
        // again: a save from an older build locked the player out for good.
        if (window.console) console.error("[shim] could not read the save, opening a new city", err);
        state = newGame();
        RC.save.setState(state);
      }
    }
    tick(state);
    return state;
  }

  /* ------------------------------------------------------------------- errors */
  function Fail(message) { this.message = message; }
  function fail(message) { throw new Fail(message); }

  function busy(s) {
    var now = Date.now(), p = s.player;
    if (p.jailUntil > now) return "You are in jail.";
    if (p.hospitalUntil > now) return "You are in hospital.";
    if (p.travel && p.travel.phase !== "abroad") return "You are in transit.";
    return null;
  }

  /* The gym is the one place a cell does not close: Torn lets a prisoner train,
     so the session is gated by the hospital and a flight only. Everything else
     still goes through busy(), which does refuse a jail. */
  function busyGym(s) {
    var now = Date.now(), p = s.player;
    if (p.hospitalUntil > now) return "You are in hospital.";
    if (p.travel && p.travel.phase !== "abroad") return "You are in transit.";
    return null;
  }

  function inJail(s) { return s.player.jailUntil > Date.now(); }
  function inHospital(s) { return s.player.hospitalUntil > Date.now(); }
  function abroad(s) { return !!(s.player.travel && s.player.travel.phase === "abroad"); }

  /* ------------------------------------------------------- live fight engine

     A fight on the attack screen is a session, not a single call: the screen
     asks for one round at a time so the player can choose the weapon. The
     session lives in memory - it is a stance in a street fight, not something
     to save - and it is settled by the same code the instant fight uses. */

  var fightLive = null;

  /* M8: systems/combat.js owns the body table and the three rolls a fight
     makes - does it land, where does it land, and how much does it hurt. The
     functions here keep their names and their arguments so every screen and
     every test reads the same edge, and the rules themselves live in the
     module. */
  function fightHitChance(spd, dex, acc) {
    return RC.combat.hitChance(spd, dex, acc);
  }
  function rollHitPart(crit, v) {
    return RC.combat.rollHitPart(crit, v);
  }

  /* The armour rating of the armory pieces being worn, added up. One point is
     one percent off a hit, so a full red suit (six pieces, 70 rating) reaches
     the 60% cap below and stops there. */
  function armourRating(s) {
    var total = 0, m = (s && s.merc) || {}, eq = m.equipped || {}, gear = m.gear || [], i;
    for (i = 0; i < gear.length; i++) {
      var g = GEAR[gear[i].key];
      if (!g || g.slot !== "armor") continue;
      if (gear[i].serial !== eq[g.kind]) continue;
      total += gearStat(g, "armor", gear[i]);
    }
    return Math.round(total * 10) / 10;
  }

  /* Torn reads an armour rating as a straight percentage off the damage, so this
     does the same: the worn armory pieces add up their ratings, the shop suit
     adds its own, and the whole set is capped so a fighter can never become
     untouchable. `side` says whose armour is being read. */
  function armourShare(s, side, part) {
    if (side === "them") {
      var suit = ITEMS[(fightLive && fightLive.theirArmour) || ""] || null;
      return clamp(itemArmor(suit) / 100, 0, 0.6);
    }
    var pct = armourRating(s) / 100;
    // M27: the five armour slots answer for the part the swing found. The
    // higher of that piece and the mercenary gear is the one that takes the
    // hit; two pieces over the same part never add together.
    if (RC.armor) {
      var piecePct = RC.armor.cutFor(s, part || "chest");
      if (piecePct > 0) pct = Math.max(pct, piecePct);
    }
    var worn = ITEMS[(s && s.player && s.player.equipped && s.player.equipped.armor) || ""] || null;
    pct += clamp(itemArmor(worn) / 100, 0, 0.3);
    return clamp(pct, 0, 0.6);
  }

  /* A swing lands on a body part, the part carries Torn's multiplier, and the
     defender's armour takes its percentage off the result. `armour` is kept as a
     fallback rating for callers that only know the item's number. */
  function fightDamage(str, weapon, def, armour, armourPct, cutForPart) {
    return RC.combat.swing({
      strength: str, weaponDamage: weapon, defence: def,
      armourPct: typeof armourPct === "number" ? armourPct : null,
      armourRating: armour || 0,
      cutForPart: typeof cutForPart === "function" ? cutForPart : null
    });
  }

  /* Every fight ends the same way, whichever mode ran it: the winner takes what
     the loser was carrying, the loser wakes up in a bed. Returns the result the
     screen reports plus the lines that belong in the log. */
  function fightSettle(s, rival, myHp, myMaxHp, theirHp, theirMaxHp) {
    var p = s.player;
    var win = theirHp <= 0 || (myHp > 0 && myHp / myMaxHp > theirHp / theirMaxHp);
    var lines = [];
    if (win) {
      var mug = Math.round(rival.cash * rnd(0.1, 0.25));
      if (mug < 1) mug = 0;
      rival.cash = Math.max(0, rival.cash - mug);
      if (rival.holds > 0) rival.holds = Math.max(0, rival.holds - mug);
      p.cash += mug;
      var xp = Math.round((30 + rival.level * 8) * (1 + bonus(s, "xp")));
      p.xp += xp;
      p.stats.won += 1;
      p.stats.mugs += 1;
      // A piece that has been carried through fights is worth more back at
      // the agency than one that sat in the locker. Use is the only thing
      // that grows its value, so parking gear earns nothing.
      gearService(s, 1);
      missionAdd(s, "won", 1);
      var respect = 0;
      if (p.faction) {
        var now = Date.now();
        p.chain = p.chainUntil > now ? p.chain + 1 : 1;
        p.chainUntil = now + 5 * MIN;
        respect = Math.max(1, Math.round(rival.level / 2 + p.chain));
        p.respect += respect;
      }
      var loot = null;
      if (Math.random() < 0.14) {
        loot = rival.weapon && ITEMS[rival.weapon] ? rival.weapon : "knife";
        giveItem(s, loot, 1);
      }
      // The target is off the street until they are patched up, and the bed is
      // timed off what they actually absorbed rather than a flat few minutes.
      rival.status = "hospital";
      rival.until = Date.now() + hospitalMs(Math.max(0, theirMaxHp - Math.max(0, theirHp)));
      p.life = Math.max(1, Math.round(myHp));
      lines.push("You win. " + fmt(mug) + " taken.");
      logEvent(s, "fight", "You beat " + rival.name + " and mugged " + fmt(mug) + ".");
      /* M23: a target whose crew is five levels above the player answers a win
         with a bounty. No board claims it yet. */
      if (RC.events && rival.level >= (p.level || 1) + 5) {
        RC.events.postBounty(s, rival.name, Math.max(10000, mug * 3));
      }
      checkLevel(s);
      checkAwards(s);
      return { win: true, rival: rival.name, cash: mug, xp: xp, respect: respect,
        hospitalMs: 0, item: loot, lines: lines };
    }

    // What put you here is the beating you took: every point of the bar you
    // brought to the fight is a point they had to land, so the bed is timed off
    // that, from an hour for a short scrap to ten for a war you lost at full.
    var stay = hospitalMs(Math.max(0, p.life));
    /* M23: Slash Wednesday takes three quarters off the stay. Fortitude and
       the book multiply on top in their own places. */
    if (RC.events) stay = Math.round(stay * RC.events.hospitalScale(s));
    p.hospitalUntil = Date.now() + stay;
    p.life = 0;
    p.stats.lost += 1;
    p.chain = 0;
    var dropped = Math.round(p.cash * FIGHT_MUG_PCT);
    if (dropped < 1) dropped = 0;
    if (dropped > 0) {
      // The winner actually pockets it, so it shows up in what they are
      // carrying and you can win it back by beating them.
      p.cash = Math.max(0, p.cash - dropped);
      rival.cash += dropped;
      rival.holds = (rival.holds || 0) + dropped;
    }
    lines.push(dropped
      ? rival.name + " puts you down and takes " + fmt(dropped) + " from your pocket."
      : rival.name + " puts you down.");
    logEvent(s, "bad", rival.name + " beat you" +
      (dropped ? " and mugged " + fmt(dropped) + " off you" : "") +
      ". Hospital for " + hospitalText(stay) + ".");
    checkAwards(s);
    return { win: false, rival: rival.name, cash: 0, mugged: dropped, xp: 0, respect: 0,
      hospitalMs: stay, item: null, lines: lines };
  }

  /* What the player can swing, lane by lane, from the same laneWeapon() the
     boxes are drawn from: one weapon per lane, and it supplies the whole swing -
     its own damage and its own accuracy, with no base from the shop weapon it
     replaced. The temp lane holds whatever the Items page loaded. */
  function fightLanes(s) {
    var p = s.player, gb = gearBonus(s), out = [], i;
    for (i = 0; i < SLOT_ORDER.length; i++) {
      var lane = SLOT_ORDER[i], w = laneWeapon(s, lane);
      out.push({
        lane: lane, label: SLOT_LABEL[lane], name: w ? w.name : "Empty",
        damage: w ? w.damage : 0,
        accuracy: w ? w.accuracy : 0,
        strength: p.battle.strength * (1 + gb.strength),
        speed: p.battle.speed * (1 + gb.speed),
        ready: !!w, throw: false
      });
    }
    out.push({
      lane: "temp", label: "Temporary",
      name: (p.smoke || 0) > 0 ? ITEMS.smoke.name : "Empty",
      damage: 0, accuracy: 0, strength: 0, speed: 0,
      ready: (p.smoke || 0) > 0, throw: true
    });
    return out;
  }

  function fightRivalOf(s) {
    if (!fightLive) return null;
    for (var i = 0; i < s.rivals.length; i++) {
      if (s.rivals[i].id === fightLive.rivalId) return s.rivals[i];
    }
    return null;
  }

  /* Every line carries the life totals it leaves behind, exactly like the instant
     fight's trace, so the screen walks the bars down with the log. */
  function fightSay(line) {
    fightLive.lines.push(line);
    fightLive.trace.push({
      you: Math.max(0, Math.round(fightLive.hp)),
      them: Math.max(0, Math.round(fightLive.theirHp))
    });
  }

  /* Every temp item in the air, from either hand, added up per side. A table is
     written from the seat of whoever threw it - its "me" half goes to the thrower
     and its "them" half to the other hand - so one entry covers a grenade thrown
     at you as well as one you threw. The cards, the dice and the numbers all read
     this, which is why an item thrown at you lands in your own stat box. */
  /* Cover is a deadline, not a count: what is in the air is whatever has not
     run out yet. Reading it off the clock here is what makes one throw cover a
     single fast exchange and a long stand-off for the same fifteen seconds. */
  function coverLeft(until) { return Math.max(0, (until || 0) - Date.now()); }
  function coverSecs(until) { return Math.ceil(coverLeft(until) / 1000); }

  function fightMarks() {
    var out = { me: {}, them: {} };
    if (!fightLive) return out;
    var live = [], i, k;
    if (coverLeft(fightLive.coverUntil) > 0) live.push({ id: "smoke", thrower: "me" });
    if (coverLeft(fightLive.theirCoverUntil) > 0 && fightLive.theirTemp && TEMP_BUFFS[fightLive.theirTemp]) {
      live.push({ id: fightLive.theirTemp, thrower: "them" });
    }
    for (i = 0; i < live.length; i++) {
      var buff = TEMP_BUFFS[live[i].id], thrower = live[i].thrower;
      var other = thrower === "me" ? "them" : "me", give = buff.me || {}, take = buff.them || {};
      for (k in give) out[thrower][k] = (out[thrower][k] || 0) + give[k];
      for (k in take) out[other][k] = (out[other][k] || 0) + take[k];
    }
    return out;
  }
  /* The name of whatever is in the air, for the line under the boxes. */
  function fightEffectLabel() {
    var names = [], i, src = [];
    if (!fightLive) return "";
    if (coverLeft(fightLive.coverUntil) > 0) src.push("smoke");
    if (coverLeft(fightLive.theirCoverUntil) > 0 && fightLive.theirTemp) src.push(fightLive.theirTemp);
    for (i = 0; i < src.length; i++) {
      var buff = TEMP_BUFFS[src[i]];
      if (!buff) continue;
      if (names.indexOf(buff.label) === -1) names.push(buff.label);
    }
    return names.join(" \u00b7 ");
  }


  function fightView(s, result) {
    var take = {
      lines: fightLive.lines.splice(0, fightLive.lines.length),
      trace: fightLive.trace.splice(0, fightLive.trace.length)
    };
    return {
      rivalId: fightLive.rivalId, round: fightLive.round,
      maxTurns: RIFT_COMBAT.maxTurns,
      armour: Math.round(armourShare(s, "me") * 100),
      theirArmour: Math.round(armourShare(s, "them") * 100),
      endsAt: fightLive.endsAt, now: Date.now(), serverNow: Date.now(),
      hp: Math.max(0, Math.round(fightLive.hp)), maxHp: fightLive.maxHp,
      theirHp: Math.max(0, Math.round(fightLive.theirHp)), theirMaxHp: fightLive.theirMaxHp,
      cover: coverSecs(fightLive.coverUntil), coverMs: SMOKE_MS,
      theirCover: coverSecs(fightLive.theirCoverUntil),
      coverUntil: fightLive.coverUntil, theirCoverUntil: fightLive.theirCoverUntil,
      critDmg: fightLive.critDmg || 0, theirCritDmg: fightLive.theirCritDmg || 0,
      critSeq: fightLive.critSeq || 0, theirCritSeq: fightLive.theirCritSeq || 0,
      theirTemp: fightLive.theirTemp, theirThrown: fightLive.theirThrown,
      lanes: fightLanes(s),
      effects: fightMarks(), effect: fightEffectLabel(),
      over: !!result, result: result || null,
      lines: take.lines, trace: take.trace
    };
  }

  function fightBegin(s, targetId) {
    // A fight still on the screen is walked away from, not resumed: the energy
    // for it has already been spent, and nothing is owed either way.
    fightLive = null;
    var b = busy(s);
    if (b) fail(b);
    if (inJail(s) || inHospital(s)) fail("You cannot fight right now.");
    var p = s.player;
    if (p.energy < ATTACK_ENERGY) fail("Attacks cost " + ATTACK_ENERGY + " energy.");
    var rival = null, i;
    for (i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === targetId) rival = s.rivals[i];
    if (!rival) fail("That target is gone. Refresh the list.");
    if (rival.status !== "ok") fail("They are not on the street right now.");
    var lanes = fightLanes(s), swingable = false;
    for (i = 0; i < lanes.length; i++) if (lanes[i].ready && !lanes[i].throw) swingable = true;
    if (!swingable) fail("You have nothing to swing. Equip a weapon or an armory piece first.");

    p.energy -= ATTACK_ENERGY;
    p.stats.attacks += 1;
    /* M23: the attack goes in the player's own log. */
    if (RC.events) RC.events.append(s, "fight", "You attacked " + rival.name + ".", { data: { rival: rival.id } });
    fightLive = {
      rivalId: rival.id, round: 0, endsAt: 0,
      coverUntil: 0, theirCoverUntil: 0, critDmg: 0, theirCritDmg: 0,
      critSeq: 0, theirCritSeq: 0,
      theirArmour: rival.armor || "", lastPart: "", 
      theirCover: 0, theirTemp: rival.temp || "", theirThrown: false,
      hp: p.life, maxHp: maxLife(s),
      theirHp: rival.hp || 110, theirMaxHp: rival.hp || 110,
      lines: [], trace: []
    };
    fightSay("You square up with " + rival.name + ".");
    return fightView(s);
  }

  /* Walking out is a roll, not a door. The target is between you and the street,
     so how fast you are against how fast they are decides whether you get past -
     and a bad roll leaves your back turned to a swinging target, which is exactly
     the moment a losing fight can turn into a lost one. */
  function fleeOdds(s, rival) {
    var p = s.player, gb = gearBonus(s);
    var mine = p.battle.speed * (1 + gb.speed);
    var theirs = (rival.stats.speed + rival.stats.dexterity) / 2;
    var odds = 0.5 + ((mine - theirs) / Math.max(1, mine + theirs)) * 0.45;
    // Hurt legs are slow legs: the bar you have left shapes how clean the break is.
    odds *= 0.75 + 0.25 * clamp(fightLive.hp / Math.max(1, fightLive.maxHp), 0, 1);
    // A face full of smoke is exactly how you buy a head start.
    if (coverLeft(fightLive.coverUntil) > 0 || coverLeft(fightLive.theirCoverUntil) > 0) odds += 0.15;
    return clamp(odds, 0.1, 0.9);
  }

  function fightFlee(s) {
    if (!fightLive) fail("No fight is running.");
    var rival = fightRivalOf(s);
    if (!rival) { fightLive = null; fail("That target is gone."); }
    var p = s.player, gb = gearBonus(s), i;
    var odds = fleeOdds(s, rival);
    // Fleeing still costs the moment: a failed break is a round they get for free.
    fightLive.round++;

    if (Math.random() < odds) {
      var escaped = {
        win: false, fled: true, rival: rival.name, cash: 0, mugged: 0, xp: 0, respect: 0,
        hospitalMs: 0, item: null,
        lines: ["You break for the alley and lose " + rival.name + " (" +
          Math.round(odds * 100) + "%). Nothing won, nothing lost."]
      };
      logEvent(s, "info", "You slipped away from " + rival.name + ".");
      if (RC.events) RC.events.append(s, "escape", "You slipped away from " + rival.name + ".");
      s.player.life = Math.max(1, Math.round(fightLive.hp));
      fightSay(escaped.lines[0]);
      var out = fightView(s, escaped);
      fightLive = null;
      return out;
    }

    fightSay("You turn to run and " + rival.name + " reads it (" + Math.round(odds * 100) + "%).");
    var armour = ITEMS[p.equipped.armor] || { armor: 0 };
    var theirWeapon = ITEMS[rival.weapon] || { damage: 0 };
    // A back turned is a back that cannot dodge: your defence still counts, your
    // footwork mostly does not.
    var pDex = p.battle.dexterity * (1 + gb.dexterity) * 0.65 * (1 + (fightMarks().me.dexterity || 0));
    var pDef = p.battle.defense * (1 + gb.defense);
    if (Math.random() < fightHitChance(rival.stats.speed, pDex, theirWeapon.accuracy)) {
      var t = fightDamage(rival.stats.strength, itemDamage(theirWeapon), pDef, itemArmor(armour),
        armourShare(s, "me"), function (part) { return armourShare(s, "me", part); });
      fightLive.hp -= t.dmg;
      fightSay(rival.name + " swings the " + rivalWeaponName(rival) + " into " + t.label +
        " for " + t.dmg + (t.mult >= 1.5 ? " (critical)" : "") + ".");
    } else {
      fightSay(rival.name + " swings the " + rivalWeaponName(rival) +
        " at your back and misses. You are still in it.");
    }

    var over = fightLive.hp <= 0 || fightLive.round >= RIFT_COMBAT.maxTurns;
    if (!over) return fightView(s);

    var outcome = fightSettle(s, rival, fightLive.hp, fightLive.maxHp, fightLive.theirHp, fightLive.theirMaxHp);
    for (i = 0; i < outcome.lines.length; i++) fightSay(outcome.lines[i]);
    delete outcome.lines;
    var view = fightView(s, outcome);
    fightLive = null;
    return view;
  }

  /* Whether they get away is the same roll you take, read from their side of the
     table: their legs against yours, worse when they are hurt, better when there
     is smoke in the air for either of you to hide in. */
  function rivalFleeOdds(s, rival) {
    var p = s.player, gb = gearBonus(s);
    var theirs = rival.stats.speed;
    var mine = p.battle.speed * (1 + gb.speed);
    var odds = 0.5 + ((theirs - mine) / Math.max(1, theirs + mine)) * 0.45;
    odds *= 0.75 + 0.25 * clamp(fightLive.theirHp / Math.max(1, fightLive.theirMaxHp), 0, 1);
    if (coverLeft(fightLive.coverUntil) > 0 || coverLeft(fightLive.theirCoverUntil) > 0) odds += 0.15;
    return clamp(odds, 0.1, 0.9);
  }

  /* Their move, decided the way a person decides it instead of scripted a round
     ahead: reach for what they brought when the moment says so, run when the
     fight has turned and they still have legs, swing otherwise. Every branch
     reads the same mark table, the same hit roll and the same damage formula as
     the rest of the fight, so a rival plays by the player's own rules. */
  /* What the rival is swinging. Every log row for a strike names it, the way the
     player's rows name their lane, so a reader can tell a bat from a pistol
     without looking back at the card. An unarmed rival hits with their fists. */
  function rivalWeaponName(rival) {
    var w = rival && ITEMS[rival.weapon];
    return (w && w.name) || "fists";
  }

  function rivalMove(s, rival, lanes, pDex, pDef, myArmour) {
    var out = { kind: "swing", escaped: false, lines: [] };
    var style = RIVAL_STYLES[rival.style] || RIVAL_STYLES.brawler;
    var myShare = fightLive.hp / Math.max(1, fightLive.maxHp);
    var theirShare = fightLive.theirHp / Math.max(1, fightLive.theirMaxHp);
    var theirSuit = ITEMS[rival.armor] || { armor: 0 };

    // Running is a move of its own, so it comes before the item and the swing:
    // nobody stops to throw a grenade on the way out of a fight they are losing.
    if (theirShare <= style.fleeAt && theirShare < myShare - 0.08) {
      var odds = rivalFleeOdds(s, rival), i, best = null;
      if (Math.random() < odds) {
        out.kind = "flee";
        out.escaped = true;
        out.lines.push(rival.name + " has had enough and breaks for the crowd (" +
          Math.round(odds * 100) + "%).");
        return out;
      }
      out.kind = "flee";
      out.lines.push(rival.name + " turns to run (" + Math.round(odds * 100) + "%) and you read it.");
      for (i = 0; i < lanes.length; i++) {
        if (!lanes[i].ready || lanes[i].throw) continue;
        if (!best || (lanes[i].damage || 0) > (best.damage || 0)) best = lanes[i];
      }
      if (best && Math.random() < fightHitChance(best.speed, rival.stats.dexterity * 0.65, best.accuracy)) {
        var bd = fightDamage(best.strength, best.damage, rival.stats.defense, theirSuit.armor || 0,
          armourShare(s, "them"));
        fightLive.theirHp -= bd.dmg;
        if (bd.mult >= 1.5) { fightLive.critDmg = bd.dmg; fightLive.critSeq += 1; }
        out.lines.push("You catch " + rival.name + " in " + bd.label + " with the " + best.name +
          " for " + bd.dmg + (bd.mult >= 1.5 ? " (critical)" : "") + ".");
      } else {
        out.lines.push("You swing at their back and miss. " + rival.name + " is still in it.");
      }
      return out;
    }

    if (fightLive.theirTemp && !fightLive.theirThrown && TEMP_BUFFS[fightLive.theirTemp] &&
        theirShare <= style.throwAt) {
      // Their temp item is their move, so it costs them the swing: the trade
      // lands on you before the first punch of theirs that can use it.
      var tid = fightLive.theirTemp, tb = TEMP_BUFFS[tid];
      fightLive.theirThrown = true;
      fightLive.theirCoverUntil = Date.now() + (tb.seconds || 15) * 1000;
      out.kind = "throw";
      out.lines.push(rival.name + " pulls a " + ((ITEMS[tid] && ITEMS[tid].name) || "temp item") +
        " and uses it on you.");
      return out;
    }

    var marks = fightMarks();
    var t = fightDamage(rival.stats.strength, itemDamage(ITEMS[rival.weapon]), pDef,
      itemArmor(myArmour), armourShare(s, "me"), function (part) { return armourShare(s, "me", part); });
    if (Math.random() < fightHitChance(rival.stats.speed * (1 + (marks.them.speed || 0)),
        pDex * (1 + (marks.me.dexterity || 0)), (ITEMS[rival.weapon] || {}).accuracy)) {
      fightLive.hp -= t.dmg;
      if (RC.armor && !RC.armor.hasArmour(s)) RC.armor.bare(s, 1);
      if (t.mult >= 1.5) { fightLive.theirCritDmg = t.dmg; fightLive.theirCritSeq += 1; }
      out.lines.push(rival.name + " swings the " + rivalWeaponName(rival) + " into " + t.label +
        " for " + t.dmg + (t.mult >= 1.5 ? " (critical)" : "") + ".");
    } else {
      out.lines.push(rival.name + " swings the " + rivalWeaponName(rival) + " and misses you.");
    }
    return out;
  }

  function fightTakeTurn(s, laneId) {
    if (!fightLive) fail("No fight is running.");
    var rival = fightRivalOf(s);
    if (!rival) { fightLive = null; fail("That target is gone."); }
    var p = s.player, gb = gearBonus(s), i;
    var pDex = p.battle.dexterity * (1 + gb.dexterity);
    var pDef = p.battle.defense * (1 + gb.defense);
    var armour = ITEMS[p.equipped.armor] || { armor: 0 };
    var lanes = fightLanes(s), lane = null;
    for (i = 0; i < lanes.length; i++) if (lanes[i].lane === laneId) lane = lanes[i];
    if (!lane || !lane.ready) fail("That lane is empty.");

    fightLive.round++;
    if (lane.throw) {
      // Throwing spends the turn: the grenade is the move, not a bonus on top
      // of one, and it covers the swings that follow.
      p.smoke = 0;
      fightLive.coverUntil = Date.now() + SMOKE_MS;
      fightSay("You pull the pin and throw the " + lane.name + ". " + rival.name + " loses sight of you.");
    } else {
      // The temp item's trade, from the table the cards read: your lane swings
      // faster and their guard is slower for as long as the cover holds.
      // The cover is spent a swing at a time, and only after this swing has had
      // the benefit of it.
      var marks = fightMarks();
      if (Math.random() < fightHitChance(lane.speed * (1 + (marks.me.speed || 0)),
          rival.stats.dexterity * (1 + (marks.them.dexterity || 0)), lane.accuracy)) {
        var d = fightDamage(lane.strength, lane.damage, rival.stats.defense,
          itemArmor(ITEMS[rival.armor]), armourShare(s, "them"));
        fightLive.theirHp -= d.dmg;
        if (RC.armor && !RC.armor.hasArmour(s)) RC.armor.bare(s, 1);
        if (d.mult >= 1.5) { fightLive.critDmg = d.dmg; fightLive.critSeq += 1; }
        fightLive.lastPart = d.part;
        fightSay("You swing the " + lane.name + " into " + d.label + " for " + d.dmg +
          (d.mult >= 1.5 ? " (critical)" : "") + ".");
      } else {
        fightSay("You swing the " + lane.name + " and miss " + rival.name + ".");
      }
    }

    if (fightLive.theirHp > 0) {
      var move = rivalMove(s, rival, lanes, pDex, pDef, armour);
      for (i = 0; i < move.lines.length; i++) fightSay(move.lines[i]);
      if (move.escaped) {
        // They are gone, so nothing is settled: no mug, no hospital, and the
        // energy is simply spent on a fight that did not finish.
        logEvent(s, "info", rival.name + " slipped away from you.");
        if (RC.events) RC.events.append(s, "escape", rival.name + " slipped away from you.");
        s.player.life = Math.max(1, Math.round(fightLive.hp));
        var gone = {
          win: false, escaped: true, rival: rival.name, cash: 0, mugged: 0, xp: 0, respect: 0,
          hospitalMs: 0, item: null, lines: []
        };
        var escapeView = fightView(s, gone);
        fightLive = null;
        return escapeView;
      }
    }

    var over = fightLive.theirHp <= 0 || fightLive.hp <= 0 || fightLive.round >= RIFT_COMBAT.maxTurns;
    if (!over) return fightView(s);

    var outcome = fightSettle(s, rival, fightLive.hp, fightLive.maxHp, fightLive.theirHp, fightLive.theirMaxHp);
    for (i = 0; i < outcome.lines.length; i++) fightSay(outcome.lines[i]);
    delete outcome.lines;
    var view = fightView(s, outcome);
    fightLive = null;
    return view;
  }

  /* ------------------------------------------------------------------ points
     One currency, registered sources and registered sinks, and a ledger for
     every move. Pricing a point in dollars is closed by decision
     (POINT_PRICE_USD = null), so no point can be bought with cash until that
     number is set. Every line that pays a point goes through pointsAdd and
     every line that charges one goes through pointsSpend; nothing else touches
     the balance. */
  var POINT_PRICE_USD = null;      // closed by decision
  var POINT_MARKET_CAP = 100000;   // the highest ask for one point on the market
  // M10: systems/points.js owns every point price. Torn publishes these three.
  var REFILL_COST = RC.points.POINT_COST.refillEnergy;   // a full energy bar
  var REFILL_PER_DAY = 1;
  var BAZAAR_COST = RC.points.POINT_COST.bazaar;
  var STORE_FORMS = 5;             // product forms an offer can be shaped as
  var STORE_STEPS = 8;             // steps one purchase walks to delivery
  var POINTS_LOG_MAX = 500;

  /* The store catalogue. Issue #52 asks for a working screen with five forms
     and eight steps; the item prices are not in the issue, so each offer is
     priced in points to sit between the 30-point refill and the 250-point
     bazaar. Written here so the report can name every number. */
  var STORE_OFFERS = {
    medkit:  { name: "Field Kit Crate",  cost: 20,  item: "fak",   qty: 5 },
    energy:  { name: "Energy Crate",     cost: 30,  item: "edrink", qty: 5 },
    smoke:   { name: "Smoke Pack",       cost: 40,  item: "smoke", qty: 3 },
    vest:    { name: "Kevlar Vest",      cost: 80,  item: "vest",  qty: 1 },
    rifle:   { name: "AK-47",            cost: 120, item: "rifle", qty: 1 }
  };

  /* M6: systems/items.js owns the consumable numbers and the rules that go
     with them, all of them Torn's and cited in that file's header. The ids on
     the left are this save's ids and they do not change, so a v2 or a v3 save
     opens with the same items in the same slots. Smoke grenades and the hotel
     coupon have no Torn row, so their own row is the whole story. */
  var RC_ITEM = {
    sfak: "sfak", fak: "fak", morphine: "morphine", blood: "blood",
    beer: "bottle_of_beer", weed: "cannabis", lsd: "lsd", xanax: "xanax",
    speed: "speed", edrink: "can_of_goose_juice"
  };
  function itemEffect(id) {
    var key = RC_ITEM[id], it = key ? RC.items.itemById(key) : null, row = ITEMS[id] || {};
    if (!it) {
      return { type: row.cat, energy: row.energy || 0, happy: row.happiness || 0,
        nerve: row.nerve || 0, lifePct: row.healPct || 0, minutes: row.hospReduce || 0 };
    }
    return {
      type: it.type, drug: it.type === "drug",
      energy: it.energy || 0, happy: it.happy || 0, happyMin: it.happyMin || 0, happyMax: it.happyMax || 0,
      nerve: it.nerve || 0, nerveMin: it.nerveMin || 0, nerveMax: it.nerveMax || 0,
      lifePct: it.lifePct || 0, minutes: it.minutes || 0,
      medAdd: it.type === "medical" ? (it.cooldown || 0) : 0,
      cooldown: it.cooldown || 0, cooldownMax: it.cooldownMax || 0, addiction: it.addiction || 0
    };
  }

  function pointsOf(s) {
    if (typeof s.player.points !== "number") s.player.points = 0;
    return s.player.points;
  }
  function pointsLogOf(s) {
    if (!s.pointsLog) s.pointsLog = [];
    return s.pointsLog;
  }
  /* M10: systems/points.js owns the balance and the ledger row. The shim keeps
     the two shapes its actions read: the number added, and whether it paid. */
  function pointsAdd(s, n, source) {
    n = Math.max(0, Math.round(n || 0));
    if (!(n > 0)) return 0;
    RC.points.pointsAdd(s, n, source || "unknown");
    return n;
  }
  function pointsSpend(s, n, sink) {
    n = Math.max(0, Math.round(n || 0));
    if (!(n > 0)) return false;
    if (pointsOf(s) < n) return false;
    RC.points.pointsSpend(s, n, sink || "unknown");
    return true;
  }

  /* One purchase, delivered once. The delivery key is the offer and the form,
     not the clock: two taps on the same order land on the same key, so the
     second one is refused instead of charging again. */
  function storeDeliver(s, offer, form) {
    if (offer.item && ITEMS[offer.item]) giveItem(s, offer.item, offer.qty || 1);
    if (offer.flag) s.player[offer.flag] = true;
    return { form: form, steps: STORE_STEPS };
  }
  function storeBuy(s, offerId, formId) {
    var offer = STORE_OFFERS[offerId];
    if (!offer) return fail("Unknown offer.");
    var form = Math.round(Number(formId));
    if (!(form >= 0 && form < STORE_FORMS)) return fail("Pick a product form.");
    if (offer.pointsUsd !== null && offer.pointsUsd !== undefined && POINT_PRICE_USD === null) {
      return fail("Points are not for sale yet.");
    }
    var key = "store:" + offerId + ":" + form;
    if (pointsOf(s) < offer.cost) return fail("Not enough points.");
    if (!RC.points.deliveryKey(s, key)) return fail("That order is already delivered.");
    pointsSpend(s, offer.cost, "store " + offerId);
    storeDeliver(s, offer, form);
    logEvent(s, "good", "Store: " + offer.name + " delivered.");
    return { key: key };
  }

  function refillEnergy(s) {
    var today = dayKey();
    if (s.player.refillDay === today) return fail("You already refilled today.");
    if (!pointsSpend(s, REFILL_COST, "energy refill")) return fail("Not enough points.");
    s.player.refillDay = today;
    s.player.energy = maxEnergy(s);
    logEvent(s, "good", "Energy refilled for " + REFILL_COST + " points.");
    return { energy: s.player.energy };
  }
  function buyBazaar(s) {
    if (s.player.bazaar) return fail("You already own a bazaar.");
    if (!pointsSpend(s, BAZAAR_COST, "bazaar")) return fail("Not enough points.");
    s.player.bazaar = true;
    logEvent(s, "good", "Bazaar opened for " + BAZAAR_COST + " points.");
    return { bazaar: true };
  }

  /* ------------------------------------------------------------------ actions */
  var ACTIONS = {
    rename: function (s, a) {
      var name = String(a.name || "").replace(/[^A-Za-z0-9 _.\-']/g, "").trim().slice(0, 18);
      if (name.length < 3) fail("Pick a name with at least three characters.");
      s.player.name = name;
      logEvent(s, "info", "The city knows you as " + name + " now.");
      return {};
    },

    grantLevel: function (s) {
      s.player.level += 1;
      s.player.merits += 1;
      s.player.xp = 0;
      logEvent(s, "good", "Level " + s.player.level + " granted. One merit to spend.");
      return {};
    },

    grantCash: function (s) {
      s.player.cash += 100000000;
      logEvent(s, "money", "+$100,000,000 arrived from nowhere in particular.");
      return {};
    },

    pointsRefill: function (s) { return refillEnergy(s); },

    /* The museum pays for a set, not for a single trinket: five different
       collectibles leave the bag and ten points arrive. */
    museumSet: function (s) {
      var seen = [], list = s.player.inventory;
      for (var i = 0; i < list.length && seen.length < 5; i++) {
        var it = ITEMS[list[i].id];
        if (!it || it.cat !== "collectible" || list[i].qty < 1) continue;
        if (seen.indexOf(list[i].id) === -1) seen.push(list[i].id);
      }
      if (seen.length < 5) fail("The museum wants five different collectibles.");
      for (var j = 0; j < seen.length; j++) takeItem(list, seen[j], 1);
      /* M23: Museum Day adds 10% to the set's points. */
      var setPts = Math.round(10 * (RC.events ? RC.events.eventMult(s, "museum") : 1));
      pointsAdd(s, setPts, "museum set");
      logEvent(s, "good", "The museum bought a five-piece set for " + setPts + " points.");
      return { points: setPts };
    },
    storeBuy: function (s, a) { return storeBuy(s, a.offerId, a.formId); },
    buyBazaar: function (s) { return buyBazaar(s); },

    /* The header's End course button: the course on the calendar is done now.
       The tick that follows every action is what completes it, so the reward,
       the log line and the mission counter land exactly as they would in time. */
    finishCourse: function (s) {
      if (!s.player.education) fail("You are not enrolled in anything.");
      var id = s.player.education.id;
      s.player.education.endsAt = Date.now();
      return { id: id };
    },

    grantBust: function (s) {
      var level = bustLevel(s);
      if (level >= BUST_SKILL.max) fail("Bust skill is already at the top.");
      skillsOf(s).bust = bustTotal(level + 1);
      logEvent(s, "good", "Bust skill raised to level " + bustLevel(s) + ".");
      return { level: bustLevel(s) };
    },

    /* The header's +1 Revive button: one level, straight to the points it costs,
       and nothing past the thirty the skill stops at. */
    grantRevive: function (s) {
      var level = reviveLevel(s);
      if (level >= REVIVE_SKILL.max) fail("Revive skill is already at the top.");
      skillsOf(s).revive = reviveTotal(level + 1);
      logEvent(s, "good", "Revive skill raised to level " + reviveLevel(s) + ".");
      return { level: reviveLevel(s) };
    },

    grantMerc: function (s) {
      var m = mercOf(s);
      m.coins += 100;
      logEvent(s, "money", "+100 Mercenary Coins arrived from nowhere in particular.");
      return { coins: 100, balance: m.coins };
    },

    refresh: function (s) {
      if (busy(s)) fail(busy(s));
      refreshRivals(s);
      s.targetsAt = Date.now() + 2 * MIN;
      return {};
    },

    /* Finding a face by name, which is what the street page asks for now. The
       roster is six people; a search narrows it to the name you typed, and if
       nobody on the street answers to it the city sends somebody who does, so
       typing a name always finds that player. An empty box puts the whole
       street back, with new faces in the places a search emptied. */
    search: function (s, a) {
      if (busy(s)) fail(busy(s));
      var q = String(a.name || "").replace(/[^A-Za-z0-9 _.\-']/g, " ").replace(/\s+/g, " ").trim().slice(0, 18);
      if (q.length < 2) {
        refreshRivals(s);
        s.targetsAt = Date.now() + 2 * MIN;
        return {};
      }
      if (q.toLowerCase() === String(s.player.name || "").toLowerCase()) {
        fail("That is you out there. Search for somebody else.");
      }
      var lower = q.toLowerCase(), hits = [], all = s.rivals || [], i;
      for (i = 0; i < all.length; i++) {
        if (String(all[i].name || "").toLowerCase().indexOf(lower) !== -1) hits.push(all[i]);
      }
      if (!hits.length) {
        var found = makeRival(s, 0);
        found.name = q;
        hits.push(found);
      }
      s.rivals = hits.slice(0, 6);
      s.targetsAt = Date.now() + 2 * MIN;
      return {};
    },

    train: function (s, a) {
      var b = busyGym(s);
      if (b) fail(b);
      var stat = a.stat;
      if (!stat || !s.player.battle.hasOwnProperty(stat)) fail("Pick a stat to train.");
      if (inJail(s) && stat === "dexterity") fail("No room to move in here. Dexterity waits.");
      var gym = gymFor(s, stat);
      if (s.player.energy < gym.energy) fail("Not enough energy. A session costs " + gym.energy + ".");
      var gain = gymGain(s, stat);
      var cost = gymHappyCost(gym.energy);
      s.player.energy -= gym.energy;
      s.player.happiness = Math.max(0, s.player.happiness - cost);
      s.player.battle[stat] += gain;
      s.player.stats.trains += 1;
      missionAdd(s, "trains", 1);
      checkAwards(s);
      return { stat: stat, gain: gain, happinessSpent: cost };
    },

    // One click for the bar. Energy goes in 50-point sessions; each session is
    // priced off the gain it pays at the happiness still on the bar, with the
    // old flat price as its floor, so the rate is the same all the way up the
    // stack. Nothing is spent that does not buy a session.
    trainMax: function (s, a) {
      var b = busyGym(s);
      if (b) fail(b);
      var stat = a.stat;
      if (!stat || !s.player.battle.hasOwnProperty(stat)) fail("Pick a stat to train.");
      if (inJail(s) && stat === "dexterity") fail("No room to move in here. Dexterity waits.");
      var gym = gymFor(s, stat);
      if (s.player.energy < gym.energy) fail("Not enough energy. A session costs " + gym.energy + ".");
      var energySessions = Math.floor(s.player.energy / gym.energy);
      var happinessBefore = s.player.happiness;
      // Every session costs a share of its own energy, so the price is fixed
      // before the run starts and takes nothing that does not buy a session.
      var costs = [];
      for (var n = 0; n < energySessions; n++) costs.push(gymHappyCost(gym.energy));
      var sessions = costs.length;
      var spend = 0;
      for (var m = 0; m < costs.length; m++) spend += costs[m];
      // Every session pays the multiplier the bar averages over the run, so the
      // gain is steady instead of a burst on the first session and crumbs after.
      var perSession = gymGainAt(s, happinessBefore - spend / 2, stat);
      var momentum = statMomentum(s.player.battle[stat], perSession * 4);
      var gain = 0;
      for (var i = 0; i < sessions; i++) {
        s.player.energy -= gym.energy;
        s.player.happiness = Math.max(0, s.player.happiness - costs[i]);
        s.player.battle[stat] += perSession;
        gain += perSession;
      }
      // Momentum is paid once per run, on the stat the player held before it.
      s.player.battle[stat] += momentum;
      gain += momentum;
      s.player.stats.trains += sessions;
      missionAdd(s, "trains", sessions);
      checkAwards(s);
      return { stat: stat, gain: gain, sessions: sessions, perSession: perSession, momentum: momentum, happinessSpent: Math.round(spend) };
    },

    /* The attack screen's live fight: open it, then play it a round at a time. */
    fightStart: function (s, a) { return fightBegin(s, a.targetId); },
    fightTurn: function (s, a) { return fightTakeTurn(s, a.lane); },
    fightFlee: function (s) { return fightFlee(s); },

    /* A group fight is decided on the server, because two people are watching the
       same bars. What comes back is this seat's share of it, and it is applied
       here so a fight with a friend leaves the save in the same shape as one
       fought alone: the same mug, the same bed, the same street afterwards. */
    groupOutcome: function (s, a) {
      var p = s.player, rival = null, i;
      for (i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === a.rivalId) rival = s.rivals[i];
      var seat = +a.seat || 0;
      var hp = Math.max(0, Math.round(+a.hp || 0));
      var taken = Math.max(0, Math.round(+a.taken || 0));
      var mug = Math.max(0, Math.round(+a.mug || 0));
      var name = rival ? rival.name : "the target";
      if (a.win) {
        p.life = Math.max(1, hp);
        p.stats.won += 1;
        var xp = Math.round((30 + (rival ? rival.level : 1) * 8) * (1 + bonus(s, "xp")));
        p.xp += xp;
        if (a.mugSeat === seat && mug > 0) {
          p.cash += mug;
          p.stats.mugs += 1;
          if (rival) {
            rival.cash = Math.max(0, rival.cash - mug);
            rival.holds = Math.max(0, (rival.holds || 0) - mug);
          }
        }
        if (rival) {
          rival.status = "hospital";
          rival.until = Date.now() + hospitalMs(Math.max(0, +a.enemyTaken || 0));
        }
        gearService(s, 1);
        missionAdd(s, "won", 1);
        checkLevel(s);
        checkAwards(s);
        logEvent(s, "fight", "Group fight: " + p.name + " and " + (a.friend || "backup") + " put " +
          name + " in hospital" + (a.mugSeat === seat && mug > 0 ? " and you took " + fmt(mug) : "") + ".");
        return { win: true, xp: xp, cash: a.mugSeat === seat ? mug : 0, hospitalMs: 0 };
      }
      p.stats.lost += 1;
      p.chain = 0;
      if (a.hospital) {
        var stay = hospitalMs(Math.max(1, taken || hp));
        if (RC.events) stay = Math.round(stay * RC.events.hospitalScale(s));
        p.hospitalUntil = Date.now() + stay;
        p.life = 0;
        var dropped = Math.round(p.cash * FIGHT_MUG_PCT);
        if (dropped < 1) dropped = 0;
        if (dropped > 0) {
          p.cash = Math.max(0, p.cash - dropped);
          if (rival) { rival.cash += dropped; rival.holds = (rival.holds || 0) + dropped; }
        }
        checkAwards(s);
        logEvent(s, "bad", "Group fight: " + p.name + " went down against " + name +
          " and woke up in hospital for " + hospitalText(stay) + ".");
        return { win: false, cash: 0, mugged: dropped, hospitalMs: stay };
      }
      // A friend can lose the fight without being dropped - the clock runs out
      // and the street empties. That is a loss, not a beating.
      p.life = Math.max(1, hp);
      checkAwards(s);
      logEvent(s, "bad", "Group fight: the ten minutes ran out against " + name + " and it was called.");
      return { win: false, cash: 0, mugged: 0, hospitalMs: 0 };
    },

    attack: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      if (inJail(s) || inHospital(s)) fail("You cannot fight right now.");
      if (s.player.energy < ATTACK_ENERGY) fail("Attacks cost " + ATTACK_ENERGY + " energy.");
      var rival = null;
      for (var i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === a.targetId) rival = s.rivals[i];
      if (!rival) fail("That target is gone. Refresh the list.");
      if (rival.status !== "ok") fail("They are not on the street right now.");

      s.player.energy -= ATTACK_ENERGY;
      s.player.stats.attacks += 1;

      var p = s.player;
      // Mercenary gear is a percentage on top of the stat you trained, and it
      // stacks with the shop's weapon damage. A red blade is an edge in a
      // fight, never a replacement for a trained body or a bought gun.
      var gb = gearBonus(s);
      var pStr = p.battle.strength * (1 + gb.strength);
      var pSpd = p.battle.speed * (1 + gb.speed);
      var pDef = p.battle.defense * (1 + gb.defense);
      var pDex = p.battle.dexterity * (1 + gb.dexterity);
      // The instant fight plays out in one call, so fifteen seconds of smoke has
      // no seam to land in: thrown into it, it covers the whole scrap.
      var smokeTurns = Math.max(0, p.smoke || 0) > 0 ? 1 : 0;
      if (smokeTurns > 0) p.smoke = 0;
      var theirDex = rival.stats.dexterity;
      var theirSpd = rival.stats.speed;
      var myWeapon = ITEMS[p.equipped.weapon] || { damage: 0 };
      // The instant scrap swings one lane: the ready lane with the most damage,
      // which is where the shop weapon sits when one is equipped. Its gear perk
      // is what this fight uses, exactly as the turn-by-turn screen would.
      var myLanes = fightLanes(s), myLane = null;
      for (var li = 0; li < myLanes.length; li++) {
        var cand = myLanes[li];
        if (!cand.ready || cand.throw) continue;
        if (!myLane || (cand.damage || 0) > (myLane.damage || 0)) myLane = cand;
      }
      var myDamage = myLane ? (myLane.damage || 0) : (myWeapon.damage || 0);
      var myAccuracy = myLane ? (myLane.accuracy || 0) : 0;
      var myArmor = ITEMS[p.equipped.armor] || { armor: 0 };
      var theirWeapon = ITEMS[rival.weapon] || { damage: 0 };
      var theirMaxHp = rival.hp || 110;
      var theirHp = theirMaxHp;
      var myHp = p.life;
      var myMaxHp = maxLife(s);
      // Every line carries the two life totals it leaves behind, so the screen
      // can walk the bars down in step with the log instead of snapping them
      // at the end of the fight.
      var log = [], hpAt = [];
      var rounds = 0;

      function note(line) {
        log.push(line);
        hpAt.push({ you: Math.max(0, Math.round(myHp)), them: Math.max(0, Math.round(theirHp)) });
      }

      function hitChance(spd, dex, acc) {
        var mine = spd + (acc || 0);
        return clamp(0.55 + ((mine - dex) / Math.max(1, mine + dex)) * 0.4, 0.2, 0.94);
      }
      // The instant scrap rolls the screen's own dice: the same ten percent
      // critical, the same body-part multipliers and the same percentage cut
      // from armour, so neither side is crit or armoured differently here.
      function damage(str, weapon, def, pct, againstMe) {
        return fightDamage(str, weapon, def, 0, againstMe ? null : pct, againstMe
          ? function (part) { return armourShare(s, "me", part); }
          : null);
      }

      var opening = smokeTurns > 0;
      var buff = opening ? TEMP_BUFFS.smoke : null;
      var iGoFirst = (pSpd * buffFactor(buff, "me", "speed")) + pDex >=
        theirSpd + (theirDex * buffFactor(buff, "them", "dexterity"));
      note(iGoFirst ? "You move first." : rival.name + " moves first.");
      if (opening) note("Smoke blooms across the street. " + rival.name + " loses sight of you.");

      while (myHp > 0 && theirHp > 0 && rounds < 24) {
        rounds++;
        var order = iGoFirst ? ["you", "them"] : ["them", "you"];
        for (var o = 0; o < order.length && myHp > 0 && theirHp > 0; o++) {
          if (order[o] === "you") {
            // The cover is spent on your swings only: it makes you quicker and
            // hard to pick out, and it does not shorten their turns.
            var haze = smokeTurns > 0;
            var hazeBuff = haze ? TEMP_BUFFS.smoke : null;
            if (Math.random() < hitChance(pSpd * buffFactor(hazeBuff, "me", "speed"),
                theirDex * buffFactor(hazeBuff, "them", "dexterity"), myAccuracy)) {
              // The suit they walked in with stops the same damage here as it
              // does on the screen, so a target is not softer in one path.
              var r = damage(pStr, myDamage, rival.stats.defense,
                clamp(itemArmor(ITEMS[rival.armor]) / 100, 0, 0.6));
              theirHp -= r.dmg;
              if (RC.armor && !RC.armor.hasArmour(s)) RC.armor.bare(s, 1);
              note("You hit " + rival.name + " for " + r.dmg + (r.crit ? " (critical)" : "") + ".");
            } else {
              note("You miss " + rival.name + ".");
            }
          } else {
            if (Math.random() < hitChance(theirSpd, pDex)) {
              var t = damage(rival.stats.strength, itemDamage(theirWeapon), pDef, armourShare(s, "me"), true);
              myHp -= t.dmg;
              if (RC.armor && !RC.armor.hasArmour(s)) RC.armor.bare(s, 1);
              note(rival.name + " hits you for " + t.dmg + (t.crit ? " (critical)" : "") + ".");
            } else {
              note(rival.name + " misses you.");
            }
          }
        }
      }

      var outcome = fightSettle(s, rival, myHp, myMaxHp, theirHp, theirMaxHp);
      for (var q = 0; q < outcome.lines.length; q++) note(outcome.lines[q]);
      delete outcome.lines;
      outcome.log = log.slice(-40);
      outcome.hp = hpAt.slice(-40);
      return outcome;
    },

    buy: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      var price = itemPrice(s, a.id);
      var shelfShop = null;
      if (a.source !== "abroad") {
        // The shop page knows which counter it is standing at; a bare buy
        // action comes off the first shelf that stocks the item.
        shelfShop = a.shop && SHOPS[a.shop] && SHOPS[a.shop].indexOf(a.id) >= 0 ? a.shop : shopOfItem(a.id);
        if (shelfShop) {
          var have = shopHave(s, shelfShop, a.id);
          if (have < qty) {
            fail(have <= 0
              ? item.name + " is sold out at " + shelfShop + ". Next one in " +
                Math.max(1, Math.ceil(shopNextMs(s, shelfShop, a.id) / MIN)) + "m."
              : "Only " + have + " " + item.name + " left on the " + shelfShop + " shelf.");
          }
        }
      }
      if (a.source === "abroad") {
        if (!abroad(s)) fail("You are not abroad.");
        var dest = null;
        for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === s.player.travel.dest) dest = DESTS[i];
        if (!dest) fail("Unknown destination.");
        var entry = null;
        for (var j = 0; j < dest.items.length; j++) if (dest.items[j].id === a.id) entry = dest.items[j];
        if (!entry) fail("They do not sell that here.");
        price = Math.max(1, Math.round(entry.price * (itemPrice(s, a.id) / item.price)));
        if ((s.player.travel.bag || []).reduce(function (n, x) { return n + x.qty; }, 0) + qty > TRAVEL_CAP) fail("Your bag only holds " + TRAVEL_CAP + " items.");
        // What a country has on the table is finite. This is the whole reason a
        // route cannot be ground from dawn to dusk: the flight is the clock, and
        // so is the refill.
        var onShelf = destHave(s, a.id);
        if (onShelf < qty) {
          fail(onShelf <= 0
            ? "There are no " + item.name + " left in " + dest.name + ". The next one is out in " + Math.max(1, Math.ceil(destNextMs(s, a.id) / MIN)) + "m."
            : "Only " + onShelf + " " + item.name + " left in " + dest.name + ".");
        }
      }
      var total = price * qty;
      if (s.player.cash < total) fail("Not enough cash.");
      s.player.cash -= total;
      if (a.source === "abroad") {
        addItem(s.player.travel.bag, a.id, qty);
        var abroadRow = destShelf(s, a.id);
        abroadRow.qty = Math.max(0, (abroadRow.qty || 0) - qty);
        if (abroadRow.qty < destStockCfg(a.id).cap && !(abroadRow.at > 0)) abroadRow.at = Date.now();
      } else giveItem(s, a.id, qty);
      if (shelfShop) {
        var shelf = shopShelf(s, shelfShop, a.id);
        shelf[a.id] = Math.max(0, shelf[a.id] - qty);
      }
      // Buying abroad drains a foreign table, not the city's shelves, so the
      // home mark barely notices. Importing used to be the biggest demand
      // signal in the game, which is exactly why a repeat flight paid more
      // every time instead of costing more.
      trade(s, a.id, 1, qty, a.source === "abroad" ? 0.35 : 1);
      logEvent(s, "money", "Bought " + qty + "x " + item.name + " for " + fmt(total) + ".");
      return { item: a.id, qty: qty, cost: total };
    },

    sell: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (a.source === "abroad") fail("Sell it when you get home.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      if (qtyOf(s, a.id) < qty) fail("You do not have that many.");
      var each = sellPrice(s, a.id);
      takeItem(s.player.inventory, a.id, qty);
      trade(s, a.id, -1, qty);
      s.player.cash += each * qty;
      s.player.stats.sold += qty;
      missionAdd(s, "sold", qty);
      logEvent(s, "money", "Sold " + qty + "x " + item.name + " for " + fmt(each * qty) + ".");
      checkLevel(s);
      checkAwards(s);
      return { cash: each * qty };
    },

    useItem: function (s, a) {
      /* M26: a cell refuses every use but the Lawyer's Business Card. RC.jail
         owns the rule; this screen only asks it, so both item lists agree. */
      if (RC.jail && RC.jail.inJail(s)) {
        if (a.id === RC.jail.CARD_ID) return RC.jail.lawyerCard(s);
        fail("You cannot use items in a cell.");
      }
      if (RC.jail && a.id === RC.jail.CARD_ID) fail("You can use that only in a cell.");
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (qtyOf(s, a.id) < 1) fail("You do not have one.");
      var p = s.player;
      if (item.cat === "weapon") { p.equipped.weapon = a.id; return { equipped: a.id }; }
      if (item.cat === "armor") { p.equipped.armor = a.id; return { equipped: a.id }; }
      if (item.cat === "collectible") fail("Collectibles cannot be used. Sell them from the Items page.");
      if (item.smokeCover) {
        // The slot holds one temp item. A second one popped over the top of a
        // loaded grenade would be billed and then thrown away with it.
        if ((p.smoke || 0) > 0) fail(item.name + " is already loaded. Throw it in a fight first.");
        // The count lives on the player and is spent by the attack handler, so
        // it can never be banked, sold on, or stacked.
        p.smoke = 1;
        takeItem(p.inventory, a.id, 1);
        logEvent(s, "good", "Popped a " + item.name + ". Fifteen seconds of cover in the next fight.");
        return { item: a.id, smoke: p.smoke };
      }
      if (!itemUseHasEffect(s, item)) fail("Max cap hit. " + item.name + " would change nothing right now.");
      var eff = itemEffect(a.id);
      var now = Date.now();
      /* One booster clock for drinks, alcohol and candy, one clock per drug,
         both read from the module so the button and the roll agree. */
      if (eff.drug) {
        var drugUntil = (p.activeDrugs || {})[a.id] || 0;
        if (drugUntil > now) {
          fail("That one is still working. " + Math.max(1, Math.ceil((drugUntil - now) / MIN)) + "m left.");
        }
      } else if (RC.items.BOOSTER[eff.type] && !RC.items.boosterReady(s, now)) {
        fail("The booster is still working. " +
          Math.max(1, Math.ceil(RC.items.boosterLeft(s, now) / MIN)) + "m left.");
      }
      /* Torn's medical clock: every kit feeds the one timer, and a player at or
         over the 6 hour ceiling waits for it to fall back under. */
      if (eff.medAdd && !RC.items.medicalReady(s, now)) {
        fail("The doctor will not see you again yet. " +
          hospitalText(RC.items.medicalLeft(s, now)) + " left.");
      }

      takeItem(p.inventory, a.id, 1);
      if (eff.lifePct) {
        p.life = Math.min(maxLife(s), p.life + (maxLife(s) * eff.lifePct) / 100);
        p.stats.meds += 1;
      }
      if (eff.minutes && p.hospitalUntil > now) {
        p.hospitalUntil = Math.max(now, p.hospitalUntil - eff.minutes * MIN);
        if (p.hospitalUntil <= now + 500) { p.hospitalUntil = 0; p.life = Math.max(p.life, maxLife(s) * 0.5); }
      }
      if (eff.medAdd) RC.items.addMedical(s, eff.medAdd, now);
      if (eff.energy) p.energy = clamp(p.energy + eff.energy, 0, RC.clock.ENERGY_STORAGE);
      var doseHappy = eff.happyMax ? eff.happyMin + Math.random() * (eff.happyMax - eff.happyMin) : eff.happy;
      if (doseHappy) p.happiness = clamp(p.happiness + Math.round(doseHappy), 0, HAPPY_TEMP_MAX);
      var doseNerve = eff.nerveMax ? eff.nerveMin + Math.random() * (eff.nerveMax - eff.nerveMin) : eff.nerve;
      if (doseNerve) p.nerve = clamp(p.nerve + Math.round(doseNerve), 0, 100);
      if (eff.drug) {
        var lo = eff.cooldown, hi = Math.max(lo, eff.cooldownMax || lo);
        p.drugsTaken = (p.drugsTaken || 0) + 1;
        p.addiction[a.id] = Math.min(100, (p.addiction[a.id] || 0) + eff.addiction);
        p.activeDrugs = p.activeDrugs || {};
        p.activeDrugs[a.id] = now + Math.round(lo + Math.random() * (hi - lo)) * MIN;
      } else if (RC.items.BOOSTER[eff.type]) {
        p.boosterUntil = Math.max(now, p.boosterUntil || 0) + RC.items.BOOSTER[eff.type] * MIN;
      }
      logEvent(s, "good", "Used " + item.name + ".");
      checkLevel(s);
      checkAwards(s);
      return { item: a.id };
    },

    equipItem: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (qtyOf(s, a.id) < 1) fail("You do not own that.");
      if (item.cat === "weapon") s.player.equipped.weapon = a.id;
      else if (item.cat === "armor") s.player.equipped.armor = a.id;
      else fail("That cannot be equipped.");
      logEvent(s, "info", "Equipped " + item.name + ".");
      return {};
    },

    listItem: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      var price = Math.max(1, Math.floor(a.price || itemPrice(s, a.id)));
      if (qtyOf(s, a.id) < qty) fail("You do not have that many.");
      if (s.player.equipped.weapon === a.id || s.player.equipped.armor === a.id) fail("Unequip it first.");
      takeItem(s.player.inventory, a.id, qty);
      s.listings.unshift({
        listingId: uid("l"), sellerId: s.player.id, itemId: a.id, qty: qty, unitPrice: price,
        sellerName: s.player.name, mine: true, at: Date.now(), sellsAt: 0
      });
      trade(s, a.id, -1, qty, 0.6);
      logEvent(s, "money", "Listed " + qty + "x " + item.name + " at " + fmt(price) + " each.");
      return {};
    },

    cancelListing: function (s, a) {
      var listing = null, idx = -1;
      for (var i = 0; i < s.listings.length; i++) if (s.listings[i].listingId === a.listingId) { listing = s.listings[i]; idx = i; }
      if (!listing || !listing.mine) fail("That is not your listing.");
      giveItem(s, listing.itemId, listing.qty);
      s.listings.splice(idx, 1);
      trade(s, listing.itemId, 1, listing.qty, 0.4);
      logEvent(s, "info", "Listing cancelled. Items returned to your bag.");
      return {};
    },

    buyListing: function (s, a) {
      var listing = null, idx = -1;
      for (var i = 0; i < s.listings.length; i++) if (s.listings[i].listingId === a.listingId) { listing = s.listings[i]; idx = i; }
      if (!listing) fail("That listing is gone.");
      if (listing.mine) fail("That is yours.");
      var qty = clamp(Math.floor(a.qty || 1), 1, listing.qty);
      var total = listing.unitPrice * qty;
      /* M23: Black Friday takes a bazaar listing down to $1 for the day. */
      if (listing.place === "bazaar" && RC.events) total = RC.events.bazaarPrice(s, total);
      if (s.player.cash < total) fail("Not enough cash.");
      if (abroad(s)) fail("Your bag is with you, not your locker.");
      s.player.cash -= total;
      giveItem(s, listing.itemId, qty);
      trade(s, listing.itemId, 1, qty);
      listing.qty -= qty;
      if (listing.qty <= 0) s.listings.splice(idx, 1);
      logEvent(s, "money", "Bought " + qty + "x " + ITEMS[listing.itemId].name + " from " + listing.sellerName + " for " + fmt(total) + ".");
      /* M23: accepting a market listing is a trade; a bazaar listing keeps its
         own type, which the bazaar screen already reads. */
      if (RC.events) RC.events.append(s, listing.place === "bazaar" ? "bazaar" : "trade",
        "You bought " + qty + "x " + ITEMS[listing.itemId].name +
        " from " + listing.sellerName + " for " + fmt(total) + ".",
        { data: { place: listing.place, item: listing.itemId } });
      return { qty: qty, cost: total };
    },

    /* M17: the job verbs (interview, takeJob, quitJob, promote, jobSpecial)
       belong to systems/jobs.js. They answer through RC.actions, so this file
       keeps no second copy of them. */

    startTravel: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      if (inJail(s) || inHospital(s)) fail("You cannot fly right now.");
      if (s.player.level < TRAVEL_LEVEL) fail("Passport control says level " + TRAVEL_LEVEL + ".");
      if (s.player.travel) fail("You already have a flight booked.");
      var dest = null;
      for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === a.id) dest = DESTS[i];
      if (!dest) fail("Unknown destination.");
      if (s.player.cash < TRAVEL_COST) fail("Tickets cost " + fmt(TRAVEL_COST) + ".");
      s.player.cash -= TRAVEL_COST;
      var mins = dest.minutes;
      s.player.travel = { dest: dest.id, phase: "outbound", endsAt: Date.now() + mins * MIN, bag: [] };
      logEvent(s, "info", "Booked a flight to " + dest.name + ".");
      return {};
    },

    returnHome: function (s) {
      if (!s.player.travel || s.player.travel.phase !== "abroad") fail("You are not abroad.");
      var dest = null;
      for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === s.player.travel.dest) dest = DESTS[i];
      var mins = dest ? dest.minutes : 10;
      s.player.travel.phase = "inbound";
      s.player.travel.endsAt = Date.now() + mins * MIN;
      logEvent(s, "info", "Flying home. Wheels up.");
      return {};
    },

    /* The exchange centre. One of every foreign item, all fifteen, becomes a
       manifest worth SET_COINS. The goods are destroyed: this is the sink the
       whole travel loop hangs on, and the reason a full tour is worth flying
       rather than a reason to farm one cheap shelf. */
    exchangeSet: function (s, a) {
      if (s.player.level < MERC_LEVEL) fail("The exchange centre wants level " + MERC_LEVEL + ".");
      if (abroad(s)) fail("The manifest desk is at home.");
      var i, missing = 0;
      for (i = 0; i < SET_ITEMS.length; i++) if (qtyOf(s, SET_ITEMS[i]) < 1) missing++;
      if (missing > 0) {
        fail("A manifest is one of each of the " + SET_ITEMS.length + " foreign items. You are missing " + missing + ".");
      }
      for (i = 0; i < SET_ITEMS.length; i++) {
        takeItem(s.player.inventory, SET_ITEMS[i], 1);
        // Handing the goods over is a sale to the desk, not to the city, so the
        // home price cools only a little.
        trade(s, SET_ITEMS[i], -1, 1, 0.4);
      }
      var m = mercOf(s);
      m.coins += SET_COINS;
      m.sets += 1;
      logEvent(s, "good", "Exchanged a full manifest for " + SET_COINS + " Mercenary Coins.");
      return { coins: SET_COINS, sets: m.sets, balance: m.coins };
    },

    /* Buying a commission is the only way gear enters the world. The price
       climbs 10% with every piece made and the design closes at its cap, so the
       first buyer of a run captures the spread and the last pays fair value. */
    buyGear: function (s, a) {
      var g = GEAR[a.key];
      if (!g) fail("No such commission.");
      if (s.player.level < MERC_LEVEL) fail("The armoury wants level " + MERC_LEVEL + ".");
      if (abroad(s)) fail("The armoury does not ship abroad.");
      var m = mercOf(s);
      var made = gearMade(s, g.key), cap = gearCap(s);
      if (made >= cap) {
        fail("That commission is closed: " + made + " of " + cap + " made. Exchange manifests to open another slot.");
      }
      var cost = gearCost(s, g.key);
      if (m.coins < cost) fail("That commission costs " + cost + " Mercenary Coins. You have " + m.coins + ".");
      m.coins -= cost;
      m.made[g.key] = made + 1;
      var piece = { serial: uid("g"), key: g.key, paid: cost, service: 0, at: Date.now(),
        roll: Math.round(Math.random() * QUALITY_ROLL * 10000) / 100 };
      m.gear.push(piece);
      logEvent(s, "good", "Commissioned a " + g.name + " for " + cost + " Mercenary Coins.");
      return { piece: piece, coins: m.coins };
    },

    /* Gear never sells for cash. It comes back as coins, at 70% of what it cost
       plus up to half again for the fights it won, so the armory can be raided
       for a different build without ever minting a dollar. */
    sellGear: function (s, a) {
      var m = mercOf(s);
      var piece = gearPiece(s, a.serial);
      if (!piece) fail("You do not own that piece.");
      var back = gearRefund(piece);
      var idx = m.gear.indexOf(piece);
      m.gear.splice(idx, 1);
      m.coins += back;
      for (var ek in m.equipped) if (m.equipped[ek] === piece.serial) m.equipped[ek] = null;
      logEvent(s, "money", "Traded a " + GEAR[piece.key].name + " back for " + back + " Mercenary Coins.");
      return { coins: back, balance: m.coins };
    },

    equipGear: function (s, a) {
      var m = mercOf(s);
      var piece = gearPiece(s, a.serial);
      if (!piece) fail("You do not own that piece.");
      var g = GEAR[piece.key];
      if (!g) fail("Unknown piece.");
      var slot = gearSlotId(g);
      m.equipped[slot] = m.equipped[slot] === piece.serial ? null : piece.serial;
      logEvent(s, "info", (m.equipped[slot] ? "Equipped " : "Stowed ") + g.name + ".");
      return { equipped: m.equipped };
    },

    rehab: function (s) {
      if (!abroad(s) || s.player.travel.dest !== "switzerland") fail("The clinic is in Switzerland.");
      if (s.player.cash < REHAB_COST) fail("The clinic wants " + fmt(REHAB_COST) + " up front.");
      s.player.cash -= REHAB_COST;
      s.player.happiness = happyBase(s);
      s.player.addiction = {};
      s.player.consumeAt = {};
      logEvent(s, "good", "The clinic restored your happiness to " + Math.round(happyBase(s)).toLocaleString("en-US") + ".");
      return {};
    },

    joinFaction: function (s, a) {
      var f = null;
      for (var i = 0; i < FACTIONS.length; i++) if (FACTIONS[i].id === a.id) f = FACTIONS[i];
      if (!f) fail("Unknown faction.");
      if (s.player.level < f.req) fail("They want level " + f.req + ".");
      if (s.player.faction === f.id) fail("You are already a member.");
      s.player.faction = f.id;
      missionAdd(s, "faction", 1);
      logEvent(s, "good", "You joined " + f.name + ".");
      addNews(s, "New blood on the docks", f.name + " recruited a new face today. Nobody would say whose.");
      return {};
    },

    leaveFaction: function (s) {
      s.player.faction = null;
      s.player.chain = 0;
      logEvent(s, "info", "You left your faction. You are running alone.");
      return {};
    },

    bail: function (s) {
      if (!inJail(s)) fail("You are not in jail.");
      var now = Date.now();
      var cost = bailCost(s, now);
      if (s.player.cash < cost) fail("Bail is " + fmt(cost) + ".");
      s.player.cash -= cost;
      s.player.jailUntil = 0;
      logEvent(s, "money", "Paid " + fmt(cost) + " bail and walked out the front door.");
      return {};
    },

    /* Walking up to the desk with the money instead of the bolt cutters:
       nobody gets hurt, nobody gets a bounty, and the prisoner is out. */
    bailOut: function (s, a) {
      if (inJail(s)) fail("You cannot pay bail from inside.");
      if (s.player.hospitalUntil > Date.now()) fail("You are in hospital.");
      if (abroad(s)) fail("You are out of the country.");
      var prisoner = null, idx = -1;
      for (var i = 0; i < s.prisoners.length; i++) if (s.prisoners[i].id === a.prisonerId) { prisoner = s.prisoners[i]; idx = i; }
      if (!prisoner) fail("They have already been released.");
      var cost = bailFor(prisoner, Date.now());
      if (s.player.cash < cost) fail("That bail is " + fmt(cost) + ".");
      s.player.cash -= cost;
      s.prisoners.splice(idx, 1);
      logEvent(s, "money", "Paid " + fmt(cost) + " bail for " + prisoner.name + ". They walked out the front door.");
      return { cash: cost, name: prisoner.name };
    },

    bust: function (s, a) {
      if (inJail(s)) fail("You cannot bust anyone from inside.");
      if (s.player.hospitalUntil > Date.now()) fail("You are in hospital.");
      if (abroad(s)) fail("You are out of the country.");
      if (s.player.nerve < BUST_SKILL.nerveCost) fail("A bust costs " + BUST_SKILL.nerveCost + " nerve.");
      var prisoner = null, idx = -1;
      for (var i = 0; i < s.prisoners.length; i++) if (s.prisoners[i].id === a.prisonerId) { prisoner = s.prisoners[i]; idx = i; }
      if (!prisoner) fail("They have already been released.");
      var need = bustNeed(prisoner, Date.now());
      if (bustLevel(s) < need) {
        fail("Level " + need + " needed.");
      }
      s.player.nerve -= BUST_SKILL.nerveCost;
      var chance = bustChance(s, prisoner, Date.now());
      var success = Math.random() * 100 < chance;
      if (success) {
        var reward = prisoner.reward;
        s.player.cash += reward;
        s.player.xp += Math.round(25 + prisoner.level * 6);
        s.player.stats.busts += 1;
        s.prisoners.splice(idx, 1);
        missionAdd(s, "busts", 1);
        logEvent(s, "money", "Busted " + prisoner.name + " out for " + fmt(reward) + ".");
        checkLevel(s);
        checkAwards(s);
        return { success: true, cash: reward };
      }
      /* Caught at the wall with the bolt cutters: they stay inside and you go
         down beside them for half of what they still owe, between an hour and
         three - Torn's rule for a bungled bust. */
      var left = Math.max(0, prisoner.until - Date.now());
      var jailedMs = clamp(Math.round(left / 2), 1 * HOUR, 3 * HOUR);
      s.player.jailUntil = Date.now() + jailedMs;
      s.player.jailSince = Date.now();
      s.player.bustUntil = 0;
      s.player.stats.jailed += 1;
      logEvent(s, "bad", "Caught trying to bust " + prisoner.name +
        " out. They are still inside and you went down for " + Math.round(jailedMs / MIN) + " minutes.");
      checkAwards(s);
      return { success: false, cash: 0, jailedMs: jailedMs };
    },

    /* Walking the ward and putting your hands on somebody the street left for
       dead. The work costs energy whether it lands or not, but a failure takes
       no points and leaves the patient exactly where they were. */
    revive: function (s, a) {
      if (inJail(s)) fail("You cannot reach the ward from inside.");
      if (s.player.hospitalUntil > Date.now()) fail("You are in hospital.");
      if (abroad(s)) fail("You are out of the country.");
      if ((s.player.reviveUntil || 0) > Date.now()) {
        fail("The ward has you cooling off for another " +
          Math.max(1, Math.ceil((s.player.reviveUntil - Date.now()) / MIN)) + " minutes.");
      }
      if (s.player.energy < REVIVE_SKILL.energy) {
        fail("A revive costs " + REVIVE_SKILL.energy + " energy and you have " + Math.floor(s.player.energy) + ".");
      }
      var patient = null, i;
      for (i = 0; i < s.rivals.length; i++) {
        if (s.rivals[i] && s.rivals[i].id === a.rivalId) patient = s.rivals[i];
      }
      if (!patient || patient.status !== "hospital") fail("They are not on the ward.");
      s.player.energy -= REVIVE_SKILL.energy;
      var chance = reviveChance(s, patient, Date.now());
      if (Math.random() * 100 < chance) {
        // Off the bed, out of the ward, back on their feet: whoever it was,
        // rival or not, they walk out of here on their own. The next try on the
        // same body carries the repeat penalty.
        if (!s.player.revivesOn) s.player.revivesOn = {};
        var prior = s.player.revivesOn[patient.id];
        s.player.revivesOn[patient.id] = {
          at: Date.now(),
          n: prior && Date.now() - prior.at <= REVIVE_PENALTY_WINDOW ? prior.n + 1 : 1
        };
        patient.status = "ok";
        patient.until = 0;
        patient.since = 0;
        if (patient.hospitalUntil) patient.hospitalUntil = 0;
        patient.revivedAt = Date.now();
        var earned = reviveEarn(s);
        logEvent(s, "good", "Revived " + patient.name + " off the hospital." +
          (earned.up ? " Revive level " + earned.level + "." : ""));
        checkAwards(s);
        return { success: true, name: patient.name, chance: chance,
          level: earned.level, points: earned.points, up: earned.up, cooldown: 0 };
      }
      /* A miss still costs the energy, and the hands need five minutes before
         they are steady enough to try anybody again. */
      s.player.reviveUntil = Date.now() + REVIVE_SKILL.cooldown;
      logEvent(s, "info", "Could not revive " + patient.name + " in the hospital. " +
        REVIVE_SKILL.energy + " energy spent.");
      return { success: false, name: patient.name, chance: chance,
        level: reviveLevel(s), points: revivePoints(s), cooldown: s.player.reviveUntil };
    },

    takeContract: function (s, a) {
      var offer = offerById(s, a.id);
      if (!offer) fail("That contract is no longer on the board.");
      var agent = agentOf(s, offer.agentId);
      if (!agent) fail("That agent has left the city.");
      if (agentStanding(s, agent.id) < offer.need) {
        fail("You need " + offer.need + " standing with " + agent.name + " for that contract.");
      }
      if (offer.taken) fail("You already took that contract.");
      if (s.contract) fail("Finish the contract you are on first.");
      offer.taken = true;
      s.contract = {
        id: offer.id, agentId: offer.agentId, name: offer.name, counter: offer.counter,
        target: offer.target, base: contractCount(s, offer.counter), progress: 0,
        cash: offer.cash, xp: offer.xp, standing: offer.standing
      };
      logEvent(s, "info", "Contract taken: " + offer.name + " for " + agent.name + ".");
      return { contract: s.contract };
    },

    claimContract: function (s) {
      var c = s.contract;
      if (!c) fail("You have no contract.");
      var done = contractCount(s, c.counter) - c.base;
      if (done < c.target) fail("That contract is not finished.");
      s.player.cash += c.cash;
      s.player.xp += c.xp;
      var agent = agentOf(s, c.agentId);
      if (agent) agent.standing = (agent.standing || 0) + c.standing;
      s.contract = null;
      logEvent(s, "money", "Contract complete: " + c.name + " (+" + fmt(c.cash) + ", +" + c.xp + " XP, +" + c.standing + " standing).");
      checkLevel(s);
      checkAwards(s);
      return {};
    },

    claimMission: function (s) {
      var m = MISSIONS[s.mission.idx];
      if (!m) fail("Nothing left on the list.");
      if (s.mission.progress < m.target) fail("That mission is not finished.");
      s.player.cash += m.cash;
      s.player.xp += m.xp;
      if (m.item) giveItem(s, m.item, 1);
      s.mission.idx += 1;
      s.mission.progress = 0;
      logEvent(s, "money", "Mission complete: " + m.name + " (+" + fmt(m.cash) + ", +" + m.xp + " XP).");
      if (s.mission.idx === MISSIONS.length) {
        addNews(s, "The agents have nothing left to ask", "Every favour on the books is settled. What happens next is entirely " + s.player.name + "'s idea.");
      }
      checkLevel(s);
      checkAwards(s);
      return {};
    },

    /* M11: systems/merits.js owns the twenty-seven upgrades and the price
       ladder. This key only forwards the module's own action. */
    buyMeritUpgrade: function (s, a) {
      try {
        return RC.merits.buy(s, a.id || a.merit);
      } catch (err) {
        // The module refuses with its own Fail type; this door only knows the
        // shim's, so rethrow in the shape the API already prints.
        if (err instanceof RC.util.Fail) fail(err.message);
        throw err;
      }
    }
    ,
    /* ---- The Rift Exchange ---- */
    stockBuy: function (s, a) {
      if (busy(s)) fail(busy(s));
      var d = stockDef(a.id);
      if (!d) fail("No company trades under that ticker.");
      var x = exchangeOf(s), row = stockRowOf(s, d);
      // A buy made by hand pays the full rate on the way in, whichever side
      // opened the rest of the position: only the desk's own legs get half.
      var rate = stockFeeRate(d, "player");
      var qty = Math.floor(Number(a.qty) || 0);
      if (a.frac > 0) {
        // The button's percentage is a slice of the cash on hand, so the desk's share cap
        // (meant for a typed share count) does not clip it; 100% simply spends all of it.
        var per = row.p * (1 + rate);
        qty = per > 0 ? Math.floor((stockCashOnHand(s) * a.frac) / per) : 0;
      }
      if (!(qty > 0)) fail(a.frac > 0 ? "That is not enough cash for a single " + d.ticker + "." : "Pick how many shares to buy.");
      if (!(a.frac > 0) && qty > STOCK_MAX_ORDER) fail("The desk fills at most " + STOCK_MAX_ORDER.toLocaleString("en-US") + " shares in one order.");
      var gross = row.p * qty;
      var fee = Math.round(gross * rate * 100) / 100;
      var total = Math.round((gross + fee) * 100) / 100;
      // A 100% order is sized from the cash, so trim until the fee fits too.
      while (qty > 1 && total > s.player.cash) {
        qty -= 1;
        gross = row.p * qty;
        fee = Math.round(gross * rate * 100) / 100;
        total = Math.round((gross + fee) * 100) / 100;
      }
      if (s.player.cash < total) fail("That order costs " + fmt(total) + " with the broker's fee. You are carrying " + fmt(s.player.cash) + ".");
      s.player.cash = Math.round(s.player.cash - total);
      var h = x.shares[d.id] || (x.shares[d.id] = { qty: 0, cost: 0 });
      h.qty += qty;
      h.cost = Math.round((h.cost + total) * 100) / 100;
      logEvent(s, "money", "Exchange: bought " + qty + " " + d.ticker + " at " + fmt(row.p) + ". Paid " + fmt(total) + ", broker fee " + fmt(fee) + ".");
      return { id: d.id, qty: qty, price: row.p, fee: fee, total: total };
    },

    stockSell: function (s, a) {
      if (busy(s)) fail(busy(s));
      var d = stockDef(a.id);
      if (!d) fail("No company trades under that ticker.");
      var x = exchangeOf(s), row = stockRowOf(s, d);
      var h = x.shares[d.id], held = h ? h.qty : 0;
      if (!(held > 0)) fail("You hold no " + d.ticker + ".");
      var qty = a.all ? held : Math.floor(Number(a.qty) || 0);
      if (a.frac > 0) qty = Math.max(1, Math.floor(held * a.frac));
      if (!(qty > 0)) fail("Pick how many shares to sell.");
      if (qty > held) fail("You hold " + held + " " + d.ticker + ".");
      var gross = row.p * qty;
      var fee = Math.round(gross * stockFeeRate(d, stockHoldRate(h.by)) * 100) / 100;
      var net = Math.round((gross - fee) * 100) / 100;
      var avg = h.cost / held;
      s.player.cash = Math.round(s.player.cash + net);
      stockHistoryPush(s, { stock: d.id, side: "long", qty: qty, entry: avg,
        exitPrice: row.p, pl: net - avg * qty, fee: fee, by: "player", kind: "manual" });
      h.qty -= qty;
      h.cost = h.qty > 0 ? Math.round((h.cost - avg * qty) * 100) / 100 : 0;
      if (h.qty <= 0) delete x.shares[d.id];
      logEvent(s, "money", "Exchange: sold " + qty + " " + d.ticker + " at " + fmt(row.p) + ". Banked " + fmt(net) + ", broker fee " + fmt(fee) + ".");
      return { id: d.id, qty: qty, price: row.p, fee: fee, net: net };
    },

    // Sell shares you do not own. The desk wants a margin in cash behind the
    // position before it borrows anything.
    stockShort: function (s, a) {
      if (busy(s)) fail(busy(s));
      var d = stockDef(a.id);
      if (!d) fail("No company trades under that ticker.");
      var row = stockRowOf(s, d);
      var qty = Math.floor(Number(a.qty) || 0);
      if (a.frac > 0) qty = Math.floor((s.player.cash * a.frac) / row.p);
      if (!(qty > 0)) fail(a.frac > 0 ? "That is not enough cash for a single " + d.ticker + "." : "Pick how many shares to short.");
      if (qty > STOCK_MAX_ORDER) fail("The desk fills at most " + STOCK_MAX_ORDER.toLocaleString("en-US") + " shares in one order.");
      var margin = Math.round(row.p * qty * STOCK_MARGIN);
      if (s.player.cash < margin) fail("That short needs " + fmt(margin) + " in cash behind it. You are carrying " + fmt(s.player.cash) + ".");
      var done = stockShortOpen(s, d, row, qty, "short sale");
      if (!done) fail("The desk could not borrow those shares.");
      return done;
    },

    stockCover: function (s, a) {
      if (busy(s)) fail(busy(s));
      var d = stockDef(a.id);
      if (!d) fail("No company trades under that ticker.");
      var x = exchangeOf(s), row = stockRowOf(s, d), sh = x.shorts[d.id], held = sh ? sh.qty : 0;
      if (!(held > 0)) fail("You are not short " + d.ticker + ".");
      var qty = a.all ? held : Math.floor(Number(a.qty) || 0);
      if (a.frac > 0) qty = Math.max(1, Math.floor(held * a.frac));
      if (!(qty > 0)) fail("Pick how many shares to buy back.");
      if (qty > held) qty = held;
      var done = stockShortCover(s, d, row, qty, "short cover", "player");
      if (!done) fail("The desk could not buy those shares back.");
      return done;
    },

    // Close every long and every short the desk is genuinely ahead on: the
    // price it sells at has to cover the commission as well as what was paid,
    // so a position only a few dollars up is left on the book until the move
    // actually clears the fee. The cards and the panel counter price positions
    // the same way, so whatever they paint green is what the buttons close.
    stockCloseProfitLong: function (s) {
      if (busy(s)) fail(busy(s));
      var x = exchangeOf(s), ids = [], id, i, closed = 0, made = 0;
      for (id in x.shares) if (x.shares[id] && x.shares[id].qty > 0) ids.push(id);
      for (i = 0; i < ids.length; i++) {
        var d = stockDef(ids[i]), row = x.rows[ids[i]], h = x.shares[ids[i]];
        if (!d || !row || !h || !(h.qty > 0)) continue;
        // Taken only once the sale clears the broker's fee as well as the cost.
        if (!(stockLongPl(d, row, h) > 0)) continue;
        var cost = h.cost;
        var out = stockLongSell(s, d, row, h.qty, "profit taken", "player", "profit");
        if (out) { closed++; made += out.net - cost; }
      }
      if (!closed) fail("No long is in profit after commission. Nothing to take.");
      return { closed: closed, pl: Math.round(made * 100) / 100, side: "long" };
    },

    stockCloseProfitShort: function (s) {
      if (busy(s)) fail(busy(s));
      var x = exchangeOf(s), ids = [], id, i, closed = 0, made = 0;
      for (id in x.shorts) if (x.shorts[id] && x.shorts[id].qty > 0) ids.push(id);
      for (i = 0; i < ids.length; i++) {
        var d = stockDef(ids[i]), row = x.rows[ids[i]], sh = x.shorts[ids[i]];
        if (!d || !row || !sh || !(sh.qty > 0)) continue;
        // A short is up only once the tape is far enough under the sale price to
        // pay for buying the shares back and the commission on top of that.
        if (!(stockShortPl(d, row, sh) > 0)) continue;
        var out = stockShortCover(s, d, row, sh.qty, "profit taken", "player", "profit");
        if (out) { closed++; made += out.pl; }
      }
      if (!closed) fail("No short is in profit after commission. Nothing to take.");
      return { closed: closed, pl: Math.round(made * 100) / 100, side: "short" };
    },

    // One of the four working orders: buy limit, buy stop, sell limit, sell stop.
    stockOrder: function (s, a) {
      if (busy(s)) fail(busy(s));
      var d = stockDef(a.id);
      if (!d) fail("No company trades under that ticker.");
      var type = String(a.type || "");
      if (!STOCK_ORDER_LABEL[type]) fail("Pick a buy limit, a buy stop, a sell limit or a sell stop.");
      var qty = Math.floor(Number(a.qty) || 0);
      var price = cents2(Number(a.price) || 0);
      var row = stockRowOf(s, d), x = exchangeOf(s);
      if (!(qty > 0)) fail("Pick how many shares the order is for.");
      if (qty > STOCK_MAX_ORDER) fail("The desk fills at most " + STOCK_MAX_ORDER.toLocaleString("en-US") + " shares in one order.");
      if (!(price > 0)) fail("Give the order a price to work at.");
      var short = !!a.short, cover = !!a.cover;
      if (type === "sell_limit" || type === "sell_stop") {
        var held = (x.shares[d.id] || { qty: 0 }).qty;
        if (short) {
          var margin = Math.round(row.p * qty * STOCK_MARGIN);
          if (s.player.cash < margin) fail("A short of that size needs " + fmt(margin) + " in cash behind it.");
        } else if (held < qty) {
          fail("You hold " + held + " " + d.ticker + ". Pass short:1 to sell shares you do not own.");
        }
      }
      if ((type === "buy_limit" || type === "buy_stop") && cover) {
        var sh = x.shorts[d.id];
        if (!sh || sh.qty < qty) fail("You are short " + (sh ? sh.qty : 0) + " " + d.ticker + ".");
      }
      if (x.orders.length >= STOCK_ORDERS_MAX) fail("The desk holds at most " + STOCK_ORDERS_MAX + " working orders. Cancel one first.");
      var order = stockOrderPush(s, { stock: d.id, type: type, qty: qty, price: price, short: short, cover: cover, by: "player", group: "" });
      if (!order) fail("The desk could not take that order.");
      logEvent(s, "info", "Exchange: " + STOCK_ORDER_LABEL[type] + " on " + qty + " " + d.ticker + " at " + fmt(price) + " is working.");
      return { order: stockOrderPublic(order) };
    },

    stockOrderCancel: function (s, a) {
      var x = exchangeOf(s), keep = [], found = false;
      for (var i = 0; i < x.orders.length; i++) {
        if (x.orders[i].id === a.orderId) { found = true; continue; }
        keep.push(x.orders[i]);
      }
      if (!found) fail("That order is not on the book.");
      x.orders = keep;
      return {};
    },

    stockBot: function (s, a) {
      var x = exchangeOf(s), b = x.bot, i, id;
      // A risk figure comes only from the three copies on the Exchange tab. The
      // plain switch runs the desk as built, so it always comes back to one
      // percent rather than leaving the last appetite in place after a pause.
      var risk = Number(a.risk || 0);
      if (risk) {
        if (STOCK_BOT_RISK.indexOf(risk) === -1) {
          fail("The auto-desk runs at 1%, 5%, 10% or 25% of equity risked a trade.");
        }
        b.risk = risk;
      } else if (Number(a.on)) {
        b.risk = 0;
      }
      b.on = Number(a.on) ? true : false;
      if (!b.on) {
        // A paused desk leaves nothing running: its working orders come off the
        // book and every position it opened is closed at the market, win or
        // lose, so the cash riding the tape is back on the wallet. Nothing is
        // ever held behind a working order, because the desk pays at the fill, so
        // pulling its book frees every dollar it had working.
        var keep = [], pulled = 0;
        for (i = 0; i < x.orders.length; i++) {
          if (x.orders[i].by === "bot") { pulled++; continue; }
          keep.push(x.orders[i]);
        }
        x.orders = keep;
        var ids = [], sold = 0, covered = 0, left = 0, realised = 0;
        // Longs first: their proceeds are what pays to buy a short back in.
        for (id in x.shares) {
          if (!Object.prototype.hasOwnProperty.call(x.shares, id)) continue;
          if (x.shares[id] && x.shares[id].qty > 0 && x.shares[id].kind) ids.push(id);
        }
        for (i = 0; i < ids.length; i++) {
          var d = stockDef(ids[i]), row = x.rows[ids[i]], h = x.shares[ids[i]];
          if (!d || !row || !h || !(h.qty > 0)) continue;
          var avg = h.cost / h.qty;
          var out = stockLongSell(s, d, row, h.qty, "the desk was switched off", "bot", "pause");
          if (!out) continue;
          sold++;
          realised += out.net - avg * out.qty;
        }
        ids = [];
        for (id in x.shorts) {
          if (!Object.prototype.hasOwnProperty.call(x.shorts, id)) continue;
          if (x.shorts[id] && x.shorts[id].qty > 0 && x.shorts[id].kind) ids.push(id);
        }
        for (i = 0; i < ids.length; i++) {
          var sd = stockDef(ids[i]), srow = x.rows[ids[i]], sh = x.shorts[ids[i]];
          if (!sd || !srow || !sh || !(sh.qty > 0)) continue;
          var want = sh.qty;
          var got = stockShortCover(s, sd, srow, want, "the desk was switched off", "bot", "pause");
          if (!got) { left++; continue; }
          covered++;
          realised += got.pl;
          if (x.shorts[ids[i]] && x.shorts[ids[i]].qty > 0) left++;
        }
        realised = Math.round(realised * 100) / 100;
        b.last = { text: "Auto-desk off: " + sold + " long" + (sold === 1 ? "" : "s") + " and " + covered +
          " short" + (covered === 1 ? "" : "s") + " closed at the market, " + pulled + " working order" +
          (pulled === 1 ? "" : "s") + " pulled" + (left ? " \u00b7 " + left + " short left uncovered" : "") +
          " \u00b7 " + (realised >= 0 ? "+" : "\u2212") + fmt(Math.abs(realised)) + " realised \u00b7 cash " + fmt(s.player.cash), at: Date.now() };
        logEvent(s, "info", "Rift Exchange: " + b.last.text + ".");
      } else {
        b.step = 0;
        b.last = { text: "Auto-desk on: " + Object.keys(BOT_RULES).length + " rules, " + STOCK_BOT.fast + "/" + STOCK_BOT.slow + " trend, " + Math.round(stockBotRiskPct(x) * 1000) / 10 + "% of equity risked a trade.", at: Date.now() };
        logEvent(s, "info", "Rift Exchange: the auto-desk is trading for you.");
      }
      return { on: b.on };
    },

    // The auto-desk is handed the wallet, not the bank: it can lose what it is
    // trading, so it is not allowed to feed itself from the account while it
    // runs. Moving money either way means switching it off first, which closes
    // what it holds at the market and leaves nothing working under the tape.
    bankDeposit: function (s, a) {
      bankMoveGate(s);
      var b = bankOf(s), free = stockCashOnHand(s);
      var amount = a.all ? Math.floor(free) : Math.floor(a.amount || 0);
      if (!(amount > 0)) fail(a.all ? "You have no cash on you." : "Enter an amount to deposit.");
      if (free < amount) fail("You only have " + fmt(free) + " free on you.");
      s.player.cash -= amount;
      b.balance = Math.round((b.balance + amount) * 100) / 100;
      bankTx(s, "in", a.all ? "Deposit all" : "Cash deposit", amount);
      logEvent(s, "money", "Deposited " + fmt(amount) + " at Rift City Mutual.");
      return { balance: b.balance };
    },

    bankWithdraw: function (s, a) {
      bankMoveGate(s);
      var b = bankOf(s);
      // Issue #46: WITHDRAW ALL takes the cents too, so nothing is left behind.
      var amount = a.all ? b.balance : Math.floor(a.amount || 0);
      if (!(amount > 0)) fail(a.all ? "There is nothing in the account to take out." : "Enter an amount to withdraw.");
      if (b.balance < amount) fail("Your current account holds " + fmt(b.balance) + ".");
      b.balance = a.all ? 0 : Math.round((b.balance - amount) * 100) / 100;
      s.player.cash = Math.round((s.player.cash + amount) * 100) / 100;
      bankTx(s, "out", a.all ? "Withdraw all" : "Cash withdrawal", -amount);
      logEvent(s, "money", "Withdrew " + fmt(amount) + " from Rift City Mutual.");
      return { cash: s.player.cash };
    },

    bankTransfer: function (s, a) {
      bankMoveGate(s);
      var b = bankOf(s);
      var amount = Math.floor(a.amount || 0);
      if (!(amount > 0)) fail("Enter an amount to send.");
      if (String(a.to || "").trim().toLowerCase() === String(s.player.name).trim().toLowerCase()) {
        fail("You cannot send money to yourself.");
      }
      var to = bankRecipient(s, a.to);
      if (!to) fail("No Rift City Mutual customer answers to that name.");
      var fee = Math.max(BANK_TRANSFER_MIN, Math.round(amount * BANK_TRANSFER_FEE));
      var total = amount + fee;
      if (b.balance < total) fail("You need " + fmt(total) + " in the bank: " + fmt(amount) + " plus the " + fmt(fee) + " fee.");
      b.balance = Math.round((b.balance - total) * 100) / 100;
      bankTx(s, "out", "Transfer to " + to + " (fee " + fmt(fee) + ")", -total);
      b.contacts = [to].concat(b.contacts.filter(function (n) { return n !== to; })).slice(0, 5);
      logEvent(s, "money", "Sent " + fmt(amount) + " to " + to + " for a " + fmt(fee) + " fee.");
      if (Math.random() < 0.35) {
        logEvent(s, "info", to + " sends their regards. Money like that buys a lot of silence.");
      }
      return { amount: amount, fee: fee, to: to };
    },

    bankInvest: function (s, a) {
      bankMoveGate(s);
      var b = bankOf(s);
      var plan = bankPlan(a.plan);
      if (!plan) fail("Unknown plan.");
      var amount = Math.floor(a.amount || 0);
      if (!(amount > 0)) fail("Enter an amount to invest.");
      if (amount < BANK_MIN_INVEST) fail("The minimum is " + fmt(BANK_MIN_INVEST) + ".");
      if (b.balance < amount) fail("Your current account holds " + fmt(b.balance) + ".");
      b.balance = Math.round((b.balance - amount) * 100) / 100;
      var now = Date.now();
      var pos = { id: uid("pos"), plan: plan.id, principal: amount, weeks: plan.lock, openedAt: now, maturesAt: now + plan.lock * WEEK };
      b.positions.push(pos);
      bankTx(s, "in", plan.name + " (" + plan.lock + " weeks)", amount);
      logEvent(s, "money", "Locked " + fmt(amount) + " in a " + plan.name + " for " + plan.lock +
        " weeks. It pays " + fmt(bankPayout(pos, s)) + " when it matures.");
      return { positionId: pos.id, maturesAt: pos.maturesAt, payout: bankPayout(pos, s) };
    },

    bankDivest: function (s, a) {
      bankMoveGate(s);
      var b = bankOf(s), pos = null;
      for (var i = 0; i < b.positions.length; i++) if (b.positions[i].id === a.positionId) pos = b.positions[i];
      if (!pos) fail("That holding is gone.");
      var plan = bankPlan(pos.plan);
      var now = Date.now(), payout, note;
      if (pos.maturesAt && now < pos.maturesAt) {
        payout = Math.round(pos.principal * (1 - BANK_TERM_PENALTY));
        note = "Broke the " + plan.name + " early: the profit is forfeited and 2% of the principal is charged.";
      } else {
        payout = bankPayout(pos, s);
        note = plan.name + " closed at maturity for " + fmt(payout) + ".";
      }
      b.positions = b.positions.filter(function (p) { return p.id !== pos.id; });
      b.balance = Math.round((b.balance + payout) * 100) / 100;
      bankTx(s, "out", plan.name + " closed", payout);
      logEvent(s, "money", note);
      return { payout: payout };
    },
  };

  /* ------------------------------------------------------------------- router */
  function respond(status, body) {
    return new Response(JSON.stringify(body), {
      status: status,
      headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }

  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url ? input.url : "";
    if (url.indexOf("/api/me") === -1 && url.indexOf("/api/action") === -1) {
      return nativeFetch ? nativeFetch(input, init) : Promise.reject(new Error("no fetch"));
    }

    if (url.indexOf("/api/me") !== -1) {
      // Shelves refill while the page is open and watching them. Prices do
      // not: they only move on a tick, so a countdown can tick down on the
      // shop screen without the market drifting just because you looked.
      //
      // Never answer with a throw: the page draws a rejected /api/me as a dead
      // server, and the Retry button only asks again. A fresh city is a better
      // answer than a locked door.
      try {
        var me = getState();
        restockShops(me);
        restockDests(me);
        save(me);
        syncPrices(me);
        syncShops(me);
        return Promise.resolve(respond(200, { state: clientState(me), user: { name: me.player.name || "Player", id: "local" } }));
      } catch (err) {
        /* A read that fails must not cost the player their city. Log one line,
           touch no key: the save and the riftcity.save.v2.backup left by the
           loader both stay as they are, so a reload or a Retry asks again
           instead of finding an empty slot. */
        if (window.console) console.error("[shim] /api/me could not read the save; the save is kept", err);
        var kept = state, keptBody = null;
        if (kept) { try { keptBody = clientState(kept); } catch (e3) { keptBody = null; } }
        if (keptBody) {
          return Promise.resolve(respond(200, { state: keptBody, user: { name: kept.player.name || "Player", id: "local" } }));
        }
        return Promise.resolve(respond(503, { error: "The save could not be read. Reload to try again." }));
      }
    }

    var s = getState();

    var action = null;
    try {
      var raw = init && init.body;
      action = typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      action = null;
    }
    if (!action || !action.action) return Promise.resolve(respond(400, { error: "Bad request." }));

    /* A name this file still owns runs here. A name it does not own is handed
       to the registry, so every action a module registers answers through the
       same door: one tick, one save, one price sync, one reply shape. */
    var fn = ACTIONS[action.action];
    var viaRegistry = !fn && RC.actions.has(action.action);
    if (!fn && !viaRegistry) return Promise.resolve(respond(400, { error: "Unknown action." }));

    var result, ticked, refusal = null;
    try {
      if (viaRegistry) {
        result = RC.actions.apply(s, Object.assign({ a: action.action }, action));
        if (result && result.ok === false) refusal = result.message || result.why || "That did not work.";
      } else {
        result = fn(s, action) || {};
      }
      ticked = tick(s);
    } catch (err) {
      save(s);
      if (err instanceof Fail) return Promise.resolve(respond(400, { error: err.message }));
      if (window.console) console.error("[shim] action failed", action.action, err);
      return Promise.resolve(respond(400, { error: "That did not work." }));
    }
    if (refusal) {
      save(s);
      return Promise.resolve(respond(400, { error: refusal }));
    }
    // A long absence is caught up in slices, so the answer to the action waits
    // for the tape rather than handing back prices from before the catch-up.
    return Promise.resolve(ticked).then(function () {
      save(s);
      syncPrices(s);
      syncShops(s);
      return respond(200, { state: clientState(s), result: result });
    }, function () {
      save(s);
      return respond(400, { error: "That did not work." });
    });
  };

  // There is no account to sign out of locally; keep the form from navigating
  // into a 404 on a static host.
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (form && form.getAttribute && /\/auth\/freebuff\/signout/.test(form.getAttribute("action") || "")) {
      e.preventDefault();
    }
  }, true);

  // A fresh start is useful when a save gets into a bad state.
  try {
    if (/[?&]reset=1/.test(location.search)) {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem("riftcity.page");
    }
  } catch (e) {}

  // The hook above and every screen below install on the way through this file.
  // util.js loads before this file, so the warm-up runs here without waiting.
  // A save the loader cannot read must not stop the screens below from
  // installing: log the error and carry on, with no timer and no retry.
  try {
    getState();
    save(state);
  } catch (err) {
    if (window.console) console.error("[shim] warm-up could not read the save", err);
    state = null;
  }

  // Small hook used by the test harness; the UI never reads it.
  window.__rift = {
    get state() { return state; },
    /* M23: the event log, read from the player's one list. */
    events: {
      entries: function (opts) { return RC.events.entries(state, opts); },
      copy: function (id) { return RC.events.copyEntry(state, id); },
      share: function (id, to) { return RC.events.shareEntry(state, id, to); },
      unread: function () { return RC.events.unreadCount(state); },
      markRead: function () { return RC.events.markRead(state); },
      active: function (at) { return RC.events.activeEvents(state, at); },
      calendar: function () { return RC.events.CALENDAR; }
    },
    /* Test hook: a verb this file still owns, run on the save it is given. */
    perform: function (st, name, body) {
      var fn = ACTIONS[name];
      if (!fn) throw new Error("No such action: " + name);
      var out = fn(st, body || {});
      save(st);
      return out;
    },
    // Every weapon and piece of armour is graded; the grade is the multiplier
    // its damage, accuracy and armour are read through.
    quality: {
      grades: QUALITY,
      of: function (id) {
        var g = qualityGrade(id);
        return { name: g.name, mult: g.mult };
      }
    },
    // Whether a consumable would do nothing at all right now, so its button
    // reads Max cap hit instead of spending it.
    items: {
      capped: function (id) {
        var it = ITEMS[id];
        return !!it && !itemUseHasEffect(state, it);
      }
    },
    // Hospital stays are read in hours now, so the screen and the log use the
    // same wording for them.
    when: function (ms) { return hospitalText(ms); },
    // The figure the home card calls net worth: the wallet, everything that
    // sells for cash, the shares at the tape, the bank and its deposits at
    // their full maturity payout, less what is still owed.
    netWorth: function () { return netWorth(state); },
    // The estate agent's rows come from property.js, so the price the page
    // prints is the price the action charges: one table, one number.
    properties: function () {
      var list = (window.RC && window.RC.property && window.RC.property.PROPERTIES) || [];
      var icon = {
        Shack: "\ud83d\uded6", Trailer: "\ud83d\ude90", Apartment: "\ud83c\udfe2",
        "Semi-Detached House": "\ud83c\udfe1", "Detached House": "\ud83c\udfe0",
        "Beach House": "\ud83c\udfd6", Chalet: "\ud83c\udfd4", Villa: "\ud83c\udfdb",
        Penthouse: "\ud83c\udf03", Mansion: "\ud83c\udfd8", Ranch: "\ud83e\udd20",
        Palace: "\ud83c\udfef", Castle: "\ud83c\udff0", "Private Island": "\ud83c\udfdd"
      };
      return list.map(function (r) {
        return {
          id: r.id,
          name: r.name,
          buy: r.cost,
          happy: r.happy,
          icon: (r.id === "shack" ? icon.Shack : icon[r.name]) || "\ud83c\udfe0",
          blurb: r.upkeep
            ? "Upkeep $" + r.upkeep + " a day. " + r.tier + "."
            : "The city's free bed. " + r.tier + "."
        };
      });
    },
    // The market cards carry their own Buy button, so the pass needs the item
    // behind a card's printed name and the one call the dialog makes.
    itemIndex: function () {
      var out = {}, id;
      for (id in ITEMS) if (ITEMS[id]) out[String(ITEMS[id].name).toLowerCase()] = id;
      return out;
    },
    buyItem: function (id, shop) {
      var body = { action: "buy", id: id, qty: 1, source: "shop" };
      if (shop) body.shop = shop;
      return window.fetch("/api/action", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (r) { return r.json(); });
    },
    hospitalMs: function (taken) { return hospitalMs(taken); },
    exchange: {
      fee: STOCK_FEE,
      stepMs: STOCK_STEP_MS,
      syncMs: STOCK_SYNC_MS,
      maxOrder: STOCK_MAX_ORDER,
      // The money a purchase, a deposit or a repayment may touch: the wallet
      // less any profit still open on a short. The panels draw with it so the
      // buttons and the action agree, and the headline cash stays live.
      cashOnHand: function () { return stockCashOnHand(state); },
      // The total the header paints: the wallet plus the shares at the tape.
      // The Exchange panel draws its "on you" figure with it, so the two
      // screens answer the same question with the same number.
      totalCash: function () { return stockTotalCash(state); },
      // The tape, stepped exactly the way the clock steps it, so a suite can
      // walk a week without waiting a week of real time.
      walk: function (steps) { stockWalk(state, exchangeOf(state), steps); },
      phases: STOCK_PHASES,
      riskGrades: STOCK_RISK,
      list: function () {
        var x = exchangeOf(state);
        return STOCKS.map(function (d) {
          var row = x.rows[d.id], h = x.shares[d.id] || { qty: 0, cost: 0 };
          var sh = x.shorts[d.id] || { qty: 0, entry: 0, cost: 0 };
          return {
            id: d.id, name: d.name, ticker: d.ticker, sector: d.sector, group: d.group,
            risk: d.risk, riskLabel: d.riskLabel,
            base: d.price, min: d.min, max: d.max, price: row.p, prev: row.prev,
            changePct: row.prev ? (row.p - row.prev) / row.prev : 0,
            phase: row.phase, phaseLabel: STOCK_PHASES[row.phase].label, left: row.left,
            hist: row.hist.slice(), headline: row.headline,
            fee: d.fee, dividend: stockDividendOf(d, 1), qty: h.qty, cost: h.cost,
            heldFee: h.qty > 0 ? stockFeeRate(d, stockHoldRate(h.by)) : 0,
            shortQty: sh.qty, shortEntry: sh.entry, shortFee: sh.qty > 0 ? stockFeeRate(d, stockHoldRate(sh.by)) : 0,
            pl: stockLongPl(d, row, h), shortPl: stockShortPl(d, row, sh)
          };
        });
      },
      price: function (id) { var d = stockDef(id); return d ? stockRowOf(state, d).p : 0; },
      held: function (id) { var h = exchangeOf(state).shares[id]; return h ? h.qty : 0; },
      value: function () { return exchangeValue(state); },
      dividend: function (id) { var d = stockDef(id); return d ? stockDividendOf(d, 1) : 0; },
      shorted: function (id) { var h = exchangeOf(state).shorts[id]; return h ? h.qty : 0; },
      orders: function () { return exchangeOf(state).orders.map(stockOrderPublic); },
      bot: function () { return stockBotInfo(state); },
      // The market itself: whether a downturn wave is running, how deep it is
      // meant to go and how far it has gone. Drawn from the save's own seed.
      market: function () {
        var x = exchangeOf(state), b = x.bear;
        if (!b) {
          return { bear: false, nextIn: Math.max(0, Math.round(((x.bearNext || 0) - (x.steps || 0)) * STOCK_STEP_MS)) };
        }
        var dayMs = Math.round((b.until - b.start) / (DAY / STOCK_STEP_MS));
        return {
          bear: true, seed: x.bearSeed,
          day: Math.max(1, Math.min(dayMs, Math.floor((x.steps - b.start) / (DAY / STOCK_STEP_MS)) + 1)),
          days: dayMs, drop: b.drop, headline: b.headline || "",
          progress: clamp((x.steps - b.start) / Math.max(1, b.until - b.start), 0, 1)
        };
      },
      history: function () { return exchangeOf(state).history.slice(); },
      // The session's whole realised figure, from every fill it has taken and
      // not only the ones the capped record still lists.
      realised: function () { return exchangeOf(state).realised; },
      // Everything the closes have banked, so the counter can price the whole
      // session rather than only the trades that are open this minute.
      botCfg: STOCK_BOT,
      margin: STOCK_MARGIN,
      orderTypes: ["buy_limit", "buy_stop", "sell_limit", "sell_stop"]
    },
    happiness: {
      base: function () { return RC.clock.happyBase(state); },
      tempMax: RC.clock.HAPPY_TEMP_MAX
    },
    bank: {
      plans: BANK_PLANS,
      plan: function (id) { return bankPlan(id); },
      invested: function () { return bankInvested(state); },
      value: function (pos) { return bankPositionValue(state, pos); },
      payout: function (pos) { return bankPayout(pos, state); },
      people: function () { return bankPeople(state); },
      /* M22: the weekly rate a plan pays, with the TCI block counted. Reads the
         state handed to it so a test can price a save of its own. */
      rate: function (planId, s) { var p = bankPlan(planId); return p ? bankRate(s || state, p) : 0; },
      accountDaily: BANK_ACCOUNT_DAILY,
      fightMug: FIGHT_MUG_PCT
    },
    mercenary: {
      tiers: GEAR_TIERS,
      kinds: GEAR_KINDS,
      armorKinds: ARMOR_KINDS,
      gear: GEAR,
      setItems: SET_ITEMS,
      setCoins: SET_COINS,
      manifest: SET_ITEMS.map(function (id) {
        var found = null;
        for (var i = 0; i < DESTS.length; i++) {
          for (var j = 0; j < DESTS[i].items.length; j++) {
            if (DESTS[i].items[j].id === id) found = { where: DESTS[i].name, price: DESTS[i].items[j].price };
          }
        }
        return { id: id, name: ITEMS[id].name, home: ITEMS[id].price, dest: found ? found.where : "", abroad: found ? found.price : 0 };
      }),
      level: MERC_LEVEL,
      cost: function (key) { return gearCost(state, key); },
      cap: function () { return gearCap(state); },
      made: function (key) { return gearMade(state, key); },
      refund: function (serial) { var p = gearPiece(state, serial); return p ? gearRefund(p) : 0; },
      bonus: function () { return gearBonus(state); },
      armour: function () { return armourRating(state); },
      price: function (id) { return itemPrice(state, id); },
      have: function (id) { return qtyOf(state, id); },
      dest: function (id) { return { have: destHave(state, id), nextMs: destNextMs(state, id) }; }
    },
    fight: {
      cost: ATTACK_ENERGY,
      // The attack screen lives in its own closure: the turn budget, the body
      // table and the armour readings have to be readable from out there.
      maxTurns: RIFT_COMBAT.maxTurns,
      coverMs: SMOKE_MS,
      tempBuff: function () { return TEMP_BUFFS.smoke; },
      hitParts: function () { return RC.combat.HIT_PARTS.slice(); },
      armour: function () { return Math.round(armourShare(state, "me") * 100); },
      preview: function (id) { return fightPreview(state, id); },
      // The group screen needs its own body and its own weapon boxes before it
      // hands the fight to the server, so both are readable from outside.
      maxLife: function () { return maxLife(state); },
      lanes: function () { return fightLanes(state); },
      // What a group room needs is the rating itself: the worn armory pieces
      // plus any shop suit, which the server reads as the cut on every hit.
      armor: function () {
        var a = ITEMS[state.player.equipped.armor];
        var rating = Math.round((armourRating(state) + itemArmor(a)) * 10) / 10;
        return { name: rating > 0 ? (a ? a.name : "Armory gear") : "No armour", armor: rating };
      },
      item: function (id) {
        var it = ITEMS[id];
        return it ? {
          name: it.name, damage: itemDamage(it), accuracy: itemAccuracy(it), armor: itemArmor(it),
          quality: qualityGrade(id).name, qualityMult: qualityMult(it),
          lane: it.cat === "weapon" ? (WEAPON_CLASS[id] || "") : ""
        } : null;
      },
      itemName: function (id) { return ITEMS[id] ? ITEMS[id].name : String(id || "").replace(/_/g, " "); },
      // The Items page lock asks which items occupy the temp slot rather than
      // hard-coding a name, so the temp weapon section can add its own.
      temps: function () {
        var out = [];
        for (var id in ITEMS) if (ITEMS[id] && ITEMS[id].smokeCover) out.push(id);
        return out;
      }
    },
    /* M14: systems/education.js owns the tree. The screen reads this mapped
       copy, and perks stays an object because the row prints it. */
    education: {
      courses: RC.education.COURSES.map(function (c) {
        return {
          id: c.id, name: c.name, code: c.code, fee: c.fee, days: c.days,
          minutes: (c.days || 0) * 1440, desc: c.outcome || "",
          group: c.degree, req: c.req || [], perks: {}, icon: ""
        };
      }),
      active: function () {
        var c = state.player.education ? RC.education.courseById(state.player.education.id) : null;
        return c;
      },
      activeName: function () {
        var c = state.player.education ? RC.education.courseById(state.player.education.id) : null;
        return c ? c.name : "";
      },
      remainingMs: function () {
        return state.player.education ? Math.max(0, state.player.education.endsAt - Date.now()) : 0;
      },
      reduction: function () { return RC.education.reductionFor(state); }
    },
    /* What each job would pay and how likely it is to land right now. */
    // The Crimes page prints one number per row and pays one bail price, so it
    // asks here instead of keeping a second copy of either rule.
    // M13: systems/crimes.js owns the odds. The screen hands its own row, so
    // the key asks the module and keeps no second copy of the rule.
    crimeChance: function (crime) {
      return Math.round(RC.crimes.successChance(state, crime) * 100);
    },
    /* M13: the Crimes page draws its rows from here, so the list, the order and
       the nerve a click charges are the module's. A field the module does not
       hold (a description, a level requirement, a success base and cap, a cash
       range, XP, a jail risk) stays empty or zero rather than invented. */
    crimes: function () {
      return RC.crimes.CRIMES.map(function (c) {
        return {
          id: c.id,
          name: c.name,
          nerve: RC.crimes.pageNerveCost(c),
          desc: "",
          icon: "",
          category: c.category,
          cap: 0,
          req: 0,
          base: 0,
          cash: [0, 0],
          xp: 0,
          jail: 0
        };
      });
    },
    bailCost: function () { return bailCost(state, Date.now()); },
    crimeOdds: function () {
      var out = {};
      for (var i = 0; i < RC.crimes.CRIMES.length; i++) {
        var c = RC.crimes.CRIMES[i];
        out[c.id] = {
          chance: Math.round(RC.crimes.successChance(state, c) * 100),
          crit: Math.round(RC.crimes.critFailChance(state) * 100),
          category: c.category,
          subcrimes: (c.subcrimes || []).length
        };
      }
      return out;
    },
    skills: {
      list: SKILLS,
      level: function (id) {
        if (id === "bust") return bustLevel(state);
        if (id === "revive") return reviveLevel(state);
        return Math.floor(skillsOf(state)[id] || 0);
      },
      bustLevel: function () { return bustLevel(state); },
      // The jail screen reads its odds and its gate from here, so the number on
      // the row is the same one the roll uses.
      bust: {
        level: function () { return bustLevel(state); },
        points: function () { return bustPoints(state); },
        next: function () { return bustNext(state); },
        progress: function () { return bustProgress(state); },
        chance: function (prisoner) { return bustChance(state, prisoner, Date.now()); },
        served: function (prisoner) { return bustServed(prisoner); },
        bonus: function () { return bustBonus(state); },
        need: function (prisoner) { return bustNeed(prisoner, Date.now()); },
        bail: function (prisoner) { return bailFor(prisoner, Date.now()); },
        nerveCost: BUST_SKILL.nerveCost,
        table: bustTable,
        max: BUST_SKILL.max,
        cap: BUST_MAX_POINTS,
        base: BUST_SKILL.base,
        ceiling: BUST_SKILL.ceiling,
        minutesPerLevel: BUST_SKILL.minutesPerLevel
      },
      all: function () {
        var pts = skillsOf(state), out = {};
        for (var i = 0; i < SKILLS.length; i++) out[SKILLS[i].id] = pts[SKILLS[i].id] || 0;
        return out;
      },
      points: function (id) { return skillsOf(state)[id] || 0; },
      add: function (id, n) {
        var total = awardSkill(state, id, n);
        if (total !== null) save(state);
        return total;
      }
    },
    /* The ward reads its odds and the level it is working towards from here, so
       the number on the button is the same one the roll uses. */
    revive: {
      max: REVIVE_SKILL.max,
      base: REVIVE_SKILL.base,
      ceiling: REVIVE_SKILL.ceiling,
      points: function () { return revivePoints(state); },
      level: function () { return reviveLevel(state); },
      cost: function (level) { return reviveCost(level === undefined ? reviveLevel(state) + 1 : level); },
      total: reviveTotal,
      next: function () { return reviveNext(state); },
      cap: REVIVE_MAX_POINTS,
      stepEvery: REVIVE_SKILL.stepEvery,
      chance: function (patient) { return reviveChance(state, patient, Date.now()); },
      energy: REVIVE_SKILL.energy,
      cooldown: function () {
        return Math.max(0, ((state.player && state.player.reviveUntil) || 0) - Date.now());
      },
      table: reviveTable
    },
    /* Points are earned and spent through one module, so a screen reads the
       balance, the ledger and the costs here instead of touching the save. */
    points: {
      of: function () { return pointsOf(state); },
      log: function () { return pointsLogOf(state).slice(-50); },
      add: function (n, why) { var got = pointsAdd(state, n, why); save(state); return got; },
      spend: function (n, why) { var ok = pointsSpend(state, n, why); if (ok) save(state); return ok; },
      store: { forms: STORE_FORMS, steps: STORE_STEPS, offers: STORE_OFFERS },
      refill: function () { return refillEnergy(state); },
      bazaar: function () { return buyBazaar(state); },
      license: function () {
        if (!RC.racing || typeof RC.racing.license !== "function") {
          return fail("The racing licence is not open in this city.");
        }
        return RC.racing.license(state);
      },
      cost: { refill: REFILL_COST, bazaar: BAZAAR_COST,
        license: (RC.racing && RC.racing.LICENSE_POINTS) || RC.points.POINT_COST.racingLicense },
      perDay: REFILL_PER_DAY,
      marketCap: POINT_MARKET_CAP,
      priceUsd: POINT_PRICE_USD
    },
    reload: function () { state = null; return getState(); },
    reset: function () { RC.save.reset(); state = null; return getState(); }
  };

  // The badge and the Study button read this by name.
  window.EDUCATION = window.__rift.education;
})();
/* === Themed box titles ===
   Every titled box in the build is a .panel with a <header class="panel-head">
   holding an .panel-title (shops, tables, mission/faction/education panels);
   the gym uses .train-card > .train-head instead. Both get the current skin's
   title surface, and every colour comes from the token file, so the Precinct
   File, Neon, Mint and Arcade palettes all dress the same markup. */
(function () {
  function inject() {
    if (document.getElementById("rift-panel-theme")) return;
    var css = document.createElement("style");
    css.id = "rift-panel-theme";
    css.textContent = [
      ".panel-head{",
      "  background:var(--panel-head-bg,linear-gradient(100deg,rgba(163,32,28,.09),transparent 88%)) !important;",
      "  box-shadow:var(--panel-head-shadow) !important;",
      "  border-bottom-color:var(--line-soft) !important;",
      "}",
      ".panel-head .panel-title,.panel-head h2,.panel-head h3,.panel-head .panel-right{",
      "  color:var(--panel-head-ink,var(--panel-ink,#1a1714)) !important;",
      "  text-shadow:none !important;",
      "}",
      ".panel-head .panel-sub{color:var(--panel-dim,#7a7062) !important;}",
      ".modal-head{",
      "  background:var(--panel-head-bg) !important;",
      "  box-shadow:var(--panel-head-shadow) !important;",
      "}",
      ".modal-head h3{color:var(--panel-head-ink,var(--panel-ink,#1a1714)) !important;text-shadow:none !important;}",
      ".train-card{",
      "  background:var(--train-card-bg) !important;",
      "  border-color:var(--train-card-edge) !important;",
      "  box-shadow:inset 3px 0 0 var(--accent) !important;",
      "}",
      ".train-head{color:var(--panel-head-ink,var(--accent-2)) !important;}",
      ".train-grid{display:flex !important;flex-direction:column !important;grid-template-columns:1fr !important;gap:8px !important;}",
      ".train-card{width:100%;min-width:0;}",
      ".train-head{flex-direction:row !important;align-items:center !important;justify-content:space-between !important;gap:10px !important;min-width:0 !important;width:100%;}",
      ".train-head .stat-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".train-head .train-value{flex:0 0 auto;max-width:60%;white-space:nowrap;font-size:clamp(14px,4.4vw,22px) !important;line-height:1.05;letter-spacing:-.01em;}",
      ".stat-note{margin:0;font-size:12px;line-height:1.35;}",
      ".train-actions{display:flex;gap:6px;flex-wrap:nowrap !important;}",
      ".train-actions .btn{flex:1 1 0 !important;min-width:0;}",
      "@media(min-width:781px){",
      "  .train-card{display:grid !important;grid-template-columns:1fr auto !important;grid-template-areas:\"head acts\" \"note acts\" !important;align-items:center !important;column-gap:18px !important;}",
      "  .train-card .train-head{grid-area:head;}",
      "  .train-card .stat-note{grid-area:note;}",
      "  .train-head{justify-content:flex-start !important;gap:14px !important;}",
      "  .train-head .stat-name{flex:0 0 auto;}",
      "  .train-head .train-value{max-width:none;}",
      "  .train-card .train-actions{grid-area:acts;min-width:300px;}",
      "}",
      "@media(max-width:780px){",
      "  .panel-head{padding-left:14px !important;}",
      "  .panel-head .panel-sub{color:var(--panel-dim,#7a7062) !important;}",
      "}"
    ].join("\n");
    document.head.appendChild(css);
  }
  inject();
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(inject).observe(document.documentElement, { childList: true, subtree: true });
  } else {
    setInterval(inject, 800);
  }
})();

/* === Rift City Mutual ===
   The bank has its own tab in the side slider: a current account,
   transfers between players for a 3% fee, loans serviced weekly out of the
   account, and four fixed-term plans (4, 8, 16 and 26 weeks) that lock money
   away for a fixed profit.
   Plain DOM mounted into the page slot the app renders for the Bank tab, so
   it survives React re-renders and works the same on a phone. */
(function () {
  var tab = "account";
  var mounted = false;
  var panel = null;

  function st() { return window.__rift && window.__rift.state; }
  function api() { return (window.__rift && window.__rift.bank) || null; }
  function bank() { var s = st(); return s && s.bank; }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function short(n) {
    var a = Math.abs(n || 0);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "b";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(2) + "m";
    if (a >= 10000) return "$" + Math.round(n / 1000) + "k";
    return money(n);
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function pct(v, d) { return (v * 100).toFixed(d == null ? 2 : d) + "%"; }
  function apr(weekly) { return ((Math.pow(1 + weekly, 52) - 1) * 100).toFixed(0) + "% a year"; }

  function when(ts) {
    var ms = (ts || 0) - Date.now();
    if (ms <= 0) return "due now";
    var d = Math.floor(ms / 86400000);
    var h = Math.floor((ms % 86400000) / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    return "in " + (d > 0 ? d + "d " : "") + (h > 0 ? h + "h" : m + "m");
  }
  function ago(ts) {
    var ms = Date.now() - (ts || 0);
    if (ms < 90000) return "just now";
    if (ms < 3600000) return Math.round(ms / 60000) + "m ago";
    if (ms < 86400000) return Math.round(ms / 3600000) + "h ago";
    return Math.round(ms / 86400000) + "d ago";
  }
  function signed(n) { return (n > 0 ? "+" : n < 0 ? "\u2212" : "") + money(Math.abs(n || 0)); }
  function countdown(ts) {
    var ms = (ts || 0) - Date.now();
    if (ms <= 0) return "due now";
    var total = Math.floor(ms / 1000);
    var d = Math.floor(total / 86400), h = Math.floor((total % 86400) / 3600);
    var m = Math.floor((total % 3600) / 60), sec = total % 60;
    return "in " + (d ? d + "d " : "") + (d || h ? h + "h " : "") + m + "m " + sec + "s";
  }

  // The bank page runs in its own closure, so it reads the desk's switch off the
  // state it is handed: the city's helper is not in scope here.
  function bankDeskOn(s) { return !!(s && s.exchange && s.exchange.bot && s.exchange.bot.on); }

  function accountTab(s) {
    var b = s.bank, bal = b.balance;
    // The desk trades the wallet only, so while it runs the account controls
    // read as shut: the buttons come back disabled with a line saying why,
    // rather than taking the click and failing at the desk afterwards.
    var botOn = bankDeskOn(s);
    var shut = botOn ? " disabled" : "";
    var shutWhy = botOn ? ' title="Switch the auto-desk off first."' : "";
    var daily = (api() && api().accountDaily) || 0.0004;
    var mugPct = (api() && api().fightMug) || 0.15;
    var perDay = Math.round(bal * daily);
    // A short's mark rides in the wallet but is not settled money, so the
    // account only ever deals in what is free: the rest is named separately.
    var free = (xapi() && xapi().cashOnHand) ? xapi().cashOnHand() : s.player.cash;
    var openOnShorts = Math.round((s.player.cash - free) * 100) / 100;
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">Current account <span class="tag">' + esc(b.accountNo) + "</span></div>" +
        '<div class="row-meta">' + money(bal) + " in the bank · " + money(free) +
          " free in your pocket" +
          (openOnShorts > 0.005 ? " (" + money(openOnShorts) + " of it still open on a short)" : "") +
          ". Cash on you can be mugged. Lose a fight and " + pct(mugPct, 0) +
          " of it is gone. The bank balance is safe.</div>" +
        '<div class="row-meta rift-profit">' + (bal > 0
          ? "The bank pays <strong>" + pct(daily) + "</strong> a day on this balance, added every day on top of " +
            "itself. That is <strong>+" + money(perDay) + "</strong> a day right now."
          : "The bank pays <strong>" + pct(daily) + "</strong> a day on the money deposited here, added every day " +
            "on top of itself. The balance is empty, so nothing is earning yet.") + "</div>" +
      "</div>" +
      '<div class="row-side">' +
        (botOn ? '<div class="rift-lock">Auto-desk is on. Switch it off first.</div>' : "") +
        '<input class="input rift-num" type="number" min="1" step="1" data-field="deposit" placeholder="Amount" aria-label="Deposit amount">' +
        '<button class="btn btn-sm btn-gold" data-act="bankDeposit"' + shut + shutWhy + ">Deposit</button>" +
        '<button class="btn btn-sm btn-ghost" data-act="bankDeposit" data-all="1"' +
          (botOn || free < 1 ? " disabled" : "") + shutWhy + '>Deposit all · ' + short(Math.floor(free)) + "</button>" +
        '<input class="input rift-num" type="number" min="1" step="1" data-field="withdraw" placeholder="Amount" aria-label="Withdraw amount">' +
        '<button class="btn btn-sm btn-ghost" data-act="bankWithdraw"' + shut + shutWhy + ">Withdraw</button>" +
        '<button class="btn btn-sm btn-ghost" data-act="bankWithdraw" data-all="1"' +
          (botOn || bal < 1 ? " disabled" : "") + shutWhy + '>Withdraw all · ' + short(Math.floor(bal)) + "</button>" +
      "</div>" +
    "</div>";

    return html;
  }

  function transferTab(s) {
    var b = s.bank, people = (api() && api().people()) || [];
    var botOn = bankDeskOn(s);
    var shut = botOn ? " disabled" : "";
    var shutWhy = botOn ? ' title="Switch the auto-desk off first."' : "";
    var opts = "";
    for (var i = 0; i < people.length; i++) opts += '<option value="' + esc(people[i]) + '"></option>';
    var html = '<datalist id="rift-bank-people">' + opts + "</datalist>" +
      '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">Send money to another player</div>' +
          '<div class="row-meta">A 3% fee (minimum $25) is charged on top of the amount, so the recipient receives every cent you send. '
            + money(b.balance) + " available.</div>" +
        "</div>" +
        '<div class="row-side">' +
          (botOn ? '<div class="rift-lock">Auto-desk is on. Switch it off first.</div>' : "") +
          '<input class="input rift-num" type="text" data-field="to" list="rift-bank-people" placeholder="Player name" aria-label="Recipient">' +
          '<input class="input rift-num" type="number" min="1" step="1" data-field="amount" placeholder="Amount" aria-label="Amount">' +
          '<button class="btn btn-sm btn-gold" data-act="bankTransfer"' + shut + shutWhy + ">Send</button>" +
        "</div>" +
      "</div>";

    if (b.contacts && b.contacts.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title small">Recent recipients</div>' +
        '<div class="row-meta">' + b.contacts.map(esc).join(" · ") + "</div></div></div>";
    }

    var sent = (b.tx || []).filter(function (t) { return /^Transfer to/.test(t.text); }).slice(0, 8);
    for (var j = 0; j < sent.length; j++) {
      html += '<div class="row">' +
        '<div class="row-main"><div class="row-title small">' + esc(sent[j].text) + "</div>" +
        '<div class="row-meta">' + ago(sent[j].t) + " · fee included in the total</div></div>" +
        '<div class="row-side"><span class="tag is-bad">' + signed(sent[j].amount) + "</span></div>" +
      "</div>";
    }
    if (!sent.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">Nobody paid yet</div>' +
        '<div class="row-meta">Pay a landlord, settle a debt, or buy somebody\'s silence. Money sent is gone, and there is no recall.</div></div></div>';
    }
    return html;
  }

  // What a plan pays on an amount: the example $10,000 until the player types
  // their own number into that plan's box.
  function planForecast(p, amount) {
    var invested = Math.floor(amount || 0);
    var base = invested > 0 ? invested : 10000;
    var label = invested > 0 ? "Expected profit on " : "Profit on ";
    var short = invested > 0 && invested < 1000 ? "The minimum is $1,000. " : "";
    var gain = Math.round(base * Math.pow(1 + p.weekly, p.lock) - base);
    var rolled = Math.round(base * Math.pow(1 + p.weekly, 52) - base);
    return short + label + "<strong>" + money(base) + "</strong>: <strong>+" + money(gain) + "</strong> after " +
      p.lock + " weeks, guaranteed. Left in for a year it is <strong>+" + money(rolled) + "</strong>.";
  }

  function investTab(s) {
    var b = s.bank, a = api();
    if (!a) return "";
    var botOn = bankDeskOn(s);
    var shut = botOn ? " disabled" : "";
    var shutWhy = botOn ? ' title="Switch the auto-desk off first."' : "";
    var plans = a.plans, html = (botOn ? '<div class="rift-lock">Auto-desk is on. Switch it off first.</div>' : "");
    for (var i = 0; i < plans.length; i++) {
      var p = plans[i];
      var terms = [p.lock + "-week lock", pct(p.weekly) + " a week", apr(p.weekly)];
      html += '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(p.name) + "</div>" +
          '<div class="row-meta">' + terms.join(" · ") + ". " + esc(p.blurb) + "</div>" +
          '<div class="row-meta rift-profit" data-forecast="' + esc(p.id) + '">' + planForecast(p, 0) + "</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<input class="input rift-num" type="number" min="1000" step="500" data-field="amount" placeholder="Amount" aria-label="Amount for ' + esc(p.name) + '">' +
          '<button class="btn btn-sm btn-gold" data-act="bankInvest" data-plan="' + p.id + '"' + shut + shutWhy + ">" + esc(p.verb) + "</button>" +
        "</div>" +
      "</div>";
    }
    html += '<p class="note">The minimum for every plan is ' + money(1000) + ". Money is locked for the whole term and pays " +
      "principal plus profit into your current account on the day it matures. Breaking a plan early returns the principal " +
      "less 2% and forfeits the profit.</p>";

    var positions = b.positions || [];
    for (var j = 0; j < positions.length; j++) {
      var pos = positions[j], plan = a.plan(pos.plan);
      if (!plan) continue;
      var payout = a.payout(pos), profit = payout - pos.principal;
      var locked = pos.maturesAt && Date.now() < pos.maturesAt;
      var status = locked
        ? "pays <strong class=\"rift-gain\">+" + money(profit) + "</strong> when it matures · unlocks " +
          '<span class="rift-timer" data-countdown="' + pos.maturesAt + '">' + countdown(pos.maturesAt) + "</span>"
        : "matured. The payout is on its way to your account";
      html += '<div class="row row-active">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(plan.name) + ' <span class="tag">' + short(payout) + "</span></div>" +
          '<div class="row-meta">' + money(pos.principal) + " locked in · " + status + "</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<button class="btn btn-sm btn-ghost" data-act="bankDivest" data-pos="' + esc(pos.id) + '"' + shut + shutWhy + '>' +
            "Break early · " + short(Math.round(pos.principal * (1 - 0.02))) +
          "</button>" +
        "</div>" +
      "</div>";
    }
    if (!positions.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">Nothing locked up</div>' +
        '<div class="row-meta">Pick a term above and the profit is fixed the moment you lock the money in. ' +
        'No prices to watch and nothing to sell. Each plan pays out when its term is up.</div></div></div>';
    }
    return html;
  }

  function xapi() { return (window.__rift && window.__rift.exchange) || null; }

  // The commission a card quotes: the listing's own when it carries one, else the
  // desk default the API publishes. This panel is its own IIFE, so the city's
  // STOCK_FEE is not in scope here - asking the API keeps one number in one place.
  function deskFee(d) {
    var x = xapi();
    return (d && d.fee) || (x && x.fee) || 0;
  }

  // The last ninety steps, drawn as one path over a faint area. Cheap on a
  // phone: no library, no canvas, and the points are already the prices.
  function priceChart(d) {
    var h = (d && d.hist) || [], i;
    if (h.length < 2) h = [d.base, d.price];
    var lo = Infinity, hi = -Infinity;
    for (i = 0; i < h.length; i++) { if (h[i] < lo) lo = h[i]; if (h[i] > hi) hi = h[i]; }
    if (!(hi > lo)) hi = lo + 1;
    var w = 320, ht = 56, pts = [], dpath;
    for (i = 0; i < h.length; i++) {
      var x = (i / (h.length - 1)) * w;
      var y = ht - ((h[i] - lo) / (hi - lo)) * (ht - 4) - 2;
      pts.push((Math.round(x * 10) / 10) + "," + (Math.round(y * 10) / 10));
    }
    dpath = "M " + pts.join(" L ");
    var up = h[h.length - 1] >= h[0];
    var stroke = up ? "#8ce8a0" : "#f0a9a9";
    var fill = up ? "rgba(140,232,160,0.13)" : "rgba(240,169,169,0.13)";
    var last = pts[pts.length - 1].split(",");
    return '<svg class="rift-chart" width="100%" height="' + ht + '" viewBox="0 0 ' + w + " " + ht +
      '" preserveAspectRatio="none" role="img" aria-label="' + esc(d.ticker) + " over the last " + h.length +
      ' steps" style="display:block;width:100%;height:' + ht + 'px">' +
      '<path d="' + dpath + " L " + w + " " + ht + " L 0 " + ht + ' Z" fill="' + fill + '"></path>' +
      '<path d="' + dpath + '" fill="none" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round"></path>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="2.2" fill="' + stroke + '"></circle>' +
    "</svg>";
  }

  // Money on the desk reads to the cent, grouped so a seven-figure total still scans.
  function cents(n) {
    return "$" + (Math.round((n || 0) * 100) / 100)
      .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function stockCard(s, d) {
    var held = d.qty || 0, price = d.price;
    var fee = deskFee(d);
    var unit = price * (1 + fee);
    // Same arithmetic the buy action uses, so the tooltip count is the number that fills.
    var sharesAt = function (f) {
      return unit > 0 ? Math.floor(((xapi() && xapi().cashOnHand ? xapi().cashOnHand() : s.player.cash) * f) / unit) : 0;
    };
    var buyBtn = function (f) {
      var q = sharesAt(f);
      return '<button class="btn btn-sm rift-buy" data-act="stockBuy" data-stock="' + d.id +
        '" data-frac="' + f + '"' + (q > 0 ? "" : " disabled") +
        ' title="' + (q > 0 ? q + " of " + d.ticker + " \u00b7 about " + short(q * unit) : "Not enough cash for one share") +
        '">Buy ' + Math.round(f * 100) + "%</button>";
    };
    var sellBtn = function (f) {
      var q = held ? Math.max(1, Math.floor(held * f)) : 0;
      return '<button class="btn btn-sm rift-sell" data-act="stockSell" data-stock="' + d.id +
        '" data-frac="' + f + '"' + (q > 0 ? "" : " disabled") +
        ' title="' + (q > 0 ? q + " of " + d.ticker + " \u00b7 about " + short(q * price * (1 - fee)) : "You hold none") +
        '">Sell ' + Math.round(f * 100) + "%</button>";
    };
    var change = d.changePct || 0;
    var hist = d.hist || [], lo = price, hi = price, i;
    for (i = 0; i < hist.length; i++) { if (hist[i] < lo) lo = hist[i]; if (hist[i] > hi) hi = hist[i]; }
    var avg = held ? d.cost / held : 0;
    // Priced as a close would leave it: the tape against the cost and the
    // commission on the way out.
    var holdFee = d.heldFee || fee;
    var worth = held * price, pl = held ? worth - d.cost - worth * holdFee : 0;
    var sign = function (n) { return n >= 0 ? "+" : "\u2212"; };

    var shortLine = (d.shortQty > 0)
      ? "<br>You are short <strong>" + d.shortQty + "</strong> at " + money(Math.round(d.shortEntry)) +
        ' \u00b7 <span class="' + (d.shortPl >= 0 ? "rift-gain" : "tag is-bad") + '">' + sign(d.shortPl) + cents(Math.abs(d.shortPl)) + "</span> made since you sold them, after both commissions and any dividend paid, and marked live into the cash on you"
      : "";
    var holdLine = held
      ? "You hold <strong>" + held + "</strong> at an average of " + money(Math.round(avg)) + " \u00b7 worth " + money(worth) +
        ' \u00b7 <span class="' + (pl >= 0 ? "rift-gain" : "tag is-bad") + '">' + sign(pl) + cents(Math.abs(pl)) + "</span>" +
        " against what you paid, after commission" + shortLine
      : "No shares held. The desk deals at the price shown, plus a " + pct(fee, 1) + " commission each way." + shortLine;

    return '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">' + esc(d.name) + ' <span class="tag">' + esc(d.ticker) + "</span> " +
          '<span class="tag rift-price">' + cents(price) + "</span> " +
          '<span class="tag rift-chg ' + (change < 0 ? "rift-chg-down" : "rift-chg-up") + '">' +
            sign(change) + pct(Math.abs(change), 2) + "</span></div>" +
        '<div class="row-meta">' + esc(d.sector) + " \u00b7 " + esc(d.riskLabel) + "</div>" +
        '<div class="row-meta">' + esc(d.phaseLabel) +
          " \u00b7 pays " + cents(d.dividend) + " a share a day \u00b7 commission " + pct(fee, 1) + " each way</div>" +
        priceChart(d) +
        '<div class="row-meta">' + cents(lo) + " low \u00b7 " + cents(hi) + " high over the last " + hist.length + " steps</div>" +
        '<div class="row-meta">' + esc(d.headline || "") + "</div>" +
        '<div class="row-meta rift-profit">' + holdLine + "</div>" +
      "</div>" +
      '<div class="row-side rift-trade">' +
        '<div class="rift-buy-row">' + buyBtn(0.25) + buyBtn(0.5) + buyBtn(0.75) + buyBtn(1) + "</div>" +
        '<div class="rift-sell-row">' + sellBtn(0.25) + sellBtn(0.5) + sellBtn(0.75) + sellBtn(1) + "</div>" +
      "</div>" +
    "</div>";
  }

  var RIFT_RULE = {
    trend: "trend", breakout: "breakout", momentum: "momentum", swing: "swing",
    meanrev: "mean reversion", news: "news", pairs: "pairs", carry: "carry",
    gap: "gap", squeeze: "squeeze", rs: "relative strength",
    profit: "profit take", order: "working order", pause: "bot off", manual: "by hand"
  };

  // Every closed trade, newest first: the entry, the exit, and the profit or
  // loss after the broker's cut, green when it made money and red when it lost.
  function historyTab(s) {
    var rows = (xapi() && xapi().history ? xapi().history() : []) || [];
    var net = 0, wins = 0, losses = 0, i;
    for (i = 0; i < rows.length; i++) {
      net += rows[i].pl || 0;
      if (rows[i].pl > 0) wins++; else if (rows[i].pl < 0) losses++;
    }
    net = Math.round(net * 100) / 100;
    var netCls = net > 0 ? "rift-gain" : net < 0 ? "tag is-bad" : "";
    // The session's own figure, and the one the balance can be put against: it
    // is every fill the book has taken, while the sum below it can only be the
    // ones the record still holds.
    var total = xapi() && xapi().realised ? xapi().realised() : net;
    var totalCls = total > 0 ? "rift-gain" : total < 0 ? "tag is-bad" : "";
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">Order history <span class="tag">' + rows.length + " on the record</span></div>" +
        '<div class="rift-hist-sum">Realised P/L since the book opened <strong class="' + totalCls + '">' +
          (total > 0 ? "+" : total < 0 ? "\u2212" : "") + cents(Math.abs(total)) + "</strong>" +
          " \u00b7 every order closed this session, counted as it filled</div>" +
        '<div class="rift-hist-sum">On the record <strong class="' + netCls + '">' +
          (net > 0 ? "+" : net < 0 ? "\u2212" : "") + cents(Math.abs(net)) + "</strong>" +
          " \u00b7 " + wins + " in profit \u00b7 " + losses + " at a loss</div>" +
        '<div class="row-meta">Every completed order, newest first: what it was opened at, what it came off at, and what it made after commission. ' +
          "A green figure is a profit, a red one a loss.</div>" +
      "</div>" +
    "</div>";
    if (!rows.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">Nothing closed yet</div>' +
        '<div class="row-meta">Buy and sell by hand, short a listing, or let the auto-desk trade. Every completed order lands here with its profit or loss.</div></div></div>';
    }
    for (i = 0; i < rows.length; i++) {
      var r = rows[i], up = (r.pl || 0) >= 0;
      var when = "";
      try {
        when = new Date(r.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
      } catch (e) { when = ""; }
      html += '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(r.name || r.ticker) + ' <span class="tag">' + esc(r.ticker) + "</span> " +
            '<span class="tag">' + (r.side === "short" ? "short" : "long") + "</span> " +
            (r.kind && r.kind !== "manual" ? '<span class="tag">' + esc(RIFT_RULE[r.kind] || r.kind) + "</span> " : "") +
            '<span class="' + (up ? "rift-gain" : "tag is-bad") + '">' + (up ? "+" : "\u2212") + money(Math.abs(r.pl || 0)) + "</span></div>" +
          '<div class="row-meta">' + r.qty + " shares \u00b7 opened at " + cents(r.entry) + " \u00b7 closed at " + cents(r.exit) +
            " \u00b7 commission " + cents(r.fee) + (r.by === "bot" ? " \u00b7 auto-desk" : " \u00b7 by hand") +
            (when ? " \u00b7 " + esc(when) : "") + "</div>" +
        "</div>" +
        '<div class="row-side"><span class="' + (up ? "rift-gain" : "tag is-bad") + '">' + (up ? "Profit" : "Loss") + "</span></div>" +
      "</div>";
    }
    return html;
  }

  // The auto-desk's own card: what it is holding, what it has working and how
  // the last pass went. Painted with everything else, so the button beside the
  // P/L counter always answers the same question.
  function botPanel(b, tapeNow) {
    if (!b) return "";
    var i, rows = "", orders = "";
    for (i = 0; i < b.positions.length && i < 10; i++) {
      var p = b.positions[i];
      rows += '<div class="rift-bot-line">' + (p.side === "long" ? "Long" : "Short") + " " + p.qty + " " + esc(p.ticker) +
        " at " + money(Math.round(p.entry)) + " \u00b7 now " + cents(p.price) + ' \u00b7 <span class="' +
        (p.pl >= 0 ? "rift-gain" : "tag is-bad") + '">' + (p.pl >= 0 ? "+" : "\u2212") + cents(Math.abs(p.pl)) + "</span>" +
        " \u00b7 " + (p.tp || 0) + "/" + ((b.tpTiers || []).length) + " slices</div>";
    }
    if (!rows) rows = '<div class="rift-bot-line muted small">Nothing open. The desk is waiting for a trend to start.</div>';
    for (i = 0; i < b.orders.length && i < 6; i++) {
      var o = b.orders[i];
      orders += '<div class="rift-bot-line"><span class="tag">' + esc(o.label) + "</span> " + o.qty + " " + esc(o.ticker) +
        " at " + cents(o.price) + (o.by === "bot" ? ' <span class="rift-bot-src">auto</span>' : ' <span class="rift-bot-src">yours</span>') + "</div>";
    }
    if (!orders) orders = '<div class="rift-bot-line muted small">No working orders.</div>';
    var mix = "", ks = Object.keys(b.strats || {}).sort(function (p, q) { return b.strats[q] - b.strats[p]; });
    for (i = 0; i < ks.length; i++) mix += (mix ? " \u00b7 " : "") + esc(RIFT_RULE[ks[i]] || ks[i]) + " " + b.strats[ks[i]];
    if (!mix) mix = "none yet";
    // What the lesson book is holding against the desk right now, and nothing
    // more: the rule, the tape it lost in, and how long it is sitting out.
    // The same clock the cold rules were stamped with, so a rule that is
    // sitting out reads its remaining time on the tape and not against the wall.
    var now = tapeNow || (b && b.tapeAt) || Date.now(), learned = [], lk = Object.keys(b.lessons || {});
    for (i = 0; i < lk.length; i++) {
      var les = b.lessons[lk[i]];
      if (les && les.cold && now < les.cold) {
        learned.push((RIFT_RULE[les.kind] || les.kind) + " in a " + esc(les.band) + " tape. " +
          les.losses + " loss" + (les.losses === 1 ? "" : "es") + " in a row, sitting out " + countdown(les.cold));
      }
    }
    if (!learned.length) {
      learned.push(lk.length ? "No rule is sitting out. It has " + lk.length + " lesson" +
        (lk.length === 1 ? "" : "s") + " on file and is still trading them."
        : "Nothing learned yet: no rule has lost twice in the same tape.");
    }
    // Where the take-profit sits and the slices that come off on the way: the
    // card reads the same plan the desk trades, so the target is named and
    // each tier says what it banks.
    var take = "", tt = b.tpTiers || [];
    for (i = 0; i < tt.length; i++) take += (take ? " \u00b7 " : "") + pct(tt[i].at, 0) + " banks " + pct(tt[i].frac, 0);
    return '<div class="rift-bot-box">' +
      '<div class="rift-bot-line"><strong>Auto-desk</strong> ' +
        (b.on ? '<span class="tag rift-bot-live">working</span>' : '<span class="tag">paused</span>') +
        '<span class="rift-bot-off">' + " \u00b7 trend " + b.fast + "/" + b.slow + " \u00b7 " + b.trades + " fills</span></div>" +
      '<div class="rift-bot-sec">Positions \u00b7 after commission</div>' + rows +
      '<div class="rift-bot-sec">Working orders</div>' + orders +
      '<div class="rift-bot-off">' +
      '<div class="rift-bot-line">Risk ' + pct(b.riskPerTrade, 1) + " of equity a trade at the stop \u00b7 heat " +
        pct(b.heat / Math.max(1, b.equity), 1) + " of " + pct(b.heatCap, 0) + " \u00b7 " +
        b.positions.length + "/" + b.maxPositions + " slots \u00b7 " + b.groupMax + " a theme</div>" +
      '<div class="rift-bot-line">Take-profit ' + pct(b.targetPct, 0) + (take ? " \u00b7 " + take : "") + " \u00b7 every trade risks exactly the appetite above at its own stop</div>" +
      '<div class="rift-bot-line">Cash ' + money(b.cash) + " \u00b7 equity " + money(b.equity) +
        (b.shortPl ? " \u00b7 shorts " + (b.shortPl >= 0 ? "+" : "\u2212") + money(Math.abs(b.shortPl)) + " live" : "") + "</div>" +
      '<div class="rift-bot-sec">What it has traded</div>' +
      '<div class="rift-bot-line">' + mix + "</div>" +
      '<div class="rift-bot-sec">What it has learned</div>' +
      '<div class="rift-bot-line">' + learned.slice(0, 3).join(" \u00b7 ") + "</div>" +
      (b.avgDown ? '<div class="rift-bot-line">Averaged into ' + b.avgDown + " losing trade" + (b.avgDown === 1 ? "" : "s") +
        " at the planned level, under the same stop.</div>" : "") +
      (b.last ? '<div class="rift-bot-line muted small">Last: ' + esc(b.last.text) + "</div>" : "") +
      '<div class="rift-bot-line muted small">Eleven rules share the book, each labelled on the trade: trend (a running-hot phase long, a sliding one short, 30-step average over the 80), breakout (a new 40-step high or low with momentum behind it), momentum (the strongest or weakest names over sixty steps get the slot first), swing (a pullback to the middle of the range inside a run), news (a headline shock traded to a new extreme, not faded), gap (a hole in the tape traded in its own direction while the name holds it), squeeze (forty quiet steps, then the side that breaks the box), relative strength (the name outrunning the whole book over sixty steps), mean reversion (a tenth off the 20-step mean in a quiet market, back to the mean), pairs (a 3\u03c3 spread between same-risk houses keeps the desk off the rich leg and out of the cheap one) and carry (more size in the top yield near a payout, and no short into one). A stop just beyond the tape opens a trade and a trailed stop and a quarter take-profit close it, in parts: a tenth ahead banks 40% of the trade, a fifth banks another 35% and the rest rides to the quarter, so a run that turns back after the first slice has already paid the desk. A bigger appetite banks a smaller move and banks it sooner: the target and every slice scale down as the risk goes up, so the twenty-five percent copy is out at a tenth of what the one percent copy waits the quarter for. It risks at least 8% of the price because its round trip costs the listing rate in commission.</div>' +
      "</div>" +
    "</div>";
  }

  // The desk's other appetites: the very same rules, stops and brackets, run at
  // five, ten and twenty-five percent of equity a trade instead of the one
  // percent the switch above uses. Each button starts the desk at that risk; the
  // one it is running at now is the one drawn lit.
  function botRiskRow(bot) {
    var levels = (bot && bot.riskLevels) || [], live = (bot && bot.riskPerTrade) || 0.01, html = "", i;
    for (i = 0; i < levels.length; i++) {
      var lvl = levels[i];
      html += '<button class="btn btn-sm rift-risk-btn' + (Math.abs(live - lvl) < 1e-9 ? " is-on" : "") +
        '" data-act="stockBot" data-on="1" data-risk="' + lvl +
        '" title="Run the auto-desk at ' + pct(lvl, 0) + ' of equity risked a trade: the same rules and stops, a bigger slice of the book">Risk ' +
        pct(lvl, 0) + "</button>";
    }
    return '<div class="rift-risk-row"><span class="rift-risk-label">Risk a trade</span>' + html + "</div>";
  }

  // The market's own news line: a downturn wave, or the quiet between them.
  function marketLine() {
    var mk = xapi() && xapi().market ? xapi().market() : null;
    if (!mk) return "";
    if (mk.bear) {
      return '<div class="row-meta rift-market-news"><span class="tag is-bad">Market downturn</span> ' +
        esc(mk.headline) + " Day " + mk.day + " of " + mk.days + ", the book is " +
        pct(mk.progress * mk.drop, 1) + " down since the slide began.</div>";
    }
    return '<div class="row-meta rift-market-news"><span class="tag">Market</span> ' +
      "No downturn running. The whole book moves on its own phases and tide, and a slide comes every six to ten days." +
      "</div>";
  }

  function exchangeTab(s) {
    var list = (xapi() && xapi().list()) || [], value = 0, basis = 0, exitFees = 0, shortPl = 0, rising = 0, loFee = 1, hiFee = 0, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].qty > 0) {
        value += list[i].qty * list[i].price;
        basis += list[i].cost || 0;
        exitFees += list[i].qty * list[i].price * (list[i].heldFee || deskFee(list[i]));
      }
      if (list[i].shortQty > 0) shortPl += list[i].shortPl || 0;
      if (list[i].changePct > 0) rising++;
      if (list[i].fee < loFee) loFee = list[i].fee;
      if (list[i].fee > hiFee) hiFee = list[i].fee;
    }
    if (!list.length) { loFee = 0; hiFee = 0; }
    // Everything held, priced now against what was paid for it and the
    // commission a close would pay; a short's profit is the sale price against
    // the price now, less the fee on buying the shares back.
    // The open book only: what every holding would leave once the commission a
    // close costs is paid. A desk holding nothing reads zero whether its switch
    // is on or off, and money it made on a close an hour ago is not a position
    // open now.
    var pl = Math.round((value - basis - exitFees + shortPl) * 100) / 100;
    var bot = xapi() && xapi().bot ? xapi().bot() : null;
    var plSign = pl > 0 ? "+" : pl < 0 ? "\u2212" : "";
    var plCls = pl > 0 ? "rift-pl-up" : pl < 0 ? "rift-pl-down" : "rift-pl-flat";
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">Rift Exchange <span class="tag">' + list.length + " listings</span></div>" +
        '<div class="row-meta">' + money(xapi().totalCash()) + " total \u00b7 " + money(s.player.cash) + " cash \u00b7 " +
          money(Math.round(value)) + " in shares" +
          (shortPl ? " \u00b7 " + (shortPl >= 0 ? "+" : "\u2212") + money(Math.abs(Math.round(shortPl))) + " on the shorts, already in the cash" : "") +
          " \u00b7 " + rising + " of " + list.length + " up on the last step.</div>" +
        marketLine() +
        '<div class="rift-pl-row">' +
          '<div class="rift-pl ' + plCls + '">Open P/L <strong>' + plSign + cents(Math.abs(pl)) + "</strong>" +
            '<span class="rift-pl-note" title="Every open position is priced at the commission its own close would pay: half the listing rate on a trade the desk opened, the full listing rate on one bought by hand">' +
            (exitFees > 0 ? "after " + cents(exitFees) + " exit commission" : "nothing open to close") + "</span></div>" +
          '<button class="btn btn-sm rift-bot-btn ' + (bot && bot.on ? "is-on" : "is-off") + '" data-act="stockBot" data-on="' +
            (bot && bot.on ? 0 : 1) + '" title="' + (bot && bot.on ? "Turn the auto-desk off: it closes its positions at the market and pulls its orders" : "Let the auto-desk trade for you") + '">' +
            (bot && bot.on ? "Bot ON" : "Bot OFF") + "</button>" +
          '<button class="btn btn-sm rift-profit-btn rift-profit-long" data-act="stockCloseProfitLong" title="Close every long that is still in profit after the commission">Close profit long</button>' +
          '<button class="btn btn-sm rift-profit-btn rift-profit-short" data-act="stockCloseProfitShort" title="Close every short that is still in profit after the commission">Close profit short</button>' +
        "</div>" +
        botRiskRow(bot) +
        botPanel(bot) +
        '<div class="row-meta rift-bot-off">The market steps every second, the board refreshes every five, and a dividend pays once a game day. ' +
          "Buy in a fall, sell into a run, and mind the phase the desk is calling.</div>" +
      "</div>" +
    "</div>";
    for (i = 0; i < list.length; i++) html += stockCard(s, list[i]);
    html += '<p class="note">Shares trade at the price on the card, and the broker keeps between ' +
      pct(loFee, 1) + " and " + pct(hiFee, 1) + " on the way in and again on the way out, so a round trip needs the price " +
      "to move in your favour by about twice the commission before it pays. Dividends are paid in cash once a game day, " +
      "a fixed amount per share, whatever the price is doing. The market only moves while time does. Come back after " +
      "a week and it catches up a step at a time, over a few seconds, never all at once.</p>";
    return html;
  }

  function summary(s) {
    var b = s.bank, a = api();
    var invested = a ? a.invested() : 0;
    return '<div class="rift-sum">' +
      '<div><span class="eyebrow">In the bank</span><strong>' + short(b.balance) + "</strong></div>" +
      '<div><span class="eyebrow">Locked up</span><strong>' + short(invested) + "</strong></div>" +
    "</div>";
  }

  function paint() {
    var s = st();
    var root = panel;
    if (!root || !root.isConnected || !s || !s.bank) return;

    var tabs = root.querySelector("#rift-bank-tabs");
    var defs = [["account", "Account"], ["transfer", "Transfer"], ["invest", "Invest"], ["exchange", "Exchange"], ["history", "History"]];
    var tabHtml = "";
    for (var i = 0; i < defs.length; i++) {
      tabHtml += '<button class="btn btn-sm ' + (tab === defs[i][0] ? "btn-dark" : "btn-ghost") +
        '" data-tab="' + defs[i][0] + '">' + defs[i][1] + "</button>";
    }
    tabs.innerHTML = tabHtml;

    root.querySelector("#rift-bank-sum").innerHTML = summary(s);
    root.querySelector("#rift-bank-list").innerHTML =
      tab === "transfer" ? transferTab(s) :
      tab === "invest" ? investTab(s) : tab === "exchange" ? exchangeTab(s) :
      tab === "history" ? historyTab(s) : accountTab(s);
  }

  function msg(text, bad) {
    var box = document.getElementById("rift-bank-msg");
    if (!box) return;
    box.textContent = text || "";
    box.className = "rift-msg" + (bad ? " is-bad" : "");
    box.style.display = text ? "block" : "none";
    if (text) {
      clearTimeout(msg.timer);
      msg.timer = setTimeout(function () { box.style.display = "none"; }, 6000);
    }
  }

  // What the two profit buttons report: how many positions went at the market
  // and what they made once the broker's cut was paid. Every close they take
  // has cleared the fee, so the figure is always a profit.
  function closeText(r, side) {
    var n = (r && r.closed) || 0, pl = Number((r && r.pl) || 0);
    return "Closed " + (n === 1 ? "1 " + side : n + " " + side + "s") + " at the market. " +
      (pl < 0 ? "\u2212" : pl > 0 ? "+" : "") + cents(Math.abs(pl)) + " realised after commission.";
  }

  function doneText(action, r) {
    switch (action) {
      case "bankDeposit": return "Deposited.";
      case "bankWithdraw": return "Cash in hand.";
      case "bankTransfer": return "Sent. The fee is on your side of the ledger.";
      case "bankTakeLoan": return "Loan drawn. Instalments start in a week.";
      case "bankRepayLoan": return "Payment made.";
      case "bankInvest": return "Locked up. It pays out when the term is up.";
      case "stockBuy": return "Order filled.";
      case "stockSell": return "Sold. The money is in your pocket.";
      case "stockShort": return "Shorted. The shares are owed; only the profit or loss moves your cash.";
      case "stockCover": return "Bought back. The short is closed.";
      case "stockCloseProfitLong": return closeText(r, "long");
      case "stockCloseProfitShort": return closeText(r, "short");
      case "stockOrder": return "Order on the book.";
      case "stockOrderCancel": return "Order pulled.";
      case "stockBot": return "Auto-desk switched.";
      case "bankDivest": return "Closed early. The payout is in your account.";
      default: return "Done.";
    }
  }

  function run(action, payload) {
    var body = { action: action };
    for (var k in payload) if (payload[k] !== undefined && payload[k] !== null && payload[k] !== "") body[k] = payload[k];
    msg("Working…", false);
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.error) { msg(res.error, true); return; }
      paint();
      msg(doneText(action, res && res.result), false);
      if (action === "refresh") msg("", false);
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () { msg("That did not go through.", true); });
  }

  function numberIn(row, field, fallback) {
    var input = row && row.querySelector('[data-field="' + field + '"]');
    var n = input ? Number(input.value) : NaN;
    return isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
  }

  function mount() {
    if (mounted || !document.body) return;
    mounted = true;

    var style = document.createElement("style");
    style.id = "rift-bank-style";
    style.textContent = [
      "#rift-bank{display:block;}",
      "#rift-bank .rift-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;}",
      "#rift-bank .rift-tabs .btn{flex:1;min-width:78px;}",
      "#rift-bank .rift-sum{display:flex;gap:18px;flex-wrap:wrap;padding:10px 12px;margin-bottom:12px;",
      "  border:1px solid rgba(44,74,55,.35);border-radius:0;background:rgba(44,74,55,.07);}",
      "#rift-bank .rift-sum strong{display:block;font-family:var(--font-form);font-size:18px;color:var(--ink);}",
      "#rift-bank .rift-num{width:112px;padding:6px 8px;font-size:13px;}",
      "#rift-bank .rift-lock{margin:0 0 8px;font-size:11px;letter-spacing:.02em;color:var(--ochre-text);}",
      "#rift-bank .row-side .rift-lock{flex-basis:100%;order:-1;margin:0;}",
      "#rift-bank select.rift-num{width:112px;}",
      "#rift-bank .row{padding:11px 0;gap:10px;}",
      "#rift-bank .row-side{gap:6px;flex-wrap:wrap;}",
      "#rift-bank .tag.is-bad{color:var(--stamp);border-color:rgba(163,32,28,.45);background:rgba(163,32,28,.14);}",
      "#rift-bank .rift-profit{margin-top:3px;color:var(--ledger);}",
      "#rift-bank .rift-profit strong{color:var(--ledger);font-weight:600;}",
      "#rift-bank .rift-gain{color:var(--ledger);font-weight:600;}",
      "#rift-bank .rift-price{color:var(--ink);font-weight:700;}",
      "#rift-bank .rift-chg{font-weight:700;letter-spacing:.2px;}",
      "#rift-bank .rift-chg-up{color:var(--ledger);border-color:rgba(44,74,55,.5);background:rgba(44,74,55,.1);}",
      "#rift-bank .rift-chg-down{color:var(--stamp);border-color:rgba(163,32,28,.5);background:rgba(163,32,28,.1);}",
      "#rift-bank .rift-pl{display:inline-flex;align-items:baseline;flex-wrap:wrap;row-gap:2px;max-width:100%;gap:7px;margin:2px 0 9px;padding:6px 11px;border-radius:0;font-size:12.5px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;}",
      "#rift-bank .rift-pl strong{font-size:15px;font-weight:700;letter-spacing:0;text-transform:none;font-variant-numeric:tabular-nums;}",
      "#rift-bank .rift-pl-note{font-size:10.5px;font-weight:500;letter-spacing:.02em;text-transform:none;opacity:.72;}",
      "#rift-bank .rift-pl-up{color:var(--ledger);background:rgba(44,74,55,.1);border:1px solid rgba(44,74,55,.42);}",
      "#rift-bank .rift-pl-down{color:var(--stamp);background:rgba(163,32,28,.1);border:1px solid rgba(163,32,28,.42);}",
      "#rift-bank .rift-pl-flat{color:var(--ink-dim);background:rgba(26,23,20,.05);border:1px solid var(--line-soft);}",
      "#rift-bank .rift-pl-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:2px 0 9px;}",
      "#rift-bank .rift-pl-row .rift-pl{margin:0;}",
      "#rift-bank .rift-bot-btn{padding:5px 11px;font-size:11px;letter-spacing:.07em;text-transform:uppercase;}",
      "#rift-bank .rift-profit-btn{padding:5px 10px;font-size:11px;letter-spacing:.05em;border-radius:0;font-weight:600;}",
      "#rift-bank .rift-profit-long{color:var(--ledger);border:1px solid rgba(44,74,55,.55);background:rgba(47,107,74,.22);}",
      "#rift-bank .rift-profit-short{color:var(--stamp);border:1px solid rgba(163,32,28,.5);background:rgba(107,48,48,.24);}",
      "#rift-bank .rift-bot-btn.is-on{background:linear-gradient(180deg,var(--ledger),#2f9e61);color:#f7eedb;border-color:rgba(44,74,55,.55);}",
      "#rift-bank .rift-bot-btn.is-off{color:var(--ink-dim);border-color:var(--line-soft);}",
      "#rift-bank .rift-bot-box{margin:0 0 12px;padding:9px 11px;border-radius:0;font-size:12.5px;",
      "  border:1px solid rgba(138,106,34,.3);background:rgba(138,106,34,.06);}",
      "#rift-bank .rift-bot-line{margin:2px 0;}",
      "#rift-bank .rift-bot-sec{margin:7px 0 2px;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-dim);}",
      "#rift-bank .rift-bot-src{font-size:10px;color:var(--ink-dim);}",
      "#rift-bank .rift-bot-live{color:var(--ledger);border-color:rgba(44,74,55,.5);background:rgba(44,74,55,.1);}",
      "#rift-bank .rift-bot-off{display:none;}",
      "#rift-bank .rift-risk-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 11px;}",
      "#rift-bank .rift-risk-label{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-dim);}",
      "#rift-bank .rift-risk-btn{padding:5px 10px;font-size:11px;letter-spacing:.05em;border-radius:0;font-weight:600;color:var(--ochre-text);border:1px solid rgba(240,197,107,.5);background:rgba(120,86,32,.22);}",
      "#rift-bank .rift-risk-btn.is-on{color:#f7eedb;background:var(--ochre);border-color:rgba(245,215,139,.7);}",
      "#rift-bank .rift-hist-sum{margin:2px 0 6px;font-size:13px;}",
      "#rift-bank .rift-hist-sum strong{font-size:15px;font-variant-numeric:tabular-nums;}",
      "#rift-bank .rift-trade{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:238px;}",
      "#rift-bank .rift-buy-row,#rift-bank .rift-sell-row{display:grid;grid-template-columns:repeat(4,minmax(52px,1fr));gap:5px;}",
      "#rift-bank .rift-trade .btn{width:100%;padding:6px 3px;font-size:11px;letter-spacing:.04em;}",
      "#rift-bank .rift-buy{background:var(--ledger);color:#f7eedb;}",
      "#rift-bank .rift-buy:hover:not(:disabled){filter:brightness(1.1);}",
      "#rift-bank .rift-sell{background:var(--stamp);color:#f7eedb;}",
      "#rift-bank .rift-sell:hover:not(:disabled){filter:brightness(1.1);}",
      "#rift-bank .rift-timer{color:var(--ochre-text);font-variant-numeric:tabular-nums;}",
      "#rift-bank .rift-duebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:9px 11px;",
      "  border-radius:0;border:1px solid rgba(138,106,34,.35);background:rgba(138,106,34,.07);font-size:13px;}",
      "#rift-bank .rift-duebar .eyebrow{color:var(--ochre-text);}",
      "@media(max-width:620px){",
      "  #rift-bank .row{flex-direction:column;align-items:stretch;}",
      "  #rift-bank .row-side{justify-content:flex-start;}",
      "  #rift-bank .rift-num{width:104px;}",
      "}",
      "#rift-bank .rift-msg{display:none;margin:0 0 10px;padding:8px 10px;border-radius:0;font-size:12.5px;",
      "  background:rgba(44,74,55,.1);border:1px solid rgba(44,74,55,.4);color:var(--ledger);}",
      "#rift-bank .rift-msg.is-bad{background:rgba(163,32,28,.1);border-color:rgba(163,32,28,.4);color:var(--stamp);}",
      "#rift-bank .rift-foot{margin-top:12px;}"
    ].join("\n");
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "rift-bank";
    panel.innerHTML = '<section class="panel">' +
      '<header class="panel-head"><div><h2 class="panel-title">Rift City Mutual</h2>' +
      '<p class="panel-sub">Current account, transfers, loans and four fixed-term plans.</p></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-msg" id="rift-bank-msg"></div>' +
        '<div class="rift-sum" id="rift-bank-sum"></div>' +
        '<div class="rift-tabs" id="rift-bank-tabs"></div>' +
        '<div class="rows" id="rift-bank-list"></div>' +
        '<p class="note rift-foot">Transfer fees are 3% (minimum $25) on top of the amount. Loan instalments are taken weekly from the account, then from cash, ' +
        'though not while the auto-desk trades: then the account alone pays and an instalment the account cannot cover waits, unpenalised; ' +
        'a miss adds 3% to the balance, costs 35 credit points and lets the bank offset 35% of your deposits each week until it is repaid. ' +
        'Plans are quoted per week because a week is the unit of time here; the yearly figure beside each rate is what it compounds to. ' +
        'The current account pays 0.04% a day on whatever is deposited in it. ' +
        'Every plan locks your money for its whole term and pays principal plus fixed profit into the current account on the day it matures; ' +
        'breaking one early returns the principal less 2% and forfeits the profit.</p>' +
      '</div>' +
    '</section>';

    // The bank lives in its own tab in the side slider: it mounts into the
    // page slot the app renders for that tab and nowhere else.
    function syncMount() {
      var host = document.getElementById("rift-bank-page");
      if (!host) return;
      if (panel.parentNode !== host) {
        host.appendChild(panel);
        paint();
      }
    }
    syncMount();
    setInterval(syncMount, 300);
    if (window.MutationObserver) {
      new window.MutationObserver(syncMount).observe(document.body, { childList: true, subtree: true });
    }

    panel.addEventListener("click", function (e) {
      var tabBtn = e.target.closest && e.target.closest("[data-tab]");
      if (tabBtn) { tab = tabBtn.getAttribute("data-tab"); paint(); return; }

      var btn = e.target.closest && e.target.closest("[data-act]");
      if (!btn) return;
      e.preventDefault();
      var act = btn.getAttribute("data-act");
      var row = btn.closest(".row");
      var payload = {};
      var pos = btn.getAttribute("data-pos");
      var loan = btn.getAttribute("data-loan");
      if (pos) payload.positionId = pos;
      if (loan) payload.loanId = loan;
      if (act === "bankDeposit") payload.amount = numberIn(row, "deposit", undefined);
      if (act === "bankWithdraw") payload.amount = numberIn(row, "withdraw", undefined);
      if (btn.getAttribute("data-all")) { payload.all = 1; delete payload.amount; }
      if (act === "bankTransfer") {
        var to = row && row.querySelector('[data-field="to"]');
        payload.to = to ? to.value.trim() : "";
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "bankTakeLoan") {
        var sel = row && row.querySelector('[data-field="weeks"]');
        payload.weeks = sel ? Number(sel.value) : 12;
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "stockBuy" || act === "stockSell") {
        payload.id = btn.getAttribute("data-stock");
        payload.frac = Number(btn.getAttribute("data-frac") || 0);
      }
      if (act === "stockBot") {
        payload.on = Number(btn.getAttribute("data-on") || 0) ? 1 : 0;
        var riskPick = btn.getAttribute("data-risk");
        if (riskPick) payload.risk = Number(riskPick);
      }
      if (act === "bankInvest") {
        payload.plan = btn.getAttribute("data-plan");
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "bankRepayLoan") {
        var amt = btn.getAttribute("data-amount");
        payload.amount = amt ? Number(amt) : undefined;
      }
      run(act, payload);
    });

    // Typing an amount into a plan's box reprices that plan's profit line.
    panel.addEventListener("input", function (e) {
      var input = e.target, a = api();
      if (!a || !input || !input.getAttribute) return;
      if (input.getAttribute("data-field") !== "amount") return;
      var row = input.closest && input.closest(".row");
      var box = row && row.querySelector("[data-forecast]");
      if (!box) return;
      var plan = a.plan(box.getAttribute("data-forecast"));
      if (!plan) return;
      box.innerHTML = planForecast(plan, Number(input.value) || 0);
    });

    // tick every countdown on screen, once a second, while the drawer is open
    setInterval(function () {
      if (!panel || !panel.isConnected) return;
      var ticks = panel.querySelectorAll("[data-countdown]");
      for (var i = 0; i < ticks.length; i++) {
        ticks[i].textContent = countdown(Number(ticks[i].getAttribute("data-countdown")));
      }
    }, 1000);

    // when an instalment's moment passes, ask the game to take it so the timer
    // starts again rather than sitting on "due now" until the next action
    var lastDue = 0, lastMature = 0;
    setInterval(function () {
      var s = st();
      if (!s || !s.bank) return;
      var now = Date.now();
      var positions = s.bank.positions || [];
      for (var j = 0; j < positions.length; j++) {
        var matures = positions[j].maturesAt;
        if (matures && matures <= now && matures > lastMature) {
          lastMature = matures;
          run("refresh", {});
          return;
        }
      }
      if (!s.bank.loans) return;
      for (var i = 0; i < s.bank.loans.length; i++) {
        var due = s.bank.loans[i].nextDue;
        if (due <= now && due > lastDue) {
          lastDue = due;
          run("refresh", {});
          return;
        }
      }
    }, 4000);

    // The board is cheap to paint but a tick is not, so the two run on their own
    // clocks: repaint on every price step, and ask the game for a fresh tick at
    // most once a sync window. The first paint after the tab opens is stale, so
    // it pulls straight away instead of waiting the window out.
    var exchangeBusy = false, lastPull = 0,
      stepMs = (xapi() && xapi().stepMs) || 1000,
      syncMs = (xapi() && xapi().syncMs) || 5000;
    setInterval(function () {
      if (tab !== "exchange" || !panel || !panel.isConnected) return;
      paint();
      if (exchangeBusy || Date.now() - lastPull < syncMs) return;
      lastPull = Date.now();
      exchangeBusy = true;
      Promise.resolve(run("refresh", {})).then(function () { exchangeBusy = false; },
        function () { exchangeBusy = false; });
    }, stepMs);

    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
/* === The Mercenary Exchange ===
   Travel pays on the player market; the armory is what makes a full world
   tour worth flying. One of every foreign item becomes a Mercenary Coin
   manifest, coins commission gear that is never sold for cash, and both the
   number of commissions and the profit on them grow more slowly than the city
   does. Plain DOM, mounted into the page slot the app renders for the
   Mercenary tab, so it survives React re-renders and works the same on a
   phone. */
(function () {
  var tab = "exchange";
  var slot = "melee";
  var aslot = "helmet";
  var mounted = false;
  var panel = null;

  function st() { return window.__rift && window.__rift.state; }
  function api() { return (window.__rift && window.__rift.mercenary) || null; }
  function merc() { return (st() && st().merc) || { coins: 0, sets: 0, gear: [], made: {}, equipped: {} }; }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function clock(ms) {
    if (!(ms > 0)) return "due now";
    return Math.ceil(ms / 60000) + "m";
  }
  function pct(n) { return "+" + (Math.round((n || 0) * 10) / 10) + "%"; }

  /* One icon system for the whole game, drawn in the same material as the
     armour set: gunmetal shell, a pale specular band, amber accents and dark
     recesses. Flat fills on a transparent 24-unit canvas, nothing inheriting
     currentColor, and no icon casts a glow - glow belongs to premium gear.
     Specs are "code:path" parts joined by |: s shell, m recess, h specular,
     t metal, a amber, A lit amber, d edge. */
  var ICON_MAT = {"s":"#4b5563","m":"#232932","h":"#c2cbd6","t":"#8b95a3","a":"#ff8a00","A":"#ffc46b","d":"#0b0e12"};
  var ICON_G = {"home":"s:M4 21V10.4L12 3.4l8 7V21h-5.4v-6.2H9.4V21z|h:M4 10.4L12 3.4l8 7-1.4 1.6L12 5.8 5.4 12z|a:M13.4 21v-6.2h2.2V21z|t:M9.4 21v-2.4h5.2V21z","items":"s:M3.4 8.2L12 3l8.6 5.2v9.6L12 23l-8.6-5.2z|m:M6.6 9.9h10.8v5.4H6.6z|a:M10.4 11.2h3.2v2.8h-3.2z|h:M12 3l8.6 5.2-1.4.9L12 4.6 4.8 9.1 3.4 8.2z|t:M4.8 9.1L12 13.4l7.2-4.3v1.8L12 15.2 4.8 10.9z","awards":"s:M12 2.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16l-5.3 2.8 1.1-5.9L3.5 8.8l5.9-.8z|a:M12 6.2l1.4 3 3.3.4-2.4 2.3.6 3.3-2.9-1.6-2.9 1.6.6-3.3-2.4-2.3 3.3-.4z|t:M9.4 18.4l1 3.6 1.6-1.4 1.6 1.4 1-3.6-2.6.9z","events":"s:M3.6 5.4h16.8v15.2H3.6z|h:M3.6 5.4h16.8v4.2H3.6z|a:M7.4 12.4h3.4v3.4H7.4z|m:M13.2 12.4h3.4v3.4h-3.4z|m:M7.4 17.2h9.2v1.8H7.4z|t:M6.2 3.4h2.2v3.6H6.2zM15.6 3.4h2.2v3.6h-2.2z","crimes":"s:M4.4 10.6C4.4 6.4 7.8 3.6 12 3.6s7.6 2.8 7.6 7v6.2c0 2.4-1.6 3.6-3.6 3.6H8c-2 0-3.6-1.2-3.6-3.6z|m:M6.8 9.4h10.4v3H6.8z|a:M8.2 10.2h3v1.4h-3zM13 10.2h3v1.4h-3z|h:M7 6.4c1.4-1.6 3.2-2.4 5-2.6 1.4-.2 2.8.2 4 1-2.2-.2-5.4.4-9 1.6z|t:M6.6 15.6h10.8v1.6H6.6z","gym":"m:M2.6 10.4h18.8v3.2H2.6z|s:M4.4 5.8h4v12.4h-4zM15.6 5.8h4v12.4h-4z|h:M4.4 5.8h1.5v12.4H4.4zM15.6 5.8h1.5v12.4h-1.5z|a:M9.6 9.2h4.8v5.6H9.6z|t:M1.2 8h2.2v7.8H1.2zM20.6 8h2.2v7.8h-2.2z","attack":"s:M7.6 21.4c-2.4-1.6-3.8-4-3.8-6.8V8.4c0-.9.8-1.6 1.7-1.6s1.7.7 1.7 1.6v3.4h.8V4.6c0-.9.8-1.6 1.7-1.6s1.7.7 1.7 1.6v5.6h.8V3.4c0-.9.8-1.6 1.7-1.6s1.7.7 1.7 1.6v6.8h.8V6c0-.9.8-1.6 1.7-1.6s1.7.7 1.7 1.6v8.6c0 3-1.6 5.6-4.4 7z|a:M8.2 14.4h6.6v2.6H8.2z|h:M9.6 5.4h1v4.8h-1z|t:M7.6 21.4h8.2l-.6 1.6H8.2z","market":"s:M3.8 8.4h16.4L19 21.4H5z|h:M3.8 8.4h16.4l-.2 2H4z|a:M9.4 8.4V7c0-1.5 1.2-2.6 2.6-2.6s2.6 1.1 2.6 2.6v1.4h-1.8V7c0-.5-.4-.8-.8-.8s-.8.3-.8.8v1.4z|m:M8.6 13.4h6.8v5.2H8.6z|t:M10 14.6h4v2.8h-4z","jobs":"s:M2.8 8.4h18.4v11.8H2.8z|h:M2.8 8.4h18.4v3H2.8z|a:M10.2 13.6h3.6v2.4h-3.6z|t:M9 8.4V6.6c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6v1.8h-1.8V6.8h-2.4v1.6z","education":"s:M2.2 9L12 4.4 21.8 9 12 13.6z|m:M5.4 11.6l6.6 3.2 6.6-3.2v4.8L12 19.6l-6.6-3.2z|h:M2.2 9L12 4.4v2.1L3.9 9.4z|a:M11.2 6.6h1.6v5.4h-1.6z|t:M19.6 9.8h1.5v5.4l-2.2 1-.7-1.4 1.4-.6z","property":"s:M3 21V9.2L12 3l9 6.2V21z|h:M3 9.2L12 3l9 6.2-.9 1.4L12 5 3.9 10.6z|m:M10.2 21v-6.4h3.6V21z|a:M6 12.4h3v3H6zM15 12.4h3v3h-3z","travel":"s:M12 1.6c.7 0 1.2.6 1.2 1.3v4.6l8.2 5.4v2.6l-8.2-2.2v3.9l2.8 2.1v2.1L12 20.2l-4 1.2v-2.1l2.8-2.1v-3.9l-8.2 2.2v-2.6l8.2-5.4V2.9c0-.7.5-1.3 1.2-1.3z|h:M11.2 2.6h1.6v4.4h-1.6z|a:M10 12.2h4v2h-4z","faction":"s:M5.4 21V3.2h13.2l-2.8 5.4 2.8 5.4H7.2V21z|h:M7.2 3.2h11.4l-2.4 4.6-9 .4z|a:M7.2 9.6h8.2l1 1.4H7.2z|m:M3.4 3.2h2.6v19.4H3.4z","armory":"s:M12 2.2l8.6 3.4v7.2c0 4.8-3.4 7.9-8.6 9.6-5.2-1.7-8.6-4.8-8.6-9.6V5.6z|m:M12 4.4l6.8 2.7v5.7c0 3.5-2.4 5.8-6.8 7.3-4.4-1.5-6.8-3.8-6.8-7.3V7.1z|h:M12 2.2l8.6 3.4v2.2L12 4.5z|a:M12 8.4l4 4.4-1.6 1.6-2.4-2.6-2.4 2.6-1.6-1.6z|A:M11.1 13.4h1.8v2.8h-1.8z","jail":"s:M4.6 3.4h14.8v17.2H4.6z|m:M7 5.6h1.8v12.8H7zM11.1 5.6H13v12.8h-1.9zM15.2 5.6h1.8v12.8h-1.8z|a:M7 10.8h10v1.6H7z|h:M4.6 3.4h14.8v1.6H4.6z","hospital":"s:M4 3.4h16v17.2H4z|m:M7.4 6.6h9.2v10.8H7.4z|a:M10.6 8.6h2.8v3.4h3.4v2.8h-3.4v3.4h-2.8v-3.4H7.2v-2.8h3.4z|h:M4 3.4h16v1.4H4z","missions":"s:M12 2.6c5.2 0 9.4 4.2 9.4 9.4s-4.2 9.4-9.4 9.4S2.6 17.2 2.6 12 6.8 2.6 12 2.6z|m:M12 5.4c3.6 0 6.6 3 6.6 6.6s-3 6.6-6.6 6.6S5.4 15.6 5.4 12 8.4 5.4 12 5.4z|a:M12 8.4c2 0 3.6 1.6 3.6 3.6s-1.6 3.6-3.6 3.6S8.4 14 8.4 12 10 8.4 12 8.4z|t:M11.1 1h1.8v2.6h-1.8zM11.1 20.4h1.8V23h-1.8zM1 11.1h2.6v1.8H1zM20.4 11.1H23v1.8h-2.6z","newspaper":"s:M3.2 5.6h13.4v13.4H3.2z|m:M16.6 8.2h2.4c1 0 1.8.8 1.8 1.8v6.6c0 1.2-1 2.2-2.2 2.2h-2z|a:M5.2 7.6h6.4v4.6H5.2z|t:M5.2 13.6h9.4v1.5H5.2zM5.2 16.1h6.6V17.6H5.2z","hof":"s:M3.2 20.4l1.4-12 4.6 4 2.8-7.2 2.8 7.2 4.6-4 1.4 12z|h:M4.4 9.6l4.4 3.8 3.2-6.6v10.4H4.9z|a:M4.6 21.4h14.8v1.6H4.6z|A:M11.1 12.6h1.8v3.4h-1.8z","bank":"s:M2.6 21V9.4L12 3.4l9.4 6V21z|h:M2.6 9.4L12 3.4l9.4 6-1 1.6L12 5.4 3.6 11z|m:M6.2 12.4h2.2v6.2H6.2zM10.9 12.4h2.2v6.2h-2.2zM15.6 12.4h2.2v6.2h-2.2z|a:M10.9 12.4h2.2v2H10.9z|t:M2.6 19.2h18.8v1.8H2.6z","more":"s:M3.6 5.2h16.8v13.6H3.6z|m:M3.6 5.2h16.8v3.2H3.6z|h:M3.6 5.2h16.8v1H3.6z|a:M6.2 12h3.2v3.4H6.2zM10.4 12h3.2v3.4h-3.2zM14.6 12h3.2v3.4h-3.2z","saw":"s:M3.4 9.4h6.2l2 5.2-2 5.2H3.4z|h:M4.8 10.8h4v7.6h-4z|s:M11.6 11.6h4.8v2.2h-4.8z|m:M17.4 11.6h3.4l-1 2.2h-2.4z|a:M17.8 13.8l1.8 3.6-1.8.9-1.8-3.6z|t:M5.6 7.2h2.4v2.2H5.6z","coat":"s:M8.2 3.2l3.8 2.4 3.8-2.4 4.2 3.4-2.2 4.2v11H6.2v-11L4 6.6z|m:M12 5.6v16.2M9.2 10h5.6v2H9.2z|h:M8.2 3.2l1.4 1.2-1.2 2-1.4-1.2z|a:M10.6 13.4h2.8V16h-2.8z|t:M10.6 7.4h2.8v1.8h-2.8z","vest":"s:M8.4 3.2h2.8l.8 2.2h.2l.8-2.2h2.8l3.2 3v12.2l-4.4 2.4-4-.4-4 .4-4.4-2.4V6.2z|m:M12 5.4v14.6|h:M8.4 3.2h2.8l-.6 3.4H8.2zM15.6 3.2h-2.8l.6 3.4h2.4z|a:M5.4 9.6h2.6v4.2H5.4zM16 9.6h2.6v4.2H16z|A:M11.1 10.2h1.8v5h-1.8z","robot":"s:M5.4 7.6h13.2c1 0 1.8.8 1.8 1.8v8.4c0 1-.8 1.8-1.8 1.8H5.4c-1 0-1.8-.8-1.8-1.8V9.4c0-1 .8-1.8 1.8-1.8z|m:M7.8 11h3.2v3H7.8zM13 11h3.2v3H13z|a:M7.8 11h3.2v3H7.8zM13 11h3.2v3H13z|t:M11.1 2.4h1.8v3.4h-1.8z|h:M5.4 7.6h13.2v1.6H5.4z|m:M9.4 16.4h5.2v1.6H9.4z","syringe":"s:M4.2 19.8l4-4M2.6 21.4l2.2-2.2|m:M7.8 16.2l9.6-9.6 2 2-9.6 9.6z|h:M17.4 6.6l2-2 2 2-2 2z|a:M8.6 16.6l1.4 1.4-2 2-1.4-1.4z|t:M11.4 12.2l1.4 1.4-1.6 1.6-1.4-1.4z","droplet":"s:M12 2.2c3.6 4 6.2 7 6.2 10.6 0 3.6-2.8 6.4-6.2 6.4s-6.2-2.8-6.2-6.4C5.8 9.2 8.4 6.2 12 2.2z|h:M8.4 12.4c0-1.8 1-3.6 2.4-5.2-1.2 2-1.6 3.8-1.4 5.4z|a:M9.6 15.2h4.8v1.6H9.6z","pill":"s:M3.4 13.4l10-10c1.6-1.6 4-1.6 5.6 0l1.6 1.6c1.6 1.6 1.6 4 0 5.6l-10 10c-1.6 1.6-4 1.6-5.6 0l-1.6-1.6c-1.6-1.6-1.6-4 0-5.6z|h:M5.2 11.6l9.8-9.8 2 2-9.8 9.8z|a:M11.1 8.4l4.5 4.5-2 2-4.5-4.5z","cup":"s:M5.6 6.4h10.8l-1.4 14.2H7z|m:M16.4 8.6h2.8c1 0 1.8.8 1.8 1.8v2.4c0 2-1.6 3.4-3.6 3.4h-1.6|h:M6.8 6.4h2.2v14.2H6.8z|a:M8.6 10.2h5.4v2.2H8.6z|t:M4.4 21.4h13.2v1.6H4.4z|A:M12.4 2.4h1.6v3.2h-1.6z","ticket":"s:M2.8 7.4h18.4v3.2c-1.4 0-2.4 1.1-2.4 2.4s1 2.4 2.4 2.4v3.2H2.8v-3.2c1.4 0 2.4-1.1 2.4-2.4s-1-2.4-2.4-2.4z|m:M7.4 7.4h1.8v11.2H7.4z|a:M11.4 10.4h6.6v1.8h-6.6zM11.4 14h4.4v1.8h-4.4z|t:M3.6 8.2h3V10h-3z","teddy":"s:M7.4 5.2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM16.6 5.2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z|s:M12 6.6c4 0 6.8 2.8 6.8 6.4 0 3.6-2.6 6-6.8 6s-6.8-2.4-6.8-6c0-3.6 2.8-6.4 6.8-6.4z|m:M9 12.4h2v1.8H9zM13 12.4h2v1.8h-2z|a:M11.1 15.4h1.8V17h-1.8z|t:M10.6 18.6h2.8v1.6h-2.8z","moai":"s:M6.4 3.2h11.2c1.4 0 2.4 1 2.4 2.4v13.2c0 1.2-1 2.2-2.2 2.2H6.2C5 21 4 20 4 18.8V5.6c0-1.4 1-2.4 2.4-2.4z|m:M7.4 6.6h9.2v3.2H7.4z|h:M7.4 6.6h2.4v3.2H7.4z|a:M8.6 12.4h6.8v2.6H8.6z|A:M10.4 16.4h3.2v2H10.4z","ring":"s:M12 9.4c4 0 7.2 3.2 7.2 7.2S16 23.8 12 23.8 4.8 20.6 4.8 16.6 8 9.4 12 9.4z|m:M12 11.6c2.8 0 5 2.2 5 5s-2.2 5-5 5-5-2.2-5-5 2.2-5 5-5z|a:M12 13.6c1.6 0 3 1.4 3 3s-1.4 3-3 3-3-1.4-3-3 1.4-3 3-3z|h:M9.6 3.4l2.4-2 2.4 2-1.2 4.6h-2.4z|A:M11.2 6.4h1.6v3h-1.6z","bulb":"s:M12 2.2a6.4 6.4 0 0 1 3.4 11.8v2.4H8.6v-2.4A6.4 6.4 0 0 1 12 2.2z|m:M8.6 17.4h6.8v1.8H8.6zM9.4 20.2h5.2v1.8H9.4z|h:M9.4 6.4c.8-1.2 2-1.8 3.2-1.8-1.6.6-2.6 1.6-3.2 3z|a:M10.6 9.6h2.8v4.4h-2.8z","coin":"s:M12 2.6c5.2 0 9.4 4.2 9.4 9.4s-4.2 9.4-9.4 9.4S2.6 17.2 2.6 12 6.8 2.6 12 2.6z|h:M12 4.6c4 0 7.4 3.4 7.4 7.4l-2 .2c0-3-2.4-5.6-5.4-5.6z|a:M10.4 8.4h3.2v7.2h-3.2z|A:M11.2 6h1.6v12h-1.6z","gem":"s:M12 2.2l7.4 4.6 2.2 5.6L12 22 1.8 12.4 4 6.8z|h:M12 2.2l3.6 4.6L12 22 8.4 6.8z|a:M4.6 10.2h14.8v1.8H4.6z|A:M6.4 6.6h4L12 9H7.2z","box":"s:M3.4 7.2h17.2v13.6H3.4z|m:M3.4 7.2l3.2-3.6h10.8l3.2 3.6z|h:M3.4 7.2h17.2v1.8H3.4z|a:M10.4 7.2h3.2v6.4h-3.2z|t:M3.4 12.6h17.2v1.4H3.4z","wine":"s:M7.4 2.6h9.2l-.8 7.2c-.2 2.2-1.8 3.6-3.8 3.6s-3.6-1.4-3.8-3.6z|m:M11.1 13.4h1.8v5.4h-1.8z|s:M7.4 20.4h9.2v2.4H7.4z|h:M8.6 3.8h2.4l-.4 4.2H8.8z|a:M8 8.4h8v1.6H8z","trophy":"s:M6.4 3.2h11.2v5.2c0 3.6-2.4 6-5.6 6s-5.6-2.4-5.6-6z|m:M6.4 4.4H3.2v2.8c0 2.2 1.4 3.6 3.6 3.6M17.6 4.4h3.2v2.8c0 2.2-1.4 3.6-3.6 3.6|a:M11.1 13.6h1.8v4.4h-1.8z|t:M7.4 18h9.2v2.2H7.4zM6 20.8h12v2.2H6z|h:M7.6 3.2h2.2v4h-2.2z","chain":"s:M4.2 9.4h5.6c1.4 0 2.6 1.2 2.6 2.6s-1.2 2.6-2.6 2.6H4.2C2.8 14.6 1.6 13.4 1.6 12s1.2-2.6 2.6-2.6zM14.2 9.4h5.6c1.4 0 2.6 1.2 2.6 2.6s-1.2 2.6-2.6 2.6h-5.6c-1.4 0-2.6-1.2-2.6-2.6s1.2-2.6 2.6-2.6z|m:M9.4 11.1h5.2v1.8H9.4z|a:M3.2 11.1h4.4v1.8H3.2z|A:M16.4 11.1h4.4v1.8h-4.4z","chart":"s:M3.4 13.4h3.2v7.4H3.4zM9 8.6h3.2v12.2H9z|m:M14.6 3.4h3.2v17.4h-3.2z|a:M2.2 21.2h19.6v1.8H2.2z|h:M9.4 9.6h1.2v4.4H9.4z|t:M14.8 4.4h1.2v5h-1.2z","glove":"s:M7.4 21.4c-2.6-1.6-4-4.2-4-7V8.4c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v3.2h.8V4.4c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v6.2h.8V3.4c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v7.2h.8V6.2c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v8.6c0 3-1.8 5.6-4.6 6.8z|m:M4.4 15.4h11.4v2.4H4.4z|a:M6.4 13.4h4.2v3.4H6.4z|t:M11.6 18.6h4.2v1.8h-4.2z","store":"s:M3 9.4h18v12.2H3z|m:M2.2 4.6h19.6l1 4.8H1.2z|h:M4.4 9.4h4v6.2h-4z|a:M10.4 11.4h3.2v5.4h-3.2z|t:M15.4 9.4h4v4.2h-4z|A:M4.4 17.4h15.2V21H4.4z","axe":"s:M11.4 21.4l-1.8-1.8L18 5.2l1.8 1.8z|m:M14.4 2.4l7 7-3.4 3.4-7-7z|h:M16 3.8l5.6 5.6-1.4 1.4-5.6-5.6z|a:M9.4 15.4l2.2 2.2-1.6 1.6-2.2-2.2z|t:M3.4 19.2l2.6-2.6 2.2 2.2-2.6 2.6z","check":"s:M3.2 11.2l4.6-4.6 4.4 4.4 7.4-7.4 2.6 2.6-10 10z|h:M4.6 11.2l3.2-3.2 1.4 1.4-3.2 3.2z|a:M13.4 15.6h8v2.4h-8z","pin":"s:M12 2.2c3.6 0 6.6 3 6.6 6.6 0 4.6-6.6 12.2-6.6 12.2S5.4 13.4 5.4 8.8c0-3.6 3-6.6 6.6-6.6z|m:M12 6c1.6 0 2.8 1.2 2.8 2.8S13.6 11.6 12 11.6 9.2 10.4 9.2 8.8 10.4 6 12 6z|a:M11.1 16.4h1.8v3.2h-1.8z|h:M8.4 5.6c.8-1 2-1.6 3.2-1.6-1.4.6-2.4 1.4-3.2 2.6z","folder":"s:M2.6 6.4h6.6l2 2.4h10.2v12.4H2.6z|m:M2.6 10.4h18.8v10.8H2.6z|h:M2.6 6.4h6.6l2 2.4H2.6z|a:M5.4 13.4h7.2v1.8H5.4zM5.4 16.4h4.8v1.8H5.4z|t:M17.4 12.4h2.6v4h-2.6z","cash":"s:M2.4 6.2h19.2v11.6H2.4z|m:M5 8.6h6.4v6.8H5z|h:M2.4 6.2h19.2v1.6H2.4z|a:M13.6 10h2.8v2.6h-2.8zM17.4 10h2.8v2.6h-2.8z|t:M13.6 14h6.6v1.6h-6.6z","siren":"s:M6.4 20.6c-2.4 0-4.2-1.8-4.2-4.2v-4.6C2.2 7.4 6.6 3.4 12 3.4s9.8 4 9.8 8.4v4.6c0 2.4-1.8 4.2-4.2 4.2z|m:M5.6 13.4h12.8v4.2H5.6z|a:M6.6 14.4h3.6v3.2H6.6z|A:M11.4 14.4h3.6v3.2h-3.6z|h:M8.4 6.4c1-1 2.4-1.6 3.8-1.8-1.6.8-2.8 1.6-3.6 2.8z|t:M3 21.4h18v1.6H3z","grenade":"s:M9.4 9.6h5.2c1.7 0 3 1.3 3 3v3.8c0 2.7-2.1 4.8-4.8 4.8h-1.1c-2.7 0-4.8-2.1-4.8-4.8v-3.8c0-1.7 1.3-3 3-3z|h:M10.4 6.4h3.2v3.4h-3.2z|a:M13.4 3.8h5.4v1.8h-5.4z|t:M19 5.6h2.2v1.6h-2.2z|m:M10.6 12.8h2.4v2.4h-2.4z|s:M8.6 7.6h7.4v1.6H8.6z","w_melee":"s:M3 20.8l4.2-4.2 2.6 2.6-4.2 4.2z|s:M7.6 16.4L16.4 5c1.2-1.6 3.2-1.9 4.2-.7l.6.8c.8 1.1.3 2.8-.9 4.3l-9 10.3z|h:M10.6 12.6l6.4-8.6 1.1.9-6.1 9.2z|m:M15 18.6l3.4-3.4 2.4 2.4-3.4 3.4z|t:M14.4 13.6l2.6 2.6-1.2 1.2-2.6-2.6z|a:M12.4 17.2l2.4 2.4-1.5 1.5-2.4-2.4z","w_long":"s:M1.8 11.4h3.4v2.8H1.8z|s:M5 10.2h3.4v4.4H5z|s:M8.2 9.4h9.2v4.6H8.2z|m:M17.2 10.2h4.4v2.2h-4.4z|m:M21.4 9.8h1.6v3h-1.6z|h:M9 9.4h6.6v1.2H9z|a:M9.6 11.4h2.8v1.8H9.6z|m:M10.4 14h3.2l-.5 4.2h-2.7z|m:M14.6 14h2.6l-1.2 4.4h-2.4z|t:M15.6 12.6h2l-.6 1.6h-1.8z|m:M9.6 12.4h2.2v1.6H9.6z","w_short":"s:M3.2 6.6h14.4v5H3.2z|m:M17.6 7.4h3.2v3.4h-3.2z|h:M4 6.6h9.6v1.3H4z|a:M5.6 8h3.2v2.2H5.6z|s:M10.6 11.6h4.2l-2.3 8.4H8.6z|t:M9.2 12.6h2v2.4H9.2z|m:M6.8 15.2h1v2.6h-1z|t:M14.6 6.6h1.4v1.6h-1.4z|m:M11 19.4h3.4l.4 1.6h-3.4z","w_melee_h":"t:M9.2 14.4l2.6 2.6-2.2 2.6-2.6-2.6z","w_melee_m":"a:M13.6 15.8l2 2-1.6 1.8-2-2z","w_melee_x":"A:M16.6 6.4l2-2 1.4 1.4-2 2z","w_long_h":"t:M11 6.8h6.2v2.4H11zM11.6 9.2h1.4v1.2h-1.4zM15.2 9.2h1.4v1.2h-1.4z","w_long_m":"m:M10.6 14.2h3.4l-.5 4h-2.8z","w_long_x":"a:M20.2 8.6h2.2v1.4h-2.2zM20.2 13.4h2.2v1.4h-2.2z","w_short_h":"t:M9.4 4.4h5.4v2H9.4zM10 6.4h1.2v.8h-1.2zM12.8 6.4H14v.8h-1.2z","w_short_m":"a:M12 12.6h1.8l-1 3.4h-1.6z","w_short_x":"m:M18.6 11.2h2.2v1.4h-2.2z","run":"s:M14.6 3.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2z|s:M9.4 8.2l3.6-1.2 2.4 2.6 3 1-1 2.2-3.6-1.4-1.4 3 3.2 3.4-1.6 4.2-2.4-.9 1.2-3.2-4.4-4.2z|a:M6.4 13.2h2.6l2.6 3.6-2.2 1.4z|t:M15.6 16.8l2.4-1 1.4 3.4-2.4 1z","bandage":"s:M8.8 2.6l12.6 12.6-6.2 6.2L2.6 8.8z|m:M11.8 5.6l6.6 6.6-4.6 4.6L7.2 10.2z|a:M9.4 8.4l2.2 2.2-1.6 1.6-2.2-2.2zM12.6 11.6l2.2 2.2-1.6 1.6-2.2-2.2z","book":"s:M2.8 4.2h8.4c1 0 1.6.6 1.6 1.6v14c0-.9-.7-1.5-1.6-1.5H2.8z|s:M21.2 4.2h-8.4c-1 0-1.6.6-1.6 1.6v14c0-.9.7-1.5 1.6-1.5h8.4z|h:M3.8 5.4h6.6v1.4H3.8z|a:M17.6 6.8h2.2v7.6h-2.2z","bolt":"s:M13.4 2L5.4 13.6h5l-1.8 8.4 8.2-11.8h-5.2z|h:M12.6 4.6l-3.4 5h3.4z|a:M11 15.4h3.4l-2 3z","brain":"s:M12 4.2c1.2-1.6 4.6-1.8 5.6.6 2.2.4 3.4 2.2 3.4 4.2 1.6 1.2 1.6 3.6.4 4.8.6 3.2-2.2 5.6-5 4.6-1.2 1.6-4 1.8-5.2 0-2.8 1-5.6-1.4-5-4.6-1.2-1.2-1.2-3.6.4-4.8 0-2 1.2-3.8 3.4-4.2 1-2.4 4.4-2.2 5.6-.6z|m:M12 7.6v9.6M9 9.4c1.4.4 2 1.4 2 2.6M15 9.4c-1.4.4-2 1.4-2 2.6M9.4 14.4c1.2.2 1.8 1 1.8 2M14.6 14.4c-1.2.2-1.8 1-1.8 2|a:M11.2 5.2h1.6v3h-1.6z","heart":"s:M12 21.2C6.6 17.6 3 14.4 3 10.2 3 7 5.4 4.4 8.4 4.4c1.6 0 3 .8 3.6 2 .6-1.2 2-2 3.6-2 3 0 5.4 2.6 5.4 5.8 0 4.2-3.6 7.4-9 11z|h:M6.6 6.8c1.2-.6 2.4-.2 3 .8l-3.6 3.6c-.6-1.6-.4-3.6.6-4.4z|a:M14.6 9.2h2.4v2.4h-2.4z","meat":"s:M15.6 2.8c3 0 5.6 2.4 5.6 5.4 0 2.2-1.4 3.6-2.6 5.2-.6.8-.6 1.8-1.4 2.8L12.4 21c-2.6 1.4-5.6.4-6.6-2-1-2.2 0-4.6 2.2-5.4l4-1.4c.6-.2 1-.6 1.4-1.2l.4-4.4c.2-2.2 1-3.8 1.8-3.8z|m:M13.6 14.6l4.6 4.6-2 2-4.4-4.6z|h:M16.8 5.2c1.4 0 2.4 1 2.4 2.2l-4.2 1c0-1.8.6-3.2 1.8-3.2z|t:M9 16.4l2.4-1 1 2.4-2.6.8z","watch":"s:M12 3.2c4.8 0 8.8 4 8.8 8.8s-4 8.8-8.8 8.8S3.2 16.8 3.2 12 7.2 3.2 12 3.2z|m:M12 5.8c3.4 0 6.2 2.8 6.2 6.2S15.4 18.2 12 18.2 5.8 15.4 5.8 12 8.6 5.8 12 5.8z|a:M11.1 7.4h1.8v4.2h3v1.8h-4.8z|t:M9.8 1.2h4.4v1.9H9.8zM9.8 20.9h4.4v1.9H9.8z","info":"s:M12 2.6c5.2 0 9.4 4.2 9.4 9.4s-4.2 9.4-9.4 9.4S2.6 17.2 2.6 12 6.8 2.6 12 2.6z|m:M12 5.4c3.6 0 6.6 3 6.6 6.6s-3 6.6-6.6 6.6S5.4 15.6 5.4 12 8.4 5.4 12 5.4z|a:M11 7.2h2v2.2h-2zM11 10.8h2v6h-2z","purse":"s:M3.4 9.4h17.2l-1.6 11.2H5z|h:M3.4 9.4h17.2l-.2 1.6H3.6z|a:M9.4 9.4V7.8c0-1.4 1.2-2.4 2.6-2.4s2.6 1 2.6 2.4v1.6h-1.9V7.8c0-.4-.3-.6-.7-.6s-.7.2-.7.6v1.6z|m:M9.6 14.2h4.8v3.6H9.6z|t:M10.8 15.2h2.4v1.6h-2.4z","car":"s:M2.6 15.2l1.4-5.4c.4-1.4 1.4-2.2 2.8-2.2h10.4c1.4 0 2.4.8 2.8 2.2l1.4 5.4v3.2H2.6z|m:M5.4 12h13.2l-.9-2.6c-.2-.6-.6-.9-1.2-.9H7.5c-.6 0-1 .3-1.2.9z|h:M6 9.6h9.2l.5 1.4H5.6z|a:M4.4 15.4h2.6V17H4.4zM17 15.4h2.6V17H17z|t:M9.4 18.6h1.6v2.2H9.4zM13 18.6h1.6v2.2H13z","id":"s:M2.8 5h18.4v14H2.8z|m:M5.4 8.2h4.4v7.6H5.4z|h:M11.4 8.4h7.2v1.6h-7.2z|t:M11.4 11.4h7.2v1.6h-7.2z|a:M11.4 14.4h4.6V16h-4.6z|m:M7.6 12.6a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM5.9 14.8c0-1 1.5-1.4 1.7-1.4h.1c.2 0 1.7.4 1.7 1.4z","glasses":"s:M2.4 9.6h7.6c.6 0 1 .4 1 1v2.2c0 2.2-1.4 3.6-3.6 3.6H6c-2.2 0-3.6-1.4-3.6-3.6zM14 9.6h7.6v3.2c0 2.2-1.4 3.6-3.6 3.6h-1.4c-2.2 0-3.6-1.4-3.6-3.6v-2.2c0-.6.4-1 1-1z|m:M10 11.4h4v1.6h-4z|h:M3.6 10.6h5.2v1.4H3.6zM15.2 10.6h5.2v1.4h-5.2z|a:M4.8 12.8h2.4v1.8H4.8zM16.4 12.8h2.4v1.8h-2.4z","bat":"s:M2.2 8.4c2.6-.4 4.4.6 6 2.2.8.8 1.4 1 2.2 1 .8 0 1.4-.2 2.2-1 1.6-1.6 3.4-2.6 6-2.2 1.4.2 2.2 1.4 1.8 2.6-.4 1.6-2 2.2-3.4 3-1.6.8-2 1.6-2.4 3.4-.2 1.4-1.4 2.2-2.6 1.6-.8-.4-1-1.2-1.6-1.2s-.8.8-1.6 1.2c-1.2.6-2.4-.2-2.6-1.6-.4-1.8-.8-2.6-2.4-3.4-1.4-.8-3-1.4-3.4-3-.4-1.2.4-2.4 1.8-2.6z|a:M7.4 10.2h2.2v1.8H7.4zM14.4 10.2h2.2v1.8h-2.2z|t:M11.1 11.6h1.8v3.6h-1.8z","lion":"s:M4.6 4.2l3.2 2.2c2.6-1 6-1 8.6 0l3.2-2.2-.6 4.4c.9 1.4 1.4 3 1.4 4.8 0 4.6-3.9 7.6-8.8 7.6S3.4 17.8 3.4 13.2c0-1.8.5-3.4 1.4-4.8z|m:M7.6 12.2h2.6v1.8H7.6zM13.8 12.2h2.6v1.8h-2.6z|a:M10.6 15.6h2.8l-1.4 1.6z|h:M6.6 6.6c.8-1.2 2.6-2 4.4-2.2-1.6.8-2.8 1.8-3.4 3.2z|t:M9.6 17.4h4.8v1.4H9.6z","wolf":"s:M5.6 3.4l3.6 2.6c1.8-.6 3.8-.6 5.6 0l3.6-2.6-.4 5.2c.6 1.2 1 2.6 1 4 0 4.4-3.2 7.4-7 7.4s-7-3-7-7.4c0-1.4.4-2.8 1-4z|m:M8 11.8h2.4v1.6H8zM13.6 11.8H16v1.6h-2.4z|a:M10.8 15.2h2.4v1.4h-2.4z|t:M9.4 18.2h5.2v1.4H9.4z|h:M6.8 6.4c.6-1 1.8-1.8 3-2.2-1 1-1.8 2-2.2 3.2z","snake":"s:M17.6 3.2c2 0 3.6 1.4 3.6 3.4 0 2.6-2.4 3.4-4.8 3.8-2.4.4-4.6.8-6 2.2-1.2 1.2-1.4 3-.4 4.2.8 1 2.2 1.4 3.8 1.2 1.6-.2 3.2-.8 4.6-1.8l1.4 2.6c-1.8 1.2-4 2-6.2 2.2-3 .4-5.6-.8-6.8-2.8-1.6-2.6-.8-5.6 1.4-7.6 2-1.8 4.8-2.4 7.4-2.8 1.4-.2 2.6-.6 2.6-1.4 0-.6-.6-1-1.4-1z|a:M19 5.2h1.8v1.8H19z|h:M8.4 6.2c1.4-.6 3-.8 4.4-.8-1.4.6-2.8 1-4 1.8z|t:M19.6 18.6l1.8 2.6-2.6-.6z","boar":"s:M17.6 5.4c2.2 1 3.6 3 3.6 5.4 0 4-3.9 7-9.2 7-5 0-8.8-2.8-8.8-6.4 0-1.4.6-2.6 1.6-3.6L2.4 5.4l5.4 1.4c1.2-.4 2.6-.6 4-.6 1.8 0 3.4.4 4.8 1z|m:M6.4 9.6h2.6v1.8H6.4zM11.6 9.6h2.6v1.8h-2.6z|a:M8.4 13.4h5.2v1.8H8.4z|t:M15.4 13.2l2.4-1.4.6 1.6-2.4 1.4zM3.6 3.6l1.6 3.4-2.6.6z","club":"s:M3 20.8l3.6-3.6 2.4 2.4-3.6 3.6z|s:M8.4 15.6l1.8-2.6c-.8-1.4-.6-3.2.6-4.4l3-3c1-1 2.4-1.4 3.6-1.4l2.6 2.6c0 1.2-.4 2.6-1.4 3.6l-3 3c-1.2 1.2-3 1.4-4.4.6z|a:M12.4 10.2l1.8 1.8-1.4 1.4-1.8-1.8z|t:M15.6 18.4l3.2-3.2 2.2 2.2-3.2 3.2z","beer":"s:M4.6 5.4h10.8v15.2H4.6z|m:M15.4 8.6h3.2v3.4h-3.2z|h:M5.8 5.4h2v15.2h-2z|a:M7.8 8.6h6.4v2.6H7.8z|t:M7.8 13.4h6.4v1.8H7.8z|m:M4.6 3.4h10.8v2H4.6z|t:M7.4 20.6h4.6v1.4H7.4z","leaf":"s:M20.6 3.4c0 9.2-4.4 15-11.6 15-1.6 0-3-.4-4.2-1 0-8.6 5-12 10.4-12.6z|m:M4.8 17.4c1.2-4.6 4-8 8.4-10.2-3.6 3-6.2 6.4-7.2 10.2z|a:M14.4 6.2h3v2.6h-3z|h:M2.6 21.4L9 13l1.6 1.6-5.6 7z","cart":"s:M2.2 4h3.4l1 3.4h14.6l-2.6 8.2H7.4z|m:M7.4 15.6h11l.6 2H6.8z|a:M6.6 7.4h16l-2.4 7.4H8z|t:M9.6 19.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM17 19.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z","medal":"s:M8.4 2.2h7.2l1.4 6.2-5 3.4-5-3.4z|m:M9.6 2.2l2.4 5.4 2.4-5.4z|s:M12 9.4c3.4 0 6.2 2.8 6.2 6.2s-2.8 6.2-6.2 6.2-6.2-2.8-6.2-6.2S8.6 9.4 12 9.4z|a:M12 12l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z","stethoscope":"s:M4.6 2.6h2.4v6.6c0 2.6 1.8 4.4 4.4 4.4s4.4-1.8 4.4-4.4V2.6h2.4v6.6c0 3.8-2.6 6.6-6.2 6.8v2.6c0 1.4 1.2 2.4 2.6 2.4 1.2 0 2.2-.8 2.4-1.8l1.8.6c-.4 2-2.2 3.4-4.2 3.4-2.6 0-4.6-2-4.6-4.6v-2.6C6.8 17 4.2 14.2 4.2 10.4z|a:M15.4 13.2h2.6v2.6h-2.6z|h:M4.6 2.6h1v3.4h-1zM18.2 2.6h1v3.4h-1z|t:M4.6 2.2h2.4v1.4H4.6zM17 2.2h2.4v1.4H17z","scales":"s:M11.1 2.2h1.8v2.6h6v1.8H5.1V4.8h6z|m:M11.1 4.2h1.8v17.6h-1.8z|s:M2.6 8.2h18.8v1.8H2.6z|s:M2.6 10l3.6 6.4h-7.2z|s:M21.4 10l3.6 6.4h-7.2z|a:M9.4 7.4h1.8v1.8H9.4zM13 7.4h1.8v1.8H13z|t:M2.6 17.4h7.2v1.6H2.6zM14.2 17.4h7.2v1.6h-7.2zM8.6 21.4h6.8V23H8.6z","microscope":"s:M9.6 2.6h5.2c1 0 1.8.8 1.8 1.8v1.2l-2.2 5.4h-4.4L7.8 5.6V4.4c0-1 .8-1.8 1.8-1.8z|m:M12.6 11.2h3.4c2.6 0 4.6 2 4.6 4.6 0 2.4-1.8 4.4-4.2 4.6H7.4v-2.4h9c1.2 0 2.2-1 2.2-2.2 0-1.2-1-2.2-2.2-2.2h-3.8z|s:M3.4 20.8h17.2v1.8H3.4z|a:M4.2 10.4h6.2v2H4.2z|t:M13.6 6.6l2.2-1.2 2.4 4.6-2.2 1.2z","flask":"s:M9.4 2.2h5.2v1.6l-1 1.4v4.6l5.4 8.4c.8 1.2 0 2.8-1.4 2.8H6.4c-1.4 0-2.2-1.6-1.4-2.8l5.4-8.4V5.2l-1-1.4z|a:M7.6 14.4h8.8l2 3.2H5.6z|h:M9.6 3.6h1.2v5.2l-1.2 1.8z|t:M8.2 2.2h7.6v1.6H8.2z|A:M10.4 9.6h1.4v2h-1.4z","laptop":"s:M4.6 4.6h14.8v10.2H4.6z|m:M6.6 6.6h10.8v6.2H6.6z|s:M2.6 15.4h18.8l1.6 3.4H1z|h:M6.6 6.6h10.8v1.4H6.6z|a:M8.6 16.2h6.8v1.4H8.6z|t:M11.1 19.4h1.8v.8h-1.8z","van":"s:M2.6 6.4h11.2c1 0 1.8.4 2.4 1.2l3.4 4.2c.4.4.6 1 .6 1.6v4.6H2.6z|m:M4.4 8.2h8.2v5.2H4.4z|a:M3 18.2h2.8v2.2H3zM15.6 18.2h2.8v2.2h-2.8z|h:M4.4 8.2h8.2v1.4H4.4z|t:M13.6 8.8h2.4l2 2.6h-4.4z","tower":"s:M6.6 21.4V6.2h10.8v15.2z|m:M9 8.4h6v3h-6zM9 13h6v3h-6z|h:M6.6 6.2h10.8v1.6H6.6z|a:M11.1 17.4h1.8v4h-1.8z|t:M5.2 4.4h13.6v1.8H5.2zM11.1 1.6h1.8v2.8h-1.8z","courthouse":"s:M3 8.6L12 3.4l9 5.2v2H3z|s:M4.6 11.8h2.6v6.6H4.6zM10.7 11.8h2.6v6.6h-2.6zM16.8 11.8h2.6v6.6h-2.6z|h:M3 8.6L12 3.4v2.4L4.4 9.4z|a:M4.4 19.4h15.2v1.6H4.4z|t:M2.6 21.4h18.8v1.6H2.6z","city":"s:M2.6 21.4V10.6h5.2v10.8zM9.6 21.4V4.6h5.4v16.8zM16.8 21.4V12.4h4.6v9z|a:M4 12.6h1.4v1.4H4zM4 15.6h1.4v1.4H4zM11 6.6h1.4v1.4H11zM11 9.6h1.4v1.4H11zM11 12.6h1.4v1.4H11zM18.2 14.4h1.4v1.4h-1.4z|h:M9.6 4.6h5.4v1.4H9.6z|t:M11.6 16.6h1.6v4.8h-1.6z","castle":"s:M3 21.4V8.2h3.2v3.2h2.6V8.2h6.4v3.2h2.6V8.2H21v13.2z|m:M9 21.4v-5.4h6v5.4z|a:M5.2 12.4h2v2.6h-2zM16.8 12.4h2v2.6h-2z|h:M3 8.2h3.2v1.6H3zM8.8 8.2h6.4v1.6H8.8zM17.8 8.2H21v1.6h-3.2z|t:M11.4 16.6h1.4v4.8h-1.4z","island":"s:M2.4 17.6c2.4-1 5-1.4 9.6-1.4s7.2.4 9.6 1.4c-1.6 2.4-5 3.6-9.6 3.6s-8-1.2-9.6-3.6z|s:M12.6 15.4V9.2c2.6-2.6 5.4-3.2 8-2.6-.4 3.2-2.4 5.4-5.4 6.2z|a:M13.6 7.2c1.4-1.4 3.2-2 5-1.8-.6 1.6-1.8 2.8-3.4 3.4z|h:M4.6 18.6c2-.6 4.4-1 7.4-1-2.4.8-4.6 1.4-6.4 2z","scorpion":"s:M6.4 12.6c2-2.6 5.4-3.4 8.4-2 1.4.6 2.4 1.6 3 2.8l3.2-1.2c1.2-.4 2.2.8 1.6 1.8-.6 1.2-2 1.8-3.4 1.4l-2.4-.6c-.4 1.2-1.2 2.2-2.4 2.8-2.8 1.4-6.2.6-8-1.8-1-1.2-1.2-2.4-.6-3.6z|m:M6.6 5.4c1.6-1.2 3.8-1.2 5.2.2l1 1-1.6 1.6-1-1c-.6-.6-1.6-.6-2.2 0z|a:M9.4 11.6h2.2v1.8H9.4z|t:M7 15.6l-2 4.4-1.6-.8 2-4.4zM10 16.6l-1 4.6-1.8-.4 1-4.6zM13.4 16.6l1 4.6 1.8-.4-1-4.6zM16.4 15.6l2 4.4 1.6-.8-2-4.4z","swords":"s:M3.2 5.6L15.4 17.8l-2 2L1.2 7.6z|s:M20.8 5.6l-9.4 9.4-2-2 9.4-9.4z|m:M15.6 17.4l1.4-1.4 2.6 2.6c.6.6.6 1.4 0 2s-1.4.6-2 0z|m:M8.4 17.4L7 16l-2.6 2.6c-.6.6-.6 1.4 0 2s1.4.6 2 0z|a:M3.6 3.4l2.4-1.6 1.6 2.4-2.4 1.6zM20.4 3.4L18 1.8l-1.6 2.4 2.4 1.6z|h:M5.4 8.4l8.4 8.4-1 1-8.4-8.4z","lock":"s:M5.6 10.4h12.8v10.4H5.6z|m:M8.6 3.4h6.8c1.6 0 2.8 1.2 2.8 2.8v4.2h-2.8V6.4H8.6v4h-2.8V6.2c0-1.6 1.2-2.8 2.8-2.8z|a:M11 13.4h2v3.4h-2z|h:M5.6 10.4h12.8v1.4H5.6z|t:M9.4 5.4h5.2V7H9.4z","moneybag":"s:M12 4.6c3.4 0 6.6 2.8 8 6.2 1.6 3.8.6 8.2-2.6 10.2-3 1.8-7.8 1.8-10.8 0-3.2-2-4.2-6.4-2.6-10.2 1.4-3.4 4.6-6.2 8-6.2z|m:M9.6 3.2h4.8l1 1.8H8.6z|a:M8.6 12.4h6.8v1.9H8.6z|A:M11.1 10.4h1.8v6h-1.8z|t:M11.1 8.6h1.8v1.8h-1.8z","handshake":"s:M1.8 11.2l4.2-3.2 4.2 1.2 3 2.6 1.4-1 3.6 1.8 3.8-1.4v6.6l-4.4 2.6-4.2-1.6-3 1.6-4.4-2.2z|m:M8.6 13.6l3.4-1.6 3 2.8-2.6 2.2z|a:M10.4 15.4l1.6-1.6 1.6 1.6-1.6 1.6z|h:M2.6 11.6l3.6-2.6 3.2.8-3 2.6z|t:M17 11.8l4-1.4v1.8l-4 1.4z","hammer":"s:M12.6 2.2l9.2 9.2-3.4 3.4-9.2-9.2z|m:M4 9.4l4.6-4.6 6 6-4.6 4.6z|s:M3.2 20.6L9 14.8l2.8 2.8-5.8 5.8z|h:M14.2 3.8l6.8 6.8-1.2 1.2-6.8-6.8z|a:M7.6 11.4l2.8 2.8-1.4 1.4-2.8-2.8z|t:M3.6 19.4l1.8-1.8 2.8 2.8-1.8 1.8z","tophat":"s:M6.4 2.6h11.2v12.6H6.4z|m:M4 15.2h16l1.4 3.4H2.6z|h:M6.4 2.6h2.4v12.6H6.4z|a:M6.4 10.6h11.2v2.2H6.4z|t:M4 15.2h16v1.4H4z","anchor":"s:M11.1 4.6V2.6h-2.4V.8h6.6v1.8h-2.4v2h2.2v1.8h-6.4V4.6z|m:M11.1 6.6h1.8v14.2h-1.8z|s:M6.4 9.4h11.2v1.8H6.4z|a:M3.2 15.4h2.6c0 2.6 2.2 4.6 5.4 4.6v2.2c-4.6 0-8-3-8-6.8z|a:M18.2 15.4h2.6c0 3.8-3.4 6.8-8 6.8v-2.2c3.2 0 5.4-2 5.4-4.6z|t:M9.4 2.2h5.2v1.6H9.4z","moon":"s:M13.6 2.4c-5.4 0-9.6 4.2-9.6 9.6s4.2 9.6 9.6 9.6c2 0 3.8-.6 5.4-1.6-1.8-.4-3.2-1.4-4.2-2.8-2.2-3-1.6-7.4 1.2-9.8 1.2-1 2.6-1.6 3.8-1.8-1.6-1.8-3.8-3.2-6.2-3.2z|m:M11.2 6.6c-2.6 1.4-4 4.6-3.2 7.6.6 2.2 2.4 3.8 4.6 4.4-3.4.6-6.6-1.6-7.2-5-.6-3.4 1.8-6.6 5.8-7z|a:M17.4 8.4h1.8v1.8h-1.8z","shark":"s:M1.6 12.6c3.2-3.4 7.2-5 11.6-5 2.6 0 5 .6 7 1.8l2.2-2v5.4c0 .8-.4 1.4-1.2 1.8-2.6 1.2-5.6 1.8-9 1.8-4.4 0-8-1.4-10.6-3.8z|m:M4.6 15.4c2.8 1.6 6 2.2 9.6 2.2l-3 3.8H7.2z|a:M6.8 10.4h2.4v1.8H6.8z|h:M2.8 11.8c2.8-2.6 6.2-4 10-4.2-4 .8-7.4 2.4-10 4.2z|t:M20 9.4l1.6-1.6v2.8h-1.6z"};
  var ICON_EMOJI = {"💪":"attack","🛡️":"armory","🏃":"run","🎯":"missions","🔪":"w_melee","🩹":"bandage","📖":"book","⚡":"bolt","🧠":"brain","❤️":"heart","🍗":"meat","⏱️":"watch","ℹ️":"info","🛍️":"market","👛":"purse","🚗":"car","👊":"attack","🏚️":"property","🪪":"id","🔫":"w_short","🧳":"jobs","🏦":"bank","🕶️":"glasses","🏋️":"gym","🦹":"wolf","🦇":"bat","🦁":"lion","🐍":"snake","🐗":"boar","🏏":"club","🍺":"beer","🌿":"leaf","🛒":"cart","🎖️":"medal","🩺":"stethoscope","⚖️":"scales","📚":"book","💼":"jobs","🔬":"microscope","⚗️":"flask","💻":"laptop","🛖":"property","🚐":"van","🏢":"tower","🏡":"property","🏛️":"courthouse","🌃":"city","🏰":"castle","🏝️":"island","🐺":"wolf","🦂":"scorpion","⚔️":"swords","🔓":"lock","💰":"moneybag","✈️":"travel","🤝":"handshake","👑":"hof","🔨":"hammer","🎩":"tophat","⚓":"anchor","🌑":"moon","📰":"newspaper","🦈":"shark","🛡":"armory","🪚":"saw","🧥":"coat","🦺":"vest","🤖":"robot","💉":"syringe","🩸":"droplet","💊":"pill","🥤":"cup","🎟":"ticket","🧸":"teddy","🗿":"moai","💍":"ring","🍁":"leaf","🫎":"boar","💡":"bulb","🪙":"coin","💎":"gem","👒":"tophat","📦":"box","📿":"chain","🍷":"wine","🏆":"trophy","🧪":"flask","🗡":"w_melee","🤏":"attack","⛓":"chain","💹":"chart","🎓":"education","🥊":"glove","📈":"chart","🏅":"medal","🏪":"store","🪓":"axe","🦅":"wolf","🦊":"wolf","✓":"check","✅":"check","🗞":"newspaper","📌":"pin","🗂":"folder","💵":"cash","🚨":"siren","☆":"awards"};
  var ICON_NAV = {"Home":"home","Items":"items","Awards & Merits":"awards","Events":"events","Crimes":"crimes","Gym":"gym","Fight Club":"attack","Marketplace":"market","Job Centre":"jobs","Education":"education","Properties":"property","Bank":"bank","Travel Agency":"travel","Mercenary":"armory","Jail":"jail","Hospital":"hospital","Missions":"missions","Faction":"faction","Newspaper":"newspaper","Hall of Fame":"hof","Points":"coin","More":"more","Armory":"armory"};
  var ICON_WEAPON = { melee: "w_melee", long: "w_long", short: "w_short" };
  if (window.__rift) window.__rift.icon = function (key, size) { return iconSvg(key, size); };
  if (window.__rift) window.__rift.gearArt = function (key) { return art(key); };
  var ICON_WEAPON_TIER = { green: "", blue: "_h", purple: "_m", yellow: "_x", red: "_h_x" };

  function iconPaint(spec) {
    var out = "", parts = String(spec || "").split("|");
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], d = p.slice(2);
      if (!d) continue;
      out += '<path d="' + d + '" fill="' + (ICON_MAT[p.charAt(0)] || ICON_MAT.s) + '"/>';
    }
    return out;
  }

  function iconSvg(key, size) {
    var spec = ICON_G[key];
    if (!spec) return "";
    var n = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + n + '" height="' + n + '" fill="none" aria-hidden="true">' +
      iconPaint(spec) + "</svg>";
  }

  /* The melee lane's picture: a katana drawn from the reference photo.
     Black lacquer blade, crimson blossom, silver edge, gold tsuba and
     gold-wrapped handle on a transparent canvas, so the tier glow hugs it. */
  /* The melee lane's picture is the reference katana itself: a 192px PNG
     embedded as a data URI on a transparent canvas (no external request),
     so the armory's tier glow still follows the blade's silhouette. */
  var WEAPON_DEFS = "";
  var WEAPON_ART = {
    melee: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    long: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    short: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>"
  };

  function weaponArt(kind, tier) {
    if (WEAPON_ART[kind]) {
      var wp = String("w-" + kind + "-" + tier).replace(/[^a-z0-9]/gi, "-");
      return '<svg viewBox="0 0 128 128" aria-hidden="true">' +
        (WEAPON_DEFS + WEAPON_ART[kind]).replace(/%I%/g, wp) + "</svg>";
    }
    var base = ICON_G[ICON_WEAPON[kind]];
    if (!base) return "";
    var add = String(ICON_WEAPON_TIER[tier] || "").split("_").filter(function (x) { return x; })
      .map(function (x) { return ICON_G[ICON_WEAPON[kind] + "_" + x] || ""; })
      .filter(function (x) { return x; }).join("|");
    return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      iconPaint(base + (add ? "|" + add : "")) + "</svg>";
  }

  function iconKeyForEmoji(text) {
    var t = String(text || "").replace(/[\uFE0F\u200D\u20E3]/g, "").trim();
    return ICON_EMOJI[t] || ICON_EMOJI[String(text || "").trim()] || "";
  }

  /* Repaints the icons the bundled UI ships as strokes and emoji. Runs once,
     then again for any DOM the app renders; an icon already painted is
     skipped, so a re-render can never leave a half-swapped glyph. */
  function paintIcons() {
    var i, nodes = document.querySelectorAll(".sb-nav .nav-item");
    /* M23: the Events link in the sidebar carries the count of new events. */
    var evState = null;
    try { evState = window.__rift && window.__rift.state; } catch (e) { evState = null; }
    var evCount = 0;
    try { if (evState && RC.events) evCount = RC.events.unreadCount(evState); } catch (e2) { evCount = 0; }
    for (i = 0; i < nodes.length; i++) {
      var btn = nodes[i], svg = btn.querySelector("svg");
      var label = String(btn.textContent || "").trim();
      if (label.indexOf("Events") === 0) {
        var badge = btn.querySelector(".rf-event-count");
        if (evCount > 0) {
          if (!badge) { badge = document.createElement("span"); badge.className = "rf-event-count"; btn.appendChild(badge); }
          badge.textContent = "(" + evCount + ")";
          btn.classList.add("rf-has-events");
        } else {
          if (badge) badge.textContent = "";
          btn.classList.remove("rf-has-events");
        }
      }
      var key = ICON_NAV[label];
      if (!key || !svg || svg.getAttribute("data-rift-ic")) continue;
      svg.setAttribute("data-rift-ic", key);
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "none");
      svg.innerHTML = iconPaint(ICON_G[key]);
    }
    nodes = document.querySelectorAll(".thumb");
    for (i = 0; i < nodes.length; i++) {
      var el = nodes[i], kid = el.firstElementChild;
      if (kid && String(kid.tagName).toLowerCase() === "svg") continue;
      var k = iconKeyForEmoji(el.textContent);
      if (!k) continue;
      el.setAttribute("data-rift-emoji", String(el.textContent || "").trim());
      el.innerHTML = iconSvg(k, el.className.indexOf("thumb-sm") > -1 ? 17 : 24);
    }
  }

  /* Fight Club wears the hunter as the whole page's backdrop: the picture
     itself at 40% behind everything, cleared again the moment you leave. */
  function dressClub() {
    var titles = document.querySelectorAll(".panel-title"), on = false;
    for (var i = 0; i < titles.length; i++) {
      if (String(titles[i].textContent || "").trim() === "Who's There...") { on = true; break; }
    }
    if (document.body && document.body.classList) document.body.classList.toggle("rf-club-open", on);
    dressJail();
  }

  /* The jail wears the cell block as the whole page's backdrop too: the block
     at sixty percent behind everything, cleared the moment you walk out. The
     page is the one that introduces itself as County Jail. */
  function dressJail() {
    var marks = document.querySelectorAll(".eyebrow"), on = false;
    for (var i = 0; i < marks.length; i++) {
      if (/^County Jail/.test(String(marks[i].textContent || "").trim())) { on = true; break; }
    }
    if (document.body && document.body.classList) document.body.classList.toggle("rf-jail-open", on);
  }

  function bootClub() {
    if (!document.getElementById("rift-club-style")) {
      var st = document.createElement("style");
      st.id = "rift-club-style";
      st.textContent = [
        "body.rf-club-open::before{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:0;",
        "  pointer-events:none;background:url(/assets/pvp-bg.webp) center top / cover no-repeat;opacity:.4;}",
        "body.rf-club-open{background:#0b0d12;}",
        /* Cellblock corridor, Old Missouri State Penitentiary, public domain
           (CC0), via rawpixel. Cropped and re-encoded for the web. */
        "body.rf-jail-open::before{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:0;",
        "  pointer-events:none;background:url(/assets/jail-bg.webp) center center / cover no-repeat;opacity:.4;}",
        "body.rf-jail-open{background:#0b0d12;}",
        "body.rf-jail-open .band{background:linear-gradient(120deg,rgba(20,23,30,.9),rgba(13,15,20,.9));}",
        "body.rf-jail-open .app{position:relative;z-index:1;}",
        ".rf-inmates .rows{border-top:1px solid var(--line-soft);}",
        ".rf-inmate{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;}",
        ".rf-inmate-head{display:flex;flex-direction:column;gap:2px;flex:0 1 auto;min-width:0;margin-right:4px;}",
        ".rf-inmate-name{font-family:Barlow Condensed,sans-serif;font-size:16.5px;font-weight:600;",
        "  letter-spacing:.03em;text-transform:uppercase;}",
        ".rf-inmate-time{color:var(--muted);font-size:12px;letter-spacing:.04em;font-variant-numeric:tabular-nums;}",
        ".rf-inmate-acts{display:flex;flex-wrap:wrap;gap:8px;flex:0 0 auto;}",
        ".rf-inmate-acts .btn{letter-spacing:.06em;}"
      ].join("\n");
      document.head.appendChild(st);
    }
    dressClub();
  }

  function bootIcons() {
    if (!document.getElementById("rift-icon-style")) {
      var st = document.createElement("style");
      st.id = "rift-icon-style";
      st.textContent = [
        "/* Icons: dark plate so the gunmetal glyph reads, category colour kept on the border. */",
        ".thumb{background:linear-gradient(150deg,#23262d,#131519);box-shadow:inset 0 1px #ffffff12,0 1px 2px #00000059;}",
        ".thumb svg{display:block;width:24px;height:24px;}",
        ".thumb.thumb-sm svg{width:17px;height:17px;}",
        ".sb-nav .nav-item svg{overflow:visible;}"
      ].join("\n");
      document.head.appendChild(st);
    }
    paintIcons();
    bootClub();
    if (typeof MutationObserver === "undefined") return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; paintIcons(); bootClub(); }, 40);
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootIcons);
  else bootIcons();
  /* Armour art: five pieces in the Rift blackout material - glossy black
     composite shell, amber visor and crown panel, orange accent plates and
     gunmetal hardware, matching the reference helmet. Drawn as gradient-shaded
     SVG paths on a transparent canvas (no tile, no crop); gradient ids are
     prefixed per piece so two cards never collide. */
  var ARMOR_DEFS = "\n  <defs>\n    <linearGradient id=\"%I%-sh\" x1=\"0.12\" y1=\"0\" x2=\"0.82\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#4b525c\"/><stop offset=\"0.12\" stop-color=\"#2b3037\"/>\n      <stop offset=\"0.26\" stop-color=\"#767f8a\"/><stop offset=\"0.34\" stop-color=\"#3b414a\"/>\n      <stop offset=\"0.55\" stop-color=\"#232730\"/><stop offset=\"0.76\" stop-color=\"#14171c\"/>\n      <stop offset=\"1\" stop-color=\"#080a0d\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-sh2\" x1=\"0.85\" y1=\"0.05\" x2=\"0.2\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#575f6a\"/><stop offset=\"0.2\" stop-color=\"#2f343c\"/>\n      <stop offset=\"0.45\" stop-color=\"#1b1f25\"/><stop offset=\"0.75\" stop-color=\"#101318\"/>\n      <stop offset=\"1\" stop-color=\"#07080a\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-sh3\" x1=\"0.2\" y1=\"0\" x2=\"0.7\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#7d8793\"/><stop offset=\"0.25\" stop-color=\"#454c56\"/>\n      <stop offset=\"0.55\" stop-color=\"#22262d\"/><stop offset=\"1\" stop-color=\"#0b0d10\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-am\" x1=\"0\" y1=\"0\" x2=\"0.45\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#ffd874\"/><stop offset=\"0.22\" stop-color=\"#ffb02e\"/>\n      <stop offset=\"0.55\" stop-color=\"#ff8a00\"/><stop offset=\"0.82\" stop-color=\"#e06a00\"/>\n      <stop offset=\"1\" stop-color=\"#9c4400\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-am2\" x1=\"0.1\" y1=\"0\" x2=\"0.6\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#ffc247\"/><stop offset=\"0.5\" stop-color=\"#f08000\"/>\n      <stop offset=\"1\" stop-color=\"#8f3d00\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-vi\" x1=\"0.1\" y1=\"0\" x2=\"0.75\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#ffe89a\"/><stop offset=\"0.18\" stop-color=\"#ffc247\"/>\n      <stop offset=\"0.42\" stop-color=\"#ff9500\"/><stop offset=\"0.70\" stop-color=\"#e27400\"/>\n      <stop offset=\"1\" stop-color=\"#8e3f00\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-hw\" x1=\"0.15\" y1=\"0\" x2=\"0.8\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#b9c2cc\"/><stop offset=\"0.22\" stop-color=\"#79828d\"/>\n      <stop offset=\"0.5\" stop-color=\"#565e68\"/><stop offset=\"0.78\" stop-color=\"#333941\"/>\n      <stop offset=\"1\" stop-color=\"#1b1f24\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-rb\" x1=\"0.2\" y1=\"0\" x2=\"0.6\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#2b3138\"/><stop offset=\"0.4\" stop-color=\"#171b20\"/>\n      <stop offset=\"1\" stop-color=\"#070809\"/>\n    </linearGradient>\n    <linearGradient id=\"%I%-gl\" x1=\"0\" y1=\"0\" x2=\"0.3\" y2=\"1\">\n      <stop offset=\"0\" stop-color=\"#ffffff\" stop-opacity=\"0.62\"/>\n      <stop offset=\"0.55\" stop-color=\"#ffffff\" stop-opacity=\"0.16\"/>\n      <stop offset=\"1\" stop-color=\"#ffffff\" stop-opacity=\"0\"/>\n    </linearGradient>\n  </defs>";
  var ARMOR_ART = {
    coat: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    helmet: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    chest: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAB0xUlEQVR42u39eXwj93Unin4LQG2oQmEjNm4AyWazV3azJbUkS2q3HFvyLsdJK85nMnac3CyTuRmP5965y7szt9039828N28SJzeZ3CyfmeRmJpPE7SWWrElsR5ZaiyW11Cu72U2ymwRIkNi3QhWqUAWg3h/FKgIku6U4iWyxcT4ffggCBZAEzvmdc77nnO8B+tKXvvSlL33pS1/uOSH6b8HfXU6fPu0AgDNnznQA4DTgmDtlvrcHDsA4cwad/rvUl12r+D8sMQyDOH36tOPUqVPOU6fg7H8ifQ/wrsipU6ecZ8+ebVs/H9q/9+MeD/djYl0xlHqZpRhGM9BZJEl3st0x1mq1WqdjGKvZXKH8bhil5Yn60jeAf1DFf/D+mS+E/fTPyUr7MMNQSKYLUBoyWDcHr8DDL7D2c1W1eVXRWi1JVgtbX7fTwQ3rtsfjniDQGTLgWNt6nSw3KADgOLdmXUPAWKpLzSUYreViufL9biPb+vf2pW8Afy9y/IGZp3jaecbtCUwDQEeXAQAVUUE2m4PT5UBoINRjAKYRaFC0Nmqi9I5/l1fgAWDH51iPWb/HfP3Wb1Vr0p/cmF+8ZHsFwHEG/TykbwB/Rzm0f+/HeQ//CwPBgU9sfaxRr8DyApqmYHQwCoah/k7KfydRGjKUpm7/zHM0KIpFdMALhqGgqhoaWvtZqS794bUbC9+y8gWCIIz+p9g3gB9IHj4+8+VgMPSFu11jeYJkuoBypWorJgBomrLteuuxbsV2uhxotzpwuhzbHu9+HUlu7vg3jMWHezzCVkPoe4O+AfytE8oH75/5QigU+rKl5A6S2/F6nucgSTI6uoxkuoDUSnojrud3vD7g96Fcqf69/93dRuAgOXR0GWVRebZUzv7Pi7fWb/Y/2U3pQ2d3kXPnzhkAMD19+PccBBEFAMJJoaPLIJzUDqezDp7noLcBL0/C6/Whoaio1yXQ9PbrFVX9B/m7W60mgn4vAMDomKESx/um3BT5TynKda1Urt3of7qmOPpvwZ0RHwD46JMf/CknQRxZWk7aIY7lATq6DJ7nwPObHkGSNq8JBgcwFh++owf4hxJJbkJVtW3hmdvjx0Ri5OyhAwd+FQCMfgTQN4A7yYEDBwzDMIhKpfTQ0nISXoGH4A/3hDsOkoNYyQMARuMJ2xi6jSIYHMCxw5PgOfpd+9sDfl9PAt4dCgHA6KD/tw7u3/cbBGDc60bQN4C7JUgEYRggxqcPH8TMsfuRGJvAocPTdqxvGYEkyVhJJREIhhAIhnqMhOc5CP4w9k3tR8Dve1vF3fp1t2vvdnurB+j2XAAQCXr++fhQ5AABGH0D6MuOye/xB2aeOnbs/k/M3Hcc8cQY4okE/IEgAsGQbQSWogPASiqJlVTSvt/6bl0zPpZAwO9Dvd4LhdbrEliaRLlS7UmKy5UqCKefoFk30W0QdzIMK6m26gMVUdmWpFvi9vjhFrzj3eHevSiuvrpvUX7AcebMmc5gNHzk/vse+EY8MdbzeKVcgiAIEAQByeXbkCTZ9gZ3QoW6jWV8LAGvwGM5lbav83h4PPjgcbz40qu2cVgK7xU4oyYatlK/nRewvitae9vJL1byPfmLm+fueRCkbwDbj3/gzBk8fvLR/9NS/kq5BH8gCADwB4KolEsAgMTYBERRRLlU6DGC7tuW8o/GE9DqWWTLKoLBAfgF1q4X3H/sKK7OXreVv16XNpSfRzweB0+1kS2rOxpUR5dRERXURGmbkfgFtkfhu0MgB8nBSTROAvjmgQMH7tkwqA+D7hD6fPTDT/zTvXv3fUFVFKiKgngigQjvgNpxotnUoCqboQVN03A4XfD6fCgUCqAoChTVm4BSFAVFaYD3RcA6VcBJg2Y5cByH6IAHhJNCpVpFp9OBpmnweHhEIwMIBgewd2o/GvUS4KTt17K+UxQFmuXg8/mgqqYRNJsaGJoCSznhcjlhdHQQTgoerx+aptvGQDgpMCQecjiIa1/7xjNzpwHHuXswH+gXwrbI/qnJmSPThy4EgiGUSwUkxiZw9Nh9qJRLEMW6ffoDQEzQkRFJiKKIqWGz8DSfVrZ5hLeT7lO9G2qdGDbDmVxV7w2tqDYkzWl/t17Dem73KW/9DRZa1e0RJseGsJRcmX32u68f6XuAe1xOnTrlnJubM5780Mk/9AdCewGAdXOIxgZRq1bRbGo9yg8AUtOJmKBDhxvrBRmDiQOIRCIgCAcaDQmSJG/zBlsV3zrJLSOgWfOLoijIagey2kEgGIKiNDY9itMA5TRsI9DaDqhyFYORIDy8GwTlgb6RAqhyFU1V3oYCGR0dh6bGMDoUi0jNzrH0WubPT5+G49y5e8sL9A0Am23DtIs8OjQ09Ovttg7WzUEQBORzORidDlRFgT8Q7Al/uj0AAKiKAp/PB4fDiWxmDZqm39UAuh/beh1PteH30KC5IMh2FbLagVjJo1atoFKTUKlJaLdU1GXFNhqt7UCxWLSVv9ubbK1cGx0d8eEIMvkS/IJ7SmsZF85+tTR/rxkBsVsVeqf779Ybv39qcsbr9XxJFKVPWGgNz3MIBEMQBKFH6VVXFADAtLLIiOS210ou34YVQlnJMgCIogitnrXDlm5PsBNcaf1uC22KBphtz90pNLLCoe4Tf6efJ8eGIDdUcG4GuaqOl15+dWY9m7/SzwHeIwnrl770JePv2uK7f2pyxuflP9vd6VkqFVETJdsIIj4SutMHQRDgDwTBtLKYT5uewFLQQDCEeGLMfsxSdKswZtURUskkjPoKVkptJG9dRzJdgFfgEQwOYDSewGP37cdKScWlC+cBABEfidvpKgCz2ky2q8hVdfDUpi13G4UVSvFUG0upDAAT8+/OMayK9tG9UWTym2HdG1duPfv6+YtPRSOhgIMgRjqGsQoA78YkW98A/o5ifWher9fhdBBD5n/n2gTxuyamTp8+7fjqV/7i3wse5kQwGD620+tZRmB5g9F4AoIg2LDnTmLBopZhWJCpFSpZHkRRNLxy8TYa9QrCsWEkxiZwZHII+/ZNEgCgNVr4xvOvGNdmr9p/x/Thg4j4yG1JcXcinM+kwTAUBH8YR/eaXiqTL2FxeQ3JdAHjYwlEA4z9XM7NYDwew+yNZXBuBnJDxctvXPxn87fSvzM5uddbFyvO+MjwPyYcxAeSqdXPZ3OFsuVdd8uk2Xu2DnD8gZmnAoHQz2pyeUzRWi3AceztnuPxuC/6fb5fOHPmzKWHjx+9o/IDZg8PsDmJVS4V7orudLdAAICPlCEICVy6cB5iMITD05MQxTpUAJcXzqOjyzj+vvcjJuigAgl4BxOmwoowAoEwTrz/JJLLt+2/JeIjITdUUJ4ogELP6W8ZgdvjR0eXEfGR9sl+6olj8HAP43/77b/CWxcv4+MffAjruZKJEGlOjMeBPYkh3EqugXMziI8OH52/lcbCwrxIEIQRHxlGQGA/QcSHvjMQ8H/p7Nmz39r6vxsGiKefPuV4LxrFeyYJPn36tMNqT37w/pkvjI8l/ohkJve5PaMR0tmIoeMmWu2GqbjtJjwcA8Iw0GpvRkh+wR0DgQdGhmL7AcePK0oDbrf7jr/T7XbD7/dhaTkJVVXgcpkn8E7JbSQagz8QhNHpILOehgYWkUgER/eO4JXX38Lrr72Ko5NB3Lg+i7cu38CJkx9EPJGArFOYGOjAwYYgNYGYAMLVUYj1Yh35fB7ttg5N0xEQGOh6C06aB+vmtqFCWtsBiqIwGvNhPB4DBRVyswO1BSQzVQyGvBDrDVy5cQuH940DTho81YbAc5DlOmGAgNxQIWkOx61bS78PwHHu3DljaCgWdTPkZ1iainXg+Gmf118OD/jDwWCA8/sZX7lcL545A8zNzRlbP6d+CPT3qPxnzpzp7J+anIknxv53lwNP6dgH1mNGOiQyUOpzKJWK9olZKhXhF1h7FLFbstkcotHIttN+x8RyI3a2OkKDwYG39QBWqHR4etoOg0Sxjr/8+lkAwPtPfgBHj90HwKwyD3sUpOtmHSEeNz1BKpXE7NWrdrgVCIZAtqv277DCIJ5qg/JE7et4qo09iSFUdQ4+UsZHHtmLv3p1AZl8CbFwEN859xayxRred98+7EkMIZMvQW6o9u1cVYdYyX/qv/3Nq89YnnbA6/6G9XutJrvN97Rz0YBjzegY3xPr0kvds8h9D/D3IIZhEI8//rhx/IGZpwYHB7/sE/j3O+lJOOhBRI+fIAam9hPl5RyaGg1Hp0G02uapzpAGKqLS4wEsKZSqqNZE+H2CfdLfSazqqd/vM0/ddhMjiYmeUzgxNoFobBBGpwOaNiu2e6emEI8nNirFTvh8PkxN7cPY+B5EIhFYVWYAEDVyAyWqg2mLYDxB1GpVVNbnIavm9CLr5uA0VMgNFRW5y6t5aDgNFbli3awpOA2Uq3UQbRkezg2a88LNhyBW80SpKuHh+w+gUm8hEuQRHvCZkKpsIBrk4eHciAZ50KSDev3i3FcAYGgots/NkJ+xfl+rZSq+h2PA0iRYmoqxNDnlgPFhF0n+0lAsWl1bz74BAKdwyjmHuR9pb+D4UT71AbMl+eHjM18OD4S+4fXwR7ohQ+7RfaA+fQiEfxSCxwE3b+LXpVLRHkjxC+w2dgZLrPh+awV1KxzZ7SkUrY2VVHLHk9/qF4onEojHEwi6WkQgEIDg8dinezyRgCjW7eu7v0aDDAiPmbxq5UUb/bFEd/rAuZkeBChX1U1UaAP56UaEMvkSXp3NIZ9LgnV1DNY/CkXR8KFH9tvXjMdj4Kk2MvkSWJbCnmEBTgcxaT3ekOQe98kwlD14v/V+v8DC4SC+/NDxY9+cHByMnMXZdjx+2tk3gB8Ax7fInT785BPfiMcTX+huBAMApWEQK99+q9343oKxk2I36hXzHyTNfvx4PI5g0Oyv4Tm6pyV5a9vwnfB5ywg6uozkres9j1tVYkuZAaDUchkAINbrPa8hCB77mu7nWsrfLt/oqS/wVNsOcSwjeKcidNahKBr2TowgJuhgWQpy1XwtRTGVeE9iCLmqbv/cLRzHTWy9T1W1bQM31nsdDA7ATQ98Mhiffu7Q/r0fT6XOtH/YDHrvqRDIqsrun5qcuf/++/9vn8A9JUmyHYpomo6WVgDPs9ALEiHemAepmnPegzEOU1P7MDU1BdqhQVJaJoxYq6FWq8HtdqNUKqLVMlCrieh0OnA4HGBo6q5h0LbEyUnB6OgoV0XomgaGZUHTNFRFAcu6UatWoapmVTiXz9vPa2qmgrGs21Z8Kwyy7jOVXIBavIVyXbPDHFntgHWbxu80VDs06hY7GXYa0PUW9u0ZwXD8IEK8+d7VlRaGggyCAS9cFAuSND9+knRCbzYgyQpcFItarZ5/7cLc7wHA1FjsMy6SfKj799QbGtRmCyxNbntfAEAIHoCiDcRcDscpn9dVPfvVr75htZr0YdA7KT7gzDz6iOvs2bPNB+4/enxgIPT7Xg93ZOvQifWzUp8D6wFCgQZYYR+xJ0EZ8XgCgUAAgtccCE8uL9sJpVZexHxaQTTA4PsX/u7ECOZpx6FUKoLnOZRLBQSCoZ52abFeB6enIZPDdku1FQ6J9XqPF7Cus4RlqXf8t3SHRFtlxNdE1sQGMBTc9Bzdt9dKKmLhIC4vZJGrrsDpJFY2QwRjz06vWygW4BdGe+5r1Ctwe/zmYTSxB/nFpgvArx86AJw9e/a3fxSZ6n5kDOAs0MYrr7aPPzDzVHgg9I2tIc/W6arE2ISpUIIH6GrjTaZSEDwexAQQgUDAMJPUMSSXE5hPP4P7HnmixwCsCapSqXhXNKgbEdoaEnX/nZaixxMJCB4PausuVOumQQgeDwKBAMrlco/ip+ssKmABbM4dWCGQhf9vddbdHaHd9YBuY1hKZTAeH4buioJsZW1lt+siPEXkC5JhIUQRH4nF5TWsrFe+Y13TIVwjW98Hv8CiUAQWllawd3y0B2lrlOmWW5ojBcSMgQiN1RTg4ZnfOnTgAM6ePfvbBkD8KI1h/tAMYCtT2aEDB37Vw9PjVkvC1rHC7r6cLsWHKNYhCB7E44meWDsjwgBMRSuXy3jp3IsolwpIJZP22GG9Lv2tGBt2ygm2GoY5LbZ5ynsHJ8GXb0AmhxF0tYhSuWyI9c226gpYpJJJ+EgZVZ1DKpm0jSAQDEEHwLmrkDZCQBNiNe8D1B2NoFuu31zqSYoBIOJ1wUF7sZTKGAJHEbFw0LAeM1zuK0298CcAMLlncB9ATO/0P48ORjG3mEIyXUBiOIRwLIyIj0QsHHQ9ejRutDFKvH67YziNlCu1YQQPH58ZJ85f+uKPkhH80AzAUn7aRR7dOzXxb3mOeXKnE3g0nsDh6c3PwEJQLMXvVrZUMmn/LHg8tkFUyiVcm72KQ4encW32qq34W2dz/y5iGUFxbcFWYB+pQwRQqZunu+BJGNbfc+HV7+DwfrNTIyYAqmsUsY1TGq0sfKQGbNQTdKcPQKGnBcMsWr19Ctfd62N6EiAHBhFvDQAwMBDsUURHS/qTxcWFGgCMRKMf2SnZtVAfnqNRrlQRHfDiySOjGAoymIxHMR6PAYDh4xhMePfi5YskZm8sQ9HaX3j4+AyI85e+eM8mwVal8KMffuKfPnDswB+975HH/pWHd+9xuUiUSkVY1dlDh6fxxEc+inhiDCzrRj6XR7OpQRA8oGkazaYGQl6BrFOIxgZRKZfQbGpoNjUYnTYcTvNfM+pZzC+totGQMDYxiRdffBG1mghN0zB9aB/8PgE1UcLQ4CBKpSL27T+AR0+cQLPZRK1WvSMJ1k5QKUVRKNfMgRiCcEADhVq1imwmA4fDiXw+D1VVcO6F5zE4OgmSC6Pl4NFymF7I1dk0yKJixujNpkmBKNB6TyLc1iRobUdP8hvxkaBIF3S9Zd5P9p5vFOmy75ObZhLN0DRW1/OQGypqDX3u688+/1nbK0/Ff58gPRGLXGtbHuSkUJOcRLut4uBkHGWxCZrzIuTjobcMyLKMck2Ci2Kxb88I1jIFqM3WQ17B63U6iTcluaGcPn3aEQ6HHT+sBNn5biu/VdGdmZn5y3BkKBSNDULTNHh9Pjz08COIRKIIRyJ45HAErG8ITU2zlRuAXWhqNjUUqk2wrBs+nw/XbtQIjjXdfzaTQTaTMY2BZPHqyy8hGhtCrVrFuZdegcfDg6YpfOADH0AsNgjHRj3c7Xbj0RMnNmL4MYyMjoJhPcjnc3c99btbI6zv6XQa5VIBmqbZCJGqKLh9/Ty0tgNjE5NgWllb+QFAl8sgSScURYPaoez/t9ls2siPZQA1SenJBQCA6Oh3NYCdcfA2sVJQUSwWkc6WfnFtPTsPAB949NgXSdb/j4FNdrltcGizBQIaypUq4sMRHDp4FI8cjqKlN4hCqYK63ITu4FGpiRgKMghHwqirBIh28yE4nEeCAf/cV7/29cwPEx16Vw3A6hF54sce+ZtwZChkISaZ9TQi0RiOH38Q8UQCw4KCubUWVHWzWkrTtK381s8+nw/NpobFJYUAAJobIzLlABqyBk3Nolat4ubcNahyFUeOPYgXv/c3yOWL0DQNjzx8HF6fD+VSAdHYEJaWbiEcDoEgHLbC+gNBRGODGBkdBU3TaDQkG461Tv5ueHanARdFaaDVKKIFEjRNYym1hr1T++Enza7RbgOAVkNRYWzlt+HTLQZgDchY8b7Wdti3CWYAbc30JLregq637moITb0NnnGiXK3jtdcv/bt2p5ONRkKBxHDoNzvt1h1PfwBgaRL5Ygma3gZNkXjk/r1wGQpikSAqNQk05YLX7UCtWiGWV7KI+N2EKCmIhPxwewJ7mqrySyNDUd9QLLZP8Hi0Yqmc3bU5gJX0/qPPfPrZ6aMPHLChQlFEIBiye2NSqSQAFkDdjvPvWugRPMiXNejEiFEQ9hIOAQS5DEOXAKJ9G6lUCjPH7kcquYyr10z0x+PhMbrRc2MNrnzq06cAwO7XicfjSIxNIJ4wrzt67D4cPXYfLl+8gOTy7R6Kkbeb/ZU0JyLtKq7NJruSdAtDL23kATrAUmBZsyBV1bmu/9FMfLu7QK3X3QqDku0qyI3W5ju+ZxxFiLJmdOcSpWrji82WfhkApg9O/DvDJRzGHSrk3cUwKxm+sZBEUypiBQOIhNvgOJaQZcWoy034wyPG64sqOIUwNvIDPHaMwa10FC+9cfULqqqBcHieBfDUrvQAlvI/eP/MF05+4IlfBYDK+jzKomp/wHv3TkGs1+0TP5vJgGXdPaf+TpJKJtGBh6A9URAfvh+u+weJTrZNOBod5DJZiNUUpqb24fXXXkUubwLijzx8HCOjo3Z8zbo5PPbYCUQiEczcdz9isSFkM2u4cuUy0quryKynoaoqaJrG2PgE9h04CC+polzXoMpV6G3cdfSRp9rmydzWEeCdaIFEs9ns+d+kptP+2uoBLC8g0Do6DgZOQwXR0XtyAM7NoCIb28Kg7lBI4CiiqbfR1NuQG6p9jdZ2IL2WuVkoFr/9gUePfZEiqf+FcFJ2wW8nabXaqDc0eDgGTb2DutSAR/Dh5LE4bqzU4HZ1sFJqoShRGB6cIATOBVmuIhxJwMeYn7snEEcs5MbluSQIYMrD888US+XsKcA59y6hRO+KAZw5cwb7pyZnhoeHvk62q7i1vAqa2ywCRWODGCDLyNd0aOVFpHN1uzrarSRaeRFzi2tQFQVXLl1AvS6h2WxCb3nRgQeGdwDkXoGA12tQt9O4cX0JRw6HkFlP4+VX37BP/yeeeKInvhYEATPHjoFlWXQ6Hezfvx9PfPij8Pn8aDabuHnzBq5enUUxn0O1WgVAwBsaRmJs3M4R7jb/6/fQ6DgYs6GN5kG2q3AaKkjWa1/jI2X4eQIeugOp6bS9Y7PZRLPZRLlUsEMgp6GCIl12NVhrO3pCom4DsNom5IYKqdG0w6JuL5LPpCE11If2jMdPe30DT1pUKneK/1VVQ7ZYQyabRywSxIHJUSwspdFQW/j4ySP4/qVb0J1B6MYQMT4yRWQ7IbSMJjjShXwuibrSQigchVxOEUJwDAu3FqE2W2AYSk2vZb993TBw5syZ3eEBrBJ4NBI9NTwc+4jFcmBJPDEGQfBA1EiIYh23Vwq20lsGIIp1ZDMZrBdMDs4bN66jVquBpkjsO3AIVZFAR6uAq3fQbHI4VK8SF157C22liMSoGy+9/ApqNdE+/af2H7A9TbPZRDQ2iEQigXK5DLFeh8/nQyaTwfj4OEZGR/HodBRu/zBu3LiO+fkFXLl8GcV8zj7FGZbFyOgoHE5XT5++FWJ1HL29Ox0HgwuXr0EsZ8FyXvM1nDqKCgMP3YGH7oDkwvD5/PD5/IjyTbjcA3A4XT0t0VvbIbrbIOzEeovCc27GRoMo0oVcsY7VdTPJn9o7CYqitg3Vb5V0toxypYpjhydx4sFpNDUdmXwVmWwe01PDxGg8Aa3lwPhIiMgdfhgLqtvw1pYxHg0RRjMLwe1CW2uA98dAuTqoiXWs5coAiIc8PP/Mf/+r/yyza0IgK8N3OYlmPD76ywCw78Ah+Hx+GJ0OIpGIfborDS8IV8s++YxOB6srK1i+vYhqtYJCoQCe5+BykQiHQxt4NIOpvWHkszfhJAiivSIim8xg8doV7JtQsLgwj8tXr9l/z2c/9zkIggfuTgFS04lmswmfzw8QhI04xWIxsCwLwevFyuoq3ryyCH8giH37D+LEiRNQGxJuzi8imUxC15oYGR01uzlHRxEIhsAwDBxOlx2yWGGelchn1tO4dfsWSpUaJiYm0Wnk0KbMNoqWg4erI8HVkewEueXgwbJuGJ0OauWcefo3VDv57f5uGUG3dCt9t8gNFal0FplsHoqqwk05wHkEm6pFb/d6gMmxIZSrdSyl1nFgMo6PffBBaHIZgtePWl3Cwu0VSE0DP/6pHycuzq8jPnUQ88YA4ZxLEocGGgTTXjYoksSeRIyoKC40pSJCAg21BVybXwFLOeFwum6urWffeLcGa941FKguybmR0ZFPMTQVZRgGkUgEDocTNE3DHwiiJLZwdfYNW9FrtSoaDQmFQgGaptvLJyyExYIfb9y4jiNHZ1BX/MT87F8bPOfHrZvX4HbdgNfnw/MvvAhtowlt+tA+fPqDRyBqJGSdgqooaDabGB0dRSQcwdS+fQj4zV4imjEVN5fL2RCsFa4df/AhTO2bwtmzX4PgcSOxUauw6hMmNOuHJxDrmREAAKWyguXlFaxlS/j4xz+BEycfx3DIj2Y9i5VMGUanY9cHtoUeioJGvWQrM7GhnJbCd+cEkua0798JBbLYIB578CDKlToK5RqUpgpB8CLAm8/lWRc8vBse3o1oOIBYOIjUWg6ZfBkf+8RT2DdIYS5Zhodzg6JcKNUaWEqt4+EDAXh4H6IBN2EUWqD0BePosIZsvowL8xnsjYeIQxMRyHIT2WIFoXAUc7ezECUZBGGEW632V5977r81dk0OYFnz+PjEYZahHqhWK0gll5HNrEGtpnHh0iwMJQ9Z7fS0G1gnEUVRthFYX5a43W4sLswjFnEjn89h+dabaCor2Lf/AF588UXkC0V4PDw0TcPTTz+N4PC+DcXXkM/lIAgCjhw5ikAggFgsRvh8PoLuGIQPGuEiWSK1vg6j07ZPb5Z1o6mZSn7l0kU0mxqmpqZsT2YZgQ0Vsu7NwRdRRLFSx7W5mzh6ZBrHD8WggwXrC8MXiUMQBFy5dAFSaQUO0t3TIWoZQL5UBc84bcWuyIZ98tvv2wZx1tYkuFv5YyGBGBoMYzw+jGP7Inj9ShI1UYaqqhgZHOjxGhHBBS/nAuFiUGkYcFMOPHViAjQ/gKXUOjiXDsrRQbogYTW9joqk46d+8ini5s1F49EJBYThJprSGnJ1oFITsbhShNftQsDvITxuBl63Sey1kCoCIGIE4fiLdwsSfVf6tL/0pS8ZAOAgNtgaNmLjQDAE1m+GDWa5Hz0LJizm5Tv14HTLtdmr4HkO8XgcM8fux0oqidRK2m55iEWDPQS3FrzqDwTx0J5RIplKIXPrIpLJpLFSyBuLySVcnr9pWNdYUimXkEqacOb04YNIraSRXL6NVDJpt2l0t2j0xOj1LPKZNPbvTeDQ4Wmorih8pI5KuWQ30c3cdxyUJ4rk8m1cunB+GxtdtxJvpUzcCo9ubZWQG+ZE2XiMx5GpIWM8bnaf0vwAPvTYUbNvqlLF9cV0z/MqCqC0HESnWQNPtcEwFKIDfruvKFdrgaJcqIlmi8nF2UWkkzcMnmnhL/76PA4MqwYANKUijia8GAoyWExlcXlu2VhMmXp++MgMWOrd785/V+oABEEYg9HwEZdjO84riqJNPNU9afWDSMRHIlfVsZJK4q2Ll3se2ze138b0BY8HRj1rN65pgtmDNL9WNyy9FeuKfYRaLczWbK91+/2P/xiuzl7Hiy+9Cv7CWwgNhBCPx3ua9rpDn/VcCdliDb/0Mx+B6jKNsFuHLWXvpl+/NnvVbEs4PG1TrlhxvaTpd+9P2kCFrJoA52YQCwftVms/00ZFNZXugyceAAD8xTMvYjmVhl9gMTk2tOnJXB2D84XA1VqoiApeuZzq6TPaKl/+/a/g1//taWIplTauzCXRUMxDrNkxEPLQKNRNCHqtpKLRWCYqCmEwDAVFky9WqtXUriuEdQxjtW0YVyI+8sidTq6d2o3/NrLRcIXlVLqn4c3j4fHY+x+3FRmwpq/WbCXtbp7rVvq3k8/97OeRSi7j0sW3sJxKYzmVtqnNuwfoeaqNZLqAkydP2sxydxIdgwQATB0agiQbWFt+2Tj34vfs19sscjm3tUMAG+RYG/w/FgwaCwfx+IkniSuL6xIA6K4mB5hKOBp0YaXUwgdPPIDF5TVcnF1EMl2A4A9jcogjWFfHyNVaWLz8Fi7OLuLjH3wInWatx7AAc3G31Wn7xsXreOncd42TxxJ47ntvYu/ESI/ib9Ql7FJROrNqT+a9m0Rc75rPkeSG4vcJlxq6M+RmHJ1GQw1Z/JsWDp4tST3xfbdhbL3fapzL5vKoVKu4vZxEoVxDdQPutLYyWm0PJ04+juZGXw5gTmc1mxoePDhCeAIxNJtNVGu1Oxbemppm5w6Vcgk+n88cYm9lwQdGcPzBhzCWiMPlJFCpmpDgeiaLZGoVoliHrusIR2IYGR21Y/tmU7NhXqu5r+XgEYpOEg6XB0VRMGhPFLybJxr1dTTqFRiEE3DS0NoOGwiwqNO7J+fgpEE5DaTSOTA0hZmj98Pv9ROKSlI0yVIwJHiZNliXAU03v6stB6b3DODGchGZbB4EDLAMjVcuLeGV81eRyZfxv/7qT+N//cWP4vzleVQkzYZa/R4KC6mi/f5rmoZbqTweu28CwWgCHNlC2wBoyonmBs5qfY8O+FGUO7g2vwIDxFvptcyf78peoPX17Nqt27f/Qq1IXyNp4iVJVr+vNmopB0mThouPirXCXKVUyBAk+3qrY3zPALFeLhcXa7XqX+fypddrtfqfLSwuvLS2vv58uVwu1uryoWhkwExoC0XQNLWxnNoFbePNpWkKP/WZn8boyIhtANZJb3TaCA2Nw+fzET6fjzB7dxQkxsbgcDjAsixu3rwBn8+HWCxm9gipygb5bQb5XA4lsQWfzw9CXoGH7mBo/DCOHp3BQ4eGMBDwQvANoFKtIhyJ4UOP7IfUdPaMRNaqVZuA13psMMZDNMYIefoATgw5iFuptqE2VJRLSRv+tWgOjY6OpipDb8P+2brPYonOF1rEfUcmcfzIfcRqbBqZphe8Q0JNVOFlLJYHGl63A3KbwVDUj8vXF5EvVLCwlEar1cQT738A/+ZfPI2PnDgMWWlDVlRkipJddNM6DpQrNYiKarRbbYKmKSiqissLOZQrVSgNGTzPA7QfIYEG6zTQ2Bii4d0sbt1exkKqCALGX6fXst9+t2DQd3UeoIvPM7e4vt7DMDY5udcbiYTUV155q/lOXuvQgQO/WiwVP7OV8aF7g3q9LiE+OmwW2ur1nrBG8HjA6b3JXiKRIAAYYs3slb906aJ5/9iYPV5phUyVcskeg0wll7sIdK2JsL2IJ/aauU1JBdPKQlE0s/ffqhBvNANazxVFEToGCbeXAcc7wZwcJIiaAPatdTiEPQgG53bcA3CnopXVrzQ+yhjjo2OE6nRjfiwAbqmEMT9LLNVhVFQn9o96CJ7zGABQl1cxFGTw3/30x5HJl3DkYJzYOxQ0EsNBolSRjFK+RLgYCgJHGY8dG8PC7dWN+QIXZmFcVWXpTK5Q+QbtIo/6/PzY7Oxc+9btpc9QLse41z9wPDEcwuTYEMbjMQwFGQgcBQ9HI1czi3WdDpIb9aN3hbPqXTWAM2fOdKwS9+nTpx1zc3PEV77ylQ5BEMbi4kJtcXFhm7FsoEiE9aY0Gre8zz13qcy5aYeHH95oSNuZ1cHjMWPSVDLZMzFmGUK6ziK0w/PK5TICgQD8gSBSySSSy8s9o4xWImw1n1kIFrDBHg2gqpM912VE0hxy2domEQgilVzefD2sG8AYIctttJKqcTPIEMMDOtGqa1irccbV2euIDnhxp0GVrRINMKA8UVBuFxzcJqxqCGFjfBQE0142ZFkxeM5je4JsEdgzLOBnPn6MKFUkk2pm43tN0YwgQxFNQgBQ7EGCeNaxkitUvgEAzZZ+OVeoXAYASVGfAYBiqX709vLyB55/GRgK+SfH44PDY/GIa3wkHLy1vPpn9bq02KxJbwLvHvfoD20izKI9IQjibY0FXY1Rp06dqgGXIDeandFBvz3ldccCXF3Ctdmrdrdp91D6TiJ4vSiXyyiXy0jE4ybyswOtiaW0Fmu0pfyASZsOeHqQHQCo6twG6lOCj5TBshQyIglrF5kgeCCKdcxdWzBIvgUHaGIgwUPe8EIhchFvXXgLbo+JZjXqlXdkCCupJLRGC8lk0pgqkcRaTQbtLxPd5sixZjQcCYexmMqC5geQTJcMyyh66hFbmPas07vR0Ajz8ILjzBlso61otvTLaOEyACyl81hK54FX8UOV9/SSvO7F1ZayWyd/txdYWk4ilUzi8OHD25TfYpAoVyqGWKv1hEGC14sf//FPE+VKxUguL9tjl1sluXwbER+JpcqmQSipl6A7fT37ALbO7g4M7YVSWTFnIDwKJFUHBA+I9lXoEoDZJePy8jgiQRCuzi1jpdRGaCD0jgb4AZO5Yj1XQjJdwNLKsjHoUwitvoIQAK3BgGkvGxzHEgCwlMoY9Y3wMTrgh4dz2eoR9PNEtxdgKCf8TBsXUio4XwgxWsOt5BpqTfzaDxAO25yic2fOEGeBd5U14j23IebgwYOOubk5I5EYjpEu8jM3blyH2+2GYXTshjcLAbIxeFUFQzkxNjFpVmo3WiNURQEM2G0PZl+QjwiFwsTNmzfhcDiwtLSEldVVZLMZGwUCgFq1CkVp2M1v1jojRWmgWq3Yt61xRatVgXIa4H0R+EOD8AeCCAkEnGwQ6aIKgzTzmXwuB8KogDAqaLcItFoSUczdwmjQCbXtwuWr10FTLng4BqqqweXa+WP0eP2Yv5VEYjiEWMiNbCmNfYNtCHQVpVoFXrcDAs8QrbbZQJerA7VqGbHQBsEu7YYsy1BUDW6WImKRICjaDQ/P4MqNZWQzGVAMB5J0opDPnn/2O6+eAYB3smHm3LlzRnfH57lz54y5H8Kg/HtuUbYVG55/89I3Wx180zoJx8cS2zxBt6RSKbNauyWcEet1BPx+wkp8u+XSpYs9128dxH9H8O+WaiznZuxlGUZ9BaoruuPgj1Y3K6SV/OtoVV434okxeIc2dwTUROmODG09+UylCgfJ4eQx8/155XLKLoLV5SYKrRiYjQqsn2nbFV4AaOkNIujniaCfJ7yCmSS39AbRHfospTKQqwVwnJC2TvL3kj69JzfFW29yq1H5/3Tv450+tG9bCGRJTZRw6cJ5cHra/toao1uh0LVrswYAzMwcw/T0NKY3WJ67UaAfpEoN9C636J76EkVzAk4rL9qGYrFAsP5RpJLLdvh1p03xO6FAVq4wtwZ87LH9xJ5hARfmM3bCG3Jl4CLdO568XsFjeAWPMTgSA+flCVkxo5OlVAZHD4wREa/LLoYZlCcPAF96j+nSe3JJ3rlz54zTp087/uhP/ms67Gd9JM09tHdqPxKJMdy4cQP1urQtDGJZBkRHQyTkBRU6gHxNtxXP5/MhkUgQHcPUg1gsRsRiMaJjGBBrNTSbTXQ6HeTzeSSXbqNWrdr7gbsZoh1OF1g3Z39FojH4/AE4nC4UK5ueJOppgxHC8Pl8oGnaLoBZO8eazSZUuYoDE4NghIi9lSadTqMiqqhUq9A0BRTNbqMn3CqZfBkjQ2EcGGWJUlUyHn1gGtVKCfOrVSRiPjicToKiaAAdQpJNZaYpFyjaDYp0oCbWiboowQHCoEgHGJpGpSahXJWxWlQR8AnIlmXMXr/xZ8srmdfnfogMD/eMB+j5gIvSn/A8Z/fJ3H/s6LYwqF6XUK5UwTAUXruyAqOe7UF0Ll26iHKlYpinq5/geQ943mNDohb8uUnGJUIURcQTY9v2AnR/7SQ81bZPfuvUt1ojuslpJc0J79BBAMDNa5cgSTIa9Qo6ugyvwPfUO94OIBiMBOF2s8attIhX3ryK6IDfpka0wh+GcvagPbl8HkupDEoVyShVJCNXrBKcl7fDn2zRJB8eDJAEANTVzqvvRf15z65JtbzAV7/29czhg3tF1s0/2Wyawym5bAa1mtjTDqFpGhIjMXNnLu3F2PhEV5tyHbFoFDTDQFFVOJ0OIpvLGWKt1lMZttonjE7H5A2qVs3wJhrbOQTZGOwxlbuBiI+ENzwOfyBot1d3fzlaNXtIh3Vz8JMiCtk1gOQR4J0YHgxBGBhFU66gqXcQC3mhqhparfa2RDjoZbCSKaNaEzFzaA/0thOdZg2limie3AINiiTBMDThINpmFVzVNhgeXBiPx+BwgFDUzXaHSCRI6E0NV5aqWMmYFC5qi0ClJmH25o3fKJfrxffS6f+eNoBuI/id3/2D1/buid/PMO69NE0jFouhWilDUVUbFaJpCgzrBsf7kM/nMDK6SexK0zSy2QwSG3h8KBQmnE4H0TEMVKtV+Px+ZDIZNLUN0i2HE7VqFeVSAYrSgM8fsBX+9ddeBYwO9sc90OHeVHBIyFV1OJwuc7KrWkWtWsXqygpURYG7U8B8WkFmPY19Bw7B66ybCuYwQ6ixQS/aVAgRvoXVvIROpwWO90GUZJBOh20ElkGQbh80RYIkN3DyfTNmnN5ugvOF0Gq1cf3WOh6aTmBkMASGpu3QhqZc4DiW4N0MGJq2jaAuN1FuhQmnXiK+f+kWhoIM6koLftYgjI7+1leeffXfvhd16D0fAtkuObd2hmxX7VCoGxWywqDuhRizV6/2JLSiWDcrvn4/IUl1OyRKjJlGEQgEkIjHMTNzDCdn9hNW8epOQgUme5JmK/ktlwpILt+2v8qlAkRR7NkHsDj7Gqo6B0XRUFxbANmu2mFTVefsDlNrJZRdoOpaWmElwGOjg3b7M+cLwc8ahNWi8dz33jTv3whtIuEwxuMxRAZ8xlIqY69ZDfp5wsPRSCdvGHOLK4YVPu20T6BvAO+ynDlzpnP69GnH8y+88dbiavVXLSUrlYo9aEk3MuQgOSRvXe8hohUED2ZnZ5FMJg2rKGYr00ZRzCqaGULYiCcS9lBPdw7wqU+fQmJsAs89+4y95fGdSEzQ7bxhYGgvRFHEreQa9iSGEAsH4SPNXh/re6FYAEs57zhE0m0MQ0EGe4bN114v60Y+l8QHTzyAXK2F//SN1yDXJMMyAgvp4TiW4DjWboXIFcugDfNwaTQUYq2kotOsoaIQxvJq/s8AwDBOO/oG8EOU5eXl7xfKbrSJuH3a28nnRoJnNY05SM5eRr0lrLIVXqzVYBlC920LPhUEwT7Bu8UfCOJDj+zHw0dG75gId5NZCYKApVQGVy++hpn7jsNHyrh08S1ImhNVnUMmX8LlhSySy7fx0htX8eJLZr6paG2blrz7trXGiGEovHHxOv76lRug+d7K8VIqjceOjWEpldk0AtZp4/wM5bQT5FJFMg5MjhJuloObNb2PXC2A84UgVwt44fml/wwABHGm00+CfwhikatGI9FTdSX+keDoXtBOP2A4W06H8n/JUv2bnZYuMKx7yIDD3gajaTqq1Sr27T+AfC4PQfCY/f6VMgIbcb2FBCmKApZl7du1mhnDO5xmu4DF32N0OvCTIlRX1IY2PXQHjRZlQ6ZWJdjhdCESjSG5fBuZTBbTxx5GPpfDi6++Cb/AgmY5O3cQK3lk80WsrmWg6W1QlAvcBk9oqVK3iYELxTJcJL0JjxIuXJm7BTdD4dBECAGBRigchdtleoh4zI/vX1zEKxcWERRY+AQ3wdA01rNlKKqGoJ8n3CxFJNMlI1usYH61CrVFQFcbaBskllbXv/zd18//5XttPaolrt1gABsdpQCGPuB2u9CauN9gRZmolZchVsT/d75YLgH4/9bExidH46N/2d1Hs5Iy+4TiiYRNry6KdVy6dBEzM8dsriCgt4fIHwhurDc1cw1zJtiER5VKFbrTRJiSt67DQXLo6LJNpWid+gBQXFsATwGJYw/D2gzfHdbkqjokSYaqaqiJEiiKRYBioTTkbV7OK2wvAEYHzLDtuedfs1uQu+Xli8vYkxjCS29cxb/5/TX83E88akQH/GgoMkRZw2LKbE+4dmMZhzbo3JdSGUS8LmTyJSyvlr/yXtadXeEBsLHUORzZ80GWCx3zjMQNeektoqlUOwbEs8VSOWsYBvG//at/PR/wuQ8Eg6GD3U8ulwqIRKP2dJZlBKlUCuyW3WGCxwOXvATdKUB3CmBaItSO0y6O0TQNRd/scO0YBCiKAs1yPUS6jYYERWnY3uD8989B11R4OAYulxMOkkMmk4GmSBAlGaVKbwsHSW5vgWBoCn4PCw+3qeQulxMMRUJptvHaW7PYv28Sfp8AtSPA2ZGwkqlCkhUcmhoDRbmwkqli7nYGkgoUC3mwDEWQJIlwyGyRyGYykJsd8IwDTa09+6ff+O6/shC5fhL8Q0uEzeGJWvHa/6I3brccq/Pm/+XQr1oD1lbXYblaX92KngDAuReet9kiuntzUsmkzdrA6WmI9bq50mijhWJr37+VD5RL5kKLxNgEZu47jkAwhIlhH0bjCYzGexPorcmygzSRHmst63Iqfcf/3Svw9tfVazexsp7t8TRWMpwYDoGiWHz7xbdMZIcu2+uS5IaKW8k13LcvSozHY3js2BiOTQ1g78QI3G7WAMzh9YXbq+B8Ibv//8bS+r8G3nv9P7vQA5jFF1GqKx7e+Na+EdfR1fXk5Wpp6V8kU6vL3Ve22+1Dbjf3hL8LIbI4PfP5PPbtPwCj07aNwIqtm00NTYLr4fnZpFc054W7k2GrHaK7YNZNkUi2qyhW6jbxlz84AM4jIOhlACeNNhFHNiu2UhnWGRAUW9kZmurhHWK6Wj4aigpNb2MwFrUZ3VqtNtwePwYH9hkkYxAXr2UIUVExMexDXWmBoWn4WAOH9w4SFcU8JAS3C0tZGXWlhbrSsrs+dbUBXTXzmEK58uW/+OYLv23tfOgbwI+IFEvl7Hpm/a25G1d/cydypYGAN6o29Z+KDnhsAliL2FZRGrYR+Hw+OzG2yK6aTQ21ahUTAx34Y5O4euUyVldWUFi9iXypikg0ZhPulksFm+GuVqtiwAPwvnBPmCTQOtbWMhAlGT6fz0aGeF8ESyskUtmIk+d5EKAJwijaf4NX4G0jYGhzQbXabKHVaqJUriE+FLRP/3BsGEFuxKi2GELRgnBS47h27Q3C46Hh93nQarUxmQiDJEkIbhcE9waT9MbtutKCrjZsA3DQXiytrn/7xeeX/sWv/o+/qr6XlX/XwaCWrGfzV+70WGggpANAMl244/NfevEFcHra5hHqFqO+gldnc5idnTWNp2vg5W5iFcK6Q6Tb6SrCsWHE43G7W5QwBo03LlFQmEl84jd+GWNPfAZtx1DPa1nJb7lSxdVrN3FxdtFOkAFz8bfgD5t7vDaMKjb2CPyf/GUQgf3w+fbhK89dIZZSGbs+APTQlNh4/yZsmgHnCyGTL+H5c5f/h8XcYnFXJI+4R8SKUz0e7seshrml5eSO1wqCgFdnc6iUS4jHE133e0B4Ru1hdlEUQXmiPfG/peDdBbKdcg5JklEqFW3mu9vpKpZSGbxyOeOoyx0ifuI+o7rWNEo3Zg1nZ23DUyk9sf9YfBjx0WG74OcVeMRHh+1aAwBkyyqqLYYAgPuODGBkNIDReNxIDHPG4vIaFm6v2rmAKG+v7FqokdxQsZTK4PyVxd9aWsvNnTp1yvleP/0BgMA9JscfmHkqGBz4ktfDH7k6ex2A2TZhtRdYrG7dcKc5vJJFVSc3FH0z6e3edNO9xXErwddWI7gThFkTJRiO/YTbM2JkSyzRaZqexs8tGdZ1LOUEw1A2vLrtVNtIgruhVx37MBwcJUQtbSj1OXzokf3wswaRzhRt9MZBe8GyFIaCDBZur2IhuUroLXQqUoewQqpMoXrfjfnFS6dOwXn2LNp9A3iPeYEzZ850Hj4+8+V4PPEFwJwUq4kSxscSmBj29Qy5d/cKCYJnA/dnu0580xCsPn7LEMh2tWfwJZW6M9OfX2B7UBvLM1VEgoBzDD4PDa+nowc8ZVc3sqN0DaZbdQNrOsxCkbqrzYQxaFRbDHHt2jLxuR8fNB49GrexfrNe4O9ph67LTZz9zkUsLq9tQqqE/q3zV5d/9t1kbuuHQP8A4vENkNYpHY/HMT6WwNJyErfT1R3CIc8mW8Naa9tjAKC6ol09RQJ0pw8RH4lAMGQ3pfkFFizlhF9gEQwOIBgcQDweh+AP9xACd0t8kNR9/KrhJrOurbDm3Yhkd/IKbq5MeMklPDJjGMemBnrifoubBzB7gABzWiwW7p1+K9T029lcofxehj13PQp0Nzl37pzxwP1Hj/Mc9ystXY9aEOjeqf2IxWK4dPkyKuUiAhv9+t0rmiz0RhTr27ZVWoiMnxQhNZ09xTCx3gDaTbhcTrtn3+P177hOycoLYiEv/B4XWu2aOfrZNsyVpEZvrYl0OkA6N3WxeyZAbwM8u1nop0gXVnMSPvrIHoLnGJRqMvxeASRJgSQp0JR5rbVNpi43QbkMXLqxsunJlpNXKqL83Mlz54hzPyKb3vse4G/9DxMPOwniCLC53dFiqP7cz34eweAAXnzxxTt2cm5OhdV76NC3egILIeJ5btvguiTJPQ1xkiQjlUqho8t2SOT2+N/x/2Q1vt1N5IaKaICB280aVkObNdUVDZu0kBYtivW9GxVSVQ2S2koCwBmgs1v04Z7yAIZhEL/wS7/8ut8nVDmO+zBFUTZaY534h6en4WZZvHH+TSSXbm3s6fL1JMXmuqJ2D7Ftd73A2jxTkxREfCRaBGtOom3E5x1dhqw5ACcNsZIH4aQQDodAs5y9n4vnOdRqNdRECQxN2SGPorXRahsgnQ77NmEYPae/vb6V7W312pMYQiLmQakmg+YH8MGHppArVJEvlmAY5llIUy77yzAcuJ0uoS4rSGfLKBaKv6O1WvO760C8h4QgCOPUqVPO1Gr6PxcKhS/e6boTJx+3vcEzzzyDcy88bz9msUn4A8GeRRtaeXEbZaKF7Ud8ZA8yUxEVGwIdjARx6PA0eKqNVCrVsxzEQn1qomS3O3fPAPgFFhY3qpUbqKqGji6br9FVn+Dc5kxAZCCAtZIKP9NGTawTRw4k4GY5ZIsV2yN0ewHObXIP1SrF8xbF4W6Se8oDAObSPkluKGvr2TeGR0aP+v2+fd0ewNoSH40NYvroDLyCgJdefgXzN67D5/PD4Q5hwFWG7jSRIpZ1w+tUodMhZDMZuyXCafQuqqZdQF1WUBEV+AUW+w8excjoKNyCGTK5hSCket3ef2axv7ndbnQ6LdsTeDgGrZZpDBOjURCUB8Vyxc4ThoZH0VRlNFXZbKuwEuqhCGKDQ7iVzhLDsRjCXgqC4ANFOsDSTqLVMiA1VLRaGng3C01vw8PR4N0knn3hMuqy9BeNhvqdvgHsAnn00UfolZXVdigoPERT1EPWUHt30mtRmO/dO4WpfVOoVsp46eVXUMzn4A7Ee8IiguYx4CrD4Q6hVq0is55GrlhHQGCgO31Q5SokzQm9DYTDIcSGEzuyRjAsi9x6EkZHB8f77FDI5/Mhly+AoSmz5aFtgKWcUJoa5m8le/qBHIaGwUgQK5kyWi0ddVmBh3fj+KFhtLUGirUmxqMcaMoFhiIIxgzbiHa7g6CPh9xQkCnUwLtZ7J8cwUsXk/juubfgcDg+IckNpW8Au0A+//mfM86dO2cMxWL7SJL8MMOy21AfywBM/h8n9h04iERiDCupJF588UVUSgWwbs42BItnyOFwgmEY5PM5VEQVXp8PNcnUm71T++HzB+z9wj5S7tkKT9M0CsUKjI4Oj9dvDuyU8mi3VBgb0apfMLmArE3tzBb+I7XZgiTJ8HAMHCRnvhbvBst5kC83kIhy0B28SYu44QHaHRdkWUbQzxMOhxOtloZSTcZffe9N/P5//TZY2nV9fzDye7eyWb1vALsEDgWAtfXsGxN7xj9ltFtRh9MFn89vr221xOIRBQCfz4fpozNIJMZwa3EBly6+Ba2pQRAEDHsUiBppKrbPh0TIgYYsoSYp9uaWcCQCHynD63aAceo9zHDAxrwv5UW1XEBTlaE0ZChaG2qzZbZGKw2ozRZyhSqcrjsTYpFOB1wuJ5SGDJfLifc9cBBLqQzCAz4IbhdCAo3BiI/odHSi3XGhpTcIQfDBwzPw+zzQ9Ta++cIsXji/gEajAZpm/7vvX7t+fTfqwj1pANFIKJAYHf6xscToR3iO+xxFUWDdHIxOBw6Hsye82RFN6rSxd2oKPp8fiwvzWFyYR0HcXPoNALJOIRgZQTazZg/CNBoSxoYDIEknigqzzQNUSlnwvjAKxQoIJwWSZuF2uxEOh6BpOrK5PBia2nbqd4uVILtcTrRabQRCMYxEvfD7PBgKMnj0gWkIPEl4BY/R7rggyXWiJjYMoEO0Wzqxni1jMZXFjdtZ3EquI+D3/dbFK9d/+zTg2C3Y/z1vALHBYardwQrNkArFuDWWoR5QlIbN2WOFQ4LHYxfAuj2BmejWwbJum9u/XCoglVwGQThsykOapk06llrVRnZaDh6LyxnQkFBRaUT4Fvw8AVdHxZX5DPL5nB37j4Q56B3zI9I0HZ1O623/NwsitQxgfCQIv89EqgS3C/v3DKLdcYEiHVAUmXA5HVBUDXO30ihIDuQLeayVVFy+fhs+gYObdp5dXEq/Hj51yvFeI73qw6B3kI1tNLU337p8/jvf+e5/X65Jv9vdvSmK9W2kuVu3Rlrwp8UOkRibQCAYwrXZqzj3wvNdRbLNZHc0ngDZroKn2vZa0ssLWcynFayU2jh0eNpuY4j4SMgNtaef552KorXtjYsCRxF+1iCGggyiA37ISttehmHRHtblJp48MYP9o56NPWmmsQv+MBRFHQWAAwcOGLtRF+5JA+hGgwzDIFZTyf+4047ibZthPJvLtbddu9EGbZ30ly6ct3mHRuMJJMYmIAgCWP8oKE8Uc2st2zi0ehaXLr5lVqT9YUwMmyEY5Ym+o1mDOwnDUBBlzXC7WaPRUAhrV6/F/QMAi6ksjhxIYCmVwXMv3zAsvh/AJNfi3eQEsLnRpx8C7SJZWVltA3B89WtfzwQC3mM0RU51J8PdqFB3Umx5hzuNQrbbJpPDjRvXoTRksG4OiZADUtOJ5PJtKEoDDMMgJuhI52rQ2mbYZNGm0FwQHQcDsl1FJpNFrVqB+APsT45EhzA5GkZAoJEX2yjWmqhWSqBJwl5+IbcZdLQGXryYxFIqA7/PA1kU0VBkg+JChKbKzYWl9O/tVh24pz1Az+nuC65asXx3+LOTF3gnOwKsofbE2ATKpQIyIglRFJFKpSBJMq7NXsVrV1YQ8ZGQJBkRH4nE2ISJ4rSr9sTY5NgQwrFhu+JbE6VtswR3knwmbZ/m4/FhnHj/h4i1koqVUguSXCfm1swl2XW5CcYhlz944gEMBRlQlAsVqUM49aKx2z93572u+BYkOrlnzy8MDg7tswbZ87kcBEFAJBzZ9pzupdlW309PDL5xkkdjQ2g2m7h58wZgdMC6OWQz60C7iQ888VFkM2uQ1Q4oikKuWEejIUGSZKytZcB5BERjQ0iuZqFpOggnhZXVFNJrOfi8wl2RIEtKlTquLqzDRTE4eSwOnlSI2NgMsZ6tQpRVGGoe6UyBGB0cwJW5FBuJxvCHf/Yd0Kw5fF+oNAgDjggc7b8ol+vF3fj59z3ADhJPjEEQBMxevYrUDrnBNu9xh10A5VIBh6en8dSHHoQkyUjeuo5gcAD7Ds3YSTRPtXvGI3meQzg2jEAwZE+YdXQZN+dvIJMtwePhe0Yj7ybWdd99+TJ++09fgCwrRsiVwYividGgCzQ/gIpCGIupLPZOjOCbf/0yJseG8H/+80+Dc3dxCzk5th8C7VKxhjs6hrFmKXOlbC67Pjw9jVQyaQ/A7xQSvZ2IYh3xxF78zOc+j+ljD6Ojm7yff/LH/wmSJCNbVm02OJ7n7JBoJZW0l2JXRAWS3ITHwyPg94Gi2B3DICs8qokS/AILimJtI7i+mMZv/+kLKFUkIzEcJACgKRUxFGTQaCjEX79yA5LmxKknjtms0IORYM/7dHoX6ss9GQJFQv4fP3Bgn9Bpt5Vvfes55cyZM5jcs+cX/H7fvu5KME3TGBufQK1aRT6f72GJ6w6BzIS4aZ/6lkiSDEEQkCvXkc1k4A8EMX30Pvh8fkj1OpaWk+h0WvALLOoNDUdn7gPJepHP51AqFc3tlx3d5gMdiw9jaHAQnU7LDoGs1gjCMMC7GfuLYgXcfziBar2JTDYPh8MBUVbBC14cGA8TDqeT8LgZfPOFWXzn5Vk0OyQ+dWKCaOotlGsmY1xFNtBUZdSlxnNnv/r1+d1YC7jnDCAaCQVgdBKBQOCfeQTP9e/+zfeyp06dItbS6Z+yDIBl3XaIwrJu+Hw+GJ02VEVBPmfuCXM4nPbjqqLYfECsm7NzAKv9wZohqJRLWF1ZQTQ2iBMnH4dXEJBKLiNXqGJocBCNhoR0Oo1GvYKh4VGMhDlcvLaEmihjLD6MYHAAHV0GS5PgeB8YclMXrYkzl8sJijVDMtoFjI2E0VBbqNdraLUMBLw8hkI+3Epl8F+fexPnXr+Gh+/bj6c//hgyxTpc0AneH8NSah2ZjEmrxJIQEvHB6IVLV2/utoa4e84AJLmhyA315uBgVAEgffdvvpc+d+6cMT4x/ljA73+gG/7sRntY1m0PwqyurNgbXozOJjzevQ4JMMctff4AVEWxDaXZbCLKN6GDxdj4BB56+BEkEmO4dPEtzM8vgGdJuD1+BHgn5m+tYmUthwOTcXh9wZ5ZX4v5zUFyIJwUCCdl30c4KfA8B8ppICK4cGA8jOu3NzyTk0GmUMFX//ot3Equ45Of/CQ++5EDcBg6HGghL7bhdmlYyVRRrprhnpOk9rY7+A+zc4tXdps+uHCPSqUqvzg5PvrhQ/v3hjmOm6CcxK9Y4cvbwZxmkuyxGaHfPg8Qe153Pi1CEJM2/eLhw4fBtLJYSmVwO11FqVREqQQsp9KgWTcRjg0bFkP01tHHrazTWxkmKgoQocyEWJKbUBrXUSpFEI/HTWOtrAAYQkV1Yq2k9rBHD0aCyOXzszeXV35q8db6zX4SvEvk1KlTzsXFhZpXcA8eOnTwmVAo9OVuRoad2iC2VoGtnb07bYXsbquwDMa81mOzzXUb2ezsLJZSGcTCQUwM+3Bw0mSLC/h9aCoNQ3oHRbCthgCY01wWs4MkNzEWH8aDDx7HUx96EA8fGcVPfmAvclUdi6ks/EwbVrsEYM4Q5/PZb91OpZ5YvLV+89SpU7syWrhnPQAA3E6uLn3g8R+DKIpYSSV7huStXp4ebiCPx0aBLHa4neBQURRtGPNO3sSiWrH6jgSOIqo6ZwAlcG4GA0PmdhmxkreRIJZy7kh6ZZ383dtvzB4is2V6KSPh5IlHEPGRiHhd9s4wmh9AxLeMtZKK6AZTSkV1guYH0NCNuWe+e/6T5oEB59mzZ9u7UQfuSQ9gNXYZhpGxFHe0hwJR2KA+3A55Ch7PRvizfMfwxzIEq7JbKZcQEzZnSQ5PTwMwCbUAgNSyBMd5jO7XUyorkCRTyQcjQfgFForWthnm3o4VTtKckBsqXnrjKjg3s7mpvrbZUdqUihiPx7CUyqCiOhEd8IM2RDSlIuqVQhsAPnz0qHs3MMD1DaBLrMauN9+6fN4wHBcsxbMUFoCtsJVyaRv2b9UIBEFAcvn2NkOwaFb8gSD+nz/+IxM2dUUxe/Vqj1FZC7I5zmNYpzIA6E6ffZvnOXBuBpNjJkFuTZRwc/5GT+hjfVk/W7KeMz1ULBzEeDzWQ3RlxfpDQQZyQ0VTKiJbrNhMcQJHHnr4+NG3FgqZxG7WhXs2BDIMgyAIwtDbzaQgCPcll2/bsbw/EET3SLsV6nS3RFusEFYoZPEIWfG/KIp45plnekKezRCpDqO+gpWSebCS7SpY/yjKpZWN0CULbUP5A8EQ9I1rNpGsJhr1CsKxYZt5rlssWkTRRrBM47KYoBVFw620Zj8maU57+cVQkAHNDyBTVAmWJF5eWsvNvdd3APQNYAf50pe+RAAwtKb0bcrl/4nukz+zUQm2agFWHC/W6z0JsViv29SJ/kAQqeSyORjTxTe6le5wM2/gAJiEuqbSr0Cs5CF1xfVWWGZxjfqFzQpwtli7I3kWT7UhaebSbOsas8ffpEa5Mr9GsK6OWURgQ+CpNnK1FsY3HI+faYNhKJSqJhHW3NzcruWQvWdbIawT7dvfefmsKEmXA8EQRFHcxu62DdKs17cty+tGexJjE5g5dj9OnjzZk1d0S3c+QHE8YfX8dye1PM/ZHkN3+hAIhrahPDvlAPbfWclD0dro6LId7qyVVKyVVLCujuGgvXDQXvv6iHdjMQZHoaI6MRgJgqOR2O16cM/3Ai0uLtS64cytcidjuFNPkOk5hG05Qbd0b4X3k827thZYr9UdAgHmcgzBH37b/0/wh02l3wiD/KxBOGgvOs0aOs3atm3vTUIAbYhm/kAQK92gQd8Adl0eYDbCETD+s6WoPbMAYm/IcyfpDpe2Kq4Fh3ZvpbdjeVUhdKe5Gon1j25jie5euGGJV+A3dwDfQazwpyZKiPhI+FnDDmEqCmGwLAXOFwLnC2HPsID1XAm5WgtytXdrjtQ0lrq9Zd8Adpk8/bQZ2y7dvvVKN3KzVQKBwF2NwE6Su/KBnU9z8zUs5EiTJWMllYSkORETdBOn36BVt2DLbmTIGpVUmjrqdTMXsDo2HSRnh0hW+GMhQKQwZp/gftawZ4St0OjEg9M90CgAlEXlWamWfX3/1OTMxz748Bf7BrAL5ezZs23DMIhbS6sLjJv92taT3LoteL22EVgrUy2l31oMs563cyhU7znRrf7/QDCE166sQHf2LuiwhGxXQbar0J0+kxuUJuHx8Mhn0nbfPs/vXBdgWQrkRr1h65JsKy+wcgDOF4LAURBlDZcuzp6eW8jkxkcGTnoDAz9/YG8s0jeA3WkEjsXFhVpTVb9fKZeQSibtApWtuLUaBK8XibExxOMJ+4TfSfktRbdCo3hizIZGt17f0eWewZetJ/7Wn8l2FQxDwely2EhQtzFZnsAKf7YqOQB7768lQ0HGHpsEgMhAAHWl+WyzpV8GgMGw8ISbJA7oHcIPAKdP7y6duecN4Omnn24DwPee/96LVsz92pWVbclucnkZYq2GQCCw5USv71gx7pZ4YmxbWFQuFbahOtZpb61Z6kaBLCi0O/EtV6o7IkKK1obSkOEVeLPQtRHbW4aw1QgAcz/YUJBB0M8Tmio9QrvIoz996pNfdHPeJzk3g3hsaAMyOt33ALtRbswvXvJ4fBcOT09DrOR7TmsrBCqXy0imUj0xfzyRQKPJEN1VXisX2JojxAS9h0Noa8hiFcS23reSSiJX1e384P777gcA1OsS5Ia67X+piRKi0Qie+tCDoHlz4zsA2xB0V3THUMn+e2Uy8KEPPX7RF37k10OR+xELBxEfMTHd3VYT6BsAgK985StOAJAbpd8XxToEfxiiKGLYo5gNcBsh0I7waIMg9k9Fjf1HPkLkyzRx9bq8o0eolEtQXdEeZMdBciiXCj3do0plZRvkCZjFLSssSoxN4OMffAixaBDZstrjFTq6jMRwCJ/55GNgWQpLqbSd/HI+8/fwTC/DnHW/iTJ5DAAYGf8xCNGDqNMHQHhGwfs87994r3YVIuTsq7+pi3Nzc8ZAIDiZGBv/SYZhQNM0VvMy4okEFEXByuqqTZGYz+VhdNqmEZBAsjpB6ISAsZkZ+KgW8cb1JtZX5wneEyJIV8sehjEHakzqxU7DZI+mKArOdh3lmgLaZe7ysqSlmrG5xx+Fk+Y3kZpmE4yrBSflQaNeQSTIgaA8oFkOQS+DaDiASk2y+UBpfgAOQ7e3wLe1BtZKKgS3C7fSIkjSifH4MEICjUZDwWtLAQJ0AsTHThLhsRjSl+tgySpx+/bC1/7lv/yf+hNhu02sOdeV1Crp83K/NDYxiUgkgtWVFSwszCM6OIiXXnwBe6emMLVvH7KZddsDNHzHietpCfrxKQghNwZHh3FkyEsUCzV8//svoiZSYOnmRpjhRmV9HopOoONg0G6bFWHeF0GtVkU+XwDPsajIBmS1YxNkmWGVAJo2uUQN0oOWWkNAYJAvVnFxdgHtdgsrq2sQZRVD0QBi4aBJjivQCAk0dAePttbYDOvcJiuEl2kjFI6aLBGUCyulFmrVDirBwwR7chxS24n2lUWo4twgw1Bfu3V7ef306dMOi06mHwLtEjEMg2i29MvPf++FP2daWQx7FLttOZVMmjQpG+wQ/kAQYrEiA4BcqMI9NoSBYwJqkx7cGvBibXQcBz/wFH7y6c+jlJkjzr34PTvsyVV1rKSSPbmAIAg4dHgax9/3frt12bpfq2exkkpuTG7BbqBj/aMYj8fg9viRL1ZQEyWUK9Ud2SKsFahWEkzzA6D5AfiZNtZKKmhDRNDPE4DZB0TybTC8Gw6OQCtprgTWRYehN8Rdpy99A9gQgiAME/KU/91rV1aQrrM9sbw1yXXuxRfME3TAv9F4v4LG8hqKF00FbweckIJuyIUq6HZGCsYOGMGgOW1y6cJ5BIIh8DwHURR7agVKZQU+Uu6pBYii2MMNunVeYCmVQUeXt3EFyQ0Vmfx2iNYKh5pSEU2paBuGm+XgFTxGJNyVSywvGNKz8wZ98TJ0aQkGsU5Qbm+ibwC7WE6dOuVstvTLly9d+O3Zq1eRSi73JL2HDx/GuReeNye4PB4UKgzRqN00DnJZtC+voPCsaQjEUtWQ5TbmV1Q+FGigVCpCq2dtVMeiS7GQIX8gCN3psxdmkO0qrs1ehVbP2gbzdiLJm+x03aOQjYbSg9r4mTZofnNRttUL1NEVgmOd9qK8MLmMkeRfIkDOolVZNjg3A6/gHtxtSJCrr/abYo39lavS+qWLbyEej2+wOns2wiAPZu47jnMvPI9P/cTTaNSSRqPJEK16CyEsQODGMVopAgDx0tIrUMSbRqHsRk2UkC2b4Yck4Y4K7SNlQBCgVKp224PedaoPDAm2F2D9o/CRMnJVHTy3Aopit8GaiqKhohCGufHRHHX0cC54OKDObLZSZ4sVJIaDKK1n8PLFZTx2bAx6MAqABM+0YNQJIpMH3CS13vcAu1SikVDgwftnvvC+R558ZnzikV/rjqWtUCiVTOLw4cMIBEN46cUXIAgeuGnVKBdX4ercMkYHzIPx4vlzUMSbBgAMek2dsUYZTSOQ7ca7jEgilVzGVnr27kpwxEdC0kxm6XKpgOLaAkRRRCZfQiqVQmggBK/AwyuYSNF3X75ss7stpTLIFitoSkWMBnvPu7rchFovYTIeRTJdMp773pv2Y2QrC55pwc+0cXDfOMbjMXh9ztiGp+wbwG4KewBgNH7oU77QY1/2CFMf9wbGXJaiApuFLH8giFQqiRMnH+9pXwgHmkY8kQDZWTduXvm2UcjcMCzkhvWP2orZffKvpJJ2U5yVBGfyJfuEt2oBVg8QYDa5SZIMSXOiXCrguy9f3pb0Wr/rL555ES+9cXUT9ena+l6Xm/BwNDwcDX84hrrcxNnvXOw9EAb88DPmqlSLMaIN917zPbu+a9qj7/kQyOp1d5L8wwAgHPwxQ1+5SYyMfRjF8nLLeo+syq7lDcwBmrqdIFuMEZaxTA2zyGzkrPF4HKlUanvcLsnIZ9IIx4aRGJvAeNxc1zqfNo2nuLaAgaG9GBd0vFaCXfASK3kk04Uehd9qBF6Bx8XZRSTTBft13WwTFdWJSn6dAMyWCEXRegylGzmylmVXVDMRJ7R62AQMdk97dD8H2CLOiUkCgKFcXyPE2rxLFGM4PD1tz/5adCYnTj6OVDLZo/yWMYhifWOm2DSGxNiEvRdgq7g9fts4FB8J3elDuVRA8tZ1c6l2roRrJNcTQlmn/k7Kz1JOe6P8scOTUFUN59+6aLCcnwDMQfnJsSHj/JVbOH5kj+nZ2M2JMACYjEdtI6iWK6ANA00AcqPO7bbPu28AW8S48D04AELwmNFhN7dPPJ5AKpVEpVwyFX/LEEx3j5Ao1m2j6YYvrRVK3RIMDkCSZKRSJkv04f1jeOuCmdgWigVQFAuvwN9V8W1UZ0P5LQa58XgMnJuxUZvJsSHEwkH4hTWMx2PbhmDkhmqf/B6Ohi/gR11u4saKiEaHa/UNYJdKW0t/i0Tz56trG0kgbkLwTrVSqZSrUi7Zym+d8pZBvHTuRcQTiW3dnkwra2+FsfKFUql4V0gzGBxANMCA9Y8iNHDLMhn4BRYOkkNNlO6q/DsJ52bsXn9F0aDWSz2Nb3cSq0Zg5QtDQQb1Urq/JXK3iTXud/7NS9/MFws/XqsuXCRh0mAOBJqumijdsbnNSozNmoHJ9amVF6GVF5ERyZ5CVzA4cNfVRpZh7LQUryIqPSGQtQvY+t59f/fpPxgJQm6oWMpIkKsFdJo1UJSrZ0RyJ4OxlL/bENZKKhoNjegbwC6W829e+mapcPVnuhXSK/DbyLEsPqBNWpTNCS7VFbWZJax2aavb0yvw9hTYTgkxYHZ9KpWVHuVmKSf8ghkGLafSyBZr25Tf9jwMBVXV4CA5ZMsqvvU3ryNbVnsYIO4kuVqrhzyrGzWSqwWwbmZ0JDoY7BvALpXTp087QPCZQqHwxaoof7M74bSW420dlDenvhI9r7N1HuDw9DQOHTb7ihr1ytv+HZYSWic6AKiqZi/KS62YRrCVKdraD2zRoVi/q6PLPVNfd5Ot4VFdbmJzvWqrHwLt9nBoYWFefOOtS7/lIPA3Wx8XPJvsztZkWCIet5NdppXt4RTdGjoFgwNQtPaOaFB3CMSylDnVpe1Myenx8D3TYDuJqvbSnThor80E8XZSLZuGE/TzRDTsIyIDAWhaC4rWfmE1u14yDIPoG8Aulccee5R69NFH6G6lvJskUynbO1h8P9ZssSXmtJh4R6Ks7hDI+m410G0zFI5+R//HVu/wThJfS5y020aCmA0PRFEuVMolB2Cz6vUNYLfKK6+82mx1jP1W3G7xftrKnUqiXC73JMMm9Lk57ZVcvr3BIF1HuVSwWx3uFLt3G1w3WdVWL9Dd82NRpt/JA1jP3eoNrAR5JxkKMmg3Gzs+RtJmJfhLZ84YfQPYxcoPAE4HHtl6OlsxP9DLDGfdttjltpJZJcYmMBpPoFwqgGEoNOqVu3oXlqXsx63C1g/iBe4kbjdr7IQ2AWYLhJN29yBBVoKsNaXnAODpU7tHb/oGsEX2T03OvO+RJ59xEsSRNhEHxQ0TFgTZzQhRKZeQ2FgzBJg1ga1Kb61SsuDQxNgEEnsO3jEPsESuFnqIsVjKCbfHv41FoiZK20KdnaTbgPysQTQaCmGxSmtab23Lw9FIDAcJjmOJ7kQYAKo12aySnO0nwbtOrMTON7DvV4aG9n9cxz5TIRjVsJEgr9dGf+LxRE8YlBgb6ymImQwQHmjlRTtMshrf3i4PWMpI25S3VCraLBLtltmKU65UURGVt1X6buWvKIThdrPGYCSIpVQGFOWyT3jWP4qgnye8gsewYv9SRTKsGQFLzmL3LMzoGwA2dwUcf2DmqaDQ/HkAmJp+DA5hD3Tsg1fgN1GfDXIsK/SxQ6JaDTMzx+xQyKwC1+3EOLl82+4AZSlnT2GrWzq6jOuLacgN1dwBvEMIxLp/sJacimJOvTUaCvHUhx/b9riPlG1WCOt7tVzBWkmF3FBRrUjLu+2z7xsAgKefftoBAE4CJ3Xsg1jvwDG2l+j4Rgwr1LBOeysUstoiLAQo2dXtaeUA1slvzfNacf2deP1LpSIqooJ4PI5sWbUx/W6xW6u7YnS/wPZ8HZwctpNji0N0q1gcoN0h0FakqFSRDF/ADz9rELJcfcNii+sbwC6VTgdJqw1ClRpo1RuEibYQxOzsLMRaDWLNLChZp323CF7vtgY5wByE75bReOKObREzx+63jeFOUq5U7RHIYHDAJsZ1kBwEfxh7EkM4vH8MhWIBHg+/DSmyPIGJKrm25BV1gvPy22BOWVYL3aFi3wB2kVgkuWJdeqltGFcAIHv+JcNVeaMn6e0+5bvzAYs0V6zVEI8neuL8bggV2KRL9wr8jkq+kkreMUHeCc7cSTL5EmLhICiK3dEDWInw1vuHggxKFcmQa5JRE+uExRSxXtYNqw/IIg/oG8AuE4IgjBvzi5eq5eKLJG6iVX8egNkVSlGNjiiKEDwenDt3Dn/5ja/j6tWr9rYYKz9IplIIBAJ2XtCt/IFgyFZ+S8G3egG/wKKjy++oAAcAAb/Pzhu6v/tZcx+YFS4xDLVtEUZFIQw/C7tHSG6o9rB8rljtMY5OswbWzYxaBcK+AewiOX3aXJLxkSd/7IEPPDLzZcCws0OnYZ74TaVJlEsFkyJd8OCzP/v5Hor0crmMeDzRUxSz4n7bY3QtzDBRpPi2UMdBcqiICiRJtvt+3g7Z6ejmBnlL+SVJRkXZNKie528YgUWOS1EudJo15Gotm2YdAMYnhuEi3YaLdBuLqSyWMhIEjjx0fHr4nwDAV76ye5Zm9+cBLARE4H42fmTmn2xNZC2FlSQZyVQKMzPH7DzA6gGqbCzVE8W6bQypZBIBp2if+N0QqFUUu1Nvf6lU3NEAtor1fNMwNDAM1eM9JseGcO77lyD4w9sSXLlagIP2ws/p5VxNDLD+UYTDk8RIYhxvXl/CZOIwodVnjbWSCs7NYCmlEm628hkAv/n007tnafY9TY1orf/82MdmAiOhyNk9+4/A4XCCZd3w+fzw+fwYHR3F3qkp7J2awptvvIFqrQYQBCLhCLLZDGavXt243gej08bq6ipYtxvNpoZatQrWzUHrDGIgMkF04CE68BAkPUAI/jghkGXcSq7DvxHKAABDGlCbLXC8D263G2g3QTodaLU3Q+9qTUS9LiESHoDaNFGcVtsAYRgwCCf2j/AIBrxwUSzOX17AockhCDwHTS6DYji4oBOLayLCAz60DIpNZ4oYSuzFhx5+kNCEAfzmSgAjjorhc1Zx/dYaKjUJotRANBIe4r38c8vJtfVTp045LUrJfgj0HpWDBw8SACC4Rz5nDY53J72mJ9jk///4Jz6JSrmElzbY4QCz1fnw4cN285tFprV1TiBdpoyVzkRHDj8MnTDh1YGhvXdMht8u9IlFg9tDnI026O5t8Hdqm4h4ewdjHppIEABw3uAhPJQAFxwlMoqXUBQNcsNkoI54XQgPRD5vhkG7gyX6njaAU6dOdQAgNjL2PpO6vG4rv5XIppLLPXu/jh67D/HEGL717DN2GJRKJe054HhizGyb3tgkUy4VoCMGzRlE/PMfIoTPHofr+IOEy7PX0DFIxONx1ESpZ9t7d0LLMFTPXICV/IYGQjsu2OhGiir5DCiKBefe3AIzFGRQUQjDQXvhdrOGXC2A8kQxOfMAVKcbhq5ioGMa3M2biwZgDtJHfCQctBe8S71vN6FB96wBnD592kEQhPHA/UePxwP4CUHwoKGqPUPs5vB7b+UXMGeCD09P49wLz+PyxQvmUMxGErx1x5iF+EQmE0Q46CL8PiD6SBTN0AiRLlNGIBhCdMCLiqhAVTW7tcFKbB0kB4ahbEOw5G7jlYBZ7T0/t7bjY3K1gMEASQBmC0Q8MQambXaAzsVMQx8yyljZINOtiArkhrlq1c37jn/0g498cuMAcfYN4D0ue8ZGP2ed/m6G2VDwMfu0P3z4sH1td/PbQ4cTxGd/9udxbfZqT0jU3RQXjycwGk+ARAalbL6TS5rGUPa4MDQdMxLxBOKJMYzHY6iJ0o6hTqlUtPd+WY97hU0y3O7t8baCN1RUFMJQVQ1egUfE64KmtcD5QjZXqNvNGtbtkzP7CQAodRhUqsCeYg0LZclIJZdtkl0zETbZ5obC/PuB3bE/+J7eFD85udc7mth3fKfHBcEcewwEAggEArbyW0WvjAgjEAjgZz73eaykkvjd3/m/zPnfjeutrxMnHzff6Ooq0b68AmfZVGJj3EcMJ2JEvkwTlCeKxHDojnH/nTbCNyQQVhi0zQiqBaysZ+EXWCgtB1FRzALYelk3rKmwdKZofPfly1haWTasU/8RpYSTZAbJVApaPYvF5TX4BdYm15IbKgRe+ODk5F7vbtgffE8agOW6Tzww/eFA0H9f92PWMPtWmhPB64Xg9WJ2dhaiWMfs7CwuXTLpBD/2iU9u5AtJ+1r7eR4PTjz+fmI4oBF0YdVYv5A3OrIBYqlqpJMZm0JR8Ie3KXFFVOAX2J7T3zr1KYqF0ize8QTO1VqgKBaTY0O4cM1UcLebNTrNmr0uNVdrwSvw+H/92r/HZ//5/2j84TeeMx4sfNfQ6rNGcvYlcG4GyXQB08cexlBwg17FzSBTVZ11sbIrEMR7sg7wla98pUMQBLzRoZ+slEu4fOXqN83Ezki0O3h1cs/47SMHjvwfgsfDbSaefiKZTBrdKJE1/xtPJPCxT3wS5154Hn/y//wxTpx8vCdcCvlVAxgjkssLBH0RRnO1hDaaBABjJblipJMvYXljl9fW2oBlBEpXyFMRlR6iLE1TQFEboZDAYz23uRvgsWNjkBsqYuEgGg2FcNBeA4Dd4XlwchgHJ4eRLav49nMvEC+fgzEx7EPE6zJP/Zcv46dPDmExlQXnCyFGayjU0sjmCuW+Abx3k9/OL/7cPwpn00v7X3zpjZn1bP5K9zXf+Q4A4Mtf+JXP/+5P/+Nf+GXB60UymTTOnTtnoz2Wt7Dg0sOHD+OzP/vz+LUz/zvKpQI+9RNP92yXD9FNuBKUIYqzyC8t4EJyxVhN3W4lk2/0fAY7kV9t7fm3qshXZ68DAPaOj9qJs9vjRzRgnvCTY0OwCll7hgW8fHHZsEKZSj5jx/YAMGF+NwBgcXkN50UFNfEtfOixo4iEw8gVy9BdUeRzSXDOprRb9OGerQSn13KPlyvl2wDwiz/3j8KxkT1FK6b9xZ/7R+E/+E9/mv+9P/gvf6CDfuiz//izR62wplv5zZ9NxCiVSiIeT+AL/+Jf4rd+4/+Hl158weYUBYCKWjRSySSuzV7F0nLSqIgEYbQrLpYmoTQ3u0XLleo2A7BOfRvmrORRERVMHz6IxNhET9tFLBy0q76KomEplcF4PIZbadGGQddKKtIbCI/cUHvaIAAg7HMQybRkpFbSeOj4PwHHOuFmOTSJFvK7TA/uuUqwtdxt8fbS9fRa5s/jI0MPJFfW8NWvfT1jXXPh0qwMAP/qX//r/L//97/+exzdieydOnj/9JEjWJifR3cYFI0NQlUU1KpViPU6fD4ftKaGSxffgsPhxMvnXsTVK5fx7W9/G9nMGrI5U4VYGmBZBiRJgWUZsCwDRTWVsloT4fdtFtEIw4CHY6A2W2i1Dbv6Oz4xiU4j16u8Az779up6HrfTVZyYGcH1W+sYj8cguF3IZjKoSBo4N9OzldJ+XlbEUmodsWgYtKuFB4/sxchgAB2tAV1TcXsld+3i7O0/NQyDOHPmTN8A3suSL5YWiqVy9m7G8sabl5+jaZe4b2rfk9NHjiCbWUezqZlbHzdCoOTybWiahgNDJG6tltGUK/jmt76DUrkMmnKBoc1TmaEpNJs7tzWrOkvAMI3A4XDA72HRahs9Sm9JMDiAkdFRe5WqbZQ1Ce2WRmQLNeSqOkbCHFYyVUS8LowNBbFWUjG/bBrhTsoPAOvZEgrlGvZPjqAqd3BgLIiJPcMEz9B46WISs3OLN+eX1v4MwHt+W2S/Hfodyn/43d//8n/5L//xFwHg/RvQpoUW+QNBBIIhHJ6exquzOZRLBQj+MOKjwz0K2/19J/ELhtEdCllMz91i/Xzo8PS2jlNLRFkzAODo3qjJAN1Q7RqAXC3gTowQcsNMjLNF06gcJAee5/DK5RTkmmQspTIYCjKQGvrt3fK59g3gHcijjz5CG4ZBnP3K10vf/fofAADe//73mzSJgseuGJt9Q5uUKInh0LaBlFKpeFeG54DfB5qlDQBYTqW3FccUrY14PI7k8m3cTlchN9RtSmxNoN1KrvWsSqoohLGUkcBTO/QWbdAxrudK0DTFnjXgqTYy+RKWUhlEwmFz1SpBrAC7Y1le3wDegbzyyqtNgiAMp5Nc+rNnXn722WeegeD12k1w8UQCqeQyKuUSRoNO8JRJezIYCSIWDdpwZTA4YH917/TaKqQDRDcqZCXC1nfr9Tu6jPVcCbmqjlxVh9xQIWlOiBUz9pc0JwSOIjg3g8Vl0xgUuWJsPfEB2BXfiqhAkpvwCrxdgMtVdRMGZZ2QqwXU1c6rwO6oBPc3xf8tpC7JufRa5s9lsXLa5/NjfHwcjNsNVVHAsm7zy6mg2mTAOk10pVpvIpPNg6ZccLvd4HkO0dgQdE0DQxow4NiWEzidpJ0PKKoKv08AYZi5AMf7kEpnMT4cgId3IxoOIJPJoqnKkDUHVLkKANgTD0NWO9CaKnS9hbqsoEWw4Fi659TuRoBS6RxyhSqcTgPDUXPWGE6zm7RUEZGI+SA1W8/+7h/95a8bhkE8/vjjfQO41+TUqVPO2dnZbySXbw/dN+md0p0C8rk8BMGDZlPDyvIinIapdLreQqulI5Mvw+FwoNNpweUi0W7ryGQyyBWqiIW8qIrbqQhZGoDRRqvdQbUmgvd4MHPsflSKa2BpEgTlgdZ2QFY70NumwtMuIBoOYHj8EEKCC9mSBMppgHMzCPoFyGoHlLNXZ7sT4XK1jnyxhNBACJHoECiKAk+14ffQyFV1iJU8FvKdXz//5qWLc3Nzu2IeoG8Af0uZm5sz6pKc0zW1uZYt/dSRY8cxOjKCV15+CUanA0Un7FMYAAjKg1w2C5KkwNAU3G43KIqCy0WiUq2CoUg4XeSOyBBJUjY0Oj4aQchLoUWw0NtAtZQH5zGhUoqiQHR0cG4GAkcRPCHCaDexmFyHh3djZIBBvtLYpvzdBiA3VKxkihebilJuG8QlntRuNnSHIjbab3QM/KFYKf7fF26u/+ZffvOvnrXeh93wefZHIn9A+eVf+WffPHPmjKNYazz1+c///DcOT09vS4IBc8cv6+a2Fbh4noNX4KFo7R07OruT4nKliouzi3ZbhNUiLVby9uZIE9lRAcDIbBS3jh8Ywng8SqyXdWM9l7ojIS4AOIzm//Da+ctfnpzc6529frO2UWTe9dL3AD+gWPj32np2/q3zr12NhryVVhv3dxo56HqrJ75uNBQUyjX4fYLtAUhumCA6CrK5/F29AADbCzgcDhhwwO12w+P1o6nKqFUrkCURBuGEKNZQrtbteH9yYhgsCeLSjVXUZQUE5enxAtbfN3tjGYHIyOcuXJqVy+VSEzD5f86cOQPDMIi5uTnnwYMHHadOnSLe67h/3wP8A0iuUPnGb/3uH33jgfuP/vFAMGgUSyVCcFNh2u2Lez3MAVltLYQGAh8OBgeetIbWPUzT0DdumwS3GrDhIbZ6A8sLlCtVJIZD6OgyxMpmi7Q1DC9WZHtKzII605mi0d0ctxUy3ZMYQkOqnp9bSNYsikhgc+Jr43t7t352fQP4e0qMNzpMz9/pmgfvnwGAJ+2Es1RA9zRYMDgA5S6zwTxHQ5KbSKZNNgmrIMYwFAYjQUgbziMaYOyTfSmVQbGQMQR/2GaD3iqdZg1OdtB45ZU/bhIEcc99dn0D+HuQs2fPtgmCsDmGNpLEHm26dvXyS6HQ9vVEDEPB7TEXYVudoFars7fLI1AUiwDF2quRuhsgrEUZ5o6wtP0cr8DDL7AENlrYxEoe/A55wPrqnE17uNuY3/oG8C7K20xIXYonxr4J4CnrjpVU0m43WFpO9iTJdyqSWRVaawYAAArFwgYaxPY8n6WccJCcPVtshl/tnhwgV2vZrQ0bq4/uKQPoV4LfpRAJADS5+FJPWMObynm3ZRk7GYNX4BEaCNneIjQQ6vm5+/pu2sStLRD+DXu5eXvtj9+BAfc9QF9+MLFaBupq51X3lj3BVtL6dhvg/7Yb4gGzb4hhYEOl1ulvbY930F4s37jwra0DQX0P0Jd/kNBIqsv6To+XSsWeTfJ3qgmwlLPnsZ0W5LGU0+43YiknBH8YPNUGT7XBubsS5IyE75x78+pbs8l/fS9/Nn0P8C7KjfnFSz6vpycE4nkzAe5mh9vptGcpJxiGwvThgz0FMMCEPAeG9gIw5xIiPhL7Zk4glUxutExv7hu7na6iUa9A0doolwvz69n8lXsx+e0bwLssh/bv/Tjv4X/hTo/f6fTvJsBVNAWTYyQCwYPQ6llwbgasf9S+1kfKSIxN2NVoHymD5Cji0nzeAIBimW4BNAij7brbutZ+CNSXv3dpd4w1AvjE1vslSbYhy/GxxI6G0W0cVq8/52bs2zFBh4/cTKQFQUBt7TqqOgdR1oyl5SQy5b3QEXfpiLsMYqilaG2UK3UzKbgH8f++B3gXxTBAEMTipYeOH3vWTTk/YcX8kiRjaTkJwGR6SG1soBG8Uy0dcRcAkEi1xNq8q1AsIDQQsk94s4/fPMUVRUNV5+wQyAqLODdjEll5p1re0DDJP3Ky00kuE9WbbVcuNw/BTX+zUAKIewz67Ja+H3xX5LTj3Llzhk/wSA4X+dMs5YQoyfaA/PhYAplMBjVRguCdasnkw6Rj5CAB3zDRqUkOXacIl6OKhx9+H6KxQdSqVayuptBUZRSKFWhNBflSFdVqBflMGrIkQmlqKFfriIYDSOaGHMzwQeLQr32YqMw3jNy1a0RbW/7N+dup38Cv/IoDb77ZN4C+/MOJ1UCWL5YWfILngmUEVgNcp9NCTZRgOPYTTnrU4Rg5SHzg9KeNsZP7kXo5jVrhNvGzT38KM8ePwOi0UVmfx3q2hFarDZJm7aEVAGi3VLhcmx8rQ1NowQ+3E2CcA7j+zPcJKEW0m7f+Tb5YWsCbCQcwd88aQD8HeBfl1KlTzms3Fr4l1hu/yTAUZo7dj/GxzY2RXk9HBwBK8MIRogl1NgWjfAMfffJ9xp5DI9teT9Ha2/aJCf4wBH8Yk2NDdo1h1K8Zq6lVvPbl/wCjfAPN+vw3r91Y+BZgEMDZ9r38mRB9tXz35cDeWMTri2WOH9kD1j9qkWUBAFjvE9DIQSI6Fkd2OYWJQafxmU+PgtPT+KtXF1EuFSBW8ptdnxsGYM0Id8OjVi4AAN+/cBNOp+PbhuH4b9fm5n67/yn0Q6AfTjZw+rTjq1//luTz+suGg/oIw7IYGR0FTbmQyxfQat6Gh1RaheSck3E5jE//+AMEx7bw5pVF0DQNh9OFjkGgWsrD6egg6GVQLBZhdPQe5RcreTRVGdFwAPO3Vq5euXrzI+u5/K/nC4Xz/U+hHwL90MSqCje16ndLpSLIdhWiKGLmvuM2DJpaXSC9no7+ofczCPlVo1IuYT2fIwCzjTriI2268qVUBqqqbdshPBgJ4viBIcgNFfly4z82W/rlePy0E7/yK/3PvG8AP3wvsHhr/aZYb/zm7XQVAGDUV3Do8LTJ9znMGYlRlwsw6Rdnr17FYDhiWERY3XyeOy3VAMw6Qbpk0qRwbtoBAMePzwG/+7ud/ifQzwF+JGT/1OSMz+u5YLE981QblCcKsl3F4MSMfV0quWyvW7WYnwHg+mLavu0XWDsEsuJ+8/HOxWpN/oUb84uX+u943wB+ZMTqvzl8cN9fxUdHn+xGcwLBkL1h0mprSN4yp9St4RdzjHJTtoZAitb6rdSK2eZ8L3d7vp30K8E/JPnSlwgCgGF0Ov+hUa88yfMcAsEQyqXCRl4A3Lx2CW6P31Z8S7LFGqIDXvsx0wI0ZIs1eAX3xXK5+Mfzt9K/03+X+yjQj6ycOwe7OBaJRo+5XORUu61DkmR4/FFo9SyaHbOLc+seYYam4OEYGB0dRkeH0pBRqNS/3el0furS1bn/g6aY5pGjR6srK6vt/jvd9wA/8lKr1b9EAJ+wwiBzYD6KUY952zIAa19YQ2s/u7JW+EM3zzkbktwuV6qr3WGOE670K6+82uy/s/0c4D0jk3sG9w0Ewv8lGAwfs+4b3Vi5upJK2kMzpVIRqZX0TD+u74dAu0rK5XoxvZb9A4qiy+229hG32412W0duPYlyVTS3yXdaKJcK13mPv+j1kiJHeYwnP/JhbbfQFPYNoC/IFwrnPTz/TKfTHqzValMc70M4HEKxVPq2KJU+uXB77dfCA/6w0WkdW1pZO9dX/r7sKrEYJABgMBo+cvyBmac+9sGHv7h/anKm/+70pS996cu95hG6vUJf+tKXvvSlL33pS1/68neU/z9r56hU8eL3NwAAAABJRU5ErkJggg==\"/>",
    gloves: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    boots: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>",
    trousers: "<image x=\"0\" y=\"0\" width=\"128\" height=\"128\" preserveAspectRatio=\"xMidYMid meet\" href=\"data:image/png;base64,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\"/>"
  };

  function armorArt(kind, key) {
    if (!ARMOR_ART[kind]) return "";
    var pre = String(key).replace(/[^a-z0-9]/gi, "-");
    return '<svg viewBox="0 0 128 128" aria-hidden="true">' +
      (ARMOR_DEFS + ARMOR_ART[kind]).replace(/%I%/g, pre) + "</svg>";
  }

  function art(key) {
    var m = /^a_([a-z]+)_[a-z]+$/.exec(key);
    if (m && ARMOR_ART[m[1]]) return armorArt(m[1], key);
    var w = /^w_([a-z]+)_([a-z]+)$/.exec(key);
    if (w && ICON_WEAPON[w[1]]) return weaponArt(w[1], w[2]);
    return "";
  }

  function tierOf(id) {
    var list = (api() && api().tiers) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, name: id, color: "#8b8b8b", pct: 0 };
  }
  function gearDef(key) { var g = api(); return g && g.gear ? g.gear[key] : null; }
  function slotOf(g) { return g.kind; }
  function pips(tierId) {
    var tiers = (api() && api().tiers) || [], n = 0, i, html = "";
    for (i = 0; i < tiers.length; i++) if (tiers[i].id === tierId) n = i + 1;
    for (i = 0; i < tiers.length; i++) html += '<i class="rift-pip' + (i < n ? " is-lit" : "") + '"></i>';
    return '<div class="rift-pips">' + html + "</div>";
  }
  function owned(key) {
    var g = merc().gear || [], n = 0;
    for (var i = 0; i < g.length; i++) if (g[i].key === key) n++;
    return n;
  }
  function wornSlots() {
    var eq = merc().equipped || {}, kinds = (api() && api().armorKinds) || [], n = 0;
    for (var i = 0; i < kinds.length; i++) if (eq[kinds[i].id]) n++;
    return n;
  }
  // Three lanes, worn together: a long gun, a short gun and a blade.
  function wornWeapons() {
    var eq = merc().equipped || {}, kinds = (api() && api().kinds) || [], n = 0;
    for (var i = 0; i < kinds.length; i++) if (eq[kinds[i].id]) n++;
    return n;
  }
  function summary() {
    var m = merc(), a = api();
    var html = '<div class="rift-sum">' +
      '<div><span class="eyebrow">Mercenary Coins</span><strong>' + (m.coins || 0) + "</strong></div>" +
      '<div><span class="eyebrow">Manifests exchanged</span><strong>' + (m.sets || 0) + "</strong></div>" +
      '<div><span class="eyebrow">Commissions per design</span><strong>' + (a ? a.cap() : 0) + "</strong></div>" +
      '<div><span class="eyebrow">Pieces held</span><strong>' + (m.gear || []).length + "</strong></div>" +
      '<div><span class="eyebrow">Weapon lanes</span><strong>' + wornWeapons() + "/3</strong></div>" +
      '<div><span class="eyebrow">Armour slots</span><strong>' + wornSlots() + "/6</strong></div>" +
    "</div>";
    var armour = a && a.armour ? a.armour() : 0;
    if (armour > 0) {
      // The cut comes off the published fight API: this page runs in its own
      // closure and cannot read the game's own armourShare().
      var cut = window.__rift && window.__rift.fight && window.__rift.fight.armour
        ? window.__rift.fight.armour() : 0;
      html += '<p class="note rift-equipped">Equipped: ' + armour + " armour rating \u00b7 " +
        cut + "% off every hit</p>";
    }
    return html;
  }

  function manifestRows() {
    var a = api(), rows = [], have = 0;
    var list = (a && a.manifest) || [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i], n = a.have(it.id);
      if (n > 0) have++;
      var d = a.dest(it.id);
      rows.push('<div class="rift-man' + (n > 0 ? " is-have" : "") + '">' +
        '<div class="rift-man-main"><span class="rift-man-name">' + esc(it.name) + "</span>" +
        '<span class="rift-man-src">' + esc(it.dest) + " \u00b7 " + money(it.abroad) + " abroad</span></div>" +
        '<div class="rift-man-side"><span class="tag' + (n > 0 ? "" : " is-empty") + '">' +
          (n > 0 ? "ready" : "missing") + "</span>" +
          '<span class="rift-stock">' + d.have + " in stock" + (d.have > 0 ? "" : " \u00b7 " + clock(d.nextMs)) + "</span>" +
        "</div></div>");
    }
    return { html: rows.join(""), have: have, total: list.length };
  }

  function exchangeTab() {
    var mf = manifestRows();
    var ready = mf.have >= mf.total && mf.total > 0;
    var a = api();
    return '<section class="panel"><header class="panel-head"><div>' +
        '<h2 class="panel-title">Manifest desk</h2>' +
        '<p class="panel-sub">One of every foreign item, all ' + mf.total + ", becomes " + (a ? a.setCoins : 0) + " Mercenary Coins.</p></div></header>" +
      '<div class="panel-body">' +
        '<p class="note">The desk takes the goods and destroys them. There is no cash here. A manifest is a world tour: fifteen items, six countries, one long flight each. ' +
        'You have <strong>' + mf.have + " of " + mf.total + "</strong>.</p>" +
        '<div class="rift-manifest">' + mf.html + "</div>" +
        '<div class="rift-actions">' +
          '<button type="button" class="btn btn-gold" data-act="exchangeSet"' + (ready ? "" : " disabled") + '>Exchange a manifest \u2192</button>' +
          '<span class="note">' + (ready ? "All fifteen are in the locker." : "Missing " + (mf.total - mf.have) + ".") + "</span>" +
        "</div>" +
        '<p class="note rift-foot">Stock abroad is finite and refills on a clock, so a route is a rotation, not a treadmill. ' +
        'Sell what you do not need on the player market: that is where a trip actually pays, because a buyer pays your asking price. ' +
        'The counter pays half and always will.</p>' +
      "</div></section>";
  }

  function pieceRow(p) {
    var g = gearDef(p.key);
    if (!g) return "";
    var tier = tierOf(g.tier);
    var a = api();
    var eq = merc().equipped || {};
    var on = eq[slotOf(g)] === p.serial;
    var stats = g.slot === "armor"
      ? (g.armor || 0) + " armour"
      : g.accuracy + " accuracy \u00b7 " + g.damage + " damage";
    return '<div class="row rift-piece" style="--gc:' + tier.color + '">' +
      '<div class="rift-art is-sm">' + art(p.key) + "</div>" +
      '<div class="row-main"><div class="rift-gname">' + esc(g.name) + '<span class="rift-dot" style="background:' + tier.color + '"></span></div>' +
        '<div class="row-sub">' + esc(tier.name) + (g.slot === "armor" ? " \u00b7 " + esc(kindLabel(g.kind)) : "") + " \u00b7 " + stats + "</div>" +
        '<div class="row-meta">Service ' + (p.service || 0) + " wins \u00b7 trade-in " + a.refund(p.serial) + " coins" + (on ? " \u00b7 equipped" : "") + "</div>" +
      "</div>" +
      '<div class="row-side">' +
        '<button type="button" class="btn" data-equip="' + p.serial + '">' + (on ? "Stow" : "Equip") + "</button>" +
        '<button type="button" class="btn btn-ghost" data-sell="' + p.serial + '">Trade in</button>' +
      "</div></div>";
  }

  function ownedBlock(armorOnly) {
    var gear = merc().gear || [], rows = [];
    for (var i = 0; i < gear.length; i++) {
      var g = gearDef(gear[i].key);
      if (!g) continue;
      if (armorOnly ? g.slot !== "armor" : g.slot !== "weapon") continue;
      rows.push(pieceRow(gear[i]));
    }
    if (!rows.length) return "";
    return '<div class="rift-owned"><h3 class="rift-h3">Your pieces</h3><div class="rows">' + rows.join("") + "</div></div>";
  }

  function kindLabel(kind) {
    var list = (api() && api().armorKinds) || [], i;
    for (i = 0; i < list.length; i++) if (list[i].id === kind) return list[i].name;
    return kind;
  }

  function gearCard(key) {
    var g = gearDef(key);
    if (!g) return "";
    var tier = tierOf(g.tier), a = api();
    var made = a.made(key), cap = a.cap(), cost = a.cost(key);
    var have = merc().coins || 0;
    var closed = made >= cap;
    var stats = g.slot === "armor"
      ? (g.armor || 0) + " armour"
      : g.accuracy + " accuracy \u00b7 " + g.damage + " damage";
    var n = owned(key);
    return '<div class="rift-card' + (closed ? " is-closed" : "") + '" style="--gc:' + tier.color + '">' +
      '<div class="rift-art">' + art(key) + "</div>" +
      '<div class="rift-gname">' + esc(g.name) + '<span class="rift-dot" style="background:' + tier.color + '"></span></div>' +
      '<div class="rift-gtier" style="color:' + tier.color + '">' + esc(tier.name) + " \u00b7 " + esc(g.slot === "armor" ? kindLabel(g.kind) : g.kind) + "</div>" +
      (g.slot === "armor" ? pips(g.tier) : "") +
      '<div class="rift-gstats">' + stats + "</div>" +
      '<div class="rift-gmeta">' + (closed ? "Commission closed" : cost + " coins") +
        " \u00b7 " + made + "/" + cap + " made" + (n ? " \u00b7 " + n + " held" : "") + "</div>" +
      '<button type="button" class="btn btn-gold' + (!closed && have < cost ? " is-short" : "") + '" data-buy="' + key + '"' +
        (closed || have < cost ? " disabled" : "") + ">" +
        (closed ? "Closed" : "Commission") + "</button>" +
    "</div>";
  }

  function weaponsTab() {
    var kinds = (api() && api().kinds) || [];
    var tiers = (api() && api().tiers) || [];
    var tabs = "", cards = "", i;
    for (i = 0; i < kinds.length; i++) {
      tabs += '<button type="button" class="btn rift-slot' + (slot === kinds[i].id ? " is-on" : "") +
        '" data-slot="' + kinds[i].id + '">' + esc(kinds[i].name) + "</button>";
    }
    for (i = 0; i < tiers.length; i++) cards += gearCard("w_" + slot + "_" + tiers[i].id);
    return '<section class="panel"><header class="panel-head"><div>' +
        '<h2 class="panel-title">Weapons</h2>' +
        '<p class="panel-sub">Strength and speed, by tier. Five tiers, three lanes, all worn at once.</p></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-slots">' + tabs + "</div>" +
        ownedBlock(false) +
        '<div class="rift-grid">' + cards + "</div>" +
        '<p class="note rift-foot">Green is the entry piece and red the best a lane ever gets: 350 accuracy and 4 damage at the bottom, 1,300 and 24 at the top, against a trained body that keeps growing. ' +
        'Each design opens four commissions, plus one per four manifests exchanged, and every piece costs 10% more than the last of its design, so first come, first paid.</p>' +
      "</div></section>";
  }

  function armoryTab() {
    var kinds = (api() && api().armorKinds) || [];
    var tiers = (api() && api().tiers) || [];
    var tabs = "", cards = "", i;
    for (i = 0; i < kinds.length; i++) {
      var worn = (merc().equipped || {})[kinds[i].id];
      tabs += '<button type="button" class="btn rift-slot' + (aslot === kinds[i].id ? " is-on" : "") + '" data-aslot="' +
        kinds[i].id + '">' + esc(kinds[i].name) + (worn ? '<span class="rift-worn">\u25cf</span>' : "") + "</button>";
    }
    for (i = 0; i < tiers.length; i++) cards += gearCard("a_" + aslot + "_" + tiers[i].id);
    return '<section class="panel"><header class="panel-head"><div>' +
        '<h2 class="panel-title">Armory</h2>' +
        '<p class="panel-sub">Armour rating, by tier. Six slots, five tiers each.</p></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-slots">' + tabs + "</div>" +
        ownedBlock(true) +
        '<div class="rift-grid">' + cards + "</div>" +
        '<p class="note rift-foot">One piece per slot, six slots, and the six weights add up to one whole tier: a full red suit is 60 armour, 60% off every hit that lands, ' +
        'the same as a single plate used to give, but it takes six commissions to get there. The coat carries a quarter of the tier, the chest a quarter, the helmet and trousers a sixth each, and the gloves and boots a tenth each. Every piece is drawn as the thing itself on a bare canvas, and the glow sits on the silhouette.</p>' +
        '<p class="note rift-foot">Gear never sells for cash. Trading a piece back returns coins, 70% of what it cost, rising to 120% for a piece that has won 300 fights in your hands.</p>' +
      "</div></section>";
  }

  function paint() {
    var host = document.getElementById("rift-armory-list");
    if (!host) return;
    var head = document.getElementById("rift-armory-sum");
    var tabsEl = document.getElementById("rift-armory-tabs");
    if (head) head.innerHTML = summary();
    if (tabsEl) {
      tabsEl.innerHTML =
        '<button type="button" class="btn' + (tab === "exchange" ? " is-on" : "") + '" data-tab="exchange">Exchange</button>' +
        '<button type="button" class="btn' + (tab === "weapons" ? " is-on" : "") + '" data-tab="weapons">Weapons</button>' +
        '<button type="button" class="btn' + (tab === "armory" ? " is-on" : "") + '" data-tab="armory">Armory</button>';
    }
    host.innerHTML = tab === "weapons" ? weaponsTab() : tab === "armory" ? armoryTab() : exchangeTab();
  }

  function msg(text, bad) {
    var box = document.getElementById("rift-armory-msg");
    if (!box) return;
    box.textContent = text || "";
    box.className = "rift-msg" + (bad ? " is-bad" : "");
    box.style.display = text ? "block" : "none";
  }

  function run(action, payload) {
    var body = { action: action };
    for (var k in payload) if (payload[k] !== undefined && payload[k] !== null && payload[k] !== "") body[k] = payload[k];
    msg("Working\u2026", false);
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.error) { msg(res.error, true); return; }
      paint();
      msg(action === "exchangeSet" ? "Manifest exchanged." : action === "buyGear" ? "Commissioned." :
        action === "sellGear" ? "Traded in." : "Done.", false);
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () { msg("That did not go through.", true); });
  }
  function mount() {
    if (mounted || !document.body) return;
    mounted = true;

    var style = document.createElement("style");
    style.id = "rift-armory-style";
    style.textContent = [
      "#rift-armory{display:block;}",
      "#rift-armory .rift-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;}",
      "#rift-armory .rift-tabs .btn{flex:1;min-width:92px;}",
      "#rift-armory .btn.is-on{background:linear-gradient(180deg,rgba(255,107,44,.9),rgba(214,78,22,.9));border-color:#ff8a4d;color:#fff;}",
      "#rift-armory .rift-sum{display:flex;gap:16px;flex-wrap:wrap;padding:10px 12px;margin-bottom:12px;",
      "  border:1px solid rgba(255,196,71,.32);border-radius:10px;background:rgba(255,196,71,.07);}",
      "#rift-armory .rift-sum strong{display:block;font-family:'Barlow Condensed',sans-serif;font-size:20px;color:#ffe0a3;}",
      "#rift-armory .eyebrow{display:block;font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:#b9a98f;}",
      "#rift-armory .rift-msg{display:none;margin:0 0 10px;padding:8px 10px;border-radius:8px;font-size:12.5px;",
      "  background:rgba(120,200,140,.12);border:1px solid rgba(120,200,140,.35);color:#cfe9d6;}",
      "#rift-armory .rift-msg.is-bad{background:rgba(220,90,90,.12);border-color:rgba(220,90,90,.4);color:#f0c9c9;}",
      "#rift-armory .rift-manifest{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0 14px;}",
      "#rift-armory .rift-man{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 10px;",
      "  border-radius:8px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);}",
      "#rift-armory .rift-man.is-have{border-color:rgba(122,214,142,.4);background:rgba(122,214,142,.08);}",
      "#rift-armory .rift-man-main{min-width:0;}",
      "#rift-armory .rift-man-name{display:block;font-weight:600;font-size:13.5px;}",
      "#rift-armory .rift-man-src{display:block;font-size:11.5px;color:#a9a29a;}",
      "#rift-armory .rift-man-side{display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:0 0 auto;}",
      "#rift-armory .rift-stock{font-size:11px;color:#b9a98f;}",
      "#rift-armory .tag.is-empty{opacity:.55;}",
      "#rift-armory .rift-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}",
      "#rift-armory .rift-slots{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;}",
      "#rift-armory .rift-slot{flex:1;min-width:90px;position:relative;}",
      "#rift-armory .rift-worn{position:absolute;top:-4px;right:-4px;font-size:9px;color:#ffce85;}",
      "#rift-armory .rift-pips{display:flex;gap:3px;}",
      "#rift-armory .rift-pip{width:9px;height:4px;border-radius:2px;background:rgba(255,255,255,.14);}",
      "#rift-armory .rift-pip.is-lit{background:var(--gc);box-shadow:0 0 6px var(--gc);}",
      "#rift-armory .rift-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:10px;margin-top:12px;}",
      "#rift-armory .rift-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px;border-radius:12px;",
      "  border:1px solid rgba(255,255,255,.1);background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015));",
      "  box-shadow:inset 0 0 0 1px rgba(0,0,0,.35),0 6px 18px rgba(0,0,0,.35);}",
      "#rift-armory .rift-card.is-closed{opacity:.55;}",
      "#rift-armory .rift-art{display:flex;align-items:center;justify-content:center;height:96px;border-radius:10px;",
      "  color:var(--gc,#ccc);background:none;border:0;box-shadow:none;}",
      "#rift-armory .rift-art svg{width:84px;height:84px;overflow:visible;",
      "  filter:drop-shadow(0 0 1.5px var(--gc)) drop-shadow(0 0 7px var(--gc));}",
      "#rift-armory .rift-art.is-sm{width:52px;height:52px;flex:0 0 auto;}",
      "#rift-armory .rift-art.is-sm svg{width:42px;height:42px;}",
      "#rift-armory .rift-gname{font-family:'Barlow Condensed',sans-serif;font-size:15.5px;font-weight:700;letter-spacing:.01em;display:flex;align-items:center;gap:6px;}",
      "#rift-armory .rift-dot{width:8px;height:8px;border-radius:50%;box-shadow:0 0 8px var(--gc);flex:0 0 auto;}",
      "#rift-armory .rift-gtier{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;}",
      "#rift-armory .rift-gstats{font-size:12px;color:#d9d3c8;}",
      "#rift-armory .rift-gmeta{font-size:11px;color:#a9a29a;}",
      "#rift-armory .rift-card .btn{margin-top:2px;width:100%;}",
      "#rift-armory .btn.is-short{opacity:.6;}",
      "#rift-armory .rift-owned{margin:4px 0 6px;}",
      "#rift-armory .rift-h3{margin:6px 0;font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:#ffce85;}",
      "#rift-armory .rift-piece{padding:8px 0;}",
      "#rift-armory .rift-piece .rift-gname{font-size:14px;}",
      "#rift-armory .rift-foot{margin-top:12px;}",
      "#rift-armory .rift-equipped{margin:0 0 10px;color:#ffe0a3;}",
      "@media(max-width:620px){",
      "  #rift-armory .rift-grid{grid-template-columns:repeat(auto-fill,minmax(142px,1fr));}",
      "}"
    ].join("\n");
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "rift-armory";
    panel.innerHTML = '<section class="panel">' +
      '<header class="panel-head"><div><h2 class="panel-title">Mercenary Exchange</h2>' +
      '<p class="panel-sub">Import manifests in, coins out, and the only gear cash cannot buy.</p></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-msg" id="rift-armory-msg"></div>' +
        '<div id="rift-armory-sum"></div>' +
        '<div class="rift-tabs" id="rift-armory-tabs"></div>' +
        '<div id="rift-armory-list"></div>' +
      "</div></section>";

    function syncMount() {
      var host = document.getElementById("rift-armory-page");
      if (!host) return;
      if (panel.parentNode !== host) { host.appendChild(panel); paint(); }
    }
    syncMount();
    setInterval(syncMount, 300);
    if (window.MutationObserver) {
      new window.MutationObserver(syncMount).observe(document.body, { childList: true, subtree: true });
    }

    panel.addEventListener("click", function (e) {
      var t = e.target;
      var tabBtn = t.closest && t.closest("[data-tab]");
      if (tabBtn) { tab = tabBtn.getAttribute("data-tab"); paint(); return; }
      var slotBtn = t.closest && t.closest("[data-slot]");
      if (slotBtn) { slot = slotBtn.getAttribute("data-slot"); paint(); return; }
      var aslotBtn = t.closest && t.closest("[data-aslot]");
      if (aslotBtn) { aslot = aslotBtn.getAttribute("data-aslot"); paint(); return; }
      var buy = t.closest && t.closest("[data-buy]");
      if (buy) { e.preventDefault(); run("buyGear", { key: buy.getAttribute("data-buy") }); return; }
      var equip = t.closest && t.closest("[data-equip]");
      if (equip) { e.preventDefault(); run("equipGear", { serial: equip.getAttribute("data-equip") }); return; }
      var sell = t.closest && t.closest("[data-sell]");
      if (sell) { e.preventDefault(); run("sellGear", { serial: sell.getAttribute("data-sell") }); return; }
      var act = t.closest && t.closest("[data-act]");
      if (act) { e.preventDefault(); run(act.getAttribute("data-act"), {}); return; }
    });

    // the manifest's stock counts tick while the page is open
    setInterval(function () {
      if (!panel || !panel.isConnected || tab !== "exchange") return;
      paint();
    }, 30000);

    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();

/* === Solo attack ===
   Find Targets used to resolve a fight the moment you pressed Attack: the page
   flashed and a verdict appeared, with no sight of who you were hitting. This
   puts the attack screen in between - the two fighters side by side, what each
   is carrying, the odds, and the fight itself written into an Action/Time
   table - and only spends the energy when you press Solo attack.

   It hangs off a click, not the fetch layer: the app treats any 200 from
   /api/action as a resolved fight and would open its own Victory box behind
   ours. A capture-phase listener on the row stops that handler and opens this
   one instead, so a fight is still fought exactly once, by the button here. */
(function () {
  var backdrop = null, shell = null, rivalId = null, preview = null, running = false, timer = null;
  // The fight on the screen: "ready" before it starts, "live" while the player
  // is choosing swings, "over" once one of them is on the floor.
  var phase = "ready", live = null, startedAt = 0, openedId = "";

  function el(sel, scope) { return (scope || document).querySelector(sel); }
  function state() { return (window.__rift && window.__rift.state) || null; }
  function fightApi() { return window.__rift && window.__rift.fight; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function num(n) { return Math.round(n || 0).toLocaleString("en-US"); }
  function width(v) { return Math.max(0, Math.min(100, Math.round(v * 100))) + "%"; }

  function css() {
    if (el("#rift-fight-style")) return;
    var s = document.createElement("style");
    s.id = "rift-fight-style";
    s.textContent = [
      // The fight is a page of its own, not a card floating over the street:
      // it takes the whole screen, scrolls on its own, and the only way out is
      // the back arrow or the call button.
      ".rf-backdrop{position:fixed;top:0;right:0;bottom:0;left:0;z-index:130;overflow:auto;",
      "  background:#0b0d12;color:#e8e6e1;-webkit-overflow-scrolling:touch;}",
      // The loadout screen wears the hunter himself: the picture at 40% behind
      // everything, under a scrim dark enough that the two cards still read.
      ".rf-backdrop::before{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:0;",
      "  pointer-events:none;background:url(/assets/pvp-bg.webp) center top / cover no-repeat;opacity:.4;}",
      ".rf-backdrop::after{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:0;",
      "  pointer-events:none;background:linear-gradient(180deg,rgba(11,13,18,.4),rgba(11,13,18,.72) 70%,#0b0d12);}",
      ".rf-shell{position:relative;z-index:1;width:100%;max-width:820px;margin:0 auto;min-height:100%;}",
      ".rf-shell [hidden]{display:none !important;}",
      // ---- bar -------------------------------------------------------------
      ".rf-head{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:6px;padding:6px 8px;",
      "  background:linear-gradient(100deg,rgba(255,107,44,.34) 0%,rgba(21,24,31,.97) 58%);",
      "  border-bottom:1px solid rgba(255,107,44,.45);box-shadow:inset 3px 0 0 var(--accent,#ff6b2c);}",
      ".rf-title{min-width:0;flex:1 1 auto;}",
      ".rf-eyebrow{display:block;font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;color:#cfc4b8;",
      "  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".rf-title h2{margin:0;font-family:'Barlow Condensed',sans-serif;font-size:16px;letter-spacing:.04em;",
      "  text-transform:uppercase;color:var(--accent-2,#ffb347);line-height:1.05;",
      "  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-grow{flex:1 1 auto;}",
      ".rf-mid{display:flex;align-items:center;gap:6px;}",
      ".rf-vs{font-family:'Barlow Condensed',sans-serif;font-size:13px;letter-spacing:.14em;color:#7f8592;}",
      ".rf-odds{text-align:center;line-height:1;}",
      ".rf-odds b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:16px;line-height:1;color:#ffb347;",
      "  white-space:nowrap;}",
      ".rf-odds span{font-size:7.5px;letter-spacing:.12em;text-transform:uppercase;color:#8b8f9a;white-space:nowrap;}",
      ".rf-smoke{padding:2px 6px;border-radius:5px;background:rgba(200,210,225,.14);text-align:center;}",
      ".rf-smoke b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:13px;line-height:1;color:#e9eef6;}",
      ".rf-smoke span{font-size:7.5px;letter-spacing:.12em;text-transform:uppercase;color:#9aa3b2;}",
      ".rf-clock{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;}",
      ".rf-clock span{font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:#cfc4b8;}",
      ".rf-clock b{font-family:'Barlow Condensed',sans-serif;font-size:18px;color:#ffd9a1;letter-spacing:.04em;}",
      ".rf-turns{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;margin-right:10px;",
      "  flex:0 0 auto;}",
      ".rf-turns span{font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;color:#cfc4b8;}",
      ".rf-turns b{font-family:'Barlow Condensed',sans-serif;font-size:16px;color:#ffb397;letter-spacing:.04em;",
      "  white-space:nowrap;}",
      ".rf-turns.is-low b{color:#ff5a4d;}",
      ".rf-clock.is-low b{color:#ff5a4d;}",
      ".rf-cost{display:flex;flex-direction:column;align-items:flex-end;line-height:1.05;flex:0 0 auto;}",
      ".rf-cost span{font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:#cfc4b8;}",
      ".rf-cost b{font-family:'Barlow Condensed',sans-serif;font-size:16px;color:#ffd9a1;white-space:nowrap;}",
      ".rf-x{width:30px;height:30px;flex:0 0 auto;border-radius:8px;background:rgba(0,0,0,.3);",
      "  border:1px solid rgba(255,255,255,.18);color:#ffd9a1;font-size:15px;line-height:1;}",
      ".rf-x:hover{background:rgba(255,255,255,.1);}",
      // ---- two halves ------------------------------------------------------
      ".rf-duel{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;}",
      ".rf-side{display:flex;flex-direction:column;min-width:0;background:#11141a;",
      "  border:1px solid #262a34;border-radius:9px;overflow:hidden;}",
      ".rf-side.is-me{border-color:rgba(63,168,103,.5);}",
      ".rf-side.is-them{border-color:rgba(214,68,58,.6);}",
      // the header of each half: who, how strong, how much life is left
      ".rf-namebar{display:grid;gap:2px 6px;padding:5px 7px 6px;",
      "  grid-template-columns:auto minmax(0,1fr) auto;",
      "  grid-template-areas:'tag name lv' 'life life life' 'bs bs bs';",
      "  background:linear-gradient(100deg,rgba(52,148,92,.6),rgba(52,148,92,.12));}",
      ".rf-side.is-them .rf-namebar{background:linear-gradient(100deg,rgba(178,52,42,.62),rgba(178,52,42,.12));}",
      ".rf-tag{grid-area:tag;align-self:center;padding:1px 5px;border-radius:3px;background:rgba(0,0,0,.36);",
      "  font-size:8px;letter-spacing:.14em;text-transform:uppercase;color:#d8ffe6;}",
      ".rf-side.is-them .rf-tag{color:#ffd3cb;}",
      ".rf-namebar strong{grid-area:name;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;",
      "  font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.03em;color:#fff;}",
      ".rf-namebar em{grid-area:lv;font-style:normal;font-size:9px;color:#e3d8c9;white-space:nowrap;}",
      ".rf-bstats{grid-area:bs;font-size:9px;letter-spacing:.03em;color:#cfc4b8;white-space:nowrap;}",
      ".rf-bstats b{font-family:'Barlow Condensed',sans-serif;font-size:12px;letter-spacing:.04em;color:#fff;}",
      ".rf-side.is-them .rf-bstats{color:#f0c6be;}",
      // life: the bar under the numbers, exactly as the reference splits them
      ".rf-vitals{display:flex;align-items:center;gap:6px;font-size:10px;color:#c9ced9;}",
      ".rf-vitals b{font-family:'Barlow Condensed',sans-serif;font-size:12px;color:#fff;letter-spacing:.03em;}",
      ".rf-namebar .rf-vitals{grid-area:life;flex-direction:column;align-items:stretch;gap:2px;}",
      // The track is the chip bar's own box: the chip is absolutely placed, and
      // without this it anchors to the page instead, painting a bar the height of
      // the whole fight screen over everything.
      ".rf-track{position:relative;display:block;width:100%;height:7px;border-radius:4px;",
      "  background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);overflow:hidden;}",
      ".rf-fill{position:relative;display:block;height:100%;border-radius:4px;",
      "  background:linear-gradient(90deg,#3fa867,#8fd6a4);transition:width .35s ease;}",
      // The chip bar: the life you just lost is shown in red behind the bar and
      // drains a beat later, so a hit reads before the number does.
      ".rf-chip{position:absolute;left:0;top:0;height:100%;border-radius:4px;",
      "  background:linear-gradient(90deg,#ff5a4d,#ffb397);transition:width .45s .1s ease;opacity:.85;}",
      ".rf-side.is-them .rf-fill{background:linear-gradient(90deg,#c2503f,#e8895e);}",
      ".rf-namebar .rf-vitals b{align-self:flex-end;font-size:11px;}",
      ".rf-banner{padding:3px 7px;font-size:10px;color:#ffd9a1;background:rgba(255,107,44,.16);",
      "  border-bottom:1px solid rgba(255,107,44,.3);}",
      ".rf-side.is-them .rf-banner{color:#ffd9d1;border-color:rgba(214,68,58,.45);background:rgba(214,68,58,.16);}",
      // ---- body: the four lanes stacked full width, the armour under them ---
      ".rf-body{display:grid;grid-template-columns:1fr;gap:5px;padding:5px;flex:1 1 auto;min-height:0;}",
      // energy line 18, the four lanes take the rest, the armour count 20, the
      // six armour boxes under it as tall as they need to be.
      ".rf-body:has(> .rf-gear){grid-template-rows:18px minmax(0,1fr) 20px auto;}",
      ".rf-body .rf-vitals{padding:0 1px;height:18px;line-height:18px;}",
      // The line over the boxes: the word, the suit the fighter walked in with
      // and the rating that suit is worth.
      ".rf-armour{display:flex;align-items:baseline;gap:6px;padding:0 1px;min-width:0;",
      "  font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;color:#9aa3b2;}",
      ".rf-armour i{min-width:0;font-style:normal;letter-spacing:.02em;text-transform:none;",
      "  font-size:10px;color:#e6e2da;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-armour em{margin-left:auto;flex:0 0 auto;font-style:normal;",
      "  font-family:'Barlow Condensed',sans-serif;font-size:11px;letter-spacing:.04em;color:#8fd6a4;}",
      ".rf-side.is-them .rf-armour em{color:#f0998a;}",
      // lanes: the label plate on top, the thing drawn large, the numbers under
      // Four lanes, four boxes of one size: the rows share the column, so a
      // tall picture or an extra line cannot make one box taller than its twins.
      ".rf-gear{display:grid;grid-template-rows:repeat(4,minmax(0,1fr));gap:5px;min-width:0;}",
      ".rf-gearbox{position:relative;display:grid;grid-template-columns:1fr;",
      "  grid-template-rows:10px auto 1fr auto;gap:1px;padding:2px 4px 4px;background:#141922;",
      "  border:1px solid #262c36;border-radius:5px;min-width:0;overflow:hidden;}",
      // two studs either side of the band, exactly where the reference has them
      ".rf-gearbox::before{content:'';display:block;height:10px;",
      "  background:radial-gradient(circle at 4px 50%,#59616f 2px,transparent 2.6px),",
      "    radial-gradient(circle at 12px 50%,#59616f 2px,transparent 2.6px),",
      "    radial-gradient(circle at calc(100% - 4px) 50%,#59616f 2px,transparent 2.6px),",
      "    radial-gradient(circle at calc(100% - 12px) 50%,#59616f 2px,transparent 2.6px);",
      "  background-repeat:no-repeat;}",
      ".rf-gearbox-label{justify-self:center;padding:1px 9px;border-radius:0 0 7px 7px;",
      "  background:#2b313b;box-shadow:0 1px 2px rgba(0,0,0,.5);",
      "  font-size:7.5px;letter-spacing:.09em;text-transform:uppercase;color:#c9ced9;white-space:nowrap;}",
      ".rf-gearbox-art{display:flex;align-items:center;justify-content:center;min-height:0;",
      "  padding:2px 0;overflow:hidden;}",
      ".rf-gearbox-art svg,.rf-gearbox-art img{width:100%;height:100%;max-height:52px;max-width:96%;",
      "  object-fit:contain;display:block;}",
      ".rf-gearbox-foot{display:flex;align-items:baseline;gap:4px;min-width:0;}",
      ".rf-gearbox-name{min-width:0;font-size:10px;color:#e6e2da;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-gearbox-note{margin-left:auto;flex:0 0 auto;font-family:'Barlow Condensed',sans-serif;",
      "  font-size:9.5px;color:#8fd6a4;}",
      ".rf-side.is-them .rf-gearbox-note{color:#f0998a;}",
      ".rf-gearbox-with{font-size:8px;letter-spacing:.02em;color:#9aa3b2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".rf-gearbox.is-gear{box-shadow:inset 0 0 0 1px var(--gc,rgba(255,255,255,.22));}",
      ".rf-gearbox.is-gear .rf-gearbox-art{filter:drop-shadow(0 0 7px var(--gc,rgba(255,255,255,.25)));}",
      ".rf-gearbox.is-gear .rf-gearbox-label{color:var(--gc,#e6e2da);}",
      ".rf-gearbox.is-empty{opacity:.44;}",
      ".rf-gearbox.is-empty .rf-gearbox-with{display:none;}",
      ".rf-gearbox.is-hand{border-color:rgba(255,107,44,.6);box-shadow:inset 0 0 0 1px rgba(255,107,44,.16);}",
      ".rf-gearbox.is-hand .rf-gearbox-label{background:linear-gradient(90deg,#ff6b2c,#ff9a3d);color:#1c1206;}",
      ".rf-gearbox.is-live{cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,107,44,.8);}",
      ".rf-gearbox.is-live:hover,.rf-gearbox.is-live:focus-visible{background:rgba(255,107,44,.16);outline:none;}",
      ".rf-gearbox.is-live .rf-gearbox-label{background:linear-gradient(90deg,#ff6b2c,#ff9a3d);color:#1c1206;}",
      ".rf-gearbox.is-live .rf-gearbox-note{color:#ffd9a1;}",
      ".rf-gearbox.is-shop .rf-gearbox-label{background:#2b3340;color:#cfe0f5;}",
      // Six armour boxes: three on one row, three under them, one per piece.
      ".rf-armour-set{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;}",
      ".rf-armour-set .rf-gearbox.is-compact{padding:3px 2px 4px;}",
      ".rf-armour-set .rf-item-art{width:24px;height:24px;}",
      ".rf-gearbox.is-compact{padding:2px 2px 3px;justify-items:center;text-align:center;}",
      ".rf-gearbox.is-compact .rf-gearbox-art{height:24px;}",
      ".rf-gearbox.is-compact .rf-gearbox-art svg,.rf-gearbox.is-compact .rf-gearbox-art img{",
      "  width:24px;height:24px;}",
      ".rf-gearbox.is-compact .rf-gearbox-label{font-size:6px;padding:0 2px;letter-spacing:.04em;}",
      ".rf-gearbox.is-compact .rf-gearbox-foot{flex-direction:column;align-items:center;gap:0;width:100%;}",
      ".rf-gearbox.is-compact .rf-gearbox-name{font-size:7.5px;max-width:100%;text-align:center;}",
      ".rf-gearbox.is-compact .rf-gearbox-note{margin-left:0;font-size:7px;line-height:1.1;text-align:center;}",
      // ---- bonus row: the reference's five cells, our five numbers ---------
      ".rf-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:0 5px 5px;}",
      // Everything under the lanes - the five numbers, a buff chip and the
      // cover note - is one block that matchHalves measures and gives both
      // cards the same height, so whatever is written there cannot take room
      // from the four weapon boxes above it.
      ".rf-info{flex:0 0 auto;display:flow-root;}",
      // The blocked-fight banner lands on one card only; its slot is on both.
      ".rf-alert{flex:0 0 auto;}",
      ".rf-stat{display:flex;flex-direction:column;align-items:center;gap:0;padding:3px 2px;",
      "  background:#12161d;border:1px solid #222732;border-radius:5px;min-width:0;}",
      ".rf-stat .rf-eff{order:-1;font-style:normal;font-family:'Barlow Condensed',sans-serif;",
      "  font-size:14px;line-height:1;color:#8fd6a4;}",
      ".rf-stat .rf-eff.is-down{color:#ff6b6b;}",
      ".rf-stat b{font-size:7.5px;letter-spacing:.08em;text-transform:uppercase;color:#8f96a3;font-weight:600;}",
      ".rf-stat span{font-family:'Barlow Condensed',sans-serif;font-size:11.5px;line-height:1;color:#e8e6e1;}",
      ".rf-eff-note{margin:0 5px 5px;font-size:9px;line-height:1.3;color:#9aa3b2;}",
      ".rf-eff-note.is-up{color:#8fd6a4;}",
      ".rf-eff-note.is-down{color:#ff8f83;}",
      // ---- the crit strip at the foot of each half -------------------------
      // One number, in the middle of the strip: the damage that fighter's last
      // critical did. A newer crit overwrites it - this is not a tally. No
      // label, no winnings - the glow is what says a crit has just landed.
      ".rf-tally{display:flex;align-items:center;justify-content:center;margin-top:auto;",
      "  padding:4px 8px 6px;min-height:46px;}",
      ".rf-tally b{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:32px;",
      "  line-height:1;letter-spacing:.02em;text-align:center;}",
      ".rf-side.is-me .rf-tally{background:linear-gradient(90deg,#123a24,#1d5c36);}",
      ".rf-side.is-me .rf-tally b{color:#e9fff2;",
      "  text-shadow:0 0 6px rgba(96,255,166,.95),0 0 18px rgba(60,230,120,.6),0 0 34px rgba(40,200,100,.35);}",
      ".rf-side.is-them .rf-tally{background:linear-gradient(90deg,#4a1712,#7c221a);}",
      ".rf-side.is-them .rf-tally b{color:#fff1ed;",
      "  text-shadow:0 0 6px rgba(255,116,96,.95),0 0 18px rgba(240,70,50,.62),0 0 34px rgba(210,50,35,.36);}",
      // A crit that lands flashes once, so the figure is felt before it is read.
      "@keyframes rf-crit-hit{0%{transform:scale(1.5);filter:brightness(2);}100%{transform:scale(1);filter:none;}}",
      ".rf-tally b.is-hit{animation:rf-crit-hit .45s ease-out;}",
      // ---- log and call ----------------------------------------------------
      ".rf-foot{display:grid;grid-template-columns:1fr;gap:6px;padding:0 6px 12px;}",
      ".rf-log{border:1px solid #262a34;border-radius:8px;overflow:hidden;background:#0e1015;}",
      ".rf-log-head{display:grid;grid-template-columns:1fr auto;gap:8px;padding:5px 9px;background:#171a21;",
      "  border-bottom:1px solid #262a34;font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#a9adb8;}",
      ".rf-rows{list-style:none;margin:0;padding:0;min-height:96px;max-height:168px;overflow:auto;font-size:12px;}",
      ".rf-rows li{display:grid;grid-template-columns:1fr auto;gap:8px;padding:4px 9px;color:#d7d3cb;",
      "  border-top:1px solid rgba(255,255,255,.045);}",
      ".rf-rows li:nth-child(odd){background:rgba(255,255,255,.022);}",
      ".rf-rows li.is-you span{color:#a9e7bf;}",
      ".rf-rows li.is-them span{color:#f0b3a6;}",
      ".rf-rows time{font-variant-numeric:tabular-nums;font-size:10.5px;color:#7e8290;}",
      ".rf-rows li.rf-empty{display:block;border-top:0;color:#7e8290;font-style:italic;}",
      ".rf-call{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid #262a34;",
      "  border-radius:8px;background:#0e1015;}",
      ".rf-call .btn{width:100%;}",
      ".rf-hint{margin:0;font-size:11px;line-height:1.4;color:#9a9ea9;}",
      ".rf-reason{margin:0;padding:6px 8px;border-radius:7px;font-size:11.5px;line-height:1.35;",
      "  background:rgba(220,90,90,.12);border:1px solid rgba(220,90,90,.4);color:#f0c9c9;}",
      ".rf-turn{margin:0;font-size:10.5px;letter-spacing:.04em;color:#ffb347;}",
      // ---- the result: one card over the whole page ------------------------
      ".rf-result{position:fixed;top:0;right:0;bottom:0;left:0;z-index:140;display:flex;align-items:center;",
      "  justify-content:center;padding:20px;background:rgba(4,5,8,.66);}",
      ".rf-outcome{width:100%;max-width:330px;padding:16px 16px 14px;border-radius:12px;",
      "  background:linear-gradient(180deg,#151a22,#0e1116);border:1px solid rgba(255,107,44,.45);",
      "  box-shadow:0 26px 70px rgba(0,0,0,.7);text-align:center;}",
      ".rf-outcome.is-bad{border-color:rgba(220,90,90,.5);}",
      ".rf-outcome strong{display:block;margin-bottom:10px;font-family:'Barlow Condensed',sans-serif;",
      "  font-size:26px;letter-spacing:.08em;text-transform:uppercase;color:#ffb347;}",
      ".rf-outcome.is-bad strong{color:#ff6b5c;}",
      ".rf-outcome dl{display:grid;grid-template-columns:1fr auto;gap:3px 12px;margin:0 0 12px;",
      "  padding:8px 0 0;border-top:1px solid rgba(255,255,255,.08);font-size:12px;text-align:left;}",
      ".rf-outcome dt{color:#b3b7c2;}",
      ".rf-outcome dd{margin:0;text-align:right;color:#fff;}",
      ".rf-outcome .btn{width:100%;}",
      // The group room shares this stylesheet but brings its own body: a team
      // list where the solo screen has a portrait, and its VS block still
      // between the halves. Both fall back to the solo grid where :has is not
      // supported, which is a wider page, not a broken one.
      ".rf-body:has(.rg-mates){grid-template-columns:1fr;}",
      ".rf-duel:has(> .rf-mid){grid-template-columns:1fr auto 1fr;}",
      ".rf-duel > .rf-mid{flex-direction:column;justify-content:center;padding:0 2px;}",
      "@media (max-height:860px) and (min-width:900px){",
      "  .rf-backdrop{overflow:hidden;}",
      "  .rf-shell{height:100%;display:flex;flex-direction:column;min-height:0;}",
      // Issue #40: on a short desk the cards sat at their content height, 318px
      // at 1280x720, with the rest of the row left empty. The row now fills what
      // the shell gives it and never shrinks below its own content, so the pair
      // reads at the prototype's height and a shorter window still scrolls.
      "  .rf-duel{flex:1 1 auto;min-height:0;overflow:auto;",
      "    grid-auto-rows:minmax(min-content,1fr);",
      "    box-shadow:inset 0 -16px 16px -12px rgba(11,13,18,.95);}",
      "  .rf-side{overflow:visible;}",
      "  .rf-namebar{position:sticky;top:0;z-index:3;}",
      "  .rf-foot{flex:0 0 auto;}",
      "  .rf-head{padding:4px 8px;}",
      "  .rf-hint{display:none;}",
      "  .rf-duel{padding:4px;gap:4px;}",
      "  .rf-body{padding:4px;gap:4px;}",
      "  .rf-gear{gap:4px;}",
      "  .rf-gearbox{padding:1px 3px 3px;grid-template-rows:8px auto 1fr auto;}",
      "  .rf-gearbox::before{height:8px;}",
      "  .rf-gearbox-art svg,.rf-gearbox-art img{max-height:28px;}",
      "  .rf-armour-set .rf-item-art{width:16px;height:16px;}",
      "  .rf-gearbox.is-compact .rf-gearbox-art{height:16px;}",
      "  .rf-gearbox.is-compact .rf-gearbox-art svg,.rf-gearbox.is-compact .rf-gearbox-art img{",
      "    width:16px;height:16px;}",
      "  .rf-gearbox.is-compact{padding:1px 2px 2px;}",
      "  .rf-stats{padding:0 4px 4px;}",
      "  .rf-stat{padding:1px 2px;}",
      "  .rf-stat .rf-eff{font-size:12px;}",
      "  .rf-tally{min-height:26px;padding:1px 8px 3px;}",
      "  .rf-tally b{font-size:22px;}",
      "  .rf-foot{padding:0 4px 8px;gap:4px;}",
      "  .rf-rows{max-height:104px;min-height:72px;}",
      "  .rf-call{padding:6px;gap:4px;}",
      "}",
      // ---- Issue #21: the Torn body page ------------------------------------
      // A dark plate behind the whole room, so the paper panels read as paper.
      ".rf-backdrop{background:#08090c;}",
      ".rf-backdrop .rf-shell{background:#0b0d12;}",
      // The bar: city mark, round and phase, back arrow, opponent, clock.
      ".rf-backdrop .rf-head{display:flex;align-items:center;gap:8px;padding:6px 10px;",
      "  border-bottom:1px solid #262a34;background:#0e1015;flex-wrap:nowrap;}",
      ".rf-backdrop .rf-brand{display:flex;align-items:baseline;gap:3px;",
      "  font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:13px;line-height:1;",
      "  letter-spacing:.2em;color:#f2efe8;white-space:nowrap;}",
      ".rf-backdrop .rf-mark{color:#e8b26a;font-size:19px;line-height:.8;}",
      // Issue #26: the opponent's name was the paper theme's ochre (#755718) on
      // the bar's own #0e1015, which samples 2.84:1. It takes the bar's gold
      // instead: 10.0:1 on the same background, and the bar keeps its colour.
      ".rf-backdrop .rf-title h2{color:#e8b26a;}",
      ".rf-backdrop .rf-round{display:flex;flex-direction:row;align-items:baseline;gap:5px;",
      "  padding-left:8px;border-left:1px solid #262a34;white-space:nowrap;}",
      ".rf-backdrop .rf-round b{font-size:11px;line-height:1;letter-spacing:.16em;color:#d7d3cb;",
      "  font-weight:700;}",
      ".rf-backdrop .rf-round span{font-size:11px;line-height:1;letter-spacing:.1em;",
      "  color:#e8b26a;font-weight:700;}",
      ".rf-backdrop .rf-round span::before{content:\"- \";}",
      ".rf-backdrop .rf-clock{display:flex;flex-direction:column;align-items:flex-end;gap:1px;",
      "  white-space:nowrap;}",
      ".rf-backdrop .rf-clock b{font-family:'Barlow Condensed',sans-serif;font-weight:700;",
      "  font-size:16px;line-height:1;color:#f2efe8;font-variant-numeric:tabular-nums;}",
      ".rf-backdrop .rf-clock span{font-size:11px;line-height:1;letter-spacing:.1em;",
      "  text-transform:uppercase;color:#7e8290;}",
      // Two halves side by side on a desktop, stacked on a phone with a dashed
      // rule between them.
      ".rf-backdrop .rf-duel{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);",
      "  gap:10px;padding:10px;align-items:stretch;}",
      ".rf-backdrop .rf-vsbar{display:flex;align-items:center;justify-content:center;",
      "  color:#e8b26a;font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:13px;",
      "  letter-spacing:.18em;}",
      ".rf-backdrop .rf-vsbar::before{content:\"\";width:1px;align-self:stretch;",
      "  background:repeating-linear-gradient(#3a3f4b 0 5px,transparent 5px 10px);}",
      // The body and the four rows: the rows are exactly as tall as the figure.
      ".rf-backdrop .rf-board{display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;",
      "  align-items:stretch;padding:8px;}",
      ".rf-backdrop .rf-figbox{position:relative;display:flex;flex-direction:column;",
      "  border:1px solid #2d323d;border-radius:8px;background:",
      "  radial-gradient(120% 70% at 50% 0%,#1a1e26,#0c0e13 70%);overflow:hidden;",
      "  min-height:196px;}",
      ".rf-backdrop .rf-fig{flex:1 1 auto;display:block;min-height:0;padding:4px 2px 16px;}",
      ".rf-backdrop .rf-fig svg{display:block;width:100%;height:100%;}",
      // Issue #28: the figure is the prototype's body render now, not a
      // silhouette, so the outline fills that used to paint it have nothing
      // left to paint and are gone.
      ".rf-backdrop .rff-glow{color:#ff8a6a;}",
      ".rf-backdrop .rf-side.is-me .rff-glow{color:#8dffc0;}",
      ".rf-backdrop .rff-hit{animation:rff-fade .2s ease-out forwards;}",
      ".rf-backdrop .rff-hit.is-crit{animation:rff-fade .26s ease-out forwards;}",
      "@keyframes rff-fade{0%{opacity:1;}100%{opacity:0;}}",
      ".rf-backdrop .rff-mark line{stroke:#fff;stroke-width:2.2;stroke-linecap:round;",
      "  animation:rff-fade .2s ease-out forwards;}",
      ".rf-backdrop .rff-mark.is-crit line{animation:rff-fade .26s ease-out forwards;}",
      ".rf-backdrop .rff-ring{fill:none;stroke:#ffd9a0;stroke-width:2;",
      "  animation:rff-ring .26s ease-out forwards;}",
      "@keyframes rff-ring{0%{opacity:.95;transform-box:fill-box;transform-origin:center;",
      "  transform:scale(.5);}100%{opacity:0;transform-box:fill-box;transform-origin:center;",
      "  transform:scale(1.25);}}",
      ".rf-backdrop .rff-dot{fill:#ffd9a0;animation:rff-fade .26s ease-out forwards;}",
      ".rf-backdrop .rff-dmg{fill:#fff;font-family:'Barlow Condensed',sans-serif;",
      "  font-weight:800;font-size:15px;text-anchor:middle;paint-order:stroke;",
      "  stroke:#0a0b0e;stroke-width:2.6px;animation:rff-fade .2s ease-out forwards;}",
      // Issue #33: the approved crit is red on cream. The ring and the specks
      // were #ffd9a0 on the #ece4d3 sheet, 1.06:1, so they were painted and
      // could not be seen; and `color` never painted an SVG <text> - `fill`
      // does - so the red damage number was white on every crit.
      ".rf-backdrop .rff-mark.is-crit .rff-ring{stroke:#a3201c;}",
      ".rf-backdrop .rff-mark.is-crit .rff-dot{fill:#a3201c;}",
      ".rf-backdrop .rff-mark.is-crit .rff-dmg{font-size:23px;fill:#a3201c;",
      "  animation:rff-fade .26s ease-out forwards;}",
      // Issue #26: the stamp is page type pinned to the top of the figure box.
      // Inside the viewBox it scaled down to 6px and stopped reading as a stamp.
      ".rf-backdrop .rff-stamp{position:absolute;top:3px;left:3px;right:3px;z-index:2;",
      "  display:block;padding:2px 0 3px;text-align:center;pointer-events:none;",
      "  font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:12px;",
      "  line-height:1;letter-spacing:.12em;color:#ffd9a0;",
      "  text-shadow:0 1px 0 #0a0b0e,0 0 8px rgba(0,0,0,.9);",
      "  background:rgba(10,11,14,.82);border:1px solid rgba(255,217,160,.55);",
      "  border-radius:4px;animation:rff-fade .62s ease-out forwards;}",
      ".rf-backdrop .rf-figcap{position:absolute;left:0;right:0;bottom:3px;text-align:center;",
      "  font-size:11px;line-height:1.2;letter-spacing:.1em;text-transform:uppercase;",
      "  color:#8f95a3;pointer-events:none;}",
      // Four rows, each the width of the column beside the body.
      ".rf-backdrop .rf-gear{display:flex;flex-direction:column;gap:5px;min-width:0;}",
      ".rf-backdrop .rf-gearbox.rf-wrow{position:relative;display:flex;flex:1 1 0;",
      "  flex-direction:column;justify-content:center;gap:2px;min-height:44px;min-width:0;",
      "  padding:5px 44px 5px 12px;border:1px solid #2d323d;border-radius:8px;",
      "  background:#101319;text-align:left;box-shadow:none;overflow:hidden;}",
      ".rf-backdrop .rf-gearbox.rf-wrow::before{display:none;}",
      ".rf-backdrop .rf-wbody{position:relative;z-index:1;display:flex;flex-direction:column;",
      "  gap:3px;min-width:0;}",
      ".rf-backdrop .rf-wlabel{font-family:'Barlow Condensed',sans-serif;font-weight:600;",
      "  font-size:11px;line-height:1;letter-spacing:.18em;text-transform:uppercase;",
      "  color:#8f95a3;}",
      ".rf-backdrop .rf-wname{font-family:Inter,sans-serif;font-weight:600;font-size:13px;",
      "  line-height:1.15;color:#e7e3db;white-space:nowrap;overflow:visible;",
      "  text-overflow:clip;max-width:none;}",
      ".rf-backdrop .rf-wart{position:absolute;right:4px;top:0;bottom:0;width:40px;",
      "  display:flex;align-items:center;justify-content:center;opacity:.16;",
      "  pointer-events:none;z-index:0;}",
      ".rf-backdrop .rf-wart svg,.rf-backdrop .rf-wart img{width:38px;height:38px;",
      "  max-width:38px;max-height:38px;display:block;}",
      ".rf-backdrop .rf-gearbox.rf-wrow.is-empty .rf-wname{color:#8f95a3;font-weight:500;}",
      ".rf-backdrop .rf-gearbox.rf-wrow.is-hand{border-color:#a8402f;",
      "  background:linear-gradient(90deg,rgba(164,52,36,.32),rgba(120,36,26,.16));",
      "  box-shadow:inset 4px 0 0 #d14a33;}",
      ".rf-backdrop .rf-gearbox.rf-wrow.is-hand .rf-wname{font-weight:800;color:#fff;}",
      ".rf-backdrop .rf-gearbox.rf-wrow.is-hand .rf-wlabel{color:#ffc5b6;}",
      ".rf-backdrop .rf-gearbox.rf-wrow[data-lane=\"temp\"]{pointer-events:none;cursor:default;}",
      // Issue #26: a weapon row is a real button on your side, so the browser
      // gives it focus, Enter and Space for free. The reset keeps the row's own
      // look and its 44px hit area; the focus ring is the visible state.
      ".rf-backdrop button.rf-gearbox.rf-wrow{appearance:none;-webkit-appearance:none;",
      "  font:inherit;color:inherit;margin:0;width:100%;}",
      ".rf-backdrop button.rf-gearbox.rf-wrow:disabled{opacity:1;color:inherit;}",
      ".rf-backdrop .rf-gearbox.rf-wrow.is-live:focus-visible{outline:2px solid #ffb347;",
      "  outline-offset:2px;}",
      ".rf-backdrop .rf-gearbox-note{position:relative;z-index:1;font-size:10px;line-height:1;",
      "  color:#7e8290;white-space:nowrap;}",
      ".rf-backdrop .rf-gearbox-with{display:none;}",
      // Six slots of kit, with the piece's own picture faded behind the name.
      ".rf-backdrop .rf-armour{display:flex;align-items:center;justify-content:space-between;",
      "  gap:8px;padding:2px 10px 4px;}",
      ".rf-backdrop .rf-armour span{font-size:11px;letter-spacing:.14em;text-transform:uppercase;",
      "  color:#8f95a3;}",
      ".rf-backdrop .rf-armour em{font-size:11px;letter-spacing:.1em;color:#8f95a3;",
      "  font-style:normal;}",
      ".rf-backdrop .rf-armour-set.rf-kit{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));",
      "  gap:5px;padding:0 10px 8px;}",
      ".rf-backdrop .rf-kslot{position:relative;display:flex;flex-direction:column;",
      "  align-items:center;justify-content:flex-end;gap:2px;min-height:58px;min-width:0;",
      "  padding:6px 4px;border:1px solid #2d323d;border-radius:8px;background:#101319;",
      "  overflow:hidden;}",
      ".rf-backdrop .rf-kslot.is-empty{border-style:dashed;background:#0c0e13;}",
      ".rf-backdrop .rf-kart{position:absolute;top:2px;right:2px;left:2px;bottom:14px;",
      "  display:flex;align-items:center;justify-content:center;opacity:.13;",
      "  pointer-events:none;}",
      ".rf-backdrop .rf-kart svg,.rf-backdrop .rf-kart img{width:30px;height:30px;display:block;}",
      ".rf-backdrop .rf-klabel{position:relative;z-index:1;font-size:11px;line-height:1;",
      "  letter-spacing:.08em;color:#8f95a3;font-weight:600;}",
      ".rf-backdrop .rf-kname{position:relative;z-index:1;font-size:11px;line-height:1.15;",
      "  color:#e7e3db;text-align:center;font-weight:600;overflow:hidden;",
      "  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}",
      ".rf-backdrop .rf-kslot.is-empty .rf-kname{color:#767c8a;font-weight:400;}",
      // The health numbers sit over the bar, and the bar runs red under a third.
      ".rf-backdrop .rf-vitals b{font-family:'Barlow Condensed',sans-serif;font-weight:700;",
      "  font-size:15px;line-height:1;color:#f2efe8;font-variant-numeric:tabular-nums;}",
      ".rf-backdrop .rf-vitals.is-low .rf-fill{background:#c0392b;}",
      ".rf-backdrop .rf-vitals.is-low b{color:#ff8d78;}",
      // CRIT and MISS take their own rows in the log.
      ".rf-backdrop .rf-tagword{display:inline-block;margin-left:6px;padding:0 5px;",
      "  border-radius:3px;font-size:11px;line-height:16px;letter-spacing:.1em;",
      "  text-transform:uppercase;font-style:normal;font-weight:700;",
      "  vertical-align:1px;background:#d9a441;color:#191204;}",
      ".rf-backdrop .rf-rows li.is-crit span{color:#ffe2a8;font-weight:600;}",
      ".rf-backdrop .rf-rows li.is-crit{background:rgba(217,164,65,.09);}",
      ".rf-backdrop .rf-rows li.is-miss span{color:#9aa0ad;font-style:italic;}",
      ".rf-backdrop .rf-rows li.is-miss .rf-tagword{background:#3a3f4b;color:#c9ced8;}",
      // The verdict on the card that ends the fight, with a way back in.
      ".rf-backdrop .rf-verdict{display:block;font-family:'Barlow Condensed',sans-serif;",
      "  font-weight:800;font-size:34px;line-height:1;letter-spacing:.14em;color:#fff;",
      "  text-align:center;margin:2px 0 10px;}",
      ".rf-outcome.is-bad .rf-verdict{color:#ff8d78;}",
      ".rf-backdrop .rf-outcome-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;}",
      ".rf-backdrop .rf-outcome-acts .btn{width:100%;}",
      "@media (max-width:1023px){",
      "  .rf-backdrop .rf-duel{grid-template-columns:minmax(0,1fr);gap:0;}",
      "  .rf-backdrop .rf-vsbar{width:100%;padding:6px 0;}",
      "  .rf-backdrop .rf-vsbar::before{display:none;}",
      "  .rf-backdrop .rf-vsbar span{display:flex;align-items:center;gap:8px;",
      "    width:100%;font-size:12px;}",
      "  .rf-backdrop .rf-vsbar span::before,.rf-backdrop .rf-vsbar span::after{",
      "    content:\"\";flex:1 1 auto;border-top:1px dashed #4a505c;}",
      "  .rf-backdrop .rf-board{grid-template-columns:84px minmax(0,1fr);padding:6px;gap:6px;}",
      "  .rf-backdrop .rf-figbox{min-height:176px;}",
      "  .rf-backdrop .rf-gearbox.rf-wrow{min-height:44px;padding:4px 8px 4px 10px;}",
      "  .rf-backdrop .rf-wname{font-size:13px;}",
      "  .rf-backdrop .rf-wart{width:34px;padding-right:2px;}",
      "  .rf-backdrop .rf-wart svg,.rf-backdrop .rf-wart img{width:32px;height:32px;",
      "    max-width:32px;max-height:32px;}",
      // The bar has more to say than a phone can hold in one line: the turn and
      // the energy are already in the call box, so the phone leaves them out and
      // stacks what is left into two clean rows.
      "  .rf-backdrop .rf-head{display:grid;grid-template-columns:1fr auto auto;",
      "    grid-template-areas:\"brand round back\" \"title odds clock\";",
      "    gap:2px 8px;align-items:center;padding:5px 8px;}",
      "  .rf-backdrop .rf-brand{grid-area:brand;}",
      "  .rf-backdrop .rf-round{grid-area:round;flex-direction:row;align-items:baseline;",
      "    gap:6px;padding-left:0;border-left:0;}",
      "  .rf-backdrop .rf-x{grid-area:back;justify-self:end;}",
      "  .rf-backdrop .rf-title{grid-area:title;min-width:0;}",
      "  .rf-backdrop .rf-title h2{font-size:16px;line-height:1.1;white-space:nowrap;",
      "    overflow:hidden;text-overflow:ellipsis;}",
      "  .rf-backdrop .rf-mid{grid-area:odds;flex-direction:row;align-items:baseline;gap:2px;",
      "    padding:0;}",
      "  .rf-backdrop .rf-clock{grid-area:clock;align-items:flex-end;}",
      "  .rf-backdrop .rf-grow,.rf-backdrop .rf-turns,.rf-backdrop .rf-cost,",
      "  .rf-backdrop .rf-mid .rf-vs{display:none;}",
      "  .rf-backdrop .rf-odds span{display:none;}",
      "  .rf-backdrop .rf-odds b{font-size:13px;}",
      "  .rf-backdrop .rf-armour-set.rf-kit{grid-template-columns:repeat(3,minmax(0,1fr));}",
      "  .rf-backdrop .rf-brand{font-size:12px;letter-spacing:.12em;}",
      "  .rf-backdrop .rf-mark{font-size:17px;}",
      "  .rf-backdrop .rf-clock b{font-size:14px;}",
      "}",
      "@media (min-width:1280px){",
      "  .rf-backdrop .rf-board{grid-template-columns:120px minmax(0,1fr);}",
      "  .rf-backdrop .rf-figbox{min-height:224px;}",
      "}",
      // A laptop screen is 720 tall: the whole card has to fit without scrolling
      // the body out of the page the log already fills.
      "@media (max-height:860px) and (min-width:900px){",
      "  .rf-backdrop .rf-board{grid-template-columns:104px minmax(0,1fr);padding:6px;gap:6px;}",
      "  .rf-backdrop .rf-figbox{min-height:148px;}",
      "  .rf-backdrop .rf-gearbox.rf-wrow{padding-top:2px;padding-bottom:2px;}",
      "  .rf-backdrop .rf-kslot{min-height:40px;padding:3px 3px;}",
      "  .rf-backdrop .rf-board{padding:5px;}",
      "  .rf-backdrop .rf-stats{padding-bottom:0;}",
      "  .rf-backdrop .rf-kslot .rf-kart{bottom:12px;}",
      "}",
      // ---- Issue #28: the approved prototype's paper Fight Club ------------
      // The room is a dark desk under two cream sheets. Every rule below is
      // scoped to .rf-backdrop, and the ones that have to beat an earlier media
      // query carry one more class, so the hero, the street and the group room
      // keep their own look no matter what order the blocks land in.
      "body.rf-club-open{height:100dvh;overflow:hidden;",
      "  background:linear-gradient(180deg,#100e0c,#0a0908);}",
      "html:has(body.rf-club-open){overflow:hidden;}",
      ".rf-backdrop{background:linear-gradient(180deg,#100e0c,#0a0908);color:#1a1714;}",
      ".rf-backdrop::before{background:radial-gradient(760px 420px at 80% -10%,rgba(163,32,28,.06),transparent 62%),",
      "  radial-gradient(620px 380px at 4% 104%,rgba(44,74,55,.06),transparent 66%);opacity:1;}",
      ".rf-backdrop::after{background:none;}",
      ".rf-backdrop .rf-shell{background:transparent;height:100dvh;min-height:0;max-width:820px;",
      "  display:flex;flex-direction:column;}",
      ".rf-backdrop .rf-shell .rf-head{flex:0 0 auto;}",
      ".rf-backdrop .rf-shell .rf-duel{flex:1 1 0;min-height:0;overflow:auto;}",
      ".rf-backdrop .rf-shell .rf-foot{flex:0 0 auto;}",
      // A cream sheet, square cornered, with a hard shadow and the paper grain
      // over it. Both halves are the same sheet: the colour coding is gone.
      ".rf-backdrop .rf-side{position:relative;min-height:0;",
      "  background:linear-gradient(180deg,#f1e9d8,#ece4d3);border:1.5px solid #1a1714;",
      "  border-radius:2px;box-shadow:3px 3px 0 rgba(0,0,0,.5);overflow:hidden;}",
      ".rf-backdrop .rf-side.is-me,.rf-backdrop .rf-side.is-them{border-color:#1a1714;}",
      ".rf-backdrop .rf-side::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;",
      "  z-index:2;pointer-events:none;background-image:var(--grain);opacity:.05;",
      "  mix-blend-mode:multiply;}",
      ".rf-backdrop .rf-namebar,.rf-backdrop .rf-side.is-them .rf-namebar{background:none;}",
      ".rf-backdrop .rf-namebar strong{font-family:'Archivo',system-ui,sans-serif;font-weight:800;",
      "  font-size:11px;line-height:1;letter-spacing:.08em;text-transform:uppercase;color:#1a1714;}",
      ".rf-backdrop .rf-namebar em{font-family:'Courier Prime',monospace;font-weight:700;",
      "  font-size:9px;line-height:1;letter-spacing:.04em;color:#7a7062;border:1px solid #cdc1a8;",
      "  padding:2px 4px;}",
      ".rf-backdrop .rf-tag{background:none;border-radius:0;padding:0;color:#7a7062;",
      "  font-family:'Courier Prime',monospace;font-weight:400;font-size:9px;letter-spacing:.12em;}",
      ".rf-backdrop .rf-side.is-them .rf-tag{color:#7a7062;}",
      ".rf-backdrop .rf-bstats{color:#7a7062;font-family:'Courier Prime',monospace;font-size:9px;}",
      ".rf-backdrop .rf-bstats b{color:#1a1714;font-family:'Courier Prime',monospace;font-size:10px;}",
      ".rf-backdrop .rf-side.is-them .rf-bstats{color:#7a7062;}",
      ".rf-backdrop .rf-vitals b{font-family:'Courier Prime',monospace;font-weight:700;",
      "  font-size:10px;line-height:1;color:#1a1714;letter-spacing:.02em;font-variant-numeric:tabular-nums;}",
      // Issue #31: the prototype puts the track on the right, under the HP
      // readout, not on the left under the name.
      ".rf-backdrop .rf-namebar .rf-vitals{align-items:flex-end;}",
      // The energy line under the board is ink on paper like everything else.
      ".rf-backdrop .rf-body .rf-vitals span{color:#7a7062;}",
      ".rf-backdrop .rf-track{width:62px;height:5px;border-radius:0;background:#cdc1a8;",
      "  border:1px solid #b7a98c;box-shadow:none;overflow:hidden;}",
      ".rf-backdrop .rf-fill,.rf-backdrop .rf-side.is-them .rf-fill{border-radius:0;",
      "  background:#2c4a37;}",
      ".rf-backdrop .rf-chip{display:none;}",
      ".rf-backdrop .rf-vitals.is-low .rf-fill,",
      ".rf-backdrop .rf-side.is-them .rf-vitals.is-low .rf-fill{background:#a3201c;}",
      ".rf-backdrop .rf-vitals.is-low b{color:#a3201c;}",
      // The bar carries the mark, the round and the clock, and nothing else.
      // The opponent's name leaves the bar but stays in the accessibility tree,
      // because that name is what titles the screen.
      ".rf-backdrop .rf-shell .rf-head{display:flex;flex-wrap:nowrap;align-items:center;",
      "  gap:8px;height:38px;padding:0 8px;background:none;border-bottom:0;box-shadow:none;}",
      ".rf-backdrop .rf-mid,.rf-backdrop .rf-turns,.rf-backdrop .rf-cost{display:none;}",
      ".rf-backdrop .rf-title{position:absolute;width:1px;height:1px;overflow:hidden;",
      "  clip-path:inset(50%);min-width:0;flex:0 0 auto;}",
      ".rf-backdrop .rf-brand{font-family:'Archivo',sans-serif;font-weight:800;font-size:12px;",
      "  letter-spacing:.2em;color:#f7eedb;}",
      ".rf-backdrop .rf-mark{color:#a3201c;}",
      ".rf-backdrop .rf-round{padding-left:0;border-left:0;gap:6px;}",
      ".rf-backdrop .rf-round b{font-family:'Courier Prime',monospace;font-size:10px;",
      "  font-weight:400;letter-spacing:.06em;color:#f7eedb;}",
      ".rf-backdrop .rf-round span{font-family:'Courier Prime',monospace;font-size:10px;",
      "  font-weight:400;letter-spacing:.06em;color:#9a9182;}",
      ".rf-backdrop .rf-clock b{font-family:'Courier Prime',monospace;font-size:10px;",
      "  font-weight:400;color:#f7eedb;margin-top:3px;}",
      ".rf-backdrop .rf-clock span{font-family:'Courier Prime',monospace;font-size:10px;",
      "  font-weight:400;letter-spacing:.06em;color:#9a9182;}",
      ".rf-backdrop .rf-clock.is-low b{color:#a3201c;}",
      ".rf-backdrop .rf-x{width:24px;height:24px;border-radius:0;background:none;",
      "  border:1px solid #3a3128;color:#f7eedb;}",
      // The body sits in a paper box, its own proportions, with the four rows
      // beside it running the same height.
      ".rf-backdrop .rf-body .rf-board{grid-template-columns:84px minmax(0,1fr);gap:6px;padding:8px;}",
      ".rf-backdrop .rf-board > .rf-figbox{aspect-ratio:84/200;min-height:0;",
      "  border:1px solid #d3c5a9;border-radius:0;background:linear-gradient(180deg,#f3ebdb,#e7dcc8);}",
      ".rf-backdrop .rf-fig{min-height:0;padding:0;}",
      ".rf-backdrop .rf-figcap{display:none;}",
      ".rf-backdrop .rf-gear{gap:0;}",
      ".rf-backdrop .rf-gear > .rf-gearbox.rf-wrow{background:rgba(0,0,0,.024);border:0;",
      "  border-left:2px solid #cdc1a8;border-radius:0;padding:4px 6px 5px 5px;min-height:0;}",
      ".rf-backdrop .rf-wlabel{font-family:'Archivo',sans-serif;font-weight:800;font-size:7.4px;",
      "  line-height:1;letter-spacing:.16em;color:#7a7062;}",
      // The label is a word on paper, not a plate: the base rule paints a dark
      // pill behind it, which on a cream row is a grey slab.
      ".rf-backdrop .rf-gearbox .rf-gearbox-label{background:none;box-shadow:none;border-radius:0;",
      "  width:auto;padding:0 0 1px;justify-self:start;color:#7a7062;}",
      ".rf-backdrop .rf-gear .rf-wname{font-family:'Courier Prime',monospace;font-weight:400;",
      "  font-size:12px;line-height:1.15;color:#1a1714;}",
      ".rf-backdrop .rf-gear .rf-gearbox.rf-wrow.is-empty .rf-wname{color:#a9a08e;font-weight:400;}",
      ".rf-backdrop .rf-gear > .rf-gearbox.rf-wrow.is-hand{border:0;border-left:2px solid #a3201c;",
      "  background:rgba(163,32,28,.063);box-shadow:none;}",
      ".rf-backdrop .rf-gear .rf-gearbox.rf-wrow.is-hand .rf-wname{font-weight:700;color:#1a1714;}",
      ".rf-backdrop .rf-gear .rf-gearbox.rf-wrow.is-hand .rf-wlabel{color:#a3201c;}",
      ".rf-backdrop .rf-gear .rf-gearbox-note{font-family:'Courier Prime',monospace;font-size:9px;",
      "  color:#7a7062;}",
      ".rf-backdrop .rf-gear .rf-gearbox .rf-wart{right:6px;width:auto;opacity:.34;}",
      ".rf-backdrop .rf-gear .rf-gearbox .rf-wart svg,",
      ".rf-backdrop .rf-gear .rf-gearbox .rf-wart img{width:auto;height:100%;max-width:none;max-height:none;}",
      // Six kit slots in one dotted row, the piece's picture faded behind a
      // label and a name small enough to read and small enough not to shout.
      ".rf-backdrop .rf-armour{display:none;}",
      // Issue #37: the cell has a height of its own. Without one it took
      // whatever the card row gave it, 22px at 390 and 146px at 1280x900. The
      // prototype's cell is 33px, 36px from 900 up, and the strip pays back 9px
      // of the taller cell by dropping its own vertical padding.
      ".rf-backdrop .rf-armour-set.rf-kit{grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;",
      "  grid-auto-rows:33px;align-content:start;",
      "  padding:0 6px;border-top:1px dotted #d5c9b0;}",
      ".rf-backdrop .rf-kit > .rf-kslot{height:33px;min-height:0;padding:0;border:0;",
      "  border-radius:0;background:none;}",
      "@media (min-width:900px){",
      "  .rf-backdrop .rf-armour-set.rf-kit{grid-auto-rows:36px;}",
      "  .rf-backdrop .rf-kit > .rf-kslot{height:36px;}",
      "}",
      ".rf-backdrop .rf-kit > .rf-kslot.is-empty{border:0;background:none;}",
      ".rf-backdrop .rf-klabel{position:relative;z-index:1;font-family:'Archivo',sans-serif;",
      "  font-weight:800;font-size:5.4px;line-height:1;letter-spacing:.14em;color:#7a7062;}",
      ".rf-backdrop .rf-kname{font-family:'Courier Prime',monospace;font-weight:400;font-size:6.8px;",
      "  line-height:1.08;color:#1a1714;}",
      ".rf-backdrop .rf-kslot.is-empty .rf-kname{color:#a9a08e;}",
      // Issue #29: the picture gets the cell, not the ten pixels the name was
      // reserving. The prototype draws it on the right 64% of the cell at 30%
      // opacity, at 118% of the cell's height so it crops at the edges; the
      // label and the name sit above it. Empty slots draw no picture at all.
      ".rf-backdrop .rf-kart{top:0;right:0;left:auto;bottom:auto;height:100%;width:64%;",
      "  opacity:.3;display:flex;align-items:center;justify-content:flex-end;}",
      ".rf-backdrop .rf-kart svg,.rf-backdrop .rf-kart img{height:118%;width:auto;max-height:none;}",
      ".rf-backdrop .rf-kslot.is-empty .rf-kart{display:none;}",
      // The action log is a fixed sheet of paper; only its rows scroll.
      ".rf-backdrop .rf-log{position:relative;background:linear-gradient(180deg,#f1e9d8,#ece4d3);",
      "  border:1.5px solid #1a1714;border-radius:0;box-shadow:3px 3px 0 rgba(0,0,0,.5);",
      "  height:146px;display:flex;flex-direction:column;overflow:hidden;}",
      ".rf-backdrop .rf-log::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;",
      "  pointer-events:none;background-image:var(--grain);opacity:.05;mix-blend-mode:multiply;}",
      ".rf-backdrop .rf-log-head{padding:4px 8px;background:linear-gradient(100deg,rgba(163,32,28,.07),rgba(163,32,28,0));",
      "  border-bottom:1px solid #1a1714;font-family:'Archivo',sans-serif;font-weight:800;",
      "  font-size:9px;letter-spacing:.16em;color:#1a1714;}",
      ".rf-backdrop .rf-log-head span:last-child{font-family:'Courier Prime',monospace;",
      "  font-weight:700;font-size:8.5px;letter-spacing:.1em;color:#7a7062;}",
      ".rf-backdrop .rf-log .rf-rows{flex:1 1 auto;min-height:0;max-height:none;overflow:auto;",
      "  scrollbar-width:thin;scrollbar-color:#b7a98c transparent;font-size:10.5px;}",
      ".rf-backdrop .rf-log .rf-rows li{grid-template-columns:11px minmax(0,1fr) auto;gap:6px;",
      "  padding:3px 8px 3px 6px;color:#1a1714;border-top:0;border-bottom:1px dotted #d5c9b0;",
      "  font-family:'Courier Prime',monospace;font-weight:400;font-size:10.5px;line-height:1.25;",
      "  background:none;}",
      ".rf-backdrop .rf-log .rf-rows li::before{content:'';width:11px;height:11px;margin-top:1px;",
      "  border:1.2px solid #1a1714;border-radius:50%;background:",
      "    linear-gradient(#1a1714,#1a1714) center/5px 1.2px no-repeat,",
      "    linear-gradient(#1a1714,#1a1714) center/1.2px 5px no-repeat;}",
      ".rf-backdrop .rf-log .rf-rows li.is-you span,",
      ".rf-backdrop .rf-log .rf-rows li.is-them span{color:#1a1714;}",
      ".rf-backdrop .rf-log .rf-rows li.is-miss{color:#5d564b;}",
      ".rf-backdrop .rf-log .rf-rows li.is-miss span{color:#5d564b;font-style:normal;font-weight:400;}",
      ".rf-backdrop .rf-log .rf-rows li.is-miss::before{border-color:#8d8474;background:",
      "    linear-gradient(#8d8474,#8d8474) center/5px 1.2px no-repeat,",
      "    linear-gradient(#8d8474,#8d8474) center/1.2px 5px no-repeat;}",
      ".rf-backdrop .rf-log .rf-rows li.is-crit{background:rgba(163,32,28,.06);",
      "  box-shadow:inset 2px 0 0 #a3201c;}",
      ".rf-backdrop .rf-log .rf-rows li.is-crit span{color:#1a1714;font-weight:400;}",
      ".rf-backdrop .rf-log .rf-rows li.is-crit::before{border-color:#a3201c;background:",
      "    linear-gradient(#a3201c,#a3201c) center/5px 1.2px no-repeat,",
      "    linear-gradient(#a3201c,#a3201c) center/1.2px 5px no-repeat;}",
      ".rf-backdrop .rf-log .rf-rows li.is-crit .rf-tagword{font-family:'Archivo',sans-serif;",
      "  font-weight:800;font-size:7.5px;line-height:1;letter-spacing:.14em;color:#f7eedb;",
      "  background:#a3201c;padding:2px 3px;margin-left:4px;border-radius:0;}",

      ".rf-backdrop .rf-log .rf-rows time{font-family:'Courier Prime',monospace;font-weight:400;",
      "  font-size:9px;letter-spacing:.02em;color:#7a7062;padding-left:8px;",
      "  border-left:1px solid #d5c9b0;align-self:stretch;text-align:right;}",
      ".rf-backdrop .rf-log .rf-rows li.rf-empty{font-family:'Courier Prime',monospace;",
      "  color:#7a7062;}",
      // The call box is a bare sheet too: the button is ink on paper, not a
      // coloured slab. The hint and the turn line keep the paper's type.
      ".rf-backdrop .rf-call{background:none;border:0;border-radius:0;box-shadow:none;",
      "  padding:0;gap:6px;}",
      // The card has no sheet of its own on the approved screen, so the control
      // is the sheet: ink on cream, hard shadow, square corners.
      ".rf-backdrop .rf-call .btn{background:linear-gradient(180deg,#f1e9d8,#ece4d3);",
      "  border:1.5px solid #1a1714;border-radius:0;color:#1a1714;",
      "  box-shadow:3px 3px 0 rgba(0,0,0,.5);font-family:'Archivo',sans-serif;",
      "  font-weight:800;letter-spacing:.12em;text-transform:uppercase;}",
      ".rf-backdrop .rf-call .btn:disabled{opacity:.45;}",
      ".rf-backdrop .rf-call .rf-throw{background:linear-gradient(180deg,#f1e9d8,#ece4d3);",
      "  border:1.5px solid #7a7062;color:#7a7062;box-shadow:none;}",
      // Issue #31: the ACTION panel carries two controls side by side, the way
      // the prototype draws it, instead of one full-width button.
      ".rf-backdrop .rf-costline{margin:0;font-family:'Courier Prime',monospace;font-size:9px;",
      "  letter-spacing:.04em;color:#7a7062;}",
      // Issue #44: the panel is bare on the dark backdrop, so the ink the
      // figures were written in (#1a1714) was black on black and the line read
      // "Energy ... 10 a swing". Paper for the figures, the dim grey for the
      // rest of the line.
      ".rf-backdrop .rf-costline b{font-weight:700;color:#f1e9d8;}",
      ".rf-backdrop .rf-call-row{display:flex;align-items:stretch;gap:6px;}",
      ".rf-backdrop .rf-call-row .btn{width:auto;}",
      ".rf-backdrop .rf-call-row .btn-primary{flex:1 1 auto;}",
      ".rf-backdrop .rf-call-row .rf-flee{flex:0 0 auto;padding-left:10px;padding-right:10px;}",
      ".rf-backdrop .rf-call-row .rf-flee:disabled{opacity:.45;}",
      // Issue #31: the approved end state is a strip at the foot of the page -
      // WON! in red, the figures on one line, FIGHT AGAIN - with the log still
      // readable above it, not a card over the whole screen.
      // Issue #43: at 390 the strip landed at y932 to y989 in an 844 screen and
      // the page's scroller is the backdrop, so the foot of it sat out of reach.
      // Held to the foot of the scrollport it is on screen with no scroll at all:
      // measured 787 to 844 at 390x844, with the log still readable above it.
      ".rf-backdrop .rf-result{position:sticky;bottom:0;z-index:4;display:block;padding:0;background:none;}",
      ".rf-backdrop .rf-outcome{width:auto;max-width:none;margin:0;padding:5px 8px;",
      "  border:1.5px solid #1a1714;border-radius:0;background:linear-gradient(180deg,#f1e9d8,#ece4d3);",
      "  box-shadow:3px 3px 0 rgba(0,0,0,.5);text-align:left;display:flex;align-items:center;gap:8px;}",
      ".rf-backdrop .rf-outcome.is-bad{border-color:#1a1714;}",
      ".rf-backdrop .rf-outcome strong{display:inline-block;margin:0;font-family:'Archivo',sans-serif;",
      "  font-weight:800;font-size:10px;letter-spacing:.14em;color:#a3201c;}",
      ".rf-backdrop .rf-outcome.is-bad strong{color:#7a7062;}",
      ".rf-backdrop .rf-strip-line{font-family:'Courier Prime',monospace;font-weight:400;font-size:10px;",
      "  color:#1a1714;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".rf-backdrop .rf-strip-acts{display:flex;gap:6px;margin-left:auto;flex:0 0 auto;}",
      ".rf-backdrop .rf-strip-acts .btn{width:auto;padding:3px 7px;border:1.5px solid #1a1714;",
      "  border-radius:0;background:none;box-shadow:none;color:#1a1714;font-family:'Archivo',sans-serif;",
      "  font-weight:800;font-size:9px;letter-spacing:.1em;text-transform:uppercase;}",
      // Issue #44: once the strip is up the fight is over, so the call panel
      // under it is a dead control that only squeezed the energy line against
      // the strip at the foot of a phone. The strip carries Close, so the panel
      // goes.
      ".rf-backdrop .rf-shell.is-over .rf-call{display:none;}",
      // Issue #28: the approved sheet ends the log with the entry rows. The line
      // stays in the DOM, where the tests and the screen reader read it, but it
      // is not printed on the paper.
      ".rf-backdrop .rf-turn{display:none;}",
      ".rf-backdrop .rf-hint{display:none;}",
      ".rf-backdrop .rf-reason{background:rgba(163,32,28,.07);border:1px solid rgba(163,32,28,.5);",
      "  border-radius:0;color:#7a2020;font-family:'Courier Prime',monospace;}",
      // Nothing in the prototype: the five stat cells, their note and the crit
      // strip are not on the approved sheet, so the sheet does not carry them.
      ".rf-backdrop .rf-stats,.rf-backdrop .rf-info,.rf-backdrop .rf-tally{display:none;}",
      // The CRITICAL stamp is an ink stamp at the foot of the figure, angled,
      // on a translucent paper wash. #26's readable 12px stays; it is not
      // scaled down, so the word still reads on a phone.
      // Issue #31/#39: the stamp sits on the log's top-right corner, 7px in from
      // the figure box's right edge. It used to be 35px in, which put its left
      // edge at -26px inside an 84px box with overflow:hidden, so the first 26px
      // were clipped and it read "TICAL". 7px leaves it 2px inside the box.
      ".rf-backdrop .rff-stamp{position:absolute;top:auto;left:auto;right:7px;bottom:46px;",
      "  z-index:3;display:inline-block;padding:2px 3px 3px;text-align:center;",
      "  font-family:'Archivo',sans-serif;font-weight:800;font-size:11px;line-height:1;",
      "  letter-spacing:.1em;color:#a3201c;background:rgba(236,228,211,.7);",
      "  border:2.5px solid #a3201c;border-radius:0;text-shadow:none;",
      "  transform:rotate(-7deg);animation:rf-slam-club 420ms cubic-bezier(.2,1.5,.5,1) 180ms both;}",
      "@keyframes rf-slam-club{from{transform:rotate(-7deg) scale(2.1);opacity:0;}",
      "  to{transform:rotate(-7deg) scale(1);opacity:1;}}",
      "@media (min-width:900px){",
      // Issue #39: on a desk the two cards fill the row and the log spans the
      // page. The 820px cap kept the phone card centred in a wide window (395px
      // at 1280x720, a 6.8% growth from 390) where the prototype has 617px.
      // Issue #45: the desk card is the prototype's size, 481 tall with a 14px
      // gutter and 14px of page margin, and the log runs the same width. The
      // phone layout below 900 is untouched.
      "  .rf-backdrop .rf-shell{max-width:none;}",
      "  .rf-backdrop .rf-duel{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;",
      "    padding:14px;grid-auto-rows:minmax(481px,auto);align-content:start;}",
      "  .rf-backdrop .rf-shell .rf-duel{min-height:509px;}",
      "  .rf-backdrop .rf-shell .rf-foot{padding:0 14px 14px;}",
      "  .rf-backdrop .rf-vsbar{display:none;}",
      "}",
      // A taller desk has room to grow the pair past the 481 floor, the way it
      // did before, so the cards still fill the page instead of leaving a gap.
      "@media (min-height:861px) and (min-width:900px){",
      "  .rf-backdrop .rf-duel{align-content:stretch;}",
      "}",
      "@media (min-width:1280px){",
      "  .rf-backdrop .rf-log{height:196px;}",
      "  .rf-backdrop .rf-namebar strong{font-size:13px;}",
      "  .rf-backdrop .rf-vitals b{font-size:11px;}",
      "  .rf-backdrop .rf-track{width:96px;height:8px;}",
      "  .rf-backdrop .rf-wlabel{width:52px;font-size:8px;}",
      "  .rf-backdrop .rf-log .rf-rows li{font-size:11.5px;}",
      "}",
      // A phone keeps the same one-row bar, the same 84px figure and the same
      // six-slot strip; it does not restack the kit or shrink the art.
      "@media (max-width:1023px){",
      "  .rf-backdrop .rf-shell .rf-head{display:flex;grid-template-areas:none;",
      "    height:38px;padding:0 8px;gap:8px;}",
      "  .rf-backdrop .rf-body .rf-board{grid-template-columns:84px minmax(0,1fr);",
      "    padding:6px;gap:6px;}",
      // Issue #28: a stacked pair on a phone is two sheets of their own height
      // on a desk that scrolls, not two halves of one screen, so the second
      // sheet and its six-slot strip cannot be clipped by the first.
      // Issue #39: the page itself is the scroller on a phone. The shell used to
      // be a 100dvh column whose duel scrolled inside a 229px window, which put
      // the log over the target card's kit strip (log y617, strip y658 to y692):
      // the strip was behind the paper and needed a scroll to be seen at all.
      // Laid out in flow, the log starts below the target card.
      "  .rf-backdrop .rf-shell{height:auto;min-height:100dvh;}",
      "  .rf-backdrop .rf-shell .rf-duel{flex:0 0 auto;overflow:visible;}",
      // The page is the scroller, so the strip it reserves for a classic
      // scrollbar would take ten pixels off the card (370 -> 360). A phone's own
      // scrolling leaves no strip at all, so the sheet keeps the width it had.
      "  .rf-backdrop{scrollbar-width:none;}",
      "  .rf-backdrop::-webkit-scrollbar{display:none;}",
      "  .rf-backdrop .rf-duel{grid-auto-rows:min-content;align-content:start;}",
      "  .rf-backdrop .rf-board > .rf-figbox{min-height:0;}",
      "  .rf-backdrop .rf-armour-set.rf-kit{grid-template-columns:repeat(6,minmax(0,1fr));}",
      "}",
      "@media (max-height:860px) and (min-width:900px){",
      "  .rf-backdrop .rf-body .rf-board{grid-template-columns:84px minmax(0,1fr);}",
      "  .rf-backdrop .rf-board > .rf-figbox{min-height:0;}",
      // Issue #45: the 481 card and the action row must share one 720 screen,
      // so the log gives back the height the card takes.
      // Issue #45 (second round): the owner wants four log lines back, about
      // 130px. The card stays 481, so the space comes from around the log: the
      // action panel puts the energy line beside its two buttons, and the page
      // margin above and below the pair comes in from 14 to 6.
      "  .rf-backdrop .rf-log{height:130px;}",
      "  .rf-backdrop .rf-duel{padding:6px 14px;}",
      "  .rf-backdrop .rf-shell .rf-duel{min-height:493px;}",
      "  .rf-backdrop .rf-shell .rf-foot{padding:0 14px 8px;}",
      "  .rf-backdrop .rf-call{flex-direction:row;align-items:center;gap:8px;}",
      "  .rf-backdrop .rf-costline{order:-1;margin-right:auto;}",
      // The result strip carries a 44px tap target, which is a phone's size.
      // On a desk the smaller button keeps the taller log and the strip on the
      // same 720 screen without a scroll.
      "  .rf-backdrop .rf-strip-acts .btn{min-height:30px;}",
      "}",
    ].join("\n");
    document.head.appendChild(s);
  }

  var STAT_LABEL = { strength: "Str", defense: "Def", speed: "Spd", dexterity: "Dex" };

  /* One number per stat. The armour set and a temp item both land here, added
     into a single percentage, because two marks on one stat read as two stats:
     +33% from the suit and +10% from the smoke is +43% of speed, not two speeds
     and not a third line to work out. The figure beside it is what the fight's
     dice actually use, so the box and the fight cannot disagree, and an
     opponent's temp item cutting your speed shows up in your own box in red. */
  function statPct(side, key) {
    return ((side.bonus && side.bonus[key]) || 0) + ((side.effects && side.effects[key]) || 0);
  }
  function statBase(side, key) {
    var b = (side.bonus && side.bonus[key]) || 0;
    return side.stats[key] / (1 + b);
  }
  function statShown(side, key) {
    return Math.round(statBase(side, key) * (1 + statPct(side, key)));
  }
  function statMark(pct) {
    var p = Math.round(pct * 100);
    if (!p) return "";
    return '<i class="rf-eff ' + (pct > 0 ? "is-up" : "is-down") + '">' +
      (p > 0 ? "+" : "") + p + "%</i>";
  }
  function stat(side, key, label) {
    return '<div class="rf-stat" data-stat="' + key + '" data-base="' + statBase(side, key) + '">' +
      "<b>" + label + "</b><span>" + num(statShown(side, key)) + "</span>" +
      statMark(statPct(side, key)) + "</div>";
  }
  /* Power is the four stats added up, so it has to move with them: a buffed card
     whose four figures no longer add to its Power reads as broken arithmetic. */
  function powerShown(side) {
    return statShown(side, "strength") + statShown(side, "defense") +
      statShown(side, "speed") + statShown(side, "dexterity");
  }

  function effectText(eff, key) {
    var v = Math.round(eff[key] * 100);
    return (STAT_LABEL[key] || key) + " " + (v > 0 ? "+" : "") + v + "%";
  }
  function effectLine(side) {
    var eff = side.effects || {}, keys = [], k, i;
    for (k in eff) if (eff[k]) keys.push(k);
    if (!keys.length) return "";
    var parts = [];
    for (i = 0; i < keys.length; i++) parts.push(effectText(eff, keys[i]));
    return '<p class="rf-eff-note ' + (eff[keys[0]] > 0 ? "is-up" : "is-down") + '">' +
      esc(side.effect || "Temp item") + ": " + esc(parts.join(" \u00b7 ")) + "</p>";
  }

  /* Torn's strip: four boxes, one under the other, each a label plate over a
     silhouette over the name. Empty boxes stay visible - a bare lane is
     information, and "Unknown" told the player nothing. */
  /* Issue #21: a weapon row, not a box. The label sits small over the name, the
     name takes the full ink and never truncates, and the weapon's own art is a
     large faded picture anchored to the right edge of the row. No damage numbers
     on the row: the log and the tally carry the numbers. */
  function gearBox(b, who) {
    var cls = "rf-gearbox rf-wrow" + (b.filled ? "" : " is-empty") + (b.hand ? " is-hand" : "") +
      (b.compact ? " is-compact" : "") + (b.kind ? " is-" + b.kind : "");
    // Issue #26: your four rows are buttons, not divs with a click listener, so
    // focus, Enter and Space are the platform's rather than something bolted on.
    // The target's rows stay read-only text. A row swings only while it is live,
    // which is what the disabled state carries.
    var mine = who === "me", tag = mine ? "button" : "div";
    return "<" + tag + ' class="' + cls + '" data-lane="' + esc(b.slot) + '"' +
      (mine ? ' type="button" disabled' : "") +
      (b.color ? ' style="--gc:' + b.color + '"' : "") + ">" +
      '<span class="rf-gearbox-art rf-wart">' + (b.art || glyph(b.icon)) + "</span>" +
      '<span class="rf-wbody">' +
        '<span class="rf-gearbox-label rf-wlabel">' + esc(String(b.label || "").toUpperCase() === "TEMPORARY" ? "TEMP" : String(b.label || "").toUpperCase()) + "</span>" +
        '<span class="rf-gearbox-name rf-wname">' + esc(b.name) + "</span>" +
      "</span>" +
      "</" + tag + ">";
  }

  function glyph(key) {
    var fn = window.__rift && window.__rift.icon;
    return fn ? fn(key, 46) : "";
  }

  /* How many of the six armour boxes have something in them: the number beside
     "Armour" is the pieces you are wearing, not the suit's rating. */
  function armourWorn(side) {
    var slots = (side && side.armourSlots) || [], n = 0, i;
    for (i = 0; i < slots.length; i++) if (slots[i].filled) n++;
    return n;
  }

  /* The six slots of the gear strip, in the order a body is dressed: head,
     suit, chest, hands, legs, feet. A filled slot carries the piece's own
     picture faded behind its label and name; an empty one stays visible, because
     a bare slot is information. */
  var KIT_ORDER = ["helmet", "coat", "chest", "gloves", "trousers", "boots"];
  var KIT_LABEL = { helmet: "Head", coat: "Suit", chest: "Chest", gloves: "Hands", trousers: "Legs", boots: "Feet" };

  function kitStrip(side) {
    var slots = (side && side.armourSlots) || [], by = {}, i;
    for (i = 0; i < slots.length; i++) by[slots[i].slot] = slots[i];
    var out = [];
    for (i = 0; i < KIT_ORDER.length; i++) {
      var key = KIT_ORDER[i];
      var b = by[key] || (key === "coat" && (by.suit || by.armor)) ||
        { name: "Empty", art: "", icon: "armory", filled: false };
      // Issue #28: an empty slot is the label and a dash, which is what the
      // approved sheet draws; the word "Empty" is not on it.
      out.push('<div class="rf-kslot' + (b.filled ? "" : " is-empty") + '" data-kit="' + key + '">' +
        '<span class="rf-kart">' + (b.art || glyph(b.icon)) + "</span>" +
        '<span class="rf-klabel">' + esc(String(KIT_LABEL[key]).toUpperCase()) + "</span>" +
        '<span class="rf-kname">' + (b.filled ? esc(b.name || "") : "-") + "</span></div>");
    }
    return out.join("");
  }

  function card(side, kind) {
    var banner = preview.blockSide === kind && preview.reason
      ? '<div class="rf-banner">' + esc(preview.reason) + "</div>" : "";
    // Issue #31: the approved card carries neither of these lines. `Battle
    // stats 40` under the name row and `Energy 100 / 100` under the lanes were
    // 32px of header the prototype does not have, and that 32px per card is
    // what pushed the kit strip and the CRITICAL stamp behind the ACTION panel
    // on a phone.
    return '<article class="rf-side is-' + kind + '">' +
      // The half's own header: who, how strong, and how much life is left under
      // it - the same three things the reference puts on its top line.
      '<div class="rf-namebar">' +
        '<span class="rf-tag">' + (kind === "me" ? "You" : "Target") + "</span>" +
        "<strong>" + esc(side.name) + "</strong>" +
        "<em>Lv " + side.level + "</em>" +
        '<div class="rf-vitals" data-rf="hp">' +
          "<b>" + num(side.hp) + " / " + num(side.maxHp) + "</b>" +
          '<span class="rf-track"><i class="rf-chip" style="width:' +
            width(side.hp / Math.max(1, side.maxHp)) + '"></i><i class="rf-fill" style="width:' +
            width(side.hp / Math.max(1, side.maxHp)) + '"></i></span>' +
        "</div>" +
      "</div>" + '<div class="rf-alert">' + banner + "</div>" +
      '<div class="rf-body">' +
        // Issue #21: the body on the left, the four weapon rows beside it from
        // the figure's edge to the card's edge, and the six-slot gear strip
        // under the pair.
        '<div class="rf-board">' +
          '<div class="rf-figbox">' +
            '<div class="rf-fig" data-fig="' + kind + '" data-side="' + kind + '"></div>' +
            '<span class="rf-figcap">' + (kind === "me" ? "You" : esc(side.name)) + "</span>" +
          "</div>" +
          '<div class="rf-gear">' + side.slots.map(function (b) { return gearBox(b, kind); }).join("") + "</div>" +
        "</div>" +
        // The suit count and the strip: six real slots, each with the piece's
        // own picture faded behind its name.
        '<div class="rf-armour" title="Armour pieces worn"><span>Gear</span><em>' +
          num(armourWorn(side)) + " / 6</em></div>" +
        '<div class="rf-armour-set rf-kit">' + kitStrip(side) + "</div>" +
      "</div>" +
      '<div class="rf-info">' +
        '<div class="rf-stats">' +
          stat(side, "strength", "Str") + stat(side, "defense", "Def") +
          stat(side, "speed", "Spd") + stat(side, "dexterity", "Dex") +
          '<div class="rf-stat"><b>Power</b><span data-power="1">' + num(powerShown(side)) + "</span></div>" +
        "</div>" + effectLine(side) +
      "</div>" +
      // The strip at the foot is the last critical's damage and nothing else:
      // one figure, centred, lit in the card's own colour, swapped the moment a
      // newer crit lands on that side.
      '<div class="rf-tally" title="Last critical damage">' +
        '<b data-rf="' + (kind === "me" ? "critDmg" : "theirCritDmg") + '" aria-label="Last critical damage">0</b>' +
      "</div>" +
    "</article>";
  }

  /* The two halves are built from different things - an energy line here, an
     empty one there, a longer name, a warning banner on one side only - and any
     difference in the rows above the weapon boxes walks every box on that card
     out of step with its twin. So those rows are measured once and both cards
     are given the taller height, which puts the first box on the same line
     whatever is written above it. */
  function matchHalves() {
    if (!shell) return;
    var cards = shell.querySelectorAll(".rf-duel > .rf-side");
    if (cards.length < 2) return;
    // The namebar sits outside the body grid; the six armour boxes sit inside it
    // and their height is what is left over, so levelling them levels the four
    // lanes above them as well. The stack under the body is levelled for the
    // same reason: a buff chip or a cover note adds a line to one card only,
    // and that line used to be paid for out of that card's four lanes.
    var rows = [".rf-namebar", ".rf-alert", ".rf-armour-set", ".rf-info"], pass, i, k;
    for (pass = 0; pass < rows.length; pass++) {
      var found = [], tallest = 0;
      for (i = 0; i < cards.length; i++) {
        var row = el(rows[pass], cards[i]);
        if (!row) { found = []; break; }
        row.style.height = "";
        found.push(row);
      }
      for (i = 0; i < found.length; i++) {
        var h = found[i].getBoundingClientRect().height;
        if (h > tallest) tallest = h;
      }
      if (!tallest) continue;
      // A height, not a floor: the blank line under the target name is a hair
      // taller than the player energy line, and a min-height cannot pull a row
      // back down to its twin. The taller of the two is never smaller than
      // either, so nothing is ever clipped by this.
      for (k = 0; k < found.length; k++) found[k].style.height = tallest + "px";
    }
  }

  /* Issue #21: the two bodies and the clock. The figure module is the page's
     own (src/figure.js, shipped as /figure.js); if it is not there the fight
     still runs and the boxes simply stay paper. */
  var figs = { me: null, them: null };
  var clockTimer = null, fightStarted = 0, armFlip = 0, legFlip = 0;

  var ZONE_OF = [
    [/the head|the throat|the heart/i, "head"],
    [/the chest/i, "chest"],
    [/the stomach|the groin/i, "stomach"],
    [/an arm|a hand/i, "arm"],
    [/a leg|a foot/i, "leg"]
  ];

  // Where a logged swing landed, read off the words the engine already prints.
  // An arm or a leg alternates sides so two hits in a row do not stack on the
  // same limb.
  function zoneOf(line) {
    for (var i = 0; i < ZONE_OF.length; i++) {
      if (ZONE_OF[i][0].test(line)) {
        var z = ZONE_OF[i][1];
        if (z === "arm") { armFlip += 1; return armFlip % 2 ? "armL" : "armR"; }
        if (z === "leg") { legFlip += 1; return legFlip % 2 ? "legL" : "legR"; }
        return z;
      }
    }
    return "";
  }

  function mountFigures() {
    figs = { me: null, them: null };
    if (!window.RiftFigure || !shell) return;
    var sides = ["me", "them"], i;
    for (i = 0; i < sides.length; i++) {
      var host = el('.rf-side.is-' + sides[i] + ' [data-fig]', shell);
      if (host) figs[sides[i]] = window.RiftFigure.create(host, { label: sides[i] === "me" ? "You" : "Target" });
    }
  }

  function clockText(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
  }

  function setPhase(word) {
    var box = el('.rf-head [data-rf="phase"]', shell);
    if (box && word) box.textContent = word;
  }

  function paintClock() {
    if (!shell) return;
    var box = el('.rf-head [data-rf="clock"]', shell);
    if (box) box.textContent = clockText(fightStarted ? Date.now() - fightStarted : 0);
    var round = el('.rf-head [data-rf="round"]', shell);
    if (round && live) round.textContent = "ROUND " + (Math.max(1, live.round) < 10 ? "0" : "") + Math.max(1, live.round);
  }

  function startClock() {
    stopClock();
    fightStarted = Date.now();
    paintClock();
    clockTimer = setInterval(paintClock, 500);
  }

  function stopClock() {
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
  }

  /* Issue #33: a crit jolts the cards. Measured on the approved prototype frame
     by frame at 25fps, both cards and the VS divider move as one block by +2,
     -1, 0, +1, -2, +2, -2, +2, -1, +1, 0 pixels over eleven 40ms frames - 0.44s
     - while the header strip and the log panel do not move at all. The same
     curve lands at the WON moment, so the block is what is translated, and the
     sheet's own reduced-motion rule is honoured. */
  var JOLT = [2, -1, 0, 1, -2, 2, -2, 2, -1, 1, 0];
  var joltTimer = 0;
  function jolt() {
    if (!shell) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var block = el(".rf-duel", shell);
    if (!block) return;
    if (joltTimer) { clearInterval(joltTimer); joltTimer = 0; }
    var i = 0;
    block.style.transform = "";
    joltTimer = setInterval(function () {
      if (!block.isConnected || i >= JOLT.length) {
        clearInterval(joltTimer); joltTimer = 0;
        block.style.transform = "";
        return;
      }
      block.style.transform = "translateY(" + JOLT[i] + "px)";
      i++;
    }, 40);
  }

  // One logged swing on the body: the glow, the cross, the damage, and a ring
  // when it was a critical. A miss lights nothing, it only takes its own row.
  function hitOn(line) {
    if (!line || /miss/i.test(line)) return;
    var m = /for (\d+)/.exec(line);
    var crit = /critical/i.test(line);
    var side = /^You /.test(line) ? "them" : "me";
    var fig = figs[side];
    if (!fig) return;
    fig.flash(zoneOf(line) || "chest", { dmg: m ? Number(m[1]) : null, crit: crit });
    if (crit) jolt();
  }

  function open(id) {
    openedId = id || "";
    var a = fightApi();
    if (!a || !state()) return false;
    preview = a.preview(id);
    if (!preview) return false;
    rivalId = id;
    running = false;
    phase = "ready";
    live = null;
    startedAt = 0;
    css();
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    backdrop = document.createElement("div");
    backdrop.className = "rf-backdrop";
    backdrop.innerHTML = '<div class="rf-shell">' +
      // A page bar, not a dialog title: back arrow, whose fight this is, the
      // odds, the clock and what the attack costs.
      '<header class="rf-head">' +
        // Issue #21: the bar carries the city mark, what round this is and what
        // it is doing, and a clock that runs for as long as the fight does.
        '<div class="rf-brand"><span class="rf-mark">/</span><span class="rf-word">RIFT CITY</span></div>' +
        '<div class="rf-round"><b data-rf="round">ROUND 01</b><span data-rf="phase">READY</span></div>' +
        '<button class="rf-x" type="button" data-rf="close" aria-label="Back to the street">\u2190</button>' +
        '<div class="rf-title"><h2 id="rf-title">' + esc(preview.them.name) + "</h2></div>" +
        '<div class="rf-grow"></div>' +
        '<div class="rf-clock"><b data-rf="clock">0:00</b><span>clock</span></div>' +
        '<div class="rf-mid"><span class="rf-vs">VS</span>' +
          '<div class="rf-odds"><b>' + preview.odds + "%</b><span>odds</span></div>" +
        "</div>" +
        '<div class="rf-turns"><span>Turn</span><b>0 / ' + (fightApi() ? fightApi().maxTurns : 25) + '</b></div>' +
        '<div class="rf-cost"><span>Energy</span><b>' + preview.cost + "</b></div>" +
      "</header>" +
      '<div class="rf-duel">' +
        card(preview.me, "me") +
        // Issue #21: a dashed VS between the two halves on a phone, a column
        // divider on a desktop.
        '<div class="rf-vsbar"><span>VS</span></div>' +
        card(preview.them, "them") +
      "</div>" +
      '<div class="rf-foot">' +
        '<section class="rf-log" aria-label="Fight log">' +
          '<header class="rf-log-head"><span>Action</span><span>Time</span></header>' +
          '<ol class="rf-rows"><li class="rf-empty">Nothing thrown yet. Press Solo attack.</li></ol>' +
        "</section>" +
        '<section class="rf-call">' +
          '<div class="rf-call-row">' +
            '<button class="btn btn-primary btn-lg btn-full" type="button" data-rf="fight"' +
              (preview.ready ? "" : " disabled") + ">Solo attack</button>" +
            // Issue #31: the second control the prototype puts beside it. It is
            // live only while the fight is; before that, backing out is the
            // back arrow's job.
            '<button class="btn rf-flee" type="button" data-rf="flee" disabled>Flee</button>' +
          "</div>" +
          // Issue #31: the card stopped printing the energy line the prototype
          // does not carry, so what a swing costs and what is left sits here,
          // on the panel that spends it.
          '<p class="rf-costline">Energy <b>' + num(preview.me.energy) + " / " + num(preview.me.maxEnergy) +
            "</b> <span>\u00b7 " + preview.cost + " a swing</span></p>" +
          // The temp row is not tappable (issue #21), so the throw lives here.
          '<button class="btn rf-throw" type="button" data-rf="throw" hidden>Throw ' +
            esc((preview.me.slots.filter(function (s) { return s.slot === "temp"; })[0] || {}).name || "temp item") +
          "</button>" +
          '<p class="rf-reason"' + (preview.ready ? " hidden" : "") + ">" + esc(preview.reason) + "</p>" +
          '<p class="rf-turn" hidden></p>' +
          '<p class="rf-hint">Each lane shows what you have equipped in it, and the orange edge marks the one that deals the damage. ' +
            "The six boxes under Armour are the suit, helmet, chest, gloves, boots and trousers: the coat the armory " +
            "made you or the suit off the shelf in the first one, three boxes to a row. " +
            "Swing a lane, throw your temp item, and watch the two bars.</p>" +
        "</section>" +
      "</div></div>";
    document.body.appendChild(backdrop);
    shell = backdrop.firstChild;
    matchHalves();
    mountFigures();
    startClock();
    setPhase("READY");
    window.addEventListener("resize", matchHalves);
    backdrop.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    var focus = el(preview.ready ? '[data-rf="fight"]' : '[data-rf="close"]', shell);
    if (focus && focus.focus) focus.focus();
    return true;
  }

  /* Nothing is allowed to leave a finished fight on screen: every card goes,
     whatever else fails on the way out. */
  function dismissResult() {
    var cards = document.querySelectorAll(".rf-result"), i;
    for (i = 0; i < cards.length; i++) {
      if (cards[i].parentNode) cards[i].parentNode.removeChild(cards[i]);
    }
  }

  function close() {
    stopCover();
    stopClock();
    if (figs.me) figs.me.destroy();
    if (figs.them) figs.them.destroy();
    figs = { me: null, them: null };
    dismissResult();
    if (window.__riftGroup && window.__riftGroup.withdraw) {
      try { window.__riftGroup.withdraw(); } catch (e) {}
    }
    if (timer) { clearTimeout(timer); timer = null; }
    if (joltTimer) { clearInterval(joltTimer); joltTimer = 0; }
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", matchHalves);
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    backdrop = null; shell = null; rivalId = null; preview = null; running = false;
    phase = "ready"; live = null;
  }

  function onKey(e) {
    if (groupHolds()) return;
    if (e.key === "Escape" || e.keyCode === 27) {
      if (phase === "live") fleeNow(); else close();
      return;
    }
    // Issue #26: a lane is a real button, so Enter and Space swing the weapon it
    // holds - a switch mid-fight is possible from the keyboard alone, and the
    // next log row is what names the weapon that landed.
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar" || e.keyCode === 13 || e.keyCode === 32) {
      var lane = e.target && e.target.closest ? e.target.closest("[data-pick]") : null;
      if (!lane) return;
      e.preventDefault();
      choose(lane.getAttribute("data-pick"));
    }
  }

  function onClick(e) {
    if (e.target === backdrop) {
      if (phase !== "live") close();
      return;
    }
    // A weapon box is a button while it is your turn: clicking it swings it.
    var pick = e.target && e.target.closest ? e.target.closest("[data-pick]") : null;
    if (pick) { choose(pick.getAttribute("data-pick")); return; }
    var toss = e.target && e.target.closest ? e.target.closest('[data-rf="throw"]') : null;
    if (toss) { choose("temp"); return; }
    var b = e.target && e.target.closest ? e.target.closest("[data-rf]") : null;
    if (!b) return;
    var what = b.getAttribute("data-rf");
    // While the fight is live the X and Flee both take the roll: shutting the
    // screen is what walking away means, and walking away is no longer certain.
    // A finished fight always closes: the card is the page's own way out and
    // must not depend on the phase the last round happened to leave behind.
    if (what === "close" && el(".rf-result", backdrop)) close();
    else if (what === "flee" || what === "close") { if (phase === "live") fleeNow(); else close(); }
    // Issue #43: the same button starts the fight and, once the fight is live,
    // swings - so a press on it always moves the fight on.
    else if (what === "fight") { if (phase === "live") swingNow(); else fight(); }
  }

  function say(message) {
    if (!shell) return;
    var box = el(".rf-reason", shell);
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }

  function row(list, text, when, tone) {
    var empty = el(".rf-empty", list);
    if (empty) list.removeChild(empty);
    var li = document.createElement("li");
    var cls = [], crit = /critical/i.test(text), miss = /miss/i.test(text);
    if (tone) cls.push("is-" + tone);
    if (crit) cls.push("is-crit");
    if (miss) cls.push("is-miss");
    if (cls.length) li.className = cls.join(" ");
    var line = document.createElement("span");
    line.textContent = text;
    // Issue #28: a crit wears its tag in paper on red. A miss is the dim row
    // and the grey crosshair with no word on it, which is the approved sheet.
    if (crit) {
      var tag = document.createElement("i");
      tag.className = "rf-tagword";
      tag.textContent = "CRIT";
      line.appendChild(tag);
    }
    var time = document.createElement("time");
    time.textContent = when;
    li.appendChild(line);
    li.appendChild(time);
    list.appendChild(li);
    list.scrollTop = list.scrollHeight;
  }

  /* The fight on this screen is a live session, not one finished call: pressing
     Solo attack opens it and then every click on a weapon box resolves that
     swing and the target's reply. send() is the whole API surface it needs. */
  function send(action, body, done) {
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: action,
        targetId: body && body.targetId,
        lane: body && body.lane
      })
    }).then(function (r) { return r.json(); }).then(done).catch(function () {
      done({ error: "That did not go through." });
    });
  }

  function fight() {
    if (groupHolds()) return;
    if (running || phase !== "ready" || !rivalId || !preview || !preview.ready) return;
    running = true;
    var btn = el(".rf-call .btn", shell);
    if (btn) { btn.disabled = true; btn.textContent = "Stepping up\u2026"; }
    startedAt = Date.now();
    send("fightStart", { targetId: rivalId }, function (res) {
      if (!res || res.error) {
        running = false;
        if (btn) { btn.disabled = false; btn.textContent = "Solo attack"; }
        say((res && res.error) || "That did not work.");
        return;
      }
      beginLive(res.result);
    });
  }

  /* Issue #43: one press, one swing. The button swings the first lane that can
     swing, in the order the card carries them, and says so if none can. */
  function swingNow() {
    if (groupHolds()) return;
    if (running || phase !== "live" || !live) return;
    var lanes = live.lanes || [], i;
    for (i = 0; i < lanes.length; i++) {
      if (lanes[i].ready && lanes[i].lane !== "temp") { choose(lanes[i].lane); return; }
    }
    say("No weapon is ready to swing. Flee or wait out the smoke.");
  }

  var coverUntil = 0, coverTimer = null;
  function groupHolds() {
    return !!(window.__riftGroup && window.__riftGroup.active && window.__riftGroup.active());
  }

  /* The smoke is a clock now, not a count of swings: the badge in the middle of
     the bar says how many seconds of cover are left and ticks down while you
     stand there deciding. The moment it reaches zero the badge comes off the
     bar and the buff comes off both cards on the same tick. */
  function paintCover(left) {
    if (!shell) return;
    var mid = el(".rf-mid", shell);
    if (!mid) return;
    var badge = el(".rf-smoke", shell);
    if (!(left > 0)) {
      if (badge && badge.parentNode) badge.parentNode.removeChild(badge);
      return;
    }
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "rf-smoke";
      mid.appendChild(badge);
    }
    badge.innerHTML = "<b>" + left + "s</b><span>smoke</span>";
  }
  function tickCover() {
    if (!shell) return;
    var left = Math.max(0, coverUntil - Date.now());
    paintCover(Math.ceil(left / 1000));
    if (left > 0) return;
    stopCover();
    dropCover("me");
    if (phase === "live" && live) { markLanes(live); setTurn(); }
  }
  function startCover(until) {
    coverUntil = until || 0;
    if (coverTimer) { clearInterval(coverTimer); coverTimer = null; }
    tickCover();
    if (coverUntil) coverTimer = setInterval(tickCover, 250);
  }
  function stopCover() {
    if (coverTimer) { clearInterval(coverTimer); coverTimer = null; }
    coverUntil = 0;
  }

  /* The share the grenade put on the numbers goes with the grenade: the boxes
     are put back to the suit's percentages on the tick the badge goes, so they
     never keep claiming cover that has run out. */
  function dropCover(side) {
    var api = fightApi(), buff = api && api.tempBuff ? api.tempBuff() : null;
    if (!buff || !live || !live.effects) return;
    var other = side === "me" ? "them" : "me";
    var give = buff[side] || {}, take = buff[other] || {}, k;
    var mine = live.effects[side] || (live.effects[side] = {});
    var theirs = live.effects[other] || (live.effects[other] = {});
    for (k in give) mine[k] = 0;
    for (k in take) theirs[k] = 0;
    paintEffects(live);
  }

  /* From here the call box is a Flee button: walking away spends the attack but
     settles nothing, exactly like leaving a street mid-scrap. */
  function beginLive(view) {
    if (!view) { running = false; return; }
    phase = "live";
    setPhase("ATTACKING");
    // Issue #31: the two controls keep their own jobs now. The primary stops
    // being a fight once the fight is running, and the Flee beside it wakes up.
    // Issue #43: the start button kept the label fight() put on it, so it read
    // "Stepping up..." for the whole fight and that read as a stuck control.
    // It is the fight's own control now: markLanes writes the label, and the
    // click is routed by the phase - ready starts the fight, live swings the
    // first ready lane.
    var btn = el('.rf-call [data-rf="fight"]', shell);
    if (btn) btn.disabled = true;
    var out = el('.rf-call [data-rf="flee"]', shell);
    if (out) out.disabled = false;
    var hint = el(".rf-hint", shell);
    if (hint) {
      hint.textContent = "Your turn: click a weapon box to swing it, and the target answers every swing. " +
        "The temp box throws whatever you loaded from the Items page instead of swinging. " +
        "The fight ends when one of you goes down. Flee is a gamble: a good break gets you " +
        "out with nothing won, a bad one leaves your back to a swinging target.";
    }
    applyView(view);
    if (window.__riftGroup) window.__riftGroup.offer(rivalId, function () { return live; });
  }

  /* Issue #26/#21: this is the mid-fight weapon switch. Clicking a lane sets
     that lane as this swing's weapon; the engine resolves the swing at once and
     every row it writes names the weapon that landed the strike, for both
     sides, so a switch is visible in the log as the next row carrying the new
     name. There is no "equip for next turn" step here: a lane is the swing. */
  function choose(lane) {
    if (groupHolds()) return;
    if (running || phase !== "live" || !lane) return;
    running = true;
    markLanes({ lanes: [] });           // no second swing until this one lands
    setTurn("The exchange\u2026");
    send("fightTurn", { lane: lane }, function (res) {
      if (!res || res.error) {
        running = false;
        say((res && res.error) || "That did not go through.");
        if (live) { markLanes(live); setTurn(); }
        return;
      }
      applyView(res.result);
    });
  }

  /* Flee goes through the fight's own dice instead of just shutting the screen: a
     good roll walks you out with nothing gained, a bad one hands them a free swing
     at your back and leaves you in the fight you were trying to leave. */
  function fleeNow() {
    if (groupHolds()) return;
    if (running || phase !== "live" || !live) return;
    running = true;
    markLanes({ lanes: [] });
    setTurn("Breaking for the alley\u2026");
    send("fightFlee", {}, function (res) {
      if (!res || res.error) {
        running = false;
        say((res && res.error) || "That did not work.");
        if (live) { markLanes(live); setTurn(); }
        return;
      }
      applyView(res.result);
    });
  }

  /* Only the lanes that can actually swing are clickable, and only on your turn:
     an empty lane has nothing to hit with, so it stays a read-out. */
  function markLanes(view) {
    if (!shell) return;
    var ready = {}, lanes = (view && view.lanes) || [], i;
    for (i = 0; i < lanes.length; i++) if (lanes[i].ready) ready[lanes[i].lane] = true;
    var toss = el('.rf-call [data-rf="throw"]', shell);
    if (toss) toss.hidden = !(phase === "live" && ready.temp);
    // Issue #43: the button at the head of the panel says what it will do. It
    // swings the first ready lane while the fight is live and it is your turn,
    // and it says "Stepping up..." only while a request is in the air.
    var main = el('.rf-call [data-rf="fight"]', shell);
    if (main && phase === "live") {
      var swingLane = null, j;
      for (j = 0; j < lanes.length; j++) {
        if (lanes[j].ready && lanes[j].lane !== "temp") { swingLane = lanes[j].lane; break; }
      }
      main.disabled = !(!running && swingLane);
      main.textContent = (!running && swingLane) ? "Solo attack" : "Stepping up\u2026";
    }
    var boxes = shell.querySelectorAll(".rf-side.is-me .rf-gear > .rf-gearbox");
    for (i = 0; i < boxes.length; i++) {
      var box = boxes[i], lane = box.getAttribute("data-lane");
      // Issue #21: the temp row is not a weapon you can equip, so it is not
      // tappable. The throw gets its own button in the call box instead.
      var on = phase === "live" && !!ready[lane] && lane !== "temp";
      // A button is focusable and keys itself only while it can swing.
      if (box.tagName === "BUTTON") box.disabled = !on;
      if (on) {
        box.classList.add("is-live");
        box.setAttribute("data-pick", lane);
        box.setAttribute("title", "Swing the weapon in this lane");
      } else {
        box.classList.remove("is-live");
        box.removeAttribute("data-pick");
        box.removeAttribute("title");
      }
    }
  }

  function setTurn(text) {
    var line = el(".rf-turn", shell);
    if (!line) return;
    if (text) { line.textContent = text; line.hidden = false; return; }
    if (phase !== "live" || !live) { line.hidden = true; return; }
    line.hidden = false;
    var mine = Math.ceil(Math.max(0, coverUntil - Date.now()) / 1000);
    line.textContent = "Round " + Math.max(1, live.round) + " \u00b7 your turn" +
      (mine > 0 ? " \u00b7 smoke " + mine + "s left" : "") +
      (live.theirCover > 0 ? " \u00b7 " + live.theirCover + "s of theirs" : "");
  }

  /* The life bar walks down with the log. The fight arrives a round at a time,
     but a bar that only moves once the round is over reads as a freeze, so every
     line lands with the life totals it left behind. */
  function life(side, hp, max) {
    var box = el('.rf-side.is-' + side + ' [data-rf="hp"]', shell);
    if (!box) return;
    var fill = box.querySelector(".rf-fill"), figure = box.querySelector("b");
    var chip = box.querySelector(".rf-chip");
    var capped = Math.max(0, Math.min(max, hp));
    var next = width(capped / Math.max(1, max));
    if (chip && fill && fill.style.width && fill.style.width !== next) chip.style.width = fill.style.width;
    if (fill) fill.style.width = next;
    if (figure) figure.textContent = num(capped) + " / " + num(max);
    // A bar that turns red under a third is the only warning the panel gives.
    if (box.classList) box.classList.toggle("is-low", capped / Math.max(1, max) <= 0.34);
  }

  // Issue #39: the prototype lands a strike about every 1.1s (nine of them, from
  // 1200ms to 10300ms), so a row is a second of reading and not a tenth of one.
  // The harness plays the same rows compressed through window.__riftRowMs: it
  // waits on the rows arriving, never on the clock, so the speed it plays at
  // cannot change what it checks. The shipped value is the prototype's.
  var ROW_MS = 1100;
  function rowGap() {
    var fast = Number(window.__riftRowMs);
    return fast > 0 ? fast : ROW_MS;
  }

  function playLines(lines, trace, view, done) {
    var list = el(".rf-rows", shell), i = 0;
    if (!list) { done(); return; }
    (function step() {
      if (!shell || !list) return;
      if (i >= lines.length) { done(); return; }
      var at = trace && trace[i], line = lines[i];
      i++;
      if (at) {
        life("me", at.you, view.maxHp);
        life("them", at.them, view.theirMaxHp);
      }
      row(list, line, ((Date.now() - startedAt) / 1000).toFixed(1) + "s", /^You /.test(line) ? "you" : "them");
      hitOn(line);
      timer = setTimeout(step, rowGap());
    })();
  }

  /* The buff lasts exactly as long as the cover does, so the green and the red
     are repainted from the round that just landed instead of left saying what
     was true when the card was drawn. */
  function paintEffects(view) {
    if (!shell || !view) return;
    var sides = ["me", "them"], i, k;
    for (i = 0; i < sides.length; i++) {
      var side = sides[i], cardEl = el(".rf-side.is-" + side, shell);
      if (!cardEl) continue;
      var eff = (view.effects && view.effects[side]) || {};
      // The armour's share of the percentage is fixed for the life of the card;
      // only the temp half moves, so the two are added up again on every round
      // and the figure under them is rebuilt from the base it started at.
      var bonus = (preview && preview[side] && preview[side].bonus) || {};
      var cells = cardEl.querySelectorAll(".rf-stat[data-stat]");
      var power = 0;
      for (var c = 0; c < cells.length; c++) {
        var key = cells[c].getAttribute("data-stat");
        var base = Number(cells[c].getAttribute("data-base")) || 0;
        var pct = (bonus[key] || 0) + (eff[key] || 0), shown = Math.round(base * (1 + pct));
        power += shown;
        var figure = cells[c].querySelector("span");
        if (figure) figure.textContent = num(shown);
        var mark = cells[c].querySelector(".rf-eff"), value = Math.round(pct * 100);
        if (!value) {
          if (mark && mark.parentNode) mark.parentNode.removeChild(mark);
          continue;
        }
        if (!mark) {
          mark = document.createElement("i");
          cells[c].appendChild(mark);
        }
        mark.className = "rf-eff " + (pct > 0 ? "is-up" : "is-down");
        mark.textContent = (pct > 0 ? "+" : "") + value + "%";
      }
      var powerCell = el("[data-power]", cardEl);
      if (powerCell) powerCell.textContent = num(power);
      var keys = [];
      for (k in eff) if (eff[k]) keys.push(k);
      var note = el(".rf-eff-note", cardEl);
      if (!keys.length) {
        if (note && note.parentNode) note.parentNode.removeChild(note);
        continue;
      }
      if (!note) {
        var stats = el(".rf-stats", cardEl);
        if (!stats || !stats.parentNode) continue;
        note = document.createElement("p");
        stats.parentNode.insertBefore(note, stats.nextSibling);
      }
      var parts = [];
      for (c = 0; c < keys.length; c++) parts.push(effectText(eff, keys[c]));
      note.className = "rf-eff-note " + (eff[keys[0]] > 0 ? "is-up" : "is-down");
      note.textContent = (view.effect || "Temp item") + ": " + parts.join(" \u00b7 ");
    }
    // A chip that just appeared made the block taller on one side; the lanes
    // are put back on their shared grid on the same tick, before it is painted.
    matchHalves();
  }

  /* The two bars at the foot of the halves: what the fight has paid you so far,
     and what it has cost you - the reference's WON and HIT, driven by the same
     round the bars above them just drew. */
  /* The turn budget, the way Torn counts it: a fight is 25 turns and both of you
     spend them, so the badge says how many the session has used and the colour
     turns when the last few are left. */
  function paintTurns(view) {
    if (!shell) return;
    var box = el(".rf-turns", shell);
    if (!box) return;
    var cap = (fightApi() && fightApi().maxTurns) || 25;
    var used = Math.max(0, Math.min(cap, (view && view.round) || 0));
    var b = box.querySelector("b");
    if (b) b.textContent = used + " / " + cap;
    box.className = "rf-turns" + (cap - used <= 5 ? " is-low" : "");
  }

  /* The strip carries one figure: the damage of the last crit that landed on
     that side. It is replaced, never added to. The count of crits is kept apart
     from the figure only so a crit for the same damage as the one before it
     still flashes - the strip has to show that a new one landed. */
  function critFigure(node, n, seq) {
    if (!node) return;
    var next = Math.max(0, Math.round(n || 0));
    var mark = String(seq == null ? "" : seq);
    var fresh = node.getAttribute("data-crit") !== mark;
    if (node.textContent !== String(next)) node.textContent = next;
    node.setAttribute("data-crit", mark);
    if (!fresh || !next) return;
    node.classList.remove("is-hit");
    void node.offsetWidth;
    node.classList.add("is-hit");
  }
  function paintTally(view) {
    if (!shell || !view) return;
    critFigure(el('.rf-side.is-me [data-rf="critDmg"]', shell), view.critDmg, view.critSeq);
    critFigure(el('.rf-side.is-them [data-rf="theirCritDmg"]', shell), view.theirCritDmg, view.theirCritSeq);
  }

  /* A temp item is spent the moment it is thrown, so the box it was carried in
     goes back to being an empty lane: nothing on the card should still claim you
     are holding a grenade you just threw. */
  function blankTemp(cardEl) {
    var box = cardEl && el('.rf-gear > .rf-gearbox[data-lane="temp"]', cardEl);
    if (!box || box.classList.contains("is-empty")) return;
    // Issue #26: the row keeps its furniture when it empties; it is a button on
    // your side, so it is disabled rather than left focusable with no weapon.
    box.className = "rf-gearbox rf-wrow is-empty";
    if (box.tagName === "BUTTON") box.disabled = true;
    box.removeAttribute("data-pick");
    box.removeAttribute("role");
    box.removeAttribute("tabindex");
    box.innerHTML = '<span class="rf-gearbox-label">Temporary</span>' +
      '<span class="rf-gearbox-art"></span>' +
      '<span class="rf-gearbox-foot"><span class="rf-gearbox-name">Empty</span></span>';
  }
  function paintTemp(view) {
    if (!shell || !view) return;
    var lanes = view.lanes || [], i, temp = null;
    for (i = 0; i < lanes.length; i++) if (lanes[i].lane === "temp") temp = lanes[i];
    if (temp && !temp.ready) blankTemp(el(".rf-side.is-me", shell));
    if (view.theirThrown) blankTemp(el(".rf-side.is-them", shell));
  }

  /* The bars land on the totals the round ended with, whatever the log skipped. */
  // Issue #46: the call panel printed the energy the fight opened with, so the
  // line disagreed with the header after the first swing. It is painted from
  // the player's own figure every time the view lands.
  function paintEnergy() {
    var b = el(".rf-costline b", shell);
    if (!b) return;
    var r = window.__rift, s = r && r.state;
    if (!s || !s.player) return;
    var max = preview && preview.me ? preview.me.maxEnergy : 0;
    b.textContent = num(Math.max(0, Math.round(s.player.energy))) + " / " + num(max);
  }

  function settleView(view) {
    live = view;
    paintEnergy();
    life("me", view.hp, view.maxHp);
    life("them", view.theirHp, view.theirMaxHp);
    paintTally(view);
    paintTurns(view);
    paintTemp(view);
    startCover(view.coverUntil || 0);
    paintEffects(view);
    if (view.over) {
      phase = "over";
      markLanes(view);
      setTurn();
      finish(view.result);
      return;
    }
    phase = "live";
    markLanes(view);
    setTurn();
  }

  function applyView(view) {
    if (groupHolds()) { running = false; return; }
    if (!view) { running = false; return; }
    // Issue #43: running is cleared before the view lands, so the button that
    // markLanes writes is live on the turn it belongs to, not one turn late.
    if (!view.lines || !view.lines.length) {
      running = false;
      settleView(view);
      return;
    }
    playLines(view.lines, view.trace, view, function () {
      running = false;
      settleView(view);
    });
  }

  function finish(result) {
    running = false;
    timer = null;
    stopCover();
    stopClock();
    setPhase(result && result.win ? "WON" : result && (result.fled || result.escaped) ? "AWAY" : "LOST");
    var btn = el(".rf-call .btn", shell);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Close";
      btn.setAttribute("data-rf", "close");
    }
    var out = el('.rf-call [data-rf="flee"]', shell);
    if (out) out.disabled = true;
    if (!result) return;
    var call = el(".rf-call", shell);
    // Issue #31: the strip prints one line, the way the prototype's does -
    // `196 | REP +3` - instead of a label/value list.
    var line = [];
    if (result.cash) line.push(money(result.cash));
    if (result.mugged) line.push("-" + money(result.mugged));
    if (result.respect) line.push("REP +" + num(result.respect));
    if (result.xp) line.push("XP +" + num(result.xp));
    if (result.item) line.push(fightApi().itemName(result.item));
    if (result.hospitalMs) line.push(window.__rift.when(result.hospitalMs));
    line.push("Energy -" + preview.cost);
    // One card at a time: a second settle of a fight that is already over
    // repaints the card it has instead of stacking another on top of it.
    dismissResult();
    var shellPage = el(".rf-foot", backdrop) || el(".rf-shell", backdrop) || backdrop;
    var wrap = document.createElement("div");
    wrap.className = "rf-result";
    var box = document.createElement("div");
    box.className = "rf-outcome" + (result.win || result.fled || result.escaped ? "" : " is-bad");
    // Issue #45: the strip carries one button, Close. The owner cut FIGHT
    // AGAIN: a second fight is started from the target row again, so the only
    // way out of a finished fight is the one that shuts the screen and leaves
    // the player on the page they found the target on.
    box.innerHTML = '<strong class="rf-verdict">' +
      (result.win ? "WON!" : result.fled ? "ESCAPED" : result.escaped ? "GOT AWAY" : "LOST") +
      "</strong>" +
      '<span class="rf-strip-line">' + esc(line.join(" | ")) + "</span>" +
      '<span class="rf-strip-acts">' +
        '<button class="btn" type="button" data-rf="close">Close</button>' +
      "</span>";
    wrap.appendChild(box);
    // The card owns its own exit. Dismissal used to hang on the single
    // delegated handler on the backdrop, which reads the fight's transient
    // phase first: a click that landed while the phase still read "live" sent
    // a flee at a fight that was already over, and the full-screen card stayed
    // put with every button behind it unreachable. Now the button removes the
    // card and the screen itself, whatever the phase says.
    wrap.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-rf="close"]') : null;
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      close();
    }, true);
    shellPage.appendChild(wrap);
    // Issue #44: the call panel is dead once the strip is up, and it is what
    // pushed the energy line against the strip at the foot of a phone.
    // Issue #45: it goes before the WON stamp is placed, because hiding it
    // lifts the strip by its own height and the stamp would land on top of it.
    if (shell) shell.classList.add("is-over");
    // Issue #34: a won fight slams WON into the verdict's own slot, because a
    // stamp at the screen's centre would paint under the result or stack a
    // second WON on top of the first.
    if (result.win) {
      var shown = box.querySelector(".rf-verdict");
      if (shown && window.__rift && window.__rift.slamWord) {
        // Issue #45: the stamp sat over the result strip and covered its
        // figures. It lands centred above the strip now, clear of its top
        // edge, and the strip's own WON! stays hidden under it.
        window.__rift.slamWord("WON", "win", shown, "above");
      }
    }
    // Issue #33: the same eleven-frame jolt lands at the WON moment.
    jolt();
    // What the fight was worth, on the bars at the foot of each half.
    var won = el('.rf-side.is-me [data-rf="won"]', shell);
    if (won) won.textContent = money(result.cash || 0);
    // The page behind the overlay still shows the old energy and a target who is
    // now in hospital, so let the app refetch.
    try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
  }

  function rivalRow(node) {
    var row = node && node.closest ? node.closest(".row") : null;
    if (!row) return null;
    var buttons = row.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      if ((buttons[i].textContent || "").trim() === "Attack") return row;
    }
    return null;
  }

  function rivalIn(row) {
    var s = state();
    if (!s || !s.rivals) return null;
    var text = row.textContent || "", found = null;
    for (var i = 0; i < s.rivals.length; i++) {
      var r = s.rivals[i];
      if (!r || !r.name || text.indexOf(r.name) === -1) continue;
      if (found) return null;   // an ancestor listing several targets
      found = r;
    }
    return found;
  }

  // The group fight is fought in this same frame, so it borrows this stylesheet
  // rather than carrying a second copy of it, and it shuts the screen itself
  // once the room is settled.
  var shared = window.__rift && window.__rift.fight;
  if (shared) {
    shared.css = css;
    shared.close = function () { close(); };
    shared.groupHolds = groupHolds;
  }

  document.addEventListener("click", function (e) {
    var row = rivalRow(e.target);
    if (!row) return;
    var rival = rivalIn(row);
    if (!rival) return;
    // Only swallow the click once the screen is actually up: if it cannot open,
    // the app's own handler still gets its fight.
    if (!open(rival.id)) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
})();

/* === Ward ===
   A target put in a bed is off the street: their Find Targets row disappears and
   the name turns up here instead, on the hospital page, with the time they are
   due out. The list is read off the same rivals the street reads, so there is no
   second copy of anybody to keep in step, and it repaints every second because
   the times are the point of the page. */
(function () {
  "use strict";

  function state() { var r = window.__rift; return r && r.state ? r.state : null; }
  function host() { return document.getElementById("rift-ward-page"); }
  function panel() { return document.getElementById("rift-ward-panel"); }

  /* The ward wears a hospital corridor as the page's backdrop, washed down to a
     fifth so the rows stay the thing you read. It is the same trick the jail
     uses: one body class, one fixed sheet behind the app, cleared on the way
     out, so nothing else on the page inherits it. */
  function dressPage() {
    if (!document.body || !document.body.classList) return;
    document.body.classList.toggle("rf-hospital-open", !!host());
  }

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function span(ms) {
    var mins = Math.ceil(Math.max(0, ms || 0) / 60000);
    if (!mins) return "due out";
    var h = Math.floor(mins / 60), m = mins % 60;
    return h ? h + "h" + (m ? " " + m + "m" : "") : m + "m";
  }

  /* The ward shows who is in a bed, not the odds behind the button: the roll
     is still reviveChance(), it just is not printed on the page. */
  function patients() {
    var s = state(), now = Date.now(), out = [], i, r;
    if (!s || !s.rivals) return out;
    for (i = 0; i < s.rivals.length; i++) {
      r = s.rivals[i];
      if (!r || r.status !== "hospital") continue;
      out.push({ id: r.id, name: r.name, level: r.level, left: (r.until || 0) - now });
    }
    out.sort(function (a, b) { return a.left - b.left; });
    return out;
  }

  function myStay() {
    var s = state();
    var until = s && s.player ? s.player.hospitalUntil || 0 : 0;
    return until > Date.now() ? until - Date.now() : 0;
  }

  function build() {
    var node = document.createElement("section");
    node.className = "panel";
    node.id = "rift-ward-panel";
    node.innerHTML =
      '<div class="panel-body"><div class="rows" id="rift-ward-list"></div></div>';
    return node;
  }

  function clock(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(total / 60), sec = total % 60;
    return m + ":" + (sec < 10 ? "0" : "") + sec;
  }

  /* A failed revive shuts the ward for five minutes, so the row says how long
     and the button stays down instead of letting the player spend energy on a
     roll the action would only refuse. */
  function cooldown() {
    var api = window.__rift;
    return api && api.revive && api.revive.cooldown ? api.revive.cooldown() : 0;
  }

  function paint() {
    var h = host();
    if (!h) return;
    if (!panel()) h.appendChild(build());
    var list = document.getElementById("rift-ward-list");
    if (!list) return;
    var rows = patients(), html = "", cd = cooldown(), i, mine = myStay();
    // Issue #46: a player in a bed cannot work the ward, so their own stay
    // shuts every Revive button instead of letting the press bounce.
    var locked = mine > 0;
    var box = panel();
    if (box) box.style.display = rows.length || mine ? "" : "none";
    if (mine) {
      html += '<div class="row is-me"><div class="row-main">' +
        '<div class="row-title">You <span class="small muted">in a bed</span></div>' +
        '<div class="row-meta"><span>Out in ' + esc(span(mine)) + '</span>' +
        '<span class="small muted">' + esc(clock(mine)) + '</span></div>' +
        '</div><div class="row-side">' +
        '<button class="btn btn-sm" type="button" disabled>Resting</button>' +
        '</div></div>';
    }
    for (i = 0; i < rows.length; i++) {
      html += '<div class="row"><div class="row-main">' +
        '<div class="row-title">' + esc(rows[i].name) +
        ' <span class="small muted">Level ' + esc(rows[i].level) + '</span></div>' +
        '<div class="row-meta"><span>Out in ' + esc(span(rows[i].left)) + '</span></div>' +
        '</div><div class="row-side">' +
        (locked
          ? '<button class="btn btn-primary btn-sm" type="button" disabled title="You are in hospital.">Revive</button>'
          : cd > 0
            ? '<button class="btn btn-primary btn-sm" type="button" disabled>Cooling ' + esc(clock(cd)) + '</button>'
            : '<button class="btn btn-primary btn-sm" type="button" data-revive="' + esc(rows[i].id) + '">Revive</button>') +
        '</div></div>';
    }
    list.innerHTML = html;
  }

  function note(mine) {
    var node = document.getElementById("rift-hospital-note");
    var host = document.querySelector(".content");
    if (!mine || !host) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
      return;
    }
    if (!node) {
      node = document.createElement("div");
      node.className = "panel";
      node.id = "rift-hospital-note";
      node.innerHTML = '<div class="panel-body"><p class="small" style="margin:0">' +
        '<b>In hospital</b> <span id="rift-hospital-left"></span>' +
        ' <span class="muted">- attacks, training and travel are closed until you are out.</span>' +
        '</p></div>';
      host.insertBefore(node, host.firstChild);
    }
    var left = document.getElementById("rift-hospital-left");
    if (left) left.textContent = span(mine) + " (" + clock(mine) + ")";
  }

  function closePopup() {
    var node = document.getElementById("rift-revive-fail");
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  /* The failed attempt gets a screen of its own: the message, what it cost and
     the clock running down on the shut. */
  function popup(message, until) {
    closePopup();
    var wrap = document.createElement("div");
    wrap.className = "modal-scrim";
    wrap.id = "rift-revive-fail";
    wrap.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="rift-revive-fail-title">' +
        '<div class="modal-head"><h3 id="rift-revive-fail-title">Revive failed</h3>' +
        '<button class="modal-x" type="button" data-rift-close aria-label="Close">\u00d7</button></div>' +
        '<div class="modal-body">' +
          '<p>' + esc(message) + '</p>' +
          (until > 0
            ? '<p class="muted small">The ward will see you again in ' +
              '<strong id="rift-revive-clock">' + esc(clock(until - Date.now())) + '</strong>.</p>'
            : '') +
          '<p><button class="btn btn-primary" type="button" data-rift-close>Close</button></p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    if (until > 0) {
      var timer = setInterval(function () {
        var el = document.getElementById("rift-revive-clock");
        if (!el || !document.getElementById("rift-revive-fail")) { clearInterval(timer); return; }
        var left = Math.max(0, until - Date.now());
        el.textContent = left > 0 ? clock(left) : "now";
        if (left <= 0) clearInterval(timer);
      }, 250);
    }
  }

  /* The answer is read off the event log on the home screen; a miss also opens
     the failed screen, because that is where the five-minute clock lives. */
  function attempt(id) {
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "revive", rivalId: id })
    }).then(function (r) { return r.json(); }).then(function (res) {
      var api = window.__rift;
      if (api && api.reload) api.reload();
      // The page redraws off the app's own state, which only re-reads on a poll
      // or a tab switch: nudging that now puts the energy and the event on the
      // screen the moment the attempt lands.
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
      if (!res || res.error) {
        popup((res && res.error) || "That did not work.", 0);
      } else if (res.result && res.result.success === false) {
        popup(res.result.name + " stayed in the hospital. The attempt cost " +
          (api && api.revive ? api.revive.energy : 50) + " energy.", res.result.cooldown || 0);
      }
      paint();
    }).catch(function () { popup("That did not work.", 0); });
  }

  function mount() {
    var h = host();
    if (!h || h.querySelector("#rift-ward-panel")) return;
    h.appendChild(build());
    paint();
  }

  function boot() {
    if (!document.getElementById("rift-hospital-style")) {
      var st = document.createElement("style");
      st.id = "rift-hospital-style";
      st.textContent = [
        "body.rf-hospital-open::before{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:0;",
        "  pointer-events:none;background:url(/assets/hospital-bg.webp) center center / cover no-repeat;opacity:.2;}",
        "body.rf-hospital-open{background:#0b0d12;}",
        "body.rf-hospital-open .band{background:linear-gradient(120deg,rgba(20,23,30,.9),rgba(13,15,20,.9));}",
        "body.rf-hospital-open .app{position:relative;z-index:1;}"
      ].join("\n");
      document.head.appendChild(st);
    }
    mount();
    dressPage();
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-rift-close]") || t.id === "rift-revive-fail") {
        e.preventDefault();
        closePopup();
        return;
      }
      var btn = t.closest("[data-revive]");
      if (!btn || !panel() || !panel().contains(btn)) return;
      e.preventDefault();
      e.stopPropagation();
      attempt(btn.getAttribute("data-revive"));
    }, true);
    setInterval(function () {
      dressPage();
      var mine = myStay();
      note(mine);
      if (!host()) return;
      mount();
      paint();
    }, 1000);
    if (window.MutationObserver && document.body) {
      new window.MutationObserver(function () { mount(); dressPage(); }).observe(document.body, { childList: true, subtree: true });
    }
  }

  // The shim is read from the head, before there is a body to watch, so the
  // watcher has to wait for one: observing a null body throws, and everything
  // declared after this point in the file would never run.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

/* === Held cash ===
   The one thing a target row still says about them is how much of your money
   they are sitting on, so it is painted in a red that cannot be read past: bright
   enough to shout, with a slow shine travelling over it. The rule is injected
   rather than edited into the app's stylesheet, because it belongs to the row we
   render and nothing else on the page should inherit it. */
(function () {
  "use strict";

  // Both selectors are listed on purpose: the row's own rule is
  // `.row-meta span{...}`, which outranks one class, and the badge must win the
  // cascade on the page it actually renders on, not only in a test.
  var WHERE = ".rift-holds,.row-meta span.rift-holds";
  var CSS =
    WHERE + "{" +
      "display:inline-flex;align-items:center;gap:.35em;" +
      "padding:.12em .6em;border-radius:6px;" +
      "color:#ff2b2b;font-weight:800;font-size:12.5px;letter-spacing:.04em;" +
      "background:linear-gradient(180deg,rgba(255,45,40,.22),rgba(255,45,40,.06));" +
      "border:1px solid rgba(255,74,64,.65);" +
      "text-shadow:0 0 6px rgba(255,45,40,.90),0 0 18px rgba(255,45,40,.50);" +
      "box-shadow:0 0 12px rgba(255,45,40,.38),inset 0 0 9px rgba(255,120,110,.20);" +
      "animation:rift-held-shine 3.2s ease-in-out infinite" +
    "}" +
    "@keyframes rift-held-shine{" +
      "0%,100%{filter:brightness(1) saturate(1)}" +
      "45%{filter:brightness(1.55) saturate(1.25)}" +
    "}" +
    "@media (prefers-reduced-motion:reduce){" + WHERE + "{animation:none}}";

  function paint() {
    if (document.getElementById("rift-held-style")) return;
    var st = document.createElement("style");
    st.id = "rift-held-style";
    /* M23: the new-event count on the sidebar's Events link. */
    st.textContent = CSS +
      ".rf-event-count{margin-left:6px;font-size:11px;font-weight:700;color:#ffc46b;}" +
      ".sb-nav .nav-item.rf-has-events{color:#ffd79a;}" +
      ".sb-nav .nav-item.rf-has-events .rf-event-count{background:#ff8a00;color:#0b0e12;" +
      "border-radius:8px;padding:0 5px;}";
    (document.head || document.documentElement).appendChild(st);
  }

  paint();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", paint);
  }
})();
/* === Temp use lock ===
   The temp slot holds one item until a fight spends it. While it does, the Use
   button for every temp item on the Items page is disabled, so a second grenade
   cannot be popped over the top of the one already loaded and quietly wasted.
   The action layer refuses the same thing, so the lock is only the visible half.

   The app owns that button and re-renders it whenever it refetches state, so the
   lock is repainted on every DOM change instead of being set once. Buttons are
   marked as ours while locked, which is what lets the lock come back off when
   the slot empties. */
(function () {
  "use strict";

  function api() { return window.__rift; }

  function loaded() {
    var r = api();
    return !!(r && r.state && r.state.player && (r.state.player.smoke || 0) > 0);
  }

  function tempNames() {
    var r = api(), ids = [], out = [], i;
    if (!r || !r.fight || !r.fight.temps) return out;
    ids = r.fight.temps();
    for (i = 0; i < ids.length; i++) out.push(r.fight.itemName(ids[i]));
    return out;
  }

  function paint() {
    var on = loaded(), names = on ? tempNames() : [], rows = document.querySelectorAll(".row");
    var i, j, k;
    for (i = 0; i < rows.length; i++) {
      var row = rows[i], txt = row.textContent || "", hit = false;
      for (j = 0; j < names.length; j++) {
        if (names[j] && txt.indexOf(names[j]) !== -1) { hit = true; break; }
      }
      var buttons = row.querySelectorAll("button");
      for (k = 0; k < buttons.length; k++) {
        var b = buttons[k];
        if ((b.textContent || "").trim() !== "Use") continue;
        if (hit) {
          if (!b.disabled) b.disabled = true;
          if (b.getAttribute("data-rift-lock") !== "1") b.setAttribute("data-rift-lock", "1");
          var why = "This temp item is already loaded. Throw it in a fight first.";
          if (b.getAttribute("title") !== why) b.title = why;
        } else if (b.getAttribute("data-rift-lock") === "1") {
          b.disabled = false;
          b.removeAttribute("data-rift-lock");
          b.removeAttribute("title");
        }
      }
    }
  }

  function boot() {
    paint();
    if (typeof MutationObserver === "undefined") return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; paint(); }, 40);
    }).observe(document.body, {
      childList: true, subtree: true,
      // A re-render can keep the same button node and only flip it back on.
      attributes: true, attributeFilter: ["disabled"]
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

/* === Remembered page ===
   The app keeps the screen you are on in React state, so a browser refresh put
   you back on Home no matter how deep you were. The page you are on is written
   down as you navigate and, once the sidebar has drawn, the same nav button is
   pressed for you, which leaves you where you were. Nothing is recorded before
   the sidebar exists, so the front door is never touched, and the replay stops
   the moment you touch anything yourself. */
(function () {
  "use strict";

  var KEY = "riftcity.page";
  var NAV = ".sb-nav .nav-item, .mobile-nav .mnav-item";

  function remember(label) {
    try { localStorage.setItem(KEY, label); } catch (e) {}
  }
  function remembered() {
    try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  }
  function label(el) { return String(el.textContent || "").trim().replace(/\s+/g, " "); }

  function navs() {
    var all = document.querySelectorAll(NAV), out = [], i;
    for (i = 0; i < all.length; i++) out.push(all[i]);
    return out;
  }
  function here() {
    var all = navs(), i;
    for (i = 0; i < all.length; i++) {
      if (all[i].classList && all[i].classList.contains("active")) return label(all[i]);
    }
    return "";
  }
  function press(want) {
    var all = navs(), shown = null, i;
    for (i = 0; i < all.length; i++) {
      if (label(all[i]) !== want) continue;
      if (all[i].offsetParent !== null) return all[i];
      if (!shown) shown = all[i];
    }
    return shown;
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest(NAV);
    if (!el) return;
    var name = label(el);
    // "More" opens the phone's menu sheet; it is not a page to come back to.
    if (name && name !== "More") remember(name);
  }, true);

  var want = remembered() === "Home" ? "" : remembered();
  var until = want ? Date.now() + 10000 : 0;
  var pressedAt = 0, settled = false, painted = false;

  /* The app paints Home first and the replay only lands a moment later, which
     puts the home screen on screen for a blink. The main column is held
     invisible from the first line of this file until the remembered page is
     actually the one on screen, so what you see after a refresh is only ever
     the page you left. */
  function hold() {
    if (painted || !document.documentElement) return;
    painted = true;
    document.documentElement.classList.add("rf-replaying");
    var st = document.createElement("style");
    st.id = "rift-page-style";
    st.textContent = "html.rf-replaying .content{visibility:hidden;}";
    (document.head || document.documentElement).appendChild(st);
  }
  function reveal() {
    settled = true;
    until = 0;
    if (document.documentElement) document.documentElement.classList.remove("rf-replaying");
  }

  function restore() {
    if (!want || settled) return;
    if (Date.now() > until) { reveal(); return; }   // never hang the game
    if (!navs().length) return;                     // the sidebar is not drawn yet
    if (here() === want) {                          // it is painted; let it land
      if (painted) setTimeout(reveal, 60); else reveal();
      return;
    }
    if (Date.now() - pressedAt < 600) return;       // let the app take the last press
    var btn = press(want);
    if (!btn) {                                     // that page does not exist
      try { localStorage.removeItem(KEY); } catch (e) {}
      reveal();
      return;
    }
    pressedAt = Date.now();
    btn.click();
  }

  if (want) hold();

  // A real hand on the page means the player has taken over: stop replaying.
  // Our own press is a bare click with no pointer or key in front of it, so it
  // never lands here.
  document.addEventListener("pointerdown", reveal, true);
  document.addEventListener("keydown", reveal, true);

  setInterval(restore, 60);
  if (window.MutationObserver && document.body) {
    new window.MutationObserver(restore).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", restore);
  else restore();
})();

/* === Crime odds ===
   Every crime used to print a "65% success" figure as the first line of its
   stats. The roll is unchanged. The shim does not show the number any
   more, so a crime reads as payout, experience and jail risk. The figure is
   hidden rather than removed: it is still the app's own node, so React can keep
   updating it without ever looking for a child that has gone missing.

   The jail line is held to the same rule. Below level 2 the city does not hold
   a player at all, so the row says that instead of printing a sentence that
   cannot happen. From level 2 the app's own figure stands. */
(function () {
  "use strict";

  var ODDS = /^\d+(?:[.,]\d+)?% success$/;
  var JAIL = /^Jail risk\s+\d+(?:\.\d+)?h$/;
  var MARK = "data-rift-odds";
  var SAFE = "data-rift-jail";
  var NOTE = "rift-jail-none";

  function hide(el) {
    if (el.getAttribute(MARK) === "1") return;
    el.setAttribute(MARK, "1");
    el.style.display = "none";
  }
  function show(el) {
    if (el.getAttribute(MARK) !== "1") return;
    el.removeAttribute(MARK);
    el.style.display = "";
  }
  function level() {
    var r = window.__rift;
    var s = r && r.state;
    return s && s.player ? s.player.level : 2;
  }
  // The app's own span keeps its place in the tree; ours sits beside it.
  function shut(el) {
    if (el.getAttribute(SAFE) !== "1") {
      el.setAttribute(SAFE, "1");
      el.style.display = "none";
      var note = document.createElement("span");
      note.className = NOTE;
      note.textContent = "No jail risk below level 2";
      if (el.parentNode) el.parentNode.insertBefore(note, el.nextSibling);
    }
    var next = el.nextSibling;
    while (next && next.nodeType === 1 && next.className === NOTE) {
      if (next.style.display === "none") next.style.display = "";
      next = next.nextSibling;
    }
  }
  function reopen(el) {
    if (el.getAttribute(SAFE) !== "1") return;
    el.removeAttribute(SAFE);
    el.style.display = "";
    var next = el.nextSibling;
    while (next && next.nodeType === 1 && next.className === NOTE) {
      var after = next.nextSibling;
      next.parentNode.removeChild(next);
      next = after;
    }
  }

  function paint() {
    var spans = document.querySelectorAll(".row-meta > span"), i, el, t, green = level() < 2;
    for (i = 0; i < spans.length; i++) {
      el = spans[i];
      t = String(el.textContent || "").trim();
      if (ODDS.test(t)) { hide(el); continue; }
      if (JAIL.test(t)) { if (green) shut(el); else reopen(el); continue; }
      show(el);
    }
  }

  function boot() {
    paint();
    if (typeof MutationObserver === "undefined") return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; paint(); }, 30);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
/* === One happiness cap ===
   The engine holds one maximum: 10,000, lifted 1,000 at a time by a recovery
   suite. The Home band printed the property's own comfort figure under the
   label "Happiness cap", so a fresh player read 499/10,000 in the header and a
   cap of 200 on the same screen. The label stays; the figure becomes the one
   the clamp uses, on every screen that names it. */
(function () {
  "use strict";

  function cap() {
    var r = window.__rift;
    if (r && r.happiness && typeof r.happiness.base === "function") return Math.round(r.happiness.base());
    return null;
  }

  // A property listing prints its own figure as "Happiness 200", which reads
  // as a second cap. It is comfort, so the row says so. The app's span keeps
  // its place in the tree and ours sits beside it.
  var LISTING = /^Happiness\s+[\d,]+$/;
  function rows() {
    var top = cap(), ceiling = (top == null ? 10000 : top).toLocaleString("en-US");
    var spans = document.querySelectorAll(".row-meta > span"), i, el, t;
    for (i = 0; i < spans.length; i++) {
      el = spans[i];
      t = String(el.textContent || "").trim();
      if (!LISTING.test(t) || el.getAttribute("data-rift-comfort") === "1") continue;
      el.setAttribute("data-rift-comfort", "1");
      el.style.display = "none";
      var note = document.createElement("span");
      note.className = "rift-comfort";
      // Issue #46: each listing shows its own comfort and nothing else; the
      // one cap is printed once, on the band above the list.
      note.textContent = "Comfort " + t.replace(/^Happiness\s+/, "");
      if (el.parentNode) el.parentNode.insertBefore(note, el.nextSibling);
    }
  }

  // The Properties page closes with a sentence that names the old 200: it is
  // the app's own copy, printed from a figure the app still holds, so the line
  // is rewritten in place to the cap the clamp uses.
  var PROSE = /(Your happiness ceiling is now )([\d,]+)/;
  function prose(want) {
    if (want == null || typeof document.createTreeWalker !== "function") return;
    var walk = document.createTreeWalker(document.body, 4, null), n, seen = 0;
    while ((n = walk.nextNode())) {
      var t = n.nodeValue || "";
      if (t.indexOf("Your happiness ceiling is now") === -1) continue;
      var m = t.match(PROSE);
      if (m) {
        if (m[2] !== want) n.nodeValue = t.replace(PROSE, "$1" + want);
      } else if (/now\s*$/.test(t)) {
        // The sentence is three React children: the words, the figure, the rest.
        // So the figure sits in the next text node, and it is the one to write.
        var next = n.nextSibling;
        while (next && next.nodeType !== 3) next = next.nextSibling;
        if (next && /^[\d,]+(\.)?$/.test(String(next.nodeValue || "").trim())) {
          var keep = String(next.nodeValue).match(/([\.\s]*)$/)[1];
          next.nodeValue = want + keep;
        }
      }
      if (++seen > 3) return;
    }
  }

  function paint() {
    var v = cap();
    var want = v == null ? null : v.toLocaleString("en-US");
    prose(want);
    var stats = document.querySelectorAll(".band-stats > div"), i;
    for (i = 0; i < stats.length; i++) {
      var label = stats[i].querySelector(".muted.small, .muted"), strong = stats[i].querySelector("strong");
      if (!label || !strong || want == null) continue;
      if (String(label.textContent || "").trim() !== "Happiness cap") continue;
      if (strong.textContent !== want) strong.textContent = want;
    }
    rows();
  }

  function boot() {
    paint();
    if (typeof MutationObserver === "undefined") return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; paint(); }, 30);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
/* === Theme ===
   The palette is a token sheet (assets/theme.css); this writes the choice to
   <html data-theme> and to localStorage. ?theme=neon opens a skin directly. */
(function () {
  var KEY = "rift.theme";
  var NAMES = ["heist", "neon", "mint", "arcade"];
  var LABELS = { heist: "Record", neon: "Neon", mint: "Mint", arcade: "Arcade" };
  var root = document.documentElement;

  function pick(name) { return NAMES.indexOf(name) >= 0 ? name : "heist"; }
  function apply(name) {
    name = pick(name);
    if (name === "heist") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", name);
    paint();
    return name;
  }
  function paint() {
    var box = document.querySelector(".sb-theme");
    if (!box) return;
    var current = pick(root.getAttribute("data-theme"));
    var btns = box.querySelectorAll("[data-theme-pick]");
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute("data-theme-pick") === current;
      btns[i].className = on ? "is-on" : "";
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function mount() {
    var card = document.querySelector(".sb-player");
    if (!card || card.querySelector(".sb-theme")) { paint(); return; }
    var label = document.createElement("span");
    label.className = "sb-theme-label";
    label.textContent = "Theme";
    var box = document.createElement("div");
    box.className = "sb-theme";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Theme");
    box.innerHTML = NAMES.map(function (n) {
      return '<button type="button" data-theme-pick="' + n + '" aria-pressed="false">' + LABELS[n] + "</button>";
    }).join("");
    card.appendChild(label);
    card.appendChild(box);
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-theme-pick]");
      if (!b) return;
      var name = apply(b.getAttribute("data-theme-pick"));
      try { localStorage.setItem(KEY, name); } catch (err) {}
    });
    paint();
  }

  var saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch (err) {}
  var asked = "";
  try { asked = new URLSearchParams(location.search).get("theme") || ""; } catch (err) {}
  apply(asked || saved || "heist");

  function start() {
    if (!document.body) return;
    mount();
    setInterval(mount, 800);
    if (window.MutationObserver) new window.MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* === The precinct file ===
   The skin's decoration layer. The paper, the type and the stamps live in
   assets/theme.css; what CSS cannot invent is the file itself: a mugshot plate,
   the SUBJECT OF RECORD kicker, four boxed form fields (drawn from the app's own
   chips), the ACTIVE stamp, the ledger money line and the filing line under it.
   Everything is read from the live state, everything is idempotent, and every
   figure the app already prints is left where React put it.

   It also carries the two treatments that need a clock: an arrest flashes the
   screen red, shakes the page and slams a BUSTED stamp over the mugshot, and a
   change of screen turns the page from the left edge. Tab switches inside a
   screen do not turn anything: the game is tapped dozens of times a session. */
(function () {
  "use strict";

  var SLAM_MS = 1600;
  var lastRoute = "";
  var lastJail = 0;

  function st() { return window.__rift && window.__rift.state; }
  function player() { var s = st(); return s && s.player; }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function route() {
    var h = document.querySelector(".topbar-title h2");
    return h ? String(h.textContent || "").trim() : "";
  }

  /* A figure that counts up to what it is, from what it was. */
  function count(el, to) {
    if (!el) return;
    var from = typeof el._rfv === "number" ? el._rfv : 0;
    el._rfv = to;
    if (from === to) { el.textContent = money(to); return; }
    if (!window.requestAnimationFrame) { el.textContent = money(to); return; }
    var t0 = 0;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 620);
      var v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      el.textContent = money(v);
      if (k < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  function netWorth() {
    try {
      if (window.__rift && typeof window.__rift.netWorth === "function") return window.__rift.netWorth();
    } catch (e) {}
    var p = player();
    return p ? p.cash : 0;
  }

  function ledger() {
    var s = st();
    if (!s || !s.player) return;
    var box = document.querySelector(".rf-ledger");
    if (!box) return;
    count(box.querySelector(".rf-cash"), s.player.cash);
    var net = box.querySelector(".rf-net");
    if (net) net.textContent = money(netWorth()) + " net worth";
  }

  function decorateHome() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    if (hero.getAttribute("data-rf-file") !== "1") {
      hero.setAttribute("data-rf-file", "1");
      hero.style.position = "relative";
      var plate = document.createElement("div");
      plate.className = "rf-plate";
      plate.innerHTML = '<img src="/assets/precinct/mugshot.jpg" alt="Mugshot on file">' +
        "<span>EAST TERMINAL</span>";
      hero.insertBefore(plate, hero.firstChild);
      var main = hero.querySelector(".hero-main") || hero;
      var kicker = document.createElement("span");
      kicker.className = "rf-kicker";
      kicker.textContent = "SUBJECT OF RECORD";
      main.insertBefore(kicker, main.firstChild);
      var stamp = document.createElement("div");
      stamp.className = "rf-stamp";
      stamp.textContent = "ACTIVE";
      hero.appendChild(stamp);
      var line = document.createElement("div");
      line.className = "rf-ledger";
      // The cash panel further down the screen prints the wallet too, so this
      // entry is labelled as the file's own copy rather than a second card.
      line.innerHTML = "<b>CASH ON FILE</b><span class=\"rf-cash\">$0</span>" +
        "<span class=\"rf-net\"></span>" +
        "<div class=\"rf-filed\">Filed by East Terminal precinct · case open</div>";
      main.appendChild(line);
    }
    ledger();

    // The faint old city map sits behind the card that carries the meters.
    var cards = document.querySelectorAll(".band, .cell, .panel");
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.querySelector(".rf-map")) continue;
      if (!c.querySelector(".meters")) continue;
      c.classList.add("rf-cell");
      c.style.position = "relative";
      var map = document.createElement("div");
      map.className = "rf-map";
      c.insertBefore(map, c.firstChild);
      break;
    }
  }

  // The targets screen keeps a surveillance frame of the mark, with the red
  // ellipse drawn in CSS over the face.
  function decorateTargets() {
    if (document.querySelector(".rf-surv")) return;
    var card = document.querySelector(".panel, .band, .cell");
    if (!card) return;
    var wrap = document.createElement("div");
    wrap.className = "rf-surv";
    wrap.innerHTML = '<img src="/assets/precinct/street.jpg" alt="Surveillance frame">' +
      '<i aria-hidden="true"></i><span>FRAME 04 · EAST TERMINAL</span>';
    // Issue #20: the frame is the background of the whole box, not a picture in
    // its corner, so the panel carries a class the theme hangs the layers on.
    card.classList.add("rf-photo-panel");
    card.style.position = "relative";
    card.appendChild(wrap);
  }

  function flash(color) {
    var el = document.getElementById("rf-flash");
    if (!el) {
      el = document.createElement("div");
      el.id = "rf-flash";
      document.body.appendChild(el);
    }
    // Issue #34: a green stamp flashes green, and the arrest keeps the red.
    el.style.background = color || "";
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
  }

  function busted() {
    flash();
    var body = document.body;
    body.classList.remove("rf-busted");
    void body.offsetWidth;
    body.classList.add("rf-busted");
    var stamp = document.getElementById("rf-busted");
    if (!stamp) {
      stamp = document.createElement("div");
      stamp.id = "rf-busted";
      stamp.textContent = "BUSTED";
      document.body.appendChild(stamp);
    }
    stamp.classList.remove("on");
    void stamp.offsetWidth;
    stamp.classList.add("on");
    var plates = document.querySelectorAll(".rf-plate");
    for (var i = 0; i < plates.length; i++) {
      plates[i].classList.remove("rf-mug-red");
      void plates[i].offsetWidth;
      plates[i].classList.add("rf-mug-red");
    }
    setTimeout(function () {
      body.classList.remove("rf-busted");
      stamp.classList.remove("on");
      for (var j = 0; j < plates.length; j++) plates[j].classList.remove("rf-mug-red");
    }, SLAM_MS);
  }

  function watchJail() {
    var p = player();
    if (!p) return;
    var until = p.jailUntil || 0;
    if (until > Date.now() && until > lastJail) busted();
    lastJail = until;
  }

  // ---- Issue #34: one stamp per real action -------------------------------
  // The same treatment as the arrest stamp, with the ledger green for a win.
  // The game's own events drive them. A queue keeps two stamps from landing
  // on top of each other when one action pays twice.
  var SLAM_QUEUE = [], slamming = false;
  // The stamps land on any screen, not only in a fight, so their sheet is its
  // own: the fight stylesheet is not installed until a fight opens.
  function slamCss() {
    if (document.getElementById("rf-slam-css")) return;
    var s = document.createElement("style");
    s.id = "rf-slam-css";
    s.textContent = [
      ".rf-slam{position:fixed;top:38%;left:50%;z-index:10;pointer-events:none;",
      "  white-space:nowrap;transform:translate(-50%,-50%) rotate(-8deg);padding:8px 18px;",
      "  font-family:var(--font-form);font-weight:800;line-height:1;",
      "  font-size:clamp(26px,9vw,54px);letter-spacing:.14em;color:var(--ledger);",
      "  border:4px solid var(--ledger);opacity:0;}",
      ".rf-slam.is-long{letter-spacing:.06em;}",
      ".rf-slam.is-anchored{top:0;left:0;z-index:11;}",
      ".rf-slam.on{animation:rf-busted 1500ms ease-out both;}",
      "body.rf-slam-shake{animation:rf-shake 320ms ease-in-out;}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function slamWord(word, tone, anchor, place) {
    slamCss();
    SLAM_QUEUE.push({ word: word, tone: tone || "win", anchor: anchor || null, place: place || "center" });
    if (!slamming) nextSlam();
  }
  function nextSlam() {
    var job = SLAM_QUEUE.shift();
    if (!job || !document.body) { slamming = false; return; }
    slamming = true;
    var box = document.querySelector(".rf-backdrop") || document.body;
    var el = document.createElement("div");
    el.className = "rf-slam" + (/HOSPITALIZED|LEVEL UP/.test(job.word) ? " is-long" : "");
    el.setAttribute("aria-hidden", "true");
    el.textContent = job.word;
    if (job.anchor) el.classList.add("is-anchored");
    box.appendChild(el);
    if (job.anchor) {
      // Centred on the verdict, then held inside the screen: on a phone the
      // verdict sits at the strip's left edge and a 155px stamp there is half
      // off the screen. A stamp placed above its anchor sits over the log
      // instead of the figures in the result strip under it.
      var r = job.anchor.getBoundingClientRect();
      var cw = el.offsetWidth, ch = el.offsetHeight;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (job.place === "above") {
        // The anchor is the verdict inside the result strip, so the strip has
        // to give the line the stamp clears: centred on the strip and its
        // bottom 26px above the strip's top edge. The stamp is turned 8deg, so
        // its box hangs below the middle line by about 14px.
        var host = job.anchor.closest ? job.anchor.closest(".rf-outcome") : null;
        var hr = (host || job.anchor).getBoundingClientRect();
        cx = hr.left + hr.width / 2;
        cy = hr.top - 26 - ch / 2;
      }
      cx = Math.min(Math.max(cx, cw / 2 + 16), window.innerWidth - cw / 2 - 16);
      cy = Math.min(Math.max(cy, ch / 2 + 16), window.innerHeight - ch / 2 - 16);
      el.style.left = cx + "px";
      el.style.top = cy + "px";
      job.anchor.style.visibility = "hidden";
    }
    flash(job.tone === "loss" ? "#a3201c" : "var(--ledger)");
    var body = document.body;
    body.classList.remove("rf-slam-shake");
    void body.offsetWidth;
    body.classList.add("rf-slam-shake");
    void el.offsetWidth;
    el.classList.add("on");
    setTimeout(function () {
      if (job.anchor) job.anchor.style.visibility = "";
      if (el.parentNode) el.parentNode.removeChild(el);
      body.classList.remove("rf-slam-shake");
      setTimeout(nextSlam, 120);
    }, 1600);
  }

  // The events the game writes. The text is the game's own, so a stamp can only
  // land on an action that really happened.
  function onRiftEvent(ev) {
    var t = (ev && ev.text) || "";
    if (/^You reached level \d+\./.test(t) || /^Level \d+ granted\./.test(t)) {
      slamWord("LEVEL UP");
      return;
    }
    if (/ Hospital for /.test(t)) { slamWord("HOSPITALIZED"); return; }
    if (/ paid \$[\d,]+ and \d+ XP\. Bust \+/.test(t)) { slamWord("PAID"); return; }
    if (/^Exchange: (sold|covered) /.test(t)) {
      var s = st(), x = s && s.exchange, h = x && x.history && x.history[0];
      if (h && h.pl > 0) slamWord("PROFIT");
    }
  }
  window.__riftEvent = onRiftEvent;
  if (window.__rift) window.__rift.slamWord = slamWord;

  var TURN_MS = 720;
  var turning = false;
  var pending = null;

  function screen() { return document.querySelector(".content"); }

  // The page turn. The screen being left is copied on pointerdown, before React
  // swaps it, and pinned over the page. On the click the copy swings away on its
  // left edge while the new screen, already painted underneath, rises as it is
  // uncovered. Nothing animates after the swap, which is what made the old turn
  // blink: it re-added a class to the new screen after it had already drawn.
  function copyOf(c) {
    if (!c) return null;
    var r = c.getBoundingClientRect();
    var stage = document.createElement("div");
    stage.className = "rf-turn-stage";
    var copy = c.cloneNode(true);
    copy.removeAttribute("id");
    copy.className = String(c.className || "").replace(/\s*rf-(turn|content-in|enter)\b/g, "") + " rf-turn-leaf";
    copy.style.left = r.left + "px";
    copy.style.top = r.top + "px";
    copy.style.width = r.width + "px";
    copy.style.height = r.height + "px";
    stage.appendChild(copy);
    // The stage lives in the app, not on the body, so the drawer keeps its own
    // stacking level above it (issue #19). A body-level stage outranks every
    // z-index inside the app and painted over the open menu.
    (document.querySelector(".app") || document.body).appendChild(stage);
    return stage;
  }

  // The drawer's close control (issue #19). The app's own toggle only ever sets
  // the drawer open, so once it was opened from the bottom bar the only way out
  // was a screen link. This button sits over the drawer's top corner, closes it
  // the way the scrim does, and never navigates.
  function drawerClose() {
    var btn = document.getElementById("rf-drawer-close");
    var drawer = document.querySelector(".sidebar");
    var open = !!(drawer && drawer.classList.contains("open"));
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "rf-drawer-close";
      btn.type = "button";
      btn.setAttribute("aria-label", "Close menu");
      btn.innerHTML = '<span aria-hidden="true">\u00d7</span>';
      btn.addEventListener("click", function () {
        var scrim = document.querySelector(".scrim");
        if (scrim) scrim.click();
      });
      document.body.appendChild(btn);
    }
    if (open) btn.classList.add("is-on");
    else btn.classList.remove("is-on");
  }

  function dropPending() {
    if (pending && pending.parentNode) pending.parentNode.removeChild(pending);
    pending = null;
  }

  // A screen you arrive at is settled: its bars and its figures are already
  // where they belong, so nothing replays on the way in. The app mounts the
  // screen again when its first data lands, anywhere in the first seconds, and
  // re-renders the same node rather than replacing it, so the window simply
  // covers the whole entry and keeps the class on whatever node is current.
  var settling = false;
  function settle() {
    if (settling) return;
    settling = true;
    var until = Date.now() + 3200;
    var timer = setInterval(function () {
      var c = screen();
      if (!c || Date.now() > until) {
        clearInterval(timer);
        settling = false;
        var now = screen();
        if (now) {
          now.classList.remove("rf-enter");
          // A screen you have arrived at stays settled: later re-renders of the
          // same screen must not replay its bars either.
          now.classList.add("rf-settled");
        }
        return;
      }
      if (!c.classList.contains("rf-enter")) c.classList.add("rf-enter");
    }, 50);
  }

  function run(stage, from) {
    var leaf = stage.querySelector(".rf-turn-leaf");
    if (!leaf) { dropPending(); return; }
    turning = true;
    var started = Date.now();
    var firstChild = from.firstElementChild;
    requestAnimationFrame(function () { leaf.classList.add("is-on"); });
    function watch() {
      var next = screen();
      var swapped = next && (next !== from || next.firstElementChild !== firstChild);
      if (swapped) {
        settle();
        next.classList.add("rf-content-in");
        setTimeout(function () { next.classList.remove("rf-content-in"); }, 700);
        setTimeout(function () {
          if (stage.parentNode) stage.parentNode.removeChild(stage);
          turning = false;
        }, Math.max(80, TURN_MS - (Date.now() - started) + 40));
        return;
      }
      if (Date.now() - started > 400) {
        if (stage.parentNode) stage.parentNode.removeChild(stage);
        turning = false;
        return;
      }
      requestAnimationFrame(watch);
    }
    requestAnimationFrame(watch);
  }

  // The copy is made before the click reaches the app, so it is the page being
  // left. A click that never comes (a drag, a scroll) drops it again.
  document.addEventListener("pointerdown", function (e) {
    var t = e.target;
    // Only a real press turns the page. A scripted click (the test harness)
    // must not leave a copy of the screen in the document.
    if (!e.isTrusted) return;
    if (!t || !t.closest || turning) return;
    if (t.closest(".mnav, .mnav-item, .tab, .tabs")) return;
    if (!t.closest(".sb-nav .nav-item, .nav-item")) return;
    dropPending();
    pending = copyOf(screen());
    setTimeout(function () { if (!turning) dropPending(); }, 700);
  }, true);

  // Only a screen link turns the page. The bottom tabs are not a change of page
  // (issue #11), so they never turn.
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!e.isTrusted) return;
    if (!t || !t.closest) return;
    if (t.closest(".mnav, .mnav-item, .tab, .tabs")) { dropPending(); return; }
    if (!t.closest(".sb-nav .nav-item, .nav-item")) return;
    var from = screen();
    var stage = pending || copyOf(from);
    pending = null;
    if (!stage || !from) { dropPending(); return; }
    run(stage, from);
  }, true);

  function paint() {
    drawerClose();
    var now = route();
    if (now && now !== lastRoute) {
      lastRoute = now;
      if (!turning) settle();
    }
    var r = route();
    if (r === "Home") decorateHome();
    // The fight club is the screen that lists the city's marks: the mobile
    // Targets tab lands there.
    else if (r === "Targets" || r === "Fight Club") decorateTargets();
    ledger();
  }

  function start() {
    paint();
    watchJail();
    setInterval(function () { paint(); watchJail(); }, 1200);
    if (window.MutationObserver) {
      var queued = false;
      new window.MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; paint(); }, 60);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* === Issue #46: the small screens ===
   Five of the check's items are the app's own copy rather than the engine:
   the wage the Job Centre prints, the other courses' Study buttons, a Buy
   button on the counter cards, and the sidebar that sits off the phone screen
   but stays in the tab order. Each one is a DOM pass over the app's tree, all
   in one observer, so none of them edits the bundle. */
(function () {
  "use strict";

  function api() { return window.__rift; }
  function state() { var r = api(); return (r && r.state) || null; }
  function txt(el) { return String((el && el.textContent) || "").trim(); }

  // The toast the market and the settlement notice share.
  function toast(message, bad) {
    var box = document.getElementById("rift-46-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "rift-46-toast";
      box.className = "rift-46-toast";
      document.body.appendChild(box);
    }
    box.textContent = message;
    box.className = "rift-46-toast is-up" + (bad ? " is-bad" : "");
    clearTimeout(box._t);
    box._t = setTimeout(function () { box.className = "rift-46-toast"; }, 3500);
  }

  /* 1. The Job Centre is no longer patched here: M17 gives the page its own
     drawing, because the app's copy was built on the old table and its shift
     button is gone. See the M17 block at the end of this file. */

  /* 2. Education. While one course runs, every other Study button is shut. */
  function study() {
    var s = state();
    if (!s || !s.player || !s.player.education) return;
    var buttons = document.querySelectorAll(".row-side .btn, .row-side button"), i, b;
    for (i = 0; i < buttons.length; i++) {
      b = buttons[i];
      if (txt(b) !== "Study") continue;
      if (!b.disabled) { b.disabled = true; b.title = "Finish the course you are on first."; }
    }
  }

  /* 3. Shop counters. Each item box carries a Buy control of its own; one press
     buys one and leaves the detail window closed. */
  var styles = function () {
    if (document.getElementById("rift-46-style")) return;
    var st = document.createElement("style");
    st.id = "rift-46-style";
    st.textContent = [
      ".rift-card-buy{display:inline-flex;align-items:center;justify-content:center;gap:4px;",
      "  margin-top:6px;padding:6px 8px;min-height:32px;border:1px solid var(--accent-2);",
      "  border-radius:6px;color:var(--accent-2);font:700 11px/1 'Barlow Condensed',sans-serif;",
      "  letter-spacing:.1em;text-transform:uppercase;background:rgba(255,179,71,.08);}",
      ".rift-card-buy:hover,.rift-card-buy:focus-visible{background:rgba(255,179,71,.2);}",
      ".rift-46-toast{position:fixed;left:50%;bottom:18px;transform:translate(-50%,24px);",
      "  z-index:70;opacity:0;pointer-events:none;max-width:min(92vw,420px);padding:10px 14px;",
      "  border-radius:8px;background:#1b1226;color:#f1e9d8;border:1px solid #443655;",
      "  box-shadow:0 12px 30px -18px #000;font-size:13px;transition:opacity .18s,transform .18s;}",
      ".rift-46-toast.is-up{opacity:1;transform:translate(-50%,0);}",
      ".rift-46-toast.is-bad{border-color:#ff5f5f;color:#ffd7d7;}",
      ".rift-toast{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:65;",
      "  display:flex;align-items:center;gap:10px;max-width:min(94vw,460px);padding:10px 12px;",
      "  border-radius:8px;background:#1b1226;color:#f1e9d8;border:1px solid #443655;",
      "  box-shadow:0 12px 30px -18px #000;font-size:13px;}",
      ".rift-toast-line{flex:1 1 auto;min-width:0;}",
      "[inert]{pointer-events:none;}"
    ].join("\n");
    document.head.appendChild(st);
  };

  function buyButtons() {
    var cards = document.querySelectorAll(".shop-card"), i, card, name, b;
    for (i = 0; i < cards.length; i++) {
      card = cards[i];
      if (card.classList.contains("shop-counter")) continue;
      if (card.querySelector(".rift-card-buy")) continue;
      name = card.querySelector(".shop-card-name");
      if (!name) continue;
      b = document.createElement("span");
      b.className = "rift-card-buy";
      b.setAttribute("role", "button");
      b.setAttribute("tabindex", "0");
      b.textContent = "Buy";
      card.appendChild(b);
    }
  }

  function buyFrom(control) {
    var card = control.closest(".shop-card");
    var name = txt(card && card.querySelector(".shop-card-name"));
    var r = api();
    if (!r || !r.itemIndex || !name) return;
    var index = r.itemIndex(), id = index[name.toLowerCase()];
    if (!id) { toast("That item is not in the catalogue.", true); return; }
    var title = document.querySelector(".content .panel-title");
    var shop = title ? txt(title) : "";
    control.textContent = "Buying...";
    r.buyItem(id, shop).then(function (res) {
      control.textContent = "Buy";
      if (!res || res.error) { toast((res && res.error) || "That purchase did not go through.", true); return; }
      toast("Bought " + name + " for $" + ((res.result && res.result.cost) || 0).toLocaleString("en-US") + ".");
      // The purchase has already landed; a failed state refetch must not turn
      // the success message into an error.
      try {
        var again = r.reload();
        if (again && again.catch) again.catch(function () {});
      } catch (e) {}
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () { control.textContent = "Buy"; toast("That purchase did not go through.", true); });
  }

  /* 4. The sidebar on a phone is parked off the screen. It is inert while it is
     out there, so its buttons leave the tab and screen-reader trees; a drawer
     that brings it back in view clears the flag. */
  function sidebar() {
    var sb = document.querySelector(".sidebar");
    if (!sb) return;
    var r = sb.getBoundingClientRect();
    var off = r.width > 0 && (r.right <= 1 || r.left >= window.innerWidth - 1);
    if (off && !sb.hasAttribute("inert")) sb.setAttribute("inert", "");
    else if (!off && sb.hasAttribute("inert")) sb.removeAttribute("inert");
  }

  function paint() {
    styles();
    study();
    buyButtons();
    sidebar();
  }

  function boot() {
    paint();
    document.addEventListener("click", function (e) {
      // A drawer slides the sidebar in; the flag has to come off before the
      // next press, not on the next timer tick.
      sidebar();
      setTimeout(sidebar, 120);
      setTimeout(sidebar, 400);
      var b = e.target && e.target.closest ? e.target.closest(".rift-card-buy") : null;
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      buyFrom(b);
    }, true);
    document.addEventListener("keydown", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".rift-card-buy") : null;
      if (!b || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      e.stopPropagation();
      buyFrom(b);
    }, true);
    window.addEventListener("resize", sidebar);
    setInterval(paint, 900);
    if (window.MutationObserver && document.body) {
      var queued = false;
      new window.MutationObserver(function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; paint(); }, 50);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

/* === M17: the Job Centre ===
   systems/jobs.js owns the six ladders, the 41 positions, the interview and the
   specials. The app's own job page was built on the old table (one rank, a
   point timer, a Work a shift button), so it cannot print the module's figures.
   This block draws the page from RC.jobs and talks to the same /api/action
   door; while the Jobs page is open the app's own column is hidden, so no wage,
   point or special has a second copy on the screen. */
(function () {
  "use strict";

  var ID = "rift-jobs";
  var HIDDEN = "data-rift-jobs-hidden";
  var PASSIVE_NAMES = {
    brain_surgeon: "Brain Surgeon (revive)",
    principal: "Principal (10% shorter courses)",
    federal_judge: "Federal Judge (+5% crime)"
  };
  var quiet = false;

  function api() { return window.__rift; }
  function state() { var r = api(); return (r && r.state) || null; }
  function jobs() { return window.RC && window.RC.jobs; }
  function txt(el) { return String((el && el.textContent) || "").trim(); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }

  function onPage() {
    var nav = document.querySelector(".sb-nav .nav-item.active, .mobile-nav .mnav-item.active");
    return !!nav && /^(job centre|jobs)$/i.test(txt(nav));
  }

  function toast(message, bad) {
    var box = document.getElementById("rift-46-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "rift-46-toast";
      document.body.appendChild(box);
    }
    box.className = "rift-46-toast is-up" + (bad ? " is-bad" : "");
    box.textContent = message;
    clearTimeout(box._t);
    box._t = setTimeout(function () { box.className = "rift-46-toast"; }, 3500);
  }

  function styles() {
    if (document.getElementById("rift-jobs-style")) return;
    var st = document.createElement("style");
    st.id = "rift-jobs-style";
    st.textContent = [
      "#rift-jobs{color:#f1e9d8;}",
      "#rift-job-modal{color:#f1e9d8;}",
      "#rift-job-modal .modal-head h3{color:#f1e9d8 !important;}",
      "#rift-job-modal .btn-ghost{color:#f1e9d8;border-color:#443655;}",
      "#rift-jobs .rift-job-q{display:grid;gap:6px;margin:0 0 12px;}",
      "#rift-jobs .rift-job-q label{font-size:13px;color:var(--muted,#9d93a8);}",
      "#rift-jobs select{width:100%;padding:8px;border-radius:6px;border:1px solid #443655;",
      "  background:#1b1226;color:#f1e9d8;font-size:13px;}",
      "#rift-jobs .row.is-current{border-color:var(--accent-2,#ffb347);}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function send(body) {
    return window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function refresh() {
    try { var r = api(); if (r && r.reload) r.reload(); } catch (e) {}
    try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    paint();
  }

  /* ------------------------------------------------------------ the page */
  function view() {
    var s = state(), J = jobs();
    if (!s || !J || !s.player) return '<div class="panel"><div class="panel-body muted">Reading the job centre...</div></div>';
    var p = s.player, job = p.job, pos = job ? J.currentPosition(s) : null;
    var html = '<section class="band"><div><span class="eyebrow">Job Centre</span>' +
      '<h1 class="band-title">Work</h1>' +
      '<p class="muted small">A shift is a day\u2019s work. The clock pays the wage, the stats and the job points once a day. There is no shift button and no energy cost.</p>' +
      '</div></section>';

    if (job && pos) {
      var L = J.jobLadder(job.ladder);
      var next = L ? J.positionAt(L, (job.idx || 0) + 1) : null;
      var rows = '<div class="kv"><span>Job points</span><strong>' + (job.points || 0) + '</strong></div>' +
        '<div class="kv"><span>One day\u2019s shift</span><strong>' + money(pos.pay) +
          ' + M' + pos.gain[0] + ' / I' + pos.gain[1] + ' / E' + pos.gain[2] +
          ' + ' + pos.points + ' point' + (pos.points === 1 ? "" : "s") + '</strong></div>' +
        '<div class="kv"><span>Special</span><strong>' + esc(pos.specialText) + '</strong></div>' +
        (next && next !== pos
          ? '<div class="kv"><span>Promotion</span><strong>' + (pos.promo || 0) + ' points, then ' + esc(next.name) + '</strong></div>'
          : '<div class="kv"><span>Promotion</span><strong>Top of the ladder</strong></div>');
      var buttons = (next && next !== pos ? '<button class="btn" type="button" data-job="promote">Ask for a promotion</button>' : '') +
        (pos.special && pos.special.kind !== "none" && pos.special.kind !== "passive"
          ? '<button class="btn btn-primary" type="button" data-job="special">Special</button>' : '') +
        '<button class="btn btn-ghost" type="button" data-job="quit">Quit</button>';
      html += '<div class="panel"><div class="panel-body">' +
        '<div class="row-title">' + esc(L ? L.name : job.ladder) + ' <span class="small muted">' + esc(pos.name) + '</span></div>' +
        rows + '<div class="row-actions">' + buttons + '</div></div></div>';
      var passives = J.passivesOf(s);
      html += '<div class="panel"><div class="panel-body"><div class="row-title">Passive specials</div>' +
        (passives.length
          ? '<p class="small muted">' + passives.map(function (id) { return esc(PASSIVE_NAMES[id] || id); }).join(", ") +
            '. They keep working after you leave the job.</p>'
          : '<p class="small muted">None yet. The top rank of Medical, Education and Law leaves one with you.</p>') +
        '</div></div>';
    } else {
      html += '<div class="panel"><div class="panel-body"><div class="row-title">No job</div>' +
        '<p class="small muted">Pick a ladder below. Every hire starts at the first rank and needs a short interview.</p></div></div>';
    }

    html += '<div class="panel"><div class="panel-body"><div class="row-title">The six ladders</div><div class="rows">';
    for (var i = 0; i < J.JOB_LADDERS.length; i++) {
      var l = J.JOB_LADDERS[i], first = l.positions[0];
      var cur = !!job && job.ladder === l.id;
      html += '<div class="row' + (cur ? ' is-current' : '') + '"><div class="row-main">' +
        '<div class="row-title">' + esc(l.name) + (cur ? ' <span class="small muted">current</span>' : '') + '</div>' +
        '<div class="row-sub">Starts as ' + esc(first.name) + ' \u2014 needs M' + first.req[0] +
          ' / I' + first.req[1] + ' / E' + first.req[2] + '</div>' +
        '<div class="row-meta"><span>' + money(first.pay) + ' a shift</span>' +
          '<span>' + first.points + ' job point' + (first.points === 1 ? "" : "s") + '</span>' +
          '<span>' + l.positions.length + ' ranks</span></div>' +
        '</div><div class="row-side">' +
        (cur ? '<span class="small muted">Employed</span>'
          : job ? '<span class="small muted">Quit first</span>'
          : '<button class="btn btn-primary btn-sm" type="button" data-job="apply" data-ladder="' + esc(l.id) + '">Apply</button>') +
        '</div></div>';
    }
    html += '</div></div></div>';
    return html;
  }

  /* ------------------------------------------------------------ the dialogs */
  function closeModal() {
    var node = document.getElementById("rift-job-modal");
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function modal(title, body) {
    closeModal();
    var wrap = document.createElement("div");
    wrap.className = "modal-scrim";
    wrap.id = "rift-job-modal";
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="rift-job-modal-title">' +
      '<div class="modal-head"><h3 id="rift-job-modal-title">' + esc(title) + '</h3>' +
      '<button class="modal-x" type="button" data-job="close" aria-label="Close">\u00d7</button></div>' +
      '<div class="modal-body">' + body + '</div></div>';
    document.body.appendChild(wrap);
    var first = wrap.querySelector("select, button");
    if (first && first.focus) first.focus();
  }

  function note(message) {
    var box = document.getElementById("rift-job-note");
    if (box) { box.textContent = message; box.className = "small is-bad"; }
  }

  function openInterview(ladderId) {
    var J = jobs(), L = J && J.jobLadder(ladderId);
    if (!L) return;
    var qs = J.questionsFor(ladderId) || [];
    var body = '<p class="muted small">Three questions. One wrong answer turns you away until tomorrow.</p>';
    for (var i = 0; i < qs.length; i++) {
      body += '<div class="rift-job-q"><label for="rift-job-q' + i + '">' + esc(qs[i].q) + '</label>' +
        '<select id="rift-job-q' + i + '" data-job-answer="' + i + '"><option value="">Pick an answer</option>' +
        qs[i].options.map(function (o, k) { return '<option value="' + k + '">' + esc(o) + '</option>'; }).join("") +
        '</select></div>';
    }
    body += '<p class="small" id="rift-job-note"></p>' +
      '<div class="row-actions"><button class="btn btn-primary" type="button" data-job="submit-interview" data-ladder="' + esc(ladderId) + '">Take the interview</button>' +
      '<button class="btn btn-ghost" type="button" data-job="close">Cancel</button></div>';
    modal("Interview \u2014 " + L.name, body);
  }

  function submitInterview(btn) {
    var ladder = btn.getAttribute("data-ladder");
    var selects = document.querySelectorAll("#rift-job-modal [data-job-answer]");
    var answers = [], i;
    for (i = 0; i < selects.length; i++) {
      if (selects[i].value === "") { note("Answer all three questions."); return; }
      answers.push(Number(selects[i].value));
    }
    btn.disabled = true;
    send({ action: "interview", ladder: ladder, answers: answers }).then(function (res) {
      if (res && res.error) { btn.disabled = false; note(res.error); return; }
      return send({ action: "takeJob", ladder: ladder }).then(function (out) {
        btn.disabled = false;
        if (out && out.error) { note(out.error); return; }
        var L = jobs().jobLadder(ladder);
        closeModal();
        refresh();
        toast("Hired at " + (L ? L.name : ladder) + " as " + (out && out.result ? out.result.position : "the first rank") + ".");
      });
    }).catch(function () { btn.disabled = false; note("The city did not answer. Try again."); });
  }

  function openSpecial() {
    var s = state(), J = jobs();
    if (!s || !J) return;
    var pos = J.currentPosition(s);
    if (!pos || !pos.special || pos.special.kind === "none") return;
    var sp = pos.special;
    var passive = sp.kind === "passive";
    var body = '<p>' + esc(pos.specialText) + '</p>' +
      '<div class="kv"><span>Position</span><strong>' + esc(pos.name) + '</strong></div>' +
      '<div class="kv"><span>Cost</span><strong>' + (passive ? "Passive, always on" : sp.cost + " job points") + '</strong></div>' +
      '<p class="small muted">You have ' + ((s.player.job && s.player.job.points) || 0) + ' job points.</p>' +
      '<p class="small" id="rift-job-note"></p>' +
      '<div class="row-actions">' +
      (passive ? '' : '<button class="btn btn-primary" type="button" data-job="buy-special">Spend ' + sp.cost + ' points</button>') +
      '<button class="btn btn-ghost" type="button" data-job="close">Close</button></div>';
    modal("Special \u2014 " + pos.name, body);
  }

  function buySpecial(btn) {
    btn.disabled = true;
    send({ action: "jobSpecial" }).then(function (res) {
      btn.disabled = false;
      if (res && res.error) { note(res.error); return; }
      closeModal();
      refresh();
      toast(specialDone(res && res.result));
    }).catch(function () { btn.disabled = false; note("The city did not answer. Try again."); });
  }

  function specialDone(out) {
    if (!out) return "The special is paid for.";
    if (out.money) return "The special paid " + money(out.money) + ".";
    if (out.nerve) return "The special gave " + out.nerve + " nerve.";
    if (out.tokens) return "The special gave " + out.tokens + " tokens.";
    if (out.item) return "The special gave an item.";
    if (out.weapon) return "The special gave a weapon.";
    if (out.stat) return "The special added " + out.amount + " " + out.stat + ".";
    return "The special is paid for.";
  }

  function run(body) {
    send(body).then(function (res) {
      if (res && res.error) { toast(res.error, true); return; }
      refresh();
    }).catch(function () { toast("The city did not answer. Try again.", true); });
  }

  /* ------------------------------------------------------------ the mount */
  function hideApp(host) {
    for (var i = 0; i < host.children.length; i++) {
      var el = host.children[i];
      if (el.id === ID) continue;
      if (el.style.display !== "none") {
        el.setAttribute(HIDDEN, "1");
        el.style.display = "none";
      }
    }
  }

  function showApp(host) {
    if (!host) return;
    for (var i = 0; i < host.children.length; i++) {
      var el = host.children[i];
      if (el.getAttribute(HIDDEN) === "1") {
        el.style.display = "";
        el.removeAttribute(HIDDEN);
      }
    }
  }

  function paint() {
    quiet = true;
    var host = document.querySelector(".content");
    var panel = document.getElementById(ID);
    if (!onPage() || !host) {
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      showApp(host);
      quiet = false;
      return;
    }
    hideApp(host);
    if (!panel) {
      panel = document.createElement("div");
      panel.id = ID;
      panel.className = "stack";
      host.appendChild(panel);
    }
    styles();
    var html = view();
    if (panel.innerHTML !== html) panel.innerHTML = html;
    quiet = false;
  }

  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-job]") : null;
    if (!t) return;
    e.preventDefault();
    var what = t.getAttribute("data-job");
    if (what === "apply") openInterview(t.getAttribute("data-ladder"));
    else if (what === "special") openSpecial();
    else if (what === "promote") run({ action: "promote" });
    else if (what === "quit") { closeModal(); run({ action: "quitJob" }); }
    else if (what === "close") closeModal();
    else if (what === "submit-interview") submitInterview(t);
    else if (what === "buy-special") buySpecial(t);
  }

  function boot() {
    document.addEventListener("click", onClick, true);
    setInterval(paint, 900);
    if (window.MutationObserver && document.body) {
      new window.MutationObserver(function () {
        if (quiet) return;
        paint();
      }).observe(document.body, { childList: true, subtree: true });
    }
    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
