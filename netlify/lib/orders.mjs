// Order records (Netlify Blobs "accounts" store) + Stripe status checks
import { store, emailKey } from "./session.mjs";
import { randomInt } from "node:crypto";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "./mail.mjs";

export const ORDER_PREFIX = "ZFH-11020";
const RC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newReturnCode(orderNo) {
  let code = ""; for (let i = 0; i < 6; i++) code += RC[randomInt(0, RC.length)];
  return `RET-${orderNo}-${code}`;
}
/** New unique order number: ZFH-11020 followed by 4 digits (e.g. ZFH-110204821). */
export async function newOrderNo(s = store()) {
  for (let i = 0; i < 20; i++) {
    const no = ORDER_PREFIX + String(randomInt(0, 10000)).padStart(4, "0");
    const { modified } = await s.set(`orderno/${no}`, "reserved", { onlyIfNew: true });
    if (modified) return no;
  }
  return ORDER_PREFIX + String(Date.now()).slice(-6);
}
export const STATUS_LABEL = { pending: "Awaiting payment", paid: "Order confirmed", processing: "Being prepared", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
export function trackUrl(o) {
  const t = o.tracking || {};
  if (!t.number) return "";
  if (t.url) return t.url;
  if (/startrack/i.test(t.carrier || "")) return `https://startrack.com.au/track/details/${encodeURIComponent(t.number)}`;
  if (/dhl/i.test(t.carrier || "")) return `https://www.dhl.com/au-en/home/tracking.html?tracking-id=${encodeURIComponent(t.number)}`;
  return `https://auspost.com.au/mypost/track/details/${encodeURIComponent(t.number)}`;
}
/** Team update: status and/or tracking. Emails the customer when shipped or delivered. */
export async function updateOrderStatus(orderNo, upd, s = store()) {
  const sid = await s.get(`orderno/${orderNo}`);
  if (!sid || sid === "reserved") return null;
  let o = await s.get(`orders/${sid}`, { type: "json" });
  if (!o) return null;
  const before = o.status;
  if (upd.status && STATUS_LABEL[upd.status]) o.status = upd.status;
  if (upd.tracking) o.tracking = { carrier: String(upd.tracking.carrier || "Australia Post").slice(0, 40), number: String(upd.tracking.number || "").trim().slice(0, 60), url: String(upd.tracking.url || "").trim().slice(0, 300) };
  o.history = [...(o.history || []), { status: o.status, t: Date.now() }].slice(-20);
  if (o.status === "shipped" && !o.shippedAt) o.shippedAt = Date.now();
  if (o.status === "delivered" && !o.deliveredAt) o.deliveredAt = Date.now();
  await saveOrder(o, s);
  if (o.status !== before && (o.status === "shipped" || o.status === "delivered") && mailReady()) {
    const link = trackUrl(o);
    const body = o.status === "shipped"
      ? `<p style="font-size:14px;line-height:1.6">Good news, ${esc(o.name.split(" ")[0])}! Your order <b>${esc(o.orderNo)}</b> is on its way${o.tracking && o.tracking.number && o.tracking.carrier !== "Other" ? ` with <b>${esc(o.tracking.carrier)}</b>` : ""}.</p>
         ${o.tracking && o.tracking.number ? `<p style="font-size:14px">${esc(o.tracking.carrier)} tracking number: <b>${esc(o.tracking.number)}</b></p>${link ? `<p><a href="${esc(link)}" style="display:inline-block;background:#f07228;color:#fff;padding:12px 22px;text-decoration:none;letter-spacing:2px;font-size:12px">TRACK YOUR PARCEL</a></p>` : ""}` : ""}`
      : `<p style="font-size:14px;line-height:1.6">Your order <b>${esc(o.orderNo)}</b> has been delivered. We hope you love it! Questions? Just reply to this email.</p>`;
    sendMail({ to: o.email, replyTo: CARE_EMAIL(), subject: o.status === "shipped" ? `Your Zarel order ${o.orderNo} has shipped` : `Your Zarel order ${o.orderNo} has been delivered`,
      html: layout(o.status === "shipped" ? "Your order is on its way" : "Delivered", body) }).catch(() => {});
  }
  return o;
}
/** Shopper-safe view of an order (no full address or phone). */
export function publicOrder(o) {
  return { orderNo: o.orderNo, returnCode: o.returnCode || "", status: o.status, label: STATUS_LABEL[o.status] || o.status, created: o.created, paidAt: o.paidAt, shippedAt: o.shippedAt, deliveredAt: o.deliveredAt,
    items: o.items, subtotal: o.subtotal, shipping: o.shipping, total: o.total, city: o.address && `${o.address.city} ${o.address.state}`,
    tracking: o.tracking && o.tracking.number ? { carrier: o.tracking.carrier, number: o.tracking.number, url: trackUrl(o) } : null };
}

export async function stripeGet(path) {
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return null;
  const r = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${key}` } });
  return r.ok ? r.json() : null;
}
export async function saveOrder(o, s = store()) {
  await s.setJSON(`orders/${o.sessionId}`, o);
  if (o.orderNo) await s.set(`orderno/${o.orderNo}`, o.sessionId);
  await s.setJSON(`uorders/${emailKey(o.email)}/${o.key}`, o);
}
/** Members' welcome offer: 10% off their first order. */
export const MEMBER_FIRST_ORDER_RATE = 0.10;
const COUNTS = ["paid", "processing", "shipped", "delivered"];
/** True if any of these account keys already has a paid order (pending/cancelled orders don't count). */
export async function hasPaidOrder(keys, s = store()) {
  for (const k of [...new Set(keys.filter(Boolean))]) {
    const { blobs } = await s.list({ prefix: `uorders/${k}/` });
    for (const b of blobs) { const o = await s.get(b.key, { type: "json" }); if (o && COUNTS.includes(o.status)) return true; }
  }
  return false;
}
/** Re-check a pending order with Stripe and mark it paid if payment went through. */
export async function refreshOrder(o, s = store()) {
  if (!o || o.status !== "pending") return o;
  const sess = await stripeGet(`checkout/sessions/${encodeURIComponent(o.sessionId)}`);
  if (sess && sess.payment_status === "paid") { o = { ...o, status: "paid", paidAt: Date.now() }; await saveOrder(o, s); }
  else if (sess && sess.status === "expired") { o = { ...o, status: "cancelled" }; await saveOrder(o, s); }
  return o;
}
