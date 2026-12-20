# Education

Status: `api` `js-read` `measured` (1280) `wiki-only` for the effect list.

Self-contained. Everything needed to rebuild education is in this file.

## 1. What the system is

Twelve degrees made of 131 courses. A course costs money, takes real time (days to
weeks), and pays back working stats, a permanent effect, or both. Education is the gate
in front of several other systems: it unlocks two crimes, the museum, self-busting,
weapon experience, blood bags, viruses and anonymous messages.

Only one course can run at a time `[measured: the page refuses a second enrolment with
"You are currently taking an education course already. This course must be completed
before you can start another."]`.

## 2. The rules

- A course has a fee, a duration and, for most courses, prerequisite courses that must be
  finished first `[api torn/education: prerequisites.cost, prerequisites.courses]`.
- A course can be joined only if its prerequisites are met and the fee is paid. The client
  has three distinct refusal types: not enough funds, requirement not met, and bachelor
  requirement not met `[js: NotEnoughFundsError, NotMeetRequirement,
  NotMeetBachelorRequirement]`.
- Leaving a course throws away all progress: "The current progress will be canceled and
  you'll have to start all over again." `[js]`.
- Completing a course prints "Congratulations! You have completed the ..." `[js]`.
- Heavy drug use can throw a player out of a course, and the course then restarts from the
  beginning after rehab `[wiki Education]`.
- Time reductions, all additive: up to 20 percent from merits (2 percent per upgrade), 10
  percent from the Principal rank of the starter Education job, 10 percent from the WSU
  stock block, for a maximum of 40 percent. A reduction only affects courses not yet
  started `[wiki Education]`.
- The IST stock block waives education fees entirely `[wiki Education]`.

## 3. What education unlocks

From the wiki's own list `[wiki Education]`: working stats; higher gym gains; passive
battle stat buffs; the Bootlegging and Cracking crimes; a higher crime success rate; 16
awards across the twelve degrees; cheaper bails, property upgrades and company
advertising; higher bust success and the ability to bust yourself out of jail; the kick
attack; better needles and temporary weapons; weapon experience; the Museum and the
Sports Shop; better ammunition; business efficiency; the ability to code viruses; the
ability to send anonymous emails; the ability to find artifacts; the ability to exchange
museum items for points; and the ability to draw blood and use blood bags.

## 4. The twelve degrees and the 131 courses

From the API on 20 Dec 2026. Duration is the API's duration in seconds, shown in days.
Cost is the course fee. Prerequisites are given as course codes. Working stats are the
reward on completion. Effect is the permanent effect, verbatim from the API's own effect
field, because it is a mechanic and not prose.

Course counts per degree: Biology 10, Business 13, Combat Training 11, Computer Science
16, General Studies 12, Health and Fitness 9, History 8, Law 15, Mathematics 11,
Psychology 8, Self Defense 8, Sports Science 10. Total 131.

### Biology (10 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BIO1340 | Introduction to Biochemistry | 7 d | 200 | - | manual_labor 5, intelligence 50, endurance 5 | - | - |
| BIO2350 | Evolution | 14 d | 2000 | 34 | intelligence 50, endurance 10 | Gain a 1% damage bonus to all weapons | - |
| BIO2360 | Intermediate Biochemistry | 28 d | 2500 | 34 | manual_labor 5, intelligence 55, endurance 15 | Gain a bonus of 10% to medical item effectiveness | - |
| BIO2370 | Advanced Biochemistry | 28 d | 2750 | 34, 36 | intelligence 65, endurance 10 | Gain a further 10% bonus to medical item effectiveness | - |
| BIO2380 | Fundamentals of Neurobiology | 21 d | 2800 | 34 | intelligence 65, endurance 15 | Gain a 10% damage increase when hitting an opponent's throat | - |
| BIO2390 | Chromosomes and Gene Functions | 14 d | 900 | 34 | manual_labor 5, intelligence 170, endurance 120 | - | - |
| BIO2400 | Forensic Science | 28 d | 3000 | 34 | manual_labor 10, intelligence 80, endurance 20 | Decrease an opponent's stealthiness by 0.5 | - |
| BIO2410 | Anatomy | 21 d | 3500 | 34 | manual_labor 15, intelligence 75, endurance 20 | Gain a 3% chance increase of achieving a critical hit | - |
| BIO2127 | Intravenous Therapy | 21 d | 3500 | 34 | intelligence 40, endurance 35 | Ability to withdraw and deliver blood | - |
| BIO3420 | Bachelor of Biology | 35 d | 5000 | 34, 35, 36, 37, 38, 39, 40, 41, 127 | manual_labor 25, intelligence 75, endurance 30 | Gain the ability to equip needles in your temporary slot | 53 |

