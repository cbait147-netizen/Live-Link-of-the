# Rift City — local build

A working, self-contained copy of the Rift City app: the crime/gym/PvP sim
originally published at
`site-3cdb25f4b3ae42fab1b655d78ea9c88c.freebuff.page`.

## What is original and what is new

- `index.html`, `assets/index-*.js`, `assets/index-*.css` are the published
  app's own files. Every screen, label, colour and layout is therefore
  identical to the live site, including its phone layout. The bundle carries
  small, surgical edits: shop rows and shop buy-back prices now read the market
  price map the UI already understood, three sentences that claimed "fixed
  prices" say what actually happens, the Travel Agency quotes the new leg
  lengths and the five new foreign items, and there are two extra nav entries and
  routes (`armory` → `#rift-armory-page`, `industry` → `#rift-industry-page`) for
  the Mercenary and Industry pages the shim fills in. `assets/original/` holds the
  untouched bundle for comparison.
- `shim.js` is new. The live app was a thin client whose game logic and saves
  lived on its own server (`GET /api/me`, `POST /api/action`). That server was
  not published, so the shim implements the same contract in the browser. The
  React app is untouched and still believes it is talking to a server.

## Run it

```bash
python3 -m http.server 3000 --bind 0.0.0.0
# open http://localhost:3000
```

No build step and no dependencies. Any static host works.

## Prices

Every tradable item has its own market, held in the save as `market[id]` =
`{ d, s, p }` for demand, supply and price. Buying drains supply and fires
demand, so prices climb; selling restocks the shelves and cools demand, so they
fall. Both drift back toward normal on fixed half-lives (7 hours for demand, 11
for supply), and the price closes part of the gap to fair value on every tick
with a little momentum, so a run of buying overshoots instead of easing in and
stopping dead.

The rails at 0.45x and 2.8x the base price are now asymptotic: `softKnee()`
compresses the curve towards them instead of clamping it flat, so extra supply
or demand still shows up in the number even when the market is pinned. How hard
an item reacts is per category — cheap consumables are twitchy (drugs 1.3),
weapons and armour are sticky (0.62/0.66) — and a trade's own direction always
wins: a sale can never lift a price, a purchase can never cut one.

Listings are a real two-sided market. Every listing carries a `sellsAt`, set
from its own asking price against the live market: a fair ask fills in minutes,
a greedy one waits, and an ask above 2.2x the live price counts as a stale sell
order and is re-queued every 6 hours. Each listing then fills on its own timer,
so a shelf of cheap asks cannot starve an expensive but fairly priced one. Big
lots fill in tranches of 3-8 units rather than vanishing at once, a sale pays you
in cash, is logged in Events and fires demand on the market, and other sellers'
listings fill the same way, so the shelf churns and their stock moves the price.
A brand-new game starts with the shelf full but untouched: the world you walk
into has not been discounted for you.

The UI reads `state.prices[id]` (a multiplier per item), so shop rows, the
buy-back price, the assessment of item value and the duty-free list abroad all
move together.

## The shops tab

The Marketplace's **Shops** tab is a directory of counters, not a shelf. Six
shops sit on Market Row, each with its own page. The Weapon Shop has stock in
all three of its lanes — primaries, secondaries and melee — and all six of the
Armor Shop's walls are stocked, fifteen pieces each; the other counters still
say they are empty rather than looking broken.

| counter | layout |
| --- | --- |
| Weapon Shop | three tabs: long range / primary, short range / secondary, melee — fifteen primaries, fifteen sidearms and fifteen hand weapons |
| Armor Shop | six tabs: suit, helmet, gloves, chest, boots, trousers — fifteen real pieces on every wall |
| Drugs | one page, no tabs — anything that gives energy |
| Boosters | one page, no tabs — anything that gives happiness |
| Medical | one page, no tabs — anything that cuts hospital time or restores life points |
| Temp Shop | one page, no tabs — anything thrown at an enemy in PvP, buffing you or debuffing them |

A counter's goods are boxes, not rows: each box shows the item's own picture
with its name, lane tag and price underneath, and the box is a button. Tapping
it floats the item's window open — picture, description, damage, accuracy,
armour and price — and that window holds the only **Buy** button in the shop.
No price is ever advertised as a sell-back figure on a shop page, and no item
says what its quality is; the grade still scales the numbers behind the scenes.

Every page with nothing on it ends in the same empty state, *no stock yet —
items will be added later*, so a counter is never mistaken for a broken one. The old per-shop
inventory list is gone from the tab; the shelf, price and buy-back machinery it
used is untouched underneath and still runs whenever an item is bought from a
named shop, so adding stock is a content change, not a rebuild.

### The primary wall

Fifteen primaries sit in the Weapon Shop's long range lane, all in the same
lane as the armory's long-range pieces. Fourteen of them are real service
rifles and SMGs, each with its own photograph (cut out, padded square and shipped
from `assets/items/`), its own grade, and its own damage and accuracy:

| weapon | type | grade | damage | accuracy | price |
| --- | --- | --- | --- | --- | --- |
| Sten | SMG | Scrap | 10.4 | 36 | $5,200 |
| MP40 | SMG | Scrap | 9.6 | 34 | $4,800 |
| Uzi | SMG | Standard | 11 | 42 | $7,500 |
| MP5A3 | SMG | Custom | 14.5 | 56 | $14,000 |
| FAMAS | Rifle | Standard | 16 | 50 | $15,500 |
| FN P90 | SMG | Tuned | 13 | 58 | $16,000 |
| M16A4 | Rifle | Standard | 18 | 48 | $17,000 |
| KRISS Vector | SMG | Custom | 15.5 | 53 | $19,000 |
| G36 | Rifle | Tuned | 17.5 | 55 | $20,000 |
| Steyr AUG | Rifle | Custom | 18.5 | 54 | $23,000 |
| M4A1 Carbine | Rifle | Tuned | 19.5 | 52 | $24,000 |
| Tavor TAR-21 | Rifle | Custom | 20 | 51 | $25,000 |
| AKM | Rifle | Custom | 21.5 | 46 | $26,000 |
| SCAR-L | Rifle | Masterwork | 23.5 | 58 | $32,000 |
| The Thompson | SMG | Custom | 39.11 | 49.93 | $34,000 |

The premium long-range primary — the armory's red tier *Helios Beam Rifle* —
carries **45 damage** and 1300 accuracy, and that is the ceiling the shop
respects: every ordinary primary tops out at 23.5 damage, so even a green
commission (26 damage) already beats the best counter rifle. The Thompson's 39.11 is the
number it was asked for before the ceiling was set and is the one exception on
the wall.

Accuracy is not a percentage. A gun's accuracy is a flat rating added to the
attacker's side of the speed-and-dexterity roll, so 46–58 is a meaningful edge
in a fight without touching the armoury's rating scale. Damage is added to
whatever is swung in that lane, the same way the armory's long-range piece is.

The pictures are the guns themselves rather than icons: each photograph is cut
out, padded square, saved as `assets/items/<id>.png` and shipped with the site,
so the counter and the Items page show the real thing offline instead of loading
it from someone else's server. The photographs come from Wikimedia Commons
(free-licensed product and museum shots of each weapon).

### The secondary wall

The short range tab carries fifteen sidearms in the secondary lane: pistols, two
revolvers, a machine pistol, a PDW and a combat shotgun. Same rules as the
primaries — a real photograph apiece, a grade, damage and accuracy:

| weapon | type | grade | damage | accuracy | price |
| --- | --- | --- | --- | --- | --- |
| Reichsrevolver | Revolver | Scrap | 8.5 | 22 | $3,800 |
| Luger P08 | Pistol | Scrap | 9.5 | 34 | $5,400 |
| Mauser C96 | Pistol | Scrap | 10.5 | 32 | $6,000 |
| Walther PPK | Pistol | Standard | 10 | 46 | $7,000 |
| Glock 17 | Pistol | Standard | 13 | 44 | $9,500 |
| Beretta M9 | Pistol | Standard | 13.5 | 45 | $10,200 |
| M1911A1 | Pistol | Standard | 15 | 40 | $11,500 |
| CZ 75 | Pistol | Tuned | 14.5 | 48 | $12,800 |
| HK USP | Pistol | Tuned | 16 | 51 | $15,500 |
| HK P30L | Pistol | Tuned | 16.5 | 52 | $17,000 |
| S&W Model 19 | Revolver | Custom | 18.5 | 42 | $18,500 |
| Mauser M712 | Pistol | Custom | 14 | 52 | $19,500 |
| Remington 870 | Shotgun | Custom | 22 | 33 | $21,500 |
| Desert Eagle | Pistol | Custom | 22.5 | 34 | $24,000 |
| HK MP7 | PDW | Masterwork | 19.5 | 58 | $30,000 |

