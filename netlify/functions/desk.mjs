// Zarel | Customer Care Service — private dashboard API (used by care-desk.html).
//   POST /api/desk { action:"login", email, password, code? }  → { token }
//   Everything else needs "Authorization: Bearer <token>":
//   overview · tickets · ticket · ticket-update · ticket-reply · ticket-create · customer · templates · templates-save
//   rewards · reward-update · reward-log · reward-gift · reward-gift-update (Engage. Get Noticed. Get Gifted.)
//   inbox · inbox-update · inbox-reply · inbox-auto (customer emails, see email-in.mjs)
//   returns · return-update (customer returns tracking)
//   email · suggest · export · 2fa-status · 2fa-setup · 2fa-confirm · 2fa-off
import { getStore } from "@netlify/blobs";
import Anthropic from "@anthropic-ai/sdk";
import { randomInt } from "node:crypto";
import { deskStore, agentOk, issueToken, checkLogin, getTotp, newTotpSecret, totpOk, deskEmail, newResetCode, resetPassword } from "../lib/desk-auth.mjs";
import { store as accountsStore, emailKey } from "../lib/session.mjs";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";
import { inboxStore, allMail, autoOn } from "../lib/inbox.mjs";
import { STATUS_LABEL } from "../lib/orders.mjs";
import { RETURN_STATUSES } from "./returns.mjs";

const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
const clean = (v, n) => String(v ?? "").trim().slice(0, n);
const tickets = () => getStore({ name: "tickets", consistency: "strong" });
const validEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(e || ""));
const ONLINE_MS = 45_000;

export const DEFAULT_TEMPLATES = [
  ["Greeting", "Hi! Thanks for reaching out to Zarel. How can I help you today?"],
  ["Sizing help", "Great choice! That piece is available. Would you like help with sizing? Our size guide is at zarelfashion.com/size-guide.html."],
  ["Shipping", "We ship with Australia Post within Australia: free express shipping on orders over $2,500, otherwise $12. Outside Australia we ship with DHL. You will be notified by email how your parcel will be delivered."],
  ["Returns", "You can return unworn pieces in original, untampered packaging with tags attached within 30 days for an exchange or store credit (issued as a gift card). Faulty items are covered by Australian Consumer Law. Return postage is paid by the customer. Send me your order number and I'll start the return for you."],
  ["Track an order", "You can track your order at zarelfashion.com/track.html with your order number (it starts with ZFH-11020) and your email."],
  ["Welcome offer", "Zarel members get 10% off their first order. Join free at zarelfashion.com/account.html, then sign in before checkout and the 10% comes off automatically."],
  ["Order delayed", "I'm sorry your order is taking longer than expected. I've checked with our dispatch team and will email you the tracking details as soon as it moves."],
  ["Closing", "Thank you for chatting with us! Is there anything else I can help with?"],
];