### Business (13 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BUS1100 | Introduction to Business | 7 d | 200 | - | intelligence 50, endurance 10 | - | - |
| BUS2200 | Statistics | 14 d | 500 | 1 | manual_labor 5, intelligence 60, endurance 25 | Gain 2% productivity for your company | - |
| BUS2300 | Communication | 14 d | 600 | 1 | intelligence 65, endurance 20 | Gain 5 effectiveness for the employees in your company | - |
| BUS2400 | Marketing | 21 d | 800 | 1 | manual_labor 15, intelligence 75, endurance 15 | Gain a 3% increase in advertising effectiveness for your company | - |
| BUS2500 | Corporate Finance | 14 d | 500 | 1 | intelligence 80, endurance 20 | Gain 2% productivity for your company | - |
| BUS2600 | Corporate Strategy | 28 d | 1000 | 1 | intelligence 95, endurance 10 | Gain 7 effectiveness for the employees in your company | - |
| BUS2700 | Pricing Strategy | 28 d | 800 | 1 | intelligence 75, endurance 20 | Gain 10% perceived product value for your company | - |
| BUS2800 | Logistics | 14 d | 500 | 1 | manual_labor 25, intelligence 50, endurance 15 | Gain 2% productivity for your company | - |
| BUS2900 | Product Management | 21 d | 750 | 1 | manual_labor 10, intelligence 60, endurance 15 | Gain 5% perceived product value for your company | - |
| BUS2100 | Business Ethics | 21 d | 600 | 1 | intelligence 60, endurance 15 | Gain 2% productivity for your company | - |
| BUS2110 | Human Resource Management | 21 d | 750 | 1 | manual_labor 20, intelligence 50, endurance 15 | Gain a 20% passive bonus to employee working stats in your company | - |
| BUS2120 | E-Commerce | 21 d | 800 | 1 | intelligence 50, endurance 40 | Gain 2% productivity for your company | - |
| BUS3130 | Bachelor of Commerce | 35 d | 5000 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | intelligence 100 | Unlock new size, storage size & staff room upgrades for your company | 54 |

### Combat Training (11 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CBT1780 | Introduction to Combat | 7 d | 200 | - | manual_labor 50, intelligence 50 | - | - |
| CBT2790 | Military Psychology | 14 d | 1200 | 78 | manual_labor 45, intelligence 55 | Gain a 1% passive bonus to speed | - |
| CBT2800 | Study of War and Technology | 14 d | 1250 | 78 | manual_labor 20, intelligence 95 | - | - |
| CBT2810 | Study of Society and Warfare | 14 d | 1300 | 78 | manual_labor 20, intelligence 110 | - | - |
| CBT2820 | Study of Machine Guns | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Machine Guns | - |
| CBT2830 | Study of Submachine Guns | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Submachine guns | - |
| CBT2840 | Study of Pistols | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Pistols | - |
| CBT2850 | Study of Rifles | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Rifles | - |
| CBT2860 | Study of Heavy Artillery | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Heavy Artillery | - |
| CBT2125 | Study of Shotguns | 14 d | 3500 | 78 | manual_labor 30, intelligence 70 | Gain a +1.00 accuracy increase with Shotguns | - |
| CBT3870 | Bachelor of Military Arts and Science | 49 d | 5000 | 78, 79, 80, 81, 82, 83, 84, 85, 86, 125 | manual_labor 75, intelligence 75 | Start gaining weapon experience, specializing in individual weapons for increased damage and accuracy | 55 |

