# Page: Profile

Status: `measured` at 1280 on 20 Dec 2026. Self-contained.

## 1. Address and entry

- Sidebar: click a player's name, or the sidebar's own name. Address:
  `/profiles.php?XID=<player id>` `[measured]`.

## 2. Header

"<name>'s Profile" with a "Report" control and a Tutorial control `[measured]`.

## 3. What the page states about itself

"Profile pages show everything about a player including name, player ID, level, rank, age, gender
and current status. From this page you can choose to attack, message, chat with, send money to,
and trade with them." `[measured]` Those five actions are the page's purpose and each is a
control somewhere on it.

## 4. Panel: User Information

In this order `[measured]`:

- the name, and "0 uploaded images" under it;
- Level, measured 3;
- Rank, measured "Inexperienced Accomplice";
- Age, measured 54;
- Actions, with "Your self-interaction history will appear here." on one's own profile;
- the current status word, measured "Okay";
- a Medals block.

## 5. Panel: Basic Information

Two columns of label and value, measured in this order `[measured]`:

| label | measured value |
| --- | --- |
| Name | 7abaleso [4591124] |
| Role | Civilian |
| Faction | N/A |
| Job | Army |
| Life | 150 / 150 |
| Property | Shack |
| Marital status | Single |
| Awards | 9 |
| Friends | 0 |
| Enemies | 0 |
| Forum posts | 0 (0 karma) |
| Last action | Now |
| Badges | a badge block |
| Competition Status | 2/2 |

## 6. Controls

- **Report**: opens the report form `[measured]`.
- **Attack, message, chat, send money, trade**: the five interactions the page names. On one's own
  profile they are absent, which is what "self-interaction history" refers to `[measured]`; on
  another player's profile they are the action bar `[gap]` (not opened on another player here).
- **Tutorial**: toggles the page's own help text `[measured]`.

## 7. States

- **Own profile**: the state measured above, with no attack or trade controls and an empty
  Actions block `[measured]`.
- **Another player's profile**: not opened `[gap]`.
- **In hospital, jail or travelling**: the status word in the User Information panel carries the
  state, and the API returns the same word with a countdown `[api]` `[measured]`.
