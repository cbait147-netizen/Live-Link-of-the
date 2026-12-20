# Pages: The city shops

Status: `measured` at 1280 on 20 Dec 2026. Self-contained. Shop prices and stock are in
`docs/torn/systems/shops.md`; this file is the page template and the shop list.

## 1. Addresses

Thirteen shops, twelve of them on one template and one on its own:

| shop | address |
| --- | --- |
| Big Al's Gun Shop | `/bigalgunshop.php` |
| Bits 'n' Bobs | `/shops.php?step=bitsnbobs` |
| Cyber Force | `/shops.php?step=cyberforce` |
| Docks | `/shops.php?step=docks` |
| Jewelry Store | `/shops.php?step=jewelry` |
| Pawn Shop | `/shops.php?step=pawnshop` |
| Pharmacy | `/shops.php?step=pharmacy` |
| Post Office | `/shops.php?step=postoffice` |
| Print Store | `/shops.php?step=printstore` |
| Recycling Center | `/shops.php?step=recyclingcenter` |
| Super Store | `/shops.php?step=super` |
| Sweet Shop | `/shops.php?step=candy` |
| TC Clothing | `/shops.php?step=clothes` |

All measured from the City map's own links `[measured]`.

## 2. The template

Every shop page measured carries, in this order `[measured]`:

1. **The shop's name as the page heading** — "Torn City Super Store", "Big Al's Gun Shop", "Pawn
   Shop" `[measured]`.
2. **A City control** back to the map, and on some shops a Tutorial control `[measured]`.
3. **A shopkeeper**, named, with a quoted speech bubble that explains what the shop sells and how
   it works. Measured: Ricky at the Super Store ("We sell electronics from consoles to DVD
   players. We also buy back any unused electronic goods if you don't want them."), Big Al ("Well
   what can I say? I sell guns… 90% of the guns I sell here are actually shipped in from other
   countries"), Felix at the Pawn Shop ("If you're looking for a safe place to offload your
   donator packs… We also dabble in contraband goods like bearer bonds and counterfeit manga")
   `[measured]`.
4. **A buy table**, headed "Buy items from <shop>", one row per item: the item's name, its price,
   then its type and stock in brackets, measured as "RS232 Cable / $30 / Other (990 in stock)",
   "Spy Camera / $130 / Tool (892 in stock)", "Personal Computer / $1,350 / Tool (865 in stock)",
   "Hammer / $75 / Melee (872 in stock)" `[measured]`.
5. **A sell table**, headed "Sell items to <shop>", with Value and Amount columns and a "SELL
   ITEMS" button plus a Select All control, listing only the player's items that shop will take,
   measured at the Super Store as "Cell Phone x3 / $125", "DVD Player x2 / $25", "Personal
   Computer x2 / $300", "RS232 Cable x2 / $15" `[measured]`.
6. **An empty sell state**, measured at the Pawn Shop as "You have no items of this type to sell."
   `[measured]`.

## 3. What each shop buys and sells

- **Super Store**: electronics. Sells cables, blank DVDs, spy cameras and personal computers;
  buys back electronics `[measured]`.
- **Big Al's Gun Shop**: weapons and armour. Its copy explains that melee is close combat, that
  temporary weapons are single use, and that primary and secondary weapons need ammo from the
  ammo locker `[measured]`. It carries a separate "Buy Ammo" control `[measured]`.
- **Pawn Shop**: donator packs and contraband (bearer bonds, counterfeit manga), buying rather
  than selling to the player `[measured]`.
- The remaining ten are named and addressed above; their stock was not opened in this run
  `[gap]`. The API's city shop data covers their prices and stock, and is recorded in
  `systems/shops.md` `[api]`.

## 4. States

- **Shop with stock**: the buy table with a stock count per row `[measured]`.
- **Player holding nothing the shop wants**: the empty sell line `[measured]`.
- **Player holding items the shop wants**: the sell table with values `[measured]`.
- **An item out of stock**: not reached `[gap]`.

## 5. What the build must reproduce

One shop template with a named shopkeeper and their speech, a buy table whose rows carry price,
type and live stock, and a sell table that lists only what that shop will buy, with a select-all
and a single sell action `[measured]`.
