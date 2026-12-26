/* ============================================================
   ZAREL — app logic (nav, cart, product rendering, pages)
   ============================================================ */

/* ---------- Helpers ---------- */
const money = (n) => { const v = Number(n || 0), d = v % 1 ? 2 : 0; return "$" + v.toLocaleString("en-AU", { minimumFractionDigits: d, maximumFractionDigits: d }); };
const findProduct = (id) => (typeof PRODUCTS !== "undefined") && PRODUCTS.find((p) => p.id === id);
/* Some pieces cost more in a bigger size or lace cap: p.prices = { "Full lace": 590 } */
const priceFor = (p, size) => (p.prices && p.prices[size]) || p.price;
const priceVaries = (p) => !!p.prices && new Set(Object.values(p.prices)).size > 1;
const qs = (s, el = document) => el.querySelector(s);
/* Member pricing: catalogue prices are for signed-in members; everyone else pays nonMemberExtra more. */
const nmExtra = () => (typeof ZAREL !== "undefined" && ZAREL.nonMemberExtra) || 0;
const isMember = () => typeof zAuth !== "undefined" && !!zAuth.account;
const payFor = (base) => Math.round((base + (isMember() ? 0 : nmExtra())) * 100) / 100;
const priceTag = (base, from) => `${from ? "From " : ""}${money(base + nmExtra())} <small class="mprice" style="display:block">Members ${from ? "from " : ""}${money(base)}</small>`;

/* ---------- Cart (localStorage) ---------- */
const CART_KEY = "zarell_cart";
function getCart() { try { const c = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); return typeof PRODUCTS === "undefined" ? c : c.filter((i) => findProduct(i.id)).map((i) => ({ ...i, price: priceFor(findProduct(i.id), i.size) })); /* drops pieces no longer sold */ } catch (e) { return []; } }
function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} updateCartCount(); }
function cartCount() { return getCart().reduce((n, i) => n + i.qty, 0); }
function cartTotal() { return getCart().reduce((n, i) => n + payFor(i.price) * i.qty, 0); }
function updateCartCount() {
  const el = qs("#cartCount"); if (!el) return;
  const n = cartCount(); el.textContent = n; el.style.display = n > 0 ? "inline-grid" : "none";
}
function lineKey(id, colour, size) { return [id, colour || "", size || ""].join("|"); }
/* Most we can sell of a colour (Infinity when no stock figure is set) */
function stockFor(p, colour) { const c = ((p && p.colours) || []).find((x) => x.name === colour); return c && c.stock ? c.stock : Infinity; }
function addToCart(id, qty, colour, size) {
  const p = findProduct(id); if (!p) return;
  qty = qty || 1;
  const cart = getCart();
  const key = lineKey(id, colour, size);
  const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
  const max = stockFor(p, colour);
  if (line) line.qty = Math.min(max, line.qty + qty);
  else cart.push({ id: p.id, name: p.name, price: priceFor(p, size), cat: p.cat, ph: p.ph, colour: colour || "", size: size || "", qty: Math.min(max, qty) });
  saveCart(cart);
  openMiniBag(p, colour, size);
}
function shipProgress(sub) {
  const goal = ZAREL.freeShipOver, pct = Math.min(100, Math.round((sub / goal) * 100));
  return `<div class="ship-prog"><p>${sub >= goal ? "🎉 You've unlocked <b>free express shipping</b>" : `You're <b>${money(goal - sub)}</b> away from free express shipping`}</p><div class="sp-bar"><i style="width:${pct}%"></i></div></div>`;
}
function openMiniBag(p, colour, size) {
  let d = qs("#miniBag");
  if (!d) { d = document.createElement("div"); d.id = "miniBag"; d.className = "mb"; document.body.appendChild(d); }
  const c = (p.colours || []).find((x) => x.name === colour);
  d.innerHTML = `<div class="mb-shade"></div><aside class="mb-panel" role="dialog" aria-label="Added to your bag">
    <div class="mb-head"><b>✓ Added to your bag</b><button class="mb-x" aria-label="Close">×</button></div>
    <div class="mb-item"><div class="mb-thumb">${productMedia(p, c && c.hex)}</div><div><b>${p.name}</b><small>${[colour, size].filter(Boolean).join(" · ")}</small><span>${money(payFor(priceFor(p, size)))}</span></div></div>
    ${shipProgress(cartTotal())}
    <div class="summary-row"><span>Bag subtotal (${cartCount()} ${cartCount() === 1 ? "item" : "items"})</span><b>${money(cartTotal())}</b></div>
    <a class="btn btn--block" href="checkout.html">Checkout</a>
    <a class="btn btn--ghost btn--block" href="cart.html" style="margin-top:8px">View bag</a>
    <button class="mb-cont" type="button">Continue shopping</button>
  </aside>`;
  requestAnimationFrame(() => d.classList.add("open"));
  const close = () => d.classList.remove("open");
  d.querySelector(".mb-x").onclick = close; d.querySelector(".mb-shade").onclick = close; d.querySelector(".mb-cont").onclick = close;
  document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); } });
}
function removeFromCart(key) { saveCart(getCart().filter((i) => lineKey(i.id, i.colour, i.size) !== key)); }
function setQty(key, q) {
  const cart = getCart();
  const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
  if (!line) return;
  line.qty = Math.min(stockFor(findProduct(line.id), line.colour), Math.max(1, q)); saveCart(cart);
  if (document.body.dataset.page === "cart") renderCartPage();
}

/* ---------- Wishlist (localStorage) ---------- */
const WISH_KEY = "zarell_wish";
function getWish() { try { return JSON.parse(localStorage.getItem(WISH_KEY) || "[]"); } catch (e) { return []; } }
function isWished(id) { return getWish().indexOf(id) >= 0; }
function toggleWish(id, btn, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  let w = getWish();
  const on = w.indexOf(id) < 0;
  w = on ? w.concat(id) : w.filter((x) => x !== id);
  try { localStorage.setItem(WISH_KEY, JSON.stringify(w)); } catch (e) {}
  document.querySelectorAll(`[data-wish="${id}"]`).forEach((b) => b.classList.toggle("on", on));
  updateWishCount();
  const p = findProduct(id);
  showToast(on ? `Saved ${p ? p.name : "piece"} to your wishlist` : "Removed from your wishlist");
  if (document.body.dataset.page === "wishlist") renderWishlistPage();
}
function updateWishCount() {
  const el = qs("#wishCount"); if (!el) return;
  const n = getWish().length; el.textContent = n; el.style.display = n > 0 ? "inline-grid" : "none";
}
function quickAdd(id, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  const p = findProduct(id); if (!p) return;
  addToCart(id, 1, (p.colours && p.colours[0] && p.colours[0].name) || "", (p.sizes && p.sizes[0]) || "");
}

