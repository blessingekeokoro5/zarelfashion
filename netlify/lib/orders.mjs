// Order records (Netlify Blobs "accounts" store) + Stripe status checks
import { store, emailKey } from "./session.mjs";

export async function stripeGet(path) {
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return null;
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${key}` } });
  return r.ok ? r.json() : null;
}
export async function saveOrder(o, s = store()) {
  await s.setJSON(`orders/${o.sessionId}`, o);
  await s.setJSON(`uorders/${emailKey(o.email)}/${o.key}`, o);
}
/** Re-check a pending order with Stripe and mark it paid if payment went through. */
export async function refreshOrder(o, s = store()) {
  if (!o || o.status !== "pending") return o;
  const sess = await stripeGet(`checkout/sessions/${encodeURIComponent(o.sessionId)}`);
  if (sess && sess.payment_status === "paid") { o = { ...o, status: "paid", paidAt: Date.now() }; await saveOrder(o, s); }
  else if (sess && sess.status === "expired") { o = { ...o, status: "cancelled" }; await saveOrder(o, s); }
  return o;
}
