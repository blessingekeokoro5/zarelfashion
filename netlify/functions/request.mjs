// Made-to-order and hair stylist requests — POST /api/request { type: "custom" | "hair" | "gift" | "partner", fields, photos }
// Saved as a Customer Care ticket (shows in /desk), emailed to the care inbox with any photos, confirmed to the customer.
import { getStore } from "@netlify/blobs";
import { randomInt } from "node:crypto";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const TYPES = {
  custom: { topic: "Made-to-order request", code: "MO", leadDays: 28 },
  hair: { topic: "Hair stylist booking", code: "HS", leadDays: 0 },
  partner: { topic: "Partner application", code: "PA", leadDays: 0, noDate: true },
  giftcard: { topic: "Gift card request", code: "GC", leadDays: 0, noDate: true },
  bulk: { topic: "Bulk order enquiry", code: "BK", leadDays: 0 },
  gift: { topic: "Gift packaging request", code: "GP", leadDays: 0 },
};
const clean = (s, n) => String(s || "").trim().slice(0, n);
const bad = (error, status = 400) => Response.json({ ok: false, error }, { status });
// Today's date in Adelaide, plus a number of days, as YYYY-MM-DD
const adelaideDate = (days) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Adelaide" }).format(new Date(Date.now() + days * 864e5));

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let b; try { b = await req.json(); } catch { return bad("bad_request"); }
  const type = TYPES[b.type];
  if (!type || !b.fields || typeof b.fields !== "object") return bad("bad_request");
  if (b.fields["bot-field"]) return Response.json({ ok: true, ticket: "ZR-000000-0000" });
  const f = Object.fromEntries(Object.entries(b.fields).slice(0, 30).map(([k, v]) => [clean(k, 60), clean(v, 1500)]).filter(([k, v]) => k !== "bot-field" && v));
  const name = clean(f.Name, 80), email = clean(f.Email, 120), date = clean(f["Date needed"] || f["Preferred date"], 10);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email) || (!type.noDate && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return bad("missing_details");
  if (!type.noDate && date < adelaideDate(type.leadDays)) return bad("date_too_soon");

  const attachments = (Array.isArray(b.photos) ? b.photos : []).slice(0, 3)
    .filter((p) => typeof p === "string" && p.length < 1500000 && /^[A-Za-z0-9+/=]+$/.test(p))
    .map((content, i) => ({ filename: `photo-${i + 1}.jpg`, content }));
  if (b.type === "partner") {
    const docs = Array.isArray(b.docs) ? b.docs.slice(0, 3) : [];
    const ok = docs.length && docs.every((d) => d && /\.(pdf|docx?|jpe?g|png)$/i.test(String(d.name)) && typeof d.content === "string" && /^[A-Za-z0-9+/=]+$/.test(d.content))
      && docs.reduce((n, d) => n + d.content.length, 0) <= 5600000;
    if (!ok) return bad("bad_file");
    docs.forEach((d, i) => attachments.push({ filename: `document-${i + 1}.${String(d.name).split(".").pop().toLowerCase()}`, content: d.content }));
  }
  const ticket = `${type.code}-${adelaideDate(0).slice(2).replace(/-/g, "")}-${randomInt(1000, 10000)}`;
  const message = Object.entries(f).map(([k, v]) => `${k}: ${v}`).join("\n") + (attachments.length ? `\nFiles: ${attachments.length} attached to the email` : "");
  try {
    await getStore("tickets").setJSON(`ticket/${ticket}`, { ticket, name, email, order: "", topic: type.topic, message, transcript: "", page: "", source: "website", created: Date.now(), updated: Date.now(), status: "open" });
  } catch (e) { console.error("ticket store", e && e.message); }
  if (!mailReady()) return bad("mail_not_configured", 503);

  const details = `<p style="font-size:14px;line-height:1.8">${esc(message).replace(/\n/g, "<br>")}</p>`;
  const team = await sendMail({ to: CARE_EMAIL(), replyTo: email, subject: `${type.topic} ${ticket} | ${name}`, html: layout(`${type.topic} ${ticket}`, details), attachments });
  if (!team.ok) return bad("mail_failed", 502);
  await sendMail({ to: email, replyTo: CARE_EMAIL(), subject: `We've received your request (${ticket})`,
    html: layout("Thank you for your request", `<p style="font-size:14px;line-height:1.6">Hi ${esc(name.split(" ")[0])}, your reference is <b>${ticket}</b>. ${b.type === "partner" ? "If we'd like to take it further, we'll contact you to arrange a meet and greet. Please check your email and phone." : "We'll reply by email. Nothing is confirmed until you hear from us."}</p>${b.type === "custom" || b.type === "gift" ? `<p style="font-size:14px;line-height:1.6">Track your order at <a href="https://zarelfashion.com/track.html?order=${ticket}">zarelfashion.com/track.html</a> with this reference and your email. Your final shipping fee will be issued with your order details.</p>` : ""}${f["Tailor visit address"] ? `<p style="font-size:14px;line-height:1.6">You asked for a tailor visit ($80 AUD, Adelaide only). We'll confirm your area, time and payment before the visit.</p>` : ""}${b.type === "hair" ? `<p style="font-size:14px;line-height:1.6">A 20% deposit of the booking fee secures your appointment and comes off your total once it's done. We haven't taken any payment yet.</p><p style="font-size:14px;line-height:1.6"><b>Please always check your email and phone for our response.</b></p>` : ""}`) }).catch(() => {});
  return Response.json({ ok: true, ticket });
};

export const config = { path: "/api/request", method: "POST", rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] } };
