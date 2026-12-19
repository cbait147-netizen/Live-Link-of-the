/* M14 - systems/education.js
 *
 * Courses, the four reductions that shorten them, and graduation.
 *
 * Owns:  REDUCTIONS, COURSES, reductionFor, remainingDays, enroll, graduate,
 *        the "enroll" action, and the tick phase that finishes a course.
 * Needs: RC.util, RC.clock, RC.merits, RC.actions.
 * Exposes: RC.education.
 *
 * Torn numbers, with the page they came from:
 *   - Education time is cut by a set of reductions that add up, never multiply:
 *     the Education Principal job is 10 percent, the WSU stock block 10 percent,
 *     and the Education Length merit is 2 percent per level, which is 20 percent
 *     at 10. The page's own worked example is the History module at 175 days
 *     with no reductions.
 *   - A player can be kicked out of a course if drug use pushes addiction too
 *     high, and the fees are waived with the IST benefit block.
 *   Source: https://wiki.torn.com/wiki/Education
 *
 * The course table is imported whole from the twelve subject articles, one per
 * degree (Education:Biology and so on): 131 courses with course number, fee,
 * prerequisite, MAN, INT, END, length in weeks and the printed outcome. Each
 * course's days are its published weeks times seven.
 *   Sources: https://wiki.torn.com/wiki/Education:Biology (and the other eleven
 *   subject pages, same shape), plus the reduction table on /wiki/Education.
 *
 * Checked against the pages themselves:
 *   - History's eight courses add up to 175 days, which is exactly the worked
 *     example the Education page prints.
 *   - Self Defense came to 8 courses, 22 weeks and 49,000, and Health & Fitness
 *     to 9 courses, 23 weeks and 16,450, both matching the summary table the
 *     Health & Fitness article prints for those two degrees.
 *
 * One page quirk, kept as printed rather than corrected: Combat Training gives
 * both Study Of Pistols and Study Of Rifles the code CBT2850, and the bachelor
 * course lists CBT2850 twice among its prerequisites. Pistols keeps the plain
 * id and Rifles carries a suffix, so both courses exist and the prerequisite
 * resolves to the first one, which is what the page's own list means.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the reductions the page prints, each a share off the whole course. */
  var REDUCTIONS = {
    educationPrincipalJob: 0.10,
    wsuStockBlock: 0.10,
    meritPerLevel: 0.02,
    istBenefitBlock: 0 /* waives the fee, not the time */
  };

  /* Only History has a published length. The rest are named, with no figures,
     because the page does not publish them. */
  var COURSES = [
    { id: 'bio1340', code: 'BIO1340', name: 'Introduction to Biochemistry', degree: 'Biology', weeks: 1, days: 7, fee: 200,
      req: [], man: 5, int: 50, end: 5, outcome: '' },
    { id: 'bio2350', code: 'BIO2350', name: 'Evolution', degree: 'Biology', weeks: 2, days: 14, fee: 2000,
      req: ['bio1340'], man: 0, int: 50, end: 10, outcome: 'Gain a 1% damage bonus to all weapons' },
    { id: 'bio2360', code: 'BIO2360', name: 'Intermediate Biochemistry', degree: 'Biology', weeks: 4, days: 28, fee: 2500,
      req: ['bio1340'], man: 5, int: 55, end: 15, outcome: 'Gain a bonus of 10% to medical item effectiveness' },
    { id: 'bio2370', code: 'BIO2370', name: 'Advanced Biochemistry', degree: 'Biology', weeks: 4, days: 28, fee: 2750,
      req: ['bio1340', 'bio2360'], man: 0, int: 65, end: 10, outcome: 'Gain a further 10% bonus to medical item effectiveness' },
    { id: 'bio2380', code: 'BIO2380', name: 'Fundamentals of Neurobiology', degree: 'Biology', weeks: 3, days: 21, fee: 2800,
      req: ['bio1340'], man: 0, int: 65, end: 15, outcome: 'Gain a 10% damage incrase when hittin an opponent\'s throat' },
    { id: 'bio2390', code: 'BIO2390', name: 'Chromosomes and Gene Functions', degree: 'Biology', weeks: 2, days: 14, fee: 900,
      req: ['bio1340'], man: 5, int: 170, end: 120, outcome: '' },
    { id: 'bio2400', code: 'BIO2400', name: 'Forensic Science', degree: 'Biology', weeks: 4, days: 28, fee: 3000,
      req: ['bio1340'], man: 10, int: 80, end: 20, outcome: 'Decrease an opponent\'s stealthiness by 0.5' },
    { id: 'bio2410', code: 'BIO2410', name: 'Anatomy', degree: 'Biology', weeks: 3, days: 21, fee: 3500,
      req: ['bio1340'], man: 15, int: 75, end: 20, outcome: 'Gain a 3% chance increase of achieving a critical hit' },
    { id: 'bio2127', code: 'BIO2127', name: 'Intravenous Therapy', degree: 'Biology', weeks: 3, days: 21, fee: 3500,
      req: ['bio1340'], man: 0, int: 40, end: 35, outcome: 'Ability to withdraw and deliver blood' },
    { id: 'bio3420', code: 'BIO3420', name: 'Bachelor of Biology', degree: 'Biology', weeks: 5, days: 35, fee: 5000,
      req: ['bio1340', 'bio2350', 'bio2360', 'bio2370', 'bio2380', 'bio2390', 'bio2400', 'bio2410', 'bio2127'], man: 25, int: 75, end: 30, outcome: 'Gain the ability to equip needles in your temporary slot' },
    { id: 'bus1100', code: 'BUS1100', name: 'Introduction to Business', degree: 'Business Management', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 50, end: 10, outcome: '' },
    { id: 'bus2200', code: 'BUS2200', name: 'Statistics', degree: 'Business Management', weeks: 2, days: 14, fee: 500,
      req: ['bus1100'], man: 5, int: 60, end: 25, outcome: 'Gain 2% productivity for your company' },
    { id: 'bus2300', code: 'BUS2300', name: 'Communication', degree: 'Business Management', weeks: 2, days: 14, fee: 600,
      req: ['bus1100'], man: 0, int: 65, end: 20, outcome: 'Gain 5 employee effectiveness for your company' },
    { id: 'bus2400', code: 'BUS2400', name: 'Marketing', degree: 'Business Management', weeks: 3, days: 21, fee: 800,
      req: ['bus1100'], man: 15, int: 75, end: 15, outcome: 'Gain a 3% increase in advertising effectiveness for your company' },
    { id: 'bus2500', code: 'BUS2500', name: 'Corporate Finance', degree: 'Business Management', weeks: 2, days: 14, fee: 500,
      req: ['bus1100'], man: 0, int: 80, end: 20, outcome: 'Gain 2% productivity for your company' },
    { id: 'bus2600', code: 'BUS2600', name: 'Corporate Strategy', degree: 'Business Management', weeks: 4, days: 28, fee: 1000,
      req: ['bus1100'], man: 0, int: 95, end: 10, outcome: 'Gain 7 employee effectiveness for your company' },
    { id: 'bus2700', code: 'BUS2700', name: 'Pricing Strategy', degree: 'Business Management', weeks: 4, days: 28, fee: 800,
      req: ['bus1100'], man: 0, int: 75, end: 20, outcome: 'Gain 10% perceived product value for your company' },
    { id: 'bus2800', code: 'BUS2800', name: 'Logistics', degree: 'Business Management', weeks: 2, days: 14, fee: 500,
      req: ['bus1100'], man: 25, int: 50, end: 15, outcome: 'Gain 2% productivity for your company' },
    { id: 'bus2900', code: 'BUS2900', name: 'Product Management', degree: 'Business Management', weeks: 3, days: 21, fee: 750,
      req: ['bus1100'], man: 10, int: 60, end: 15, outcome: 'Gain 5% perceived product value for your company' },
    { id: 'bus2100', code: 'BUS2100', name: 'Business Ethics', degree: 'Business Management', weeks: 3, days: 21, fee: 600,
      req: ['bus1100'], man: 0, int: 60, end: 15, outcome: 'Gain 2% productivity for your company' },
    { id: 'bus2110', code: 'BUS2110', name: 'Human Resource Management', degree: 'Business Management', weeks: 3, days: 21, fee: 750,
      req: ['bus1100'], man: 20, int: 50, end: 15, outcome: 'Gain a 20% passive bonus to employee working stats in your company' },
    { id: 'bus2120', code: 'BUS2120', name: 'E-Commerce', degree: 'Business Management', weeks: 3, days: 21, fee: 800,
      req: ['bus1100'], man: 0, int: 50, end: 40, outcome: 'Gain 2% productivity for your company' },
    { id: 'bus3130', code: 'BUS3130', name: 'Bachelor Of Commerce', degree: 'Business Management', weeks: 5, days: 35, fee: 5000,
      req: ['bus1100', 'bus2200', 'bus2300', 'bus2400', 'bus2500', 'bus2600', 'bus2700', 'bus2800', 'bus2900', 'bus2100', 'bus2110', 'bus2120'], man: 0, int: 100, end: 0, outcome: 'Unlock new size, storage size & staff room upgrades for your company' },
    { id: 'cbt1780', code: 'CBT1780', name: 'Introduction To Combat', degree: 'Combat Training', weeks: 1, days: 7, fee: 200,
      req: [], man: 50, int: 50, end: 0, outcome: '' },
    { id: 'cbt2790', code: 'CBT2790', name: 'Military Psychology', degree: 'Combat Training', weeks: 2, days: 14, fee: 1200,
      req: ['cbt1780'], man: 45, int: 55, end: 0, outcome: 'Gain a 1% passive bonus to speed' },
    { id: 'cbt2800', code: 'CBT2800', name: 'Study Of War And Technology', degree: 'Combat Training', weeks: 2, days: 14, fee: 1250,
      req: ['cbt1780'], man: 20, int: 95, end: 0, outcome: '' },
    { id: 'cbt2810', code: 'CBT2810', name: 'Study Of Society And Warfare', degree: 'Combat Training', weeks: 2, days: 14, fee: 1300,
      req: ['cbt1780'], man: 20, int: 110, end: 0, outcome: '' },
    { id: 'cbt2820', code: 'CBT2820', name: 'Study Of Machine Guns', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Machine Guns' },
    { id: 'cbt2830', code: 'CBT2830', name: 'Study Of Submachine Guns', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Submachine Guns' },
    { id: 'cbt2850', code: 'CBT2850', name: 'Study Of Pistols', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Pistols' },
    { id: 'cbt2850_combat', code: 'CBT2850', name: 'Study Of Rifles', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Rifles' },
    { id: 'cbt2860', code: 'CBT2860', name: 'Study Of Heavy Artillery', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Heavy Artillery' },
    { id: 'cbt2125', code: 'CBT2125', name: 'Study Of Shotguns', degree: 'Combat Training', weeks: 2, days: 14, fee: 3500,
      req: ['cbt1780'], man: 30, int: 70, end: 0, outcome: 'Gain a +1.00 accuracy increase with Shotguns' },
    { id: 'cbt3870', code: 'CBT3870', name: 'Bachelor of Military Arts and Science', degree: 'Combat Training', weeks: 7, days: 49, fee: 5000,
      req: ['cbt1780', 'cbt2790', 'cbt2800', 'cbt2810', 'cbt2820', 'cbt2830', 'cbt2850', 'cbt2850', 'cbt2860', 'cbt2125'], man: 75, int: 75, end: 0, outcome: 'Start gaining weapon experience, specializing in individual weapons for increased damage and accuracy' },
    { id: 'cmt1520', code: 'CMT1520', name: 'Introduction to Computing', degree: 'Computer Science', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 45, end: 50, outcome: 'Unlock the Cracking crime Gain the ability to code Simple Viruses' },
    { id: 'cmt2230', code: 'CMT2230', name: 'Web Design And Development', degree: 'Computer Science', weeks: 1, days: 7, fee: 300,
      req: ['cmt1520'], man: 0, int: 35, end: 20, outcome: 'Unlock the ability to create websites for use in Bootlegging and Scamming' },
    { id: 'cmt2530', code: 'CMT2530', name: 'Intermediate Programming', degree: 'Computer Science', weeks: 2, days: 14, fee: 800,
      req: ['cmt1520'], man: 0, int: 65, end: 20, outcome: 'Gain the ability to code Polymorphic and Tunneling viruses' },
    { id: 'cmt2560', code: 'CMT2560', name: 'Algorithms and Advanced Programming', degree: 'Computer Science', weeks: 3, days: 21, fee: 1200,
      req: ['cmt1520', 'cmt2530'], man: 0, int: 100, end: 50, outcome: 'Gain the ability to code Armored, Stealth, and Firewalk viruses' },
    { id: 'cmt2130', code: 'CMT2130', name: 'Web Security and Penetration Testing', degree: 'Computer Science', weeks: 1, days: 7, fee: 1000,
      req: ['cmt1520', 'cmt2530'], man: 0, int: 40, end: 15, outcome: 'Unlock the extraction of email addresses through data breaches in Scamming' },
    { id: 'cmt2131', code: 'CMT2131', name: 'Automated Data Mining & Processing', degree: 'Computer Science', weeks: 2, days: 14, fee: 1000,
      req: ['cmt1520', 'cmt2530'], man: 0, int: 85, end: 60, outcome: 'Unlock the development of scrapers to extract email addresses from websites for use in Scamming' },
    { id: 'cmt2540', code: 'CMT2540', name: 'Networking', degree: 'Computer Science', weeks: 2, days: 14, fee: 900,
      req: ['cmt1520'], man: 0, int: 75, end: 35, outcome: 'Gain access to hacking crimes' },
    { id: 'cmt2610', code: 'CMT2610', name: 'Computer Security and Defense', degree: 'Computer Science', weeks: 4, days: 28, fee: 3200,
      req: ['cmt1520', 'cmt2540'], man: 0, int: 175, end: 55, outcome: 'Gain a 10% increase in hacking crime success rate' },
    { id: 'cmt2550', code: 'CMT2550', name: 'Computer Repair', degree: 'Computer Science', weeks: 2, days: 14, fee: 850,
      req: ['cmt1520'], man: 25, int: 90, end: 55, outcome: '' },
    { id: 'cmt2570', code: 'CMT2570', name: 'Fundamentals of Computer Architecture', degree: 'Computer Science', weeks: 2, days: 14, fee: 1500,
      req: ['cmt1520'], man: 0, int: 150, end: 95, outcome: 'Gain a 25% reduction in heat generated by rig components' },
    { id: 'cmt2128', code: 'CMT2128', name: 'Overclocking', degree: 'Computer Science', weeks: 1, days: 7, fee: 500,
      req: ['cmt1520', 'cmt2570'], man: 0, int: 25, end: 15, outcome: 'Unlocks rig overclocking up to 30%' },
    { id: 'cmt2129', code: 'CMT2129', name: 'Advanced Overclocking', degree: 'Computer Science', weeks: 1, days: 7, fee: 500,
      req: ['cmt1520', 'cmt2570', 'cmt2128'], man: 0, int: 30, end: 20, outcome: 'Unlocks rig overclocking up to 50%' },
    { id: 'cmt2580', code: 'CMT2580', name: 'Software Engineering', degree: 'Computer Science', weeks: 3, days: 21, fee: 2200,
      req: ['cmt1520'], man: 0, int: 120, end: 65, outcome: 'Gain a 20% decrease in virus coding times' },
    { id: 'cmt2590', code: 'CMT2590', name: 'Quantum Computing', degree: 'Computer Science', weeks: 2, days: 14, fee: 1950,
      req: ['cmt1520'], man: 0, int: 250, end: 30, outcome: '' },
    { id: 'cmt2600', code: 'CMT2600', name: 'Natural Language Engineering', degree: 'Computer Science', weeks: 3, days: 21, fee: 2350,
      req: ['cmt1520'], man: 0, int: 275, end: 55, outcome: 'Gain a 10% decrease in virus coding times' },
    { id: 'cmt3620', code: 'CMT3620', name: 'Bachelor of Computer Science', degree: 'Computer Science', weeks: 7, days: 49, fee: 5000,
      req: ['cmt1520', 'cmt2530', 'cmt2530', 'cmt2560', 'cmt2540', 'cmt2610', 'cmt2550', 'cmt2570', 'cmt2128', 'cmt2129', 'cmt2580', 'cmt2590', 'cmt2600'], man: 0, int: 115, end: 25, outcome: 'Gain the ability to send mails and cash anonymously' },
    { id: 'gen1112', code: 'GEN1112', name: 'Introduction To General Studies', degree: 'General Studies', weeks: 1, days: 7, fee: 200,
      req: [], man: 25, int: 25, end: 25, outcome: '' },
    { id: 'gen2113', code: 'GEN2113', name: 'Driving License', degree: 'General Studies', weeks: 2, days: 14, fee: 1500,
      req: ['gen1112'], man: 25, int: 35, end: 10, outcome: 'Gain access to driving related crimes (Crimes 1.0). Please don\'t confuse it with Crimes 2.0. For racing you need Racing License.' },
    { id: 'gen2114', code: 'GEN2114', name: 'Astronomy', degree: 'General Studies', weeks: 1, days: 7, fee: 500,
      req: ['gen1112'], man: 0, int: 75, end: 15, outcome: '' },
    { id: 'gen2115', code: 'GEN2115', name: 'Mechanical Arts', degree: 'General Studies', weeks: 2, days: 14, fee: 600,
      req: ['gen1112'], man: 45, int: 75, end: 45, outcome: '' },
    { id: 'gen2116', code: 'GEN2116', name: 'General Mechanics', degree: 'General Studies', weeks: 2, days: 14, fee: 1500,
      req: ['gen1112'], man: 25, int: 35, end: 10, outcome: 'Gain a +1.00 accuracy increase with Temporary weapons' },
    { id: 'gen2117', code: 'GEN2117', name: 'Basic English', degree: 'General Studies', weeks: 2, days: 14, fee: 890,
      req: ['gen1112'], man: 0, int: 75, end: 15, outcome: '' },
    { id: 'gen2118', code: 'GEN2118', name: 'Creative Writing', degree: 'General Studies', weeks: 2, days: 14, fee: 895,
      req: ['gen1112'], man: 0, int: 85, end: 20, outcome: '' },
    { id: 'gen2119', code: 'GEN2119', name: 'General Science', degree: 'General Studies', weeks: 3, days: 21, fee: 1200,
      req: ['gen1112'], man: 0, int: 100, end: 20, outcome: 'Gain a 5% damage increase with Temporary weapons' },
    { id: 'gen2120', code: 'GEN2120', name: 'Survival Skills', degree: 'General Studies', weeks: 2, days: 14, fee: 725,
      req: ['gen1112'], man: 75, int: 45, end: 55, outcome: 'Gain a 15% hunting bonus' },
    { id: 'gen2122', code: 'GEN2122', name: 'Newtonian Physics', degree: 'General Studies', weeks: 2, days: 14, fee: 2500,
      req: ['gen1112'], man: 0, int: 125, end: 25, outcome: '' },
    { id: 'gen2123', code: 'GEN2123', name: 'Ivory Crafting', degree: 'General Studies', weeks: 3, days: 21, fee: 3500,
      req: ['gen1112'], man: 40, int: 60, end: 20, outcome: '' },
    { id: 'gen3121', code: 'GEN3121', name: 'Bachelor Of General Studies', degree: 'General Studies', weeks: 7, days: 49, fee: 5000,
      req: ['gen1112', 'gen2113', 'gen2114', 'gen2115', 'gen2116', 'gen2117', 'gen2118', 'gen2119', 'gen2120', 'gen2122', 'gen2123'], man: 75, int: 25, end: 35, outcome: 'Gain a 10% working stat increase bonus for all future educations that are completed' },
    { id: 'haf1103', code: 'HAF1103', name: 'Introduction To Health And Fitness', degree: 'Health & Fitness', weeks: 1, days: 7, fee: 200,
      req: [], man: 75, int: 0, end: 15, outcome: '' },
    { id: 'haf2104', code: 'HAF2104', name: 'Aerobics', degree: 'Health & Fitness', weeks: 2, days: 14, fee: 900,
      req: ['haf1103'], man: 65, int: 0, end: 20, outcome: 'Gain 1% passive bonus to dexterity' },
    { id: 'haf2105', code: 'HAF2105', name: 'Acrobatics', degree: 'Health & Fitness', weeks: 2, days: 14, fee: 1000,
      req: ['haf1103'], man: 65, int: 0, end: 15, outcome: 'Gain a 1% passive bonus to speed' },
    { id: 'haf2106', code: 'HAF2106', name: 'Power Lifting', degree: 'Health & Fitness', weeks: 2, days: 14, fee: 1150,
      req: ['haf1103'], man: 125, int: 0, end: 25, outcome: 'Gain a 1% passive bonus to strength' },
    { id: 'haf2107', code: 'HAF2107', name: 'Yoga', degree: 'Health & Fitness', weeks: 2, days: 14, fee: 1200,
      req: ['haf1103'], man: 75, int: 0, end: 45, outcome: 'Gain a 2% passive bonus to strength' },
    { id: 'haf2108', code: 'HAF2108', name: 'Swimming', degree: 'Health & Fitness', weeks: 2, days: 14, fee: 1500,
      req: ['haf1103'], man: 95, int: 0, end: 25, outcome: 'Gain a 1% passive bonus to dexterity' },
    { id: 'haf2109', code: 'HAF2109', name: 'Marathon Training', degree: 'Health & Fitness', weeks: 4, days: 28, fee: 2000,
      req: ['haf1103'], man: 150, int: 0, end: 75, outcome: 'Gain a 3% passive bonus to speed' },
    { id: 'haf2110', code: 'HAF2110', name: 'Sailing', degree: 'Health & Fitness', weeks: 3, days: 21, fee: 3500,
      req: ['haf1103'], man: 65, int: 0, end: 45, outcome: '' },
    { id: 'haf3111', code: 'HAF3111', name: 'Bachelor Of Health Sciences', degree: 'Health & Fitness', weeks: 5, days: 35, fee: 5000,
      req: ['haf1103', 'haf2104', 'haf2105', 'haf2106', 'haf2107', 'haf2108', 'haf2109', 'haf2110'], man: 75, int: 20, end: 65, outcome: 'Gain a 25% increase in speed during an opponent\'s escape attempt' },
    { id: 'his1140', code: 'HIS1140', name: 'Introduction To History', degree: 'History', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 30, end: 25, outcome: '' },
    { id: 'his2150', code: 'HIS2150', name: 'Aims & Methods in Archaeology', degree: 'History', weeks: 2, days: 14, fee: 500,
      req: ['his1140'], man: 15, int: 135, end: 75, outcome: '' },
    { id: 'his2160', code: 'HIS2160', name: 'Ancient Japanese History', degree: 'History', weeks: 3, days: 21, fee: 950,
      req: ['his1140'], man: 20, int: 15, end: 20, outcome: 'Gain a 10% damage increase with Japanese blade weapons' },
    { id: 'his2170', code: 'HIS2170', name: 'Medieval History', degree: 'History', weeks: 4, days: 28, fee: 950,
      req: ['his1140'], man: 25, int: 15, end: 25, outcome: 'Gain a 2% bonus to all melee damage' },
    { id: 'his2180', code: 'HIS2180', name: 'Medieval Archaeology', degree: 'History', weeks: 3, days: 21, fee: 850,
      req: ['his1140'], man: 35, int: 10, end: 40, outcome: 'Gain the ability to find medieval coins' },
    { id: 'his2190', code: 'HIS2190', name: 'South Asian Archaeology', degree: 'History', weeks: 3, days: 21, fee: 850,
      req: ['his1140'], man: 15, int: 35, end: 35, outcome: 'Gain the ability to find Asian sculptures and pages from the Quran' },
    { id: 'his2200', code: 'HIS2200', name: 'Egyptian Archaeology', degree: 'History', weeks: 3, days: 21, fee: 850,
      req: ['his1140'], man: 10, int: 35, end: 45, outcome: 'Gain the ability to find Senet board pieces and amulets' },
    { id: 'his3210', code: 'HIS3210', name: 'Bachelor of History', degree: 'History', weeks: 6, days: 42, fee: 5000,
      req: ['his1140', 'his2150', 'his2160', 'his2170', 'his2180', 'his2190', 'his2200'], man: 0, int: 50, end: 55, outcome: 'Unlock the museum, sets of artifacts and other collectibles can be exchanged here for points' },
    { id: 'law1880', code: 'LAW1880', name: 'Introduction To Law', degree: 'Law', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 50, end: 25, outcome: '' },
    { id: 'law2890', code: 'LAW2890', name: 'Public Law', degree: 'Law', weeks: 2, days: 14, fee: 1500,
      req: ['law1880'], man: 0, int: 45, end: 25, outcome: 'Reduce the chance of being caught when trying to escape from jail' },
    { id: 'law2900', code: 'LAW2900', name: 'Common Law', degree: 'Law', weeks: 3, days: 21, fee: 2000,
      req: ['law1880'], man: 0, int: 65, end: 15, outcome: 'Gain the ability to buy yourself and others out of jail while you are in jail yourself' },
    { id: 'law2910', code: 'LAW2910', name: 'Property Law', degree: 'Law', weeks: 2, days: 14, fee: 2000,
      req: ['law1880'], man: 0, int: 75, end: 25, outcome: 'Gain a 5% discount when buying properties from the estate agents' },
    { id: 'law2920', code: 'LAW2920', name: 'Criminal Law', degree: 'Law', weeks: 2, days: 14, fee: 1000,
      req: ['law1880'], man: 0, int: 75, end: 15, outcome: 'Gain a 5% bonus to your skill in busting' },
    { id: 'law2930', code: 'LAW2930', name: 'Administrative Law', degree: 'Law', weeks: 2, days: 14, fee: 1500,
      req: ['law1880'], man: 0, int: 85, end: 10, outcome: 'Gain a 5% discount when buying people out of jail' },
    { id: 'law2940', code: 'LAW2940', name: 'Commercial And Consumer Law', degree: 'Law', weeks: 2, days: 14, fee: 900,
      req: ['law1880'], man: 0, int: 120, end: 35, outcome: '' },
    { id: 'law2950', code: 'LAW2950', name: 'Family Law', degree: 'Law', weeks: 2, days: 14, fee: 850,
      req: ['law1880'], man: 0, int: 125, end: 25, outcome: '' },
    { id: 'law2960', code: 'LAW2960', name: 'Labor Law', degree: 'Law', weeks: 2, days: 14, fee: 1050,
      req: ['law1880'], man: 0, int: 135, end: 20, outcome: '' },
    { id: 'law2970', code: 'LAW2970', name: 'Social And Economic Law', degree: 'Law', weeks: 3, days: 21, fee: 1780,
      req: ['law1880'], man: 0, int: 80, end: 20, outcome: 'Gain a 10% bonus to your skill in busting' },
    { id: 'law2980', code: 'LAW2980', name: 'Use of Force in International Law', degree: 'Law', weeks: 3, days: 21, fee: 2490,
      req: ['law1880'], man: 0, int: 75, end: 20, outcome: 'Gain a 10% discount when buying people out of jail' },
    { id: 'law2990', code: 'LAW2990', name: 'International Human Rights', degree: 'Law', weeks: 3, days: 21, fee: 2925,
      req: ['law1880'], man: 0, int: 70, end: 25, outcome: 'Use less nerve when trying to escape from jail' },
    { id: 'law2100', code: 'LAW2100', name: 'Media Law', degree: 'Law', weeks: 3, days: 21, fee: 2350,
      req: ['law1880'], man: 0, int: 85, end: 20, outcome: 'Gain an increase in advertising effectiveness for your company' },
    { id: 'law2101', code: 'LAW2101', name: 'Revenue Law', degree: 'Law', weeks: 2, days: 14, fee: 3200,
      req: ['law1880'], man: 0, int: 175, end: 40, outcome: '' },
    { id: 'law3102', code: 'LAW3102', name: 'Bachelor of Law', degree: 'Law', weeks: 6, days: 42, fee: 5000,
      req: ['law1880', 'law2890', 'law2900', 'law2910', 'law2920', 'law2930', 'law2940', 'law2950', 'law2960', 'law2970', 'law2980', 'law2990', 'law2100', 'law2101'], man: 0, int: 125, end: 20, outcome: 'Gain two bonuses: Busting is 50% easier and bailing is 50% cheaper' },
    { id: 'mth1220', code: 'MTH1220', name: 'Introduction To Mathematics', degree: 'Mathematics', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 35, end: 10, outcome: '' },
    { id: 'mth2240', code: 'MTH2240', name: 'Essential Foundation Mathematics', degree: 'Mathematics', weeks: 3, days: 21, fee: 1000,
      req: ['mth1220'], man: 10, int: 40, end: 15, outcome: 'Gain a 1% passive bonus to speed' },
    { id: 'mth2250', code: 'MTH2250', name: 'Intermediate Mathematics', degree: 'Mathematics', weeks: 3, days: 21, fee: 1100,
      req: ['mth1220'], man: 0, int: 50, end: 15, outcome: 'Gain a 1% passive bonus to speed' },
    { id: 'mth2260', code: 'MTH2260', name: 'Geometry', degree: 'Mathematics', weeks: 3, days: 21, fee: 1150,
      req: ['mth1220'], man: 0, int: 55, end: 20, outcome: 'Gain a 1% passive bonus to defense' },
    { id: 'mth2320', code: 'MTH2320', name: 'Geometry 2', degree: 'Mathematics', weeks: 3, days: 21, fee: 1100,
      req: ['mth1220', 'mth2260'], man: 0, int: 120, end: 35, outcome: 'Gain a 2% passive bonus to defense' },
    { id: 'mth2270', code: 'MTH2270', name: 'Algebra', degree: 'Mathematics', weeks: 2, days: 14, fee: 500,
      req: ['mth1220'], man: 0, int: 165, end: 15, outcome: '' },
    { id: 'mth2280', code: 'MTH2280', name: 'Probability', degree: 'Mathematics', weeks: 3, days: 21, fee: 980,
      req: ['mth1220'], man: 0, int: 75, end: 20, outcome: 'Gain 1% productivity for your company' },
    { id: 'mth2290', code: 'MTH2290', name: 'Trigonometry', degree: 'Mathematics', weeks: 3, days: 21, fee: 1000,
      req: ['mth1220'], man: 0, int: 100, end: 145, outcome: '' },
    { id: 'mth2300', code: 'MTH2300', name: 'Calculus', degree: 'Mathematics', weeks: 4, days: 28, fee: 800,
      req: ['mth1220'], man: 0, int: 120, end: 95, outcome: '' },
    { id: 'mth2310', code: 'MTH2310', name: 'Discrete Mathematics', degree: 'Mathematics', weeks: 4, days: 28, fee: 1250,
      req: ['mth1220'], man: 0, int: 80, end: 25, outcome: 'Gain a 5% bonus to ammo conservation' },
    { id: 'mth3330', code: 'MTH3330', name: 'Bachelor Of Mathematics', degree: 'Mathematics', weeks: 6, days: 42, fee: 5000,
      req: ['mth1220', 'mth2240', 'mth2250', 'mth2260', 'mth2320', 'mth2270', 'mth2280', 'mth2290', 'mth2300', 'mth2310'], man: 10, int: 50, end: 40, outcome: 'Gain a 20% bonus to ammo conservation' },
    { id: 'psy1630', code: 'PSY1630', name: 'Introduction to Psychology', degree: 'Psychology', weeks: 1, days: 7, fee: 200,
      req: [], man: 0, int: 50, end: 0, outcome: '' },
    { id: 'psy2640', code: 'PSY2640', name: 'Memory and Decision', degree: 'Psychology', weeks: 2, days: 14, fee: 900,
      req: ['psy1630'], man: 65, int: 100, end: 0, outcome: 'Gain a 1% passive bonus to dexterity' },
    { id: 'psy2650', code: 'PSY2650', name: 'Brain and Behaviour', degree: 'Psychology', weeks: 3, days: 21, fee: 1100,
      req: ['psy1630'], man: 0, int: 80, end: 15, outcome: 'Gain a 2% passive bonus to dexterity' },
    { id: 'psy2660', code: 'PSY2660', name: 'Quantitative Methods in Psychology', degree: 'Psychology', weeks: 3, days: 21, fee: 1150,
      req: ['psy1630'], man: 0, int: 100, end: 10, outcome: 'Gain a 4% passive bonus to dexterity' },
    { id: 'psy2670', code: 'PSY2670', name: 'Applied Decision Methods', degree: 'Psychology', weeks: 4, days: 28, fee: 1500,
      req: ['psy1630'], man: 0, int: 125, end: 0, outcome: 'Gain an 8% passive bonus to dexterity' },
    { id: 'psy2680', code: 'PSY2680', name: 'Attention and Awareness', degree: 'Psychology', weeks: 4, days: 28, fee: 2330,
      req: ['psy1630'], man: 0, int: 115, end: 0, outcome: 'Gain a 10% increase to awareness' },
    { id: 'psy2132', code: 'PSY2132', name: 'Interpersonal Dynamics', degree: 'Psychology', weeks: 1, days: 7, fee: 1000,
      req: ['psy1630'], man: 0, int: 70, end: 0, outcome: 'Unlock response range indicators in Scamming' },
    { id: 'psy3690', code: 'PSY3690', name: 'Bachelor of Psychological Sciences', degree: 'Psychology', weeks: 7, days: 49, fee: 5000,
      req: ['psy1630', 'psy2640', 'psy2650', 'psy2660', 'psy2670', 'psy2680'], man: 0, int: 120, end: 0, outcome: 'Gain a 10% increase to crime exp & skill progression' },
    { id: 'def1700', code: 'DEF1700', name: 'Introduction to Self Defense', degree: 'Self Defense', weeks: 1, days: 7, fee: 200,
      req: [], man: 50, int: 50, end: 50, outcome: '' },
    { id: 'def2710', code: 'DEF2710', name: 'Judo', degree: 'Self Defense', weeks: 3, days: 21, fee: 1000,
      req: ['def1700'], man: 65, int: 0, end: 50, outcome: 'Gain a 1% passive bonus to defense' },
    { id: 'def2720', code: 'DEF2720', name: 'Kick Boxing', degree: 'Self Defense', weeks: 2, days: 14, fee: 1500,
      req: ['def1700'], man: 75, int: 0, end: 45, outcome: 'Unlock kick attack when in a battle' },
    { id: 'def2730', code: 'DEF2730', name: 'Krav Maga', degree: 'Self Defense', weeks: 4, days: 28, fee: 2500,
      req: ['def1700'], man: 90, int: 0, end: 75, outcome: 'Gain a 2% passive bonus to defense' },
    { id: 'def2740', code: 'DEF2740', name: 'Jujitsu', degree: 'Self Defense', weeks: 2, days: 14, fee: 1800,
      req: ['def1700'], man: 75, int: 0, end: 70, outcome: 'Gain a 3% passive bonus to defense' },
    { id: 'def2750', code: 'DEF2750', name: 'Tae Kwon Do', degree: 'Self Defense', weeks: 2, days: 14, fee: 2000,
      req: ['def1700'], man: 80, int: 0, end: 45, outcome: 'Gain a 2% passive bonus to speed' },
    { id: 'def2760', code: 'DEF2760', name: 'Muay Thai', degree: 'Self Defense', weeks: 3, days: 21, fee: 35000,
      req: ['def1700'], man: 100, int: 0, end: 75, outcome: 'Gain a 3% passive bonus to speed' },
    { id: 'def3770', code: 'DEF3770', name: 'Bachelor of Self Defense', degree: 'Self Defense', weeks: 5, days: 35, fee: 5000,
      req: ['def1700', 'def2710', 'def2720', 'def2730', 'def2740', 'def2750', 'def2760'], man: 150, int: 10, end: 75, outcome: 'Gain a 100% increase in damage dealt when using fists alone' },
    { id: 'spt1430', code: 'SPT1430', name: 'Introduction to Sports Science', degree: 'Sports Science', weeks: 1, days: 7, fee: 200,
      req: [], man: 50, int: 0, end: 10, outcome: '' },
    { id: 'spt2440', code: 'SPT2440', name: 'Strength and Conditioning', degree: 'Sports Science', weeks: 3, days: 21, fee: 1150,
      req: ['spt1430'], man: 55, int: 5, end: 15, outcome: 'Gain a 1% bonus to strength gains in the gym' },
    { id: 'spt2450', code: 'SPT2450', name: 'Physiological Testing', degree: 'Sports Science', weeks: 3, days: 21, fee: 1200,
      req: ['spt1430'], man: 45, int: 0, end: 55, outcome: 'Gain a 1% bonus to speed gains in the gym' },
    { id: 'spt2460', code: 'SPT2460', name: 'Human Movement Analysis', degree: 'Sports Science', weeks: 2, days: 14, fee: 1500,
      req: ['spt1430'], man: 60, int: 5, end: 45, outcome: 'Gain a 1% bonus to defense gains in the gym' },
    { id: 'spt2470', code: 'SPT2470', name: 'Bio Mechanical Determinants of Skill', degree: 'Sports Science', weeks: 3, days: 21, fee: 1750,
      req: ['spt1430'], man: 55, int: 10, end: 35, outcome: 'Gain a 1% bonus to dexterity gains in the gym' },
    { id: 'spt2480', code: 'SPT2480', name: 'Sports Medicine', degree: 'Sports Science', weeks: 4, days: 28, fee: 2250,
      req: ['spt1430'], man: 15, int: 75, end: 15, outcome: 'Gain a 10% increase in needle effectiveness' },
    { id: 'spt2490', code: 'SPT2490', name: 'Nutritional Science', degree: 'Sports Science', weeks: 3, days: 21, fee: 2500,
      req: ['spt1430'], man: 10, int: 65, end: 15, outcome: 'Gain a 2% passive bonus to speed and strength' },
    { id: 'spt2500', code: 'SPT2500', name: 'Analysis and Performance', degree: 'Sports Science', weeks: 3, days: 21, fee: 2880,
      req: ['spt1430'], man: 65, int: 5, end: 15, outcome: 'Gain a 2% passive bonus to defense and dexterity' },
    { id: 'spt2126', code: 'SPT2126', name: 'Sports Administration', degree: 'Sports Science', weeks: 1, days: 7, fee: 400,
      req: ['spt1430'], man: 20, int: 5, end: 30, outcome: 'Unlock the sports shop' },
    { id: 'spt3510', code: 'SPT3510', name: 'Bachelor of Sports Science', degree: 'Sports Science', weeks: 6, days: 42, fee: 5000,
      req: ['spt1430', 'spt2440', 'spt2450', 'spt2460', 'spt2470', 'spt2480', 'spt2490', 'spt2500', 'spt2126'], man: 95, int: 15, end: 65, outcome: 'Gain a further 1% boost in all gym gains' }
  ];

  function coursesOf(degree) {
    var out = [];
    for (var i = 0; i < COURSES.length; i++) if (COURSES[i].degree === degree) out.push(COURSES[i]);
    return out;
  }

  function courseById(id) {
    for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i];
    return null;
  }

  /* Additive, as the page's table does it: 10 plus 10 plus 20 is 40 percent off
     the whole course, not 40 percent compounded. */
  function reductionFor(s) {
    var total = 0;
    // M14: the Principal's cut is the job's third rank, not a stored flag.
    if (s.player.job && s.player.job.id === "education" && s.player.job.rank >= 3) {
      total += REDUCTIONS.educationPrincipalJob;
    }
    if (s.player.wsuBlock) total += REDUCTIONS.wsuStockBlock;
    // M22: the WSU stock benefit, read from the exchange while it is held.
    if (RC.exchange && RC.exchange.bonus(s, "WSU") > 0) total += REDUCTIONS.wsuStockBlock;
    // M17: the Principal's 10% is a passive now, kept in the player's own list
    // so it outlives the job.
    if (RC.jobs && RC.jobs.hasPassive(s, "principal")) total += REDUCTIONS.educationPrincipalJob;
    total += REDUCTIONS.meritPerLevel * RC.merits.levelOf(s, "eduLength");
    // Faction and course perks are deliberately not folded in here.
    return util.clamp(total, 0, 0.6);
  }

  function remainingDays(s, course) {
    if (!course || course.days == null) return null;
    return Math.round(course.days * (1 - reductionFor(s)) * 10) / 10;
  }

  function enroll(s, id) {
    var c = courseById(id);
    if (!c) throw new util.Fail("There is no such course.");
    if (c.days == null || c.fee == null) {
      throw new util.Fail("The length or fee of " + c.name + " is missing from the imported table.");
    }
    if (s.player.education) throw new util.Fail("You are already enrolled in something.");
    var done = s.player.courses || [];
    for (var i = 0; i < c.req.length; i++) {
      if (done.indexOf(c.req[i]) < 0) {
        throw new util.Fail("That course needs " + c.req[i].toUpperCase() + " first.");
      }
    }
    var freeSeat = !!s.player.istBlock || !!(RC.exchange && RC.exchange.bonus(s, "IST") > 0);
    if (c.fee != null && !freeSeat && (s.player.cash || 0) < c.fee) {
      throw new util.Fail("Not enough cash for that course.");
    }
    if (c.fee != null && !freeSeat) s.player.cash -= c.fee;
    var days = remainingDays(s, c);
    s.player.education = { id: id, endsAt: RC.env.now() + days * util.DAY, days: days };
    return { ok: true, course: id, days: days, reduction: reductionFor(s) };
  }

  function graduate(s, now) {
    var ed = s.player.education;
    if (!ed) return null;
    if ((now || RC.env.now()) < ed.endsAt) return null;
    s.player.courses = s.player.courses || [];
    s.player.courses.push(ed.id);
    s.player.education = null;
    s.player.eduPerk = (s.player.eduPerk || 0) + 1;
    if (RC.awards) {
      var c = courseById(ed.id), deg = (c && c.degree) || "";
      var map = { "biology": "biology", "business management": "business", "combat training": "combat", "computer science": "ict", "self defense": "defense", "general studies": "general_studies", "health & fitness": "health_fitness", "history": "history", "law": "law", "mathematics": "mathematics", "psychology": "psychology", "sports science": "sports_science" };
      var branch = map[String(deg).toLowerCase()];
      RC.awards.bump(s, "education.completed", 1);
      if (branch) RC.awards.bump(s, "education.completed[" + branch + "]", 1);
    }
    return { ok: true, course: ed.id };
  }

  RC.clock.onTick(function (s, dt, now) { graduate(s, now); });

  RC.actions.register("enroll", function (s, body) { return enroll(s, body.course); });

  RC.education = {
    REDUCTIONS: REDUCTIONS,
    COURSES: COURSES,
    coursesOf: coursesOf,
    courseById: courseById,
    reductionFor: reductionFor,
    remainingDays: remainingDays,
    enroll: enroll,
    graduate: graduate
  };
})(typeof window !== "undefined" ? window : globalThis);
