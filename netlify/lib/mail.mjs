// Email sending via Resend (https://resend.com), Zarel-only account. Sends from care@mail.zarelfashion.com (override with MAIL_FROM); replies go to CARE_EMAIL.
// Without a verified domain, Resend's test sender (onboarding@resend.dev) can only email the Resend account's own address.
export const CARE_EMAIL = () => Netlify.env.get("CARE_EMAIL") || "zarelfashion@hotmail.com";
export const mailReady = () => !!Netlify.env.get("RESEND_API_KEY");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export { esc };

export async function sendMail({ to, subject, html, replyTo, attachments, headers, idempotencyKey }) {
  const key = Netlify.env.get("RESEND_API_KEY");
  if (!key) return { ok: false, error: "mail_not_configured" };
  const from = Netlify.env.get("MAIL_FROM") || "Zarel Fashion <care@mail.zarelfashion.com>";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) },
    body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}), ...(attachments && attachments.length ? { attachments } : {}), ...(headers ? { headers } : {}) }),
  });
  if (!r.ok) { console.error("Resend error", r.status, await r.text().catch(() => "")); return { ok: false, error: "mail_failed" }; }
  return { ok: true };
}

export function layout(title, bodyHtml) {
  return `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;color:#211d1a">
  <div style="background:#211d1a;padding:22px 26px;border-bottom:4px solid #f07228">
    <div style="font-family:Georgia,serif;font-size:24px;letter-spacing:8px;color:#fff">ZAREL</div>
    <div style="font-size:10px;letter-spacing:4px;color:#c19a3e;margin-top:2px">FASHION</div></div>
  <div style="padding:26px;background:#fff;border:1px solid #ebe7e3;border-top:none">
    <h2 style="font-family:Georgia,serif;font-weight:normal;margin:0 0 14px">${esc(title)}</h2>${bodyHtml}
  </div>
  <p style="font-size:11px;color:#8f8a85;text-align:center;margin:14px 0">Zarel Fashion · Australian-based luxury fashion house<br><a href="https://www.instagram.com/zarelfashion2026" style="color:#8f8a85">Follow us on Instagram @zarelfashion2026</a></p></div>`;
}
