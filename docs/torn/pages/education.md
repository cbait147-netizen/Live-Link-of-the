# Page: Education

Status: `measured` at 1280 on 20 Dec 2026, `js-read`.

Self-contained. Everything needed to rebuild this screen is in this file.

## 1. Address and entry

- Sidebar item: Education, and the Education place on the City map.
- Address: `/page.php?sid=education`, which also answers on `/education.php#/step=main`
  `[measured]`.
- A React app mounted on the page, served from `torn.com/builds/education/*.js`
  `[measured, js]`.

## 2. Page header

A heading reading Education on the left. On the right, three controls: a Leave course link
carrying an X icon, a City link carrying a pin icon, and a Tutorial switcher
`[measured]`.

## 3. Top to bottom, as measured

1. The header row.
2. A panel titled Education holding one paragraph of tutorial text: courses raise working
   stats, some allow new crimes, unlock new areas, give unique skills and make special
   abilities available, and courses take several weeks and cost money `[measured]`.
3. A current-course banner. Measured text: "You are taking the Introduction to Computing
   education course. This course will be completed in 6 days, 5 hours, 16 minutes, and 15
   seconds." The course name is a link into its degree `[measured]`.
4. Twelve degree cards, four to a row at 1280. Each card carries the degree name, a
   picture, a progress bar and a completed-of-total count, measured as BIOLOGY 0/10,
   BUSINESS 0/13, COMBAT TRAINING 0/11, COMPUTER SCIENCE 0/16, GENERAL STUDIES 0/12,
   HEALTH & FITNESS 0/9, HISTORY 0/8, LAW 0/15, MATHEMATICS 0/11, PSYCHOLOGY 0/8,
   SELF DEFENSE 0/8, SPORTS SCIENCE 0/10 `[measured]`.
5. When a degree card is opened, the page splits into two columns:
   - left, the course tree for that degree: each row is the course code, a colon, and the
     course name in title case, for example "BIO1340 : Introduction To Biochemistry". The
     tree nests a course under the course it requires, so BIO2370 sits indented under
     BIO2360. The degree's own bachelor course sits last `[measured]`;
   - right, the detail panel for the selected course: the course name, its description,
     a "Working stats gained:" list with one bullet per stat ("Gain 5 manual labor upon
     completion"), and a "Parameters:" block with "Length: 7d 0h 0m" and "Cost: $200"
     `[measured]`.

## 4. Controls

- **Degree card**: opens or closes that degree's course tree `[measured]`.
- **Course row**: selects that course and fills the detail panel `[measured]`.
- **Sign me up! / Join course**: enrols in the selected course. It asks "Are you sure you
  want to join the ..." and states "It will cost you " plus the fee `[js]`.
- **Leave course**: withdraws from the running course, after asking "Are you sure you want
  to leave the ..." and warning "The current progress will be canceled and you'll have to
  start all over again." `[js]`.
- **Tutorial**: toggles the tutorial text `[measured]`.
- **City**: leaves for the city page `[measured]`.

## 5. States

- **Course running**: the banner counts down to the second, and the join area refuses with
  "You are currently taking an education course already. This course must be completed
  before you can start another." `[measured]`.
- **Ready to take**: the row states "You are ready to take this course." `[js]`.
- **Currently taking**: the row states "You are currently taking this course." `[js]`.
- **Refused**: three distinct refusals, not enough funds, requirement not met, and
  bachelor requirement not met `[js]`.
- **Errors**: "Something went wrong while joining the course.", "while leaving the
  course.", "while loading courses.", "while checking for course completion.", "while
  refreshing the page data.", and "Too many requests" `[js]`.
- **Completed**: "Congratulations! You have completed the ..." `[js]`.

## 6. What the client JavaScript does that the DOM does not show

- The countdown on the banner updates live from the course's completion timestamp, to the
  second `[measured]`.
- The course tree's nesting is the prerequisite graph, not decoration: a course appears
  under the course it requires `[measured, api]`.
- Joining and leaving are separate confirmed actions with their own error messages
  `[js]`.
- The page has a distinct "education category not found" and "education course not found"
  error for a bad route `[js]`.

## 7. What the build must reproduce

The twelve degree cards with their per-degree counts, the expanded two-column view with
the prerequisite tree on the left and the course detail on the right, the running-course
banner with its live countdown, and the four refusal states with their own wording. The
numbers behind all of it are in `docs/torn/systems/education.md`.