### Computer Science (16 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CMT1520 | Introduction to Computing | 7 d | 200 | - | intelligence 45, endurance 50 | Unlock the Cracking crime
Gain the ability to code Simple viruses | - |
| CMT2230 | Web Design and Development | 7 d | 300 | 52 | intelligence 35, endurance 20 | Unlock the ability to create websites for use in Bootlegging and Scamming | - |
| CMT2530 | Intermediate Programming | 14 d | 800 | 52 | intelligence 65, endurance 20 | Gain the ability to code Polymorphic and Tunneling viruses | - |
| CMT2540 | Networking | 14 d | 900 | 52 | intelligence 75, endurance 35 | Unlock hacking crimes (Crimes 1.0) | - |
| CMT2550 | Computer Repair | 14 d | 850 | 52 | manual_labor 25, intelligence 90, endurance 55 | - | - |
| CMT2560 | Algorithms and Advanced Programming | 21 d | 1200 | 52, 53 | intelligence 100, endurance 50 | Gain the ability to code Armored, Stealth, and Firewalk viruses | - |
| CMT2570 | Fundamentals of Computer Architecture | 14 d | 1500 | 52 | intelligence 150, endurance 95 | Gain a 25% reduction in heat generated by rig components | - |
| CMT2580 | Software Engineering | 21 d | 2200 | 52 | intelligence 120, endurance 65 | Gain a 20% decrease in virus coding times | - |
| CMT2590 | Quantum Computing | 14 d | 1950 | 52 | intelligence 250, endurance 30 | - | - |
| CMT2600 | Natural Language Engineering | 21 d | 2350 | 52 | intelligence 275, endurance 55 | Gain a 10% decrease in virus coding times | - |
| CMT2610 | Computer Security and Defense | 28 d | 3200 | 52, 54 | intelligence 175, endurance 55 | Gain a 10% increase in hacking crime success rate (Crimes 1.0) | - |
| CMT2128 | Overclocking | 7 d | 500 | 52, 57 | intelligence 25, endurance 15 | Unlock rig overclocking up to 30% | - |
| CMT2129 | Advanced Overclocking | 7 d | 500 | 52, 57, 128 | intelligence 30, endurance 20 | Unlock rig overclocking up to 50% | - |
| CMT2130 | Web Security and Penetration Testing | 7 d | 1000 | 52, 53 | intelligence 40, endurance 15 | Unlock the extraction of email addresses through data breaches in Scamming | - |
| CMT2131 | Automated Data Mining & Processing | 14 d | 1000 | 52, 53 | intelligence 85, endurance 60 | Unlock the development of scrapers to extract email addresses from websites for use in Scamming | - |
| CMT3620 | Bachelor of Computer Science | 49 d | 5000 | 52, 23, 53, 54, 55, 56, 57, 58, 59, 60, 61, 128, 129, 130, 131 | intelligence 115, endurance 25 | Gain the ability to send mails and cash anonymously | 56 |

### General Studies (12 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GEN1112 | Introduction to General Studies | 7 d | 200 | - | manual_labor 25, intelligence 25, endurance 25 | - | - |
| GEN2113 | Driving License | 14 d | 1500 | 112 | manual_labor 25, intelligence 35, endurance 10 | Unlock driving related crimes (Crimes 1.0) | - |
| GEN2114 | Astronomy | 7 d | 500 | 112 | intelligence 75, endurance 15 | - | - |
| GEN2115 | Mechanical Arts | 14 d | 600 | 112 | manual_labor 45, intelligence 75, endurance 45 | - | - |
| GEN2116 | General Mechanics | 14 d | 1500 | 112 | manual_labor 25, intelligence 35, endurance 10 | Gain a +1.00 accuracy increase with Temporary weapons | - |
| GEN2117 | Basic English | 14 d | 890 | 112 | intelligence 75, endurance 15 | - | - |
| GEN2118 | Creative Writing | 14 d | 895 | 112 | intelligence 85, endurance 20 | - | - |
| GEN2119 | General Science | 21 d | 1200 | 112 | intelligence 100, endurance 20 | Gain a 5% damage increase with Temporary weapons | - |
| GEN2120 | Survival Skills | 14 d | 725 | 112 | manual_labor 75, intelligence 45, endurance 55 | Gain a 15% hunting bonus | - |
| GEN2122 | Newtonian Physics | 14 d | 2500 | 112 | intelligence 125, endurance 25 | - | - |
| GEN2123 | Ivory Crafting | 21 d | 3500 | 112 | manual_labor 40, intelligence 60, endurance 20 | - | - |
| GEN3121 | Bachelor of General Studies | 42 d | 5000 | 112, 113, 114, 115, 116, 117, 118, 119, 120, 122, 123 | manual_labor 75, intelligence 25, endurance 35 | Gain a 10% working stat increase bonus for all future educations that are completed | 58 |

