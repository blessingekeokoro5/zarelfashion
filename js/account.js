/* ============================================================
   ZAREL — My Account (orders, gift cards, store credit, notify list,
   notifications, my info, addresses). Uses /api/auth.
   ============================================================ */
(function () {
  const app = document.getElementById("acctApp");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TABS = [["account", "account", "Account"], ["orders", "orders", "My orders"], ["gift-cards", "gift", "Gift Cards"], ["store-credit", "credit", "Store Credit"],
    ["notify", "notify", "Notify Me List"], ["notifications", "bell", "Notifications"], ["info", "info", "My Info"], ["addresses", "address", "Addresses"]];
  const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];
  let acct = null;

  function signedOut() {
    document.getElementById("acctTitle").textContent = "Log in / Sign up";
    app.innerHTML = `<div class="acct-card acct-narrow"><div id="pageLogin"></div></div>`;
    zLoginForm(document.getElementById("pageLogin"), () => location.reload(), { focus: true });
  }
  function shell(tab) {
    document.getElementById("acctTitle").textContent = "Hi, " + (acct.name || acct.email.split("@")[0]);
    app.innerHTML = `<div class="acct-layout">
      <aside class="acct-side">${TABS.map(([t, ic, label]) => `<a href="#${t}" class="${t === tab ? "on" : ""}">${ACCT_ICONS[ic]}<span>${label}</span></a>`).join("")}
        <button type="button" class="lg-out" id="pgOut">Sign out</button></aside>
      <div class="acct-main" id="acctMain"></div></div>`;
    document.getElementById("pgOut").onclick = async () => { await zAuth.logout(); location.href = "index.html"; };
  }
  const card = (title, body) => `<div class="acct-card"><h2 class="acct-h">${title}</h2>${body}</div>`;
  const msg = (el, t, ok) => { el.textContent = t; el.className = "acct-msg " + (ok ? "ok" : "err"); el.hidden = false; };

  async function render() {
    const tab = (location.hash || "#account").slice(1);
    const known = TABS.find((t) => t[0] === tab) ? tab : "account";
    shell(known);
    const main = document.getElementById("acctMain");
    if (known === "account") {
      const wish = typeof getWish === "function" ? getWish().length : 0;
      main.innerHTML = card("Account", `<p class="muted">Signed in as <b>${esc(acct.email)}</b></p>
        <div class="acct-tiles">
          <a href="#orders">${ACCT_ICONS.orders}<b>My orders</b><span>Track and view your orders</span></a>
          <a href="#addresses">${ACCT_ICONS.address}<b>Addresses</b><span>${(acct.addresses || []).length} saved</span></a>
          <a href="wishlist.html">${ACCT_ICONS.notify}<b>Wishlist</b><span>${wish} saved ${wish === 1 ? "piece" : "pieces"}</span></a>
          <a href="#info">${ACCT_ICONS.info}<b>My Info</b><span>Name and phone</span></a>
        </div>`);
    } else if (known === "orders") {
      main.innerHTML = card("My orders", `<p class="muted">Loading your orders…</p>`);
      let orders = [];
      try { orders = (await zAuth.api("GET", null, "?action=orders")).orders || []; } catch (e) {}
      const label = { paid: "Order confirmed", processing: "Being prepared", pending: "Awaiting payment", cancelled: "Cancelled", shipped: "Shipped", delivered: "Delivered" };
      main.innerHTML = card("My orders", orders.length ? orders.map((o) => `<div class="ord">
          <div class="ord-head"><div><b>${esc(o.orderNo)}</b><span>${new Date(o.created).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}</span></div>
            <span class="ord-st ${o.status}">${label[o.status] || esc(o.status)}</span><b>$${Number(o.total).toFixed(2)}</b></div>
          <div class="ord-it" style="justify-content:space-between"><span>${o.tracking && o.tracking.number ? esc(o.tracking.carrier) + " · " + esc(o.tracking.number) : "Tracking number sent by email once shipped"}</span><a class="link-line" href="track.html?order=${encodeURIComponent(o.orderNo)}">Track order</a></div>
          <div class="ord-items">${o.items.map((i) => `<div class="ord-it">${i.img ? `<img src="${esc(i.img)}" alt="">` : ""}<div><b>${esc(i.name)}</b><span>${esc(i.opts || "")} · Qty ${i.qty}</span></div><span>$${(i.price * i.qty).toFixed(2)}</span></div>`).join("")}</div>
        </div>`).join("") : `<div class="acct-empty">${ACCT_ICONS.orders}<p>You haven't placed any orders yet.</p><a class="btn" href="shop.html?cat=New In">Start shopping</a></div>`);
    } else if (known === "gift-cards") {
      main.innerHTML = card("Gift Cards", `<div class="acct-empty">${ACCT_ICONS.gift}<p>You don't have any gift cards yet.</p><p class="muted">Gift cards you receive or buy will appear here.</p><a class="btn btn--ghost" href="customer-care.html">Ask about gift cards</a></div>`);
    } else if (known === "store-credit") {
      main.innerHTML = card("Store Credit", `<div class="credit-bal"><span>Available balance</span><b>$0.00</b></div><p class="muted">Store credit from returns or goodwill is added here and can be used at checkout.</p>`);
    } else if (known === "notify") {
      main.innerHTML = card("Notify Me List", `<div class="acct-empty">${ACCT_ICONS.notify}<p>Nothing on your Notify Me list yet.</p><p class="muted">When a piece you love sells out, save it and we'll let you know when it's back.</p><a class="btn btn--ghost" href="wishlist.html">View your wishlist</a></div>`);
    } else if (known === "notifications") {
      const p = acct.prefs || {};
      main.innerHTML = card("Notifications", `<form class="acct-form" id="nf">
        <label class="tog"><input type="checkbox" name="orders" ${p.orders !== false ? "checked" : ""}><span><b>Order updates</b>Confirmation, delivery estimate and shipping emails</span></label>
        <label class="tog"><input type="checkbox" name="newArrivals" ${p.newArrivals ? "checked" : ""}><span><b>New arrivals</b>Be first to see new pieces</span></label>
        <label class="tog"><input type="checkbox" name="sales" ${p.sales ? "checked" : ""}><span><b>Sales &amp; offers</b>Private sales and member offers</span></label>
        <button class="btn" type="submit">Save preferences</button><p class="acct-msg" hidden></p></form>`);
      const f = document.getElementById("nf");
      f.onsubmit = async (e) => { e.preventDefault(); try { acct = (await zAuth.api("POST", { action: "update", prefs: { orders: f.orders.checked, newArrivals: f.newArrivals.checked, sales: f.sales.checked } })).account; msg(f.querySelector(".acct-msg"), "Preferences saved.", true); } catch (err) { msg(f.querySelector(".acct-msg"), "Couldn't save. Please try again."); } };
    } else if (known === "info") {
      main.innerHTML = card("My Info", `<form class="acct-form" id="inf">
        <div class="field"><label>Full name</label><input name="name" value="${esc(acct.name)}" autocomplete="name"></div>
        <div class="field"><label>Email</label><input value="${esc(acct.email)}" disabled></div>
        <div class="field"><label>Mobile</label><input name="phone" value="${esc(acct.phone)}" autocomplete="tel" placeholder="04xx xxx xxx"></div>
        <button class="btn" type="submit">Save</button><p class="acct-msg" hidden></p></form>`);
      const f = document.getElementById("inf");
      f.onsubmit = async (e) => { e.preventDefault(); try { acct = (await zAuth.api("POST", { action: "update", name: f.name.value, phone: f.phone.value })).account; zSetAcctLabel((acct.name || acct.email).split(/[ @]/)[0]); msg(f.querySelector(".acct-msg"), "Saved.", true); } catch (err) { msg(f.querySelector(".acct-msg"), "Couldn't save. Please try again."); } };
    } else if (known === "addresses") {
      const list = acct.addresses || [];
      main.innerHTML = card("Addresses", `${list.length ? `<div class="addr-list">${list.map((x, i) => `<div class="addr">${i === 0 ? `<span class="addr-def">Default</span>` : ""}<b>${esc(x.name)}</b><p>${esc(x.line1)}${x.line2 ? "<br>" + esc(x.line2) : ""}<br>${esc(x.city)} ${esc(x.state)} ${esc(x.postcode)}<br>Australia${x.phone ? "<br>" + esc(x.phone) : ""}</p>
          <div class="addr-act"><button data-def="${x.id}" ${i === 0 ? "hidden" : ""}>Make default</button><button data-del="${x.id}">Remove</button></div></div>`).join("")}</div>` : `<p class="muted">No saved addresses yet.</p>`}
        <h3 class="acct-h3">Add an address</h3>${addrForm()}`);
      main.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => { acct = (await zAuth.api("POST", { action: "address-delete", id: b.dataset.del })).account; render(); }));
      main.querySelectorAll("[data-def]").forEach((b) => (b.onclick = async () => { const x = list.find((y) => y.id === b.dataset.def); acct = (await zAuth.api("POST", { action: "address-save", address: { ...x, default: true } })).account; render(); }));
      const f = document.getElementById("adf");
      f.onsubmit = async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); d.default = !!f.default.checked;
        try { acct = (await zAuth.api("POST", { action: "address-save", address: d })).account; render(); } catch (err) { msg(f.querySelector(".acct-msg"), "Please complete the address (4-digit postcode)."); } };
    }
    window.scrollTo({ top: 0 });
  }
  function addrForm() {
    return `<form class="acct-form addr-form" id="adf">
      <div class="field"><label>Full name</label><input name="name" value="${esc(acct.name)}" required></div>
      <div class="field"><label>Street address</label><input name="line1" required autocomplete="address-line1"></div>
      <div class="field"><label>Apartment, unit (optional)</label><input name="line2" autocomplete="address-line2"></div>
      <div class="addr-row"><div class="field"><label>Suburb</label><input name="city" required autocomplete="address-level2"></div>
        <div class="field"><label>State</label><select name="state" required>${STATES.map((s) => `<option>${s}</option>`).join("")}</select></div>
        <div class="field"><label>Postcode</label><input name="postcode" required pattern="\\d{4}" inputmode="numeric" maxlength="4"></div></div>
      <div class="field"><label>Phone (optional)</label><input name="phone" value="${esc(acct.phone)}" autocomplete="tel"></div>
      <label class="tog small"><input type="checkbox" name="default"><span>Make this my default address</span></label>
      <button class="btn" type="submit">Save address</button><p class="acct-msg" hidden></p></form>`;
  }
  async function boot() {
    acct = await zAuth.me(true);
    if (!acct) return signedOut();
    render();
  }
  window.addEventListener("hashchange", () => { if (acct) render(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
