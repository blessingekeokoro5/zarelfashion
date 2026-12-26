// Return requests — submit and track returns.
//   POST /api/returns { returnCode, orderNo, email, items, reason }  → creates a return request
//   GET  /api/returns?code=RET-…&email=…                            → tracks a return by return code + email
import { store, emailKey } from "../lib/session.mjs";
import { sendMail, layout, esc, CARE_EMAIL, mailReady } from "../lib/mail.mjs";

const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
const clean = (s, n) => String(s ?? "").trim().slice(0, n);

export const RETURN_STATUSES = {
  submitted: "Return submitted",
  received: "Parcel received",
  inspecting: "Being inspected",
  approved: "Return approved",
  exchanged: "Exchange sent",
  credited: "Store credit issued",
  refunded: "Refund processed",
  rejected: "Return rejected",
};

export default async (req) => {
  const s = store();
  const url = new URL(req.url);

  if (req.method === "GET") {
    const code = clean(url.searchParams.get("code"), 60).toUpperCase();
    const email = clean(url.searchParams.get("email"), 120).toLowerCase();
    if (!code || !email) return json({ error: "missing_fields" }, 400);
    const ret = await s.get(`returns/${code}`, { type: "json" });
    if (!ret || ret.email !== email) return json({ error: "not_found" }, 404);
    return json({
      ret: {
        returnCode: ret.returnCode, orderNo: ret.orderNo, status: ret.status,
        label: RETURN_STATUSES[ret.status] || ret.status,
        items: ret.items, reason: ret.reason, created: ret.created,
        outcome: ret.outcome || "",
        history: (ret.history || []).map((h) => ({ status: h.status, label: RETURN_STATUSES[h.status] || h.status, t: h.t, note: h.note || "" })),
      },
    });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let body; try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }

  const returnCode = clean(body.returnCode, 60).toUpperCase();
  const orderNo = clean(body.orderNo, 40).toUpperCase();
  const email = clean(body.email, 120).toLowerCase();
  const items = clean(body.items, 500);
  const reason = clean(body.reason, 200);

  if (!returnCode || !orderNo || !email || !items || !reason) return json({ error: "missing_fields" }, 400);
  if (!/^RET-/.test(returnCode)) return json({ error: "invalid_return_code" }, 400);

  // Verify the order exists and the return code matches
  const sid = await s.get(`orderno/${orderNo}`);
  if (!sid || sid === "reserved") return json({ error: "order_not_found" }, 404);
  const o = await s.get(`orders/${sid}`, { type: "json" });
  if (!o || o.email !== email) return json({ error: "order_not_found" }, 404);
  if (o.returnCode !== returnCode) return json({ error: "invalid_return_code" }, 400);

  // Check if a return already exists for this code
  const existing = await s.get(`returns/${returnCode}`, { type: "json" });
  if (existing) return json({ error: "return_already_submitted", ret: { returnCode: existing.returnCode, status: existing.status, label: RETURN_STATUSES[existing.status] || existing.status } }, 409);

  const ret = {
    returnCode, orderNo, email, name: o.name, items, reason,
    status: "submitted", created: Date.now(), updated: Date.now(),
    history: [{ status: "submitted", t: Date.now() }],
  };
  await s.setJSON(`returns/${returnCode}`, ret);

  // Email the customer
  if (mailReady()) {
    sendMail({
      to: email, replyTo: CARE_EMAIL(),
      subject: `Your return ${returnCode} has been submitted`,
      html: layout("Return submitted", `
        <p style="font-size:14px;line-height:1.6">We've received your return request for order <b>${esc(orderNo)}</b>.</p>
        <table style="font-size:14px;border-collapse:collapse;width:100%">
          <tr><td style="padding:4px 0;color:#8f8a85;width:120px">Return code</td><td style="font-weight:bold;letter-spacing:1px">${esc(returnCode)}</td></tr>
          <tr><td style="padding:4px 0;color:#8f8a85">Item(s)</td><td>${esc(items)}</td></tr>
          <tr><td style="padding:4px 0;color:#8f8a85">Reason</td><td>${esc(reason)}</td></tr>
        </table>
        <p style="font-size:14px;margin-top:16px;line-height:1.6"><b>What happens next:</b> Print your return label, pack the item(s) in original packaging with tags attached, and drop them off at your nearest Australia Post outlet. Once we receive and inspect your return, we'll process your exchange or store credit and email you.</p>
        <p style="font-size:14px;margin-top:12px">Track your return any time at <a href="${url.origin}/returns.html" style="color:#f07228">${url.origin}/returns.html</a></p>`),
    }).catch(() => {});
    // Notify the team
    sendMail({
      to: CARE_EMAIL(), replyTo: email,
      subject: `New return request ${returnCode} — ${o.name}`,
      html: layout(`New return ${returnCode}`, `
        <p style="font-size:14px">Customer: <b>${esc(o.name)}</b> (${esc(email)})</p>
        <p style="font-size:14px">Order: <b>${esc(orderNo)}</b></p>
        <p style="font-size:14px">Item(s): ${esc(items)}</p>
        <p style="font-size:14px">Reason: ${esc(reason)}</p>`),
    }).catch(() => {});
  }

  return json({ ok: true, ret: { returnCode, status: "submitted", label: RETURN_STATUSES.submitted } });
};

export const config = { path: "/api/returns", method: ["GET", "POST"], rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ["ip", "domain"] } };
