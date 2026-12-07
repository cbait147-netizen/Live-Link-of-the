/* Rift City Mutual: current account, transfers with a 3% fee, borrowing that
   is serviced weekly, and four fixed-term plans that lock money away for a
   set number of weeks and pay a fixed profit at maturity. The numbers are
   asserted against the shim's own maths, not against a snapshot, so a rate
   change shows up here. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const WEEK = 7 * 24 * 3600000;
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 1);

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const doc = w.document;
const st = () => w.__rift.state;
const bank = () => st().bank;
const cash = () => st().player.cash;

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(400);

  // The bank is a tab in the side slider now: no floating button anywhere.
  ok("there is no floating bank button", !doc.getElementById("rift-bank-open"));

  // start a character
  const input = doc.querySelector("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);
  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);
  ok("the side slider offers a Bank tab", !!navItem("Bank"));

  // ---------------------------------------------------------------- account
  ok("every save opens a bank account", !!bank() && /^RC-\d{4}-\d{4}$/.test(bank().accountNo), bank() && bank().accountNo);
  ok("the account starts empty", bank().balance === 0, money(bank().balance));
  ok("you start with a middling credit score", bank().score === 620, String(bank().score));

  await act("grantCash");
  const cashBefore = cash();
  let r = await act("bankDeposit", { amount: 50000 });
  ok("a deposit moves cash into the bank", !r.error && bank().balance === 50000 && cash() === cashBefore - 50000,
    r.error || money(bank().balance));
  r = await act("bankWithdraw", { amount: 20000 });
  ok("a withdrawal moves it back", !r.error && bank().balance === 30000 && cash() === cashBefore - 30000, r.error);
  r = await act("bankWithdraw", { amount: 999999 });
  ok("you cannot overdraw the current account", !!r.error, r.error);
  r = await act("bankDeposit", { amount: 0 });
  ok("zero is not an amount", !!r.error, r.error);
  r = await act("bankDeposit", { amount: cash() + 1 });
  ok("you cannot deposit cash you do not have", !!r.error, r.error);

  // The desk trades the wallet only, so the bank is shut while it runs: money
  // moves between wallet and account only once the bot is switched off.
  w.__rift.exchange.bot();                       // the exchange state exists now
  w.__rift.state.exchange.bot.on = true;
  r = await act("bankDeposit", { amount: 100 });
  ok("a deposit is refused while the auto-desk is trading",
    !!r.error && /auto-desk/i.test(r.error), r.error);
  r = await act("bankWithdraw", { amount: 100 });
  ok("a withdrawal is refused while the auto-desk is trading",
    !!r.error && /auto-desk/i.test(r.error), r.error);
  for (const [what, call] of [
    ["a transfer", () => act("bankTransfer", { to: "Nobody Atall", amount: 100 })],
    ["a new loan", () => act("bankTakeLoan", { amount: 5000, weeks: 4 })],
    ["a term plan", () => act("bankInvest", { plan: "term", amount: 5000 })]
  ]) {
    const g = await call();
    ok(what + " is refused while the auto-desk is trading",
      !!g.error && /auto-desk/i.test(g.error), g.error);
  }
  w.__rift.state.exchange.bot.on = false;
  const gateCash = cash(), gateBank = bank().balance;
  r = await act("bankDeposit", { amount: 100 });
  ok("switching the desk off reopens the bank",
    !r.error && cash() === gateCash - 100 && bank().balance === gateBank + 100,
    r.error || money(bank().balance - gateBank));

  ok("there is no savings account any more", bank().savings === undefined && !w.__rift.state.bank.savings,
    JSON.stringify(Object.keys(bank()).filter((k) => /sav/i.test(k))));
  ok("the savings actions are gone",
    !!(await act("bankSave", { amount: 100 })).error && !!(await act("bankUnsave", { amount: 100 })).error);

  // ------------------------------------------------------- daily interest
  const daily = w.__rift.bank.accountDaily;
  const accBefore = bank().balance;
  bank().lastAccrual = Date.now() - 24 * 3600000;
  await act("refresh");
  ok("the bank pays its daily rate on the money in it", near(bank().balance, accBefore * (1 + daily), 3),
    money(accBefore) + " -> " + money(bank().balance) + " at " + (daily * 100).toFixed(2) + "%/day");
  const accAfter = bank().balance;
  bank().lastAccrual = Date.now() - 7 * 24 * 3600000;
  await act("refresh");
  ok("the daily interest compounds", near(bank().balance, accAfter * Math.pow(1 + daily, 7), 5),
    money(accAfter) + " -> " + money(bank().balance));
  ok("the current account pays less per week than every fixed term",
    w.__rift.bank.plans.every((p) => p.weekly > daily * 7),
    (daily * 7 * 100).toFixed(2) + "%/wk vs cheapest term " +
      (Math.min.apply(null, w.__rift.bank.plans.map((p) => p.weekly)) * 100).toFixed(2) + "%/wk");
  const idle = bank().balance;
  await act("refresh");
  ok("a moment later nothing has been added", near(bank().balance, idle, 1), money(bank().balance));

  // --------------------------------------------------------------- transfers
  const people = w.__rift.state.rivals.map((v) => v.name);
  const recipient = people[0];
  r = await act("bankTransfer", { to: recipient, amount: 10000 });
  ok("a transfer charges the sender 3%", !r.error && r.result.amount === 10000 && r.result.fee === 300, r.error || money(r.result.fee));
  ok("the fee goes on top, the recipient gets the full amount", r.result && r.result.fee === Math.round(10000 * 0.03));
  const afterTransfer = bank().balance;
  r = await act("bankTransfer", { to: recipient.toUpperCase(), amount: 100 });
  ok("the fee has a $25 floor", !r.error && r.result.fee === 25, r.error || money(r.result && r.result.fee));
  ok("names match regardless of case", !r.error);
  r = await act("bankTransfer", { to: "Nobody Atall", amount: 1000 });
  ok("you cannot send money to a stranger", !!r.error, r.error);
  r = await act("bankTransfer", { to: st().player.name, amount: 1000 });
  ok("you cannot send money to yourself", !!r.error, r.error);
  r = await act("bankTransfer", { to: recipient, amount: bank().balance });
  ok("the fee cannot be paid out of the amount", !!r.error, r.error);
  ok("transfers leave a ledger entry", bank().tx.some((t) => /Transfer to/.test(t.text)), bank().tx.length + " entries");
  ok("a recent recipient is remembered", bank().contacts.indexOf(recipient) === 0, bank().contacts[0]);

  // ------------------------------------------------------------------ loans
  const balBeforeLoan = bank().balance;
  const limitBeforeLoan = w.__rift.bank.limit();
  r = await act("bankTakeLoan", { amount: 60000, weeks: 12 });
  ok("you can borrow against your credit score", !r.error && bank().loans.length === 1, r.error);
  const loan = bank().loans[0];
  ok("the loan is paid into the account", near(bank().balance, balBeforeLoan + 60000, 1),
    money(balBeforeLoan) + " -> " + money(bank().balance));
  ok("the instalment covers principal and interest", loan.payment * loan.weeks > loan.principal,
    money(loan.payment * loan.weeks) + " vs " + money(loan.principal));
  ok("a bad term is refused", !!(await act("bankTakeLoan", { amount: 5000, weeks: 9 })).error);
  ok("a loan below the minimum is refused", !!(await act("bankTakeLoan", { amount: 10, weeks: 4 })).error);
  ok("taking a loan costs a few credit points", bank().score === 615, String(bank().score));
  ok("the credit score sets the size of the loan you can get", w.__rift.bank.limit() < 60000 * 1000,
    money(w.__rift.bank.limit()) + " still available");
  ok("a loan costs more a week than the current account pays",
    w.__rift.bank.rate() > daily * 7,
    (w.__rift.bank.rate() * 100).toFixed(2) + "%/wk borrowed vs " + (daily * 7 * 100).toFixed(2) + "%/wk earned");
  ok("borrowing does not raise your own credit limit",
    w.__rift.bank.limit() <= limitBeforeLoan,
    money(limitBeforeLoan) + " -> " + money(w.__rift.bank.limit()));

  // one instalment, direct debit
  const beforeBank = bank().balance, beforeCash = cash(), beforeBal = loan.balance;
  loan.nextDue = Date.now() - 1000;
  await act("refresh");
  const interest = Math.round(beforeBal * (1 + loan.rate) * 100) / 100 - beforeBal;
  const paid = beforeBal - loan.balance;
  ok("an instalment is direct-debited when due",
    loan.balance === Math.round(beforeBal * (1 + loan.rate) * 100) / 100 - Math.round(loan.payment),
    "balance " + money(beforeBal) + " -> " + money(loan.balance));
  ok("the week's interest is charged before the instalment",
    interest > 0 && paid < Math.round(loan.payment),
    "paid " + money(paid) + " of a " + money(loan.payment) + " instalment, " + money(interest) + " of it interest");
  ok("the debit comes from the bank account first",
    bank().balance + cash() === beforeBank + beforeCash - Math.round(loan.payment),
    money(bank().balance + cash()));

  // While the auto-desk trades, an instalment never reaches into the wallet:
  // the account pays it or it waits, with no penalty and no arrears.
  await act("stockBot", { on: 1 });
  st().player.cash = 5000;
  bank().balance = 0;
  const heldFrom = loan.balance, heldCash = cash(), heldScore = bank().score;
  loan.nextDue = Date.now() - 1000;
  await act("refresh");
  ok("an instalment with only wallet cash behind it is not taken while the auto-desk trades",
    cash() === heldCash && loan.balance === heldFrom,
    money(heldCash) + " cash, balance " + money(heldFrom) + " -> " + money(loan.balance));
  ok("a held instalment is not a missed one",
    !loan.missed && bank().score === heldScore && !w.__rift.bank.arrears(),
    "missed " + (loan.missed || 0) + ", score " + bank().score);
  ok("the held instalment is marked on the loan", !!loan.heldAt);
  bank().balance = Math.round(loan.payment * 2);
  const cashPaid = cash(), bankFrom = bank().balance;
  loan.nextDue = Date.now() - 1000;
  await act("refresh");
  ok("the account pays it once it can, and the wallet is still untouched",
    cash() === cashPaid && bank().balance < bankFrom && loan.balance < heldFrom && !loan.heldAt,
    money(cashPaid) + " cash, " + money(bankFrom) + " -> " + money(bank().balance));
  await act("stockBot", { on: 0 });
  bank().balance = 0;
  st().player.cash = Math.round(loan.payment * 3);
  loan.nextDue = Date.now() - 1000;
  const pocketBefore = cash();
  await act("refresh");
  ok("with the desk off the instalment still comes out of the wallet",
    cash() < pocketBefore && !loan.missed,
    money(pocketBefore) + " -> " + money(cash()));

  // a missed instalment
  st().player.cash = 0;
  bank().balance = 0;
  const missedFrom = loan.balance;
  const scoreBefore = bank().score;
  loan.nextDue = Date.now() - 1000;
  await act("refresh");
  ok("a missed instalment adds 3% to the balance",
    loan.balance === Math.round(Math.round(missedFrom * (1 + loan.rate) * 100) / 100 * 1.03),
    money(missedFrom) + " -> " + money(loan.balance));
  ok("a missed instalment costs 35 credit points", bank().score <= scoreBefore - 35, scoreBefore + " -> " + bank().score);
  ok("a miss puts the loan in arrears", loan.missed === 1, String(loan.missed));
  ok("arrears block new borrowing", !!(await act("bankTakeLoan", { amount: 5000, weeks: 4 })).error);
  ok("arrears block new investments", !!(await act("bankInvest", { plan: "bond4", amount: 5000 })).error);

  // arrears recovery takes money from the bank's own accounts
  await act("grantCash");
  const poolBefore = cash();
  loan.nextDue = Date.now() - 1000;
  await act("refresh");
  ok("the bank offsets arrears against your money", cash() < poolBefore,
    money(poolBefore) + " -> " + money(cash()));

  // clear it in one go
  await act("grantCash");
  const owed = loan.balance, scoreBeforePayoff = bank().score;
  r = await act("bankRepayLoan", { loanId: loan.id, amount: owed });
  ok("a loan can be paid off in full", !r.error && bank().loans.length === 0, r.error);
  ok("paying it off adds credit points", bank().score === scoreBeforePayoff + 10,
    scoreBeforePayoff + " -> " + bank().score);
  r = await act("bankRepayLoan", { loanId: "ln_nothing", amount: 100 });
  ok("an unknown loan cannot be repaid", !!r.error, r.error);

  // ------------------------------------------------- deposit all / withdraw all
  await act("grantCash");
  const onHand = cash(), balBeforeAll = bank().balance;
  r = await act("bankDeposit", { all: 1 });
  ok("deposit all sweeps the whole pocket", !r.error && cash() === 0 && near(bank().balance, balBeforeAll + onHand, 1),
    money(onHand) + " -> " + money(bank().balance));
  ok("the ledger records it as everything", bank().tx[0].text === "Deposit all", bank().tx[0].text);
  r = await act("bankDeposit", { all: 1 });
  ok("deposit all with empty pockets says so", !!r.error && /no cash/.test(r.error), r.error);
  r = await act("bankWithdraw", { all: 1 });
  ok("withdraw all empties the account", !r.error && near(cash(), onHand, 1) && bank().balance < 1,
    money(cash()) + " on hand, " + money(bank().balance) + " left");
  ok("the withdrawal is in the ledger too", bank().tx[0].text === "Withdraw all", bank().tx[0].text);
  r = await act("bankWithdraw", { all: 1 });
  ok("withdraw all on an empty account is refused", !!r.error, r.error);

  // ------------------------------------------------------------ investments
  bank().score = 620;
  await act("grantCash");
  await act("bankDeposit", { amount: 500000 });
  const balBeforeInvest = bank().balance;

  const planList = w.__rift.bank.plans;
  ok("the bank offers exactly four plans", planList.length === 4, planList.map((p) => p.id).join(", "));
  ok("every plan locks the money for a term", planList.every((p) => p.lock > 0),
    planList.map((p) => p.lock + "w").join(" · "));
  ok("there are no priced funds left", !planList.some((p) => /index|gilt|fund/i.test(p.id + " " + p.name)),
    planList.map((p) => p.name).join(", "));

  r = await act("bankInvest", { plan: "term", amount: 100000 });
  ok("a term deposit is taken from the account", !r.error && bank().balance === balBeforeInvest - 100000, r.error);
  const term = bank().positions[0];
  ok("a term deposit is locked for four weeks", term.maturesAt - term.openedAt === 4 * WEEK,
    Math.round((term.maturesAt - term.openedAt) / WEEK) + " weeks");
  ok("the holding is worth its principal on day one", w.__rift.bank.value(term) === 100000,
    money(w.__rift.bank.value(term)));
  ok("the payout is fixed the day you lock it in", r.result.payout === Math.round(100000 * Math.pow(1.007, 4)),
    money(r.result.payout));
  const early = await act("bankDivest", { positionId: term.id });
  ok("breaking the term early costs 2% and the interest", early.result && early.result.payout === 98000,
    money(early.result && early.result.payout));

  r = await act("bankInvest", { plan: "term", amount: 100000 });
  const term2 = bank().positions.find((p) => p.plan === "term");
  const expected = Math.round(100000 * Math.pow(1.007, 4));
  term2.openedAt = Date.now() - 4 * WEEK;
  term2.maturesAt = Date.now() - 1;
  const beforeMature = bank().balance;
  await act("refresh");
  ok("a matured deposit pays into the current account on its own",
    near(bank().balance, beforeMature + expected, 1),
    money(beforeMature) + " -> " + money(bank().balance) + " (expected +" + money(expected) + ")");
  ok("the holding is gone once it has paid", bank().positions.length === 0,
    bank().positions.length + " left open");
  ok("the ledger records the maturity", bank().tx.some((t) => /matured/i.test(t.text)), bank().tx[0] && bank().tx[0].text);

  ok("the old rates are back on the plans",
    planList.map((p) => p.weekly).join(",") === "0.0045,0.007,0.0095,0.012",
    planList.map((p) => (p.weekly * 100).toFixed(2) + "%/wk").join(" · "));
  ok("plans carry no daily rate", planList.every((p) => p.daily === undefined));
  const ladder = planList.slice().sort((a, b) => a.lock - b.lock);
  ok("a longer lock pays a better rate", ladder.every((p, i) => i === 0 || p.weekly > ladder[i - 1].weekly),
    ladder.map((p) => p.lock + "w " + (p.weekly * 100).toFixed(2) + "%").join(" · "));
  ok("a longer lock earns more", ladder.every((p, i) => i === 0 ||
    Math.pow(1 + p.weekly, p.lock) > Math.pow(1 + ladder[i - 1].weekly, ladder[i - 1].lock)),
    ladder.map((p) => p.lock + "w +" + money(10000 * Math.pow(1 + p.weekly, p.lock) - 10000)).join(" · "));

  r = await act("bankInvest", { plan: "bond4", amount: 500 });
  ok("investments have a $1,000 minimum", !!r.error, r.error);
  r = await act("bankInvest", { plan: "nonsense", amount: 5000 });
  ok("an unknown plan is refused", !!r.error, r.error);

  // a save from the fund days is closed out at market value
  bank().positions.push({ id: "pos_legacy", plan: "gilt", principal: 10000, units: 100, openedAt: Date.now() });
  bank().market = { gilt: 99, index: 100 };
  bank().schema = 2;
  const beforeLegacy = bank().balance;
  await act("refresh");
  ok("an old fund holding is closed into the account", near(bank().balance, beforeLegacy + 9900, 1),
    money(beforeLegacy) + " -> " + money(bank().balance));
  ok("the old fund holding is dropped", !bank().positions.some((p) => p.id === "pos_legacy"), bank().positions.length + " open");
  ok("the old market is gone", !bank().market);

  // a save from the savings-account days
  bank().savings = 5000;
  bank().schema = 3;
  const beforeParked = bank().balance;
  await act("refresh");
  ok("an old savings balance moves into the account", near(bank().balance, beforeParked + 5000, 1),
    money(beforeParked) + " -> " + money(bank().balance));
  ok("the savings field is gone for good", bank().savings === undefined);

  // ------------------------------------------------------------------- UI
  await wait(100);
  ok("the side slider offers a Bank tab", !!navItem("Bank"));
  navItem("Bank").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(400);
  const panel = doc.querySelector("#rift-bank-page #rift-bank");
  ok("the bank page lives in the Bank tab", !!panel, panel ? panel.parentNode.id : "missing");
  ok("it has six tabs, with the exchange and its history beside the plans",
    doc.querySelectorAll("#rift-bank-tabs [data-tab]").length === 6 &&
    !!doc.querySelector('#rift-bank-tabs [data-tab="exchange"]') &&
    !!doc.querySelector('#rift-bank-tabs [data-tab="history"]'),
    doc.querySelectorAll("#rift-bank-tabs [data-tab]").length + " tabs");
  ok("the summary shows the balance and what is owed", /In the bank/.test(doc.querySelector("#rift-bank-sum").textContent) &&
    /Owed/.test(doc.querySelector("#rift-bank-sum").textContent),
    doc.querySelector("#rift-bank-sum").textContent.replace(/\s+/g, " ").slice(0, 90));

  // deposit through the bank page
  const depInput = doc.querySelector('#rift-bank-list [data-field="deposit"]');
  ok("the account tab offers a deposit box", !!depInput);
  if (depInput) {
    const moneyBefore = bank().balance, onHand = cash();
    setValue.call(depInput, "1000");
    depInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    const btn = Array.from(doc.querySelectorAll('#rift-bank-list button')).find((b) => b.textContent === "Deposit");
    if (btn) btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(300);
    ok("depositing through the bank page works", near(bank().balance, moneyBefore + 1000, 1) && cash() === onHand - 1000,
      money(moneyBefore) + " -> " + money(bank().balance));
  }

  // deposit all / withdraw all in the drawer
  const allBtns = Array.from(doc.querySelectorAll('#rift-bank-list button')).map((b) => b.textContent.trim());
  ok("the bank page offers deposit all and withdraw all",
    allBtns.some((t) => /^Deposit all/.test(t)) && allBtns.some((t) => /^Withdraw all/.test(t)),
    allBtns.filter((t) => /all/.test(t)).join(" | "));
  const depositAll = Array.from(doc.querySelectorAll('#rift-bank-list button')).find((b) => /^Deposit all/.test(b.textContent));
  if (depositAll) {
    depositAll.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(300);
    ok("clicking deposit all empties your pocket", cash() < 1 && bank().balance > 0,
      money(cash()) + " on hand, " + money(bank().balance) + " banked");
  }

  // the transfer tab explains the fee
  const xferTab = doc.querySelector('#rift-bank-tabs [data-tab="transfer"]');
  if (xferTab) { xferTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(80); }
  ok("the transfer tab states the 3% fee", /3%/.test(doc.querySelector("#rift-bank-list").textContent),
    (doc.querySelector("#rift-bank-list").textContent.match(/3%[^.]*\./) || [""])[0].slice(0, 60));

  const loansTab = doc.querySelector('#rift-bank-tabs [data-tab="loans"]');
  if (loansTab) { loansTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(80); }
  ok("the loans tab shows your credit score", /Credit score/.test(doc.querySelector("#rift-bank-sum").textContent + doc.querySelector("#rift-bank-list").textContent));

  // a locked deposit, so the invest tab has a holding to show
  await act("bankInvest", { plan: "bond16", amount: 20000 });
  const investTab = doc.querySelector('#rift-bank-tabs [data-tab="invest"]');
  if (investTab) { investTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(80); }
  const investText = doc.querySelector("#rift-bank-list").textContent;
  const plans = w.__rift.bank.plans;
  ok("the invest tab lists the four plans", plans.every((p) => investText.indexOf(p.name) !== -1),
    plans.map((p) => p.name).join(" · "));
  ok("no plan is an Instant Saver or a fund any more",
    !/Instant Saver|Index Fund|Gilt Fund/.test(investText),
    (investText.match(/Instant Saver|Index Fund|Gilt Fund/g) || []).join(", "));

  // profit beside every plan
  const forecast = (plan) => Math.round(10000 * Math.pow(1 + plan.weekly, plan.lock) - 10000);
  const cash0 = (n) => "$" + n.toLocaleString("en-US");
  ok("every plan quotes its profit", (investText.match(/Profit on \$10,000/g) || []).length === 4,
    (investText.match(/Profit on \$10,000/g) || []).length + " forecasts");
  plans.forEach((plan) => {
    const gain = forecast(plan);
    ok(plan.name + " quotes +" + cash0(gain), investText.indexOf("+" + cash0(gain)) !== -1,
      "expected +" + cash0(gain));
  });
  ok("every plan says its profit is guaranteed", (investText.match(/guaranteed/g) || []).length === 4,
    (investText.match(/guaranteed/g) || []).length + " guarantees");
  ok("every plan states the lock it imposes", plans.every((p) => investText.indexOf(p.lock + "-week lock") !== -1),
    plans.map((p) => p.lock + "w").join(" · "));
  ok("every plan quotes its weekly rate", plans.every((p) =>
    investText.indexOf((p.weekly * 100).toFixed(2) + "% a week") !== -1),
    plans.map((p) => (p.weekly * 100).toFixed(2) + "%/wk").join(" · "));

  // typing an amount reprices that plan's expected profit, live
  const bondRow = Array.from(doc.querySelectorAll("#rift-bank-list .row"))
    .find((row) => row.querySelector('[data-act="bankInvest"][data-plan="bond4"]'));
  const amountBox = bondRow.querySelector('[data-field="amount"]');
  const forecastBox = bondRow.querySelector("[data-forecast]");
  const typedGain = Math.round(50000 * Math.pow(1.0045, 2) - 50000);
  ok("an empty box shows the $10,000 example", /Profit on \$10,000/.test(forecastBox.textContent),
    forecastBox.textContent.replace(/\s+/g, " ").slice(0, 60));
  amountBox.value = "50000";
  amountBox.dispatchEvent(new w.Event("input", { bubbles: true }));
  ok("typing an amount changes the expected profit", forecastBox.textContent.indexOf("+" + cash0(typedGain)) !== -1,
    forecastBox.textContent.replace(/\s+/g, " ").slice(0, 90));
  ok("the typed amount is named in the profit line", /\$50,000/.test(forecastBox.textContent),
    forecastBox.textContent.replace(/\s+/g, " ").slice(0, 60));
  const otherBox = Array.from(doc.querySelectorAll("#rift-bank-list [data-forecast]"))
    .find((b) => b !== forecastBox);
  ok("the other plans keep their own figure", /Profit on \$10,000/.test(otherBox.textContent),
    otherBox.textContent.replace(/\s+/g, " ").slice(0, 50));
  amountBox.value = "";
  amountBox.dispatchEvent(new w.Event("input", { bubbles: true }));
  ok("clearing the box brings the example back", /Profit on \$10,000/.test(forecastBox.textContent),
    forecastBox.textContent.replace(/\s+/g, " ").slice(0, 50));
  amountBox.value = "500";
  amountBox.dispatchEvent(new w.Event("input", { bubbles: true }));
  ok("an amount under the minimum says so", /minimum is \$1,000/.test(forecastBox.textContent),
    forecastBox.textContent.replace(/\s+/g, " ").slice(0, 60));
  amountBox.value = "";

  // the holding shows the lock, the timer and the way out
  ok("a locked holding counts down to maturity", !!doc.querySelector('#rift-bank-list [data-countdown]'),
    (doc.querySelector('#rift-bank-list [data-countdown]') || {}).textContent);
  ok("a locked holding names its profit", /pays <|pays/.test(investText) || /\+\$\d/.test(investText),
    investText.replace(/\s+/g, " ").slice(0, 80));
  const breakBtn = Array.from(doc.querySelectorAll("#rift-bank-list button")).find((b) => /^Break early/.test(b.textContent));
  ok("a locked holding can only be broken, not sold", !!breakBtn && !/Sell ·/.test(investText),
    breakBtn && breakBtn.textContent.trim());

  // the account tab: current account only
  doc.querySelector('#rift-bank-tabs [data-tab="account"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(80);
  const saverText = doc.querySelector("#rift-bank-list").textContent;
  ok("the account tab carries the deposit and withdraw controls",
    !!doc.querySelector('#rift-bank-list [data-act="bankDeposit"]') && !!doc.querySelector('#rift-bank-list [data-act="bankWithdraw"]'));

  // The desk trades the wallet, so the account controls read as shut while it
  // runs: every deposit and withdraw button is disabled and a small line says
  // why, instead of the click failing at the desk afterwards. The account tab
  // is reopened for each read, because that is when it is drawn.
  const acctBtns = () => Array.from(doc.querySelectorAll(
    '#rift-bank-list [data-act="bankDeposit"], #rift-bank-list [data-act="bankWithdraw"]'));
  const label = (btn) => (btn.textContent || "").trim() + (btn.disabled ? " [shut]" : "");
  const plain = (a) => acctBtns().filter((btn) => btn.getAttribute("data-act") === a && btn.getAttribute("data-all") !== "1");
  const showAccount = async () => {
    const inv = doc.querySelector('#rift-bank-tabs [data-tab="invest"]');
    if (inv) { inv.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(120); }
    doc.querySelector('#rift-bank-tabs [data-tab="account"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(220);
  };
  ok("the deposit and withdraw buttons are live while the auto-desk is off",
    plain("bankDeposit").length === 1 && plain("bankWithdraw").length === 1 &&
      plain("bankDeposit").concat(plain("bankWithdraw")).every((btn) => !btn.disabled),
    acctBtns().map(label).join(" \u00b7 "));
  ok("no lock line while the desk is off", !doc.querySelector("#rift-bank-list .rift-lock"));
  await act("stockBot", { on: 1 });
  await showAccount();
  ok("every deposit and withdraw button is disabled while the auto-desk trades",
    acctBtns().length === 4 && acctBtns().every((btn) => btn.disabled), acctBtns().map(label).join(" \u00b7 "));
  const lockLine = doc.querySelector("#rift-bank-list .rift-lock");
  ok("a small line above the controls says to switch the desk off first",
    !!lockLine && /switch it off first/i.test(lockLine.textContent), lockLine && lockLine.textContent.trim());
  await act("stockBot", { on: 0 });
  await showAccount();
  ok("the controls come back when the desk is switched off",
    plain("bankDeposit").concat(plain("bankWithdraw")).every((btn) => !btn.disabled) &&
      !doc.querySelector("#rift-bank-list .rift-lock"), acctBtns().map(label).join(" \u00b7 "));

  // The whole page is shut, not just the account tab: a transfer, a loan, a
  // repayment and a term plan all move money through the account, so every one
  // of those buttons is disabled with the same line while the desk trades.
  const showTab = async (name) => {
    const btn = doc.querySelector('#rift-bank-tabs [data-tab="' + name + '"]');
    if (btn) { btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(220); }
  };
  const lockText = () => ((doc.querySelector("#rift-bank-list .rift-lock") || {}).textContent || "");
  const btnsFor = (sel) => Array.from(doc.querySelectorAll("#rift-bank-list " + sel));
  await act("stockBot", { on: 1 });
  await showTab("transfer");
  const sendBtn = doc.querySelector('#rift-bank-list [data-act="bankTransfer"]');
  ok("the Send money button is shut while the auto-desk trades",
    !!sendBtn && sendBtn.disabled, sendBtn && label(sendBtn));
  ok("the transfer tab carries the switch-it-off line", /switch it off first/i.test(lockText()), lockText().trim());
  await showTab("loans");
  const loanBtns = btnsFor('[data-act="bankTakeLoan"], [data-act="bankRepayLoan"]');
  ok("the Borrow button and any repayment buttons are shut while the auto-desk trades",
    loanBtns.length >= 1 && loanBtns.every((btn) => btn.disabled), loanBtns.map(label).join(" \u00b7 "));
  ok("the loans tab carries the switch-it-off line", /switch it off first/i.test(lockText()), lockText().trim());
  const repayTry = await act("bankRepayLoan", { loanId: (bank().loans[0] || {}).id, amount: 100 });
  ok("a loan payment called anyway is refused", !!repayTry.error && /auto-desk/i.test(repayTry.error), repayTry.error);
  await showTab("invest");
  const planBtns = btnsFor('[data-act="bankInvest"], [data-act="bankDivest"]');
  ok("term plans and breaking one early are shut while the auto-desk trades",
    planBtns.length >= 2 && planBtns.every((btn) => btn.disabled), planBtns.map(label).join(" \u00b7 "));
  ok("the invest tab carries the switch-it-off line", /switch it off first/i.test(lockText()), lockText().trim());
  const divestTry = await act("bankDivest", { positionId: (bank().positions[0] || {}).id });
  ok("breaking a plan called anyway is refused", !!divestTry.error && /auto-desk/i.test(divestTry.error), divestTry.error);
  await act("stockBot", { on: 0 });
  await showTab("loans");
  ok("the loan controls come back when the desk is switched off",
    btnsFor('[data-act="bankTakeLoan"], [data-act="bankRepayLoan"]').every((btn) => !btn.disabled) && !lockText(),
    btnsFor('[data-act="bankTakeLoan"], [data-act="bankRepayLoan"]').map(label).join(" \u00b7 "));
  await showTab("account");
  ok("the account tab says what the balance earns a day",
    saverText.indexOf((daily * 100).toFixed(2) + "% a day") !== -1 &&
      saverText.indexOf("+" + cash0(Math.round(bank().balance * daily))) !== -1,
    saverText.replace(/\s+/g, " ").slice(0, 120));
  ok("the account tab warns that pocket cash can be mugged",
    /15% of it is gone/.test(saverText) && /mugged/.test(saverText),
    saverText.replace(/\s+/g, " ").slice(0, 160));
  ok("the account tab has no savings controls",
    !doc.querySelector('#rift-bank-list [data-act="bankSave"]') && !doc.querySelector('#rift-bank-list [data-act="bankUnsave"]'));
  ok("the account tab shows no transaction list", !/ago|Old fund holdings|closed|matured/i.test(saverText),
    saverText.replace(/\s+/g, " ").slice(0, 90));
  ok("the account tab shows nothing about the investment plans",
    !/Bond|Term Deposit|Instant Saver|matures|weeks locked/i.test(saverText),
    saverText.replace(/\s+/g, " ").slice(0, 90));
  const investBtn = doc.querySelector('#rift-bank-tabs [data-tab="invest"]');
  if (investBtn) investBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(120);
  const investTabNow = doc.querySelector('#rift-bank-tabs [data-tab="invest"]');
  const accountTabNow = doc.querySelector('#rift-bank-tabs [data-tab="account"]');
  ok("investment detail stays on the invest tab",
    !!investTabNow && /btn-dark/.test(investTabNow.className) &&
      !!accountTabNow && /btn-ghost/.test(accountTabNow.className) &&
      !/mugged/i.test(doc.querySelector("#rift-bank-list").textContent),
    investTabNow ? investTabNow.className + " / " + (accountTabNow && accountTabNow.className) : "no invest tab");
  const investOnly = doc.querySelector("#rift-bank-list").textContent;
  ok("the invest tab is where the plans and holdings live",
    /Bond/.test(investOnly) && /Break early/.test(investOnly), investOnly.replace(/\s+/g, " ").slice(0, 80));

  // the profit line is green, read from the skin's ledger token
  const css = doc.getElementById("rift-bank-style").textContent;
  ok("the profit line is green", /\.rift-profit\{[^}]*var\(--ledger\)/.test(css),
    (css.match(/\.rift-profit\{[^}]*\}/) || [""])[0]);

  // payment due timer
  await act("bankTakeLoan", { amount: 20000, weeks: 4 });
  doc.querySelector('#rift-bank-tabs [data-tab="loans"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(100);
  const duebar = doc.querySelector("#rift-bank .rift-duebar");
  ok("the loans tab has a next-instalment strip", !!duebar && /Next instalment/.test(duebar.textContent),
    duebar && duebar.textContent.replace(/\s+/g, " ").trim());
  const timerEl = doc.querySelector("#rift-bank [data-countdown]");
  const firstTick = timerEl ? timerEl.textContent : "";
  ok("the timer reads as a live countdown", /^in (\d+d )?(\d+h )?\d+m \d+s$/.test(firstTick), firstTick);
  await wait(2200);
  const secondTick = doc.querySelector("#rift-bank [data-countdown]").textContent;
  ok("the timer ticks every second", secondTick !== firstTick, firstTick + " -> " + secondTick);
  ok("the summary carries the same payment timer", !!doc.querySelector("#rift-bank-sum [data-countdown]"),
    (doc.querySelector("#rift-bank-sum [data-countdown]") || {}).textContent);

  // The bank belongs to its own tab and to nothing else.
  navItem("Crimes").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  ok("the bank does not follow you onto other pages", !doc.getElementById("rift-bank"));
  navItem("Bank").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(400);
  ok("the bank comes back with its tab", !!doc.querySelector("#rift-bank-page #rift-bank"));

  console.log(out.join("\n"));
  const failed = out.filter((r) => r.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " bank checks passed");
  process.exit(failed ? 1 : 0);
})();
