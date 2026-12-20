// Morning digest for Zarell Customer Care — emailed to CARE_EMAIL every day at about 7am Adelaide time.
// Lists tickets waiting for a reply (flagging any older than 12 hours), follow-ups due, orders to send and
// yesterday's live chats. On Mondays it adds a summary of the past week.
import { getStore } from "@netlify/blobs";
import { store as accountsStore } from "../lib/session.mjs";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const read = async (s, prefix, limit = 400) => {
  const { blobs } = await s.list({ prefix }); const out = [];
  for (const k of blobs.map((b) => b.key).sort().reverse().slice(0, limit)) { const v = await s.get(k, { type: "json" }); if (v) out.push(v); }
  return out;
};
const adl = (t, o = {}) => new Date(t).toLocaleString("en-AU", { timeZone: "Australia/Adelaide", ...o });

export async function buildDigest(now = Date.now()) {
  const tickets = await read(getStore({ name: "tickets", consistency: "strong" }), "ticket/");
  const orders = await read(accountsStore(), "orders/", 500);
  const ls = getStore({ name: "livechat", consistency: "strong" });
  const convs = await read(ls, "conv/", 200);
  const today = adl(now, { year: "numeric", month: "2-digit", day: "2-digit" }).split("/").reverse().join("-");
  const open = tickets.filter((t) => t.status === "open").sort((a, b) => a.created - b.created);
  const due = tickets.filter((t) => t.status !== "closed" && t.followUp && t.followUp <= today);
  const toSend = orders.filter((o) => o.status === "paid" || o.status === "processing");
  const dayAgo = now - 86400_000, weekAgo = now - 7 * 86400_000;
  const chats = convs.filter((c) => c.created > dayAgo);
  const monday = adl(now, { weekday: "long" }) === "Monday";

  const h = (t) => `<h3 style="font-family:Georgia,serif;font-weight:normal;font-size:18px;margin:22px 0 8px">${t}</h3>`;
  const li = (rows) => rows.length ? `<ul style="font-size:14px;line-height:1.6;padding-left:18px;margin:0">${rows.join("")}</ul>` : `<p style="font-size:14px;color:#8f8a85;margin:0">Nothing here.</p>`;
  const hrs = (t) => Math.floor((now - t) / 3600_000);
  let html = `<p style="font-size:14px">Good morning! Here's where Customer Care stands today.</p>
    <table style="width:100%;border-collapse:collapse;text-align:center;margin-top:12px"><tr>
    ${[["Tickets waiting", open.length], ["Follow-ups due", due.length], ["Orders to send", toSend.length], ["Chats yesterday", chats.length]].map(([l, n]) => `<td style="border:1px solid #ebe7e3;padding:12px"><div style="font-size:24px;font-family:Georgia,serif;color:${n ? "#d1571a" : "#211d1a"}">${n}</div><div style="font-size:11px;letter-spacing:1px;color:#8f8a85;text-transform:uppercase">${l}</div></td>`).join("")}
    </tr></table>`;
  html += h("Tickets waiting for a reply") + li(open.slice(0, 15).map((t) => `<li><b>${esc(t.ticket)}</b> · ${esc(t.name)} · ${esc(t.topic || "General")}${hrs(t.created) >= 12 ? ` <span style="color:#c0392b">· waiting ${hrs(t.created)}h</span>` : ""}</li>`));
  if (due.length) html += h("Follow-ups due") + li(due.map((t) => `<li><b>${esc(t.ticket)}</b> · ${esc(t.name)} · due ${esc(t.followUp)}</li>`));
  html += h("Orders to send") + li(toSend.slice(0, 15).map((o) => `<li><b>${esc(o.orderNo)}</b> · ${esc(o.name)} · $${Number(o.total).toFixed(2)} · ordered ${adl(o.created, { day: "numeric", month: "short" })}</li>`));
  if (monday) {
    const wkOrders = orders.filter((o) => o.created > weekAgo && !["pending", "cancelled"].includes(o.status));
    const wkRatings = []; for (const c of convs.filter((c) => c.created > weekAgo)) { const r = await ls.get(`rating/${c.id}`, { type: "json" }); if (r) wkRatings.push(r.stars); }
    html += h("Last week") + li([
      `<li>${wkOrders.length} orders · $${wkOrders.reduce((s, o) => s + Number(o.total || 0), 0).toFixed(2)} in sales</li>`,
      `<li>${tickets.filter((t) => t.created > weekAgo).length} new tickets · ${tickets.filter((t) => t.status === "closed" && (t.updated || 0) > weekAgo).length} closed</li>`,
      `<li>${convs.filter((c) => c.created > weekAgo).length} live chats${wkRatings.length ? ` · average rating ${(wkRatings.reduce((a, b) => a + b, 0) / wkRatings.length).toFixed(1)} ★ from ${wkRatings.length}` : ""}</li>`]);
  }
  html += `<p style="margin-top:24px"><a href="https://zarellfashion.netlify.app/care-desk.html" style="display:inline-block;background:#f07228;color:#fff;padding:12px 22px;text-decoration:none;letter-spacing:2px;font-size:12px">OPEN THE DESK</a></p>`;
  const quiet = !open.length && !due.length && !toSend.length && !chats.length && !monday;
  return { quiet, subject: `Zarell Customer Care — ${open.length} waiting · ${toSend.length} to send · ${adl(now, { weekday: "short", day: "numeric", month: "short" })}`, html: layout(monday ? "Your morning digest + weekly summary" : "Your morning digest", html) };
}

export default async () => {
  if (!mailReady()) return;
  const d = await buildDigest();
  if (d.quiet) return;                         // nothing to report — no email
  await sendMail({ to: CARE_EMAIL(), subject: d.subject, html: d.html });
};

export const config = { schedule: "30 20 * * *" }; // 20:30 UTC = 7:00am Adelaide (daylight time), 6:00am in winter
