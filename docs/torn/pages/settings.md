# Page: Settings

Status: `measured` at 1280 on 20 Dec 2026. Self-contained.

## 1. Address and entry

- Header menu, "Settings", or `/preferences.php` `[measured]`. The page's own heading is
  "Settings", and it carries a "Your Profile" and a "Log" link beside it `[measured]`.

## 2. The section list

Fifteen sections, in this order `[measured]`: General settings, Security settings, Attack
settings, Icon settings, Navigation settings, Email subscriptions, API Keys, Change name, Change
email, Change password, Change gender, Profile Signature, Forum Signature, Uploaded Images,
Self-exclusion, Close Account.

Each is an anchor on one page: `#settings`, `#security`, `#attack-preferences`, `#your-icons`,
`#navigation-settings`, `#email-subscriptions`, `#api`, `#email` `[measured]`. Clicking a section
in the side list does not switch panels; the anchors do `[measured]`.

## 3. General settings, every option

| option | choices | measured value |
| --- | --- | --- |
| Login Widgets | On / Off | On `[measured]` |
| Honor Names | On / Off | On `[measured]` |
| Who can revive you | Everyone / Friends & faction / No one | Everyone `[measured]` |
| Touchscreen Navigation | Fly-out sidebar / Topbar (legacy) | Fly-out sidebar `[measured]` |

## 4. Security settings

The panel is password-gated: its own copy says it manages two factor authentication, a mobile
phone number, the date of birth and a security question, and it asks "To proceed, please enter
your password below" before showing any of them `[measured]`. The four settings it governs are
therefore listed by name and not by value `[measured]`.

## 5. Attack settings, every option

**While attacking** `[measured]`:

| option | choices |
| --- | --- |
| Attack Stealthing | Whenever possible / Off |
| Temporary Items | Re-equip after fight / Off |

**While defending**, four weapon slots each with a percentage, measured at Primary 100, Secondary
100, Melee 100, Temporary item 0 `[measured]`. The percentage is the chance that slot is used
when defending `[measured]` (the page gives no further explanation).

**Unarmed combat**: Use fists / Use kick `[measured]`.

**Reload**: Primary reload On / Off, Secondary reload On / Off `[measured]`.

## 6. Icon settings, every option

| option | choices |
| --- | --- |
| Icon Order | Recently changed last / Recently changed first / Default order anchored |
| Icon placement | Sidebar, above name / Sidebar, below bars / Off |

Plus a "Refresh icons" control `[measured]`.

## 7. Navigation settings

The anchor exists in the section list, but the panel renders empty on this account `[gap]`. The
one navigation choice that is exposed sits under General settings as "Touchscreen Navigation"
`[measured]`.

## 8. The remaining sections, by name and purpose

- **Email subscriptions**: a list of email categories to subscribe to `[gap]`, not opened.
- **API Keys**: the account's own API key management, and the place a key is generated
  `[measured by name]`.
- **Change name, Change email, Change password, Change gender**: four separate forms; the email
  one routes to `/account_recovery.php?step=search` and carries a "CHANGE EMAIL ADDRESS" button
  `[measured]`.
- **Profile Signature, Forum Signature**: text areas for the two signatures `[measured]`.
- **Uploaded Images**: the images the player has uploaded, matching the profile's "0 uploaded
  images" `[measured]`.
- **Self-exclusion**: a "BEGIN SELF-EXCLUSION" control that locks the account out of play for a
  chosen period `[measured]`.
- **Close Account**: the account deletion route `[measured by name]`.

## 9. States

- **Every section open**: the panels above `[measured]`.
- **Security panel before the password**: the gate text, no values `[measured]`.
- **A saved change**: not measured, because every save is a live account change `[gap]`.
