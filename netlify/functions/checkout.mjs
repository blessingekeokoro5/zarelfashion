// Zarel secure checkout — Stripe payment gateway.
//   POST /api/checkout { items:[{id,colour,size,qty}], customer:{email,name,phone}, address:{line1,line2,city,state,postcode} }
//        → creates a Stripe Checkout Session (card, Apple Pay, Google Pay, Zip, Klarna, WeChat Pay — whatever is enabled in Stripe)
//          and saves the order as "pending". Returns { url } to redirect to.
//   GET  /api/checkout?session_id=…  → confirms payment with Stripe, marks the order "paid", returns the order.
// Prices always come from js/data.js on the server. Set STRIPE_SECRET_KEY in Netlify (scope: Functions).
import catalog from "../../js/data.js";
import { store, validEmail, sessionFrom, emailKey } from "../lib/session.mjs";
import { hasPaidOrder, MEMBER_FIRST_ORDER_RATE, saveOrder, refreshOrder, newOrderNo, newReturnCode } from "../lib/orders.mjs";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const { PRODUCTS, ZAREL } = catalog;
const SHIP_EXPRESS = 12;
const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];
const clean = (s, n) => String(s ?? "").trim().slice(0, n);
const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });

const TYPE_WEIGHT = { "Small Bags": 0.4, "Medium Bags": 0.6, "Large Bags": 0.9, "Mini Dresses": 0.3, "Midi Dresses": 0.5, "Maxi Dresses": 0.7, "Gowns": 1.0, "Denim Dresses": 0.6, "Bob Wigs": 0.25, "Braided Wigs": 0.35, "Cornrow Wigs": 0.35, "Curly & Wavy Wigs": 0.35, "Locs Wigs": 0.35, "Twist Wigs": 0.3 };
const CAT_WEIGHT = { "Bags": 0.5, "Dresses": 0.5, "Bubu Gowns": 0.8, "Hair & Wigs": 0.3 };
const ZONE_RATES = { NSW: { base: 7.50, perKg: 1.50 }, ACT: { base: 7.50, perKg: 1.50 }, VIC: { base: 7.50, perKg: 1.50 }, QLD: { base: 8.50, perKg: 2.00 }, SA: { base: 8.50, perKg: 2.00 }, TAS: { base: 9.50, perKg: 2.00 }, WA: { base: 10.50, perKg: 2.50 }, NT: { base: 11.50, perKg: 3.00 } };
function productWeight(p) { if (p.weight) return parseFloat(p.weight) || 0.4; return TYPE_WEIGHT[p.type] || CAT_WEIGHT[p.cat] || 0.4; }
function standardFee(state, weight) { const z = ZONE_RATES[state] || ZONE_RATES.NSW; return Math.round((z.base + z.perKg * weight) * 100) / 100; }

