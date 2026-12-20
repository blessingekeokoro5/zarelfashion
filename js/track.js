/* ZARELL — Track Order (ZFH-11020… order numbers) */
(function () {
  const f = document.getElementById("trackForm"), out = document.getElementById("trackResult"), msg = document.getElementById("trackMsg");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const date = (t) => t ? new Date(t).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
  const STEPS = [["paid", "Order confirmed", "paidAt"], ["processing", "Being prepared", null], ["shipped", "Shipped", "shippedAt"], ["delivered", "Delivered", "deliveredAt"]];
  const RANK = { pending: -1, cancelled: -2, paid: 0, processing: 1, shipped: 2, delivered: 3 };
  const q = new URLSearchParams(location.search);
  if (q.get("order")) f.order.value = q.get("order");
  if (zAuth) zAuth.me().then((a) => { if (a && !f.email.value) f.email.value = a.email; if (q.get("order") && f.email.value) f.requestSubmit(); });
  f.order.addEventListener("input", () => { f.order.value = f.order.value.toUpperCase(); });
  f.onsubmit = async (e) => {
    e.preventDefault(); msg.hidden = true; out.innerHTML = "";
    const no = f.order.value.trim().toUpperCase().replace(/\s+/g, ""), email = f.email.value.trim();
    if (!/^ZFH-11020\d+$/.test(no)) { msg.textContent = "Order numbers start with ZFH-11020, for example ZFH-110204821. You'll find it in your confirmation email."; msg.className = "acct-msg err"; msg.hidden = false; return; }
    const b = f.querySelector("button"); b.disabled = true; b.textContent = "Checking…";
    try {
      const r = await fetch(`/api/track?order=${encodeURIComponent(no)}&email=${encodeURIComponent(email)}`, { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.order) throw new Error(r.status === 404 ? "nf" : "err");
      render(j.order);
    } catch (err) {
      msg.innerHTML = err.message === "nf" ? "We couldn't find an order with that number and email. Please check both, or <a href=\"#\" onclick=\"window.zarellTicket && zarellTicket('I need help tracking my order " + no + "'); return false;\">ask Customer Care</a>." : "Tracking isn't available right now. Please try again shortly.";
      msg.className = "acct-msg err"; msg.hidden = false;
    }
    b.disabled = false; b.textContent = "Track order";
  };
  function render(o) {
    const rank = RANK[o.status] ?? 0;
    const steps = o.status === "cancelled" ? `<p class="acct-msg err">This order was cancelled. Questions? Contact Customer Care.</p>`
      : o.status === "pending" ? `<p class="acct-msg">We're waiting for payment to be confirmed for this order.</p>`
      : `<ol class="trk-steps">${STEPS.map(([k, label, at], i) => `<li class="${i <= rank ? "done" : ""} ${i === rank ? "now" : ""}"><span></span><b>${label}</b><small>${at && o[at] ? date(o[at]) : i === rank ? "Current status" : ""}</small></li>`).join("")}</ol>`;
    out.innerHTML = `<div class="acct-card trk">
      <div class="trk-head"><div><span class="hs-tag">Order</span><h2>${esc(o.orderNo)}</h2><small>Placed ${date(o.created)}${o.city ? " · delivering to " + esc(o.city) : ""}</small></div><span class="ord-st ${o.status}">${esc(o.label)}</span></div>
      ${steps}
      ${o.tracking ? `<div class="trk-parcel"><div><b>${esc(o.tracking.carrier)}</b><span>Tracking number ${esc(o.tracking.number)}</span></div>${o.tracking.url ? `<a class="btn" href="${esc(o.tracking.url)}" target="_blank" rel="noopener">Track parcel</a>` : ""}</div>`
        : o.status === "paid" || o.status === "processing" ? `<p class="muted" style="margin-top:6px">We'll email your tracking number as soon as your order ships.</p>` : ""}
      <div class="ord" style="margin-top:20px">${o.items.map((i) => `<div class="ord-it">${i.img ? `<img src="${esc(i.img)}" alt="">` : ""}<div><b>${esc(i.name)}</b><span>${esc(i.opts || "")} · Qty ${i.qty}</span></div><span>$${(i.price * i.qty).toFixed(2)}</span></div>`).join("")}
        <div class="ord-it"><div><b>Total</b></div><b>$${Number(o.total).toFixed(2)}</b></div></div>
    </div>`;
  }
})();
