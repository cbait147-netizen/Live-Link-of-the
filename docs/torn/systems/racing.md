# Racing

Status: `api` (cars, tracks) `wiki` (race rules, class ladder, skill) `measured` (the gate
screen only). The raceway itself is NOT open: the account has no racing licence and no car.
Nothing here describes a race screen's layout.

Self-contained.

## 1. What the system is

Cars, tracks and races. A player buys a car, enlists it, takes the racing licence, and races
either in official races or in custom ones they set up themselves. Racing pays cash from
bets and prizes, builds a driver skill up to 100, and moves a player up five classes.

## 2. The gate, measured

The raceway page refuses with its own sentence: "You do not have a racing license! You can
buy a racing license with 50 points from here." `[measured 20 Dec 2026]`.

The licence costs 50 points at the Points Building `[measured on the Points Building, wiki
Racing]`. A car is also required before the track can be used `[wiki Racing]`.

## 3. The rules

- Classes run from E up to A. Points come only from official races: 3 for first, 2 for
  second, 1 for third `[wiki Racing]`.
- The class ladder: E at 0 points, D at 25, C at 100, B at 250, A at 475 `[wiki Racing]`.
- Points spent or lost in a crash still count toward the class; points from company specials
  do not `[wiki Racing]`.
- Official races are free, pair the player with five other racers in the same class, take an
  hour to be prepared, and finish when everyone crosses the line. Leaving one carries a 15
  minute penalty before joining another `[wiki Racing]`.
- Custom races pay no racing points but do pay driver skill, and have no waiting period. The
  options are: race name, track, number of laps (max 100), cars allowed (a class or a single
  car), bet amount (max $100,000,000, paid to the top three) and wait time in minutes (max
  2880) `[wiki Racing]`.
- A custom race with one player times out and is deleted an hour after the wait ends, and a
  paid bet is refunded as a cashier's check at the bank `[wiki Racing]`.
- Driver skill is capped at 100 and rises with race length, the number of racers (up to
  100), the player's placement, and double in official races; the Torn City Motors stock
  block adds 10 percent `[wiki Racing]`.
- An enlisted car can be given a name of up to 22 characters `[wiki Racing]`.
- Six honours come from racing, including reaching class A, winning 100 races, 250 wins in
  one car, driver skill 10, and crashing `[wiki Racing]`.

## 4. The fifty cars

From the API on 20 Dec 2026 `[api racing/cars]`. Every car carries seven stats and a class.

