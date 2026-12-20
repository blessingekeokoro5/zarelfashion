// Customer Care tickets — POST /api/ticket { name, email, order, topic, message, transcript, page }
// Emails the ticket to the Customer Care inbox (CARE_EMAIL, default zarellfashion@hotmail.com),
// sends the customer a confirmation, and keeps a copy in Netlify Blobs store "tickets".
import { getStore } from "@netlify/blobs";
import { randomInt } from "node:crypto";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const clean = (s, n) => String(s || "").trim().slice(0, n);

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let b; try { b = await req.json(); } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
  if (b["bot-field"]) return Response.json({ ok: true, ticket: "ZR-000000-0000" });
  const t = { name: clean(b.name, 80), email: clean(b.email, 120), order: clean(b.order, 40), topic: clean(b.topic, 60) || "General",
    message: clean(b.message, 3000), transcript: clean(b.transcript, 4000), page: clean(b.page, 200) };
  if (!t.name || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(t.email) || !t.message) return Response.json({ error: "missing_details" }, { status: 400 });
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  const ticket = `ZR-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${randomInt(1000, 10000)}`;
  const saved = { ticket, ...t, source: "website", created: Date.now(), updated: Date.now(), status: "open" };

  try { await getStore("tickets").setJSON(`ticket/${ticket}`, saved); } catch (e) { console.error("ticket store", e && e.message); }
  if (!mailReady()) return Response.json({ ok: false, ticket, error: "mail_not_configured" }, { status: 503 });

  const row = (k, v) => v ? `<tr><td style="padding:6px 10px 6px 0;color:#8f8a85;vertical-align:top">${k}</td><td style="padding:6px 0">${esc(v).replace(/\n/g, "<br>")}</td></tr>` : "";
  const team = await sendMail({
    to: CARE_EMAIL(), replyTo: t.email,
    subject: `New ticket ${ticket} — ${t.topic} — ${t.name}`,
    html: layout(`Ticket ${ticket}`, `<table style="font-size:14px;border-collapse:collapse;width:100%">
      ${row("Name", t.name)}${row("Email", t.email)}${row("Order", t.order)}${row("Topic", t.topic)}${row("Message", t.message)}${row("Page", t.page)}</table>
      ${t.transcript ? `<p style="font-size:12px;color:#8f8a85;margin-top:18px">Earlier chat:<br>${esc(t.transcript).replace(/\n/g, "<br>")}</p>` : ""}
      <p style="font-size:13px;margin-top:18px">Reply to this email to answer the customer directly.</p>`),
  });
  // Customer confirmation (best effort — needs a verified sending domain in Resend)
  sendMail({ to: t.email, replyTo: CARE_EMAIL(), subject: `We've received your request (${ticket})`,
    html: layout("Thank you for contacting Zarell", `<p style="font-size:14px;line-height:1.6">Hi ${esc(t.name.split(" ")[0])},<br><br>Your Customer Care ticket <b>${ticket}</b> has been received. Our team will reply to this email address, usually within one business day.</p>
      <p style="font-size:13px;color:#8f8a85;border-left:3px solid #f07228;padding-left:12px">${esc(t.message).replace(/\n/g, "<br>")}</p>`) }).catch(() => {});
  return Response.json({ ok: team.ok, ticket }, { status: team.ok ? 200 : 502 });
};

export const config = { path: "/api/ticket", method: "POST", rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] } };
