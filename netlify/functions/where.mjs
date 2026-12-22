// Where is this visitor? GET /api/where → { city, region, country } from Netlify's network location.
// Shown to the visitor on the country box; nothing is saved.
export default async (req, context) => {
  const g = (context && context.geo) || {};
  return Response.json({ city: g.city || "", region: (g.subdivision && g.subdivision.name) || "", country: (g.country && g.country.name) || "", code: (g.country && g.country.code) || "" },
    { headers: { "cache-control": "no-store" } });
};
export const config = { path: "/api/where", method: "GET" };
