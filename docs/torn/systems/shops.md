# Shops

Status: `api` `measured against our own build`.

Self-contained. Everything needed to rebuild the city shops is in this file.

## 1. What the system is

Fourteen city shop counters, each with its own stock and prices. A shop sells items to the
player at its price and buys items back at its sell price. Shops are the source of
weapons, armour, medical items, drugs, boosters, tools and clothing at fixed prices, and
the sink that turns loot into cash.

## 2. The rules

- Each shop carries a list of items with a price and a stock pair: current and default
  `[api torn/cityshops]`.
- A shop's stock is finite and refills over time, so a shop can run dry `[api stock
  current vs default, measured: Big Al's Gun Shop shows items at 474 of 1,000 and 926 of
  1,000]`.
- Every item also carries its own buy and sell price in the item catalogue, so the price a
  shop shows and the price the item carries have to agree `[api torn/items]`.
- Shops that sell nothing in the API (Pawn Shop, Recycling Center, Cyber Force with zero
  stocked items on 20 Dec 2026) are buy-only counters: they take items and pay cash.

## 3. The fourteen shops and their stock

From the API on 20 Dec 2026. 110 stocked rows in total.

| shop | stocked rows |
| --- | --- |
| Big Al's Gun Shop | 36 |
| Docks | 17 |
| Bits 'n' Bobs | 14 |
| Print Store | 13 |
| Pharmacy | 9 |
| Nikeh Performance | 5 |
| Jewelry Store | 4 |
| Super Store | 4 |
| Post Office | 4 |
| Sally's Sweet Shop | 3 |
| TC Clothing | 1 |
| Cyber Force | 0 |
| Pawn Shop | 0 |
| Recycling Center | 0 |

### Big Al's Gun Shop (36 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Baseball Bat | 200 | 867 | 1000 |
| Benelli M1 Tactical | 4900 | 926 | 1000 |
| Benelli M4 Super | 32000 | 474 | 1000 |
| Beretta M9 | 2000 | 688 | 1000 |
| Bulletproof Vest | 50000 | 601 | 1000 |
| Butterfly Knife | 1750 | 380 | 1000 |
| Chain Mail | 4000 | 274 | 1000 |
| Chainsaw | 15000 | 520 | 1000 |
| Crowbar | 400 | 510 | 1000 |
| Dagger | 2250 | 343 | 1000 |
| Fiveseven | 9950 | 972 | 1000 |
| Full Body Armor | 75000 | 31 | 1000 |
| Glock 17 | 400 | 640 | 1000 |
| Hammer | 75 | 876 | 1000 |
| Hiking Boots | 6700 | 200 | 500 |
| Kitchen Knife | 1500 | 335 | 1000 |
| Leather Boots | 900 | 701 | 1000 |
| Leather Gloves | 750 | 44 | 1000 |
| Leather Helmet | 1250 | 551 | 1000 |
| Leather Pants | 1100 | 94 | 1000 |
| Leather Vest | 2500 | 40 | 1000 |
| M16 A2 Rifle | 53000 | 604 | 1000 |
| M4A1 Colt Carbine | 19500 | 449 | 1000 |
| Magnum | 23000 | 944 | 1000 |
| MP5 Navy | 5600 | 798 | 1000 |
| P90 | 9800 | 753 | 1000 |
| Pen Knife | 1000 | 551 | 1000 |
| Pepper Spray | 800 | 390 | 1000 |
| Police Vest | 10000 | 0 | 1000 |
| Raven MP25 | 550 | 996 | 1000 |
| Ruger 57 | 975 | 611 | 1000 |
| Sawed-Off Shotgun | 2400 | 334 | 1000 |
| Scimitar | 8600 | 911 | 1000 |
| Steyr AUG | 99500 | 261 | 1000 |
| USP | 2750 | 495 | 1000 |
| XM8 Rifle | 12500 | 643 | 1000 |

### Sally's Sweet Shop (3 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Bag of Chocolate Kisses | 150 | 0 | 1000 |
| Box of Sweet Hearts | 500 | 0 | 1000 |
| Lollipop | 25 | 0 | 1000 |

### TC Clothing (1 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Bandana | 500 | 995 | 1000 |

### Bits 'n' Bobs (14 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Bottle of Beer | 10 | 0 | 5000 |
| Bottle of Champagne | 4500 | 59 | 1000 |
| Box of Tissues | 20 | 1000 | 1000 |
| Bunch of Black Roses | 500 | 0 | 1000 |
| Bunch of Flowers | 5 | 468 | 1000 |
| Dozen Roses | 300 | 0 | 1000 |
| Fruitcake | 30 | 100 | 250 |
| Gasoline | 95 | 3882 | 9999 |
| Kitten Plushie | 50 | 359 | 2500 |
| Pack of Cuban Cigars | 400 | 0 | 1000 |
| Sheep Plushie | 25 | 0 | 2500 |
| Single Red Rose | 175 | 484 | 1000 |
| Soap on a Rope | 50 | 0 | 1000 |
| Teddy Bear Plushie | 30 | 339 | 2500 |

### Jewelry Store (4 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Diamond Ring | 5000 | 983 | 1000 |
| Gold Ring | 530 | 485 | 1000 |
| Plain Silver Ring | 100 | 87 | 1000 |
| Sapphire Ring | 300 | 166 | 1000 |

### Super Store (4 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Blank DVDs | 80 | 700 | 1000 |
| Personal Computer | 1350 | 866 | 1000 |
| RS232 Cable | 30 | 0 | 1000 |
| Spy Camera | 130 | 1226 | 2500 |

### Cyber Force (0 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |

### Docks (17 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Alpha Milano 156 | 14000 | 202 | 250 |
| Bavaria X5 | 35000 | 0 | 250 |
| Bedford Racer | 9000 | 0 | 250 |
| Çagoutte 10-6 | 8000 | 0 | 250 |
| Chevalier CZ06 | 75000 | 250 | 250 |
| Coche Basurero | 17500 | 0 | 250 |
| Colina Tanprice | 45000000 | 7 | 25 |
| Cosmos EX | 40000 | 0 | 250 |
| Echo Quadrato | 85000 | 110 | 250 |
| Edomondo S2 | 40000 | 37 | 250 |
| Nano Pioneer | 9500 | 0 | 250 |
| Papani Colé | 11000 | 0 | 250 |
| Sturmfahrt 111 | 95000 | 116 | 250 |
| Tsubasa Impressor | 55000 | 0 | 250 |
| Verpestung Sport | 12500 | 0 | 250 |
| Volt MNG | 38000 | 0 | 250 |
| Volt RS | 55000 | 0 | 250 |

### Post Office (4 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Birthday Wrapping Paper | 30 | 0 | 1000 |
| Christmas Wrapping Paper | 30 | 949 | 1000 |
| Empty Box | 5 | 291 | 1000 |
| Generic Wrapping Paper | 20 | 0 | 1000 |

### Pawn Shop (0 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |

### Pharmacy (9 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Disposable Mask | 5 | 0 | 1000 |
| Empty Blood Bag | 15000 | 0 | 1000 |
| Epinephrine | 900000 | 521 | 1000 |
| First Aid Kit | 15000 | 194 | 1000 |
| Melatonin | 300000 | 398 | 1000 |
| Morphine | 20000 | 598 | 1000 |
| Serotonin | 1300000 | 437 | 1000 |
| Small First Aid Kit | 7500 | 965 | 1000 |
| Tyrosine | 600000 | 30 | 1000 |

### Nikeh Performance (5 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Boxing Gloves | 450000000 | 0 | 1000 |
| Dumbbells | 450000000 | 641 | 1000 |
| Parachute | 450000000 | 325 | 1000 |
| Skateboard | 450000000 | 159 | 1000 |
| Vitamins | 80 | 298 | 1000 |

### Recycling Center (0 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |

### Print Store (13 items)

| item | price | stock now | stock default |
| --- | --- | --- | --- |
| Adhesive Plastic | 25 | 7342 | 9999 |
| Cardstock | 30 | 1157 | 9999 |
| Glue | 15 | 0 | 1000 |
| Lanyard | 20 | 0 | 1000 |
| Spray Paint : Black | 10 | 0 | 1000 |
| Spray Paint : Blue | 10 | 0 | 250 |
| Spray Paint : Green | 10 | 29 | 250 |
| Spray Paint : Orange | 10 | 0 | 25 |
| Spray Paint : Pink | 10 | 0 | 100 |
| Spray Paint : Purple | 10 | 0 | 100 |
| Spray Paint : Red | 10 | 0 | 250 |
| Spray Paint : White | 10 | 0 | 1000 |
| Toner | 800 | 0 | 1000 |

## 4. Rift City notes

Our build has 14 city shops and 110 stocked rows, generated from the same endpoint. This
file records the stock model (current and default) and the buy-only shops, which our
build does not model.

## 5. Open questions

- The refill rate and cap for each shop's stock.
- Whether the shop price ever differs from the item's own buy price.
- What the buy-only counters pay for each item category.

All three are lines in `gaps.md`.
