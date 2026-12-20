# Jail

Status: `measured` (1280) `wiki-only` for the bust and buy-out numbers.

Self-contained. Everything needed to rebuild jail is in this file.

## 1. What the system is

A second timer, separate from hospital. A player lands in jail by being caught doing a
crime, and stays for a fixed time. From the jail page any player can try to bust an inmate
out, or buy them out for cash. Jail is where nerve is spent on other people, and where
bust skill is earned.

## 2. How a player gets there

Getting caught committing a crime `[measured: the jail page's own tutorial text says
people who get caught for doing crimes are incarcerated here]`. The reason column on the
page names the crime, for example "Aggravated robbery and assault", "Assassination of a
public official", "Discharging a firearm in a public place", "Armed robbery and hostage
taking" `[measured]`.

## 3. Busting

- A bust costs 5 nerve, reducible by up to 3 through faction upgrades in the Criminality
  branch `[wiki Jail]`.
- Busting yourself costs half the maximum nerve bar, rounded up. Completing LAW2990
  reduces that cost `[wiki Nerve, wiki Jail]`.
- Success depends on level and bust skill. Busting someone of a high level, or with a lot
  of time left, carries a higher chance of being caught and jailed yourself, and repeated
  busts in a row raise that chance `[measured: the page's tutorial text states both]`.
- Busting raises bust skill, and the wiki says it also raises the nerve bar and crime
  experience, with the amount unknown `[wiki Nerve]`.

## 4. Buying out

- Cost is 100 times the remaining jail time in minutes times the inmate's level
  `[wiki Jail]`.
- That cost can be cut by up to 57.25 percent through education, and by 50 percent with the
  Law Firm company special `[wiki Jail]`.

## 5. What jail blocks

- The gym: a jailed player gets the jail's own gym instead of the city gyms `[js: gyms.jail]`.
- Blood withdrawal and some boosters `[wiki Jail]`.
- Attacking and other actions are a gap, for the same reason as hospital.

## 6. Rift City notes

Our build has jail and busting. This file adds Torn's own numbers: the 5-nerve bust, the
half-bar self-bust, the buy-out formula with its two reducers, and the catch risk that
rises with the target's level, their remaining time, and repeated busts.

## 7. Open questions

- What jail blocks, in full.
- The jail time formula per crime.
- The bust success formula.

All three are lines in `gaps.md`.
