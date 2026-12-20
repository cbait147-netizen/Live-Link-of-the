# System: Social (messages, forums, friends, enemies, targets, trades)

Status: `measured` on 20 Dec 2026 at 1280, plus `api`. Self-contained.

## 1. Messages

- **Route**: `/messages.php` `[measured]`.
- **Tabs**: INBOX (2), COMPOSE, OUTBOX (0), SAVED (0), IGNORE LIST (0) `[measured]`. The counts
  are the player's own, shown in the tab labels `[measured]`.
- **Inbox columns**: a select checkbox, From, Subject, and a per-row check control whose
  tooltip is the accessible name ("Check message from <name> with subject <subject>")
  `[measured]`. The date and time sit under the sender name, measured as
  "04:13:17 27/10/26" `[measured]`.
- **Bulk actions**: "Delete selected", "Check All", "Uncheck All" `[measured]`.
- **The API returns the same list**: `user/messages` gives an array of messages with `id`,
  `sender` (id and name), `timestamp`, `topic`, `type` ("User message"), `seen`, `read`
  `[api user/messages]`. The page's read state and the API's `read` flag are the same fact
  `[api, measured]`.
- **Rules a build must keep**: a message has a sender, a subject, a body, a timestamp, and two
  independent flags (seen, read) `[api]`. The ignore list is a separate tab, so ignoring is a
  per-player setting, not a message state `[measured]`.

## 2. Forums

- **Route**: `/forums.php`, with the thread list at
  `/forums.php#/p=forums&f=<forum id>&b=0&a=0` `[measured]`.
- **The forum index groups forums under headings**: Announcements; My Forums; Main Forums
  (General Discussion, Non-related Forums, Questions & Answers, Tutorials & Guides, Trading
  Post, Fun & Games, Community Events, Achievements, Faction Discussion, Faction Recruitment,
  Company Discussion, Company Recruitment, Attacking, Stock Market, Properties, Gambling,
  Poker, Racing, Missions, Graphics, Tools & Userscripts, Discord, API Development, Bugs &
  Issues, Suggestions, Graveyard …) `[measured]`.
- **Each row carries**: the forum name, a thread count, and the last poster's name
  `[measured]`. Measured counts include Announcements 860, General Discussion 28079,
  Questions & Answers 51342, Trading Post 69059, Faction Recruitment 20159, Company
  Recruitment 77254, Bugs & Issues 69498 `[measured]`.
- **The API carries the same forum list**: `torn/forums` returns 43 categories, each with
  `id`, `title`, `acronym`, `threads` `[api torn/forums]`. The API's 43 is the authority on
  how many forums exist; the page shows them grouped `[api, measured]`.
- **A thread list page**: a pager ("1 2 3 … 29"), a breadcrumb back to Forum Main, and rows of
  starter, title and last poster `[measured]`. Threads measured include the patch list series
  posted by Chedburn `[measured]`.
- **Posting rules**: not measured. `[gap]`

## 3. Friends

- **Route**: `/page.php?sid=list&type=friends`, and the sidebar entry "Friends" `[measured]`.
- **Copy-measured limits**: the page states "You currently have 0/10 friends on your list" and
  "0 people have added you to their friend list" `[measured]`. So the list is capped at 10 for
  this account and the relation is two-sided with separate counts `[measured]`.
- **Columns**: Name, Level, Description, Status `[measured]`.
- **Filters**: All, Okay, Traveling, Jail, Hospital, Federal, plus a name search `[measured]`.
  Those six are the state buckets a friend row can be in `[measured]`.
- **Controls**: "Add a Friend" `[measured]`.
- **What the list does**: the page says friends appear on the sidebar on desktop view, showing
  when they are online `[measured]`. That sidebar behaviour is a requirement of the build, not
  decoration `[measured]`.

## 4. Enemies

- **Route**: `/page.php?sid=list&type=enemies` `[measured]`.
- **Controls**: "Allow exchanges" and "Add an Enemy" `[measured]`.
- **The mechanic the page states**: people on the enemies list cannot buy your goods on the
  item market, points market or bazaar unless "Allow exchanges" is on `[measured]`. That is a
  hard rule to reproduce, not a preference `[measured]`.
- **Same furniture as friends**: the same state filters and columns `[measured]`.

## 5. Targets

- **Route**: `/page.php?sid=list&type=targets` `[measured]`.
- **Copy-measured limits**: "You currently have 0/10 targets on your list", "0 people have
  added you to their target list" `[measured]`. Ten is the cap for this account, and the
  reverse list exists too `[measured]`.
- **Purpose, as the page states it**: a saved list of suitable targets for future attacks, and
  it shows on the sidebar when they are online `[measured]`.
- **Same state filters and columns as friends** `[measured]`.
- **Whether the list gates attacking**: not measured. `[gap]`

## 6. Trades

- **Route**: `/trade.php` `[measured]`.
- **Copy-measured scope**: "You're able to trade money, items, properties and even factions &
  companies" `[measured]`. Those are the five things a trade can carry `[measured]`.
- **Starting a trade**: "Please enter the person's name below. This will initiate a trade with
  them" — so a trade starts by naming the other player, and there is a "New Trade" control
  `[measured]`.
- **The warning the page states**: check trades carefully before completing them, because a
  mistake may be irreversible, and it names scams explicitly `[measured]`. A build should keep
  a confirmation step for that reason `[measured]`.
- **The trade form itself** (the item and money slots, the accept flow): not measured. `[gap]`

## 7. Open numbers

| item | state |
| --- | --- |
| friend and target caps beyond this account's 10 | measured as 10/10 here; whether the cap scales with anything is unknown `[gap]` |
| enemy list cap | not stated on the page `[gap]` |
| forum post length, edit window, thread/post limits | not measured `[gap]` |
| trade fee or tax, if any | not stated on the page opened `[gap]` |