async function readAll(s, prefix, limit = 400) {
  const { blobs } = await s.list({ prefix });
  const keys = blobs.map((b) => b.key).sort().reverse().slice(0, limit);
  const out = [];
  for (const k of keys) { const v = await s.get(k, { type: "json" }); if (v) out.push(v); }
  return out;
}
async function allTickets() { return (await readAll(tickets(), "ticket/")).sort((a, b) => (b.updated || b.created) - (a.updated || a.created)); }
async function allOrders() { return (await readAll(accountsStore(), "orders/", 500)).sort((a, b) => b.created - a.created); }
async function allChats(ls, limit = 200) {
  const { blobs } = await ls.list({ prefix: "conv/" });
  const ids = blobs.map((b) => b.key.slice(5)).sort().reverse().slice(0, limit);
  const out = [];
  for (const id of ids) {
    const c = await ls.get(`conv/${id}`, { type: "json" }); if (!c) continue;
    const { token, transcript, ...meta } = c;
    out.push({ ...meta, closed: !!(await ls.get(`closed/${id}`)), rating: await ls.get(`rating/${id}`, { type: "json" }) });
  }
  return out;
}
async function chatText(ls, id) {
  const { blobs } = await ls.list({ prefix: `msg/${id}/` });
  const lines = [];
  for (const k of blobs.map((b) => b.key).sort().slice(-40)) { const m = await ls.get(k, { type: "json" }); if (m) lines.push(`${m.from === "agent" ? "Zarel team" : m.from === "system" ? "(system)" : "Customer"}: ${m.image ? "[photo] " : ""}${m.text || ""}`); }
  return lines.join("\n");
}
/* ---------- Engage. Get Noticed. Get Gifted. (newsletter subscribers) ---------- */
const subs = () => getStore({ name: "subscribers", consistency: "strong" });
const ACTIVITY = ["like", "comment", "share", "tagged", "featured"];
/** Progress is worked out from what has been recorded, so it can't drift out of date. */
function progress(r) {
  const gifts = r.gifts || [], log = r.log || [];
  if (r.unsubscribed) return "unsubscribed";
  if (gifts.some((g) => !g.sent)) return "chosen";
  if (gifts.length) return "gifted";
  if (log.some((a) => a.kind === "tagged" || a.kind === "featured")) return "noticed";
  return log.length ? "engaging" : "joined";
}
const shown = (r) => ({ ...r, log: r.log || [], gifts: r.gifts || [], stage: progress(r) });
async function allSubs() {
  const s = subs(), { blobs } = await s.list({ prefix: "sub/" });
  const out = [];
  for (let i = 0; i < blobs.length; i += 25) out.push(...(await Promise.all(blobs.slice(i, i + 25).map((b) => s.get(b.key, { type: "json" })))));
  return out.filter(Boolean).map(shown).sort((a, b) => (b.updated || b.joined) - (a.updated || a.joined));
}
const newTicketNo = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `ZR-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${randomInt(1000, 10000)}`; };
const para = (t) => esc(t).replace(/\n/g, "<br>");

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const ls = deskStore();
  try {
    if (b.action === "login") {
      const r = await checkLogin(b, context, ls);
      if (!r.ok) return json({ error: r.error }, r.status);
      return json({ token: await issueToken(ls), who: r.who });
    }
    if (b.action === "reset-request") {
      // The code only ever goes to the desk's own address, never to one typed by the visitor.
      if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
      if (!Netlify.env.get("AGENT_PASSWORD")) return json({ error: "desk_not_configured" }, 503);
      const code = await newResetCode(ls);
      if (code) {
        const r = await sendMail({ to: deskEmail(), subject: "Your Zarel team desk password reset code",
          html: layout("Password reset code", `<p style="font-size:14px;line-height:1.6">Use this code to choose a new desk password. It works once and expires in 15 minutes.</p>
            <p style="font-size:28px;letter-spacing:6px;font-weight:bold">${code}</p>
            <p style="font-size:14px;line-height:1.6">If you didn't ask for this, ignore this email. Your password hasn't changed.</p>`) });
        if (!r.ok) return json({ error: "mail_failed" }, 502);
      }
      return json({ ok: true });
    }
    if (b.action === "reset-confirm") {
      const r = await resetPassword(b, ls);
      return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
    }
    if (!(await agentOk(req, ls))) return json({ error: "unauthorised" }, 401);
    const ts = tickets();

    switch (b.action) {
      case "overview": {
        const [tk, orders, chats, mail] = await Promise.all([allTickets(), allOrders(), allChats(ls, 60), allMail()]);
        const open = tk.filter((t) => t.status === "open");
        const dayAgo = Date.now() - 86400_000, weekAgo = Date.now() - 7 * 86400_000;
        const ratings = chats.filter((c) => c.rating && c.rating.t > weekAgo).map((c) => c.rating.stars);
        const p = await ls.get("presence/agent", { type: "json" });
        return json({
          emailsOpen: mail.filter((m) => !m.done).length,
          ticketsOpen: open.length,
          ticketsOldest: open.length ? Math.min(...open.map((t) => t.created)) : null,
          followUpsDue: tk.filter((t) => t.status !== "closed" && t.followUp && t.followUp <= new Date().toISOString().slice(0, 10)).length,
          ordersToSend: orders.filter((o) => o.status === "paid" || o.status === "processing").length,
          ordersToday: orders.filter((o) => o.created > dayAgo && o.status !== "pending" && o.status !== "cancelled").length,
          salesWeek: orders.filter((o) => o.created > weekAgo && !["pending", "cancelled"].includes(o.status)).reduce((s, o) => s + Number(o.total || 0), 0),
          chatsWeek: chats.filter((c) => c.created > weekAgo).length,
          ratingAvg: ratings.length ? ratings.reduce((a, x) => a + x, 0) / ratings.length : null, ratingCount: ratings.length,
          available: !!(p && p.available !== false && Date.now() - p.t < ONLINE_MS),
          mail: mailReady(), twoStep: !!((await getTotp(ls)) || {}).on, deskEmail: deskEmail(), hasPassword: !!Netlify.env.get("AGENT_PASSWORD"),
          recentTickets: open.slice(0, 5), recentOrders: orders.filter((o) => o.status === "paid" || o.status === "processing").slice(0, 5),
        });
      }
      case "tickets": return json({ tickets: await allTickets() });
      case "ticket": {
        const t = await ts.get(`ticket/${clean(b.id, 30)}`, { type: "json" });
        return t ? json({ ticket: t }) : json({ error: "not_found" }, 404);
      }
      case "ticket-update": {
        const k = `ticket/${clean(b.id, 30)}`; const t = await ts.get(k, { type: "json" });
        if (!t) return json({ error: "not_found" }, 404);
        if (["open", "replied", "closed"].includes(b.status)) t.status = b.status;
        if (b.notes !== undefined) t.notes = clean(b.notes, 4000);
        if (b.followUp !== undefined) t.followUp = /^\d{4}-\d{2}-\d{2}$/.test(b.followUp) ? b.followUp : "";
        if (["received", "confirmed", "making", "shipped", "delivered"].includes(b.stage)) t.stage = b.stage;
        if (b.shippingFee !== undefined) t.shippingFee = clean(b.shippingFee, 40);
        if (b.parcel !== undefined) t.parcel = clean(b.parcel, 80);
        if (b.topic) t.topic = clean(b.topic, 60);
        t.updated = Date.now();
        await ts.setJSON(k, t); return json({ ticket: t });
      }
      case "ticket-reply": {
        const k = `ticket/${clean(b.id, 30)}`; const t = await ts.get(k, { type: "json" });
        if (!t) return json({ error: "not_found" }, 404);
        const text = clean(b.text, 5000); if (!text) return json({ error: "empty" }, 400);
        if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
        const r = await sendMail({ to: t.email, replyTo: CARE_EMAIL(), subject: `Re: your Zarel request ${t.ticket}${t.topic ? " — " + t.topic : ""}`,
          html: layout(`About your request ${t.ticket}`, `<p style="font-size:14px;line-height:1.6">${para(text)}</p>
            <p style="font-size:14px;line-height:1.6">Warm regards,<br>Zarel Customer Care</p>
            <p style="font-size:12px;color:#8f8a85;border-left:3px solid #ebe7e3;padding-left:12px;margin-top:22px">Your message:<br>${para(t.message)}</p>`) });
        if (!r.ok) return json({ error: "mail_failed" }, 502);
        t.replies = [...(t.replies || []), { t: Date.now(), text }];
        t.status = b.close ? "closed" : "replied"; t.updated = Date.now();
        await ts.setJSON(k, t); return json({ ticket: t });
      }
      case "ticket-create": {
        const t = { ticket: newTicketNo(), name: clean(b.name, 80), email: clean(b.email, 120), order: clean(b.order, 40), topic: clean(b.topic, 60) || "General",
          message: clean(b.message, 3000), transcript: clean(b.transcript, 6000), source: clean(b.source, 30) || "desk", chatId: clean(b.chatId, 40),
          created: Date.now(), updated: Date.now(), status: "open", notes: clean(b.notes, 4000) };
        if (!t.name || !validEmail(t.email) || !t.message) return json({ error: "missing_details" }, 400);
        if (t.chatId && !t.transcript) t.transcript = await chatText(ls, t.chatId);
        await ts.setJSON(`ticket/${t.ticket}`, t); return json({ ticket: t });
      }
      case "customer": {
        const email = clean(b.email, 120).toLowerCase(); if (!validEmail(email)) return json({ error: "bad_email" }, 400);
        const [tk, chats, uo] = await Promise.all([allTickets(), allChats(ls, 300), readAll(accountsStore(), `uorders/${emailKey(email)}/`, 100)]);
        const acct = await accountsStore().get(`acct/${emailKey(email)}`, { type: "json" });
        return json({ email, account: acct ? { name: acct.name || "", created: acct.created || null } : null,
          tickets: tk.filter((t) => String(t.email).toLowerCase() === email),
          chats: chats.filter((c) => String(c.email).toLowerCase() === email),
          orders: uo.sort((a, c) => c.created - a.created) });
      }
      case "inbox": return json({ emails: await allMail(), auto: await autoOn(ls), problem: !!(await ls.get("config/email-problem")) });
      case "inbox-auto": { await ls.setJSON("config/email-auto", { on: b.on === true, t: Date.now() }); return json({ auto: b.on === true }); }
      case "inbox-update": case "inbox-reply": {
        const s = inboxStore(), k = clean(b.key, 80); if (!k.startsWith("mail/")) return json({ error: "not_found" }, 404);
        const m = await s.get(k, { type: "json" }); if (!m) return json({ error: "not_found" }, 404);
        if (b.action === "inbox-update") { if (b.done !== undefined) m.done = b.done === true; if (b.ticket) m.ticket = clean(b.ticket, 30); }
        else {
          const text = clean(b.text, 6000); if (!text) return json({ error: "empty" }, 400);
          if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
          const r = await sendMail({ to: m.email, replyTo: CARE_EMAIL(), subject: /^re:/i.test(m.subject) ? m.subject : "Re: " + m.subject,
            html: layout("Zarel Customer Care", `<p style="font-size:14px;line-height:1.6">${para(text)}</p><p style="font-size:14px;line-height:1.6">Warm regards,<br>Zarel Customer Care</p>
              <p style="font-size:12px;color:#8f8a85;border-left:3px solid #ebe7e3;padding-left:12px;margin-top:22px">Your message:<br>${para(m.text.slice(0, 2000))}</p>`),
            headers: m.messageId ? { "In-Reply-To": m.messageId, References: m.messageId } : undefined });
          if (!r.ok) return json({ error: "mail_failed" }, 502);
          m.replies = [...(m.replies || []), { t: Date.now(), text }]; m.done = true; m.outcome = "Answered by your team";
        }
        await s.setJSON(k, m); return json({ email: { ...m, key: k } });
      }
      case "templates": return json({ templates: (await ls.get("config/templates", { type: "json" })) || DEFAULT_TEMPLATES });
      case "templates-save": {
        const list = (Array.isArray(b.templates) ? b.templates : []).map((x) => [clean(x && x[0], 60), clean(x && x[1], 1500)]).filter((x) => x[1]).slice(0, 60);
        await ls.setJSON("config/templates", list); return json({ templates: list });
      }
      case "email": {
        const to = clean(b.to, 120), subject = clean(b.subject, 160), message = clean(b.message, 6000);
        if (!validEmail(to) || !subject || !message) return json({ error: "missing_details" }, 400);
        if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
        const r = await sendMail({ to, replyTo: CARE_EMAIL(), subject,
          html: layout(subject, `<p style="font-size:14px;line-height:1.6">${para(message)}</p><p style="font-size:14px;line-height:1.6">Warm regards,<br>Zarel Customer Care</p>`) });
        if (r.ok && b.ticketId) {
          const k = `ticket/${clean(b.ticketId, 30)}`; const t = await ts.get(k, { type: "json" });
          if (t) { t.replies = [...(t.replies || []), { t: Date.now(), text: message }]; t.status = "replied"; t.updated = Date.now(); await ts.setJSON(k, t); }
        }
        return r.ok ? json({ ok: true }) : json({ error: "mail_failed" }, 502);
      }
      case "suggest": {
        if (!process.env.ANTHROPIC_API_KEY) return json({ error: "ai_not_configured" }, 503);
        let ctx = clean(b.context, 8000);
        if (b.chatId) ctx = await chatText(ls, clean(b.chatId, 40));
        if (!ctx) return json({ error: "empty" }, 400);
        const tpl = ((await ls.get("config/templates", { type: "json" })) || DEFAULT_TEMPLATES).map((t) => `- ${t[1]}`).join("\n");
        const res = await new Anthropic().messages.create({ model: "claude-haiku-5-5", max_tokens: 400,
          system: `You draft replies for Zarel Customer Care. Zarel is an Australian-based luxury fashion house (women, men, dresses, wedding and Asoebi, bubu gowns, bags, slides, shoes, sunglasses, jewellery, hair & wigs). Write ONE reply the team member can send as-is: warm, short (2–5 sentences), Australian English, no sign-off name, no placeholders unless a fact is truly unknown (then use [brackets]). Never invent order details, prices or dates that aren't in the conversation. Never give out a phone number or WhatsApp. Facts you may use:\n${tpl}`,
          messages: [{ role: "user", content: `${b.chatId ? "Live chat so far" : "Customer request"}:\n\n${ctx}\n\nDraft the team's next reply.` }] });
        return json({ reply: (res.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim() });
      }
      case "rewards": return json({ subscribers: await allSubs() });
      case "reward-update": case "reward-log": case "reward-gift": case "reward-gift-update": {
        const s = subs(), k = `sub/${clean(b.contact, 120)}`; const r = await s.get(k, { type: "json" });
        if (!r) return json({ error: "not_found" }, 404);
        r.log = r.log || []; r.gifts = r.gifts || [];
        if (b.action === "reward-update") {
          if (b.handle !== undefined) r.handle = clean(b.handle, 80);
          if (b.notes !== undefined) r.notes = clean(b.notes, 2000);
          if (b.consent !== undefined) r.consent = b.consent === true;
          if (b.unsubscribed !== undefined) r.unsubscribed = b.unsubscribed === true;
        } else if (b.action === "reward-log") {
          if (b.remove) r.log = r.log.filter((a) => a.t !== Number(b.remove));
          else {
            if (!ACTIVITY.includes(b.kind)) return json({ error: "bad_request" }, 400);
            if (b.kind === "featured" && !r.consent) return json({ error: "no_permission" }, 400);
            r.log = [...r.log, { t: Date.now(), kind: b.kind, note: clean(b.note, 200) }].slice(-200);
          }
        } else if (b.action === "reward-gift") {
          if (r.unsubscribed) return json({ error: "unsubscribed" }, 400);
          const item = clean(b.item, 120); if (!item) return json({ error: "missing_details" }, 400);
          r.gifts = [...r.gifts, { id: Date.now(), t: Date.now(), item, occasion: clean(b.occasion, 30), sent: null }];
        } else {
          const g = r.gifts.find((x) => x.id === Number(b.id)); if (!g) return json({ error: "not_found" }, 404);
          if (b.remove) r.gifts = r.gifts.filter((x) => x !== g); else g.sent = b.sent ? Date.now() : null;
        }
        r.updated = Date.now();
        await s.setJSON(k, r); return json({ subscriber: shown(r) });
      }
      case "returns": {
        const s = accountsStore();
        const { blobs } = await s.list({ prefix: "returns/" });
        const rets = [];
        for (const bl of blobs) { const r = await s.get(bl.key, { type: "json" }); if (r) rets.push(r); }
        rets.sort((a, c) => (c.updated || c.created) - (a.updated || a.created));
        return json({ returns: rets });
      }
      case "return-update": {
        const s = accountsStore();
        const code = clean(b.code, 60).toUpperCase();
        const k = `returns/${code}`; const r = await s.get(k, { type: "json" });
        if (!r) return json({ error: "not_found" }, 404);
        if (b.status && RETURN_STATUSES[b.status]) {
          r.status = b.status;
          r.history = [...(r.history || []), { status: b.status, t: Date.now(), note: clean(b.note, 500) || "" }];
        }
        if (b.outcome !== undefined) r.outcome = clean(b.outcome, 500);
        r.updated = Date.now();
        await s.setJSON(k, r);
        if (b.notify !== false && mailReady() && r.email && b.status && RETURN_STATUSES[b.status]) {
          sendMail({ to: r.email, replyTo: CARE_EMAIL(),
            subject: `Return ${r.returnCode} update: ${RETURN_STATUSES[r.status]}`,
            html: layout("Return update", `<p style="font-size:14px;line-height:1.6">Your return <b>${esc(r.returnCode)}</b> for order <b>${esc(r.orderNo)}</b> has been updated.</p>
              <p style="font-size:14px"><b>Status:</b> ${esc(RETURN_STATUSES[r.status])}</p>
              ${r.outcome ? `<p style="font-size:14px"><b>Outcome:</b> ${esc(r.outcome)}</p>` : ""}
              ${b.note ? `<p style="font-size:14px;color:#8f8a85">${esc(b.note)}</p>` : ""}
              <p style="font-size:13px;margin-top:16px;color:#8f8a85">Track your return any time at zarelfashion.com/returns.html</p>`)
          }).catch(() => {});
        }
        return json({ ret: r });
      }
      case "export": {
        const kind = b.kind;
        if (kind === "tickets") return json({ rows: (await allTickets()).map((t) => ({ ticket: t.ticket, created: new Date(t.created).toISOString(), status: t.status, name: t.name, email: t.email, order: t.order, topic: t.topic, message: t.message, replies: (t.replies || []).length, notes: t.notes || "" })) });
        if (kind === "orders") return json({ rows: (await allOrders()).map((o) => ({ order: o.orderNo, created: new Date(o.created).toISOString(), status: STATUS_LABEL[o.status] || o.status, name: o.name, email: o.email, phone: o.phone || "", items: (o.items || []).map((i) => `${i.qty} x ${i.name}${i.opts ? " (" + i.opts + ")" : ""}`).join("; "), subtotal: o.subtotal, shipping: o.shipping, total: o.total, city: o.address ? `${o.address.city} ${o.address.state} ${o.address.postcode}` : "", tracking: o.tracking ? `${o.tracking.carrier} ${o.tracking.number}` : "" })) });
        if (kind === "rewards") return json({ rows: (await allSubs()).map((r) => ({ contact: r.contact, joined: new Date(r.joined).toISOString(), progress: r.stage, handle: r.handle || "", activities: r.log.length, may_feature: r.consent ? "yes" : "no", gifts: r.gifts.map((g) => `${g.item}${g.occasion ? " (" + g.occasion + ")" : ""} - ${g.sent ? "sent " + new Date(g.sent).toISOString().slice(0, 10) : "to send"}`).join("; "), notes: r.notes || "" })) });
        if (kind === "emails") return json({ rows: (await allMail(500)).map((m) => ({ received: new Date(m.t).toISOString(), from: m.from, email: m.email, subject: m.subject, done: m.done ? "yes" : "no", outcome: m.outcome, message: m.text })) });
        if (kind === "chats") return json({ rows: (await allChats(ls, 500)).map((c) => ({ chat: c.id, started: new Date(c.created).toISOString(), name: c.name, email: c.email, closed: c.closed ? "yes" : "no", rating: c.rating ? c.rating.stars : "", comment: c.rating ? c.rating.comment : "" })) });
        if (kind === "customers") {
          const map = new Map();
          const add = (email, name, field, t) => { if (!email) return; const k = email.toLowerCase(); const r = map.get(k) || { email: k, name: "", orders: 0, spent: 0, tickets: 0, chats: 0, last: 0 }; if (name && !r.name) r.name = name; r[field]++; r.last = Math.max(r.last, t || 0); map.set(k, r); return r; };
          for (const o of await allOrders()) { const r = add(o.email, o.name, "orders", o.created); if (r && !["pending", "cancelled"].includes(o.status)) r.spent += Number(o.total || 0); }
          for (const t of await allTickets()) add(t.email, t.name, "tickets", t.created);
          for (const c of await allChats(ls, 500)) add(c.email, c.name, "chats", c.created);
          return json({ rows: [...map.values()].sort((a, c) => c.last - a.last).map((r) => ({ ...r, spent: r.spent.toFixed(2), last: r.last ? new Date(r.last).toISOString() : "" })) });
        }
        return json({ error: "bad_kind" }, 400);
      }
      case "2fa-status": { const t = await getTotp(ls); return json({ on: !!(t && t.on), email: deskEmail(), hasPassword: !!Netlify.env.get("AGENT_PASSWORD") }); }
      case "2fa-setup": {
        const cur = await getTotp(ls); if (cur && cur.on) return json({ error: "already_on" }, 409);
        const secret = newTotpSecret();
        await ls.setJSON("config/totp", { on: false, secret, t: Date.now() });
        const label = encodeURIComponent(`Zarel Desk:${deskEmail()}`);
        return json({ secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("Zarel Desk")}&digits=6&period=30` });
      }
      case "2fa-confirm": {
        const cur = await getTotp(ls); if (!cur || !cur.secret) return json({ error: "no_setup" }, 400);
        if (!totpOk(cur.secret, b.code)) return json({ error: "wrong_code" }, 400);
        await ls.setJSON("config/totp", { ...cur, on: true, t: Date.now() }); return json({ on: true });
      }
      case "2fa-off": {
        const cur = await getTotp(ls); if (!cur || !cur.on) return json({ on: false });
        if (!totpOk(cur.secret, b.code)) return json({ error: "wrong_code" }, 400);
        await ls.delete("config/totp"); return json({ on: false });
      }
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("desk error", e && e.message);
    return json({ error: "server_error" }, 500);
  }
};

export const config = { path: "/api/desk", method: ["POST"], rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] } };