| car | class | top speed | acceleration | braking | handling | safety | tarmac | dirt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| car | class | top speed | acceleration | braking | handling | safety | tarmac | dirt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tabata RM2 | D | 25 | 20 | 15 | 20 | 20 | 20 | 15 |
| Edomondo NSX | A | 45 | 45 | 55 | 55 | 50 | 50 | 35 |
| Echo Quadrato | C | 25 | 35 | 30 | 30 | 30 | 30 | 25 |
| Bavaria M5 | B | 45 | 35 | 40 | 40 | 40 | 40 | 35 |
| Bavaria Z8 | C | 30 | 25 | 35 | 30 | 30 | 30 | 25 |
| Chevalier CZ06 | C | 35 | 30 | 30 | 25 | 30 | 30 | 25 |
| Dart Rampager | B | 45 | 40 | 40 | 35 | 40 | 40 | 35 |
| Knight Firebrand | C | 35 | 30 | 30 | 25 | 30 | 30 | 25 |
| Volt GT | A | 50 | 45 | 55 | 50 | 50 | 50 | 35 |
| Invader H3 | D | 20 | 20 | 25 | 15 | 20 | 15 | 20 |
| Echo S4 | B | 40 | 35 | 45 | 40 | 40 | 40 | 35 |
| Edomondo IR | C | 30 | 30 | 25 | 35 | 30 | 30 | 25 |
| Edomondo ACD | D | 20 | 15 | 20 | 25 | 20 | 20 | 15 |
| Edomondo Localé | E | 15 | 10 | 10 | 5 | 10 | 10 | 5 |
| Verpestung Insecta | D | 15 | 20 | 20 | 25 | 20 | 20 | 15 |
| Chevalier CVR | D | 25 | 20 | 20 | 15 | 20 | 20 | 15 |
| Volt MNG | B | 45 | 40 | 35 | 40 | 40 | 40 | 35 |
| Trident | E | 10 | 10 | 5 | 15 | 10 | 10 | 5 |
| Oceania SS | C | 35 | 25 | 30 | 30 | 30 | 30 | 25 |
| Limoen Saxon | E | 5 | 15 | 10 | 10 | 10 | 10 | 5 |
| Nano Pioneer | E | 10 | 10 | 5 | 15 | 10 | 10 | 5 |
| Vita Bravo | E | 5 | 10 | 10 | 15 | 10 | 10 | 5 |
| Zaibatsu Macro | E | 10 | 10 | 15 | 5 | 10 | 10 | 5 |
| Çagoutte 10-6 | E | 10 | 15 | 5 | 10 | 10 | 10 | 5 |
| Papani Colé | E | 15 | 5 | 10 | 10 | 10 | 10 | 5 |
| Bedford Racer | E | 5 | 10 | 15 | 10 | 10 | 10 | 5 |
| Stålhög 860 | E | 15 | 5 | 10 | 10 | 10 | 10 | 5 |
| Alpha Milano 156 | D | 20 | 25 | 15 | 20 | 20 | 20 | 15 |
| Bavaria X5 | D | 20 | 20 | 25 | 15 | 20 | 15 | 20 |
| Coche Basurero | D | 15 | 25 | 20 | 20 | 20 | 20 | 15 |
| Bedford Nova | D | 25 | 15 | 20 | 20 | 20 | 20 | 15 |
| Verpestung Sport | D | 15 | 20 | 20 | 25 | 20 | 20 | 15 |
| Echo S3 | C | 25 | 35 | 30 | 30 | 30 | 30 | 25 |
| Volt RS | C | 30 | 35 | 25 | 30 | 30 | 25 | 30 |
| Edomondo S2 | C | 30 | 30 | 35 | 25 | 30 | 30 | 25 |
| Nano Cavalier | C | 25 | 35 | 35 | 25 | 30 | 30 | 25 |
| Colina Tanprice | B | 35 | 40 | 40 | 45 | 40 | 35 | 40 |
| Cosmos EX | B | 35 | 40 | 40 | 45 | 40 | 40 | 35 |
| Yotsuhada EVX | B | 40 | 45 | 40 | 35 | 40 | 35 | 40 |
| Sturmfahrt 111 | B | 35 | 45 | 40 | 40 | 40 | 40 | 35 |
| Tsubasa Impressor | B | 40 | 45 | 40 | 35 | 40 | 35 | 40 |
| Wington GGU | B | 40 | 40 | 35 | 45 | 40 | 40 | 35 |
| Weston Marlin 177 | A | 55 | 50 | 50 | 45 | 50 | 50 | 35 |
| Echo R8 | A | 45 | 50 | 50 | 55 | 50 | 50 | 35 |
| Stormatti Casteon | A | 60 | 60 | 40 | 40 | 50 | 50 | 35 |
| Lolo 458 | A | 45 | 55 | 50 | 50 | 50 | 50 | 35 |
| Lambrini Torobravo | A | 50 | 55 | 50 | 45 | 50 | 50 | 35 |
| Veloria LFA | A | 55 | 50 | 45 | 50 | 50 | 50 | 35 |
| Mercia SLR | A | 55 | 50 | 50 | 45 | 50 | 50 | 35 |
| Zaibatsu GT-R | A | 45 | 55 | 50 | 50 | 50 | 50 | 35 |

Classes present in the API: A, B, C, D and E `[api]`.

## 5. The sixteen tracks