export default async (req) => {
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  const s = store();
  const url = new URL(req.url);

  if (req.method === "GET") {
    const sid = url.searchParams.get("session_id") || "";
    if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sid)) return json({ error: "bad_request" }, 400);
    let o = await s.get(`orders/${sid}`, { type: "json" });
    if (!o) return json({ error: "not_found" }, 404);
    const was = o.status;
    o = await refreshOrder(o, s);
    if (was === "pending" && o.status === "paid" && mailReady()) {
      const lines = o.items.map((i) => `<tr><td style="padding:6px 0">${i.qty} × ${esc(i.name)}${i.opts ? ` <span style="color:#8f8a85">(${esc(i.opts)})</span>` : ""}</td><td style="text-align:right">$${(i.price * i.qty).toFixed(2)}</td></tr>`).join("");
      const addr = [o.address.line1, o.address.line2, `${o.address.city} ${o.address.state} ${o.address.postcode}`].filter(Boolean).map(esc).join("<br>");
      const body = `<p style="font-size:14px">Order <b>${o.orderNo}</b> · ${new Date(o.created).toLocaleDateString("en-AU")}</p>
        <table style="width:100%;font-size:14px;border-collapse:collapse">${lines}
        ${o.memberOffer ? `<tr><td style="padding-top:10px;color:#2e8b57">Member welcome offer (10% off, included above)</td><td style="text-align:right;padding-top:10px;color:#2e8b57">−$${Number(o.discount || 0).toFixed(2)}</td></tr>` : ""}
        <tr><td style="padding-top:10px;color:#8f8a85">Shipping</td><td style="text-align:right;padding-top:10px">${o.shipping ? "$" + o.shipping.toFixed(2) : "Free"}</td></tr>
        <tr><td style="font-weight:bold;padding-top:6px">Total</td><td style="text-align:right;font-weight:bold;padding-top:6px">$${o.total.toFixed(2)} AUD</td></tr></table>
        <p style="font-size:13px;margin-top:16px"><b>Delivering to</b><br>${esc(o.name)}<br>${addr}</p>`;
      const retCode = o.returnCode || "";
      const retLabel = retCode ? `
        <div style="margin-top:22px;padding:18px 20px;border:2px dashed #d1571a;border-radius:8px;background:#fef8f4">
          <p style="font-size:13px;font-weight:bold;margin:0 0 6px;color:#d1571a">↺ Your Return Label</p>
          <p style="font-size:12px;margin:0 0 10px;color:#4a4542">If you need to return any item, use this unique return code. It is linked to your order and cannot be reused.</p>
          <table style="font-size:13px;border-collapse:collapse;width:100%">
            <tr><td style="padding:4px 0;color:#8f8a85;width:110px">Return code</td><td style="font-weight:bold;letter-spacing:1px">${esc(retCode)}</td></tr>
            <tr><td style="padding:4px 0;color:#8f8a85">Order</td><td>${esc(o.orderNo)}</td></tr>
            <tr><td style="padding:4px 0;color:#8f8a85">Customer</td><td>${esc(o.name)}</td></tr>
          </table>
          <p style="font-size:12px;margin:12px 0 0;color:#4a4542">To print your return label: visit <a href="${url.origin}/customer-care.html#returns" style="color:#f07228">${url.origin}/customer-care.html</a>, click <b>"Download &amp; print return label"</b>, and enter your return code and order number.</p>
        </div>` : "";
      sendMail({ to: o.email, replyTo: CARE_EMAIL(), subject: `Your Zarel order ${o.orderNo} is confirmed`, html: layout("Thank you for your order", body + retLabel + `<p style="font-size:13px;color:#8f8a85;margin-top:16px">We'll email you to let you know how your parcel will be delivered. Track it any time at ${url.origin}/track.html</p>`) }).catch(() => {});
      sendMail({ to: CARE_EMAIL(), replyTo: o.email, subject: `New order ${o.orderNo} — $${o.total.toFixed(2)} — ${o.name}`, html: layout(`New order ${o.orderNo}`, body + `<p style="font-size:13px">Customer: ${esc(o.email)}${o.phone ? " · " + esc(o.phone) : ""}</p>`) }).catch(() => {});
    }
    return json({ order: o });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!key) return json({ error: "checkout_not_configured" }, 503);
  let body; try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }

  const c = body.customer || {}, a = body.address || {};
  const customer = { email: clean(c.email, 120).toLowerCase(), name: clean(c.name, 80), phone: clean(c.phone, 30) };
  const address = { line1: clean(a.line1, 120), line2: clean(a.line2, 120), city: clean(a.city, 60), state: clean(a.state, 4).toUpperCase(), postcode: clean(a.postcode, 4) };
  if (!validEmail(customer.email) || !customer.name) return json({ error: "missing_contact" }, 400);
  if (!address.line1 || !address.city || !STATES.includes(address.state) || !/^\d{4}$/.test(address.postcode)) return json({ error: "missing_address" }, 400);

  // Catalogue prices are member prices; shoppers who are not signed in pay the non-member extra.
  const ek = await sessionFrom(req, s);
  const lines = [];
  for (const it of (Array.isArray(body.items) ? body.items : []).slice(0, 50)) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    if (!p) return json({ error: "unknown_item" }, 400);
    const col = (p.colours || []).find((x) => x.name === it.colour);
    const qty = Math.max(1, Math.min((col && col.stock) || 20, parseInt(it.qty, 10) || 1));
    const size = (p.sizes || []).includes(it.size) ? it.size : "";
    lines.push({ id: p.id, name: p.name, price: Math.round((((p.prices && p.prices[size]) || p.price) + (ek ? 0 : (ZAREL.nonMemberExtra || 0))) * 100) / 100, qty, colour: col ? col.name : "", size, opts: [col && col.name, size].filter(Boolean).join(" · "), img: (col && col.img) || p.img || "" });
  }
  if (!lines.length) return json({ error: "empty_cart" }, 400);

  // Members-only welcome offer: 10% off a signed-in member's first order (applied here, never by a public code).
  const memberOffer = !!ek && !(await hasPaidOrder([ek, emailKey(customer.email)], s));
  if (memberOffer) for (const l of lines) { l.fullPrice = l.price; l.price = Math.round(l.price * (1 - MEMBER_FIRST_ORDER_RATE) * 100) / 100; }
  const fullSubtotal = lines.reduce((n, l) => n + (l.fullPrice || l.price) * l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const shipMethod = clean(b.shipMethod, 10) === "standard" ? "standard" : "express";
  const totalWeight = lines.reduce((kg, l) => { const p = PRODUCTS.find((x) => x.id === l.id); return kg + (p ? productWeight(p) : 0.4) * l.qty; }, 0);
  const shipping = subtotal >= ((ZAREL && ZAREL.freeShipOver) || 2500) ? 0 : shipMethod === "standard" ? standardFee(address.state, totalWeight) : SHIP_EXPRESS;
  const orderNo = await newOrderNo(s);
  const origin = url.origin;

  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("success_url", `${origin}/order-success.html?session_id={CHECKOUT_SESSION_ID}`);
  f.set("cancel_url", `${origin}/checkout.html?cancelled=1`);
  f.set("customer_email", customer.email);
  f.set("client_reference_id", orderNo);
  f.set("allow_promotion_codes", "true");
  f.set("metadata[order_no]", orderNo);
  // Zarel Fashion has its own Stripe account; these keep the payment page on-brand even before Stripe's branding settings are filled in.
  f.set("branding_settings[display_name]", "Zarel Fashion");
  f.set("branding_settings[logo][type]", "url");
  f.set("branding_settings[logo][url]", `${origin}/assets/brand/zarel-logo.png`);
  f.set("branding_settings[button_color]", "#f07228");
  f.set("branding_settings[background_color]", "#ffffff");
  f.set("metadata[store]", "zarel-fashion");
  f.set("payment_intent_data[metadata][store]", "zarel-fashion");
  f.set("payment_intent_data[description]", `Zarel order ${orderNo}`);
  f.set("payment_intent_data[metadata][order_no]", orderNo);
  f.set("payment_intent_data[shipping][name]", customer.name);
  if (customer.phone) f.set("payment_intent_data[shipping][phone]", customer.phone);
  f.set("payment_intent_data[shipping][address][line1]", address.line1);
  if (address.line2) f.set("payment_intent_data[shipping][address][line2]", address.line2);
  f.set("payment_intent_data[shipping][address][city]", address.city);
  f.set("payment_intent_data[shipping][address][state]", address.state);
  f.set("payment_intent_data[shipping][address][postal_code]", address.postcode);
  f.set("payment_intent_data[shipping][address][country]", "AU");
  f.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
  const shipLabel = shipMethod === "standard" ? "Standard shipping" : "Express shipping";
  f.set("shipping_options[0][shipping_rate_data][display_name]", shipping ? `${shipLabel} (Australia)` : `Free ${shipLabel.toLowerCase()} (Australia)`);
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(shipping * 100));
  f.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "aud");
  lines.forEach((l, i) => {
    f.set(`line_items[${i}][quantity]`, String(l.qty));
    f.set(`line_items[${i}][price_data][currency]`, "aud");
    f.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.price * 100)));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.name + (memberOffer ? " — member 10% off" : ""));
    if (l.opts) f.set(`line_items[${i}][price_data][product_data][description]`, l.opts);
    if (l.img) f.set(`line_items[${i}][price_data][product_data][images][0]`, `${origin}/${l.img}`);
  });

  try {
    const create = (form) => fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2025-09-30.clover" }, body: form.toString() });
    let r = await create(f);
    let sess = await r.json();
    if (!r.ok && /branding|statement_descriptor/i.test(JSON.stringify(sess && sess.error || ""))) {
      // Never block a sale over branding: retry without the Zarel branding extras.
      console.error("Stripe branding rejected, retrying plain", sess.error && sess.error.message);
      for (const k of [...f.keys()]) if (k.startsWith("branding_settings") || k.includes("statement_descriptor")) f.delete(k);
      r = await create(f); sess = await r.json();
    }
    if (!r.ok || !sess.url) { console.error("Stripe error", sess && sess.error && sess.error.message); return json({ error: "stripe_error" }, 502); }
    const returnCode = newReturnCode(orderNo);
    await saveOrder({ key: `${Date.now().toString(36)}-${sess.id.slice(-10)}`, sessionId: sess.id, orderNo, returnCode, status: "pending", created: Date.now(),
      email: customer.email, name: customer.name, phone: customer.phone, address, items: lines, subtotal, shipping, shipMethod, total: subtotal + shipping,
      signedIn: !!ek, memberOffer, discount: Math.round((fullSubtotal - subtotal) * 100) / 100 }, s);
    return json({ url: sess.url, orderNo });
  } catch (e) {
    console.error("checkout failed", e && e.message);
    return json({ error: "stripe_error" }, 502);
  }
};

export const config = { path: "/api/checkout", method: ["GET", "POST"], rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] } };