/* ---------- Toast ---------- */
let toastT;
function showToast(msg) {
  let t = qs("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- Header / footer ---------- */
/* ---- Icons ---- */
const ICONS = {
  heart: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 20s-7-4.5-7-9.6A3.6 3.6 0 0 1 12 8a3.6 3.6 0 0 1 7 2.4C19 15.5 12 20 12 20z"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>',
  bag: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>',
  camera: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>'
};

/* Women's apparel sub-categories (organised under the Women dropdown) */
const WOMEN_TYPES = ["Jumpsuits", "Two-Piece", "Three-Piece"];
const MEN_TYPES = ["Shirts", "Blazers", "Pants", "Two-Piece", "Shorts", "Suits"];
const TYPE_MAP = { Women: WOMEN_TYPES, Men: MEN_TYPES };
const SHOP_CATS = ["Bubu Gowns", "Bags", "Slides", "Shoes", "Sunglasses"];
const WOMEN_CATS = ["Women", "Dresses", "Wedding", "Bubu Gowns"];
const typeUrl = (c, t) => `shop.html?cat=${encodeURIComponent(c)}&type=${encodeURIComponent(t)}`;
function subDropdown(c, title) { return `<div class="cat-drop cat-drop--sm"><div><h5>${title}</h5><a href="${catUrl(c)}">All ${c}</a>${SUBTYPES[c].map((t) => `<a href="${typeUrl(c, t)}">${t}</a>`).join("")}</div>${c === "Hair & Wigs" ? `<div><h5>Tips &amp; Tutorials</h5><a href="hair-journal.html">Hair &amp; Wigs Journal</a><a href="hair-wig-care.html">Wig Care Guide</a></div>` : ""}</div>`; }   /* "Women" shows all of these */
const dressUrl = (k, v) => `shop.html?cat=Dresses&${k}=${encodeURIComponent(v)}`;
function dressDropdown() {
  return `<div class="cat-drop">
    <div><h5>Shop Dresses</h5><a href="${catUrl("Dresses")}">All Dresses</a><a href="${catUrl("Bubu Gowns")}">Bubu Gowns</a>${DRESS_LENGTHS.map((l) => `<a href="${dressUrl("length", l)}">${l === "Gown" ? "Gowns" : l + " Dresses"}</a>`).join("")}</div>
    <div><h5>By Occasion</h5>${DRESS_OCCASIONS.slice(0, 5).map((o) => `<a href="${dressUrl("occasion", o)}">${o}</a>`).join("")}</div>
    <div><h5>&nbsp;</h5>${DRESS_OCCASIONS.slice(5).map((o) => `<a href="${dressUrl("occasion", o)}">${o}</a>`).join("")}</div>
    <div><h5>By Style</h5>${DRESS_STYLES.map((t) => `<a href="${dressUrl("style", t)}">${t}</a>`).join("")}</div>
  </div>`;
}
const catUrl = (c) => "shop.html?cat=" + encodeURIComponent(c);
function typesColumn(gender) {
  const types = TYPE_MAP[gender];
  if (!types) return `<div><h5>Clothing</h5><a href="shop.html?cat=${encodeURIComponent(gender)}">All ${gender}</a><a href="shop.html?cat=New In">New In</a><a href="shop.html?cat=Sale">Sale</a></div>`;
  return `<div><h5>${gender === "Women" ? "Apparel" : "Clothing"}</h5>${types.map((t) => `<a href="shop.html?type=${encodeURIComponent(t)}&cat=${encodeURIComponent(gender)}">${t}</a>`).join("")}</div>`;
}

function brandsByRegion() {
  const out = {};
  ((typeof BRANDS !== "undefined") ? BRANDS : []).forEach((b) => { (out[b.region || "Featured"] = out[b.region || "Featured"] || []).push(b); });
  return out;
}
function brandColumnHtml() {
  const grouped = brandsByRegion();
  const order = (typeof BRAND_REGIONS !== "undefined") ? BRAND_REGIONS : Object.keys(grouped);
  return `<div class="drop-brands"><h5>Shop by Brand</h5>${order.map((r) => {
    const list = grouped[r] || [];
    if (!list.length) return "";
    return `<div class="drop-region">${r}</div>` + list.map((b) => `<a href="shop.html?brand=${encodeURIComponent(b.name)}">${b.name}</a>`).join("");
  }).join("")}</div>`;
}
function catDropdown(gender) {
  return `<div class="cat-drop">
    <div><h5>Shop ${gender}</h5><a href="shop.html?cat=${encodeURIComponent(gender)}">All ${gender}</a>${gender === "Women" ? `<a href="${catUrl("Dresses")}">Dresses</a><a href="${catUrl("Bubu Gowns")}">Bubu Gowns</a>` : ""}<a href="shop.html?cat=New In">New In</a><a href="shop.html?cat=Sale">Sale</a></div>
    ${typesColumn(gender)}
    <div><h5>Categories</h5>${SHOP_CATS.concat(["Jewellery"]).map((c) => `<a href="${catUrl(c)}">${c}</a>`).join("")}<a href="look.html">Shop the Look</a></div>
    ${brandColumnHtml()}
  </div>`;
}

function buildHeader() {
  const GENDERS = ["Women", "Men"];
  const catRow = GENDERS.map((g) => `<li class="cat-item"><a href="${catUrl(g)}">${g} <span class="cc">▾</span></a>${catDropdown(g)}</li>`).join("")
    + `<li class="cat-item"><a href="${catUrl("Dresses")}">Dresses <span class="cc">▾</span></a>${dressDropdown()}</li>`
    + `<li class="cat-item"><a href="${catUrl("Wedding")}">Wedding <span class="cc">▾</span></a>${subDropdown("Wedding", "Shop Wedding")}</li>`
    + SHOP_CATS.map((c) => SUBTYPES[c] ? `<li class="cat-item"><a href="${catUrl(c)}">${c} <span class="cc">▾</span></a>${subDropdown(c, "Shop " + c)}</li>` : `<li class="cat-item"><a href="${catUrl(c)}">${c}</a></li>`).join("")
    + `<li class="cat-item"><a href="${catUrl("Jewellery")}">Jewellery <span class="cc">▾</span></a>${subDropdown("Jewellery", "Shop Jewellery")}</li>`
    + `<li class="cat-item"><a href="${catUrl("Hair & Wigs")}">Hair &amp; Wigs <span class="cc">▾</span></a>${subDropdown("Hair & Wigs", "Shop Hair")}</li>`;
  const brands = (typeof BRANDS !== "undefined") ? BRANDS : [];
  const mDrawer = `
    <ul class="m-list">
      <li><a href="index.html">Home</a></li>
      <li><a href="shop.html">Shop</a></li>
      ${GENDERS.map((g) => `<li class="m-acc"><div class="m-acc-head"><a href="shop.html?cat=${encodeURIComponent(g)}">${g}</a><button type="button" class="m-chev" onclick="zToggle(this)">▾</button></div>
        <ul class="m-acc-body">
          ${(TYPE_MAP[g] || []).map((t) => `<li><a href="shop.html?type=${encodeURIComponent(t)}&cat=${encodeURIComponent(g)}">${t}</a></li>`).join("")}
          <li><a href="look.html">Shop the Look</a></li>
          <li class="m-sub-h">Shop by Brand</li>
          ${(typeof BRAND_REGIONS !== "undefined" ? BRAND_REGIONS : []).map((r) => { const list = (brandsByRegion()[r] || []); return list.length ? `<li class="m-sub-r">${r}</li>` + list.map((b) => `<li><a href="shop.html?brand=${encodeURIComponent(b.name)}">${b.name}</a></li>`).join("") : ""; }).join("")}
        </ul></li>`).join("")}
      <li class="m-acc"><div class="m-acc-head"><a href="${catUrl("Dresses")}">Dresses</a><button type="button" class="m-chev" onclick="zToggle(this)">▾</button></div>
        <ul class="m-acc-body">
          <li class="m-sub-h">By Occasion</li>${DRESS_OCCASIONS.map((o) => `<li><a href="${dressUrl("occasion", o)}">${o}</a></li>`).join("")}
          <li class="m-sub-h">By Style</li>${DRESS_STYLES.map((t) => `<li><a href="${dressUrl("style", t)}">${t}</a></li>`).join("")}
          <li class="m-sub-h">By Length</li>${DRESS_LENGTHS.map((l) => `<li><a href="${dressUrl("length", l)}">${l}</a></li>`).join("")}
        </ul></li>
      ${["Wedding", "Bags", "Jewellery", "Hair & Wigs"].map((c) => `<li class="m-acc"><div class="m-acc-head"><a href="${catUrl(c)}">${c}</a><button type="button" class="m-chev" onclick="zToggle(this)">▾</button></div>
        <ul class="m-acc-body">${SUBTYPES[c].map((t) => `<li><a href="${typeUrl(c, t)}">${t}</a></li>`).join("")}${c === "Hair & Wigs" ? `<li><a href="hair-journal.html">Hair &amp; Wigs Journal</a></li><li><a href="hair-wig-care.html">Wig Care Guide</a></li>` : ""}</ul></li>`).join("")}
      ${SHOP_CATS.filter((c) => !SUBTYPES[c]).map((c) => `<li><a href="${catUrl(c)}">${c}</a></li>`).join("")}
      <li><a class="sale" href="shop.html?cat=Sale">Sale</a></li>
      <li><a href="services.html">Services</a></li>
      <li><a href="community.html">Our Newsletter</a></li>
      <li><a href="community.html#podcasts-events">Podcasts &amp; Events</a></li>
      <li><a href="about.html">About</a></li>
      <li><a href="customer-care.html">Customer Care</a></li>
      <li><a href="wishlist.html">Wishlist</a></li>
      <li><a href="account.html">Sign in / Create account</a></li>
    </ul>`;
  return `
    <div class="announce" id="announce">${ANNOUNCEMENTS[0]}</div>
    <header class="site-header">
      <div class="container nav-top">
        <button class="nav-toggle" id="navToggle" aria-label="Menu">&#9776;</button>
        <a class="brand" href="index.html" aria-label="${ZAREL.name}, Luxury Fashion House"><span class="brand-name">Zarel</span><span class="brand-tag">Fashion</span></a>
        <ul class="nav-primary">
          <li><a href="index.html">Home</a></li>
          <li><a href="shop.html">Shop</a></li>
          <li><a href="capsule.html">Capsule</a></li>
          <li><a href="services.html">Services</a></li>
          <li><a href="community.html">Our Newsletter</a></li>
          <li><a class="sale" href="shop.html?cat=Sale">Sale</a></li>
          <li><a href="about.html">About</a></li>
          <li><a href="customer-care.html">Customer Care</a></li>
        </ul>
        <div class="nav-icons">
          <button type="button" class="ni-ico ni-flag" onclick="openCountryBox()" aria-label="Australia, English. Choose your country"><img src="assets/brand/flag-au.svg" alt="Australian flag" width="24" height="12"><small>EN</small></button>
          <div class="acct-menu" id="acctMenu">
            <button type="button" class="ni-ico ni-acct" id="acctBtn" aria-label="Log in or sign up" aria-haspopup="true" aria-expanded="false">${ICONS.user}<span class="ni-lbl" id="acctLbl">Sign in</span></button>
            <div class="acct-pop" id="acctPop" role="dialog" aria-label="Your account"></div>
          </div>
          <a href="wishlist.html" class="ni-ico ni-bag" aria-label="Wishlist">${ICONS.heart}<span class="cart-count" id="wishCount" style="display:none">0</span></a>
          <a href="cart.html" class="ni-ico ni-bag" aria-label="Bag">${ICONS.bag}<span class="cart-count" id="cartCount" style="display:none">0</span></a>
        </div>
      </div>
      <div class="z-search-row">
        <form class="z-search" onsubmit="return zSearch(event)">
          <a class="zs-tag" href="look.html">Get inspired</a>
          <a class="zs-tag" href="shop.html?cat=Sale">Promotions</a>
          <input id="zSearchInput" type="search" placeholder="What are you looking for?" autocomplete="off" aria-label="Search products">
          <button type="button" class="zs-ico" onclick="zVoice()" aria-label="Voice search">${ICONS.mic}</button>
          <button type="button" class="zs-ico" onclick="showToast('Visual search is coming soon')" aria-label="Search by photo">${ICONS.camera}</button>
          <button type="submit" class="zs-btn" aria-label="Search">${ICONS.search}</button>
        </form>
      </div>
      <nav class="nav-cats" id="navCats"><div class="container"><ul class="cat-row">${catRow}</ul></div>
        <div class="cat-panel" id="catPanel"><div class="container"><div class="cat-panel-in" id="catPanelIn"></div></div></div></nav>
      <div class="m-drawer" id="navLinks">${mDrawer}</div>
    </header>`;
}
function zToggle(btn) { const li = btn.closest(".m-acc"); if (li) li.classList.toggle("open"); }
function zSearch(e) { e.preventDefault(); const v = (document.getElementById("zSearchInput").value || "").trim(); if (v) location.href = "shop.html?q=" + encodeURIComponent(v); return false; }
function zVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast("Voice search works in Chrome, Edge or Safari"); return; }
  const r = new SR(); r.lang = "en-AU"; r.interimResults = false;
  showToast("Listening…");
  r.onresult = (ev) => { const s = ev.results[0][0].transcript || ""; const i = document.getElementById("zSearchInput"); if (i) i.value = s; if (s) location.href = "shop.html?q=" + encodeURIComponent(s); };
  try { r.start(); } catch (e) {}
}
const SOCIAL_ICONS = {
  instagram: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M16.6 3c.4 2.2 1.8 3.6 4 3.9v3.1c-1.5 0-2.9-.4-4-1.2v6.4c0 3.4-2.6 5.8-5.8 5.8S5 18.5 5 15.3c0-3.3 2.8-5.9 6.3-5.6v3.2c-1.6-.3-3.1.8-3.1 2.4 0 1.4 1.1 2.5 2.5 2.5 1.5 0 2.6-1.1 2.6-2.9V3h3.3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" width="26" height="22" fill="currentColor"><path d="M22.5 7.2c-.2-1.4-1-2.4-2.4-2.6C18 4.3 12 4.3 12 4.3s-6 0-8.1.3C2.5 4.8 1.7 5.8 1.5 7.2 1.2 9 1.2 12 1.2 12s0 3 .3 4.8c.2 1.4 1 2.4 2.4 2.6 2.1.3 8.1.3 8.1.3s6 0 8.1-.3c1.4-.2 2.2-1.2 2.4-2.6.3-1.8.3-4.8.3-4.8s0-3-.3-4.8zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z"/></svg>',
  snapchat: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2.5c3.1 0 5.3 2.4 5.3 5.4v2.4c.5.2 1.1 0 1.6-.2.6-.2 1.2.5.7 1-.6.6-1.6.9-2.3 1.2.3 1.4 1.8 3.3 3.8 3.9.5.1.4.8 0 1-.8.4-1.8.5-2.4.7-.2.6-.1 1.4-.9 1.4-.7 0-1.4-.3-2.4 0-1.2.4-2 1.8-3.4 1.8s-2.2-1.4-3.4-1.8c-1-.3-1.7 0-2.4 0-.8 0-.7-.8-.9-1.4-.6-.2-1.6-.3-2.4-.7-.4-.2-.5-.9 0-1 2-.6 3.5-2.5 3.8-3.9-.7-.3-1.7-.6-2.3-1.2-.5-.5.1-1.2.7-1 .5.2 1.1.4 1.6.2V7.9c0-3 2.2-5.4 5.3-5.4z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 12 2z"/></svg>',
  pinterest: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.9 0-2.6-1.8-4.4-4.5-4.4-3 0-4.8 2.3-4.8 4.6 0 .9.4 1.9.8 2.4.1.1.1.2.1.3l-.3 1.2c0 .2-.2.3-.4.2-1.4-.6-2.2-2.6-2.2-4.2 0-3.4 2.5-6.6 7.2-6.6 3.8 0 6.7 2.7 6.7 6.3 0 3.8-2.4 6.8-5.7 6.8-1.1 0-2.2-.6-2.5-1.3l-.7 2.6c-.2 1-.9 2.2-1.4 2.9A10 10 0 1 0 12 2z"/></svg>'
};
function buildFooter() {
  const y = new Date().getFullYear();
  const s = ZAREL.socials || {};
  const pays = ["Visa", "Mastercard", "AMEX", "Apple&nbsp;Pay", "G&nbsp;Pay", "Zip", "Klarna", "WeChat&nbsp;Pay"]; // matches the methods switched on in Stripe
  const socials = ["instagram", "tiktok", "facebook"].filter((k) => s[k] && s[k] !== "#")
    .map((k) => `<a href="${s[k] || "#"}" target="_blank" rel="noopener" aria-label="${k.charAt(0).toUpperCase() + k.slice(1)}">${SOCIAL_ICONS[k]}</a>`).join("");
  return `
    <footer class="site-footer ft2">
      <div class="container">
        <div class="ft2-top">
          <div class="ft2-brand">
            <h4>Shop faster with us</h4>
            <a class="ft2-chat" href="customer-care.html" onclick="if (window.zarellLiveChat) { zarellLiveChat(); return false; }">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c.8-3.3 3.4-5.2 6.5-5.2s5.7 1.9 6.5 5.2"/></svg>
              <span><small>Replies instantly</small>Live Chat</span></a>
            <a class="ft2-chat" href="#" onclick="window.zarellChat && zarellChat(); return false;">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H9l-5 4z"/></svg>
              <span><small>Replies instantly</small>AI Assistant</span></a>
            <a class="ft2-chat" href="customer-care.html#ticket" onclick="if (window.zarellTicket) { zarellTicket(); return false; }">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M15 7v10" stroke-dasharray="2 2"/></svg>
              <span><small>Replies by email</small>Raise a Ticket</span></a>
          </div>
          <div class="ft2-col"><h4><button type="button" class="ft2-toggle" aria-expanded="false">Customer Care</button></h4>
            <a href="track.html">Track Order</a>
            <a href="returns.html">Track Return</a>
            <a href="policies.html#shipping">Shipping Info</a>
            <a href="customer-care.html#returns">Returns</a>
          </div>
          <div class="ft2-col"><h4><button type="button" class="ft2-toggle" aria-expanded="false">Company</button></h4>
            <a href="about.html">About Zarel</a>
            <a href="services.html">Services</a>
            <a href="community.html">Our Newsletter</a>
            <a href="community.html#podcasts-events">Podcasts &amp; Events</a>
            <a href="reviews.html">Client Reviews</a>
            <a href="work-with-us.html">Work With Us</a>
            <a href="bulk-orders.html">Bulk Orders</a>
            <a href="gift-cards.html">Gift Cards</a>
          </div>
          <div class="ft2-col"><h4><button type="button" class="ft2-toggle" aria-expanded="false">Quick Links</button></h4>
            <a href="shop.html?cat=New In">New In</a>
            <a href="size-guide.html">Size Guide</a>
            <a href="hair-journal.html">Hair &amp; Wigs Journal</a>
            <a href="hair-wig-care.html">Wig Care Guide</a>
            <a href="look.html">Shop the Look</a>
            <a href="capsule.html">Zarel Capsule</a>
          </div>
          <div class="ft2-sign">
            <h4>Our newsletter: Engage. Get Noticed. Get Gifted.</h4>
            <p class="ft2-fine">Subscribe for discounts and updates, and join our Get Gifted program. <a href="community.html"><b>See how it works</b></a>.</p>
            <form class="ft2-form" data-form="Newsletter" data-success="Thank you, you're on the list and part of Engage. Get Noticed. Get Gifted. Members get 10% off their first order — join free at checkout or in Account.">
              <input type="text" placeholder="Phone number or email" required aria-label="Phone number or email">
              <button type="submit" aria-label="Sign up">›</button>
              <div class="form-success" style="display:none"></div>
            </form>
            <p class="ft2-fine">Members save 10% on their first order. Sign up to hear about new arrivals and private sales first. By signing up you agree to receive marketing messages from Zarel by email or SMS. You can unsubscribe at any time; reply STOP to opt out of texts. See our <a href="policies.html#terms">Terms</a> and <a href="policies.html#privacy">Privacy Policy</a>.</p>
            <div class="ft2-social">${socials}</div>
          </div>
        </div>

        <div class="footer-pay">
          <span class="fp-secure">🔒 Guaranteed safe &amp; secure checkout</span>
          <div class="fp-icons">${pays.map((p) => `<span class="pay-chip">${p}</span>`).join("")}</div>
        </div>

        <div class="ft2-bottom">
          <span>© ${y} ${ZAREL.name}. All rights reserved.</span>
          <nav><a href="policies.html#promo">Promo T&amp;Cs</a><a href="policies.html#privacy">Privacy Policy</a><a href="policies.html#terms">Terms of Service</a><a href="policies.html#returns">Return Policy</a><a href="policies.html#shipping">Shipping Policy</a></nav>
        </div>
      </div>
    </footer>`;
}

