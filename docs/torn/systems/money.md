# System: Money and the bank (S3)

Status: `api`, `measured`, `wiki`. Self-contained.

## 1. What it is

Cash on hand is the spendable balance; three separate places hold money the player cannot
spend directly: the city investment bank, the Cayman offshore account, and the property vault.
Everything a player earns arrives as cash first.

## 2. The balances, as the API returns them

| balance | value measured | source |
| --- | --- | --- |
| cash on hand (`money_onhand`) | 144,200 | `[api user/?selections=money]` |
| city bank (`city_bank.amount`) with `time_left` in seconds | 1,422, 227,655 s | `[api]` |
| Cayman bank (`cayman_bank`) | 0 | `[api]` |
| property vault (`vault_amount`) | null, meaning no vault on this property | `[api]` |
| company funds (`company_funds`) | 0 | `[api]` |
| daily net worth (`daily_networth`) | present | `[api]` |

The same response also carries `points`, the second currency, measured at 0 `[api]`.

## 3. The city investment bank

Measured on `/bank.php` at 1280 on 20 Dec 2026 `[measured]`:

- The page calls itself the "long term investment bank" and states that money put in cannot be
  touched until the duration completes `[measured]`.
- One investment at a time: "You currently have an active investment account", with a live
  countdown, measured as "2 days, 15 hours, 14 minutes and 17 seconds remain" `[measured]`.
- Longer durations become available only after completing the preceding ones `[measured]`.
- Cashier's checks sent by certain services can be withdrawn there, and are added to the
  account automatically after 24 hours `[measured]`.
- The rates offered to this account, shown as APR per term `[measured]`:

| term | APR |
| --- | --- |
| 1 week | 36.68% |
| 2 weeks | 40.28% |
| 1 month | 43.64% |
| 2 months | 41.62% |
| 3 months | 48.48% |

The terms are not monotonic: the 2-month rate sits below the 1-month rate on this account, so
the rates are generated per player rather than fixed by term `[measured]`. Treat the table as
one account's sample, not as the game's table.

## 4. The Cayman account

- The API reports it as its own balance, separate from cash and from the city bank `[api]`.
- Reaching it means travelling: the Cayman Islands, George Town, is a destination with a
  $10,000 flight `[wiki Travel]`. The account holds 0 there `[api]`.

## 5. Where money comes from and where it goes

- **In**: job and company pay, crimes, muggings and attacks, item market and bazaar sales,
  selling to NPC shops, the points market, stocks and dividends, faction and company payouts,
  event prizes `[wiki]` `[api]`.
- **Out**: travel fares, items and equipment, property purchase and upkeep, education fees,
  bails and medical costs, ammunition, and the bank's own lock-up `[wiki]` `[measured]`.
- The measured fees that appear as numbers elsewhere in this reference: hunting in South
  Africa $500 a session `[wiki Energy]`; the China Fortune Teller $75,000 `[wiki Level]`;
  rehab in Switzerland $250,000 `[wiki Happy]`; a Cayman flight $10,000 `[wiki Travel]`.

## 6. Rules a build must keep

- Cash and stored money are different balances with different access rules `[api]`
  `[measured]`.
- The city bank locks money for a term and pays at the end; it is not a savings account
  `[measured]`.
- One city-bank investment at a time `[measured]`.
- The Cayman balance is only reachable through travel `[api]` `[wiki Travel]`.

## 7. Open numbers

| # | missing | how to get it |
| --- | --- | --- |
| M1 | whether the bank's APR is rolled per player, per term, or per account age | sample several accounts' bank pages |
| M2 | the maximum a player can hold in cash and in the bank | not stated on the page opened |
| M3 | the city bank's minimum and maximum deposit | the page's own form, opened with a deposit attempt |
| M4 | what a cashier's check is issued by, in full | the page names "certain services" only |
