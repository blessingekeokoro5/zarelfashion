// Newsletter sign-ups — POST /api/subscribe { contact } (email or phone)
// Keeps each subscriber in Netlify Blobs store "subscribers", tells Customer Care, and welcomes new email subscribers.
import { getStore } from "@netlify/blobs";
import { sendMail, layout, esc, CARE_EMAIL } from "../lib/mail.mjs";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let b; try { b = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  const raw = String(b.contact || "").trim().slice(0, 120);
  const email = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(raw) ? raw.toLowerCase() : "";
  const phone = !email && /^\+?[\d\s()-]{8,20}$/.test(raw) ? raw.replace(/[^\d+]/g, "") : "";
  if (!email && !phone) return Response.json({ error: "invalid_contact" }, { status: 400 });
  const contact = email || phone;
  try {
    const store = getStore({ name: "subscribers", consistency: "strong" });
    if (await store.get(`sub/${contact}`)) return Response.json({ ok: true });
    await store.setJSON(`sub/${contact}`, { contact, type: email ? "email" : "phone", joined: Date.now() });
  } catch (e) { console.error("subscriber store", e && e.message); return Response.json({ error: "store_failed" }, { status: 500 }); }

  await sendMail({ to: CARE_EMAIL(), subject: `New subscriber | ${contact}`,
    html: layout("New subscriber", `<p style="font-size:14px">${esc(contact)} joined your newsletter and the Engage. Get Noticed. Get Gifted. program.</p>`) });
  if (email) await sendMail({ to: email, replyTo: CARE_EMAIL(), subject: "Welcome to Zarel | Engage. Get Noticed. Get Gifted.",
    html: layout("You're on the list", `<p style="font-size:14px;line-height:1.6">Thank you for subscribing. You're now part of <b>Engage. Get Noticed. Get Gifted.</b></p>
      <p style="font-size:14px;line-height:1.6">Join the conversation on our socials, share how you wear Zarel and tag us. <a href="https://zarelfashion.com/community.html">See how it works</a>.</p>
      <p style="font-size:12px;color:#8f8a85">You received this because this address was entered on zarelfashion.com. To unsubscribe, reply with "unsubscribe".</p>`) });
  return Response.json({ ok: true });
};

export const config = { path: "/api/subscribe", method: "POST", rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] } };
