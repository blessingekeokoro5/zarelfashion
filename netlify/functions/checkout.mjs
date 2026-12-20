// Zarell secure checkout — POST /api/checkout  { items: [{ id, colour, size, qty }] }
// Creates a Stripe Checkout Session and returns its URL. Prices are taken from js/data.js on the
// server, never from the browser. Set STRIPE_SECRET_KEY in Netlify → Site configuration →
// Environment variables (scope "Functions"). Without it, returns 503 and the bag offers to send the order to Customer Care as a ticket.
import catalog from "../../js/data.js";

const { PRODUCTS, ZARELL } = catalog;
const SHIP_FEE = 12;               // AUD, same as the bag page
const SHIP_COUNTRIES = ["AU"];     // add more two-letter country codes to ship abroad, e.g. "NZ", "GB", "US"

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return Response.json({ error: "checkout_not_configured" }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, 50);
  const lines = [];
  for (const it of items) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
    if (!p) return Response.json({ error: "unknown_item" }, { status: 400 });
    const colour = (p.colours || []).some((c) => c.name === it.colour) ? it.colour : "";
    const size = (p.sizes || []).includes(it.size) ? it.size : "";
    lines.push({ p, qty, colour, size });
  }
  if (!lines.length) return Response.json({ error: "empty_cart" }, { status: 400 });

  const origin = new URL(req.url).origin;
  const subtotal = lines.reduce((n, l) => n + l.p.price * l.qty, 0);
  const freeOver = (ZARELL && ZARELL.freeShipOver) || 250;
  const ship = subtotal >= freeOver ? 0 : SHIP_FEE;

  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("success_url", `${origin}/order-success.html?session_id={CHECKOUT_SESSION_ID}`);
  f.set("cancel_url", `${origin}/cart.html`);
  f.set("billing_address_collection", "auto");
  f.set("phone_number_collection[enabled]", "true");
  f.set("allow_promotion_codes", "true");
  SHIP_COUNTRIES.forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  f.set("shipping_options[0][shipping_rate_data][display_name]", ship ? "Express shipping" : "Free express shipping");
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(ship * 100));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "aud");
  lines.forEach((l, i) => {
    const opts = [l.colour, l.size].filter(Boolean).join(" · ");
    f.set(`line_items[${i}][quantity]`, String(l.qty));
    f.set(`line_items[${i}][price_data][currency]`, "aud");
    f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.p.price * 100)));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.p.name);
    f.set(`line_items[${i}][price_data][product_data][description]`, (opts ? opts + " · " : "") + "Imported from overseas");
    f.set(`line_items[${i}][price_data][product_data][metadata][product_id]`, l.p.id);
  });
  f.set("metadata[items]", lines.map((l) => `${l.p.id}x${l.qty}${l.colour ? "/" + l.colour : ""}${l.size ? "/" + l.size : ""}`).join(", ").slice(0, 490));

  try {
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: f.toString(),
    });
    const s = await r.json();
    if (!r.ok || !s.url) { console.error("Stripe error", s && s.error && s.error.message); return Response.json({ error: "stripe_error" }, { status: 502 }); }
    return Response.json({ url: s.url });
  } catch (e) {
    console.error("Stripe request failed", e);
    return Response.json({ error: "stripe_error" }, { status: 502 });
  }
};

export const config = {
  path: "/api/checkout",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
