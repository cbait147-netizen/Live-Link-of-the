# Stock market

Status: `api` `measured` (1280).

Self-contained. Everything needed to rebuild the stock market is in this file.

## 1. What the system is

Thirty-five corporations the player can buy shares in. Shares pay two ways: a passive
benefit that switches on once enough shares are held, and an active benefit that pays a
dividend on a fixed cycle. Some benefits feed straight back into the bars: Mc Smoogle Corp
pays energy, Herbal Releaf pays nerve, the university block shortens education.

The market needs the Stock Ticker, bought for 50 points `[wiki Stock Market]`. On 20 Dec
2026 the reference account already owns it `[measured]`, so the market is open to measure
from now on.

## 2. The rules

- Buying shares carries no tax; selling carries a fee of 0.1 percent of the value sold
  `[wiki Stock Market]`.
- Passive benefits require the correct number of shares held for 7 days before they
  activate; active benefits pay every 7 or 31 days `[wiki Stock Market]`.
- Each further increment of an active benefit costs double the last one `[wiki Stock
  Market]`.
- Shares cannot be bought or sold while in hospital, in jail or travelling `[wiki Stock
  Market]`.
- Prices move every minute and follow real-world industries; the average is about 10
  percent a year with wide variance `[wiki Stock Market]`.

## 3. The thirty-five stocks

From the API on 20 Dec 2026. The requirement is the number of shares the benefit needs.

| stock | acronym | benefit | shares required |
| --- | --- | --- | --- |
| stock | acronym | benefit | cost to unlock |
| --- | --- | --- | --- |
| Torn & Shanghai Banking | TSB | - | - |
| Torn City Investments | TCI | - | - |
| Syscore MFG | SYS | - | - |
| Legal Authorities Group | LAG | - | - |
| Insured On Us | IOU | - | - |
| Grain | GRN | - | - |
| Torn City Health Service | THS | - | - |
| Yazoo | YAZ | - | - |
| The Torn City Times | TCT | - | - |
| Crude & Co | CNC | - | - |
| Messaging Inc. | MSG | - | - |
| TC Music Industries | TMI | - | - |
| TC Media Productions | TCP | - | - |
| I Industries Ltd. | IIL | - | - |
| Feathery Hotels Group | FHG | - | - |
| Symbiotic Ltd. | SYM | - | - |
| Lucky Shot Casino | LSC | - | - |
| Performance Ribaldry | PRN | - | - |
| Eaglewood Mercenary | EWM | - | - |
| Torn City Motors | TCM | - | - |
| Empty Lunchbox Traders | ELT | - | - |
| Home Retail Group | HRG | - | - |
| Tell Group Plc. | TGP | - | - |
| Munster Beverage Corp. | MUN | - | - |
| West Side University | WSU | - | - |
| International School TC | IST | - | - |
| Big Al's Gun Shop | BAG | - | - |
| Evil Ducks Candy Corp | EVL | - | - |
| Mc Smoogle Corp | MCS | - | - |
| Wind Lines Travel | WLT | - | - |
| Torn City Clothing | TCC | - | - |
| Alcoholics Synonymous | ASS | - | - |
| Herbal Releaf Co. | CBD | - | - |
| Lo Squalo Waste | LOS | - | - |
| PointLess | PTS | - | - |

## 4. What the page shows per stock

Measured on the page `[measured]`: the stock's name, its current price, the price change in
dollars and in percent over 24 hours, the amount the player owns, the dividend, the
benefit's description, and a status reading Inactive until the holding qualifies.

Measured examples on 20 Dec 2026: Torn & Shanghai Banking at 1160.09 with a $1.37 change,
Torn City Investments at 1153.27 with a 10 percent bank interest bonus, Feathery Hotels
Group at 909.70 paying a Feathery Hotel Coupon, Mc Smoogle Corp at 827.14 paying 100
energy, Crude & Co at 811.57, Wind Lines Travel at 806.44 giving private jet access
`[measured]`.

The API also carries, per stock: market cap, total shares, investor count, and whether the
benefit is passive and its frequency in days `[api]`.

## 5. Rift City notes

Our build has a stock market with our own model. This file replaces the list with Torn's
35 and adds the benefit structure: a share threshold, a passive or active flag, a dividend
frequency, and a benefit that pays into a specific system.

Stocks are step 15 in the build order because their benefits pay into energy, nerve and
education, which have to exist first.

## 6. Open questions

- The exact dividend amount per active stock, beyond the benefit description.
- Whether the share threshold rises per increment in a published way.
- Which benefits are passive and which are active, stock by stock, beyond the API's flag.

All three are lines in `gaps.md`.
