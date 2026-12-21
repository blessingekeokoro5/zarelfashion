// Return the product-media images shown on the matching Fashion Nova product page.
// The handle is strictly validated to prevent arbitrary outbound requests.
const json = (data, status = 200) => Response.json(data, {
  status,
  headers: {
    "cache-control": "public, max-age=21600, s-maxage=86400, stale-while-revalidate=86400",
    "access-control-allow-origin": "*"
  }
});

export default async (req) => {
  const params = new URL(req.url).searchParams;
  const handle = String(params.get("handle") || "").trim().toLowerCase();
  const colour = String(params.get("color") || "").trim().toLowerCase();
  if (!/^[a-z0-9-]{3,120}$/.test(handle) || (colour && !/^[a-z0-9-]{1,40}$/.test(colour))) {
    return json({ error: "invalid_product" }, 400);
  }

  const source = new URL(`https://www.fashionnova.com/en-au/products/${handle}`);
  if (colour) source.searchParams.set("color", colour);
  try {
    const response = await fetch(source, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ZarelProductGallery/1.0)",
        "accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return json({ error: "supplier_unavailable" }, 502);
    let html = await response.text();
    html = html.replace(/\\\\\//g, "/").replace(/\\u0026/gi, "&").replace(/&amp;/g, "&");
    const pattern = /https?:\\/\\/cdn\\.shopify\\.com\\/s\\/files\\/1\\/0293\\/9277\\/(?:files|products)\\/[^"'\\s<>]+?\\.(?:jpe?g|png|webp)(?:\\?[^"'\\s<>]*)?/gi;
    const matches = html.match(pattern) || [];
    const images = [];
    const seen = new Set();
    for (const raw of matches) {
      let clean = raw.replace(/[),;]+$/, "");
      try {
        const u = new URL(clean);
        if (u.hostname !== "cdn.shopify.com") continue;
        const key = u.pathname.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        u.searchParams.set("width", "1200");
        u.searchParams.set("height", "1800");
        u.searchParams.set("crop", "center");
        images.push(u.toString());
        if (images.length >= 12) break;
      } catch {}
    }
    if (images.length < 2) return json({ images: [] });
    return json({ images, count: images.length });
  } catch {
    return json({ error: "gallery_fetch_failed" }, 502);
  }
};

export const config = {
  path: "/api/fashionnova-gallery",
  method: "GET",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] }
};
