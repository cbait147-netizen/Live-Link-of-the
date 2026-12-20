# Companies

Status: `wiki-only` for the operation rules, `api` for what the API exposes. The company
pages are NOT open: the account works a city job, not a company, and no company screen has
been measured. Nothing here describes a company screen's layout.

Self-contained.

## 1. What the system is

A player-owned business. The owner is the director; employees work it for a salary and
working stats, and the company's own numbers (popularity, efficiency, environment) decide
what it earns and how well it pays. Companies are the step above city jobs: same working
stats, but with a player owner, a stock of product, advertising, upgrades and specials.

## 2. How a company is acquired

- Start one: open the newspaper's job listing page, pick the company, and pay the flat
  startup cost for a bare company with default settings `[wiki Company]`.
- Or take one over from another player, by direct transfer or by trade, which can bring
  employees, stock and upgrades with it `[wiki Company]`.
- A player must be level 3 to join a company and level 10 to direct one `[wiki Level]`.

## 3. How a company runs

The wiki's own section list, which is the operation model `[wiki Company]`:

- **Popularity**: how much the public wants the product.
- **Efficiency**: how well the company turns work into output.
- **Employee effectiveness**: how much each employee contributes, driven by their working
  stats.
- **Environment**: the workplace condition that modifies output.
- **Advertising**: paid promotion that raises demand.
- **Application process**: how a player is hired.
- **Special positions**: roles inside the company that are not the standard employee slot.
- **Company ranking**: the star rating, from 1 to 10, which is what most company specials
  scale with.
- **Job specials**: each company has its own specials, bought with job points, many of them
  scaled by star rating `[wiki Company, wiki Nerve, wiki Energy]`.
- **Job points**: the company's own currency for specials.
- **Closing hour**: the company's daily cycle.
- **Stocks and education** affect the company: stock benefit blocks and education change
  director and employee outcomes `[wiki Company]`.
- **Upgrades**: company size, staff room and warehouse `[wiki Company]`.
- **Sell back**: selling the company back to the game `[wiki Company]`.

## 4. What the API exposes

The API's company group carries five selections: profile, companies, employees, lookup and
timestamp `[api key/info]`. A call without an id answers "Incorrect ID", because the
selections are per company `[api, measured]`. So the full company list and each company's
numbers must be read one id at a time, and the account has no company to read from.

## 5. Where the wiki and the API could disagree

They do not, yet, because the API has not been read for any single company. The rule for
when it is: the API's numbers win on any figure the wiki states, and the wiki keeps the
rule. Record both where they differ.

## 6. Rift City notes

Our build has companies. What this file establishes is the operation model and the two
level gates (3 to join, 10 to direct). What it cannot establish yet: the company list, any
company's own numbers, or any company screen.

Companies are step 17 in the build order, alongside jobs, because both run on working stats.

## 7. Open questions

- The full company list, with each company's star thresholds, salaries and specials.
- The efficiency, popularity and environment formulas.
- Every company screen's layout.

All three are lines in `gaps.md`.