function zSetAcctLabel(name) { const l = qs("#acctLbl"); if (l) l.textContent = name || "Sign in"; try { name ? localStorage.setItem("zarell_acct", name) : localStorage.removeItem("zarell_acct"); } catch (e) {} }
/* Floating arrows, bottom left (chat sits bottom right): back to top + previous page */
function injectPageNav() {
  if (qs("#pageNav")) return;
  const cameFromSite = () => { try { return !!document.referrer && new URL(document.referrer).origin === location.origin && window.history.length > 1; } catch (e) { return false; } };
  const isHome = /^\/(index(\.html)?)?$/.test(location.pathname);
  const el = document.createElement("div"); el.id = "pageNav"; el.className = "page-nav";
  const ic = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  el.innerHTML = `<button type="button" class="pn-up" aria-label="Back to top" title="Back to top">${ic("M12 19V5M6 11l6-6 6 6")}</button>`
    + (isHome && !cameFromSite() ? "" : `<button type="button" class="pn-back" aria-label="Previous page" title="Previous page">${ic("M19 12H5M11 6l-6 6 6 6")}</button>`);
  document.body.appendChild(el);
  const up = el.querySelector(".pn-up"), back = el.querySelector(".pn-back");
  up.onclick = () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  // Arrived from outside the site? Go to the home page rather than leaving Zarel.
  if (back) back.onclick = () => { if (cameFromSite()) window.history.back(); else location.href = "index.html"; };
  const show = () => up.classList.toggle("on", window.scrollY > 400);
  window.addEventListener("scroll", show, { passive: true }); show();
}
function injectChrome() {
  const h = qs("#site-header"); if (h) h.innerHTML = buildHeader();
  const f = qs("#site-footer"); if (f) f.innerHTML = buildFooter();
  injectPageNav();
  updateCartCount(); updateWishCount();
  try { const n = localStorage.getItem("zarell_acct"); if (n) zSetAcctLabel(n); } catch (e) {}
  initAcctMenu();
  // desktop category menus open in the header (pushing the page down) instead of covering it
  const nav = qs("#navCats"), panel = qs("#catPanel"), panelIn = qs("#catPanelIn");
  if (nav && panel && panelIn) {
    let shown = null, t = null;
    const close = () => { panel.classList.remove("open"); nav.querySelectorAll(".cat-item.active").forEach((x) => x.classList.remove("active")); shown = null; };
    nav.querySelectorAll(".cat-item").forEach((li) => {
      li.addEventListener("mouseenter", () => {
        clearTimeout(t);
        const drop = li.querySelector(".cat-drop");
        if (!drop) { close(); return; }
        if (shown === li) return;
        nav.querySelectorAll(".cat-item.active").forEach((x) => x.classList.remove("active"));
        li.classList.add("active");
        panelIn.className = "cat-panel-in " + drop.className.replace("cat-drop", "").trim();
        panelIn.innerHTML = drop.innerHTML;
        panel.classList.add("open"); shown = li;
      });
    });
    nav.addEventListener("mouseleave", () => { t = setTimeout(close, 150); });
    nav.addEventListener("mouseenter", () => clearTimeout(t));
  }
  // mobile nav
  const t = qs("#navToggle"), links = qs("#navLinks");
  if (t && links) t.addEventListener("click", () => links.classList.toggle("open"));
  // announcement rotation
  const a = qs("#announce");
  if (a && typeof ANNOUNCEMENTS !== "undefined" && ANNOUNCEMENTS.length > 1) {
    let i = 0; setInterval(() => { i = (i + 1) % ANNOUNCEMENTS.length; a.style.opacity = 0; setTimeout(() => { a.textContent = ANNOUNCEMENTS[i]; a.style.opacity = 1; }, 300); }, 4000);
    a.style.transition = "opacity .3s ease";
  }
  initPromoPopup();
}

/* 10% welcome offer — appears 5 minutes after the shopper starts scrolling */
function initPromoPopup() {
  if (localStorage.getItem("zarell_promo_seen")) return;
  let started = false, timer = null;
  const arm = () => {
    if (started) return; started = true;
    window.removeEventListener("scroll", arm);
    timer = setTimeout(showPromoPopup, 5 * 60 * 1000); // 5 minutes
  };
  window.addEventListener("scroll", arm, { passive: true });
}
function showPromoPopup() {
  if (localStorage.getItem("zarell_promo_seen") || qs(".promo-pop")) return;
  const wrap = document.createElement("div");
  wrap.className = "promo-pop";
  wrap.innerHTML = `
    <div class="promo-card" role="dialog" aria-label="Members get 10% off their first order">
      <button class="promo-close" type="button" aria-label="Close">×</button>
      <div class="promo-top">
        <span class="pp-eye">A gift for you</span>
        <h3>10% off</h3>
        <p>your first order as a Zarel member</p>
      </div>
      <div class="promo-body">
        <p class="muted" style="margin:0 0 14px">Join free in seconds. Your 10% comes off automatically at checkout.</p>
        <a class="btn" href="account.html">Become a member</a>
        <button class="pp-no" type="button">No thanks, maybe later</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("show"));
  const close = (remember) => {
    if (remember) localStorage.setItem("zarell_promo_seen", "1");
    wrap.classList.remove("show");
    setTimeout(() => wrap.remove(), 300);
  };
  wrap.querySelector(".promo-close").addEventListener("click", () => close(true));
  wrap.querySelector(".pp-no").addEventListener("click", () => close(true));
  wrap.querySelector(".btn").addEventListener("click", () => close(true));
  wrap.addEventListener("click", (e) => { if (e.target === wrap) close(false); });
}

/* Pick a diverse "New In" selection — one from each category first, then fill randomly */
function pickNewIn(n) {
  const all = PRODUCTS.filter((p) => p.isNew);
  const byCat = {};
  all.forEach((p) => { (byCat[p.cat] = byCat[p.cat] || []).push(p); });
  Object.values(byCat).forEach((a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } });
  const picked = [], cats = Object.keys(byCat);
  cats.sort(() => Math.random() - .5);
  cats.forEach((c) => { if (picked.length < n && byCat[c].length) picked.push(byCat[c].pop()); });
  const rest = Object.values(byCat).flat();
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  while (picked.length < n && rest.length) picked.push(rest.pop());
  return picked;
}

/* ---------- Product card + grid ---------- */
function productCard(p) {
  const onSale = p.was && p.was > p.price;
  const badge = p.isNew ? '<span class="badge">New In</span>' : (onSale ? '<span class="badge sale">Sale</span>' : "");
  const save = onSale ? `<span class="save">-${Math.round((1 - p.price / p.was) * 100)}%</span>` : "";
  const sw = (p.colours || []).slice(0, 5).map((c) => `<span class="swatch" title="${c.name}" style="background:${c.hex}"></span>`).join("");
  const price = onSale ? `<span class="now">${priceTag(p.price)}</span> <s>${money(p.was + nmExtra())}</s>` : priceTag(p.price, priceVaries(p));
  return `<a class="card reveal" href="product.html?id=${p.id}">
    <div class="card-media">${badge}${save}
      <button class="wish-btn ${isWished(p.id) ? "on" : ""}" data-wish="${p.id}" aria-label="Save to wishlist" onclick="toggleWish('${p.id}', this, event)">${ICONS.heart}</button>
      <div class="media-in">${productMedia(p, undefined, true)}</div>
      <button class="quick-add" onclick="quickAdd('${p.id}', event)">Quick add +</button>
    </div>
    <div class="card-body">
      <div class="card-cat">${p.brand ? p.brand : p.cat}</div>
      <div class="card-name">${p.name}</div>
      <div class="card-price">${price}</div>
      ${sw ? `<div class="swatches">${sw}</div>` : ""}
    </div></a>`;
}
function renderProducts(sel, list) {
  const el = qs(sel); if (!el) return;
  el.innerHTML = list.length ? list.map(productCard).join("") : `<div class="soon-note"><strong>More pieces are being added</strong><span>Keep an eye on this space.</span></div>`;
  initReveal();
}

/* ---------- Hero collage ---------- */
function renderHeroArt() {
  const root = qs("#heroShow"); if (!root) return;
  const slides = [...root.querySelectorAll(".hs-slide")], tabs = [...root.querySelectorAll(".hs-nav button")];
  const DUR = 6500, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, timer = null, paused = false;
  root.style.setProperty("--hs-dur", DUR + "ms");
  const go = (n, user) => {
    slides[i].classList.remove("is-active"); tabs[i].classList.remove("is-active");
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("is-active"); tabs[i].classList.add("is-active");
    slides.forEach((s, k) => s.setAttribute("aria-hidden", k === i ? "false" : "true"));
    root.classList.toggle("on-dark", slides[i].classList.contains("dark"));
    restart();
  };
  const restart = () => {
    clearTimeout(timer);
    tabs.forEach((t) => { const bar = t.querySelector("i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; });
    root.classList.toggle("paused", paused || reduce);
    if (!paused && !reduce) timer = setTimeout(() => go(i + 1), DUR);
  };
  tabs.forEach((t, k) => t.addEventListener("click", () => go(k, true)));
  root.querySelector(".hs-arrow.prev").onclick = () => go(i - 1, true);
  root.querySelector(".hs-arrow.next").onclick = () => go(i + 1, true);
  root.addEventListener("mouseenter", () => { paused = true; clearTimeout(timer); root.classList.add("paused"); });
  root.addEventListener("mouseleave", () => { paused = false; restart(); });
  let x0 = null;
  root.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) go(i + (dx < 0 ? 1 : -1), true); x0 = null; });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(timer); else restart(); });
  go(0);
}

/* ---------- Hero slideshow ---------- */
function heroSlideshow() {
  const slides = document.querySelectorAll("#heroSlides .hero-slide");
  const dotsWrap = qs("#heroDots");
  if (!slides.length) return;
  let i = 0;
  if (dotsWrap) dotsWrap.innerHTML = [...slides].map((_, k) => `<button aria-label="Slide ${k + 1}" class="${k === 0 ? "active" : ""}" onclick="heroGo(${k})"></button>`).join("");
  window._heroGo = (n) => {
    slides[i].classList.remove("active");
    if (dotsWrap) dotsWrap.children[i] && dotsWrap.children[i].classList.remove("active");
    i = (n + slides.length) % slides.length;
    slides[i].classList.add("active");
    if (dotsWrap) dotsWrap.children[i] && dotsWrap.children[i].classList.add("active");
  };
  window.heroGo = window._heroGo;
  clearInterval(window._heroTimer);
  window._heroTimer = setInterval(() => window._heroGo(i + 1), 5000);
}

/* ---------- Country box: flag in the header. Location is approximate and not saved. ---------- */
const COUNTRY_KEY = "zarel_country";
const COUNTRY_CODES = "AU NZ GB US CA IE NG GH KE ZA AE SA QA IN CN HK SG MY ID PH JP KR FR DE IT ES NL BE CH SE NO DK FI PT AT PL GR TR EG MA TZ UG RW ET CM CI SN BR MX AR CO CL FJ PG WS TO".split(" ");
const flagEmoji = (c) => c.replace(/./g, (x) => String.fromCodePoint(127397 + x.charCodeAt(0)));
const countryName = (c) => { try { return new Intl.DisplayNames(["en-AU"], { type: "region" }).of(c); } catch (e) { return c; } };
async function openCountryBox() {
  if (qs("#ctryBox")) return;
  let d = qs("#ctryBox");
  d = document.createElement("dialog"); d.id = "ctryBox"; d.className = "ctry"; d.setAttribute("aria-labelledby", "ctryTitle");
  d.innerHTML = `<button type="button" class="ctry-x" aria-label="Close">×</button>
    <h2 id="ctryTitle">Confirm your country</h2>
    <p>You're shopping <b>Zarel Fashion Australia</b> in English. We ship with Australia Post within Australia and with DHL outside Australia. Prices are in Australian dollars.</p>
    <div class="ctry-seen" hidden></div>
    <label for="ctrySel">Shopping from another country?</label>
    <select id="ctrySel"></select>
    <div class="ctry-note" aria-live="polite"></div>
    <div class="ctry-btns"><button type="button" class="btn btn--ghost" data-stay>Stay on Australia store</button><button type="button" class="btn" data-ok>Confirm country</button></div>`;
  document.body.appendChild(d);
  const sel = qs("#ctrySel", d), note = qs(".ctry-note", d);
  const show = () => {
    note.innerHTML = sel.value === "AU"
      ? `✓ Prices in <b>AUD $</b> · free express shipping on orders over ${money(ZAREL.freeShipOver)}.`
      : `✓ Prices in <b>AUD $</b> · we ship with DHL. Please <a href="customer-care.html">ask Customer Care</a> for a shipping quote before you order, as checkout accepts Australian addresses only.`;
  };
  const fill = (codes) => { sel.innerHTML = codes.map((c) => `<option value="${c}">${flagEmoji(c)} ${countryName(c)}</option>`).join(""); };
  let saved = ""; try { saved = localStorage.getItem(COUNTRY_KEY) || ""; } catch (e) {}
  fill(COUNTRY_CODES); sel.value = saved || "AU"; sel.onchange = show; show();
  const close = (code) => { try { localStorage.setItem(COUNTRY_KEY, code); } catch (e) {} d.close(); d.remove(); };
  qs(".ctry-x", d).onclick = () => close(saved || "AU");
  qs("[data-stay]", d).onclick = () => close("AU");
  qs("[data-ok]", d).onclick = () => close(sel.value);
  d.addEventListener("cancel", () => close(saved || "AU"));
  d.showModal();
  try {
    const j = await (await fetch("/api/where", { cache: "no-store" })).json();
    const code = /^[A-Z]{2}$/.test(j.code || "") ? j.code : "";
    if (!code) return;
    const seen = qs(".ctry-seen", d);
    seen.textContent = `${flagEmoji(code)} Looks like you're visiting from ${[j.city, countryName(code)].filter(Boolean).join(", ")}.`;
    seen.hidden = false;
    if (!COUNTRY_CODES.includes(code)) fill(COUNTRY_CODES.concat(code));
    sel.value = saved || code; show();
  } catch (e) {}
}
/* First visit to the home page only */
function firstVisitCountry() {
  try { if (!localStorage.getItem(COUNTRY_KEY)) openCountryBox(); } catch (e) {}
}

