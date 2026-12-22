// Track an order — GET /api/track?order=ZFH-11020…&email=…
// The email must match the order's email, so order numbers alone can't be used to look up other people's orders.
import { getStore } from "@netlify/blobs";
import { store } from "../lib/session.mjs";
import { refreshOrder, publicOrder, ORDER_PREFIX } from "../lib/orders.mjs";

const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });

export default async (req) => {
  const url = new URL(req.url);
  const no = String(url.searchParams.get("order") || "").trim().toUpperCase().replace(/\s+/g, "");
  const email = String(url.searchParams.get("email") || "").trim().toLowerCase();
  // Made-to-order (MO-) and gift packaging (GP-) requests are tracked by their reference number
  if (/^(MO|GP)-\d{6}-\d{4}$/.test(no) && email) {
    const t = await getStore({ name: "tickets", consistency: "strong" }).get(`ticket/${no}`, { type: "json" });
    if (!t || String(t.email).toLowerCase() !== email) return json({ error: "not_found" }, 404);
    return json({ request: { ref: t.ticket, created: t.created, stage: t.stage || "received", shippingFee: t.shippingFee || "", parcel: t.parcel || "" } });
  }
  if (!no.startsWith(ORDER_PREFIX) || !/^ZFH-\d{6,14}$/.test(no) || !email) return json({ error: "invalid" }, 400);
  const s = store();
  const sid = await s.get(`orderno/${no}`);
  if (!sid || sid === "reserved") return json({ error: "not_found" }, 404);
  let o = await s.get(`orders/${sid}`, { type: "json" });
  if (!o || o.email !== email) return json({ error: "not_found" }, 404);
  o = await refreshOrder(o, s);
  return json({ order: publicOrder(o) });
};

export const config = { path: "/api/track", method: "GET", rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] } };
