/* === Rift City desk ===
   The city keeps one address of its own on AgentMail: a desk that writes to
   players and answers what they write back. The API key is read from the
   environment (AGENTMAIL_API_KEY); the inbox is created with a clientId, so
   every restart finds the same address instead of opening a new one.

   Replies arrive over AgentMail's WebSocket. That is the reason the desk
   needs no public URL: the socket was opened with the API key, so nothing
   unsigned can speak to it, and a laptop behind a router can answer mail the
   same way the deployed game would.

     npm run desk                 open the inbox, send the standing note, answer replies
     node agent-mail.mjs --check  one pass: open, send, receive, reply, then exit

   The note it sends is the city's own arithmetic - net worth with the bank,
   the deposits at maturity and the companies at book - and the answers come
   out of the same numbers. */

import { AgentMailClient } from "agentmail";
import { pathToFileURL } from "node:url";

export const DESK_CLIENT_ID = "rift-city-desk-v1";
export const DESK_NAME = "Rift City Desk";

export function deskClient(env = process.env) {
  const apiKey = env.AGENTMAIL_API_KEY;
  if (!apiKey) {
    throw new Error(
      "AGENTMAIL_API_KEY is not set. Copy .env.example to .env and paste the key, or export it."
    );
  }
  return new AgentMailClient({ apiKey });
}

/* clientId makes this safe to run on every start: AgentMail hands back the
   same inbox rather than a second address. */
export async function openDesk(client, clientId = DESK_CLIENT_ID) {
  return client.inboxes.create({ clientId, displayName: DESK_NAME });
}

export function dispatchBody(name = "boss") {
  return [
    `Evening, ${name}.`,
    "This is the desk at Rift City. When the city needs to reach you, it writes here.",
    [
      "Your net worth is not just the cash in your pocket. It counts the money",
      "sitting in the bank, every deposit at its value once the term is up and",
      "the interest has been paid, and every company you hold at 75% of its book",
      "plus the cash in that company's own account. A frozen deposit counts on",
      "the day it matures, not the day you opened it."
    ].join(" "),
    "Reply to this note and the desk reads it: ask about net worth, the ten industry sectors or a group fight, and the answer comes back from the city's own numbers. Write STOP and the desk stops writing."
  ].join("\n\n");
}

export async function sendDispatch(client, inboxId, to, request = {}) {
  return client.inboxes.messages.send(inboxId, {
    to,
    subject: request.subject || "Rift City desk: where your money is counted",
    text: request.text || dispatchBody(request.name)
  });
}

/* What the desk does with one reply. Kept pure so the wording and the labels
   can be read - and tested - without a mailbox in the way. */
export function deskAnswer(message) {
  const body = String(message.extractedText || message.text || "").toLowerCase();

  if (/\b(stop|unsubscribe|opt out)\b/.test(body)) {
    return {
      action: "unsubscribe",
      labels: ["unsubscribed"],
      text: "Done - this address is marked unsubscribed, and the desk will not write again. The game itself is unaffected."
    };
  }
  if (/\b(net ?worth|worth|bank|deposit|interest|frozen)\b/.test(body)) {
    return {
      action: "net worth",
      labels: ["desk-replied"],
      text: [
        "Net worth is cash on hand, plus the bank balance, plus every deposit at",
        "its value once the term is up and the interest has been paid, plus 75% of",
        "each company's book and the cash in the company's account. Anything that",
        "can be sold for cash counts; a deposit counts at maturity."
      ].join(" ")
    };
  }
  if (/\b(industry|company|companies|sector|plant|founding)\b/.test(body)) {
    return {
      action: "industry",
      labels: ["desk-replied"],
      text: [
        "There are ten industry sectors, and founding gets dearer as the trade gets",
        "harder - a corner shop at $250,000 up to a launch yard at $60,000,000, with",
        "the level the city asks for climbing from 3 to 27. Every company settles",
        "once a game day out of its own account: what it sells is the smaller of what",
        "the plant makes and what the city takes, less materials, wages and overhead."
      ].join(" ")
    };
  }
  if (/\b(fight|group|room|link|pvp)\b/.test(body)) {
    return {
      action: "group fight",
      labels: ["desk-replied"],
      text: [
        "A group fight lives in a room on the server, not in one browser: the link",
        "puts both of you in the same bars and the same log, whichever phone opened",
        "it. A room takes the rest of a fight that is already running, and it belongs",
        "to whoever holds the seat's token."
      ].join(" ")
    };
  }
  return {
    action: "logged",
    labels: ["desk-replied"],
    text: [
      "The desk read your note and logged it. Ask about net worth, the industry",
      "sectors or a group fight and the answer comes back from the city's own",
      "numbers. Write STOP to leave the list."
    ].join(" ")
  };
}

