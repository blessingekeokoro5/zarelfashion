// Shared helpers for customer accounts — used by auth.mjs and checkout.mjs
import { getStore } from "@netlify/blobs";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const store = () => getStore({ name: "accounts", consistency: "strong" });
export const emailKey = (email) => createHash("sha256").update(String(email).trim().toLowerCase()).digest("hex").slice(0, 32);
export const validEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(e || "").trim());

// Signing secret: AUTH_SECRET env var if set, otherwise a random secret created once and kept in Blobs.
let cached = null;
export async function secret(s = store()) {
  if (cached) return cached;
  const env = Netlify.env.get("AUTH_SECRET");
  if (env) return (cached = env);
  let v = await s.get("config/secret");
  if (!v) { await s.set("config/secret", randomBytes(32).toString("hex"), { onlyIfNew: true }); v = await s.get("config/secret"); }
  return (cached = v);
}
const mac = (data, key) => createHmac("sha256", key).update(data).digest("hex");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function makeSession(ek, s) {
  const exp = Date.now() + 30 * 24 * 3600_000;
  const val = `${ek}.${exp}`;
  return `${val}.${mac(val, await secret(s))}`;
}
export function sessionCookie(value, maxAge = 30 * 24 * 3600) {
  return `zarell_session=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
/** Returns the signed-in account key (email hash) or null. */
export async function sessionFrom(req, s = store()) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)zarell_session=([^;]+)/);
  if (!m) return null;
  const [ek, exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!ek || !exp || !sig || Number(exp) < Date.now()) return null;
  return same(sig, mac(`${ek}.${exp}`, await secret(s))) ? ek : null;
}
export const hashCode = async (code, ek, s) => mac(`otp:${ek}:${code}`, await secret(s));
export { same };

export function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(pw), salt, 32).toString("hex");
  return { salt, hash };
}
export function verifyPassword(pw, salt, hash) {
  const h = scryptSync(String(pw), salt, 32).toString("hex");
  return h.length === hash.length && timingSafeEqual(Buffer.from(h), Buffer.from(hash));
}
