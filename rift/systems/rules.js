/* M40 - systems/rules.js
 *
 * The city's rules: the eight offence blocks and their three punishment
 * grades, the eleven social sub-items, the five documents behind the other
 * tabs, and the one saved acceptance.
 *
 * Owns:  BLOCKS, SUBITEMS, DOCUMENTS, document, accepted, acceptedAt, accept
 *        and the "rulesAccept" action.
 * Needs: RC.util, RC.env, RC.actions.
 * Exposes: RC.rules.
 *
 * Torn publishes the Rules page and records an acceptance the same way. The
 * copy on this page is ours, written in Rift City's voice; no sentence of
 * Torn's prose is reused.
 *
 * Ours:
 *   - The acceptance lives on the save as s.rulesAcceptedAt, epoch
 *     milliseconds. A missing field is a player who has not accepted yet, so
 *     no save-version bump is needed.
 *   - Accepting twice keeps the first stamp.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var BLOCKS = [
    {
      id: "real-money",
      name: "REAL MONEY TRADING",
      punishment: "DELETION",
      glyph: "money",
      body: "City money stays in the city. Selling anything here for money or services outside it is a deletion, and so is buying city assets with money from another game or from a betting site. No warning is given on the first offence. A buyer loses what was bought and sits out a long ban. A seller is gone for good, with no way back."
    },
    {
      id: "account-trading",
      name: "ACCOUNT TRADING",
      punishment: "DELETION",
      glyph: "account",
      body: "The person who registered an account owns it for as long as it exists. Selling it, giving it away, or trading it for anything is a deletion on the first offence. The original registrant can take the account back through recovery at any time, so a bought account never belongs to its buyer. Every account in the chain is closed with it."
    },
    {
      id: "bug-exploit",
      name: "BUG / EXPLOIT ABUSE",
      punishment: "GAME BAN",
      glyph: "bug",
      body: "Every part of the city is tested before it opens and bugs still get through. Each action here is stamped and kept, often for years, so a bug that pays out is easy to find afterwards. Do not share a bug with anyone. Report it to the developers at once and say exactly what you did. Keep using it, or pass it on, and the account is deleted."
    },
    {
      id: "multiple-accounts",
      name: "MULTIPLE ACCOUNTS",
      punishment: "GAME BAN",
      glyph: "multiple",
      body: "One player, one account. Do not register a second one for any reason. A second account is a ban on the first offence, and a deletion where it was used to hide gains or to feed the first account. Everything the second account earned is removed."
    },
    {
      id: "account-sharing",
      name: "ACCOUNT SHARING",
      punishment: "GAME BAN",
      glyph: "sharing",
      body: "One account, one operator. Never give your sign-in to anyone, and never let anyone take a turn at your account, however short the turn. Benefits gained while someone else was at the keys are removed, and bans start at seven days."
    },
    {
      id: "abetting",
      name: "ABETTING",
      punishment: "GAME BAN",
      glyph: "abetting",
      body: "Helping a rule breaker is the same offence as breaking the rule. That covers moving assets through a middle account to hide where they came from, covering for someone who broke a rule, and doing a step of someone else's scheme for them."
    },
    {
      id: "scripting",
      name: "SCRIPTING ABUSE",
      punishment: "GAME BAN",
      glyph: "scripting",
      body: "Software may read the city only through the public API, or from a page you have loaded and are watching. It may not fetch pages you are not looking at, work around a challenge, or lift data out of a background tab to send elsewhere or to raise an alarm. Anything that acts without you starting it is prohibited and is traced. Releasing a tool that hides what it does is a ban as well."
    },
    {
      id: "social",
      name: "SOCIAL VIOLATIONS",
      punishment: "AREA BAN",
      glyph: "social",
      body: "This covers everything a player writes or uploads anywhere in the city: the forums, private letters, chat, profiles, event entries, signatures, newspaper adverts and player names. Content that breaks a rule is edited or removed. The punishment runs from a word in private, to an official warning, to a ban from the place it was posted in, and the worst cases are deleted outright."
    }
  ];

  var SUBITEMS = [
    {
      id: "discrimination",
      name: "Discrimination",
      body: "Hate speech, and slurs or insults aimed at someone's origin, religion, gender identity, sexuality, disability or sex. Images, flags or symbols that back discrimination, real-world terrorism or Nazism count the same."
    },
    {
      id: "harassment",
      name: "Harassment",
      body: "Using someone's real details or appearance, or their family's or friends', to upset them. Real-world threats count, and so does abuse repeated after the block and ignore tools have failed to stop it."
    },
    {
      id: "extreme-flaming",
      name: "Extreme Flaming",
      body: "Foul language or name-calling at a level the person on the other end takes as an attack, especially insults that carry a real-world meaning."
    },
    {
      id: "obscene-content",
      name: "Obscene Content",
      body: "Pornographic, sexually explicit or graphically violent material, in text or in images, and anything written to slip past the filters."
    },
    {
      id: "compromising-security",
      name: "Compromising Security",
      body: "Asking anyone for their sign-in, phishing, scraping private details, or handing your own account details to someone else."
    },
    {
      id: "ignoring-staff-warnings",
      name: "Ignoring Staff Warnings",
      body: "Carrying on with something a staff member has told you to stop, on any channel, even where these rules do not name it."
    },
    {
      id: "impersonation",
      name: "Impersonation",
      body: "Passing yourself off as another player, or as someone with authority over the city."
    },
    {
      id: "enticement",
      name: "Enticement",
      body: "Talking someone into breaking a rule, or using another player to do what your own account is barred from."
    },
    {
      id: "flooding-spamming",
      name: "Flooding / Spamming",
      body: "Filling the forums, chat, a mailbox or an event with the same text, with junk, or with something nobody can read."
    },
    {
      id: "advertising",
      name: "Advertising",
      body: "Pushing products, games, sites or services that have nothing to do with the city. City advertising is posted by the person who provides the thing, in the right board, and forum karma is never bought or sold."
    },
    {
      id: "language",
      name: "Language",
      body: "Posting in the forums or in chat in any language but English."
    }
  ];

  var DOCUMENTS = [
    {
      id: "privacy",
      tab: "Privacy policy",
      heading: "Privacy policy",
      paragraphs: [
        "What the city keeps about you, why it keeps it, and who can read it.",
        "The text is not written yet. Until it is, treat anything you type here as kept by the city."
      ]
    },
    {
      id: "terms",
      tab: "Terms of use",
      heading: "Terms of use",
      paragraphs: [
        "The terms you agree to by playing here, and what the city promises in return.",
        "The text is not written yet. The rules tab is the part that is enforced today."
      ]
    },
    {
      id: "acceptable",
      tab: "Acceptable use",
      heading: "Acceptable use",
      paragraphs: [
        "What software and tools may do with the city, and what they may not.",
        "The text is not written yet. The scripting rule above is the part that is enforced today."
      ]
    },
    {
      id: "supply",
      tab: "Terms of supply",
      heading: "Terms of supply",
      paragraphs: [
        "What the city sells, what a purchase covers, and what it does not cover.",
        "The text is not written yet."
      ]
    },
    {
      id: "odds",
      tab: "Odds disclosure",
      heading: "Odds disclosure",
      paragraphs: [
        "The odds behind anything the city runs by chance, and how they are set.",
        "The text is not written yet."
      ]
    }
  ];

  function document(id) {
    for (var i = 0; i < DOCUMENTS.length; i++) {
      if (DOCUMENTS[i].id === id || DOCUMENTS[i].tab === id) return DOCUMENTS[i];
    }
    return null;
  }

  function acceptedAt(s) {
    return (s && Number(s.rulesAcceptedAt)) || 0;
  }

  function accepted(s) {
    return acceptedAt(s) > 0;
  }

  function accept(s) {
    if (!s) throw new util.Fail("There is no save to accept the rules on.");
    if (!s.rulesAcceptedAt) s.rulesAcceptedAt = RC.env.now();
    return { acceptedAt: s.rulesAcceptedAt };
  }

  RC.actions.register("rulesAccept", function (s) {
    return accept(s);
  });

  RC.rules = {
    BLOCKS: BLOCKS,
    SUBITEMS: SUBITEMS,
    DOCUMENTS: DOCUMENTS,
    document: document,
    accepted: accepted,
    acceptedAt: acceptedAt,
    accept: accept
  };
})(typeof window !== "undefined" ? window : globalThis);
