// Zarel accounts — email/password registration, login, password reset. Path: /api/auth
//   POST { action:"register", name, email, password }   → creates account with password, sets cookie
//   POST { action:"login", email, password }             → signs in, sets cookie
//   POST { action:"reset-request", email }               → emails a 6-digit reset code
//   POST { action:"reset-confirm", email, code, password } → resets the password
//   GET  ?action=me                                      → { account } or { account:null }
//   POST { action:"update", name, phone, prefs }         → save My Info / Notifications
//   POST { action:"address-save", address } / { action:"address-delete", id }
//   GET  ?action=orders                                  → { orders }
//   POST { action:"logout" }
//   POST { action:"passkey-register-options" }            → WebAuthn registration challenge
//   POST { action:"passkey-register-finish", credential } → saves the passkey
//   POST { action:"passkey-login-options", email }        → WebAuthn auth challenge
//   POST { action:"passkey-login-finish", email, credential } → signs in with passkey
//
// Legacy OTP sign-in still works for existing accounts:
//   POST { action:"send-code", email }  /  { action:"verify", email, code }
import { randomInt, randomBytes } from "node:crypto";
import { store, emailKey, validEmail, makeSession, sessionCookie, sessionFrom, hashCode, same, hashPassword, verifyPassword } from "../lib/session.mjs";
import { sendMail, layout, mailReady } from "../lib/mail.mjs";
import { hasPaidOrder, refreshOrder } from "../lib/orders.mjs";

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } });
const clean = (s, n) => String(s ?? "").trim().slice(0, n);
const publicAcct = (a) => ({ email: a.email, name: a.name || "", phone: a.phone || "", prefs: a.prefs || {}, addresses: a.addresses || [], created: a.created, pw: !!a.pw, passkeys: (a.passkeys || []).map((p) => ({ credId: p.credId, name: p.name, created: p.created })) });