### Health & Fitness (9 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| HAF1103 | Introduction to Health and Fitness | 7 d | 200 | - | manual_labor 75, endurance 15 | - | - |
| HAF2104 | Aerobics | 14 d | 900 | 103 | manual_labor 65, endurance 20 | Gain a 1% passive bonus to dexterity | - |
| HAF2105 | Acrobatics | 14 d | 1000 | 103 | manual_labor 65, endurance 15 | Gain a 1% passive bonus to speed | - |
| HAF2106 | Power Lifting | 14 d | 1150 | 103 | manual_labor 125, endurance 25 | Gain a 1% passive bonus to strength | - |
| HAF2107 | Yoga | 14 d | 1200 | 103 | manual_labor 75, endurance 45 | Gain a 2% passive bonus to strength | - |
| HAF2108 | Swimming | 14 d | 1500 | 103 | manual_labor 95, endurance 25 | Gain a 1% passive bonus to dexterity | - |
| HAF2109 | Marathon Training | 28 d | 2000 | 103 | manual_labor 150, endurance 75 | Gain a 3% passive bonus to speed | - |
| HAF2110 | Sailing | 21 d | 3500 | 103 | manual_labor 65, endurance 45 | - | - |
| HAF3111 | Bachelor of Health Sciences | 35 d | 5000 | 103, 104, 105, 106, 107, 108, 109, 110 | manual_labor 75, intelligence 20, endurance 65 | Gain a 25% increase in speed during an opponent's escape attempt | 59 |

### History (8 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| HIS1140 | Introduction to History | 7 d | 200 | - | intelligence 30, endurance 25 | - | - |
| HIS2150 | Aims & Methods in Archaeology | 14 d | 500 | 14 | manual_labor 15, intelligence 135, endurance 75 | - | - |
| HIS2160 | Ancient Japanese History | 21 d | 950 | 14 | manual_labor 20, intelligence 15, endurance 20 | Gain a 10% damage increase with Japanese blade weapons | - |
| HIS2170 | Medieval History | 28 d | 950 | 14 | manual_labor 25, intelligence 15, endurance 25 | Gain a 2% bonus to all melee damage | - |
| HIS2180 | Medieval Archaeology | 21 d | 850 | 14 | manual_labor 35, intelligence 10, endurance 40 | Gain the ability to find medieval coins | - |
| HIS2190 | South Asian Archaeology | 21 d | 850 | 14 | manual_labor 15, intelligence 35, endurance 35 | Gain the ability to find Asian sculptures and Companion pages | - |
| HIS2200 | Egyptian Archaeology | 21 d | 850 | 14 | manual_labor 10, intelligence 35, endurance 45 | Gain the ability to find Senet board pieces and amulets | - |
| HIS3210 | Bachelor of History | 42 d | 5000 | 14, 15, 16, 17, 18, 19, 20 | intelligence 50, endurance 55 | Unlock the museum, sets of artifacts and other collectibles can be exchanged here for points | 60 |