From the API on 20 Dec 2026, with the length from the wiki's track table `[api
racing/tracks, wiki Racing]`. The description column is the API's own text, shortened.

| id | track | length | what the API says it rewards |
| --- | --- | --- | --- |
| id | track | length | what the API says it rewards |
| --- | --- | --- | --- |
| 6 | Uptown | 2.25 mi | A simple yet slightly unnerving track in one of the richer districts of Torn, including smooth bends of all shapes and sizes. Drivers will probably find speed and acceleration more |
| 7 | Withdrawal | 3.4 mi | This ginormous track loops around the bay and crosses both bridges to and from the financial district. With few tight corners, those with a higher top speed will be more likely to  |
| 8 | Underdog | 1.73 mi | A short and sweet track just outside of the official raceway with tight corners and short straights, favouring cars with higher acceleration. A common unofficial track for drivers  |
| 9 | Parkland | 3.43 mi | A large indecisive track through the center of the city which is kinder to cars with a higher handling and braking. It contains a tortuous windy dirt road which drivers have dubbed |
| 10 | Docks | 3.81 mi | This sprint through the docks has several long straights followed by harsh 90 degree bends. Freight and heavy goods vehicles are also commonplace for an unlicenced race event. This |
| 11 | Commerce | 1.09 mi | This short circuit in the shopping district requires an almost even balance of statistics. One side features a smooth, calm straight, on the other an unforgiving slalom. |
| 12 | Two Islands | 2.71 mi | This track has you racing through the financial district, slingshotting around the coast of two separate islands. It demands considerable handling, rally tires are recommended. |
| 15 | Industrial | 1.35 mi | This track which demands balanced statistics, sits among factories and chemical plants. It will test both extremes of racing, high speed straights and perilous corners and hairpins |
| 16 | Vector | 1.16 mi | Sitting just above the docks, this track is filled with razor sharp corners but provides solace with a lengthy straight to end the lap. Speed, Acceleration, Braking and Handling al |
| 17 | Mudpit | 1.06 mi | One of only three official racing circuits in Torn, this rally track is very unforgiving to those who have not tuned their cars for off-road use. Four wheeled drive vehicles will p |
| 18 | Hammerhead | 1.16 mi | This large track with soft bends will favour those with better braking and handling. It's feature piece is a small island in the middle of a lake which is connected by two rickety  |
| 19 | Sewage | 1.5 mi | This drive around Torn's water treatment plant will surprise you around every corner. It features a vast array of different bends and corners, catering very well to cars with highe |
| 20 | Meltdown | 1.2 mi | Tear through this goliath power plant sitting on a peninsula of Torn's coast. Handling and braking will be required in order to handle the high-speed bends around the funnels and s |
| 21 | Speedway | 0.9 mi | Torn's official speedway is built for not much more than pure speed and handling. Deceptively simple, one wrong move will totally wipe out your vehicle. |
| 23 | Stone Park | 2.08 mi | Torn is well known for its legendary Stone Park race track. Designed by racing professionals and quoted as the 'perfect track'... It was carefully crafted so that it demands a bala |
| 24 | Convict | 1.64 mi | This illegal street race ironically flies past the entrance of Torn's jail, and continues around to form a circuit. Due to its four almost identical straights, speed is of the esse |

## 6. How a race is decided

Not published in either source, and not in the client bundle I could reach. The inputs are
known: each car's seven stats, the track's own character, the race length in laps, and the
driver's racing skill. The formula that combines them is a gap `[gap]`.

## 7. Rift City notes

Our build has racing with tracks and cars. This file replaces the car list with Torn's 50
and adds the seven stats per car, the five classes with their point ladder, the official
and custom race formats with their limits, and the driver skill rules.

Racing is step 18 in the build order: it needs points for the licence and a car, and pays
into cash and honours.

## 8. Open questions

- How a race result is decided.
- The price of each car.
- Whether the car's stats are the only inputs, or whether upgrades count too.

All three are lines in `gaps.md`.