export async function answerMessage(client, inboxId, message) {
  const verdict = deskAnswer(message);
  await client.inboxes.messages.update(inboxId, message.messageId, {
    addLabels: verdict.labels
  });
  await client.inboxes.messages.reply(inboxId, message.messageId, { text: verdict.text });
  return verdict;
}

/* Subscribe first and answer as mail lands. The socket reconnects on its own;
   an event id is remembered so a redelivery is not answered twice. Mail the
   desk sent itself is skipped, which is what stops a reply ping-pong. */
export async function subscribeDesk(client, inboxId, onMessage, { allowSelf = false } = {}) {
  const socket = await client.websockets.connect();
  const seen = new Set();
  let markReady;
  const ready = new Promise((resolve) => {
    markReady = resolve;
  });

  socket.on("message", async (event) => {
    if (event.type === "subscribed") return markReady(event);
    if (event.type !== "event" || !String(event.eventType).startsWith("message.received")) return;
    const message = event.message;
    if (!message || seen.has(event.eventId)) return;
    seen.add(event.eventId);
    if (!allowSelf && String(message.from || "").includes(inboxId)) {
      console.log(`[desk] skipping mail the desk sent itself: ${message.subject || "(no subject)"}`);
      return;
    }
    try {
      await onMessage(message);
    } catch (err) {
      console.error(`[desk] could not answer ${message.messageId}:`, err?.message || err);
    }
  });
  socket.on("error", (err) => console.error("[desk] socket error:", err?.message || err));
  socket.on("close", () => console.log("[desk] socket closed; the SDK reconnects on its own."));

  socket.sendSubscribe({
    type: "subscribe",
    inboxIds: [inboxId],
    eventTypes: ["message.received"]
  });
  await ready;
  return socket;
}

const withTimeout = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), ms);
    })
  ]).finally(() => clearTimeout(timer));
};

async function check(client, inbox) {
  let first;
  const echoed = new Promise((resolve) => {
    first = resolve;
  });
  const socket = await subscribeDesk(client, inbox.inboxId, (message) => first(message), {
    allowSelf: true
  });
  console.log(`[desk] subscribed to ${inbox.email}`);

  const to = process.env.AGENTMAIL_DESK_TO || inbox.inboxId;
  const sent = await sendDispatch(client, inbox.inboxId, to);
  console.log(`[desk] AgentMail accepted message ${sent.messageId} for ${to}`);

  const echo = await withTimeout(echoed, 45000);
  if (!echo) {
    console.error("[desk] no inbound event arrived in 45s: sending worked, receiving was not confirmed");
    socket.close();
    process.exitCode = 1;
    return;
  }
  console.log(`[desk] inbound event: "${echo.subject}" from ${echo.from}`);

  const verdict = await answerMessage(client, inbox.inboxId, echo);
  console.log(`[desk] replied (${verdict.action}): ${verdict.text.split(".")[0]}.`);
  socket.close();
}

async function main(argv = process.argv.slice(2)) {
  // Node reads .env itself; a missing file is fine because the key may already
  // be exported by the shell.
  try {
    process.loadEnvFile?.();
  } catch (e) {
    /* no .env in the working copy */
  }

  const client = deskClient();
  const inbox = await openDesk(client);
  console.log(`[desk] inbox ${inbox.email} (${inbox.inboxId})`);

  if (argv.includes("--check")) return check(client, inbox);

  const to = process.env.AGENTMAIL_DESK_TO;
  if (to) {
    const sent = await sendDispatch(client, inbox.inboxId, to);
    console.log(`[desk] sent ${sent.messageId} to ${to}`);
  }

  await subscribeDesk(client, inbox.inboxId, async (message) => {
    const verdict = await answerMessage(client, inbox.inboxId, message);
    console.log(
      `[desk] answered ${message.from} about ${verdict.action}: ${verdict.text.split(".")[0]}.`
    );
  });
  console.log("[desk] listening for replies over the AgentMail WebSocket (ctrl-c to stop)");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("[desk]", err?.body?.message || err?.message || err);
    process.exit(1);
  });
}