/* ---------- Reveal on scroll ---------- */
function initReveal() {
  const els = document.querySelectorAll(".reveal:not(.in)");
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.1 });
  els.forEach((e) => io.observe(e));
}

/* ---------- Forms (Web3Forms if key set, else demo) ---------- */
async function deliverForm(data, subject) {
  const key = (typeof ZAREL !== "undefined" && ZAREL.formAccessKey) || "";
  if (key) {
    try {
      const payload = { access_key: key, subject, from_name: ZAREL.name + " Website" };
      data.forEach(([k, v]) => (payload[k] = v));
      const res = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      return res.ok;
    } catch (e) { return false; }
  }
  return true; // demo mode
}
async function subscribe(contact) {
  try { return (await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact }) })).ok; }
  catch (e) { return false; }
}
function wireForms() {
  document.querySelectorAll("form[data-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = [...form.querySelectorAll("input, textarea, select")].filter((i) => i.type !== "submit").map((i) => [i.getAttribute("placeholder") || i.name || "Field", i.value]);
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.dataset.l = btn.textContent; btn.textContent = "Sending…"; }
      const sent = form.dataset.form === "Newsletter"
        ? await subscribe(form.querySelector("input").value)
        : await deliverForm(data, ZAREL.name + " — " + (form.dataset.form || "enquiry"));
      const ok = form.querySelector(".form-success");
      if (ok) { ok.style.display = "block"; ok.textContent = sent ? (form.dataset.success || "Thank you! We'll be in touch soon.") : "That didn't go through. Please check your details and try again."; }
      if (sent) form.reset();
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.l; }
    });
  });
}

/* ---------- Page: Shop ---------- */
let shopCat = "All";
function filterList(cat) {
  const all = PRODUCTS.slice();
  if (cat === "All") return all;
  if (cat === "New In") return all.filter((p) => p.isNew);
  if (cat === "Sale") return all.filter((p) => p.was && p.was > p.price);
  if (cat === "Women") return all.filter((p) => WOMEN_CATS.indexOf(p.cat) >= 0);
  if (cat === "Dresses") return all.filter((p) => p.cat === "Dresses" || (p.cat === "Wedding" && p.type !== "Bridal Accessories"));
  return all.filter((p) => p.cat === cat);
}
/* Dress filters: occasion / style / length chips */
function dressFilterState() { const q = new URLSearchParams(location.search); return { occasion: q.get("occasion") || "", style: q.get("style") || "", length: q.get("length") || "" }; }
function applyDressFilters(list) {
  const f = dressFilterState();
  const ty = new URLSearchParams(location.search).get("type");
  if (ty) list = list.filter((p) => p.type === ty);
  return list.filter((p) => (!f.occasion || (p.occasion || []).indexOf(f.occasion) >= 0) && (!f.style || p.style === f.style) && (!f.length || p.length === f.length));
}
function renderDressFilters(cat) {
  const el = qs("#dressFilters"); if (!el) return;
  if (typeof SUBTYPES !== "undefined" && SUBTYPES[cat]) {
    const cur = new URLSearchParams(location.search).get("type") || "";
    el.innerHTML = `<div class="df-row"><span class="df-label">Shop</span><div class="df-chips"><a class="df-chip ${!cur ? "on" : ""}" href="${catUrl(cat)}">All ${cat}</a>${SUBTYPES[cat].map((t) => `<a class="df-chip ${cur === t ? "on" : ""}" href="${cur === t ? catUrl(cat) : typeUrl(cat, t)}">${t}</a>`).join("")}</div></div>`;
    if (cat === "Hair & Wigs" && (!cur || cur === "Non-Braided Human Hair Wigs")) el.innerHTML += `<div class="req-notice" role="note" style="margin:18px 0 0"><strong>Non-braided human hair wigs: coming soon.</strong> Want one now? <a href="customer-care.html#ticket" onclick="if (window.zarellTicket) { zarellTicket('Non-braided human hair wig enquiry. Length: , colour: , texture: '); return false; }"><u>Raise a ticket</u></a> and our team will get back to you shortly.</div>`;
    const t = qs(".page-banner h1"); if (t) t.textContent = cur || cat;
    return;
  }
  if (cat !== "Dresses" && cat !== "Bubu Gowns") { el.innerHTML = ""; return; }
  const f = dressFilterState();
  const link = (k, v) => { const q = new URLSearchParams(location.search); q.set("cat", cat); if (!v || f[k] === v) q.delete(k); else q.set(k, v); return "shop.html?" + q.toString(); };
  const row = (label, k, vals) => `<div class="df-row"><span class="df-label">${label}</span><div class="df-chips">${vals.map((v) => `<a class="df-chip ${f[k] === v ? "on" : ""}" href="${link(k, v)}">${v}</a>`).join("")}</div></div>`;
  el.innerHTML = row("Occasion", "occasion", DRESS_OCCASIONS) + (cat === "Dresses" ? row("Style", "style", DRESS_STYLES) + row("Length", "length", DRESS_LENGTHS) : "")
    + (f.occasion || f.style || f.length ? `<a class="link-line df-clear" href="${catUrl(cat)}">Clear filters</a>` : "");
  const t = qs("#shopTitle") || qs(".page-banner h1");
  if (t) t.textContent = [f.occasion, f.style, f.length === "Gown" ? "Gowns" : f.length].filter(Boolean).join(" · ") + (f.occasion || f.style || f.length ? (cat === "Bubu Gowns" ? " Bubu Gowns" : f.length === "Gown" ? "" : " Dresses") : "") || cat;
}
function renderShopPills() {
  const el = qs("#shopPills"); if (!el) return;
  const cats = ["All", "New In"].concat(CATEGORIES).concat(["Sale"]);
  el.innerHTML = cats.map((c) => `<button class="pill ${c === shopCat ? "active" : ""} ${c === "Sale" ? "sale" : ""}" onclick="filterShop('${c.replace(/'/g, "\\'")}')">${c}</button>`).join("");
}

/* A 2×2 collage of a look's pieces */
function lookCollage(l) {
  const items = l.items.map(findProduct).filter(Boolean).slice(0, 4);
  return `<div class="look-collage n${items.length}">${items.map((p) => `<div>${productMedia(p)}</div>`).join("")}</div>`;
}
/* Shop the Look (grid of looks) */
function renderLooks(sel) {
  const el = qs(sel); if (!el || typeof LOOKS === "undefined") return;
  if (!LOOKS.length && typeof INSPO !== "undefined") {
    el.classList.add("inspo-grid");
    el.innerHTML = INSPO.map((l) => `
    <a class="inspo" href="custom-order.html"><img src="${l.img}" alt="${l.title}" loading="lazy" width="600" height="800"><h3>${l.title}</h3><span>Have it made →</span></a>`).join("");
    return;
  }
  el.innerHTML = LOOKS.map((l) => `
    <a class="look-card reveal" href="look.html?id=${l.id}">
      ${lookCollage(l)}
      <div class="look-info"><h3>${l.title}</h3><span class="look-cta">Shop the look →</span></div>
    </a>`).join("");
  initReveal();
}

/* Shop the Brand (brand tiles) */
function renderBrands(sel) {
  const el = qs(sel); if (!el || typeof BRANDS === "undefined") return;
  el.innerHTML = BRANDS.map((b) => `
    <a class="brand-tile reveal" href="shop.html?brand=${encodeURIComponent(b.name)}">
      <span class="br-mono">${b.name.charAt(0)}</span>
      <div>${b.region ? `<span class="br-region">From ${b.region}</span>` : ""}<h3>${b.name}</h3><span>${b.tag}</span></div>
      <span class="br-go">Shop the house →</span>
    </a>`).join("");
  initReveal();
}
function starRow(n) {
  const full = Math.round(n);
  return `<span class="rv-stars">${"★".repeat(full)}${"☆".repeat(Math.max(0, 5 - full))}</span>`;
}
function renderReviews(sel, limit) {
  const el = qs(sel); if (!el || typeof REVIEWS === "undefined") return;
  if (!REVIEWS.length) {
    el.innerHTML = `<div class="rv-empty reveal"><span class="eyebrow">Verified reviews</span><h3>Our first client reviews are on their way</h3>
      <p class="muted">We only publish reviews from real Zarel orders. Bought from us? We'd love to hear from you.</p>
      <a class="btn btn--ghost" href="customer-care.html">Share your review</a></div>`;
    el.classList.add("is-empty"); initReveal(); return;
  }
  const list = limit ? REVIEWS.slice(0, limit) : REVIEWS;
  el.innerHTML = list.map((r) => `
    <figure class="review-card reveal">
      ${starRow(r.stars)}
      <blockquote>"${r.text}"</blockquote>
      <figcaption><strong>${r.name}</strong><span>${r.loc}${r.item ? " · " + r.item : ""}</span></figcaption>
    </figure>`).join("");
  initReveal();
}
function renderBrandView(brand) {
  const pills = qs("#shopPills");
  if (pills) pills.innerHTML = `<a class="pill" href="shop.html">← All designers</a><span class="pill active">${brand}</span>`;
  const list = PRODUCTS.filter((p) => p.brand === brand);
  renderProducts("#shopGrid", list);
  const c = qs("#shopCount"); if (c) c.textContent = list.length ? `${list.length} ${list.length === 1 ? "item" : "items"} by ${brand}` : `${brand} pieces are coming soon.`;
}
function renderTypeView(type, forCat) {
  const pills = qs("#shopPills");
  if (pills) pills.innerHTML = `<a class="pill" href="shop.html">← All</a><span class="pill active">${forCat ? forCat + " · " : ""}${type}</span>`;
  const list = PRODUCTS.filter((p) => p.type === type && (!forCat || p.cat === forCat));
  renderProducts("#shopGrid", list);
  const c = qs("#shopCount"); if (c) c.textContent = `${list.length} ${list.length === 1 ? "item" : "items"} in ${type}`;
  const t = qs("#shopTitle"); if (t) t.textContent = type;
}

/* Look detail / listing */
function renderLookPage() {
  const id = new URLSearchParams(location.search).get("id");
  const wrap = qs("#lookWrap"); const titleEl = qs("#lookTitle");
  if (id && typeof LOOKS !== "undefined") {
    const l = LOOKS.find((x) => x.id === id);
    if (!l) { wrap.innerHTML = "<p class='muted'>Look not found. <a class='link-line' href='look.html'>See all looks</a></p>"; return; }
    document.title = l.title + " | " + ZAREL.name;
    if (titleEl) titleEl.textContent = l.title;
    const items = l.items.map(findProduct).filter(Boolean);
    wrap.innerHTML = `
      <div class="look-hero">
        <div class="media">${lookCollage(l)}</div>
        <div>
          <span class="eyebrow">Shop the Look</span>
          <h2 style="margin:8px 0 12px">${l.title}</h2>
          <p class="muted">${items.length} pieces styled together. Add the full look, or shop each piece below.</p>
          <button class="btn" style="margin-top:16px" onclick="addLook('${l.id}')">Add full look to bag</button>
        </div>
      </div>
      <div class="grid" id="lookItems"></div>`;
    renderProducts("#lookItems", items);
  } else {
    if (titleEl) titleEl.textContent = "Shop the Look";
    wrap.innerHTML = `<div class="look-grid" id="allLooks"></div>`;
    renderLooks("#allLooks");
  }
}
function addLook(id) {
  const l = (typeof LOOKS !== "undefined") && LOOKS.find((x) => x.id === id); if (!l) return;
  const cart = getCart();
  l.items.forEach((pid) => {
    const p = findProduct(pid); if (!p) return;
    const colour = (p.colours && p.colours[0] && p.colours[0].name) || "";
    const size = (p.sizes && p.sizes[0]) || "";
    const key = lineKey(p.id, colour, size);
    const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
    if (line) line.qty += 1; else cart.push({ id: p.id, name: p.name, price: priceFor(p, size), cat: p.cat, ph: p.ph, colour, size, qty: 1 });
  });
  saveCart(cart); showToast("Full look added to your bag ✦");
}
function filterShop(cat) {
  shopCat = cat;
  renderShopPills();
  const qParam = (new URLSearchParams(location.search).get("q") || "").trim();
  let list = qParam ? searchProducts(qParam) : applyDressFilters(filterList(cat));
  if (!qParam) renderDressFilters(cat);
  renderExtraFilters(qParam ? searchProducts(qParam) : applyDressFilters(filterList(cat)));
  list = list.filter((p) => (!shopColour || (p.colours || []).some((c) => colourFamily(c.hex) === shopColour)) && (!shopPrice || inPrice(p.price + nmExtra(), shopPrice)));
  const sort = (qs("#shopSort") || {}).value || "featured";
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  renderProducts("#shopGrid", list);
  const c = qs("#shopCount"); if (c) c.textContent = `${list.length} ${list.length === 1 ? "item" : "items"}`;
  if (qParam) {
    const t = qs(".page-banner h1"); if (t) t.textContent = `Results for “${qParam}”`;
    const pills = qs("#shopPills"); if (pills) pills.innerHTML = `<a class="pill" href="shop.html">← All products</a><span class="pill active">Search: ${qParam.replace(/[<>&"]/g, "")}</span>`;
    const inp = qs("#zSearchInput"); if (inp) inp.value = qParam;
    if (!list.length) qs("#shopGrid").innerHTML = `<div class="no-res"><h3>No results for “${qParam.replace(/[<>&"]/g, "")}”</h3><p class="muted">Check the spelling or try a broader word, like “dress”, “bag” or “wig”.</p>
      <div class="hc-short">${["Dresses", "Wedding", "Bags", "Hair & Wigs", "Jewellery", "New In"].map((x) => `<a href="shop.html?cat=${encodeURIComponent(x)}">${x}</a>`).join("")}</div></div>`;
  }
}