The ceiling here is the armory's red short-range piece — the *Singularity
Cutter* at **50 damage** — and the wall respects it: the Desert Eagle tops out
at 22.5, so even a green commission (29) beats the best counter pistol. As
with the primaries, accuracy is a flat rating added to the attack roll, not a
percentage, and the gun's grade is already inside the number on the card.

### The melee wall

The melee tab carries fifteen hand weapons: knives, a machete, a bayonet, a
kukri, a cricket bat, brass knuckles, a crowbar, a tomahawk, nunchaku, a
pickaxe, a fire axe and three swords. Same treatment again — a real photograph
apiece, a grade, damage and accuracy:

| weapon | type | grade | damage | accuracy | price |
| --- | --- | --- | --- | --- | --- |
| Fairbairn-Sykes | Knife | Scrap | 7.5 | 30 | $2,600 |
| Brass knuckles | Knuckles | Scrap | 8 | 24 | $2,200 |
| Cricket bat | Bat | Scrap | 10.5 | 20 | $3,200 |
| Machete | Machete | Standard | 14 | 26 | $5,600 |
| KA-BAR | Knife | Standard | 13 | 36 | $6,500 |
| Bayonet | Bayonet | Standard | 15 | 32 | $7,400 |
| Crowbar | Crowbar | Tuned | 16.5 | 28 | $9,800 |
| Kukri | Kukri | Tuned | 17.5 | 38 | $11,500 |
| Tomahawk | Axe | Tuned | 19 | 34 | $13,000 |
| Pickaxe | Pickaxe | Custom | 22 | 20 | $14,500 |
| Nunchaku | Nunchaku | Custom | 20 | 46 | $16,000 |
| Fire axe | Axe | Custom | 23.5 | 30 | $18,000 |
| Wakizashi | Sword | Custom | 22.5 | 54 | $19,500 |
| Longsword | Sword | Custom | 25.5 | 42 | $23,000 |
| Katana | Sword | Masterwork | 28.5 | 50 | $31,000 |

The ceiling in this lane is the armory's red melee piece — the *Katana* gear
piece at **56 damage** — while the wall tops out at 28.5, so even a green
commission (32) beats the best blade on the wall. Melee
accuracy trades against damage the hard way: the bat and the pickaxe barely
find the gap, the nunchaku and the katana almost always do.

### The suit wall

The Armor Shop's **Suit** tab carries fifteen real coats and suits, the same
way the weapon walls are built: a photograph apiece, a grade, an armour rating
and a price. A suit is worn over everything else and its rating adds to the
armory pieces, capped so a shopper cannot buy invulnerability.

| suit | type | grade | armour | price |
| --- | --- | --- | --- | --- |
| Denim Jacket | Jacket | Scrap | 1.4 | $700 |
| Bomber Jacket | Jacket | Scrap | 1.6 | $900 |
| Windbreaker | Jacket | Scrap | 1.8 | $1,150 |
| Motorcycle Jacket | Leather | Standard | 2.6 | $3,200 |
| M-65 Field Jacket | Jacket | Standard | 2.8 | $3,900 |
| Peacoat | Coat | Standard | 3.0 | $4,600 |
| Trench Coat | Coat | Tuned | 4.0 | $7,200 |
| Chore Coat | Coat | Tuned | 4.4 | $8,400 |
| Parka | Coat | Tuned | 4.6 | $9,500 |
| Blazer | Suit | Custom | 5.8 | $14,000 |
| Frock Coat | Coat | Custom | 6.2 | $16,500 |
| Tuxedo | Suit | Custom | 6.4 | $18,000 |
| Bespoke Suit | Suit | Masterwork | 6.8 | $23,000 |
| Three-Piece Suit | Suit | Masterwork | 7.0 | $26,000 |
| Tailcoat | Suit | Masterwork | 7.2 | $28,000 |

The ceiling is the armory's green suit at 7.5, so the heaviest coat on the wall
still loses to the cheapest commission — the same rule the weapon lanes keep.
Armour is a straight percentage: the Tailcoat takes 7.2% off every hit that
lands, and it stacks with a commissioned suit up to the 60% cap.

### The other five armour walls

The helmet, gloves, chest, boots and trousers tabs each carry fifteen real pieces,
built exactly like the suit wall: a photograph apiece, a grade, an armour rating and
a price, and every rating below the armory's green piece for that slot.

**The helmet wall** — ceiling 4.5.

| piece | grade | armour | price |
| --- | --- | --- | --- |
| Bicycle Helmet | Scrap | 0.8 | $400 |
| Retro Helmet | Scrap | 1 | $520 |
| Climbing Helmet | Scrap | 1.2 | $700 |
| Hard Hat | Standard | 1.6 | $1,400 |
| Open-Face Helmet | Standard | 1.8 | $2,000 |
| Football Helmet | Standard | 2 | $2,800 |
| Hockey Helmet | Tuned | 2.6 | $4,600 |
| Motorcycle Helmet | Tuned | 2.8 | $5,800 |
| Riot Helmet | Tuned | 3 | $7,200 |
| Tactical Helmet | Custom | 3.3 | $9,500 |
| Combat Helmet | Custom | 3.6 | $11,000 |
| Steel Helmet | Custom | 3.9 | $13,500 |
| Welding Helmet | Masterwork | 4.2 | $18,000 |
| Fire Helmet | Masterwork | 4.3 | $20,000 |
| Kendo Men | Masterwork | 4.4 | $22,000 |

**The glove wall** — ceiling 3.0.

| piece | grade | armour | price |
| --- | --- | --- | --- |
| Work Gloves | Scrap | 0.5 | $180 |
| Garden Gloves | Scrap | 0.6 | $220 |
| Dress Gloves | Scrap | 0.7 | $300 |
| Leather Gloves | Standard | 1.2 | $900 |
| Knit Mittens | Standard | 1.3 | $1,100 |
| Cycling Gloves | Standard | 1.4 | $1,300 |
| Boxing Gloves | Tuned | 1.9 | $3,400 |
| Motorcycle Gloves | Tuned | 2 | $3,900 |
| Tactical Gloves | Tuned | 2.1 | $4,300 |
| Snowboard Gloves | Custom | 2.5 | $6,800 |
| Firefighter Gloves | Custom | 2.6 | $7,900 |
| Kevlar Glove | Custom | 2.7 | $9,200 |
| Gauntlets | Masterwork | 2.8 | $11,500 |
| Plate Gauntlet | Masterwork | 2.85 | $13,000 |
| Riot Gloves | Masterwork | 2.9 | $14,500 |

**The chest wall** — ceiling 7.5.

| piece | grade | armour | price |
| --- | --- | --- | --- |
| Cycling Gilet | Scrap | 1.2 | $380 |
| Quilted Jacket | Scrap | 1.5 | $620 |
| Denim Vest | Scrap | 1.8 | $900 |
| Leather Vest | Standard | 2.4 | $2,500 |
| Quilted Vest | Standard | 2.6 | $3,100 |
| Moto Chest Guard | Standard | 2.9 | $3,800 |
| Flak Jacket | Tuned | 3.8 | $6,800 |
| Plate Carrier | Tuned | 4.1 | $8,200 |
| Stab Vest | Tuned | 4.4 | $9,600 |
| Riot Vest | Custom | 5.5 | $14,000 |
| Ballistic Vest | Custom | 5.8 | $16,000 |
| Bomb Suit | Custom | 6.1 | $18,500 |
| Aramid Vest | Masterwork | 6.6 | $23,000 |
| Hard Plate Rig | Masterwork | 6.9 | $26,000 |
| Ceramic Plate | Masterwork | 7.2 | $29,000 |

**The boot wall** — ceiling 3.0.

