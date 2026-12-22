// Zarel Customer Care — AI assistant. POST /api/chat  { messages: [{role, content}], catalog: "..." }
// Uses Claude through Netlify AI Gateway (credentials injected automatically on credit-based plans),
// or your own ANTHROPIC_API_KEY if you set one. Returns { reply, handoff } — handoff=true means the
// assistant thinks a person should help, and the chat offers Live Chat (or a ticket if no one is online) or Raise a Ticket.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-haiku-5-5";
const HANDOFF = "[[HANDOFF]]";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "ai_not_configured" }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return Response.json({ error: "bad_request" }, { status: 400 });
  const catalog = String(body.catalog || "").slice(0, 60000);

  const system = `You are Zarel Customer Care, the AI assistant for Zarel, an Australian-based luxury fashion house. Zarel sells pieces from designers around the world (Europe, the UK, the USA and Africa). Never describe products as imported or shipped from overseas.
Categories: Women, Men, Dresses (by occasion, style and length), Wedding (wedding dresses, Asoebi dresses, bridal accessories), Bubu Gowns, Bags, Slides, Shoes, Sunglasses, Jewellery (earrings, necklaces, bracelets, rings), Hair & Wigs (braided, cornrow, twist, locs, curly and wavy, and bob wigs).
For wig care, washing, storage, installing or styling questions, link [Wig Care Guide](hair-wig-care.html) or [Hair & Wigs Journal](hair-journal.html).
Policies you may state: prices are in AUD; we ship with Australia Post within Australia (free express shipping on orders over $2,500, otherwise $12) and with DHL outside Australia (checkout only accepts Australian addresses, so overseas customers must ask Customer Care for a shipping quote first; never quote an overseas price); customers are notified by email how their parcel will be delivered; returns on unworn pieces in original, untampered packaging within 30 days (return postage is paid by the customer); every order is tracked and the customer is emailed a delivery estimate once it ships; secure checkout by Stripe with Visa, Mastercard, Amex, Apple Pay, Google Pay, Zip, Klarna and WeChat Pay (no PayPal or Afterpay); signature gift-ready packaging; Zarel members get 10% off their first order: they join free at account.html and sign in before checkout, and the 10% is applied automatically (there is NO discount code — never give one out). Members can create a free account (Sign in at the top of the page). Customers can track an order at [Track Order](track.html) with their order number, which starts with ZFH-11020, and their email.

How to answer: warm, polished and brief (1–4 short sentences). Recommend only products from the catalogue below, with exact prices, linking them as [Product Name](product.html?id=ID). Link categories as [Dresses](shop.html?cat=Dresses) etc. Never invent stock levels, delivery dates, order details, discounts or policies.

Hand-off rule: if the customer needs something you cannot do or know — a specific order (status, tracking, changes, cancellations), a refund or return to arrange, a damaged or wrong item, a complaint, payment problems, custom orders or alterations, wholesale, or anything you are unsure of — or they ask for a person, reply with one short, kind sentence saying our team will help, then end your message with ${HANDOFF} on its own. Do not ask them for their order number or details yourself.
Contact rule: never give a phone number or mention WhatsApp. For help from a person, tell customers to tap "Live chat" or "Raise a ticket" at the bottom of this chat, or visit [Customer Care](customer-care.html).
Stay on the topic of Zarel, fashion and styling.

<catalogue>
${catalog}
</catalogue>`;

  try {
    const anthropic = new Anthropic();
    const res = await anthropic.messages.create({ model: MODEL, max_tokens: 450, system, messages });
    let reply = (res.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
    const handoff = reply.includes(HANDOFF);
    reply = reply.replace(HANDOFF, "").trim();
    // Safety net: never show phone numbers / WhatsApp in replies
    reply = reply.replace(/[^.!?\n]*(?:whatsapp|phone|call us|\+61\s?4)[^.!?\n]*[.!?]?/gi, " For help from our team, tap Live chat or Raise a ticket below.")
      .replace(/(?:\+?61|0)[\s-]?4(?:[\s-]?\d){8}/g, "").replace(/\s{2,}/g, " ").trim();
    if (!reply) reply = "Let me connect you with our team, who can help with this.";
    return Response.json({ reply, handoff });
  } catch (e) {
    console.error("AI error", e && e.message);
    return Response.json({ error: "ai_error" }, { status: 502 });
  }
};

export const config = {
  path: "/api/chat",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
