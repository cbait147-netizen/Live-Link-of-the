# Pages: Messages, Forums, Friends, Enemies, Targets, Trades

Status: `measured` at 1280 on 20 Dec 2026. Self-contained. Rules are in
`docs/torn/systems/social.md`.

## 1. Messages — `/messages.php`

Tabs INBOX, COMPOSE, OUTBOX, SAVED, IGNORE LIST, each with a count. Table columns: select,
From, Subject, row check. Date and time under the sender name. Bulk controls: Delete selected,
Check All, Uncheck All. `[measured]`

## 2. Forums — `/forums.php`

Index groups forums under Announcements, My Forums and Main Forums, each row showing name,
thread count and last poster. A forum opens a thread list with a pager and a breadcrumb.
`[measured]`

## 3. Friends — `/page.php?sid=list&type=friends`

Header "Friends List", controls "Add a Friend" and Tutorial. Two counters: friends on your list
and people who added you. Filters All / Okay / Traveling / Jail / Hospital / Federal plus a
search box. Columns Name, Level, Description, Status. `[measured]`

## 4. Enemies — `/page.php?sid=list&type=enemies`

Same layout, with "Allow exchanges" beside "Add an Enemy". `[measured]`

## 5. Targets — `/page.php?sid=list&type=targets`

Same layout, with "Add a target" and the same two counters. `[measured]`

## 6. Trades — `/trade.php`

Header "Trade", "Your Items", Tutorial, the New Trade control, a name field to open a trade,
and the warning about checking trades before accepting. `[measured]`