| piece | grade | armour | price |
| --- | --- | --- | --- |
| Sneakers | Scrap | 0.5 | $150 |
| Canvas Boots | Scrap | 0.7 | $260 |
| Work Boots | Scrap | 0.9 | $420 |
| Hiking Boots | Standard | 1.4 | $1,200 |
| Cowboy Boots | Standard | 1.6 | $1,800 |
| Combat Boots | Standard | 1.8 | $2,600 |
| Steel-Toe Boots | Tuned | 2.2 | $4,200 |
| Engineer Boots | Tuned | 2.4 | $5,400 |
| Motorcycle Boots | Tuned | 2.5 | $6,300 |
| Jump Boots | Custom | 2.7 | $9,000 |
| Riot Boots | Custom | 2.75 | $10,500 |
| Tactical Boots | Custom | 2.8 | $12,000 |
| Mountaineering Boots | Masterwork | 2.85 | $15,000 |
| Firefighter Boots | Masterwork | 2.88 | $17,000 |
| Racing Boots | Masterwork | 2.9 | $19,000 |

**The trouser wall** — ceiling 4.5.

| piece | grade | armour | price |
| --- | --- | --- | --- |
| Jeans | Scrap | 0.8 | $300 |
| Cargo Pants | Scrap | 1 | $450 |
| Work Pants | Scrap | 1.2 | $600 |
| Chinos | Standard | 1.6 | $1,200 |
| Biker Jeans | Standard | 1.8 | $1,800 |
| Track Pants | Standard | 1.9 | $2,100 |
| Riding Breeches | Tuned | 2.4 | $3,600 |
| Motorcycle Pants | Tuned | 2.6 | $4,600 |
| Ski Pants | Tuned | 2.8 | $5,600 |
| Riot Trousers | Custom | 3.4 | $9,000 |
| Tactical Pants | Custom | 3.6 | $10,500 |
| Firefighter Trousers | Custom | 3.8 | $12,000 |
| Kevlar Trousers | Masterwork | 4 | $16,000 |
| Racing Leathers | Masterwork | 4.2 | $19,000 |
| Bomb Suit Trousers | Masterwork | 4.4 | $22,000 |

### Quality

Every weapon and every piece of armour carries a quality grade, and the grade
is the multiplier its numbers are read through: `damage`, `accuracy` and
`armour` are all base value × grade. The grades are **Scrap ×0.8**, **Standard
×1.0**, **Tuned ×1.15**, **Custom ×1.3** and **Masterwork ×1.5**. A piece with
no grade is Standard, so everything that existed before the grades keeps the
exact numbers it always had, and a grade is only ever an upgrade or a deliberate
downgrade. The Thompson is Custom: its stored base is 30.085 damage and 38.4077
accuracy, and 1.3× those is the 39.11 / 49.93 the counter shows.

The multiplier is applied in one place — `itemDamage`, `itemAccuracy` and
`itemArmor` in the shim — and every reader goes through them: the lane a weapon
is swung in, both sides of the hit roll, the armour cut on each side, the attack
screen's cards and the group server's copy of a suit. The armory's Green-to-Red
ladder is its own quality scale and is not multiplied twice. The grade is a
hidden factor in the interface: no shop box, item window or Items row prints a
quality word, so a piece's numbers simply are what they are.

## Shop shelves

Prices are one limit on a shop; stock is the other. Every shop keeps its own
count of every item it sells — `shopStock[shop][id]` in the save — with a cap
and a per-unit refill time, and the count climbs continuously as the clock runs.
A shop is therefore a rate limit rather than a wall: empty the shelf and the
next unit is minutes away, so the decision is *what to take now and what to
come back for*, not whether you can shop at all.

| category | shelf | one unit takes | full shelf |
| --- | --- | --- | --- |
| weapon | 3 | 45m | 2h15m |
| medical | 15 | 5m | 1h15m |
| drug | 10 | 10m | 1h40m |
| booster | 8 | 8m | 1h04m |
| collectible | 4 | 20m | 1h20m |

