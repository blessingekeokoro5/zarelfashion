// Zarel Live Chat — real-time chat between shoppers and the Customer Care team.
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
import { randomBytes, timingSafeEqual } from "node:crypto";
import { agentOk, tokenOk, issueToken, checkLogin } from "../lib/desk-auth.mjs";
import { store as accountsStore } from "../lib/session.mjs";
import { refreshOrder, updateOrderStatus } from "../lib/orders.mjs";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const TYPING_MS = 6000;
const MAX_IMG = 3_500_000; // bytes after decoding
async function saveImage(s, id, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) return null;
  const buf = Buffer.from(m[2], "base64");
  if (!buf.length || buf.length > MAX_IMG) return null;
  const k = `${ts()}-${randomBytes(3).toString("hex")}`;
  await s.set(`img/${id}/${k}`, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), { metadata: { type: m[1] } });
  return k;
}
async function addImgMsg(s, id, from, imgKey, text) {
  const key = `msg/${id}/${ts()}-${randomBytes(3).toString("hex")}`;
  await s.setJSON(key, { from, text: clean(text, MAX_TEXT), image: imgKey, t: now() });
  return key;
}
async function typingOf(s, id, who) { const t = Number(await s.get(`typing/${id}/${who}`)); return !!t && now() - t < TYPING_MS; }

/** Emails the customer a copy of the chat (once). */
async function sendTranscript(s, id, c) {
  if (!mailReady() || (await s.get(`transcript-sent/${id}`))) return;
  await s.set(`transcript-sent/${id}`, String(now()));
  const msgs = await readMsgs(s, id, "");
  const rows = msgs.map((m) => m.from === "system" ? `<p style="text-align:center;color:#8f8a85;font-size:12px">${esc(m.text)}</p>`
    : `<p style="margin:8px 0;font-size:14px"><b style="color:${m.from === "agent" ? "#d1571a" : "#211d1a"}">${m.from === "agent" ? "Zarel team" : esc(c.name)}</b> <span style="color:#8f8a85;font-size:11px">${new Date(m.t).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", timeZone: "Australia/Adelaide" })}</span><br>${m.image ? "[photo]" : esc(m.text).replace(/\n/g, "<br>")}</p>`).join("");
  await sendMail({ to: c.email, replyTo: CARE_EMAIL(), subject: "Your chat with Zarel Customer Care",
    html: layout("Thanks for chatting with us", `<p style="font-size:14px">Hi ${esc(c.name.split(" ")[0])}, here's a copy of your chat. Need anything else? Just reply to this email.</p><div style="border-top:1px solid #ebe7e3;margin-top:14px;padding-top:6px">${rows}</div>`) });
}