### Law (15 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LAW1880 | Introduction to Law | 7 d | 200 | - | intelligence 50, endurance 25 | - | - |
| LAW2890 | Public Law | 14 d | 1500 | 88 | intelligence 45, endurance 25 | Reduce the chance of being caught when trying to escape from jail | - |
| LAW2900 | Common Law | 21 d | 2000 | 88 | intelligence 65, endurance 15 | Gain the ability to bail yourself and others out of jail while you are in jail yourself | - |
| LAW2910 | Property Law | 14 d | 2000 | 88 | intelligence 75, endurance 25 | Gain a 5% discount when buying properties from the estate agents | - |
| LAW2920 | Criminal Law | 14 d | 1000 | 88 | intelligence 75, endurance 15 | Gain a 5% bonus to your skill in busting | - |
| LAW2930 | Administrative Law | 14 d | 1500 | 88 | intelligence 85, endurance 10 | Gain a 5% discount when buying people out of jail | - |
| LAW2940 | Commercial and Consumer Law | 14 d | 900 | 88 | intelligence 120, endurance 35 | - | - |
| LAW2950 | Family Law | 14 d | 850 | 88 | intelligence 125, endurance 25 | - | - |
| LAW2960 | Labor Law | 14 d | 1050 | 88 | intelligence 135, endurance 20 | - | - |
| LAW2970 | Social and Economic Law | 21 d | 1780 | 88 | intelligence 80, endurance 20 | Gain a 10% bonus to your skill in busting | - |
| LAW2980 | Use of Force in International Law | 21 d | 2490 | 88 | intelligence 75, endurance 20 | Gain a 10% discount when buying people out of jail | - |
| LAW2990 | International Human Rights | 21 d | 2925 | 88 | intelligence 70, endurance 25 | Use less nerve when trying to escape from jail | - |
| LAW2100 | Media Law | 21 d | 2350 | 88 | intelligence 85, endurance 20 | Gain a 3% increase in advertising effectiveness for your company | - |
| LAW2101 | Revenue Law | 14 d | 3200 | 88 | intelligence 175, endurance 40 | - | - |
| LAW3102 | Bachelor of Law | 42 d | 5000 | 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101 | intelligence 125, endurance 20 | Gain two bonuses: Busting is 50% easier and bailing is 50% cheaper | 61 |

### Mathematics (11 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MTH1220 | Introduction to Mathematics | 7 d | 200 | - | intelligence 35, endurance 10 | - | - |
| MTH2240 | Essential Foundation Mathematics | 21 d | 1000 | 22 | manual_labor 10, intelligence 40, endurance 15 | Gain a 1% passive bonus to speed | - |
| MTH2250 | Intermediate Mathematics | 21 d | 1100 | 22 | intelligence 50, endurance 15 | Gain a 1% passive bonus to speed | - |
| MTH2260 | Geometry | 21 d | 1150 | 22 | intelligence 55, endurance 20 | Gain a 1% passive bonus to defense | - |
| MTH2270 | Algebra | 14 d | 500 | 22 | intelligence 165, endurance 15 | - | - |
| MTH2280 | Probability | 21 d | 980 | 22 | intelligence 75, endurance 20 | Gain 1% productivity for your company | - |
| MTH2290 | Trigonometry | 21 d | 1000 | 22 | intelligence 100, endurance 145 | - | - |
| MTH2300 | Calculus | 28 d | 800 | 22 | intelligence 120, endurance 95 | - | - |
| MTH2310 | Discrete Mathematics | 28 d | 1250 | 22 | intelligence 80, endurance 25 | Gain a 5% bonus to ammo conservation | - |
| MTH2320 | Geometry 2 | 21 d | 1100 | 22, 26 | intelligence 120, endurance 35 | Gain a 2% passive bonus to defense | - |
| MTH3330 | Bachelor of Mathematics | 42 d | 5000 | 22, 24, 25, 26, 27, 28, 29, 30, 31, 32 | manual_labor 10, intelligence 150, endurance 40 | Gain a 20% bonus to ammo conservation | 62 |

### Psychology (8 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PSY1630 | Introduction to Psychology | 7 d | 200 | - | intelligence 50 | - | - |
| PSY2640 | Memory and Decision | 14 d | 900 | 63 | manual_labor 65, intelligence 100 | Gain a 1% passive bonus to dexterity | - |
| PSY2650 | Brain and Behaviour | 21 d | 1100 | 63 | intelligence 80, endurance 15 | Gain a 2% passive bonus to dexterity | - |
| PSY2660 | Quantitative Methods in Psychology | 21 d | 1150 | 63 | intelligence 100, endurance 10 | Gain a 4% passive bonus to dexterity | - |
| PSY2670 | Applied Decision Methods | 28 d | 1500 | 63 | intelligence 125 | Gain an 8% passive bonus to dexterity | - |
| PSY2680 | Attention and Awareness | 28 d | 2330 | 63 | intelligence 115 | Gain a 10% increase to awareness | - |
| PSY2132 | Interpersonal Dynamics | 7 d | 1000 | 63 | intelligence 70 | Unlock response range indicators in Scamming | - |
| PSY3690 | Bachelor of Psychological Sciences | 49 d | 5000 | 63, 64, 65, 66, 67, 68, 132, 133, 134 | intelligence 120 | Gain a 10% increase in passive crime XP | 63 |