/* ---------- Search ---------- */
function searchProducts(q) {
  const words = q.toLowerCase().replace(/[^a-z0-9& -]/g, " ").split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/(es|s)$/, ""));
  if (!words.length) return PRODUCTS.slice();
  const syn = { wig: "hair", gown: "dress", purse: "bag", handbag: "bag", sandal: "shoe", heel: "shoe", earring: "jewellery", necklace: "jewellery", ring: "jewellery", bracelet: "jewellery", jewelry: "jewellery", sunnie: "sunglass" };
  const score = (p) => {
    const hay = [p.name, p.cat, p.type, p.style, p.length, (p.occasion || []).join(" "), p.brand, (p.colours || []).map((c) => c.name).join(" "), p.desc].join(" ").toLowerCase();
    let n = 0;
    for (const w of words) { if (hay.includes(w)) n += p.name.toLowerCase().includes(w) ? 3 : 1; else if (syn[w] && hay.includes(syn[w])) n += 1; else return 0; }
    return n;
  };
  return PRODUCTS.map((p) => [score(p), p]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

/* ---------- Colour & price filters ---------- */
let shopColour = "", shopPrice = "";
const COLOUR_FAMILIES = [["Black", "#17150f"], ["White", "#f4f1ea"], ["Neutral", "#d9c4a0"], ["Brown", "#7a5330"], ["Red", "#b3242e"], ["Pink", "#e8b4bc"], ["Orange", "#e07a2e"], ["Gold", "#c9a24e"], ["Green", "#3c6b4f"], ["Blue", "#2c3e63"], ["Purple", "#8a6bb8"], ["Grey", "#9a9a9a"]];
function colourFamily(hex) {
  const h = (hex || "#888").replace("#", ""); const r = parseInt(h.substr(0, 2), 16) / 255, g = parseInt(h.substr(2, 2), 16) / 255, b = parseInt(h.substr(4, 2), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0; if (d) { hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hue = (hue * 60 + 360) % 360; }
  if (l < 0.16) return "Black";
  if (s < 0.12) return l > 0.85 ? "White" : l > 0.55 ? "Grey" : "Black";
  if (l > 0.82) return hue > 330 || hue < 20 ? "Pink" : "White";
  if (hue < 15 || hue >= 345) return l > 0.65 ? "Pink" : "Red";
  if (hue < 45) return l < 0.45 ? "Brown" : s > 0.55 && l < 0.62 ? "Orange" : "Neutral";
  if (hue < 65) return s > 0.4 && l < 0.7 ? "Gold" : "Neutral";
  if (hue < 170) return "Green";
  if (hue < 255) return "Blue";
  if (hue < 300) return "Purple";
  return "Pink";
}
const PRICE_BANDS = [["u60", "Under $60", 0, 59.99], ["60-150", "$60 – $150", 60, 150], ["150-400", "$150 – $400", 150.01, 400], ["400", "$400+", 400.01, 1e9]];
function inPrice(p, band) { const b = PRICE_BANDS.find((x) => x[0] === band); return !b || (p >= b[2] && p <= b[3]); }
function renderExtraFilters(base) {
  const el = qs("#extraFilters"); if (!el) return;
  const fams = new Set(); base.forEach((p) => (p.colours || []).forEach((c) => fams.add(colourFamily(c.hex))));
  const cols = COLOUR_FAMILIES.filter(([n]) => fams.has(n));
  const bands = PRICE_BANDS.filter((b) => base.some((p) => inPrice(p.price + nmExtra(), b[0])));
  el.innerHTML = (cols.length > 1 ? `<div class="xf-row"><span class="df-label">Colour</span><div class="df-chips">${cols.map(([n, hex]) => `<button type="button" class="xf-col ${shopColour === n ? "on" : ""}" data-col="${n}" title="${n}"><i style="background:${hex}"></i>${n}</button>`).join("")}</div></div>` : "")
    + (bands.length > 1 ? `<div class="xf-row"><span class="df-label">Price</span><div class="df-chips">${bands.map((b) => `<button type="button" class="df-chip ${shopPrice === b[0] ? "on" : ""}" data-price="${b[0]}">${b[1]}</button>`).join("")}</div></div>` : "")
    + (shopColour || shopPrice ? `<button type="button" class="link-line df-clear" id="xfClear">Clear colour &amp; price</button>` : "");
  el.querySelectorAll("[data-col]").forEach((b) => (b.onclick = () => { shopColour = shopColour === b.dataset.col ? "" : b.dataset.col; filterShop(shopCat); }));
  el.querySelectorAll("[data-price]").forEach((b) => (b.onclick = () => { shopPrice = shopPrice === b.dataset.price ? "" : b.dataset.price; filterShop(shopCat); }));
  const cl = qs("#xfClear"); if (cl) cl.onclick = () => { shopColour = ""; shopPrice = ""; filterShop(shopCat); };
}

/* ---------- Page: Product detail ---------- */
let pdpQty = 1, pdpColour = null, pdpSize = null;
function renderProductPage() {
  const id = new URLSearchParams(location.search).get("id");
  const p = findProduct(id);
  const wrap = qs("#pdpWrap");
  if (!p) { wrap.innerHTML = `<div class="empty"><h2>Product not found</h2><a class="link-line" href="shop.html">Back to shop</a></div>`; return; }
  document.title = p.name + " | " + ZAREL.name;
  pdpColour = p.colours && p.colours.length ? p.colours[0].name : null;
  pdpSize = p.sizes && p.sizes.length ? p.sizes[0] : null;
  const onSale = p.was && p.was > p.price;
  const price = onSale ? `${priceTag(p.price)} <s>${money(p.was + nmExtra())}</s>` : priceTag(priceFor(p, pdpSize));
  const colours = (p.colours || []).map((c, i) => `<button class="opt-sw ${i === 0 ? "active" : ""}" style="background:${c.hex}" title="${c.name}" onclick="pdpSetColour('${c.name.replace(/'/g, "\\'")}', this)"></button>`).join("");
  const sizes = (p.sizes || []).map((s, i) => `<button class="opt ${i === 0 ? "active" : ""}" onclick="pdpSetSize('${s.replace(/"/g, "&quot;")}', this)">${s}</button>`).join("");
  wrap.innerHTML = `
    <div class="pdp">
      <div><div class="pdp-media" id="pdpMedia">${productMedia(p, undefined, true)}</div><div class="pdp-thumbs" id="pdpThumbs">${pdpThumbs(p, p.colours && p.colours[0])}</div></div>
      <div>
        <div class="cat">${p.brand ? p.brand + " · " : ""}${p.cat}</div>
        <h1>${p.name}</h1>
        <div class="price">${price}</div>
        <p class="pdp-lead">${p.desc || ""}</p>
        ${colours ? `<div class="opt-label">Colour: <strong id="pdpColour">${pdpColour}</strong></div><div class="opt-row">${colours}</div>` : ""}
        ${sizes ? `<div class="opt-label">${/ Wigs$/.test(p.type || "") && !/"/.test(p.sizes.join("")) ? "Cap or length" : "Size"} <a class="sg-link" href="size-guide.html#${sizeGuideAnchor(p)}">Size guide</a></div><div class="opt-row">${sizes}</div>` : ""}
        <div class="pdp-buy">
          <div class="qty"><button onclick="pdpChangeQty(-1)">−</button><span id="pdpQty">1</span><button onclick="pdpChangeQty(1)">+</button></div>
          <button class="btn" id="pdpAdd" onclick="addToCart('${p.id}', pdpQty, pdpColour, pdpSize)">Add to bag</button>
          <button class="btn btn--ghost wish-lg ${isWished(p.id) ? "on" : ""}" data-wish="${p.id}" onclick="toggleWish('${p.id}', this, event)" aria-label="Save to wishlist">${ICONS.heart}</button>
        </div>
        <div class="pdp-meta">
          <span>✦ Free express shipping over ${money(ZAREL.freeShipOver)}</span>
          <span>↺ 30-day returns</span>
          <span>🔒 Secure checkout</span>
        </div>
        <div class="acc">
          <details open><summary>The details</summary><p>${p.desc || ""}</p>${p.brand ? `<p class="muted">From the house of ${p.brand}${(BRANDS.find((b) => b.name === p.brand) || {}).region ? ", " + BRANDS.find((b) => b.name === p.brand).region : ""}.</p>` : ""}</details>
          <details><summary>Delivery</summary><p>We ship with Australia Post within Australia and DHL outside Australia. You will be notified by email how your parcel will be delivered.</p></details>
          <details><summary>Shipping &amp; returns</summary><p>Free express shipping within Australia on orders over ${money(ZAREL.freeShipOver)}. Changed your mind? Return unworn pieces in original, untampered packaging within 30 days for an exchange or store credit. Return postage is paid by the customer. Faulty items are covered by Australian Consumer Law.</p><p style="margin-top:8px"><a href="#" class="link-line" onclick="openReturnLabel();return false">↺ Download &amp; print return label</a></p></details>
          <details><summary>Need help with sizing?</summary><p>See our <a class="link-line" href="size-guide.html#${sizeGuideAnchor(p)}">size guide</a>, or chat with our team and we'll help you choose.</p></details>
        </div>
      </div>
    </div>
    <div class="pdp-sticky" id="pdpSticky"><div><b>${p.name}</b><span>${price}</span></div><button class="btn" onclick="addToCart('${p.id}', pdpQty, pdpColour, pdpSize)">Add to bag</button></div>`;
  // zoom
  const media = qs("#pdpMedia"); media.title = "Tap to zoom"; media.addEventListener("click", () => openZoom(media.innerHTML, p.name));
  // sticky add-to-bag on phones
  const addBtn = qs("#pdpAdd"), sticky = qs("#pdpSticky");
  if ("IntersectionObserver" in window && addBtn && sticky) new IntersectionObserver(([e]) => sticky.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(addBtn);
  // recently viewed
  let rv = []; try { rv = JSON.parse(localStorage.getItem("zarell_rv") || "[]"); } catch (e) {}
  const seen = rv.filter((x) => x !== p.id).map(findProduct).filter(Boolean).slice(0, 4);
  try { localStorage.setItem("zarell_rv", JSON.stringify([p.id, ...rv.filter((x) => x !== p.id)].slice(0, 12))); } catch (e) {}
  if (seen.length && qs("#recentSection")) { qs("#recentSection").style.display = "block"; renderProducts("#recentGrid", seen); }
  // structured data for search engines
  const ld = document.createElement("script"); ld.type = "application/ld+json";
  const img = ((p.colours || []).find((c) => c.img) || {}).img || p.img;
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.desc, sku: p.id, brand: { "@type": "Brand", name: p.brand || "Zarel" }, ...(img ? { image: location.origin + "/" + img } : {}),
    offers: { "@type": "Offer", priceCurrency: "AUD", price: p.price + nmExtra(), availability: "https://schema.org/InStock", url: location.href } });
  document.head.appendChild(ld);
  const md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute("content", `${p.name} — ${p.desc || ""} Shop at Zarel.`.slice(0, 160));
  // related
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  if (related.length) { qs("#relatedSection").style.display = "block"; renderProducts("#relatedGrid", related); }
}
function pdpSetColour(name, btn) {
  const p = findProduct(new URLSearchParams(location.search).get("id"));
  const c = p && (p.colours || []).find((x) => x.name === name);
  const m = qs("#pdpMedia"); if (m && p && c && (c.img || !p.img)) m.innerHTML = productMedia(p, c.hex, true);
  const t = qs("#pdpThumbs"); if (t && p) t.innerHTML = pdpThumbs(p, c);
  pdpColour = name; pdpChangeQty(0); const l = qs("#pdpColour"); if (l) l.textContent = name; document.querySelectorAll(".opt-sw").forEach((s) => s.classList.remove("active")); btn.classList.add("active"); }
function pdpSetSize(s, btn) { pdpSize = s;
  const p = findProduct(new URLSearchParams(location.search).get("id"));
  if (p && p.prices) document.querySelectorAll("#pdpWrap .price, #pdpSticky span").forEach((x) => (x.innerHTML = priceTag(priceFor(p, s))));
  document.querySelectorAll(".opt-row .opt").forEach((b) => b.classList.remove("active")); btn.classList.add("active"); }
/* Extra photos for the chosen colour, or product-level imgs gallery */
function pdpThumbs(p, c) {
  /* Prefer colour-level imgs, then product-level imgs */
  const gallery = (c && c.imgs && c.imgs.length >= 2) ? c.imgs : (p.imgs && p.imgs.length >= 2) ? p.imgs : null;
  if (!gallery) return "";
  const vid = c && c.video ? `<button class="on pdp-vthumb" onclick="pdpShow('${c.video}', this)" aria-label="Video"><img src="${c.img}" alt=""><span>▶</span></button>` : "";
  return vid + gallery.map((s, i) => `<button class="${i === 0 && !vid ? "on" : ""}" onclick="pdpShow('${s}', this)" aria-label="Photo ${i + 1} of ${gallery.length}"><img src="${s}" alt="" loading="lazy"></button>`).join("");
}
function pdpShow(src, btn) {
  const m = qs("#pdpMedia"), el = m && m.querySelector("img, video");
  if (el) {
    if (/\.mp4$/.test(src)) el.outerHTML = bagVideo(src, btn.querySelector("img").src, "Product video");
    else if (el.tagName === "VIDEO") el.outerHTML = `<img class="pimg" src="${src}" alt="">`;
    else el.src = src;
  }
  document.querySelectorAll("#pdpThumbs button").forEach((b) => b.classList.toggle("on", b === btn));
}
function pdpChangeQty(d) { pdpQty = Math.min(stockFor(findProduct(new URLSearchParams(location.search).get("id")), pdpColour), Math.max(1, pdpQty + d)); qs("#pdpQty").textContent = pdpQty; }

/* ---------- Page: Cart ---------- */
function renderCartPage() {
  const cart = getCart();
  const items = qs("#cartItems"), summary = qs("#cartSummary");
  if (!cart.length) {
    items.innerHTML = `<div class="empty"><div class="em">${ICONS.bag}</div><h2>Your bag is empty</h2><p class="muted">Discover pieces made to last.</p><a class="btn" href="shop.html" style="margin-top:18px">Shop new in</a></div>`;
    summary.innerHTML = ""; return;
  }
  items.innerHTML = cart.map((i) => {
    const key = lineKey(i.id, i.colour, i.size);
    const opts = [i.colour, i.size].filter(Boolean).join(" · ");
    return `<div class="cart-line">
      <div class="thumb">${(() => { const p = findProduct(i.id); if (!p) return ""; const c = (p.colours || []).find((x) => x.name === i.colour); return productMedia(p, c && c.hex); })()}</div>
      <div>
        <div class="card-name" style="font-size:1rem">${i.name}</div>
        ${opts ? `<div class="muted" style="font-size:.85rem">${opts}</div>` : ""}
        <div class="qty" style="margin-top:8px"><button onclick="setQty('${key}', ${i.qty - 1})">−</button><span>${i.qty}</span><button onclick="setQty('${key}', ${i.qty + 1})">+</button></div>
      </div>
      <div style="text-align:right">
        <div>${money(payFor(i.price) * i.qty)}</div>
        <button class="rm" onclick="removeFromCart('${key}'); renderCartPage()">Remove</button>
      </div>
    </div>`;
  }).join("");
  const sub = cartTotal();
  const ship = sub >= ZAREL.freeShipOver || sub === 0 ? 0 : 59;
  summary.innerHTML = shipProgress(sub) + `
    <div class="summary">
      <div class="summary-row"><span>Subtotal</span><span>${money(sub)}</span></div>
      <div class="summary-row"><span>Shipping</span><span>${ship === 0 ? "Free" : money(ship)}</span></div>
      ${ship ? `<div class="muted" style="font-size:.82rem">Free shipping over ${money(ZAREL.freeShipOver)}</div>` : ""}
      <div class="summary-row total"><span>Total</span><span>${money(sub + ship)}</span></div>
      ${isMember() ? `<p class="co-note">Member prices applied.</p>` : `<p class="co-note"><a href="account.html">Sign in or join free</a> to save ${money(nmExtra())} on every item.</p>`}
      <button class="btn btn--block" style="margin-top:16px" id="checkoutBtn" onclick="location.href='checkout.html'">Checkout</button>
      <p class="co-note">🔒 Payments processed securely by Stripe</p>
      <div id="coFallback"></div>
      <a class="link-line" href="shop.html" style="display:inline-block;margin-top:16px">Continue shopping</a>
    </div>`;
}

/* ---------- Checkout (Stripe) ---------- */
async function zCheckout(btn) {
  const cart = getCart(); if (!cart.length) return;
  const label = btn.textContent; btn.disabled = true; btn.textContent = "Opening secure checkout…";
  try {
    const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart.map((i) => ({ id: i.id, colour: i.colour, size: i.size, qty: i.qty })) }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.url) { location.href = d.url; return; }
    throw new Error(d.error || "checkout_unavailable");
  } catch (e) {
    btn.disabled = false; btn.textContent = label;
    const fb = qs("#coFallback");
    const list = cart.map((i) => `${i.qty} × ${i.name}${i.colour ? " (" + i.colour + (i.size ? ", " + i.size : "") + ")" : i.size ? " (" + i.size + ")" : ""}`).join("\n");
    window.zOrderMsg = "I'd like to order:\n" + list + "\nTotal: " + money(cartTotal());
    if (fb) fb.innerHTML = `<div class="co-fallback">Card checkout isn't available right now. Send your order to our Customer Care team and we'll help you complete it.<button type="button" class="btn btn--block" onclick="window.zarellTicket && zarellTicket(window.zOrderMsg)">Send my order to Customer Care</button></div>`;
  }
}

/* ---------- Page: Wishlist ---------- */
function renderWishlistPage() {
  const list = getWish().map(findProduct).filter(Boolean);
  const el = qs("#wishGrid"); if (!el) return;
  if (!list.length) {
    el.outerHTML = `<div class="empty" id="wishGrid"><div class="em">${ICONS.heart}</div><h2>Your wishlist is empty</h2><p class="muted">Tap the heart on any piece to save it here.</p><a class="btn" href="shop.html" style="margin-top:18px">Discover new in</a></div>`;
    return;
  }
  renderProducts("#wishGrid", list);
}

/* ---------- Zarel Capsule (personal styling) ---------- */
function initCapsule() {
  const file = qs("#capFile"), uploadBtn = qs("#capUploadBtn"), camBtn = qs("#capCamBtn"), skip = qs("#capSkip"), drop = qs("#capDrop");
  if (uploadBtn && file) uploadBtn.addEventListener("click", () => file.click());
  if (file) file.addEventListener("change", () => { if (file.files[0]) capPreview(file.files[0]); });
  if (drop) {
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("drag"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("drag"); if (e.dataTransfer.files[0]) capPreview(e.dataTransfer.files[0]); });
  }
  if (camBtn) camBtn.addEventListener("click", capCamera);
  if (skip) skip.addEventListener("click", (e) => { e.preventDefault(); capGoPrefs(""); });
  const styleBtn = qs("#capStyleBtn"); if (styleBtn) styleBtn.addEventListener("click", capsuleStyle);
}
function capPreview(f) {
  const url = URL.createObjectURL(f);
  capGoPrefs(/video/.test(f.type) ? `<video src="${url}" autoplay muted loop playsinline></video>` : `<img src="${url}" alt="Your look">`);
}
function capGoPrefs(previewHtml) {
  const stage = qs("#capStage"), prefs = qs("#capPrefs"), prev = qs("#capPreview");
  if (stage) stage.hidden = true;
  if (prefs) prefs.hidden = false;
  if (prev) prev.innerHTML = previewHtml || `<div class="cap-noimg">✦<span>Styled from your preferences</span></div>`;
}
function capCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showToast("Camera isn't supported here"); return; }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } }).then((stream) => {
    const drop = qs("#capDrop");
    drop.innerHTML = `<div class="cap-cam"><video id="capVideo" autoplay playsinline muted></video></div>
      <div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn" type="button" id="capSnap">Capture look</button></div>`;
    const v = qs("#capVideo"); v.srcObject = stream;
    qs("#capSnap").addEventListener("click", () => {
      const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
      stream.getTracks().forEach((t) => t.stop());
      capGoPrefs(`<img src="${c.toDataURL("image/jpeg", .9)}" alt="Your look">`);
    });
  }).catch(() => showToast("Camera access is needed to capture a look"));
}
// The shopper's photo (or a frame of their video), shrunk for the AI stylist
function capPhoto() {
  const el = qs("#capPreview img, #capPreview video"); if (!el) return "";
  const w = el.naturalWidth || el.videoWidth, h = el.naturalHeight || el.videoHeight; if (!w || !h) return "";
  const s = Math.min(1, 800 / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext("2d").drawImage(el, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8).split(",")[1];
}
function capShow(list, eyebrow, note, whys) {
  const results = qs("#capResults");
  results.innerHTML = `
    <div class="cap-result">
      <div class="section-head" style="margin:36px 0 20px"><span class="eyebrow">${eyebrow}</span><h2>Your Zarel Capsule</h2><p class="muted" id="capNote"></p></div>
      <div class="grid" id="capGrid"></div>
      <ul class="cap-whys" id="capWhys"></ul>
      <div class="center" style="margin-top:28px"><button class="btn" type="button" onclick="capAddAll('${list.map((p) => p.id).join(",")}')">Add capsule to bag</button>
        <a class="btn btn--ghost" href="capsule.html" style="margin-left:10px">Style again</a></div>
    </div>`;
  qs("#capNote").textContent = note;
  (whys || []).forEach((w) => { const li = document.createElement("li"), b = document.createElement("b"); b.textContent = w.name + ": "; li.append(b, w.why); qs("#capWhys").append(li); });
  renderProducts("#capGrid", list);
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}
async function capsuleStyle() {
  const btn = qs("#capStyleBtn");
  const val = (id, d) => (qs(id) || {}).value || d;
  const forWho = val("#capFor", "Women"), looking = val("#capLooking", "A full outfit");
  const men = (p) => p.cat === "Men" || p.cat === "Sunglasses";
  let pool = PRODUCTS.filter((p) => (forWho === "Men" ? men(p) : p.cat !== "Men"));
  if (looking === "Hair & wigs") pool = pool.filter((p) => p.cat === "Hair & Wigs");
  else if (looking === "Shoes, slides & bags") pool = pool.filter((p) => ["Shoes", "Slides", "Bags"].indexOf(p.cat) >= 0);
  else pool = pool.filter((p) => p.cat !== "Hair & Wigs");
  const catalog = pool.map((p) => [p.id, p.name, p.cat, p.type || "", (p.occasion || []).join("/"), (p.colours || []).map((c) => c.name).join("/"), p.price].join("|")).join("\n");
  btn.disabled = true; btn.textContent = "Styling your capsule…";
  try {
    const r = await fetch("/api/capsule", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: capPhoto(), occasion: val("#capOccasion", "Everyday"), looking, forWho, colour: val("#capColour", ""), catalog }) });
    const j = await r.json();
    const got = (j.picks || []).map((x) => ({ p: pool.find((p) => p.id === x.id), why: x.why })).filter((x) => x.p);
    if (!r.ok || !got.length) throw new Error("ai");
    capShow(got.map((x) => x.p), "Styled by our AI stylist", j.note, got.map((x) => ({ name: x.p.name, why: x.why })));
  } catch (e) {
    capsuleBasic(pool);
  }
  btn.disabled = false; btn.textContent = "Style my capsule";
}
// Used only if the AI stylist is unavailable: picks from the dropdown choices, without the photo
function capsuleBasic(PRODUCTS) {
  const occ = (qs("#capOccasion") || {}).value || "Everyday";
  const looking = (qs("#capLooking") || {}).value || "A full outfit";
  const colour = ((qs("#capColour") || {}).value || "").toLowerCase();
  const byType = (t) => PRODUCTS.filter((p) => t.indexOf(p.type) >= 0);
  const byCat = (c) => PRODUCTS.filter((p) => c.indexOf(p.cat) >= 0);
  let core;
  if (looking === "A dress") core = PRODUCTS.filter((p) => ["Dresses", "Bubu Gowns"].indexOf(p.cat) >= 0 || p.type === "Wedding Dresses" || p.type === "Asoebi Dresses");
  else if (looking === "A two-piece / set") core = byType(["Two-Piece", "Three-Piece", "Jumpsuits"]);
  else if (looking === "Shoes, slides & bags") core = byCat(["Shoes", "Slides", "Bags"]);
  else if (looking === "Hair & wigs") core = byCat(["Hair & Wigs"]);
  else core = PRODUCTS.filter((p) => ["Women", "Men", "Dresses", "Bubu Gowns"].indexOf(p.cat) >= 0);
  const occMap = { "Wedding / Asoebi": ["Wedding", "Asoebi", "Wedding Guest"], "Bridal shower": ["Bridal Shower"], "Evening": ["Evening & Gala", "Cocktail", "Date Night"], "Work": ["Office"], "Party / Birthday": ["Birthday", "Party & Holiday"], "Everyday": [], "Weekend": [] };
  const typeMap = { "Work": ["Three-Piece", "Jumpsuits"], "Evening": ["Two-Piece"] };
  const pref = occMap[occ] || [];
  const score = (p) => ((p.occasion || []).some((o) => pref.indexOf(o) >= 0) || (typeMap[occ] || []).indexOf(p.type) >= 0 ? 2 : 0) + (colour && (p.colours || []).some((c) => c.name.toLowerCase().indexOf(colour) >= 0) ? 1 : 0);
  core = core.slice().sort((a, b) => score(b) - score(a));
  let capsule = core.slice(0, 3);
  const dressy = ["Wedding / Asoebi", "Bridal shower", "Evening", "Party / Birthday"].indexOf(occ) >= 0;
  const addBest = (cat, prefer) => {
    const pool = PRODUCTS.filter((p) => p.cat === cat && capsule.indexOf(p) < 0);
    if (!pool.length) return;
    const match = (p) => prefer.some((n) => (p.name || "").toLowerCase().indexOf(n) >= 0);
    const pri = dressy ? pool.filter(match) : pool.filter((p) => !match(p));
    capsule.push((pri.length ? pri : pool)[0]);
  };
  if (looking !== "Shoes, slides & bags" && looking !== "Hair & wigs") {
    addBest("Shoes", ["heeled", "sandal"]);              // heels for dressy, flats/sneakers otherwise
    addBest("Bags", ["mini", "top-handle", "crossbody"]); // clutch/mini for dressy, tote/weekender otherwise
  }
  capsule = capsule.slice(0, 6);
  capShow(capsule, "Picked from your choices", "Our AI stylist is unavailable right now, so these are picked from your choices, not your photo.");
}
function capAddAll(ids) {
  const cart = getCart();
  ids.split(",").forEach((id) => {
    const p = findProduct(id); if (!p) return;
    const colour = (p.colours && p.colours[0] && p.colours[0].name) || "", size = (p.sizes && p.sizes[0]) || "";
    const key = lineKey(p.id, colour, size);
    const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
    if (line) line.qty += 1; else cart.push({ id: p.id, name: p.name, price: priceFor(p, size), cat: p.cat, ph: p.ph, colour, size, qty: 1 });
  });
  saveCart(cart); showToast("Capsule added to your bag ✦");
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  injectChrome();
  initReveal();
  wireForms();
  const page = document.body.dataset.page;
  if (page === "index") {
    heroSlideshow();
    firstVisitCountry();
    renderProducts("#newGrid", pickNewIn(8));
    renderHeroArt();
    document.querySelectorAll(".cat2[data-art]").forEach((t) => { const p = findProduct(t.dataset.art); const a = t.querySelector(".cat2-art"); if (p && a) a.innerHTML = productMedia(p); });
    renderLooks("#looksGrid");
    renderBrands("#brandsGrid");
    renderProducts("#bagGrid", PRODUCTS.filter((p) => p.cat === "Bags"));
    renderReviews("#reviewsGrid", 3);
  } else if (page === "reviews") {
    renderReviews("#reviewsGrid");
  } else if (page === "shop") {
    const params = new URLSearchParams(location.search);
    const brand = params.get("brand");
    const type = params.get("type");
    if (brand) { renderBrandView(brand); }
    else if (type && !(typeof SUBTYPES !== "undefined" && SUBTYPES[params.get("cat")])) { renderTypeView(type, params.get("cat")); }
    else {
      const wanted = params.get("cat");
      if (wanted && !params.get("q")) shopCat = wanted;
      filterShop(shopCat);
    }
  } else if (page === "product") { renderProductPage(); }
  else if (page === "cart") { renderCartPage(); }
  else if (page === "look") { renderLookPage(); }
  else if (page === "capsule") { initCapsule(); }
  else if (page === "wishlist") { renderWishlistPage(); }
  else if (page === "order-success") { renderOrderSuccess(); }
});