/** Tells the shopper once per chat when no one is at the desk, so they know a reply may come by email. */
async function awayNotice(s, id, c) {
  if (await online(s)) return;
  const { modified } = await s.set(`away-noted/${id}`, String(now()), { onlyIfNew: true });
  if (modified) await addMsg(s, id, "system", `Our team has stepped away for a moment. Stay here or close the chat — we'll reply here and email ${c.email} too, so you won't miss it.`);
}
/** True when the shopper hasn't had the chat open for 2 minutes. */
async function shopperGone(s, id) { return now() - (Number(await s.get(`cpoll/${id}`)) || 0) > 120_000; }
/** Emails a team reply to the shopper (at most one email every 10 minutes per chat). */
async function emailReply(s, id, c, text) {
  if (!mailReady()) return false;
  const last = Number(await s.get(`reply-mailed/${id}`)) || 0;
  if (now() - last < 600_000) return false;
  await s.set(`reply-mailed/${id}`, String(now()));
  const r = await sendMail({ to: c.email, replyTo: CARE_EMAIL(), subject: "Zarel Customer Care replied to your chat",
    html: layout("You have a reply from our team", `<p style="font-size:14px">Hi ${esc(c.name.split(" ")[0])},</p>
      <p style="font-size:14px;border-left:3px solid #f07228;padding-left:12px;white-space:pre-wrap">${esc(text)}</p>
      <p style="font-size:14px">Just reply to this email to continue the conversation.</p>`) });
  return r.ok;
}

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
async function addMsg(s, id, from, text, extra) {
  const key = `msg/${id}/${ts()}-${randomBytes(3).toString("hex")}`;
  await s.setJSON(key, { from, text: clean(text, MAX_TEXT), t: now(), ...extra });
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
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "missing_details" }, 400);
      const id = `${ts()}-${randomBytes(4).toString("hex")}`;
      const token = randomBytes(18).toString("hex");
      await s.setJSON(`conv/${id}`, { id, token, name, email, created: now(), page: clean(body.page, 200), transcript: clean(body.transcript, 4000) }, { onlyIfNew: true });
      // No message yet: a "waiting" note alerts the desk while the shopper is asked for their request
      const key = message ? await addMsg(s, id, "customer", message) : await addMsg(s, id, "system", `${name} is waiting to chat.`, { wait: true });
      await awayNotice(s, id, { name, email });
      if (mailReady()) {
        const desk = `${url.origin}/care-desk.html#${id}`;
        sendMail({ to: CARE_EMAIL(), replyTo: email, subject: `New live chat — ${name}`,
          html: layout("A customer is waiting in live chat", `<p style="font-size:14px"><b>${esc(name)}</b> (${esc(email)}) started a chat:</p>
            <p style="font-size:14px;border-left:3px solid #f07228;padding-left:12px">${esc(message || "They're connected and typing their request.")}</p>
            <p><a href="${desk}" style="display:inline-block;background:#f07228;color:#fff;padding:12px 22px;text-decoration:none;letter-spacing:2px;font-size:12px">OPEN THE DESK TO REPLY</a></p>`) }).catch(() => {});
      }
      return json({ id, token, key, online: await online(s) });
    }
    if (["send", "poll", "end", "typing", "send-image", "rate", "img"].includes(action)) {
      const id = body.id || url.searchParams.get("id"), token = body.token || url.searchParams.get("token");
      const c = await convFor(s, id, token);
      if (!c) return json({ error: "not_found" }, 404);
      if (action === "send") {
        if (await s.get(`closed/${id}`)) return json({ error: "closed" }, 409);
        const text = clean(body.text, MAX_TEXT).trim(); if (!text) return json({ error: "empty" }, 400);
        const key = await addMsg(s, id, "customer", text);
        await awayNotice(s, id, c);
        return json({ key });
      }
      if (action === "end") {
        if (!(await s.get(`closed/${id}`))) { await addMsg(s, id, "system", `${c.name} left the chat.`); await s.set(`closed/${id}`, String(now())); }
        sendTranscript(s, id, c).catch(() => {});
        return json({ ok: true });
      }
      if (action === "typing") { await s.set(`typing/${id}/customer`, String(now())); return json({ ok: true }); }
      if (action === "send-image") {
        if (await s.get(`closed/${id}`)) return json({ error: "closed" }, 409);
        const k = await saveImage(s, id, body.data); if (!k) return json({ error: "bad_image" }, 400);
        return json({ key: await addImgMsg(s, id, "customer", k, body.text) });
      }
      if (action === "rate") {
        const stars = Math.max(1, Math.min(5, parseInt(body.stars, 10) || 0));
        await s.setJSON(`rating/${id}`, { stars, comment: clean(body.comment, 500).trim(), t: now() });
        return json({ ok: true });
      }
      if (action === "img") {
        const k = url.searchParams.get("k") || "";
        if (!/^[a-z0-9-]{8,40}$/.test(k)) return json({ error: "bad_request" }, 400);
        const e = await s.getWithMetadata(`img/${id}/${k}`, { type: "arrayBuffer" });
        if (!e) return json({ error: "not_found" }, 404);
        return new Response(e.data, { headers: { "content-type": (e.metadata && e.metadata.type) || "image/jpeg", "cache-control": "private, max-age=86400" } });
      }
      const since = url.searchParams.get("since") || "";
      const lp = Number(await s.get(`cpoll/${id}`)) || 0;
      if (now() - lp > 20_000) await s.set(`cpoll/${id}`, String(now()));
      return json({ messages: await readMsgs(s, id, since), online: await online(s), joined: !!(await s.get(`joined/${id}`)), closed: !!(await s.get(`closed/${id}`)), agentTyping: await typingOf(s, id, "agent") });
    }

    /* ---------- team ---------- */
    if (action === "login") {
      const r = await checkLogin(body, context, s);
      if (!r.ok) return json({ error: r.error }, r.status);
      return json({ token: await issueToken(s), who: r.who });
    }
    if (action === "agent-img") {
      if (!(await tokenOk(url.searchParams.get("auth"), s))) return json({ error: "unauthorised" }, 401);
      const id = url.searchParams.get("id") || "", k = url.searchParams.get("k") || "";
      if (!/^[a-z0-9-]{8,40}$/.test(id) || !/^[a-z0-9-]{8,40}$/.test(k)) return json({ error: "bad_request" }, 400);
      const e = await s.getWithMetadata(`img/${id}/${k}`, { type: "arrayBuffer" });
      if (!e) return json({ error: "not_found" }, 404);
      return new Response(e.data, { headers: { "content-type": (e.metadata && e.metadata.type) || "image/jpeg", "cache-control": "private, max-age=86400" } });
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
        const waitKey = mk.map((b) => b.key).filter((k) => k > seen).sort()[0];
        const needsReply = !!last && (last.from === "customer" || !!last.wait);
        const waitMsg = waitKey && needsReply ? await s.get(waitKey, { type: "json" }) : null;
        list.push({ id, name: c.name, email: c.email, created: c.created, closed: !!(await s.get(`closed/${id}`)),
          last, count: mk.length, rating: await s.get(`rating/${id}`, { type: "json" }), unread: !!(lastKey && lastKey > seen && needsReply),
          waitingSince: waitMsg && (waitMsg.from === "customer" || waitMsg.wait) ? waitMsg.t : (needsReply ? last.t : null) });
      }
      return json({ convs: list, available: prev ? prev.available !== false : true });
    }
    const id = body.id || url.searchParams.get("id");
    const c = /^[a-z0-9-]{8,40}$/.test(id || "") ? await s.get(`conv/${id}`, { type: "json" }) : null;
    if (!c) return json({ error: "not_found" }, 404);
    if (action === "conv") {
      const msgs = await readMsgs(s, id, url.searchParams.get("since") || "");
      if (msgs.length) await s.set(`seen/${id}`, msgs[msgs.length - 1].key);
      if (!url.searchParams.get("since")) await s.set(`joined/${id}`, String(now()), { onlyIfNew: true }); // a team member has opened the chat
      const { token, ...meta } = c;
      return json({ conv: meta, messages: msgs, closed: !!(await s.get(`closed/${id}`)), customerTyping: await typingOf(s, id, "customer"), rating: await s.get(`rating/${id}`, { type: "json" }) });
    }
    if (action === "reply") {
      const text = clean(body.text, MAX_TEXT).trim(); if (!text) return json({ error: "empty" }, 400);
      const key = await addMsg(s, id, "agent", text);
      await s.set(`joined/${id}`, String(now()), { onlyIfNew: true });
      await s.set(`seen/${id}`, key);
      const emailed = body.email === true || (body.email !== false && await shopperGone(s, id)) ? await emailReply(s, id, c, text) : false;
      return json({ key, emailed });
    }
    if (action === "close") {
      if (!(await s.get(`closed/${id}`))) { await addMsg(s, id, "system", "Our team has closed this chat. Thank you for chatting with Zarel!"); await s.set(`closed/${id}`, String(now())); }
      sendTranscript(s, id, c).catch(() => {});
      return json({ ok: true });
    }
    if (action === "agent-typing") { await s.set(`typing/${id}/agent`, String(now())); return json({ ok: true }); }
    if (action === "reply-image") {
      const k = await saveImage(s, id, body.data); if (!k) return json({ error: "bad_image" }, 400);
      const key = await addImgMsg(s, id, "agent", k, body.text);
      await s.set(`seen/${id}`, key);
      return json({ key });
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
  rateLimit: { windowLimit: 200, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
