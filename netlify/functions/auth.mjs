// Zarel accounts — sign in / sign up with an emailed 6-digit code. Path: /api/auth
//   POST { action:"send-code", email }           → emails a code (valid 10 min)
//   POST { action:"verify", email, code }          → signs in (creates the account if new), sets cookie
//   GET  ?action=me                                → { account } or { account:null }
//   POST { action:"update", name, phone, prefs }   → save My Info / Notifications
//   POST { action:"address-save", address } / { action:"address-delete", id }
//   GET  ?action=orders                            → { orders }
//   POST { action:"logout" }
import { randomInt, randomBytes } from "node:crypto";
import { store, emailKey, validEmail, makeSession, sessionCookie, sessionFrom, hashCode, same } from "../lib/session.mjs";
import { sendMail, layout, mailReady } from "../lib/mail.mjs";
import { hasPaidOrder, refreshOrder } from "../lib/orders.mjs";

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } });
const clean = (s, n) => String(s ?? "").trim().slice(0, n);
const publicAcct = (a) => ({ email: a.email, name: a.name || "", phone: a.phone || "", prefs: a.prefs || {}, addresses: a.addresses || [], created: a.created });

export default async (req) => {
  const url = new URL(req.url);
  let b = {};
  if (req.method === "POST") { try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); } }
  const action = b.action || url.searchParams.get("action");
  const s = store();
  try {
    if (action === "send-code") {
      const email = clean(b.email, 120).toLowerCase();
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
      const ek = emailKey(email);
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      await s.setJSON(`otp/${ek}`, { h: await hashCode(code, ek, s), exp: Date.now() + 10 * 60_000, tries: 0 });
      const isNew = !(await s.get(`acct/${ek}`));
      const sent = await sendMail({ to: email, subject: `${code} is your Zarel code`,
        html: layout(isNew ? "Welcome to Zarel" : "Your sign-in code", `<p style="font-size:14px">Enter this code to ${isNew ? "create your account" : "sign in"}:</p>
          <p style="font-size:34px;letter-spacing:10px;font-weight:bold;margin:18px 0;color:#211d1a">${code}</p>
          <p style="font-size:12px;color:#8f8a85">The code expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>`) });
      if (!sent.ok) return json({ error: "mail_failed" }, 502);
      return json({ ok: true, isNew });
    }
    if (action === "verify") {
      const email = clean(b.email, 120).toLowerCase(), code = clean(b.code, 6);
      const ek = emailKey(email);
      const otp = await s.get(`otp/${ek}`, { type: "json" });
      if (!otp || otp.exp < Date.now() || otp.tries >= 5) return json({ error: "code_expired" }, 400);
      if (!/^\d{6}$/.test(code) || !same(await hashCode(code, ek, s), otp.h)) {
        await s.setJSON(`otp/${ek}`, { ...otp, tries: otp.tries + 1 });
        return json({ error: "wrong_code" }, 400);
      }
      await s.delete(`otp/${ek}`);
      let acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) { acct = { email, name: clean(b.name, 80), created: Date.now(), addresses: [], prefs: { orders: true, newArrivals: true, sales: true } }; await s.setJSON(`acct/${ek}`, acct); }
      return json({ account: publicAcct(acct) }, 200, { "set-cookie": sessionCookie(await makeSession(ek, s)) });
    }
    if (action === "logout") return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });

    const ek = await sessionFrom(req, s);
    if (action === "me") {
      if (!ek) return json({ account: null });
      const a = await s.get(`acct/${ek}`, { type: "json" });
      return json({ account: a ? { ...publicAcct(a), memberOffer: !(await hasPaidOrder([ek], s)) } : null });
    }
    if (!ek) return json({ error: "signed_out" }, 401);
    const a = await s.get(`acct/${ek}`, { type: "json" });
    if (!a) return json({ error: "signed_out" }, 401);

    if (action === "update") {
      if (b.name !== undefined) a.name = clean(b.name, 80);
      if (b.phone !== undefined) a.phone = clean(b.phone, 30);
      if (b.prefs && typeof b.prefs === "object") a.prefs = { orders: !!b.prefs.orders, newArrivals: !!b.prefs.newArrivals, sales: !!b.prefs.sales };
      await s.setJSON(`acct/${ek}`, a);
      return json({ account: publicAcct(a) });
    }
    if (action === "address-save") {
      const x = b.address || {};
      const addr = { id: clean(x.id, 20) || randomBytes(5).toString("hex"), name: clean(x.name, 80), line1: clean(x.line1, 120), line2: clean(x.line2, 120),
        city: clean(x.city, 60), state: clean(x.state, 10), postcode: clean(x.postcode, 10), phone: clean(x.phone, 30), country: "AU" };
      if (!addr.name || !addr.line1 || !addr.city || !addr.state || !/^\d{4}$/.test(addr.postcode)) return json({ error: "incomplete_address" }, 400);
      const list = (a.addresses || []).filter((y) => y.id !== addr.id);
      a.addresses = (x.default ? [addr, ...list] : [...list, addr]).slice(0, 10);
      await s.setJSON(`acct/${ek}`, a);
      return json({ account: publicAcct(a) });
    }
    if (action === "address-delete") {
      a.addresses = (a.addresses || []).filter((y) => y.id !== b.id);
      await s.setJSON(`acct/${ek}`, a);
      return json({ account: publicAcct(a) });
    }
    if (action === "orders") {
      const { blobs } = await s.list({ prefix: `uorders/${ek}/` });
      const keys = blobs.map((x) => x.key).sort().reverse().slice(0, 50);
      const orders = [];
      for (const k of keys) { let o = await s.get(k, { type: "json" }); if (o) { o = await refreshOrder(o, s); orders.push(o); } }
      return json({ orders });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("auth error", e && e.message);
    return json({ error: "server_error" }, 500);
  }
};

export const config = { path: "/api/auth", method: ["GET", "POST"], rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] } };
