/* ============================================================
   ZAREL — checkout: contact → delivery → pay securely with Stripe
   ============================================================ */
(function () {
  const app = document.getElementById("coApp");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"];
  const SHIP_EXPRESS = 12;
  let chosenShip = "express";

  /* ---- Estimated weight per product type (kg) ---- */
  const TYPE_WEIGHT = {
    "Small Bags": 0.4, "Medium Bags": 0.6, "Large Bags": 0.9,
    "Mini Dresses": 0.3, "Midi Dresses": 0.5, "Maxi Dresses": 0.7,
    "Gowns": 1.0, "Denim Dresses": 0.6,
    "Bob Wigs": 0.25, "Braided Wigs": 0.35, "Cornrow Wigs": 0.35,
    "Curly & Wavy Wigs": 0.35, "Locs Wigs": 0.35, "Twist Wigs": 0.3
  };
  const CAT_WEIGHT = { "Bags": 0.5, "Dresses": 0.5, "Bubu Gowns": 0.8, "Hair & Wigs": 0.3 };
  const DEFAULT_WEIGHT = 0.4;

  function itemWeight(item) {
    const p = findProduct(item.id);
    if (!p) return DEFAULT_WEIGHT;
    if (p.weight) return parseFloat(p.weight) || DEFAULT_WEIGHT;
    return TYPE_WEIGHT[p.type] || CAT_WEIGHT[p.cat] || DEFAULT_WEIGHT;
  }

  function cartWeight(cart) {
    return cart.reduce((kg, i) => kg + itemWeight(i) * i.qty, 0);
  }

  /* ---- State-based standard shipping zones (Australia Post style) ---- */
  const ZONE_RATES = {
    NSW: { base: 7.50, perKg: 1.50 },
    ACT: { base: 7.50, perKg: 1.50 },
    VIC: { base: 7.50, perKg: 1.50 },
    QLD: { base: 8.50, perKg: 2.00 },
    SA:  { base: 8.50, perKg: 2.00 },
    TAS: { base: 9.50, perKg: 2.00 },
    WA:  { base: 10.50, perKg: 2.50 },
    NT:  { base: 11.50, perKg: 3.00 }
  };

  function standardFee(state, weight) {
    const z = ZONE_RATES[state] || ZONE_RATES.NSW;
    return Math.round((z.base + z.perKg * weight) * 100) / 100;
  }

  function shipFee(sub, state, weight) {
    if (sub >= ZAREL.freeShipOver) return 0;
    return chosenShip === "standard" ? standardFee(state, weight) : SHIP_EXPRESS;
  }

  function summary(cart, member) {
    const full = cart.reduce((n, i) => n + payFor(i.price) * i.qty, 0);
    const off = member ? Math.round(full * 10) / 100 : 0;
    const sub = full - off;
    const ship = shipFee(sub, "NSW", cartWeight(cart));
    const items = cart.map((i) => { const p = findProduct(i.id); const c = p && (p.colours || []).find((x) => x.name === i.colour);
      return `<div class="co-item"><div class="co-thumb">${p ? productMedia(p, c && c.hex) : ""}<span>${i.qty}</span></div>
        <div><b>${esc(i.name)}</b><small>${esc([i.colour, i.size].filter(Boolean).join(" · "))}</small></div><span>${money(payFor(i.price) * i.qty)}</span></div>`; }).join("");
    return `<aside class="co-sum">
      <h3>Order summary</h3>${items}
      <div class="summary-row"><span>Subtotal</span><span>${money(full)}</span></div>
      ${member ? `<div class="summary-row" style="color:#2e8b57"><span>Member welcome offer (10%)</span><span>−${money(off)}</span></div>` : ""}
      <div class="summary-row"><span>Shipping</span><span id="sumShip">${ship ? money(ship) : "Free"}</span></div>
      ${ship && sub < ZAREL.freeShipOver ? `<p class="co-hint" id="shipHint">Add ${money(ZAREL.freeShipOver - sub)} more for free shipping.</p>` : ""}
      <div class="summary-row total"><span>Total</span><span id="sumTotal">${money(sub + ship)} <small>AUD</small></span></div>
      ${member ? `<p class="co-hint">Your 10% members' welcome offer is applied to this first order.</p>` : `<p class="co-hint"><a href="account.html">Sign in or join free</a> — members save ${money(nmExtra())} on every item, plus 10% off their first order.</p>`}
    </aside>`;
  }

  async function boot() {
    const cart = getCart();
    if (!cart.length) { app.innerHTML = `<div class="empty" style="grid-column:1/-1"><h2>Your bag is empty</h2><p class="muted">Add a piece to your bag to check out.</p><a class="btn" href="shop.html" style="margin-top:18px">Shop new in</a></div>`; return; }
    const acct = await zAuth.me();
    const addrs = (acct && acct.addresses) || [];
    const a0 = addrs[0] || {};
    const cancelled = new URLSearchParams(location.search).get("cancelled");
    const weight = cartWeight(cart);
    const sub = cart.reduce((n, i) => n + payFor(i.price) * i.qty, 0);
    const initState = a0.state || STATES[0];
    const initStd = sub >= ZAREL.freeShipOver ? 0 : standardFee(initState, weight);
    const initExp = sub >= ZAREL.freeShipOver ? 0 : SHIP_EXPRESS;
    app.innerHTML = `<form class="co-form" id="coForm" novalidate>
      ${cancelled ? `<p class="acct-msg">Payment was cancelled. Your bag is saved, so you can try again whenever you're ready.</p>` : ""}
      <div class="co-step"><h3><span>1</span>Contact</h3>
        ${acct ? `<p class="co-signed">Signed in as <b>${esc(acct.email)}</b></p><input type="hidden" name="email" value="${esc(acct.email)}">`
          : `<p class="co-signed">Have an account? <button type="button" class="lg-link" id="coLogin">Log in</button> for faster checkout, or continue as a guest.</p>
             <div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email"></div>`}
        <div class="field"><label>Mobile (for delivery updates)</label><input name="phone" type="tel" autocomplete="tel" value="${esc((acct && acct.phone) || a0.phone || "")}" placeholder="04xx xxx xxx"></div>
      </div>
      <div class="co-step"><h3><span>2</span>Delivery address</h3>
        ${addrs.length ? `<div class="field"><label>Saved addresses</label><select id="coSaved">${addrs.map((x, i) => `<option value="${i}">${esc(x.name)}, ${esc(x.line1)}, ${esc(x.city)} ${esc(x.state)}</option>`).join("")}<option value="new">Use a new address…</option></select></div>` : ""}
        <div class="field"><label>Full name</label><input name="name" required autocomplete="name" value="${esc(a0.name || (acct && acct.name) || "")}"></div>
        <div class="field"><label>Street address</label><input name="line1" required autocomplete="address-line1" value="${esc(a0.line1 || "")}"></div>
        <div class="field"><label>Apartment, unit, etc. (optional)</label><input name="line2" autocomplete="address-line2" value="${esc(a0.line2 || "")}"></div>
        <div class="addr-row">
          <div class="field"><label>Suburb</label><input name="city" required autocomplete="address-level2" value="${esc(a0.city || "")}"></div>
          <div class="field"><label>State</label><select name="state" required autocomplete="address-level1">${STATES.map((s) => `<option ${initState === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
          <div class="field"><label>Postcode</label><input name="postcode" required inputmode="numeric" maxlength="4" autocomplete="postal-code" value="${esc(a0.postcode || "")}"></div>
        </div>
        <p class="co-hint">Country: Australia</p>
        ${acct ? `<label class="tog small"><input type="checkbox" name="saveAddr" ${addrs.length ? "" : "checked"}><span>Save this address to my account</span></label>` : ""}
      </div>
      <div class="co-step"><h3><span>3</span>Delivery</h3>
        <label class="co-ship"><input type="radio" name="shipMethod" value="standard"><span><b>Standard shipping</b><small>With Australia Post, tracked across Australia. Estimated 5–10 business days. Rate based on your location and parcel weight.</small></span><b class="shipTag" id="stdPrice">${initStd ? money(initStd) : "Free"}</b></label>
        <label class="co-ship"><input type="radio" name="shipMethod" value="express" checked><span><b>Express shipping</b><small>With Australia Post, tracked across Australia. Estimated 1–3 business days.</small></span><b class="shipTag" id="expPrice">${initExp ? money(initExp) : "Free"}</b></label>
        <p class="co-hint" id="weightNote">Estimated parcel weight: ${weight.toFixed(2)} kg</p>
      </div>
      <div class="co-step"><h3><span>4</span>Payment</h3>
        <p class="co-pay-note">You'll pay on Stripe's secure payment page. Card details never touch our website.</p>
        <div class="co-pay-icons"><span class="pay-chip">Visa</span><span class="pay-chip">Mastercard</span><span class="pay-chip">AMEX</span><span class="pay-chip">Apple&nbsp;Pay</span><span class="pay-chip">G&nbsp;Pay</span><span class="pay-chip">Zip</span><span class="pay-chip">Klarna</span><span class="pay-chip">WeChat&nbsp;Pay</span></div>
        <button class="btn btn--block co-pay" type="submit">Continue to secure payment</button>
        <p class="acct-msg" id="coMsg" hidden></p>
        <p class="co-hint">🔒 Payments processed securely by Stripe. By placing your order you agree to our <a href="policies.html#terms">Terms &amp; Conditions</a>.</p>
      </div>
    </form>${summary(cart, !!(acct && acct.memberOffer))}`;
    const f = document.getElementById("coForm");

    const updateShipUI = () => {
      const state = f.state.value;
      const std = sub >= ZAREL.freeShipOver ? 0 : standardFee(state, weight);
      const exp = sub >= ZAREL.freeShipOver ? 0 : SHIP_EXPRESS;
      const stdEl = document.getElementById("stdPrice"); if (stdEl) stdEl.textContent = std ? money(std) : "Free";
      const expEl = document.getElementById("expPrice"); if (expEl) expEl.textContent = exp ? money(exp) : "Free";
      const ship = shipFee(sub, state, weight);
      const ss = document.getElementById("sumShip"); if (ss) ss.textContent = ship ? money(ship) : "Free";
      const st = document.getElementById("sumTotal"); if (st) st.innerHTML = `${money(sub + ship)} <small>AUD</small>`;
    };

    f.querySelectorAll('input[name="shipMethod"]').forEach((r) => r.addEventListener("change", () => { chosenShip = f.shipMethod.value; updateShipUI(); }));
    f.state.addEventListener("change", updateShipUI);

    const lg = document.getElementById("coLogin");
    if (lg) lg.onclick = () => { const b = document.getElementById("acctBtn"); if (b) { window.scrollTo({ top: 0, behavior: "smooth" }); b.click(); } };
    const sel = document.getElementById("coSaved");
    if (sel) sel.onchange = () => { const x = addrs[sel.value] || {}; ["name", "line1", "line2", "city", "postcode"].forEach((k) => (f[k].value = x[k] || (k === "name" && acct ? acct.name || "" : ""))); if (x.state) { f.state.value = x.state; updateShipUI(); } if (f.saveAddr) f.saveAddr.checked = sel.value === "new"; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const m = document.getElementById("coMsg"); m.hidden = true;
      const d = Object.fromEntries(new FormData(f));
      const bad = !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(d.email || "") ? "Please enter a valid email address." : !d.name ? "Please enter your full name." : !d.line1 || !d.city ? "Please complete your delivery address." : !/^\d{4}$/.test(d.postcode || "") ? "Please enter a 4-digit postcode." : "";
      if (bad) { m.textContent = bad; m.className = "acct-msg err"; m.hidden = false; return; }
      const btn = f.querySelector(".co-pay"); btn.disabled = true; btn.textContent = "Opening secure payment…";
      try {
        if (acct && d.saveAddr) zAuth.api("POST", { action: "address-save", address: { name: d.name, line1: d.line1, line2: d.line2, city: d.city, state: d.state, postcode: d.postcode, phone: d.phone } }).catch(() => {});
        const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          items: getCart().map((i) => ({ id: i.id, colour: i.colour, size: i.size, qty: i.qty })),
          customer: { email: d.email, name: d.name, phone: d.phone }, address: { line1: d.line1, line2: d.line2, city: d.city, state: d.state, postcode: d.postcode },
          shipMethod: f.shipMethod.value }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.url) { location.href = j.url; return; }
        throw new Error(j.error || "unavailable");
      } catch (err) {
        btn.disabled = false; btn.textContent = "Continue to secure payment";
        m.innerHTML = err.message === "missing_address" ? "Please check your delivery address." : `Card payments aren't available right now. Please <a href="#" onclick="window.zarellTicket && zarellTicket('I would like to place an order'); return false;">contact Customer Care</a> and we'll help you order.`;
        m.className = "acct-msg err"; m.hidden = false;
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
