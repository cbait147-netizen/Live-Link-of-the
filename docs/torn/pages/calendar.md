# Page: Calendar

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Sidebar item: Calendar. Address: `/calendar.php` `[measured]`.

## 2. Page header

A heading reading Calendar, with an event start time control on the right reading "Event
start time 12:15 TCT" `[measured]`. That value is the player's own, and the API returns the
same string for this account `[api user/calendar]`.

## 3. The month grid

Twelve month blocks, each headed with the month's name and a Monday-to-Sunday weekday row,
then a grid of day numbers with the neighbouring months' days shown greyed at the edges
`[measured]`.

Event names sit on the month heading, measured as "Token Shop" beside January and "Easter Egg
Hunt" beside April `[measured]`.

## 4. What drives it

The entries come from the API: `torn/calendar` returns the competitions and the events with
their windows, and the page draws them into the months `[api, measured]`.

## 5. Controls

- **Event start time**: a selector that sets the start time for events the player joins,
  measured at 12:15 TCT `[measured, api]`.
- **Tutorial**: toggles the tutorial text `[measured]`.

## 6. States

- **Month with an event**: the event's name on the heading and its days marked in the grid
  `[measured]`.
- **Month with no event**: the heading carries no name `[measured]`.
- **Event running now**: the current day is marked `[gap]`.

## 7. What the build must reproduce

Twelve month blocks with weekday columns, the greyed neighbouring days, the event name on the
month heading, the start-time control, and the data-driven source. The rules are in
`docs/torn/systems/events.md`.
