// Zarell Live Chat — real-time chat between shoppers and the Customer Care team.
//   Shoppers:  GET  /api/live?action=status                       → { online }
//              POST /api/live { action:"start", name, email, message, transcript } → { id, token }
//              POST /api/live { action:"send", id, token, text }
//              GET  /api/live?action=poll&id=…&token=…&since=…   → { messages, online, closed }
//              POST /api/live { action:"end", id, token }
//   Team (care-desk.html, password = AGENT_PASSWORD env var):
//              POST /api/live { action:"login", password }        → { token }
//              GET  /api/live?action=convs        (Bearer token)  → open chats; also marks you online
//              GET  /api/live?action=conv&id=…&since=…
//              POST /api/live { action:"reply"|"close"|"presence", … }
// Storage: Netlify Blobs store "livechat". Every message is its own key (no read-modify-write).
import { getStore } from "@netlify/blobs";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { store as accountsStore } from "../lib/session.mjs";
import { refreshOrder, updateOrderStatus } from "../lib/orders.mjs";

const ONLINE_MS = 45_000;           // team counts as online if the desk checked in within 45 s
const MAX_TEXT = 1000;
const store = () => getStore({ name: "livechat", consistency: "strong" });
const json = (data, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const clean = (s, n) => String(s || "").replace(/\s+$/g, "").slice(0, n);
const now = () => Date.now();
const ts = () => now().toString(36).padStart(9, "0");

async function online(s) {
  const p = await s.get("presence/agent", { type: "json" });
  return !!(p && p.available !== false && now() - p.t < ONLINE_MS);
}
async function addMsg(s, id, from, text) {
  const key = `msg/${id}/${ts()}-${randomBytes(3).toString("hex")}`;
  await s.setJSON(key, { from, text: clean(text, MAX_TEXT), t: now() });
  return key;
}
async function readMsgs(s, id, since) {
  const { blobs } = await s.list({ prefix: `msg/${id}/` });
  const keys = blobs.map((b) => b.key).filter((k) => !since || k > since).sort();
  const out = [];
  for (const key of keys.slice(0, 100)) {
    const m = await s.get(key, { type: "json" });
    if (m) out.push({ key, ...m });
  }
  return out;
}
async function convFor(s, id, token) {
  if (!/^[a-z0-9-]{8,40}$/.test(id || "")) return null;
  const c = await s.get(`conv/${id}`, { type: "json" });
  if (!c || !token || c.token.length !== String(token).length) return null;
  return timingSafeEqual(Buffer.from(c.token), Buffer.from(String(token))) ? c : null;
}

/* Team sign-in. Two ways in:
   1. Netlify team login — while the site uses Netlify's team login protection, anyone signed in to your
      Netlify team (context.user) can open the desk without a password.
   2. AGENT_PASSWORD env var — needed once the site is public.
   Desk tokens are "<expiry>.<hmac>", signed with a secret kept in Blobs (created automatically). */
let deskSecret = null;
async function getSecret(s) {
  if (deskSecret) return deskSecret;
  let v = await s.get("config/secret");
  if (!v) { await s.set("config/secret", randomBytes(32).toString("hex"), { onlyIfNew: true }); v = await s.get("config/secret"); }
  return (deskSecret = v);
}
const sign = (exp, secret) => createHmac("sha256", secret).update("zarell-desk:" + exp).digest("hex");
async function agentOk(req, s) {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [exp, mac] = tok.split(".");
  if (!exp || !mac || Number(exp) < now()) return false;
  const good = sign(exp, await getSecret(s));
  return mac.length === good.length && timingSafeEqual(Buffer.from(mac), Buffer.from(good));
}

export default async (req, context) => {
  const url = new URL(req.url);
  let body = {};
  if (req.method === "POST") { try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); } }
  const action = body.action || url.searchParams.get("action");
  const s = store();

  try {
    /* ---------- shopper ---------- */
    if (action === "status") return json({ online: await online(s) });

    if (action === "start") {
      const name = clean(body.name, 80).trim(), email = clean(body.email, 120).trim(), message = clean(body.message, MAX_TEXT).trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !message) return json({ error: "missing_details" }, 400);
      const id = `${ts()}-${randomBytes(4).toString("hex")}`;
      const token = randomBytes(18).toString("hex");
      await s.setJSON(`conv/${id}`, { id, token, name, email, created: now(), page: clean(body.page, 200), transcript: clean(body.transcript, 4000) }, { onlyIfNew: true });
      await addMsg(s, id, "customer", message);
      return json({ id, token, online: await online(s) });
    }
    if (action === "send" || action === "poll" || action === "end") {
      const id = body.id || url.searchParams.get("id"), token = body.token || url.searchParams.get("token");
      const c = await convFor(s, id, token);
      if (!c) return json({ error: "not_found" }, 404);
      if (action === "send") {
        if (await s.get(`closed/${id}`)) return json({ error: "closed" }, 409);
        const text = clean(body.text, MAX_TEXT).trim(); if (!text) return json({ error: "empty" }, 400);
        return json({ key: await addMsg(s, id, "customer", text) });
      }
      if (action === "end") {
        await addMsg(s, id, "system", `${c.name} left the chat.`);
        await s.set(`closed/${id}`, String(now()));
        return json({ ok: true });
      }
      const since = url.searchParams.get("since") || "";
      return json({ messages: await readMsgs(s, id, since), online: await online(s), closed: !!(await s.get(`closed/${id}`)) });
    }

    /* ---------- team ---------- */
    if (action === "login") {
      const user = context && context.user;            // signed in to the Netlify team (team login protection)
      let ok = !!(user && user.id);
      let who = user ? (user.email || "Netlify team") : "";
      if (!ok && body.password) {
        const pwSecret = Netlify.env.get("AGENT_PASSWORD");
        if (!pwSecret) return json({ error: "desk_not_configured" }, 503);
        const pw = String(body.password);
        ok = pw.length === pwSecret.length && timingSafeEqual(Buffer.from(pw), Buffer.from(pwSecret));
        if (!ok) return json({ error: "wrong_password" }, 401);
        who = "Customer Care";
      }
      if (!ok) return json({ error: Netlify.env.get("AGENT_PASSWORD") ? "password_required" : "desk_not_configured" }, 401);
      const exp = String(now() + 12 * 3600_000);
      return json({ token: `${exp}.${sign(exp, await getSecret(s))}`, who });
    }
    if (!(await agentOk(req, s))) return json({ error: "unauthorised" }, 401);

    if (action === "orders") {
      const a = accountsStore();
      const { blobs } = await a.list({ prefix: "orders/" });
      const list = [];
      for (const b of blobs) { let o = await a.get(b.key, { type: "json" }); if (o) list.push(o); }
      list.sort((x, y) => y.created - x.created);
      const out = [];
      for (const o of list.slice(0, 60)) out.push(o.status === "pending" && Date.now() - o.created < 86400_000 ? await refreshOrder(o, a) : o);
      return json({ orders: out });
    }
    if (action === "order-update") {
      const o = await updateOrderStatus(String(body.orderNo || ""), { status: body.status, tracking: body.tracking }, accountsStore());
      return o ? json({ order: o }) : json({ error: "not_found" }, 404);
    }
    if (action === "presence") {
      await s.setJSON("presence/agent", { t: now(), available: body.available !== false });
      return json({ ok: true });
    }
    if (action === "convs") {
      const prev = await s.get("presence/agent", { type: "json" });
      await s.setJSON("presence/agent", { t: now(), available: prev ? prev.available !== false : true });
      const { blobs } = await s.list({ prefix: "conv/" });
      const ids = blobs.map((b) => b.key.slice(5)).sort().reverse().slice(0, 40);
      const cutoff = now() - 14 * 24 * 3600_000;
      const list = [];
      for (const id of ids) {
        const c = await s.get(`conv/${id}`, { type: "json" });
        if (!c || c.created < cutoff) continue;
        const { blobs: mk } = await s.list({ prefix: `msg/${id}/` });
        const lastKey = mk.map((b) => b.key).sort().pop();
        const last = lastKey ? await s.get(lastKey, { type: "json" }) : null;
        const seen = (await s.get(`seen/${id}`)) || "";
        list.push({ id, name: c.name, email: c.email, created: c.created, closed: !!(await s.get(`closed/${id}`)),
          last, count: mk.length, unread: !!(lastKey && lastKey > seen && last && last.from === "customer") });
      }
      return json({ convs: list, available: prev ? prev.available !== false : true });
    }
    const id = body.id || url.searchParams.get("id");
    const c = /^[a-z0-9-]{8,40}$/.test(id || "") ? await s.get(`conv/${id}`, { type: "json" }) : null;
    if (!c) return json({ error: "not_found" }, 404);
    if (action === "conv") {
      const msgs = await readMsgs(s, id, url.searchParams.get("since") || "");
      if (msgs.length) await s.set(`seen/${id}`, msgs[msgs.length - 1].key);
      const { token, ...meta } = c;
      return json({ conv: meta, messages: msgs, closed: !!(await s.get(`closed/${id}`)) });
    }
    if (action === "reply") {
      const text = clean(body.text, MAX_TEXT).trim(); if (!text) return json({ error: "empty" }, 400);
      const key = await addMsg(s, id, "agent", text);
      await s.set(`seen/${id}`, key);
      return json({ key });
    }
    if (action === "close") {
      await addMsg(s, id, "system", "Our team has closed this chat. Thank you for chatting with Zarell!");
      await s.set(`closed/${id}`, String(now()));
      return json({ ok: true });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("live chat error", e && e.message);
    return json({ error: "server_error" }, 500);
  }
};

export const config = {
  path: "/api/live",
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