Buying drains the shelf it came from, one shelf per counter. The buy action
refuses an order the shelf cannot fill ("Only 4 Morphine left on the Medical
shelf.", *sold out — restocks in 5m* when it is empty) instead of
silently giving you a partial one, and it
reads the same `state.shopView` the tick rebuilds, so the shelf a page could
show and the shelf the action enforces cannot disagree.
Duty-free goods abroad have their own shelves, one per foreign item rather than
one per shop — see **Travel** below. A buy action that does not name a shop
comes off the first shelf that stocks the item.

## Selling to shops

The **Sell** button on a row in Items is the only counter that buys: shop pages
stay buy-only, so there is one price to reason about and no second screen to
keep in step. Shops are a dump, not a market — they buy to resell, so
`sellPrice()` pays **half of the item's base price**, and never more than half
of what the shop is charging right now:

    Math.round(min(itemPrice(s, id), ITEMS[id].price) * PAWN_FLOOR)   // 0.5

That single cap is the whole anti-farming rule, and it holds from both sides.
Buy anything at a counter and hand it straight back and you lose half, however
hot the market is: a purchase can push the price to 2.8x and the counter still
offers half of base. The cap also means a crash-and-rebuy loop cannot pay —
buying pushes demand and supply in the direction that makes your next sale
worse, so a repeated buy/sell cycle settles into a steady loss instead of a
gain (`test/market.js` runs eight of them and needs every one to end poorer).

What still pays is **trading**: catching a bargain on the player market (an
under-priced listing, or stock you bought before a spike) and flipping it pays
a slim margin — the counter offers half of base, so a bargain at 40% of base
nets about a quarter. Asking for the real price means listing it yourself and
waiting for a buyer, which is the point: profit belongs to the player market,
not to a shopkeeper. Both prices come from one function, `sellPrice()`, and the
UI mirrors the same arithmetic in `Or()` for the "Sells for" line, the Sell
button and the "Shop pays you" line on shop rows.


## Travel

Travel pays through the player market, and the armory is what makes a whole
world tour worth flying. Three rules hold it together.

**A flight is a decision.** One leg is 18 minutes to the UK, 15 to Canada, 32 to
Mexico, 55 to Japan, 95 to South Africa and 120 to Switzerland, and a return
trip is two of them (a private island or better property cuts the time). Tickets
are $1,200, the bag holds 15, and the passport wants level 15. Sixteen-minute
plushie runs are gone: the cheap route is still the best rate per hour, but it
no longer prints money in a coffee break.

**A country is a table, not a hole.** Every foreign item has its own finite
stock in `destStock[id]`, refilled one unit at a time:

| item | on the table | one more arrives |
| --- | --- | --- |
| plushie, syrup | 6 | 40m |
| figurine, sombrero, beads | 5 | 50-60m |
| neon sign | 4 | 90m |
| watch, moose, wine | 3 | 100m |
| bracelet, sword, lacquer box | 2 | 150-170m |
| diamond, gold bar, chronograph | 2 | 300m |
| Xanax | 100 | none — one shipment at midnight |

**Xanax is an import and nothing else.** It is off every city counter and off
the Drugs shelf; the only box of it in the game is on the Swiss table, at
$150,000, and Switzerland is the longest round trip there is (120 minutes each
way). That table is not a trickle like the others: a hundred boxes land when the
day turns, and when the hundredth goes there is nothing there until tomorrow,
however long the flight took. A player is capped by the bag before the shipment
is, so a hundred a day is a city limit, not a personal one.

is a rotation around six countries rather than one shelf ground flat. An order
the table cannot fill is refused ("Only 6 Union Jack Plushie left in United
Kingdom."). Importing still lifts the home price, but at 0.35 of the old weight:
a flight used to be the largest demand signal in the city, which is exactly why
every repeat trip paid more than the last instead of costing more.

**The market is the exit.** A country sells at 68% of what the goods are worth
at home, and the counter at home still pays half of base, so a counter round
trip is a guaranteed loss — hand a 15-item bag back over the counter and you are
about $20k poorer. List the same bag on the player market at the going rate and
it is a profit, because a buyer pays your ask. That gap is the design: the
counter teaches you the goods are worth something, the market is where you learn
how much. Set a greedy price and nothing fills, so the ask is a real decision.

## Mercenary Coins and the armory

The **Mercenary** tab is the exchange centre. One of every foreign item — all
fifteen, one per destination — becomes a manifest worth **120 Mercenary Coins**.
The goods are destroyed and no cash changes hands: the desk is a sink, not a
shop, and it is why a full tour is worth flying rather than a reason to farm the
cheapest shelf.

| | amounts |
| --- | --- |
| manifest | 15 different foreign items → 120 coins |
| a tour costs | about $487k of foreign goods at 68% |
| one coin is worth | about $4,057 of destroyed goods |
| tiers | green 15 coins, blue 30, purple 50, yellow 75, red 110 |
| a full red suit | 5 x 110 = 550 coins, about 4.6 tours |
| armour art | five inline SVG pieces and one photographed coat, black shell and amber, transparent canvas |
| icons | 105 drawn glyphs, one gunmetal and amber palette, no emoji, no glow |

## The fight screen

The solo attack opens a page of its own, not a card floating over the street:
it takes the whole screen, scrolls on its own, and the back arrow or the call
button is the way out. The layout is the one the genre settled on years ago —
two mirrored halves, yours on the left, the target's on the right, each with the
same rungs in the same order so a comparison is a straight line across:

- **Header.** Name, level and style, the battle-stats total, life as numbers over
  a bar. Yours shows the energy the attack costs; theirs shows what they carry.
- **Portrait.** A silhouette lit in the colour of the best tier you are wearing,
  with a hit marker on it once the bar is under half. The seven worn pieces sit
  under it, small, in the order of the armour strip.
- **Lanes.** Primary, secondary, melee, temporary — each drawn, each with its own
  numbers, and each a button on your turn. An empty lane keeps its plate and says
  what it is missing instead of disappearing.
- **Bonus row.** Five cells: strength, defence, speed, dexterity and power, with
  the gear's percentage as the big figure and the absolute stat under it.
- **Tally bars.** `WON` on your side (what the fight has paid), `HIT` on theirs
  (the damage it has cost you).
- **Log and call.** Full width under the halves: the action/time log the shim
  keeps, then the one button that starts, flees or closes the fight.

**Criticals are the same rule for both fighters.** Every landed swing rolls one
critical at ten percent; it lands in the head, throat or heart for 1.75× the
clean hit, and every other swing takes the multiplier of the part it found.
Across the spread that is worth about 12% more expected damage per landed hit,
and it is worth it to whoever is swinging — you or the target. The turn-by-turn
screen, the one-call scrap and the group room all damage through the same
function, so no side crits on a private rule, and each card's foot carries the
last critical its owner landed.

The result is a single card in the middle of the page — *You won*, *You lost*,
*Escaped* — with the facts and a Continue button, and nothing else competing for
the thumb.

## Icons

Every icon in the game is drawn, not emoji and not a stroke glyph: the sidebar's
twenty section marks, the three weapon classes, and the thumbnails on items,
crimes, gym drills, jobs, courses, properties, targets, missions and factions all
come from one set of 105 glyphs on a 24-unit canvas. They use the armory's
material - a gunmetal shell with one pale specular band, dark recesses, amber
accents and a gunmetal hardware tone - as flat fills, so a glyph looks the same
on a dark panel as on a tinted one and never inherits `currentColor` from the
button it sits in. Thumbnails keep their category colour, but on the border: the
plate behind the glyph is the same dark plate everywhere. The whole set is
inline, so there is nothing to fetch and nothing to 404.

Glow is a premium-gear privilege: only the armory's cards and their pips cast
light, because only they are paid for in Mercenary Coins. No icon, nav mark or
thumbnail has a drop shadow, a halo or a bloom of its own. National flags in the
destination list stay flags, since drawing them as gunmetal badges would lose
the thing they are there to say.

A manifest is roughly one red-tier piece, or a green and a blue and change, so
the first thing a tour buys arrives in the same session.

**Two tabs, and six slots inside the second.** Weapons (accuracy and damage)
has three lanes — melee, long range and short range — and all three are worn at
once, so a long gun, a pistol and a blade each keep their own ring and their
perks apply to their own lane. Armory (armour rating) has six slots —
**suit, helmet, chest, gloves, boots, trousers** — each with its own five tiers,
one piece worn per slot at a time. Weapons trade the two stats against each
other by lane (melee leans on damage, long range on accuracy, short range an
even split). Armour has no stat perk at all: it divides its tier across the
suit by weight — suit 25%, chest 25%, helmet 15%, trousers 15%, boots 10%,
gloves 10% — so the six weights add up to exactly one whole tier: green 30,
blue 38, purple 46, yellow 52, red 60 armour. One armour point is one percent
off every hit that lands, so a full red suit is 60% off, the same the single
plate used to give, but six commissions to build instead of one. Armour climbs
the same way weapons do: even the green suit (7.5 rating) out-protects the best
coat sold over a counter (7.2), so a commission beats cash at every tier.

The **suit** is the sixth slot and the one that covers the rest: the
commissioned coat, drawn as a black leather trench with blue seam light, priced
and tiered like every other piece. The Armor Shop's suit wall sells the ones
you can wear without a commission — see the suit wall below.

The shop's own suits — the leather jacket, the vest, the riot gear, the
exo-frame — were deleted from the game. Their item definitions are gone, so no
shelf stocks them, no market listing or crime drop hands one out, no target
wears one, and a save that still held one loses the row, the equipped slot and
any listing of it on load. The *Shop suit* box in the fight's armour strip is
still there and still reads empty; it is where the shop's next set of armour
will land once it exists. The armory's six pieces are untouched and are the
only armour in the game until then.

No gear number is a percentage any more. A weapon's perks are **accuracy**, a
flat rating read on the same scale as a fighter's speed and added to the
attacker's side of the speed-and-dexterity roll, and **damage**, a flat number
added to whatever is swung in that lane. Both climb with the tier, so a lower
tier is a lower weapon: accuracy runs 350 / 550 / 750 / 1000 / 1300 and damage
32 / 38 / 44 / 50 / 56 before the lane split, and every new kind or tier is
given its numbers in `GEAR_TIERS`/`GEAR_KINDS` rather than a share of the
trained stats. Premium gear is the better weapon at every tier: green carries
26 long / 29 short / 32 melee, red carries 45 / 50 / 56, and the best anything
on a counter can manage is 23.5 / 22.5 / 28.5. Armour is a rating too: the worn pieces add up, and the total is the cut
taken off a landed hit, capped at 60%. A weapon stacks with the shop's own
damage: gear is an edge in a fight, never a replacement for a trained body or a
bought gun.

The glow sits on the piece, not on the frame around it. Every card carries a
tier-coloured drop-shadow that follows the drawing's own outline — two stacked
shadows, a tight 1.5px edge and a 7px halo, cast from the alpha of the
silhouette — so the light wraps a helmet the way it wraps a gauntlet. There is
no tile, no gradient plate and no coloured ring behind the art: the piece floats
on the card.

The armour art is a matching set in one material, styled after the Rift's own
dropsuit: a glossy black composite shell with a hard specular band down one
side, an amber crown panel and visor,orange accent plates on the knees, soles and belt, and gunmetal hardware bolted over it. The helmet carries
the full face rig — crest panel, wide visor, respirator with vent slits and
side pods — and the rest repeat its vocabulary: high-top boot with plated toe
and orange outsole, and trouser legs with squared knee caps. The gloves are
their own piece: a black aniline racing glove with a carbon-fibre knuckle
guard, perforated back panel and gold stitching. All five are inline SVG with
gradient-shaded paths (no bitmaps), each with its own sheet of gradients keyed
to the piece so two cards can never share an id. Nothing is fetched, nothing
404s and nothing breaks on a static host; armour cards also carry five tier
pips.

**Supply is elastic, and trails the sink.** A design opens **4** commissions,
plus **1** for every **4** manifests exchanged, capped at **24**. Supply follows
what the exchange centre has actually destroyed at a fraction of the pace, so
the armory grows more slowly than the city does and a collection stays a
collection.

**Profit is elastic, and front-loaded.** Every piece of a design costs **10%
more** than the last, up to **2.5x**: the first buyer of a run pockets the
spread, the last pays fair value. Trading a piece back pays coins — **70%** of
what it cost, rising to **120%** for a piece that has won 300 fights while
equipped. Value therefore grows with use and never with waiting: parking gear in
the locker earns nothing, and there is no interest rate to arbitrage.

**Gear never becomes money.** Coins are spend-only, pieces are account-bound,
and `listItem` takes item ids, not gear serials, so a piece cannot be listed on
the player market. That is deliberate: a fixed agency price is the only exit,
which keeps the armory's total contribution to the economy a known number
instead of a live auction with a minted buyer on the other side.

## Property

Properties are deeds, and deeds are tradable. The estate agent's price (the
"Buy" column on the Properties page, and each property's `buy` value) is fixed
for all time — supply and demand never touch it, so it is the anchor every
other number is measured against. What does move is the resale price: each
property type has its own `propertyMarket[id] = { d, s, p }`.

The agent sells deeds outright and **does not rent**: there is no hourly rent,
and its "Rent" column and button are gone. Rent exists only between players, in
the **Deed market** — a page of its own, opened from the Deed market panel on
the Properties page — where deeds can also be bought, sold and listed.

Supply there is not a running tally — it is the number of deeds of that type
already on the shelf (`100 + 6` per listing). That makes listing and withdrawing
exactly reversible: list a deed and the resale price eases by a fixed proportion,
cancel it and the price is restored to the cent, no matter how many times you do
it. Only a completed sale is demand. Resale follows the agent price through the
same soft knee, bounded at 0.6x-1.9x, and drifts back to 1x over the hours.

Other sellers' deeds find buyers too (cheapest ask first), so the shelf is not
wallpaper: it churns, and that churn moves the market.

You can own as many deeds as you like, and the agent has no one-per-customer
rule: it will sell you the same property as many times as you can pay for it.
Each purchase is a separate deed, so a second island can be lived in, listed or
rented out independently of the first. The **Deed market** panel under the
estate agents on the Properties page opens the market in its own page:

- **My deeds** — every deed, its resale value against what you paid, and
  whether it is empty, listed or tenanted. Live in any of them, list one for
  sale at your own asking price, or offer it for rent.
- **For sale** — deeds other players are selling, compared with the agent price
  and the current resale market. Buy at their asking price; it becomes your deed.
  Each row also has a **Move in** button: it is only live when you already own a
  free deed of that property, and moving in takes you to yours, not the listing.
- **For rent** — places other players rent out, with the market rent alongside.

Selling is not instant and not guaranteed: a listing is only paid when a buyer
is actually waiting. Each property type has a small pool of buyers, and a fresh
one turns up every 90 minutes; a due listing with nobody to sell to goes back in
the queue. A price at or under the market finds a buyer in minutes, a greedy one
can sit for days. No buyer pays more for a used deed than the agent charges for a
new one, so a pumped resale price cannot be cashed out: buy at the agent's price
and a round trip always loses the 4% fee. Buy low from another player and sell
into a hot market for a profit — or overpay and take the loss.

If you want out now, every deed has a **Sell now** button: the agent takes it
off your hands immediately for 80% of the current resale market, capped at 80%
of the agent's own price. The cap is what keeps the buyback honest — it means a
deed bought from the agent can never be sold straight back at a profit, and
repeated buy/sell cycles settle on a price rather than pumping it upward. It
also drives one unit of demand out of the market per buyback, exactly undoing
the demand that buying the deed created.

Every deed you hold also costs **upkeep**: 0.6% of its current resale value
every week, home included, taken from your pocket and then from the current
account. It is the one cost in the game that grows with a portfolio, so property
is a place to live and rent out rather than a free warehouse for cash.

### Fit out

The **Fit out** tab of the Deed market is where money turns into battle stats. A
**Recovery suite** lifts the happiness ceiling — the multiplier on every training
session — by 1,000 a level, and each level costs 55% more than the one before
($500,000, $775,000, $1.2M, and so on). The ladder is capped at 20 levels: the
last one costs $2.07B and the whole run of twenty is $5.82B, which takes the
ceiling from 10,000 to 30,000. You need a home of your own to install one, and
the suite is yours: sell the house and it stays with you.

Until you buy suites, happiness stops at 10,000 no matter how many drugs you
stack, because that cap is the exchange rate between cash and power. The tick,
the drugs that fill the bar and the training multiplier all read the bought
ceiling, so a suite turns cash into a permanently bigger stack. The price curve
is the brake: level 10 costs $25.8M on its own and the ceiling only reaches
20,000 by then, so each level buys a little less than the last. At level 20 the
ceiling stops at 30,000 — a full stack is worth **+190%** gym gains against the
unfitted 10,000 — and the button reads *Fully fitted* rather than offering a
level that does not exist.

A drug or booster that can no longer move either meter is refused instead of
being eaten: when energy is at the 1,500 stack cap and happiness is at the
ceiling, the Items page's Take button reads *Max cap hit* and tapping it only
notifies you. The action itself fails with `Max cap hit`, so no other path can
burn a pill for nothing.

Rent is weekly. A tenant pays a week up front when they move in, then every 7
days; if you rent from another player and cannot cover a week, you are evicted
to the street. The landlord's guarantee is the same in reverse: tenants can give
notice, so a rented-out deed is not an annuity.

## Bank

Rift City Mutual has its own tab in the side slider (**Bank**, under
**Properties**). It has a current account — deposit cash, withdraw it — with no
monthly fee.

Cash in your pocket is **muggable**: lose a fight and the winner takes **15% of
the cash you are carrying**. The money does not evaporate — it lands in the
winner's own wallet, and a rival holding any of your cash stays on the target
list (flagged "Holding $X of your cash") through **New targets** and the
two-minute roster top-up until you beat it back out of them. Each win against
them takes 10–25% of what they carry and reduces what they owe you by the same
amount, so a bad night is recoverable rather than a write-off. Money in the
current account, in a fixed-term plan or in the property market is untouched by
a beating, so the account doubles as a place to park a bankroll before you go
looking for trouble. (The interest below is the other reason to keep it there.)

**Transfers.** Send money to any player in the city by name: rivals, the Hall of
Fame, prisoners, landlords, tenants, deed sellers. The fee is 3% of the amount
with a $25 floor, charged on top, so the recipient receives every cent you sent
and your account is debited the amount plus the fee. It is irreversible and
there is no recall.

**Loans.** The bank lends against a credit score (300–850, starting at 620) and
your net worth — cash, items, deeds and the bank, minus what you already owe —
and the limit is half of that, scaled by the score, so borrowing does not raise
your own facility. Each week's interest is added to the balance before the
instalment is taken, which is why a loan is a real cost and not free credit. The rate runs
from 0.60% a week at 850 down to 2.00% at 300, and the money is paid into your
account over a 4, 12 or 26-week term at a level weekly instalment. Instalments
are direct-debited when due — the account first, then the cash in your pocket,
except while the auto-desk is trading: then the account alone pays, and an
instalment the account cannot cover waits where it is, unpenalised and not
missed, so the desk's trading cash is never debited under it.
A missed instalment adds 3% to the balance, costs 35 credit points and puts you
in arrears, where the bank will not lend or take new investments and offsets 35%
of your deposits against the debt each week. Paying on time is +2 points,
clearing a loan is +10.

**Daily interest on the current account.** Whatever is deposited in the current
account earns **0.04% a day**, compounded daily and added by itself, whether you
are online or not (up to 120 days of offline time at once). It is paid on the
balance only — cash in your pocket earns nothing — and it is a safe place to
park a bankroll, not an investment: every fixed term pays more, and a loan
costs more per week than the account earns.

**Four plans.** On top of that, money can be locked into one of four fixed terms
for a better rate. On the day a term ends the principal plus the profit pays
itself into your current account — nothing to sell, no price to watch. The
longer the lock, the better the weekly rate.

| Plan | Locked | Pays | Profit on $10,000 |
| --- | --- | --- | --- |
| 2-week Bond | 2 weeks | 0.45% a week (≈26% a year) | +$90 |
| 4-week Term Deposit | 4 weeks | 0.70% a week (≈44% a year) | +$283 |
| 8-week City Bond | 8 weeks | 0.95% a week (≈64% a year) | +$786 |
| 13-week Long Bond | 13 weeks | 1.20% a week (≈86% a year) | +$1,677 |

Rates are quoted weekly because a week is this game's unit of time; the yearly
figure is what the weekly rate compounds to. Typing an amount into a plan's box
reprices its expected profit line before you commit. The minimum is $1,000.
Every plan is fixed-rate and cannot lose money. Breaking one before its term is
up returns the principal less 2% and forfeits the profit; leave one alone and it
pays out by itself, even while you are offline. Saves made before the funds were
removed are closed out at their last market value, and an old savings balance is
moved into the current account the first time the bank is opened.

**The Rift Exchange.** The bank's last tab is the share market: twenty-four
listed houses across thirteen themes — tech, AI, energy, health, defence,
retail, metals, crypto and the rest — a price that steps every second, a chart of the last ninety steps, a
fixed dividend per share a game day and a broker's commission each way. A long's
dividend is credited to the wallet and taken off its cost basis, so a sale's profit
counts it once. Buy and sell at 25/50/75/100% of the cash or the holding, or sell
shares you do not own:
a short owes the shares back, needs a 30% cash margin and pays the dividend out
rather than collecting it — and it never banks the sale price. Only the
position's own profit or loss moves the wallet: the short is marked against the
tape on every step, so the cash on you rises and falls with it instead of
jumping by what was sold, and a cover settles whatever the mark had not already
taken. A short's profit is what the sale would have banked against the cost of
buying the shares back now, so the commission on **both** legs and every
dividend the position has paid come off it; the same basis is carried through a
partial cover, and a save written before this accounting existed starts carrying
its shorts from wherever the tape stands the first time it is read, leaving the
wallet untouched: the number of shares in a short never moves the cash. What
moves it is only the profit or the loss. Because a mark is not settled money, a
profit still on the tape cannot be spent or banked ahead of the trade that has to
pay for it: purchases, deposits and loan repayments read the settled cash, while
the headline figure stays live. And a loss that outgrows the wallet is a debt the
player carries — closing the short charges it in full instead of rounding what is
owed away to zero. The desk also keeps working
orders — **buy limit**, **buy stop**, **sell limit** and **sell stop** — that
fill off the tape: a limit fills at its own price or better, a stop fills at the
market the step it is touched, and the other leg of a bracket comes off the book
the moment one leg fills. Beside the P/L counter the **Bot** switch hands the
book to the auto-desk, which runs eleven rules off the same ninety-step tape and
labels every trade with the rule that made it:

- **trend** — long only in a running-hot phase with the 30-step average over the
  80-step one, short only in a sliding phase with the reverse.
- **breakout** — a new 40-step high (low) in the direction of the phase, and
  only while sixty-step momentum still points that way.
- **momentum** — the two strongest names over sixty steps get first refusal on
  the long slots, the two weakest on the short slots.
- **swing** — a pullback to the middle of the 40-step range inside a run (a
  bounce inside a slide, for a short).
- **news** — a headline shock that carries the tape to a new extreme is traded
  in the direction of the shock, not faded.
- **gap** — a hole in the tape left by a repricing, taken in the gap's own
  direction while the name holds it, with a tighter stop than a trend gets
  because the hole already says where the trade is wrong.
- **squeeze** — forty steps held inside a box narrower than four percent, then
  the side that breaks out of it, with the far side of the box as the stop.
- **relative strength** — a name outrunning the whole book's sixty-step return
  by two points is bought in a rising tape, and one falling that far behind it
  is sold in a sliding one, whatever the market itself is doing.
- **mean reversion** — in a quiet or correcting phase, a listing a tenth under
  its 20-step mean is bought back to the mean (a tenth over, sold back to it),
  because a smaller gap would not pay the commission.
- **pairs** — two same-risk houses whose prices have drifted 3σ apart from their
  own means keep the desk off the rich leg and out of the cheap one.
- **carry** — the top-yield name near its payout takes 8% more size, and the
  desk will not open a short into a payout it would owe.

A stop just beyond the tape opens a trade, a sell stop trailed under the best
price (a buy stop over the worst, for a short) and a quarter take-profit close
it, in parts: a tenth ahead banks 40% of the trade, a fifth banks another 35%
and the rest rides to the quarter, so a run that turns back after the first
slice has already paid the desk. The desk risks at least 8% of the price — its
round trip already costs the listing's own rate in commission, so a tighter
stop would only feed the fees. Mean-reversion
trades close at the mean or after 90 minutes, news trades when the headline
window closes, and everything else at market when its phase ends. It trades an
a tenth of the equity a slot and holds ten positions at once — a working entry
is not one of the ten, so it can wait under the tape for a full book and is
pulled rather than filled if the book fills while it waits — and scales size
down when the tape is wilder than usual. The tenth is what a slot may spend,
not a reason to skip a name: a listing whose one share costs more than the tenth
still gets that one share when the risk budget can carry the stop, which is what
lets a modest wallet fill the ten instead of leaving the dear names unbought.
It trades the cash on the wallet and nothing else: a balance at the bank is not
buying power for the desk, and while the desk is running the bank is shut: the
bank page comes back with every money-moving control disabled — deposit,
withdraw, transfers, loans and repayments, term plans and breaking one early —
under a small line saying to switch the desk off first, and the actions refuse
the call too. Money only moves between wallet and account with the switch off. Switching it off flattens the book: every position
the desk opened is closed at the market, win or lose, its working orders come off
the book and the cash is back on the wallet. The finished orders live on the
bank's **History** tab rather than behind a button of their own: every completed
order — entry, exit, commission, the rule that made it and the profit or loss,
green when the trade made money and red when it lost — with the realised total at
the top. Two buttons sit beside the switch: **Close profit long**, in green, books every long that
is still ahead once the exit commission is paid, and **Close profit short**, in
red, does the same for every short; anything under water, or only up by less
than the fee, is left alone. Under the P/L row sit three more buttons —
**Risk 5%**, **Risk 10%** and **Risk 25%** — which run the same desk at a higher
appetite: the plain switch is the one percent it was built on, and each of these
starts it at five, ten or twenty-five percent of equity risked a trade. Nothing
else changes — the eleven rules, the brackets and the heat rule stay as they are
— while the budget a trade gets, the heat cap (ten slots at the new percent,
never past the whole book) and the notional a slot may spend all scale with it.
A five-percent copy carries five times the position of the one-percent desk for
the same stop, and at twenty-five the slot is the whole wallet, so the stop is
the distance that puts a quarter of equity at stake across it: the copy trades
with a wider stop rather than with borrowed money, and if the wallet cannot pay
for the size the appetite needs, it does not take the trade. The
running appetite is the one drawn lit, and tapping the plain switch again brings
the desk back to one percent. The take-profit runs the other way to the
appetite, because the same move is worth five times as much to a copy risking
five times as much: the quarter the one-percent desk waits for becomes fifteen
percent at five, twelve at ten and nine at twenty-five, and each slice comes off
at the same ratio, so the highest appetite is out of a winner soonest. The cards, the desk's position list and the Total
P/L counter all price a position the same way — the tape against the cost and
the commission its own close would pay, half the listing's rate on a trade the
desk opened and the full rate on one bought by hand — so a figure drawn green
is the money that close would leave, and the counter says beside the figure how
much exit commission it has already taken off. The two close-profit buttons read
that same figure, so whatever the counter paints green is what they take. The headline is the open book and nothing else,
so a desk with nothing on it reads zero whether its switch is on or off; what a
close already banked stays in the wallet, and the bank's History tab lists every
fill behind it. On the short side that basis is the sale's own money:
the proceeds less the entry commission and any dividend paid since, so a short
only reports a profit once its cover has cleared every cost the position has
carried — and because the position is marked into the wallet as the tape
moves, the cash on you already carries that figure, up or down, while the trade
is open. The confirmation says how many positions were closed and what
they realised, and the history records the same money. The cash in the header
is the total: the wallet plus what every long is worth at the tape now, so a
holding moves money into shares rather than spending it, and a step of the tape
moves the total by what it moves the shares — which is what the desk's Open P/L
moves by. The Exchange panel names all three — that total, the cash on the wallet, and the
shares at the tape — so the arithmetic is on the line, and the shorts' live
figure is marked as already inside the cash. The auto-desk card splits the same
pair: its cash line is what may leave the wallet, which is the wallet less any
profit still riding on a short that has to be bought back first, and its equity
is that same total.

The tape itself behaves more like a market than it used to. Every house carries
a volatility state that clusters — a busy stretch keeps the next steps busy, then
calms down — and now and then a step is far larger than the noise alone allows,
which is the fat tail that stops get gapped through. A market factor and a
theme factor ride on top, both slow random walks rather than oscillations, and
a gap needs no extreme and no phase: every step draws its own small chance,
so the wait between two of them is random too — a couple of minutes of quiet,
then a lurch an hour or two later, up or down, whatever the tape's level. So
the four tech houses move together, the three AI houses move together, and the
whole book leans one way for a stretch before it leans the other. A ship that
sails against that tide pays the commission twice.

The book has downturns of its own, and they are its own: a wave starts every six
to ten days, runs two to three days, and gives up fifteen to twenty-five percent
of everything quoted. It is drawn from the save's own seed, so the same save
sees the same slides, the same lengths and the same depths however it is walked
or caught up; the wave pulls the whole book down its path through the market's
tide, so a holding loses value because the tape fell, never because the account
was charged, and the Exchange's news line and every listing's headline name the
slide while it runs. A player who comes back after a week finds the tape where
the market left it: seven days of steps are replayed, a few milliseconds at a
time and saved as they go, so the page keeps painting and taking taps on a phone
instead of freezing while a week is caught up.

The auto-desk sizes from its stop, and the money at risk at that stop is exactly
the appetite the buttons sell: one percent on the plain switch, five, ten or
twenty-five on the copies, and nothing quietly trims it. A wild name takes fewer
shares than a quiet one for the same money at stake; a share whose own stop fits
the budget is still taken when a slot cannot buy more than one, so a modest
account can fill its slots; and when the notional a slot may carry is what binds
first (the twenty-five percent copy, or a tight-stop name at ten), the stop is
widened to the appetite over the shares rather than the stake being cut, because
a wider stop is bought with the book's own cash and needs no leverage. A trade
the budget cannot carry at a stop wide enough to be a stop is left alone rather
than taken smaller: the percentage on the button is a promise, not a ceiling.
The book may hold at most 10% of equity of open risk between them at one percent
(ten positions at a percent each, the heat cap, which scales with the appetite);
one theme may hold three positions; and a name that has just been closed is left
alone for ten minutes while the book is full and two minutes while a slot is
spare, so the desk can still fill all ten. It also refuses any trade that would
be against the market and theme tide. The commission follows the trade, not
the position: every leg the auto-desk works itself pays half that listing's own
rate, rounded to the cent, so a name it opens and closes costs the listing's
single rate instead of the double a by-hand order pays on the same shares, and
the flatten when the switch goes off counts as the desk's own. A leg you work
pays the full rate even on a name the desk opened: close one by hand, or add to
it yourself, and that side is charged like any other by-hand order. The desk card shows the budget, the
heat in use and the slots left, and the sweep in `sim/botsweep.js` scores it on
a seeded tape: twelve seeds of two hours on the shipped config — ten positions, a
tenth of equity a position, 1% a side, an 80% first bite — averaged 48.7% return
(median 38.0%, worst seed 32.1%) at a 3.3% median drawdown and an 8.1% worst one.
Every config on a seed walks the identical tape — the sweep freezes the clock
before the reset, so a rerun reports the same numbers — and the same desk entering
once at full size scored 57.0% (median 54.9%, worst seed 40.3%) at a 3.3% median
and 8.9% worst drawdown on those seeds. Because every trade now risks exactly the
percent on the button, those drawdowns are the appetite coming true rather than a
slice of it being quietly held back.

The rungs, re-scored on the same seeds after that change (median return, worst-seed
drawdown): 0.6 31.8% and 6.3%, 0.7 36.9% and 6.2%, 0.75 35.4% and 8.0%, 0.8 38.0%
and 8.1%, 0.85 42.8% and 8.2%. The ladder no longer has the clean peak the older,
quieter sizing showed — the spread between rungs now sits inside the seed noise,
and entering once at full size pays more than any second bite — so 80% stays as
what the desk ships with rather than as a figure the drawdown budget picks out.
Moving it is a balance decision, and `--configs` re-scores it on the same tape
before it is made. That is a simulator reading on a generous, seeded tape, not a
promise; every knob above is a field on the auto-desk's config.
Every close — a button, a by-hand sale, a working order or the desk — is written to
the history with who did it.

The desk keeps a lesson book (the figures in this paragraph were measured on the
older sizing, before a trade risked its whole appetite, so read them as the shape
of the finding and not as current numbers). Every close is filed under the rule that made the
trade and the tape it was made on — calm, normal or wild, read off the ATR — and
the losses are what it learns from: three losses in a row on the same rule and tape
with no win since put that book to bed for fifteen minutes, so no entry comes
from it while it is cold; one win wakes it again. On the same twelve seeds the
book is worth about six points of median return at the shipped size — 78.8%
against 73.1% with it switched off — and it buys no drawdown at all: the median
is 2.3% against 2.4% and the worst 6.8% against 4.8%, so what the book buys is
return, and the tail is deeper for it. It does not trade less either — 304 losing
closes out of 704 against 297 out of 706, 56.8% winners against 57.9% — so on
these seeds it is a return filter, not a risk one. A colder book that sits out
after only two losses and for three quarters of an hour was measured too: 73.9%
median at a 2.9% median and 4.8% worst drawdown, 253 losing closes, the best win
rate of the three (63.6%) and the best worst seed (56.3%), so it lands between
the shipped book and no book at all on return and trades the least. The shipped
pairing — three losses and a quarter of an hour — is the one with the highest
median return of the three; the colder book is the choice when the worst seed
matters more than the median. Two losses on a quiet tape do
not stop the same rule trading a wild one, which is the point of keying the lesson
to the tape and not to the rule alone. The panel's "What it has learned" section
lists each book with its wins, losses and whether it is sitting out, and the desk
reports how many times it has averaged in.

An entry is filled in two bites, which is the one form of averaging down that
leaves the risk budget intact. The first fill is 80% of the sized position and the
stop is set for the whole planned position at once; if the price then falls to
half the distance to that stop, the desk buys the rest under the same stop, and a
short adds the same way when the price rises half the distance to its stop — capped
by the trade's leftover risk budget, by the heat the book has free, by the
tenth-of-equity slot and by the first fill, so the add can never be bigger than
the bite that opened the trade, and the stop is never widened to make room. The
average falls and the risk does not: the trade still loses at most its one percent
at the stop, and a smaller loss is the whole of the gain. Doubling into a loser is
not this — published comparisons put martingale sizing behind fixed size on every
measure and far ahead on risk of ruin, and an unplanned add that needs a wider
stop is the same mistake wearing a different hat. The straight-line counter-check
is the one that matters: a trade that runs never gets its second bite, so the desk
holds less of it than it would have, and the sweep above is where that shows.

The article those rules come from lists thirty categories; the ones this market
cannot express are not pretended here. Options and volatility straddles, forex,
bonds, gold, macro and seasonality need instruments the Exchange does not list,
index and sector rotation need an index, and scalping cannot survive a 4% round
trip — that is why every rule above needs a move far larger than the fees.

## Gym

A session costs 50 energy and **4 happiness for every point of gain it pays,
with a floor of 140**, and the gain per session grows with level and with the
happiness you are holding at the time — then it is halved, so stats climb at half
the pace of the live site. Pricing the session off the gain it buys is what keeps
one exchange rate across the whole game: a point of battle stat costs about four
happiness, which at **$400 a bottle of Cannabis — 240 happiness, so $1.67 a
point — is about $6.70 of mood**, whatever your level and however big the bar
you are holding.

The stack therefore buys *size*, not a discount. A full 10,000 bar pays a 248
happiness session for 62 stats — about fifty-five sessions to a tank; a beginner's 500
bar pays the 140 floor for two.
Charging a share of the stack instead — the previous rule — quietly inverted
that: a full tank trained at about 8 happiness a stat and a thin one at dozens,
so stacking mood made training cheaper rather than bigger, and a player whose
money ran out mid-session was left with a half-empty bar and a third of the
stats. Energy is the throughput limit again, and cash is the price of the
happiness that fills it.

The shelf is the other limit, and it is the one that makes a bottle price a sink
rather than a wall: a drug shop stocks ten of something and refills one every ten
minutes, so how much a player can train in a day is set by supply, not by the
price. Raising the price of Cannabis moves money out of the economy without
costing anyone their gains; raising the happiness a session costs does the
opposite. The four stats are listed as
full-width rows rather than a grid of boxes: label and current value on one
line, the description under it, and the buttons beneath on a phone (beside the
text on a desktop). Each row carries two buttons: **Train +N** spends exactly
one session for 50 energy and that session's happiness price, and **Max Train**
spends the whole bar in a single action.

Max Train is deliberately different: it runs one session per 50 energy, and each
session is priced off the gain it would pay at the bar it meets — four happiness
a stat, never under 140 — so the price falls as the tank drains with the gain it
buys. When happiness is the shorter bar the run
empties it — down to the sliver too small to pay for another session — so the
multiplier drops and the player has to restock with drinks and drugs. When energy
is the shorter bar the run stops at what the energy can use and leaves the rest
of the bar alone: burning happiness it cannot turn into sessions would only
punish a player for stocking up. Every session in the
run is paid at the multiplier the bar averages over the run, not at the starting
peak, so one big train pays a steady amount per session instead of a burst on the
first and crumbs on the last. The gym tier multiplier is not touched: it comes
from the gym the player qualifies for and stays put.

**Momentum** is the second half of the reward: a Max Train also pays 2% of the
stat as it stood before the run, rounded down, on top of the session gains. It is
paid **once per run, never per click** — a single Train pays base gain only — so
the percentage cannot be farmed by clicking the bar down by hand. It is also
capped at four sessions of base gain, which keeps a huge stat from turning the
percentage into a runaway: above roughly two hundred sessions of base gain the
cap is what you get, and below it you get the full 2%.

Both actions go through the same rules: the per-train mission counter,
`stats.trains` and the training awards advance once per session, and neither can
run you past zero.

## Industry

The **Industry** tab is eleven sectors, and each one is a company you found, run
and can sell. The first rung is a food cart at $2,000 that any level can run, so
a level 1 player with the $2,500 a fresh save starts on can found it on day one;
above it the founding costs climb with the complexity of the trade, from a
corner shop at $250,000 to a launch yard at $60,000,000, and so does the level
the city wants behind you: 3 for a shop, 27 for the pad. The cart is not a simplified path: it settles on the same day, takes
the same buyer orders and reads the same retail news as the shop above it.

Every company settles once a game day, out of its own account:

- **What it sells** is the smaller of what the plant can make and what the city
  will take. The plant is `units × (1 + 18% per level)`, five levels in all.
- **What it makes** is that figure times a labour factor: a full rota runs the
  plant, a short one does not, and hands beyond the rota cost more than they add
  (wages go as the 1.2 power of the rota).
- **What the city takes** is `units × 1.25 × (1 + 10% a level of advertising) ×
  price factor × sector index`. The price factor is 1.4% of demand for every 1%
  of price above the market rate, so a dearer price sells less. The sector index
  is its own shares on the tape: a sector that is up sells more.
- **Net** is sales, less materials at `input` a unit, the wage bill and the
  site's fixed overhead. That is $90 a day at the food cart's defaults, $11,000
  at the corner shop's and $1,350,000 at the launch yard's, and the founding
  price takes 22 to 44 days to come back, longer as the plant gets dearer.

The levers are the price (80% to 120% of the market rate), the crew, a refit
(four levels, each 18% more capacity, for 50%, 90%, 150% and 240% of the founding
price) and advertising (five levels, 10% more demand each, at 8% of the founding
price times the level). A company that cannot cover a day is shut until money is
put into it; a halted one pays no wages and earns nothing, and the days it was
shut are not settled when it opens.

**The crew** is three to five named workers, and the plant runs on what they
give. Each has a skill and a morale: skill starts at 50 and climbs half a point
per day worked, and output is the plant's ceiling times a labour factor built
from the crew's average skill and morale. A day worked costs 2 morale; a pushed
shift adds 15% capacity for that day and costs 14, and a crew under 20 morale
starts to walk, one at a time. A bonus from the company account lifts morale 18
points, and a new hand can be hired up to five.

**Industry feeds the climb.** Every settled day pays experience on what the day
turned over (capped at 600), every tenth day on the books pays a merit, and every
badge pays one more the first time it is earned. The badges are First day, In the
black, Ten days, 100k units, First $1M day, Deal maker and Top of the line, shown
on the company card and kept forever.

**The city moves too.** One or two news stories are live at a time, each for a
day or two, and each one moves demand in a sector group by -30% to +40%: a port
strike in `industry`, a festival in `retail`, a chip shortage in `tech`. They are
on a ticker on the Industry page and as one headline on Home, and they are part
of the same demand formula, so the projection on the card already includes them.

**Buyer contracts** are the daily decision. Each company gets one to three named
offers at every settlement, each for a fixed number of units at a fixed price by
the next settlement, with a cash penalty if the order is missed. Accepting one
reserves that much plant time, so a big order is served before anything goes on
the open market; halting a company with orders on the book breaks them and pays
the penalties. The settlement card names every order that was delivered or
missed.

**Rivals** are three firms a sector, with their own price, capacity and book
value. They follow the same news, cut their price when yours is dear, add
capacity when demand runs hot and can trade themselves into the ground. The
**Market** tab ranks each sector by book value, with your company alongside them.

A company counts in net worth at **75% of its book, plus the cash in its own
account**, which is the same discount the agent pays on a deed. The agent buys a
company back at 65% of that same figure, so founding and instantly selling is
always a loss. You can hold one company to begin with, a second at level 15 and a
third at level 25, and each sector only once.

## Saving

Progress is saved in `localStorage` under `riftcity.save.v2`, so a phone and a
desktop browser each keep their own city. Open `/?reset=1` to start over.

## Differences from the live site

- **Accounts/PvP:** the live game authenticated with Freebuff and matched real
  players. Here there is no account and no server: rivals, prisoners, market
  sellers and the Hall of Fame are simulated locally. Every other system —
  crimes, nerve, gym/happiness maths, combat, hospital, jail/bail/busting,
  items, shops, player market, jobs, education, properties, travel, factions,
  missions, merits and awards — runs with the app's own numbers.
- **Sign out** does nothing, because there is no account to sign out of.
- Content tables (crimes, items, gyms, jobs, courses, properties, factions,
  destinations, merits, awards, missions) were recovered from the app's bundle
  and are reproduced exactly.

## The desk (email)

The city keeps an address of its own on [AgentMail](https://docs.agentmail.to). `agent-mail.mjs`
opens one inbox — created with a `clientId`, so a restart finds the same address instead of a new
one — sends the standing note on where net worth is counted, and answers what comes back over
AgentMail's WebSocket. No public URL and no tunnel: the socket was opened with the API key, so
nothing unsigned reaches the handler, and mail the desk sent itself is skipped so a reply cannot
ping-pong. The note and the answers carry the game's own arithmetic: cash, the bank, deposits at
maturity with their interest, and companies at 75% of book plus company cash.

```bash
cp .env.example .env    # paste AGENTMAIL_API_KEY
npm run desk            # open the inbox and answer replies as they land
node agent-mail.mjs --check   # one pass: open, send, receive, reply, exit
```

`AGENTMAIL_API_KEY` is read from the environment (a `.env` is loaded when present) and is the only
secret involved. `AGENTMAIL_DESK_TO` picks where the standing note goes; left empty it goes to the
desk's own inbox. Answered mail is labelled `desk-replied`; a reply saying STOP is labelled
`unsubscribed` and the desk stops writing.

## Tests

```bash
node test/harness.js   # boots the real bundle in jsdom, walks all 20 sections, runs key actions
node test/actions.js   # all 28 server actions, including travel, jail, market and losing a fight
node test/theme.js     # titled boxes carry the themed accent band
node test/market.js    # buying raises prices, selling drops them, shelf stock and
                       # the counter's half-price cap, UI follows
node test/deeds.js     # deeds, resale market, weekly rent, eviction
node test/property-ui.js  # the Deed market page drives those actions
node test/economy.js   # listings sell to real buyers; list/cancel cannot ratchet a price
node test/housing.js   # no agent rent; sell-now buyback price, cap, and no farming
node test/bank.js      # transfers, loan servicing, the four plans, and the Bank tab
node test/industry.js  # the cart and ten sectors, founding, the day, every lever and the page
node test/mercenary.js # foreign shelves, the manifest desk, elastic supply and profit
node test/balance.js   # fight win-rate and gym-progression probe
```

`node test/measure.js` breaks fights down into hit rates and damage per side.

## Economy simulation

`sim/` drives the real action handlers headlessly (jsdom, virtual clock, seeded
RNG) and produces a three-month report.

```bash
npm run sim          # 90 days x 4 logins, plus the exploit probes, then the report
```

- `sim/sim.js` — the runs: a clicking player, a Max Train player, an investor and
  a one-login-a-day casual player. Every cash movement is accounted from the
  game's own event log.
- `sim/probes.js` — targeted exploits (deed resale, loan/deposit spread, listing
  sales, smuggling, drug market impact, gym comparison, job pay).
- `sim/report.js` — writes `artifacts/economy-report.md` and a charted
  `artifacts/economy-report.html`.
- `sim/botsweep.js` — the auto-desk sizing sweep: seeded six-hour sessions of
  the real shim at a fixed start, equity sampled every game minute so a
  drawdown cannot hide between samples, and net P/L per rule. `--configs`
  takes `label=size:0.2,maxPositions:4` pairs and `--seeds` the tape seeds;
  everything else (hours, sample seconds, start cash, shim path) is a flag too.
  The clock is frozen before the reset, so a seed walks the same tape on every
  run and every config in it is compared on the same prices.

```bash
node sim/botsweep.js --seeds 1,2,3,4,5 --hours 6 --sample 60
```