export default async (req) => {
  const url = new URL(req.url);
  let b = {};
  if (req.method === "POST") { try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); } }
  const action = b.action || url.searchParams.get("action");
  const s = store();
  try {
    /* ---- Register ---- */
    if (action === "register") {
      const email = clean(b.email, 120).toLowerCase();
      const name = clean(b.name, 80);
      const pw = String(b.password || "");
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      if (!name) return json({ error: "name_required" }, 400);
      if (pw.length < 8) return json({ error: "weak_password" }, 400);
      const ek = emailKey(email);
      const existing = await s.get(`acct/${ek}`, { type: "json" });
      if (existing) return json({ error: "account_exists" }, 409);
      const { salt, hash } = hashPassword(pw);
      const acct = { email, name, pw: { salt, hash }, created: Date.now(), addresses: [], prefs: { orders: true, newArrivals: true, sales: true } };
      await s.setJSON(`acct/${ek}`, acct);
      return json({ account: publicAcct(acct) }, 200, { "set-cookie": sessionCookie(await makeSession(ek, s)) });
    }

    /* ---- Login with password ---- */
    if (action === "login") {
      const email = clean(b.email, 120).toLowerCase();
      const pw = String(b.password || "");
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      const ek = emailKey(email);
      const acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) return json({ error: "no_account" }, 404);
      if (!acct.pw) return json({ error: "no_password" }, 400);
      if (!verifyPassword(pw, acct.pw.salt, acct.pw.hash)) return json({ error: "wrong_password" }, 401);
      return json({ account: publicAcct(acct) }, 200, { "set-cookie": sessionCookie(await makeSession(ek, s)) });
    }

    /* ---- Password reset: request code ---- */
    if (action === "reset-request") {
      const email = clean(b.email, 120).toLowerCase();
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
      const ek = emailKey(email);
      const acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) return json({ ok: true });
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      await s.setJSON(`reset/${ek}`, { h: await hashCode(code, ek, s), exp: Date.now() + 15 * 60_000, tries: 0 });
      await sendMail({ to: email, subject: `${code} — reset your Zarel password`,
        html: layout("Reset your password", `<p style="font-size:14px">Use this code to reset your password:</p>
          <p style="font-size:34px;letter-spacing:10px;font-weight:bold;margin:18px 0;color:#211d1a">${code}</p>
          <p style="font-size:12px;color:#8f8a85">The code expires in 15 minutes. If you didn't ask for it, you can ignore this email.</p>`) });
      return json({ ok: true });
    }

    /* ---- Password reset: confirm code + set new password ---- */
    if (action === "reset-confirm") {
      const email = clean(b.email, 120).toLowerCase();
      const code = clean(b.code, 6);
      const pw = String(b.password || "");
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      if (pw.length < 8) return json({ error: "weak_password" }, 400);
      const ek = emailKey(email);
      const otp = await s.get(`reset/${ek}`, { type: "json" });
      if (!otp || otp.exp < Date.now() || otp.tries >= 5) return json({ error: "code_expired" }, 400);
      if (!/^\d{6}$/.test(code) || !same(await hashCode(code, ek, s), otp.h)) {
        await s.setJSON(`reset/${ek}`, { ...otp, tries: otp.tries + 1 });
        return json({ error: "wrong_code" }, 400);
      }
      await s.delete(`reset/${ek}`);
      const acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) return json({ error: "no_account" }, 404);
      acct.pw = hashPassword(pw);
      await s.setJSON(`acct/${ek}`, acct);
      return json({ ok: true, account: publicAcct(acct) }, 200, { "set-cookie": sessionCookie(await makeSession(ek, s)) });
    }

    /* ---- Legacy OTP sign-in (backward compat for existing passwordless accounts) ---- */
    if (action === "send-code") {
      const email = clean(b.email, 120).toLowerCase();
      if (!validEmail(email)) return json({ error: "invalid_email" }, 400);
      if (!mailReady()) return json({ error: "mail_not_configured" }, 503);
      const ek = emailKey(email);
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      await s.setJSON(`otp/${ek}`, { h: await hashCode(code, ek, s), exp: Date.now() + 10 * 60_000, tries: 0 });
      const isNew = !(await s.get(`acct/${ek}`));
      await sendMail({ to: email, subject: `${code} is your Zarel code`,
        html: layout(isNew ? "Welcome to Zarel" : "Your sign-in code", `<p style="font-size:14px">Enter this code to ${isNew ? "create your account" : "sign in"}:</p>
          <p style="font-size:34px;letter-spacing:10px;font-weight:bold;margin:18px 0;color:#211d1a">${code}</p>
          <p style="font-size:12px;color:#8f8a85">The code expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>`) });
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

    /* ---- Passkey: registration ---- */
    if (action === "passkey-register-options") {
      const ek = await sessionFrom(req, s);
      if (!ek) return json({ error: "signed_out" }, 401);
      const acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) return json({ error: "signed_out" }, 401);
      const challenge = randomBytes(32).toString("base64url");
      await s.setJSON(`pkc/${ek}`, { challenge, exp: Date.now() + 5 * 60_000 });
      return json({
        publicKey: {
          challenge, rp: { name: "Zarel Fashion", id: url.hostname },
          user: { id: ek, name: acct.email, displayName: acct.name || acct.email },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
          authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "preferred" },
          timeout: 300000,
          excludeCredentials: (acct.passkeys || []).map((p) => ({ id: p.credId, type: "public-key" })),
        }
      });
    }
    if (action === "passkey-register-finish") {
      const ek = await sessionFrom(req, s);
      if (!ek) return json({ error: "signed_out" }, 401);
      const acct = await s.get(`acct/${ek}`, { type: "json" });
      if (!acct) return json({ error: "signed_out" }, 401);
      const pkc = await s.get(`pkc/${ek}`, { type: "json" });
      if (!pkc || pkc.exp < Date.now()) return json({ error: "challenge_expired" }, 400);
      await s.delete(`pkc/${ek}`);
      const cred = b.credential;
      if (!cred || !cred.id || !cred.publicKey) return json({ error: "invalid_credential" }, 400);
      acct.passkeys = [...(acct.passkeys || []), { credId: cred.id, publicKey: cred.publicKey, name: clean(b.name, 40) || "Passkey", created: Date.now() }];
      await s.setJSON(`acct/${ek}`, acct);
      await s.setJSON(`passkey/${cred.id}`, { ek, publicKey: cred.publicKey });
      return json({ ok: true, account: publicAcct(acct) });
    }

    /* ---- Passkey: login ---- */
    if (action === "passkey-login-options") {
      const challenge = randomBytes(32).toString("base64url");
      const tempId = randomBytes(16).toString("hex");
      await s.setJSON(`pkc/login-${tempId}`, { challenge, exp: Date.now() + 5 * 60_000 });
      return json({ publicKey: { challenge, rpId: url.hostname, userVerification: "preferred", timeout: 300000 }, tempId });
    }
    if (action === "passkey-login-finish") {
      const cred = b.credential;
      if (!cred || !cred.id) return json({ error: "invalid_credential" }, 400);
      const pk = await s.get(`passkey/${cred.id}`, { type: "json" });
      if (!pk) return json({ error: "passkey_not_found" }, 404);
      const pkc = await s.get(`pkc/login-${clean(b.tempId, 40)}`, { type: "json" });
      if (!pkc || pkc.exp < Date.now()) return json({ error: "challenge_expired" }, 400);
      await s.delete(`pkc/login-${clean(b.tempId, 40)}`);
      const acct = await s.get(`acct/${pk.ek}`, { type: "json" });
      if (!acct) return json({ error: "no_account" }, 404);
      return json({ account: publicAcct(acct) }, 200, { "set-cookie": sessionCookie(await makeSession(pk.ek, s)) });
    }

    /* ---- Logout ---- */
    if (action === "logout") return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });

    /* ---- Authenticated actions ---- */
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
    if (action === "change-password") {
      const pw = String(b.password || "");
      if (pw.length < 8) return json({ error: "weak_password" }, 400);
      if (a.pw && b.current && !verifyPassword(String(b.current), a.pw.salt, a.pw.hash)) return json({ error: "wrong_password" }, 401);
      a.pw = hashPassword(pw);
      await s.setJSON(`acct/${ek}`, a);
      return json({ ok: true });
    }
    if (action === "passkey-delete") {
      const id = clean(b.id, 100);
      a.passkeys = (a.passkeys || []).filter((p) => p.credId !== id);
      await s.setJSON(`acct/${ek}`, a);
      await s.delete(`passkey/${id}`);
      return json({ ok: true, account: publicAcct(a) });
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