/* ============================================================
   Accounts — log in / sign up with an emailed code (/api/auth)
   ============================================================ */
const ACCT_ICONS = {
  account: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.4c1.3-2.3 3.4-3.4 5.8-3.4s4.5 1.1 5.8 3.4"/></svg>',
  orders: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7z"/><path d="M3.5 7 12 11.2 20.5 7M12 11.2v10M7.8 4.9l8.5 4.3"/></svg>',
  gift: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 9.5h19M6 14.5h3"/></svg>',
  credit: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3.5h6l-1.5 3h-3z"/><path d="M10.5 6.5C6 8 4 11.5 4 15c0 3.6 3.6 5.5 8 5.5s8-1.9 8-5.5c0-3.5-2-7-6.5-8.5"/><path d="M14 11.6c-.5-.7-1.2-1-2-1-1.1 0-2 .6-2 1.5 0 2 4 1.2 4 3.2 0 .9-.9 1.6-2 1.6-.9 0-1.7-.4-2.1-1.1M12 9.6v1M12 16.9v1"/></svg>',
  notify: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3.5 10v4h3l7 4.5V5.5l-7 4.5z"/><path d="M6.5 14l1.2 5h2.3l-.9-4M17 9a4 4 0 0 1 0 6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="7.5" r="3.5"/><rect x="5" y="14" width="14" height="6.5" rx="3.25"/></svg>',
  address: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.5" fill="currentColor"/></svg>'
};
const ACCT_LINKS = [["account", "Account", "account"], ["orders", "My orders", "orders"], ["gift", "Gift Cards", "gift-cards"], ["credit", "Store Credit", "store-credit"],
  ["notify", "Notify Me List", "notify"], ["bell", "Notifications", "notifications"], ["info", "My Info", "info"], ["address", "Addresses", "addresses"], ["lock", "Security", "security"]];
