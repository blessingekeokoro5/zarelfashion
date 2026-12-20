// Zarell AI chat — POST /api/chat  { messages: [{role, content}], catalog: "..." }
// Uses Claude via ANTHROPIC_API_KEY (set it in Netlify → Site configuration → Environment variables,
// scope "Functions"), or Netlify AI Gateway if it's enabled for the site. Without a key it returns 503
// and the website falls back to its built-in instant answers.

const MODEL = "claude-haiku-5-5";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!key) return Response.json({ error: "ai_not_configured" }, { status: 503 });
  const base = (Netlify.env.get("ANTHROPIC_BASE_URL") || "https://api.anthropic.com").replace(/\/$/, "");

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[0].role !== "user") return Response.json({ error: "bad_request" }, { status: 400 });
  const catalog = String(body.catalog || "").slice(0, 14000);

  const system = `You are the Zarell Assistant, the friendly shopping assistant for Zarell, a luxury fashion house in Australia. Every Zarell piece is imported from designers and ateliers overseas (Europe, the UK, the USA and Africa).
Categories: Women, Men, Dresses (by occasion, style and length), Wedding (wedding dresses, Asoebi dresses, bridal accessories), Bubu Gowns, Bags, Slides, Shoes, Sunglasses, Jewellery (earrings, necklaces, bracelets, rings), Hair & Wigs (braided, weavon, lace and closure wigs, bundles).
Policies: free express shipping on orders over $250 (AUD); 30-day returns on unworn pieces; every order is tracked and the customer is emailed a delivery estimate once it ships; signature gift-ready packaging.
For order problems, delivery times for a specific order, custom requests, or anything you are unsure of, invite the customer to message the team on WhatsApp (+61 424 047 509) for a faster response, or use the contact page.
Rules: answer in 1–4 short sentences, warm and polished. Recommend only products from the catalogue below and quote their exact prices. Link a product as [Product Name](product.html?id=ID). Never invent stock levels, delivery dates, discounts or policies beyond those above. Stay on the topic of Zarell, fashion and styling.

<catalogue>
${catalog}
</catalogue>`;

  try {
    const r = await fetch(`${base}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, system, messages }),
    });
    if (!r.ok) return Response.json({ error: "ai_error" }, { status: 502 });
    const data = await r.json();
    const reply = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
    return Response.json({ reply });
  } catch {
    return Response.json({ error: "ai_error" }, { status: 502 });
  }
};

export const config = {
  path: "/api/chat",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
