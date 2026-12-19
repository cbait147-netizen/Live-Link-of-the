/* M47 - systems/chronicle.js
 *
 * The Chronicle Archives: five drawers on a cabinet wall, five articles behind
 * them, and a read state kept per save. Every article here is this city's own;
 * the archive keeps five drawers in the reference's order and the reference's
 * proportions, and nothing is invented beyond them.
 *
 * Owns:  ARTICLES, PLATES, DRAWERS, article, readAt, isRead, read, readCount, guard.
 * Needs: RC.util, RC.env, RC.save, RC.actions.
 * Exposes: RC.chronicle.
 *
 * Ours:
 *   - s.chronicleReadAt is an object keyed by article id, stamped with
 *     RC.env.now() the first time a drawer opens. No entry means unread.
 *   - The first drawer opened grants the historian award, once, under the
 *     award id the city already uses. Opening a later drawer grants nothing.
 *   - The copy in ARTICLES is verbatim from issue #122 section 4, one block
 *     per paragraph, subheading or plate in the order written there.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var DRAWERS = [
    { id: "founding", label: "Founding", star: true },
    { id: "factions", label: "Factions", star: false },
    { id: "employment", label: "Employment", star: false },
    { id: "markets", label: "Markets", star: false },
    { id: "realestate", label: "Real Estate", star: false }
  ];

  var PLATES = {
    "seam": "The seam under the basin",
    "tin": "The tin and the ledger",
    "wards": "The eight wards",
    "corner": "A corner and its racket",
    "wall": "The wall",
    "ladders": "Six ladders",
    "clock": "The Job Centre clock",
    "stall": "A stall and its slate",
    "ticker": "The board on the Exchange wall",
    "ladder": "The property ladder",
    "bill": "The bill on the door"
  };

  var ARTICLES = [
    {
      id: "founding", drawer: "Founding", title: "The Rift Opens",
      blocks: [
        { t: "p", text: "What follows was put together by people who were not there, from paper that was. The archive keeps five drawers; this is the first and the longest, and it is the one the compilers argue about most." },
        { t: "p", text: "The order of events is kept where we could agree on it and said to be uncertain where we could not. Where a name has been lost, we have written what the person did instead, which is usually the part that mattered." },
        { t: "h", text: "The seam under the basin" },
        { t: "p", text: "Before there was a city there was a crack. A river came down off the high ground, found a fault in the rock and spent a hundred thousand years widening it until the walls stood sixty feet apart and the water ran out of sight below." },
        { t: "p", text: "The first people to make money here built nothing. They stood at the top of the crack with a rope, a bucket and a price, and sold the water to travellers who did not trust what was standing in the pools further down." },
        { t: "p", text: "The basin above the crack held nothing worth farming and nothing worth defending, which is why the place stayed empty for so long. No army wanted it and no landlord could find a way to charge for it." },
        { t: "p", text: "Then a surveyor working for a rail company walked the length of the seam with a chain and a notebook and wrote the sentence that made the city: the rock on both sides is soft enough to cut and hard enough to stand." },
        { t: "p", text: "That one line turned a crack into a corridor. A corridor can be shut at both ends, and anything that can be shut can be taxed." },
        { t: "p", text: "The rail company did not build a town. It built a terminus, a water tower and a shed for the men cutting the stone, and then it went bankrupt in the way rail companies did, quickly and in public." },
        { t: "p", text: "The men stayed. They had cut rooms into the seam walls and put roofs over the rooms, and a room you have cut yourself is a hard thing to walk away from." },
        { t: "p", text: "By the time anyone thought to count them there were three hundred and eleven people living in a place with no name, no charter and no owner, which is the closest this city has ever come to a clean start." },
        { t: "p", text: "They called the crack the Rift because that is what the surveyor had called it in his notebook, and a name written down once tends to stay." },
        { t: "plate", key: "seam" },
        { t: "h", text: "The first hundred" },
        { t: "p", text: "The first hundred were not founders in the way the word is used now. Nobody drew a plan. What they did was agree, over a run of meetings nobody wrote down, on three rules the city still runs on." },
        { t: "p", text: "The first was that the stone was free to anyone who would cut it. The second was that nobody could own the water. The third was that a debt was a private matter and would not be collected by the whole street." },
        { t: "p", text: "The third rule is the one that made the Rift what it is. A place where a debt stays between two people is a place where people with debts will come." },
        { t: "p", text: "The trades arrived in the order you would expect and one you would not. Stone, then water, then food, then a smith, then a woman who took in washing and, in the same room and with the same copper, took in money that other people did not want counted." },
        { t: "p", text: "The room became a shop, the shop became a street, and the street became the first of the wards: the Red-Light, which has never once in its history asked a customer where the money came from." },
        { t: "p", text: "The second ward was not planned either. The men cutting the seam needed somewhere to eat that was not the seam, so a line of kitchens opened along the flat ground at the mouth of the crack, and that line became the City Center." },
        { t: "p", text: "The Thursday market started because Thursday was the day the water carts came up from the south and the drivers would buy anything rather than carry it back down." },
        { t: "p", text: "By the tenth year the settlement had a name, a market, a man who could read and a set of habits that visitors mistook for law." },
        { t: "p", text: "It had no wall, no gate and no garrison, and it survived on the fact that it was worth less to an army than the cost of marching to it. Cities are often saved by arithmetic." },
        { t: "h", text: "The fire and the tin" },
        { t: "p", text: "In the eleventh year the City Center burned. The kitchens were wood, the roofs were tarred cloth, and the water was sixty feet down a crack, so the fire had the afternoon to itself." },
        { t: "p", text: "It took four hundred buildings, the Thursday market and every written record the settlement had, which came to one ledger and a bundle of notes kept in a tin behind the counter of the washing room." },
        { t: "p", text: "The tin survived. The woman who kept it carried it out under one arm and stood in the street with it while her building went, and then spent two years collecting on paper that everyone had assumed was ash." },
        { t: "plate", key: "tin" },
        { t: "p", text: "That is the moment the Rift stopped being a settlement and started being a city. A place that honours a debt through a fire has told every lender alive what kind of place it is." },
        { t: "p", text: "The money came back inside a season, faster than the buildings did, and it came back in the form of people who wanted their savings to sit somewhere that does not burn." },
        { t: "p", text: "The first vault was dug into the seam wall, ten feet behind the washing room, with a door that took three men to open and a rule that no one man could open it alone." },
        { t: "p", text: "Three men and a door is the beginning of every bank in this archive, and it is the beginning of the Rift City Mutual, which still keeps its oldest deposits in a room cut into that same wall." },
        { t: "p", text: "The fire also settled where the city would build in stone. Everything inside the old market line is stone or brick now, and the rule that made it so was never voted on and has never been broken." },
        { t: "p", text: "The wooden city moved out and up, onto the flats north of the seam, which is why the North Side looks newer than the ground it stands on." },
        { t: "h", text: "The charter nobody signed" },
        { t: "p", text: "There is a document in this drawer that calls itself the Charter of the Rift. It carries no signatures, no seal and no date, and the paper is wrong for the period by about forty years." },
        { t: "p", text: "It is still the closest thing the city has to a constitution, and every City Hall since has governed as though it were one, which is a firmer foundation than most charters get." },
        { t: "p", text: "The charter does four things. It names the wards. It puts the water, the stone and the streets in common. It sets a court of six citizens for disputes over property. And it says that no office in the city may be held by anyone who lends money at interest." },
        { t: "p", text: "That last clause has been read over the years as a joke, a mistake, a piece of spite and a piece of genius. It is probably all four. It is certainly why the city's lenders have always kept their names off their doors." },
        { t: "p", text: "The court of six still sits, though it sits as a committee now, and the six are chosen by the wards rather than by the citizens, which everyone agrees is not what the charter says and nobody has got round to fixing." },
        { t: "p", text: "The charter draws the one line the city has never crossed: the Rift belongs to the people who are in it, not to whoever can put a flag on the rim." },
        { t: "p", text: "Twice in this archive there is a proposal to sell the seam to a company. Twice the proposal is recorded as read aloud and then, in the same line, as not put to a vote." },
        { t: "p", text: "Whatever else it is, the charter is why a stranger can arrive with nothing, cut a room in a wall, and be treated as a resident rather than a trespasser." },
        { t: "p", text: "The compilers note that the handwriting changes four times and that the last hand is in a hurry. We have reproduced the text as it stands and resisted the urge to finish it for them." },
        { t: "h", text: "The eight wards" },
        { t: "p", text: "The wards were not drawn on a map and then filled. They filled and were drawn afterwards, and the drawing has been redone three times, which is why no boundary agrees with anybody's memory of it." },
        { t: "p", text: "The City Center is the stone city that replaced the fire: the courts, the Hall of Fame, the Hospital, the Jail, the Museum and the Chronicle's own building, all inside a ten-minute walk." },
        { t: "p", text: "The Financial ward is one street of tall narrow buildings on the north edge of the center. It holds the Bank, the Job Centre and the Rift Exchange, which is a room with a board in it and a queue outside." },
        { t: "p", text: "The North Side is the newest ground and the cheapest, built on the flats the wooden city moved to after the fire. The Bazaar sits there, and the Points building, and long rows of rooms where people who work nights sleep through the day." },
        { t: "p", text: "The East Side is where the city keeps what it would rather not have in the center: the Armory, the Mercenary office, Big Al's, and the crews' own yards behind them." },
        { t: "p", text: "The West Side is the old cut-stone quarter and it kept the trades: the Gym, the Education building, the Travel Agency, and the deep rooms that were cut for storage and are now let to anyone who will pay." },
        { t: "p", text: "The Red-Light is one long street running from the mouth of the seam to the south edge. It holds the Fight Club, the Missions office and the crimes that give the ward its name. It is the oldest street in the city and has never been renamed." },
        { t: "p", text: "The Residential ward is the ring of houses and flats around the seam, and it is the only ward that has grown every year since the fire, because it is the only one people live in rather than work in." },
        { t: "p", text: "The Outskirts are not really a ward. They are everything outside the line: the hunting ground to the south, the map office, and the roads that leave. The city counts them as a ward because the city counts everything it can tax." },
        { t: "plate", key: "wards" },
        { t: "h", text: "The mutual and the paper" },
        { t: "p", text: "Two institutions came out of the fire and outlived everything else: the Rift City Mutual and the paper." },
        { t: "p", text: "The Mutual began as a burial club. Forty-one dockworkers paid a penny a week so that whichever of them died first would be buried properly, and the club's book was kept in the same tin as the notes." },
        { t: "p", text: "Inside thirty years the club was taking deposits from people who had no intention of dying in the Rift, and lending to the city itself. The vault moved twice and both times deeper into the seam wall." },
        { t: "p", text: "It is still a mutual, which is to say it has members rather than shareholders and the members still vote on the rate. The word MUTUAL is cut into the lintel in letters a foot high, and those letters are the only decoration on the building." },
        { t: "p", text: "The paper began as a single sheet nailed to the door of the rebuilt market: what had burned, what had not, who was owed what. It was put up by a printer who had lost his press in the fire and had nothing left to print on but the wall." },
        { t: "p", text: "The sheet became a weekly, the weekly became a daily, and the daily is the newspaper the city reads now, with its news, its classifieds, its jobs, its property and its bounties, and a cartoon that has never once been funny on purpose." },
        { t: "p", text: "The printer's rule was that the paper prints the log and not the opinion, and the paper still works that way: a story is a line the city wrote, with the time it wrote it." },
        { t: "p", text: "It is also why this archive exists. A city that writes down what it does can be read a century later by people who were not there, which is the only kind of immortality the Rift has ever offered." },
        { t: "p", text: "The compilers will not swear to all of it. The fire is documented. The charter is not. The three rules of the first hundred are remembered by people who were not there, and most of the names in this drawer went with the ledger." },
        { t: "p", text: "Read the other four drawers the same way: as the best account the city has, written down by people who preferred a good sentence to a safe one." },
      ]
    },
    {
      id: "factions", drawer: "Factions", title: "Who Holds the Corners",
      blocks: [
        { t: "p", text: "There has never been a year in the Rift without crews. The fire burned the buildings and left the habits, and the habit that survived best was this: the street looks after the street, and the street collects for it." },
        { t: "p", text: "A crew here is a small formal thing. It has a name, a roster, a bank of respect and an armory, and it holds corners the way a landlord holds rooms." },
        { t: "p", text: "The corner is the unit. A corner is a block of the city with a number, a sector, a size and a density, and once a crew holds one, that block pays the crew respect every day in the way a shop pays rent." },
        { t: "p", text: "Some corners pay more than others and the difference is not sentiment. A block in a tight sector on a busy street with room for people on it pays several times what a corner in the Outskirts pays, and every crew in the city can read that table." },
        { t: "p", text: "On top of the corner there is usually a racket: a book, a still, a card room, a weighbridge, a line of machines. A racket pays its crew a resource a day, and a crew that puts money into it gets more of the same resource, doubled at each level, which is the kind of arithmetic that starts fights." },
        { t: "p", text: "The fights are the point, or close to it. Respect is not a score kept for its own sake. It is what a crew spends to buy the things it needs and what it must show to keep the corners it has." },
        { t: "p", text: "A crew that cannot defend a corner loses it, a crew that loses corners loses respect, and a crew without respect cannot recruit the people who would have defended the corners it has left." },
        { t: "p", text: "That is the whole machine and it turns without anyone at the top. There is no council of crews. There is a table of blocks and a wall, and the table and the wall settle it." },
        { t: "plate", key: "corner" },
        { t: "h", text: "Respect, and what it buys" },
        { t: "p", text: "Respect buys upgrades, and the upgrades are why crews fight at all. A crew can buy better training for its members, cheaper travel, faster recovery, longer hospital stays for its enemies, and a hundred small advantages worth more than cash." },
        { t: "p", text: "The upgrades come in branches and a crew that spreads itself across all of them loses to a crew that committed to one. It is the commonest mistake in this archive and it is made every year." },
        { t: "p", text: "Respect also buys a place on the wall. The wall lists the crews in the city in order of respect, and a place on it is worth more than any single corner, because a crew on the wall gets applications instead of refusals." },
        { t: "p", text: "Membership is capped, and the cap is why the wall moves at all. A full crew cannot take the person who would win it the next corner, so it either raises the cap or watches that person join the crew behind it." },
        { t: "p", text: "A crew's officers are the ones who pay for that arithmetic. They read applications, they count the armory, and they decide which corner to take next, and they are the only people in the city who are blamed for a decision made a month ago." },
        { t: "p", text: "The one thing every crew agrees on is that a corner is worth more held than taken. Taking a block costs respect, holding one earns it, and a crew that never learned the difference is not in this archive because it did not last long enough to be written down." },
        { t: "h", text: "The wall, and the jobs that need a crew" },
        { t: "p", text: "Organized crime is the other half of the trade and the half that pays in cash. A crew takes a job, splits it into roles and puts a member on each one: a lookout, a driver, a name at the door." },
        { t: "p", text: "The roles are the interesting part. A crew of five specialists will finish a job that a crew of twenty generalists cannot start, and specialists are not for sale at any price the city recognises." },
        { t: "p", text: "A job that fails costs the crew its time and its nerve, and the archive is full of crews that broke on a job rather than on a corner." },
        { t: "p", text: "The armory is where the money goes. Weapons and armor bought with the crew's own cash, issued to members, and counted every week by whoever holds the list." },
        { t: "p", text: "An armory is a liability as well as an asset. It is the first thing a rival wants and the last thing a crew can hide, and more than one crew in this archive has been broken by an inventory." },
        { t: "p", text: "Recruiting happens in the open. A crew posts, a player applies, and the officers read the application the way the Job Centre reads an interview: quickly, and looking for one thing." },
        { t: "p", text: "The city does not pretend to be neutral about any of it. City Hall keeps the register, the committee hears the complaints, and the Jail fills up after a bad week." },
        { t: "p", text: "But the city has never tried to abolish crews, and the reason is in the charter. A city that lets a debt stay between two people has already admitted that it does not intend to police everything." },
        { t: "p", text: "So the crews hold the corners, the corners pay the respect, the respect buys the upgrades, and the upgrades win the next corner. The Rift has run on that loop for as long as anyone has written it down." },
        { t: "plate", key: "wall" },
        { t: "p", text: "The honest note the compilers add is that the loop is not stable. Every crew in this archive that reached the top of the wall reached it by breaking the crew above, and every one of them was broken in turn." },
        { t: "p", text: "There is no record of a crew that retired. There are records of crews that dissolved, crews that were absorbed, and crews whose members are all in the Hall of Fame under other names." },
        { t: "p", text: "The corners themselves do not care. A block changes hands and the shop on it opens the next morning, because the shop pays the city and not the crew, and the city has always been careful about that distinction." },
        { t: "p", text: "That distinction is the city's real achievement. The crews own the corners and the corners do not own the city, and keeping those two sentences apart has cost the Rift more than one bad year." },
        { t: "p", text: "Whether it holds for the next hundred years is not a question this archive can answer. It can only note that the wall has never been empty and the table of blocks has never been finished." },
      ]
    },
    {
      id: "employment", drawer: "Employment", title: "What the City Pays For",
      blocks: [
        { t: "p", text: "Almost everybody in the Rift works for somebody. The exceptions are the crews, the very rich and the people who are wanted, and the last two are usually the same people." },
        { t: "p", text: "Work in this city is a ladder, and the ladder is the whole design. There are six of them, forty-one positions between them, and a player climbs one rank at a time or does not climb at all." },
        { t: "p", text: "The Job Centre sits in the Financial ward with a board outside it and a clock inside, and the clock is the only piece of civic decoration in the city that everybody can read." },
        { t: "p", text: "The building was the market office before it was the Job Centre, and the board outside it still carries the old market's iron frame. Nobody has ever proposed replacing the frame, and the ladders are pinned to it every morning." },
        { t: "p", text: "A shift here is a day. Not eight hours, not a rota: a day. The wage, the training and the job points arrive together when the day turns, whether the player was at the counter or asleep." },
        { t: "p", text: "That is the first thing a new arrival is told and the last thing they believe. It sounds like a clerical error and it is in fact the whole economy of the city in one sentence." },
        { t: "h", text: "The six ladders" },
        { t: "p", text: "The Army takes anyone with a body and pays little. It is the ladder a player climbs when they intend to fight for a living, because every rank pays in strength as well as cash and the top of it pays in both." },
        { t: "p", text: "The Grocer takes anyone at all and pays least. It is where the city puts people who need a job today, and it is the only ladder in the city with no interview that anybody has ever failed twice." },
        { t: "p", text: "The Casino is the shortest ladder and the strangest. Its ranks are won on nerve and its specials are the only ones in the city that pay in luck, which the compilers record without comment." },
        { t: "p", text: "The Medical ladder needs a head and rewards patience. Its ranks open the Hospital's back rooms, and its specials are the reason a badly hurt player will take a cut in pay to stay on it." },
        { t: "p", text: "Education is the ladder for people who intend to be useful. Its ranks are the only ones that pay in intelligence and endurance together, and half the city's teachers are on it because they cannot afford to leave." },
        { t: "p", text: "Law is the ladder nobody expects to enjoy. Its ranks pay in intelligence and its specials open doors at City Hall, and the archive notes that more players leave Law than any other ladder and more of them come back." },
        { t: "p", text: "Every ladder is climbed the same way: an interview, then a rank, then a promotion. Nobody is hired above the first rank and nobody is promoted for being liked." },
        { t: "plate", key: "ladders" },
        { t: "p", text: "The interview is three questions and it is not a formality. One wrong answer turns the applicant away until the next day, and the archive is full of people who were turned away four days running by the same question." },
        { t: "p", text: "The questions are not about the trade. They are about the applicant's head, their patience and their willingness to be told something twice, and the employers in this city have never pretended otherwise." },
        { t: "p", text: "A player holds one job at a time. The ladders are not a set of hobbies and the city has never allowed anyone to be a Private and a Sergeant on the same day, which is the rule that makes choosing a ladder the first real decision a new arrival makes." },
        { t: "p", text: "A player who quits a ladder starts again at the bottom of the next one, with their job points but without their rank. That single rule is the reason most players stay in a job they have stopped enjoying." },
        { t: "h", text: "Points, specials and the clock" },
        { t: "p", text: "Job points are the ladder's own currency. A shift earns them, a promotion needs them, and a special costs them. They are the only thing in the city that cannot be bought with cash." },
        { t: "p", text: "Every position carries a special, and a special is a small permanent advantage: a little more strength, a little less damage taken, a slightly better price on something. Three of them keep working after the player has left the job, which is why those three are the ones everybody saves for." },
        { t: "p", text: "A new hire starts with five job points and no seniority. Five points buys nothing at the first rank, which is deliberate: the first special is meant to be earned rather than spent." },
        { t: "p", text: "A player who wants to go up has to be seen to go up. Promotion is granted at the counter, by the employer, and the employer in this city has never once been in a hurry." },
        { t: "p", text: "The clock is the other rule. Four hundred days without a sign of the player and the job is gone, with the rank, the points and the specials still attached to the player but the position filled by somebody who was there." },
        { t: "plate", key: "clock" },
        { t: "p", text: "Nobody in the archive has ever lost a job to the four hundred days. Two people have come close, and both of them were in the Hospital at the time, which the Job Centre does not accept as an excuse." },
        { t: "p", text: "A wage in the Rift is never enough on its own, and every player learns that in the first week. The ladders pay for the training that crime pays for in a night, and the two incomes have been tangled together since the first ladder was pinned to the board." },
        { t: "p", text: "The Grocer's bottom rung is where most of the city starts. It pays almost nothing, it asks for nothing, and it exists so that a player with no record and no crew can be seen to be employed while they work out what they actually intend to do." },
        { t: "p", text: "Work also pays in the things the city does not put on a wage slip. A rank in the Medical ladder shortens a stay in the Hospital. A rank in Law gets a hearing moved. A rank in the Army gets a player taken seriously in the Fight Club." },
        { t: "p", text: "The Job Centre's own board lists every ladder and every position with its requirements, its wage and its special, and it lists them whether or not the player can meet them. This is considered encouraging." },
        { t: "p", text: "The compilers' view is that the ladders are the most honest institution in the city. A ladder does not care who a player's family is, which crew they run with or what they did last week; it cares whether they can do the job, and it says so on a board in the street." },
        { t: "p", text: "It is also, they note, the only place in the Rift where the city openly admits that it needs somebody to do the work. Everywhere else the city pretends the work does itself." },
      ]
    },
    {
      id: "markets", drawer: "Markets", title: "The Ticker and the Stall",
      blocks: [
        { t: "p", text: "The Rift has never had one market. It has had a market on Thursday for a hundred years and it has had four others for less time, and the four are the ones that made the city rich." },
        { t: "p", text: "A market in this city is a place where two prices meet. Everything else, the stalls and the tickers and the auction clock, is machinery for making that meeting happen before somebody changes their mind." },
        { t: "p", text: "The Bazaar is the oldest of the four and the easiest to explain. A player rents a stall, puts goods on it and sets a price; the city takes nothing and the stall either sells or it does not." },
        { t: "p", text: "A stall can be shut. A shut stall keeps its stock and stops taking customers, which is what a player does when the price is wrong and they would rather wait than lose the sale." },
        { t: "p", text: "The item market is the same idea without the stall. A player lists an item at a price, the list sits in the open where anyone can see it, and the sale happens at the listed price with no haggling and no favours." },
        { t: "p", text: "The Auction is where the city's impatience shows. A listing runs for a fixed time with a top bid shown against a clock, and the clock is the only part of the city that has never been known to run slow." },
        { t: "h", text: "The stalls and the clock" },
        { t: "p", text: "The Points Market is the odd one, because what is traded there is not a thing. Points are bought and sold for cash, and the price of a point moves with how badly the city wants to skip a queue." },
        { t: "p", text: "Points buy what cash cannot: a place in a better queue, a merit, an award, a thing on a shelf in the Points building that has no other route to it. That is why a point has a price at all." },
        { t: "p", text: "Big Al's sells weapons over a counter and buys them back at a price he sets, and he has never pretended the two prices are related. The gap is the shop, and the shop has been there since before the fire." },
        { t: "p", text: "The Pawn Shop is the same trade with a different manner. It buys what a player needs to be rid of and sells what somebody else needed to be rid of last month, and it is the only shop in the city that will take a thing off a player's hands at three in the morning." },
        { t: "p", text: "The Recycling Center buys what the city can use again and pays by weight, and it is the reason a player who has just been beaten in the street can still afford a meal." },
        { t: "p", text: "The Dump is not a market and it functions as one. Players throw things away, the pool fills with what they threw, and anybody with the energy to search it can come out with something better than they walked in with." },
        { t: "p", text: "The Museum trades in a currency of its own: plushies, flowers and antiques for points, at a rate it publishes on a board and changes when it feels like it. It is the only institution in the city that has ever been accused of both paying too much and paying too little in the same week." },
        { t: "p", text: "Every one of these places prints its prices in the open, and that is the whole of the city's market regulation. There is no inspector, no fixed price and no appeal. There is only the fact that everybody can see what everybody else is asking." },
        { t: "plate", key: "stall" },
        { t: "p", text: "A buyer and a seller almost never meet. The Bazaar's stalls, the item market's lists and the Auction's clock all stand between them, and each one takes its cut in a different way: a rent, a listing, a moment of somebody else's impatience." },
        { t: "p", text: "The Thursday market still runs, and it is the only one of the five that is not a screen. The carts come up from the south in the morning and go back down in the afternoon, and for six hours the Rift prices everything by argument." },
        { t: "h", text: "What the ticker does to a city" },
        { t: "p", text: "The Rift Exchange is the newest of the four and the one that changed the city's manners. It is a room with a board on the wall, a queue outside it and a ticker that runs while the city sleeps." },
        { t: "p", text: "What is traded there is a share of one of the city's own concerns: a shop, a crew's front, a company that owns a building. The price moves with what the city thinks the concern will earn, and what the city thinks is not always what the concern earns." },
        { t: "p", text: "A holding on the Exchange compounds, but it does not compound without limit. No holding in this city grows more than a fifth in a day, a ceiling the Exchange put in after a bad autumn and has kept ever since." },
        { t: "p", text: "The ceiling is unpopular and it is the reason the Exchange has survived. Without it, the first player to guess right would own the board, and a board with one owner is not a market." },
        { t: "p", text: "The Exchange also loses. There is a day, roughly one in seven, when the whole board goes the wrong way for no reason anybody can name afterwards, and the players who were certain on the Tuesday are the quietest on the Wednesday." },
        { t: "plate", key: "ticker" },
        { t: "p", text: "The paper prints the Exchange in its classifieds and the Bazaar's stalls beside it, and the two columns have taught the city more about money than the Mutual's hundred years of deposits ever did." },
        { t: "p", text: "The compilers' note on this drawer is short. The Rift did not become a trading city because it wanted to. It became one because it had a Thursday market, a paper that printed the prices, and a charter that let two people settle a debt without the street joining in." },
      ]
    },
    {
      id: "realestate", drawer: "Real Estate", title: "From Shack to Island",
      blocks: [
        { t: "p", text: "A house in the Rift is not a home first. It is a bill that arrives every day, and the city has built an entire ward on the fact that people will pay it." },
        { t: "p", text: "There are fourteen rungs on the property ladder and everybody starts on the bottom one. A Shack has no cost, no upkeep and no value, which is another way of saying it is not a house at all but the absence of one." },
        { t: "p", text: "The rungs run up from the Trailer to the Apartment, the Semi-Detached House, the Detached House, the Beach House, the Chalet, the Villa, the Penthouse, the Mansion, the Ranch, the Palace, the Castle and, at the top, the Private Island." },
        { t: "p", text: "Each rung costs more, holds more happiness and bills more every day. The happiness is the point of the ladder: a player who lives well trains better, works better and recovers faster than one who lives in a Shack." },
        { t: "plate", key: "ladder" },
        { t: "p", text: "The Estate Agents in the Residential ward holds the register. It sells at the asking price, it buys back at three quarters of it, and it has never once been persuaded to round in a player's favour." },
        { t: "h", text: "Upkeep, and the three-quarters rule" },
        { t: "p", text: "Upkeep is charged daily whether or not the player is in the city, in the Hospital or in the Jail. It is the only bill in the Rift that does not care where you are, and it is the reason a rich player can go broke sitting still." },
        { t: "plate", key: "bill" },
        { t: "p", text: "A player who cannot pay the upkeep does not lose the house on the first day. The city is patient and the Estate Agents is not, and the debt sits against the property until it is settled out of the sale." },
        { t: "p", text: "That is what the three quarters is really for. A player who sells in a hurry gets back three quarters of what they paid, less anything they owe, and the difference is the price of having lived somewhere better than a Shack for a while." },
        { t: "p", text: "Every rung has three versions: as bought, fully fitted out, and staffed. The fitted version costs more and holds more happiness; the staffed version costs more again and keeps the place running without the owner's attention." },
        { t: "p", text: "The staffed tier is the one that separates the city's rich from its comfortable. A staffed house does not merely hold happiness, it holds it while the owner is somewhere else, which is what a rich player is actually buying." },
        { t: "p", text: "Property can be rented as well as owned. A player with a house they are not using can let it, and a player who cannot yet afford a rung can live on one for a while, and the Estate Agents records both arrangements in the same register." },
        { t: "p", text: "Moving up the ladder is a sale as much as a purchase. The old rung goes back to the register at three quarters of what was paid for it, which means every promotion in this city is also a small, quiet loss that nobody mentions at the time." },
        { t: "p", text: "The register itself is public, which is the part of this drawer the compilers like best. Anybody can walk into the Estate Agents and read who holds which building, so a player's address is a fact about them that the whole city is allowed to know." },
        { t: "p", text: "Nobody in this city owns land. The charter put the streets in common and the register records a right to occupy a building, not the ground it stands on, which is a distinction the courts have defended more than once." },
        { t: "p", text: "The distinction has a practical edge. A building can be improved, sold, let and lost; the ground under it cannot, and no amount of money has ever changed that in the Rift." },
        { t: "p", text: "The Residential ward grew up around the ladder. The flats near the seam are the oldest and the cheapest, the houses on the ring road are the ones a player buys when they have stopped counting, and the estates beyond the ring road are the ones that appear on the register with a single name against them." },
        { t: "p", text: "The Private Island is not on the ring road or anywhere else. It is a purchase the Estate Agents describes as a property and the rest of the city describes as a rumour, and there are fewer than a handful of them in the archive." },
        { t: "p", text: "What a house does for a player is quiet and cumulative. It does not win a fight. It makes the training that wins the fight go further, and over a year that is the same thing." },
        { t: "p", text: "The compilers end this drawer with the observation that the property ladder is the most legible thing in the city. Anyone can read it, anyone can see where they stand on it, and almost everybody believes they will be one rung higher by this time next year." },
        { t: "p", text: "They are usually right, which is the only reason the Estate Agents has never had to advertise." },
      ]
    }
  ];

  function guard(s) {
    if (!s || typeof s !== "object") return s;
    if (!s.chronicleReadAt || typeof s.chronicleReadAt !== "object" || Array.isArray(s.chronicleReadAt)) s.chronicleReadAt = {};
    return s;
  }

  function article(id) {
    for (var i = 0; i < ARTICLES.length; i++) if (ARTICLES[i].id === id) return ARTICLES[i];
    return null;
  }

  function readAt(s, id) {
    if (!s || !s.chronicleReadAt || typeof s.chronicleReadAt !== "object") return 0;
    return s.chronicleReadAt[id] > 0 ? s.chronicleReadAt[id] : 0;
  }

  function isRead(s, id) { return readAt(s, id) > 0; }

  function read(s, id) {
    guard(s);
    var art = article(id);
    if (!art || !s) return null;
    var first = !(s.chronicleReadAt[art.id] > 0);
    var at = first ? RC.env.now() : s.chronicleReadAt[art.id];
    if (first) s.chronicleReadAt[art.id] = at;
    if (first && s.player) {
      if (!Array.isArray(s.player.awards)) s.player.awards = [];
      if (s.player.awards.indexOf("historian") < 0) s.player.awards.push("historian");
      if (RC.awards) RC.awards.raise(s, "readChronicle");
    }
    return { id: art.id, at: at, first: first };
  }

  function readCount(s) {
    var n = 0;
    for (var i = 0; i < ARTICLES.length; i++) if (isRead(s, ARTICLES[i].id)) n++;
    return n;
  }

  RC.save.onInit(function (s) {
    if (s) guard(s);
  });

  RC.actions.register("chronicleRead", function (s, body) {
    var id = body && (body.id != null ? body.id : body.chronicle);
    if (id == null || id === "") throw new util.Fail("Name a chronicle to read.");
    var out = read(s, id);
    if (!out) throw new util.Fail("There is no such chronicle.");
    return out;
  });

  RC.chronicle = {
    ARTICLES: ARTICLES,
    PLATES: PLATES,
    DRAWERS: DRAWERS,
    article: article,
    readAt: readAt,
    isRead: isRead,
    read: read,
    readCount: readCount,
    guard: guard
  };
})(typeof window !== "undefined" ? window : globalThis);
