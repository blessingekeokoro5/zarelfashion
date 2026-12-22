// Customer Care desk sign-in, shared by /api/live and /api/desk.
//   Sign in with DESK_EMAIL (default: CARE_EMAIL / zarelfashion@hotmail.com) + AGENT_PASSWORD (Netlify env vars),
//   plus a 6-digit code from an authenticator app once two-step sign-in is turned on.
//   While the site uses Netlify team login, anyone signed in to the Netlify team can open the desk without a password.
// Desk tokens are "<expiry>.<hmac>", signed with a secret kept in the "livechat" Blobs store.
import { getStore } from "@netlify/blobs";
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

export const deskStore = () => getStore({ name: "livechat", consistency: "strong" });
export const deskEmail = () => (Netlify.env.get("DESK_EMAIL") || Netlify.env.get("CARE_EMAIL") || "zarelfashion@hotmail.com").trim().toLowerCase();

export async function deskSecret(s = deskStore()) {
  let v = await s.get("config/secret");
  if (!v) { await s.set("config/secret", randomBytes(32).toString("hex"), { onlyIfNew: true }); v = await s.get("config/secret"); }
  return v;
}
const sign = (exp, secret) => createHmac("sha256", secret).update("zarell-desk:" + exp).digest("hex");
export const same = (a, b) => { a = String(a); b = String(b); return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b)); };

export async function issueToken(s = deskStore(), hours = 12) {
  const exp = String(Date.now() + hours * 3600_000);
  return `${exp}.${sign(exp, await deskSecret(s))}`;
}
export async function tokenOk(tok, s = deskStore()) {
  const [exp, mac] = String(tok || "").split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  return same(mac, sign(exp, await deskSecret(s)));
}
export const bearer = (req) => (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
export const agentOk = (req, s) => tokenOk(bearer(req), s);

/* ---------- two-step sign-in (TOTP, RFC 6238) ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret() {
  const buf = randomBytes(20); let bits = "", out = "";
  for (const b of buf) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}
function b32decode(s) {
  let bits = "";
  for (const c of String(s).replace(/=+$/, "").toUpperCase()) { const v = B32.indexOf(c); if (v < 0) continue; bits += v.toString(2).padStart(5, "0"); }
  const bytes = []; for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
export function totp(secret, t = Date.now(), step = 30) {
  const ctr = Buffer.alloc(8); ctr.writeBigUInt64BE(BigInt(Math.floor(t / 1000 / step)));
  const h = createHmac("sha1", b32decode(secret)).update(ctr).digest();
  const o = h[h.length - 1] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000)).padStart(6, "0");
}
export function totpOk(secret, code) {
  code = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code) || !secret) return false;
  return [-1, 0, 1].some((w) => same(totp(secret, Date.now() + w * 30_000), code));
}
export const getTotp = async (s = deskStore()) => (await s.get("config/totp", { type: "json" })) || null;

/* ---------- password + "Forgot password?" ---------- */
// A password chosen through reset is stored only as a salted hash and replaces AGENT_PASSWORD.
// Changing AGENT_PASSWORD in Netlify afterwards takes over again (the way back in if email is unavailable).
const hashPw = (pw, salt) => scryptSync(String(pw), salt, 32).toString("hex");
async function savedPassword(s) {
  const v = await s.get("config/password", { type: "json" });
  const env = Netlify.env.get("AGENT_PASSWORD") || "";
  return v && v.env === hashPw(env, v.salt) ? v : null;
}
async function passwordOk(pw, s) {
  const v = await savedPassword(s);
  return v ? same(hashPw(pw, v.salt), v.hash) : same(pw, Netlify.env.get("AGENT_PASSWORD"));
}

const CODE_MS = 15 * 60_000;
/** Makes a one-time reset code. Returns null if one was sent in the last minute, or 5 were sent this hour. */
export async function newResetCode(s = deskStore()) {
  const now = Date.now(), cur = await s.get("config/reset", { type: "json" });
  const sent = ((cur && cur.sent) || []).filter((t) => now - t < 3600_000);
  if (sent.length >= 5 || sent.some((t) => now - t < 60_000)) return null;
  const code = String(randomInt(0, 100_000_000)).padStart(8, "0"), salt = randomBytes(16).toString("hex");
  await s.setJSON("config/reset", { salt, hash: hashPw(code, salt), exp: now + CODE_MS, tries: 0, sent: [...sent, now] });
  return code;
}

/** Sets a new password from an emailed code (and the authenticator code when two-step is on). */
export async function resetPassword(body, s = deskStore()) {
  const r = await s.get("config/reset", { type: "json" });
  if (!r || !r.hash || r.exp < Date.now() || r.tries >= 5) return { error: "code_expired", status: 400 };
  const pw = String(body.password || "");
  if (pw.length < 12 || pw.length > 200) return { error: "weak_password", status: 400 };
  const two = await getTotp(s);
  if (two && two.on && !body.totp) return { error: "totp_required", status: 400 };
  const codeOk = same(hashPw(String(body.code || "").replace(/\s/g, ""), r.salt), r.hash);
  if (!codeOk || (two && two.on && !totpOk(two.secret, body.totp))) {
    await s.setJSON("config/reset", { ...r, tries: r.tries + 1 });
    return { error: "wrong_code", status: 400 };
  }
  const salt = randomBytes(16).toString("hex");
  await s.setJSON("config/password", { salt, hash: hashPw(pw, salt), env: hashPw(Netlify.env.get("AGENT_PASSWORD") || "", salt), t: Date.now() });
  await s.setJSON("config/reset", { sent: r.sent }); // code is single-use
  await s.set("config/secret", randomBytes(32).toString("hex")); // signs out every open desk session
  await s.delete(`login-fail/${Math.floor(Date.now() / 900_000)}`);
  return { ok: true };
}

/** Checks a sign-in attempt. Returns { ok, who } or { error, status }. */
export async function checkLogin(body, context, s = deskStore()) {
  const user = context && context.user;
  const two = await getTotp(s);
  const pwSecret = Netlify.env.get("AGENT_PASSWORD");
  if (body.password || body.email) {
    if (!pwSecret) return { error: "desk_not_configured", status: 503 };
    // Slow down password guessing: more than 10 failed attempts in 15 minutes locks sign-in for the rest of that window.
    const win = `login-fail/${Math.floor(Date.now() / 900_000)}`;
    const fails = Number(await s.get(win)) || 0;
    if (fails >= 10) return { error: "too_many_attempts", status: 429 };
    const fail = async (error) => { await s.set(win, String(fails + 1)); return { error, status: 401 }; };
    const emailOk = !body.email || same(String(body.email).trim().toLowerCase(), deskEmail());
    if (!emailOk || !(await passwordOk(String(body.password || ""), s))) return fail("wrong_password");
    if (two && two.on && !body.code) return { error: "code_required", status: 401 };
    if (two && two.on && !totpOk(two.secret, body.code)) return fail("wrong_code");
    return { ok: true, who: deskEmail() };
  }
  if (user && user.id) return { ok: true, who: user.email || "Netlify team" };
  return { error: pwSecret ? "password_required" : "desk_not_configured", status: 401 };
}