const zAuth = {
  account: undefined,
  async api(method, body, q) {
    const r = await fetch("/api/auth" + (q || ""), { method, cache: "no-store", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || "error"); e.status = r.status; throw e; }
    return j;
  },
  async me(force) {
    if (this.account !== undefined && !force) return this.account;
    try { this.account = (await this.api("GET", null, "?action=me")).account; } catch (e) { this.account = null; }
    zSetAcctLabel(this.account ? (this.account.name || this.account.email).split(/[ @]/)[0] : "");
    if (qs("#cartItems") || document.body.dataset.page === "cart") renderCartPage();
    return this.account;
  },
  async logout() { try { await this.api("POST", { action: "logout" }); } catch (e) {} this.account = null; zSetAcctLabel(""); if (qs("#cartItems") || qs("#coForm")) location.reload(); }
};
function zAuthError(e) {
  const m = { invalid_email: "Please enter a valid email address.", mail_not_configured: "Sign in is opening soon. Please check back shortly.", mail_failed: "We couldn't send your code. Please try again.",
    wrong_code: "That code isn't right. Please check and try again.", code_expired: "That code has expired. Please request a new one.",
    weak_password: "Password must be at least 8 characters.", wrong_password: "Incorrect password. Please try again.", account_exists: "An account with this email already exists. Please log in.",
    no_account: "No account found with this email.", no_password: "This account was created without a password. Please use \"Forgot password\" to set one.", name_required: "Please enter your name.",
    passkey_not_found: "Passkey not recognised. Please try another method.", challenge_expired: "Security challenge expired. Please try again." };
  return m[e && e.message] || (e && e.status === 404 ? "Sign in is opening soon. Please check back shortly." : "Something went wrong. Please try again.");
}
/* Renders the log in / sign up box into `el`. onDone(account) runs after a successful sign-in. */
function zLoginForm(el, onDone, opts) {
  opts = opts || {};
  let email = "", name = "";
  const esc = (s) => String(s ?? "").replace(/[<>&"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const done = (j) => { zAuth.account = j.account; zSetAcctLabel((j.account.name || j.account.email).split(/[ @]/)[0]); onDone && onDone(j.account); if (qs("#cartItems") || qs("#coForm")) location.reload(); };
  const passkeyOk = () => window.PublicKeyCredential && typeof window.PublicKeyCredential === "function";

  /* ---- Log in view ---- */
  const showLogin = () => {
    el.innerHTML = `<form class="lg-form" novalidate>
      <h4 class="lg-title">Log in</h4>
      <p class="lg-sub">Enter your email and password</p>
      <input class="lg-input" type="email" name="email" placeholder="Email address" autocomplete="email" value="${esc(email)}" required>
      <input class="lg-input" type="password" name="password" placeholder="Password" autocomplete="current-password" required>
      <button class="lg-btn" type="submit">Log in</button>
      <p class="lg-msg" hidden></p>
      ${passkeyOk() ? `<button type="button" class="lg-link lg-passkey-btn" data-a="passkey-login">🔑 Sign in with passkey</button>` : ""}
      <p class="lg-fine"><button type="button" class="lg-link" data-a="forgot">Forgot password?</button></p>
      <p class="lg-fine">Don't have an account? <button type="button" class="lg-link" data-a="register"><b>Create account</b></button></p>
    </form>`;
    const f = el.querySelector("form"), btn = f.querySelector("button[type=submit]"), msg = f.querySelector(".lg-msg");
    if (opts.focus) setTimeout(() => f.email.focus(), 50);
    f.querySelector('[data-a="register"]').onclick = showRegister;
    f.querySelector('[data-a="forgot"]').onclick = showForgot;
    if (f.querySelector('[data-a="passkey-login"]')) f.querySelector('[data-a="passkey-login"]').onclick = passkeyLogin;
    f.onsubmit = async (e) => {
      e.preventDefault(); btn.disabled = true; msg.hidden = true; btn.textContent = "Signing in…";
      email = f.email.value.trim();
      try { done(await zAuth.api("POST", { action: "login", email, password: f.password.value })); }
      catch (err) { msg.textContent = zAuthError(err); msg.hidden = false; btn.disabled = false; btn.textContent = "Log in"; }
    };
  };

  /* ---- Create account view ---- */
  const showRegister = () => {
    el.innerHTML = `<form class="lg-form" novalidate>
      <h4 class="lg-title">Create account</h4>
      <p class="lg-sub">Join Zarel Fashion for member pricing and order tracking</p>
      <input class="lg-input" type="text" name="name" placeholder="Full name" autocomplete="name" value="${esc(name)}" required>
      <input class="lg-input" type="email" name="email" placeholder="Email address" autocomplete="email" value="${esc(email)}" required>
      <input class="lg-input" type="password" name="password" placeholder="Password (min. 8 characters)" autocomplete="new-password" minlength="8" required>
      <input class="lg-input" type="password" name="password2" placeholder="Confirm password" autocomplete="new-password" minlength="8" required>
      <button class="lg-btn" type="submit">Create account</button>
      <p class="lg-msg" hidden></p>
      <p class="lg-fine">By creating an account you agree to our <a href="policies.html#privacy">Privacy Policy</a> and <a href="policies.html#terms">Terms &amp; Conditions</a></p>
      <p class="lg-fine">Already have an account? <button type="button" class="lg-link" data-a="login"><b>Log in</b></button></p>
    </form>`;
    const f = el.querySelector("form"), btn = f.querySelector("button[type=submit]"), msg = f.querySelector(".lg-msg");
    if (opts.focus) setTimeout(() => f.name.focus(), 50);
    f.querySelector('[data-a="login"]').onclick = showLogin;
    f.onsubmit = async (e) => {
      e.preventDefault(); msg.hidden = true;
      name = f.name.value.trim(); email = f.email.value.trim();
      if (f.password.value !== f.password2.value) { msg.textContent = "Passwords don't match."; msg.hidden = false; return; }
      btn.disabled = true; btn.textContent = "Creating account…";
      try { done(await zAuth.api("POST", { action: "register", name, email, password: f.password.value })); }
      catch (err) { msg.textContent = zAuthError(err); msg.hidden = false; btn.disabled = false; btn.textContent = "Create account"; }
    };
  };

  /* ---- Forgot password view ---- */
  const showForgot = () => {
    el.innerHTML = `<form class="lg-form" novalidate>
      <h4 class="lg-title">Reset password</h4>
      <p class="lg-sub">We'll email you a 6-digit code to reset your password</p>
      <input class="lg-input" type="email" name="email" placeholder="Email address" autocomplete="email" value="${esc(email)}" required>
      <button class="lg-btn" type="submit">Send reset code</button>
      <p class="lg-msg" hidden></p>
      <p class="lg-fine"><button type="button" class="lg-link" data-a="login">← Back to log in</button></p>
    </form>`;
    const f = el.querySelector("form"), btn = f.querySelector("button[type=submit]"), msg = f.querySelector(".lg-msg");
    if (opts.focus) setTimeout(() => f.email.focus(), 50);
    f.querySelector('[data-a="login"]').onclick = showLogin;
    f.onsubmit = async (e) => {
      e.preventDefault(); btn.disabled = true; btn.textContent = "Sending…"; msg.hidden = true;
      email = f.email.value.trim();
      try { await zAuth.api("POST", { action: "reset-request", email }); showResetCode(); }
      catch (err) { msg.textContent = zAuthError(err); msg.hidden = false; btn.disabled = false; btn.textContent = "Send reset code"; }
    };
  };
  const showResetCode = () => {
    el.innerHTML = `<form class="lg-form" novalidate>
      <h4 class="lg-title">Check your email</h4>
      <p class="lg-sub">Enter the 6-digit code we sent to <b>${esc(email)}</b></p>
      <input class="lg-input lg-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required>
      <input class="lg-input" type="password" name="password" placeholder="New password (min. 8 characters)" autocomplete="new-password" minlength="8" required>
      <input class="lg-input" type="password" name="password2" placeholder="Confirm new password" autocomplete="new-password" minlength="8" required>
      <button class="lg-btn" type="submit" disabled>Reset password</button>
      <p class="lg-msg" hidden></p>
      <p class="lg-fine"><button type="button" class="lg-link" data-a="resend">Resend code</button> · <button type="button" class="lg-link" data-a="login">← Back to log in</button></p>
    </form>`;
    const f = el.querySelector("form"), btn = f.querySelector("button[type=submit]"), msg = f.querySelector(".lg-msg");
    f.code.addEventListener("input", () => { f.code.value = f.code.value.replace(/\D/g, ""); btn.disabled = f.code.value.length !== 6; });
    setTimeout(() => f.code.focus(), 50);
    f.querySelector('[data-a="login"]').onclick = showLogin;
    f.querySelector('[data-a="resend"]').onclick = async () => { try { await zAuth.api("POST", { action: "reset-request", email }); msg.textContent = "A new code is on its way."; msg.className = "lg-msg ok"; msg.hidden = false; } catch (err) { msg.textContent = zAuthError(err); msg.className = "lg-msg"; msg.hidden = false; } };
    f.onsubmit = async (e) => {
      e.preventDefault(); msg.hidden = true;
      if (f.password.value !== f.password2.value) { msg.textContent = "Passwords don't match."; msg.hidden = false; return; }
      btn.disabled = true; btn.textContent = "Resetting…";
      try { done(await zAuth.api("POST", { action: "reset-confirm", email, code: f.code.value, password: f.password.value })); }
      catch (err) { msg.textContent = zAuthError(err); msg.hidden = false; btn.disabled = false; btn.textContent = "Reset password"; }
    };
  };

  /* ---- Passkey login ---- */
  const passkeyLogin = async () => {
    const msg = el.querySelector(".lg-msg"); if (msg) msg.hidden = true;
    try {
      const opts = await zAuth.api("POST", { action: "passkey-login-options" });
      const pk = opts.publicKey; pk.challenge = Uint8Array.from(atob(pk.challenge.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      const cred = await navigator.credentials.get({ publicKey: pk });
      const j = await zAuth.api("POST", { action: "passkey-login-finish", tempId: opts.tempId, credential: { id: cred.id, rawId: btoa(String.fromCharCode(...new Uint8Array(cred.rawId))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ""),
        response: { authenticatorData: btoa(String.fromCharCode(...new Uint8Array(cred.response.authenticatorData))), clientDataJSON: btoa(String.fromCharCode(...new Uint8Array(cred.response.clientDataJSON))),
          signature: btoa(String.fromCharCode(...new Uint8Array(cred.response.signature))) }, type: cred.type } });
      done(j);
    } catch (err) { if (msg) { msg.textContent = err.name === "NotAllowedError" ? "Passkey sign-in was cancelled." : zAuthError(err); msg.hidden = false; } }
  };

  showLogin();
}
function zAcctLinks() {
  return `<nav class="lg-links">${ACCT_LINKS.map(([ic, label, tab]) => `<a href="account.html#${tab}">${ACCT_ICONS[ic]}<span>${label}</span></a>`).join("")}</nav>`;
}
function renderAcctPop() {
  const pop = qs("#acctPop"); if (!pop) return;
  const a = zAuth.account;
  if (a) {
    pop.innerHTML = `<div class="lg-hello"><h4 class="lg-title">Hi, ${(a.name || a.email.split("@")[0]).replace(/[<>&"]/g, "")}</h4><p class="lg-sub">${a.email.replace(/[<>&"]/g, "")}</p></div>${zAcctLinks()}
      <button type="button" class="lg-out" id="acctOut">Sign out</button>`;
    qs("#acctOut").onclick = async () => { await zAuth.logout(); renderAcctPop(); if (document.body.dataset.page === "account") location.reload(); };
  } else {
    pop.innerHTML = `<div class="lg-box" id="acctLogin"></div>${zAcctLinks()}`;
    zLoginForm(qs("#acctLogin"), () => { renderAcctPop(); if (document.body.dataset.page === "account" || document.body.dataset.page === "checkout") location.reload(); }, { focus: true });
  }
}
function initAcctMenu() {
  const menu = qs("#acctMenu"), btn = qs("#acctBtn"), pop = qs("#acctPop"); if (!menu) return;
  let rendered = false;
  const open = async () => {
    if (!rendered) { pop.innerHTML = `<p class="lg-sub" style="padding:10px 4px">Loading…</p>`; }
    menu.classList.add("open"); btn.setAttribute("aria-expanded", "true");
    if (!rendered) { await zAuth.me(); renderAcctPop(); rendered = true; }
  };
  const close = () => { menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", (e) => { e.stopPropagation(); menu.classList.contains("open") ? close() : open(); });
  document.addEventListener("click", (e) => { if (!menu.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  zAuth.me();
}

/* ---------- Page: Order confirmation ---------- */
async function renderOrderSuccess() {
  const sid = new URLSearchParams(location.search).get("session_id");
  const box = qs("#orderBox"); if (!box || !sid) return;
  saveCart([]);
  try {
    const r = await fetch("/api/checkout?session_id=" + encodeURIComponent(sid), { cache: "no-store" });
    const j = await r.json(); const o = j.order; if (!o) return;
    const e = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    box.innerHTML = `<div class="ord" style="text-align:left;margin-top:22px"><div class="ord-head"><div><b>Order ${e(o.orderNo)}</b><span>${o.status === "paid" ? "Payment received" : "Payment processing"}</span></div><b>$${Number(o.total).toFixed(2)}</b></div>
      <div class="ord-items">${o.items.map((i) => `<div class="ord-it">${i.img ? `<img src="${e(i.img)}" alt="">` : ""}<div><b>${e(i.name)}</b><span>${e(i.opts || "")} · Qty ${i.qty}</span></div><span>$${(i.price * i.qty).toFixed(2)}</span></div>`).join("")}</div>
      <div class="ord-it" style="display:block"><span>Delivering to</span><br>${e(o.name)}, ${e(o.address.line1)}${o.address.line2 ? ", " + e(o.address.line2) : ""}, ${e(o.address.city)} ${e(o.address.state)} ${e(o.address.postcode)}</div></div>
      ${o.returnCode ? `<div style="margin-top:18px;padding:14px 18px;border:2px dashed var(--accent-deep,#d1571a);border-radius:8px;background:#fef8f4;text-align:left"><p style="font-size:.88rem;font-weight:600;color:#d1571a;margin:0 0 4px">↺ Your Return Label Code</p><p style="font-size:.82rem;margin:0 0 8px;color:var(--body)">Save this code — it's unique to your order. You'll need it if you want to print a return label.</p><p style="font-family:monospace;font-size:1.05rem;letter-spacing:1px;font-weight:bold;margin:0">${e(o.returnCode)}</p></div>` : ""}
      <p class="muted" style="margin-top:14px">A confirmation has been sent to ${e(o.email)}. ${zAuth.account ? `You can track it any time in <a class="link-line" href="account.html#orders">My orders</a>.` : ""}</p>`;
  } catch (err) {}
}

/* ---------- Size guide anchor per product ---------- */
function sizeGuideAnchor(p) {
  if (p.cat === "Shoes" || p.cat === "Slides") return "shoes";
  if (p.cat === "Men") return "men";
  if (p.cat === "Hair & Wigs") return "hair";
  if (p.cat === "Jewellery") return "rings";
  if (p.cat === "Bags") return "bags";
  if (p.cat === "Bubu Gowns") return "bubu";
  return "women";
}
/* ---------- Image zoom (full screen) ---------- */
function openZoom(html, name) {
  const z = document.createElement("div"); z.className = "zoom";
  z.innerHTML = `<button class="zoom-x" aria-label="Close">×</button><div class="zoom-in" role="dialog" aria-label="${name}">${html}</div><p class="zoom-hint">Tap the image to zoom in</p>`;
  document.body.appendChild(z); document.body.style.overflow = "hidden";
  const box = z.querySelector(".zoom-in");
  box.addEventListener("click", (e) => {
    const r = box.getBoundingClientRect();
    box.style.setProperty("--zx", ((e.clientX - r.left) / r.width * 100) + "%"); box.style.setProperty("--zy", ((e.clientY - r.top) / r.height * 100) + "%");
    box.classList.toggle("zoomed");
  });
  box.addEventListener("mousemove", (e) => { if (!box.classList.contains("zoomed")) return; const r = box.getBoundingClientRect(); box.style.setProperty("--zx", ((e.clientX - r.left) / r.width * 100) + "%"); box.style.setProperty("--zy", ((e.clientY - r.top) / r.height * 100) + "%"); });
  const close = () => { z.remove(); document.body.style.overflow = ""; };
  z.querySelector(".zoom-x").onclick = close; z.addEventListener("click", (e) => { if (e.target === z) close(); });
  document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
}

// Footer link groups open and close on phones
document.addEventListener("click", (e) => {
  const t = e.target.closest(".ft2-toggle");
  if (!t) return;
  const open = t.closest(".ft2-col").classList.toggle("open");
  t.setAttribute("aria-expanded", open);
});

/* ---------- Return label generator ---------- */
function openReturnLabel() {
  const overlay = document.createElement("div"); overlay.className = "zoom";
  overlay.innerHTML = `
    <div class="rl-dialog" role="dialog" aria-label="Return label">
      <button class="zoom-x" aria-label="Close">×</button>
      <h2 style="margin:0 0 6px;font-family:var(--sans);font-size:1.15rem">Download &amp; Print Return Label</h2>
      <p class="muted" style="font-size:.82rem;margin:0 0 18px">Enter the return code from your order confirmation email. Each return label is unique to your order.</p>
      <form id="rlForm" autocomplete="on">
        <label class="field"><span>Return code</span><input name="returnCode" placeholder="e.g. RET-ZFH-11020XXXX-AB3D4Y" required></label>
        <label class="field"><span>Order number</span><input name="order" placeholder="e.g. ZFH-11020XXXX" required></label>
        <label class="field"><span>Your full name</span><input name="name" required></label>
        <label class="field"><span>Your address</span><textarea name="address" rows="2" required></textarea></label>
        <label class="field"><span>Item(s) being returned</span><input name="items" placeholder="e.g. Black bodycon dress (M)" required></label>
        <label class="field"><span>Reason for return</span>
          <select name="reason"><option>Changed my mind</option><option>Wrong size</option><option>Wrong colour</option><option>Item damaged / faulty</option><option>Received wrong item</option><option>Other</option></select></label>
        <button class="btn btn--block" type="submit">Generate label</button>
      </form>
    </div>`;
  document.body.appendChild(overlay); document.body.style.overflow = "hidden";
  const closeRL = () => { overlay.remove(); document.body.style.overflow = ""; };
  overlay.querySelector(".zoom-x").onclick = closeRL;
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeRL(); });
  document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { closeRL(); document.removeEventListener("keydown", k); } });

  qs("#rlForm").onsubmit = function (e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(this));
    const today = new Date().toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
    const esc = (s) => s.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
    const w = window.open("", "_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Return Label — ${ZAREL.name}</title>
      <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;padding:24px;max-width:600px;margin:auto}
      .label{border:3px solid #000;padding:28px 24px;margin:20px 0}.label h1{font-size:1.3rem;margin-bottom:4px}
      .label h3{font-size:.9rem;font-weight:600;margin:16px 0 4px;text-transform:uppercase;letter-spacing:.04em;color:#555}
      .label p{font-size:.95rem;line-height:1.5}.row{display:flex;gap:24px;margin-top:14px}.row>div{flex:1}
      .dashed{border-top:2px dashed #000;margin:22px 0;position:relative}
      .dashed::after{content:"\\2702";position:absolute;top:-12px;left:-4px;font-size:1rem;background:#fff;padding:0 4px}
      .ret-code{text-align:center;margin:16px 0 6px;padding:10px;border:2px solid #d1571a;background:#fef8f4;font-family:monospace;font-size:1.15rem;letter-spacing:2px;font-weight:bold}
      .note{font-size:.78rem;color:#666;margin-top:14px;line-height:1.5}
      @media print{.no-print{display:none!important}body{padding:0}}</style></head><body>
      <h2 style="text-align:center;margin-bottom:4px">${esc(ZAREL.name)} — Return Label</h2>
      <p style="text-align:center;font-size:.85rem;color:#666">Print this label, cut along the dashed line, and attach it to your parcel.</p>
      <div class="dashed"></div>
      <div class="label">
        <h1>RETURN TO</h1>
        <p><b>${esc(ZAREL.name)}</b><br>Returns Department<br>Australia</p>
        <div class="ret-code">${esc(d.returnCode)}</div>
        <div class="row">
          <div><h3>From</h3><p>${esc(d.name)}<br>${esc(d.address).replace(/\n/g, "<br>")}</p></div>
          <div><h3>Order #</h3><p>${esc(d.order)}</p><h3>Reason</h3><p>${esc(d.reason)}</p></div>
        </div>
        <h3>Item(s)</h3><p>${esc(d.items)}</p>
        <h3>Date</h3><p>${today}</p>
      </div>
      <div class="dashed"></div>
      <p class="note"><b>Instructions:</b> Pack your return in the original packaging with all tags attached. Attach this label securely to the outside of the parcel. Drop it off at your nearest Australia Post outlet. Return postage is paid by the customer. Keep your receipt as proof of postage. Contact <b>${esc(ZAREL.email)}</b> if you need help.</p>
      <button class="no-print" onclick="window.print()" style="display:block;margin:20px auto;padding:12px 32px;font-size:1rem;cursor:pointer;background:#222;color:#fff;border:none;border-radius:4px">Print label</button>
      </body></html>`);
    w.document.close();
    closeRL();
  };
}
