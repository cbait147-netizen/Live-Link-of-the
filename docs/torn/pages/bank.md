# Page: Investment Bank

Status: `measured` at 1280 on 20 Dec 2026. Self-contained. Rules are in
`docs/torn/systems/money.md`.

## 1. Address and entry

- City map, or the Bank entry in the sidebar list. Address: `/bank.php` `[measured]`.

## 2. Header

Heading "Investment Bank", with City and Tutorial controls `[measured]`.

## 3. Copy-measured statement

"Welcome to the Torn City long term investment bank! Here you can invest money over a period of
time to gain a profit. Once you have put your money in the investment bank, you will not be
able to touch it until the duration is complete. Longer duration investments are made available
after completing the preceding ones. Cashier's checks sent from certain services can also be
withdrawn here, after 24 hours they are automatically added to your account." `[measured]`

## 4. Active investment

- With money invested: "You currently have an active investment account", the amount, and a
  live countdown, measured as "$1,422 … 2 days, 15 hours, 14 minutes and 17 seconds remain"
  `[measured]`.
- With nothing invested the block is absent; that state was not seen on this account, which had an investment running `[gap]`.

## 5. Investment opportunities

A list of terms, each with an APR, measured as 1w 36.68%, 2w 40.28%, 1m 43.64%, 2m 41.62%,
3m 48.48% `[measured]`. The rates are per account, so the numbers are a sample, not a table
`[measured]`.

## 6. Cashier's checks

A block reading "You have no cashier's checks." when empty `[measured]`.

## 7. States

- **Invested**: the countdown block with the amount `[measured]`.
- **Nothing invested**: not seen `[gap]`.
- **Term completed**: the page says you may withdraw and start a new account `[measured]`; the
  withdrawal screen itself was not opened `[gap]`.