### Self Defense (8 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DEF1700 | Introduction to Self Defense | 7 d | 200 | - | manual_labor 50, intelligence 50, endurance 50 | - | - |
| DEF2710 | Judo | 21 d | 1000 | 70 | manual_labor 65, endurance 50 | Gain a 1% passive bonus to defense | - |
| DEF2720 | Kick Boxing | 14 d | 1500 | 70 | manual_labor 75, endurance 45 | Unlock kick attack when in a battle | - |
| DEF2730 | Krav Maga | 28 d | 2500 | 70 | manual_labor 90, endurance 75 | Gain a 2% passive bonus to defense | - |
| DEF2740 | Jujitsu | 14 d | 1800 | 70 | manual_labor 75, endurance 70 | Gain a 3% passive bonus to defense | - |
| DEF2750 | Tae Kwon Do | 14 d | 2000 | 70 | manual_labor 80, endurance 45 | Gain a 2% passive bonus to speed | - |
| DEF2760 | Muay Thai | 21 d | 3500 | 70 | manual_labor 100, endurance 75 | Gain a 3% passive bonus to speed | - |
| DEF3770 | Bachelor of Self Defense | 35 d | 5000 | 70, 71, 72, 73, 74, 75, 76 | manual_labor 150, intelligence 10, endurance 75 | Gain a 100% increase in damage dealt when using fists alone | 57 |

### Sports Science (10 courses)

| code | course | duration | cost | prerequisite courses | working stats | effect | honour |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SPT1430 | Introduction to Sports Science | 7 d | 200 | - | manual_labor 50, endurance 10 | - | - |
| SPT2440 | Strength and Conditioning | 21 d | 1150 | 43 | manual_labor 55, intelligence 5, endurance 15 | Gain a 1% bonus to strength gains in the gym | - |
| SPT2450 | Physiological Testing | 21 d | 1200 | 43 | manual_labor 45, endurance 55 | Gain a 1% bonus to speed gains in the gym | - |
| SPT2460 | Human Movement Analysis | 14 d | 1500 | 43 | manual_labor 60, intelligence 5, endurance 45 | Gain a 1% bonus to defense gains in the gym | - |
| SPT2470 | Bio Mechanical Determinants of Skill | 21 d | 1750 | 43 | manual_labor 55, intelligence 10, endurance 35 | Gain a 1% bonus to dexterity gains in the gym | - |
| SPT2480 | Sports Medicine | 28 d | 2250 | 43 | manual_labor 15, intelligence 75, endurance 15 | Gain a 10% increase in needle effectiveness | - |
| SPT2490 | Nutritional Science | 21 d | 2500 | 43 | manual_labor 10, intelligence 65, endurance 15 | Gain a 2% passive bonus to speed and strength | - |
| SPT2500 | Analysis and Performance | 21 d | 2880 | 43 | manual_labor 65, intelligence 5, endurance 15 | Gain a 2% passive bonus to defense and dexterity | - |
| SPT2126 | Sports Administration | 7 d | 400 | 43 | manual_labor 20, intelligence 5, endurance 30 | Unlock the sports shop | - |
| SPT3510 | Bachelor of Sports Science | 42 d | 5000 | 43, 44, 45, 46, 47, 48, 49, 50, 126 | manual_labor 95, intelligence 15, endurance 65 | Gain a further 1% boost in all gym gains | 64 |

## 5. Rift City notes

Our build has the 131 courses in its education module with our own numbers where Torn's
were not readable. This file replaces those numbers with the API's, and adds the pieces
our build does not have: the three distinct refusal reasons, the leave-progress warning,
the additive time reductions, and the fee waiver.

Education is step 9 in the build order because it gates crimes, the museum, busting and
weapon experience. The crimes side is in `docs/torn/systems/crimes.md`.

## 6. Open questions

- Which courses give an honour, and which honour.
- The exact working-stat values granted per course on completion, as opposed to the
  rewards the API lists.
- Whether the API's prerequisite graph is complete for every degree's bachelor course.

All three are lines in `gaps.md`.
