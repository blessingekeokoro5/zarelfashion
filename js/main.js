/* ============================================================
   ZARELL — app logic (nav, cart, product rendering, pages)
   ============================================================ */

/* ---------- Helpers ---------- */
const money = (n) => "$" + Number(n || 0).toFixed(Number(n) % 1 ? 2 : 0);
const findProduct = (id) => (typeof PRODUCTS !== "undefined") && PRODUCTS.find((p) => p.id === id);
const qs = (s, el = document) => el.querySelector(s);

/* ---------- Cart (localStorage) ---------- */
const CART_KEY = "zarell_cart";
function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; } }
function saveCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {} updateCartCount(); }
function cartCount() { return getCart().reduce((n, i) => n + i.qty, 0); }
function cartTotal() { return getCart().reduce((n, i) => n + i.price * i.qty, 0); }
function updateCartCount() {
  const el = qs("#cartCount"); if (!el) return;
  const n = cartCount(); el.textContent = n; el.style.display = n > 0 ? "inline-grid" : "none";
}
function lineKey(id, colour, size) { return [id, colour || "", size || ""].join("|"); }
function addToCart(id, qty, colour, size) {
  const p = findProduct(id); if (!p) return;
  qty = qty || 1;
  const cart = getCart();
  const key = lineKey(id, colour, size);
  const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
  if (line) line.qty += qty;
  else cart.push({ id: p.id, name: p.name, price: p.price, cat: p.cat, ph: p.ph, colour: colour || "", size: size || "", qty });
  saveCart(cart);
  showToast(`Added ${p.name} to your bag`);
}
function removeFromCart(key) { saveCart(getCart().filter((i) => lineKey(i.id, i.colour, i.size) !== key)); }
function setQty(key, q) {
  const cart = getCart();
  const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
  if (!line) return;
  line.qty = Math.max(1, q); saveCart(cart);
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
const SHOP_CATS = ["Bubu Gowns", "Bags", "Slides", "Shoes"];
const WOMEN_CATS = ["Women", "Dresses", "Wedding", "Bubu Gowns"];
const typeUrl = (c, t) => `shop.html?cat=${encodeURIComponent(c)}&type=${encodeURIComponent(t)}`;
function subDropdown(c, title) { return `<div class="cat-drop cat-drop--sm"><div><h5>${title}</h5><a href="${catUrl(c)}">All ${c}</a>${SUBTYPES[c].map((t) => `<a href="${typeUrl(c, t)}">${t}</a>`).join("")}</div></div>`; }   /* "Women" shows all of these */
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
  ((typeof BRANDS !== "undefined") ? BRANDS : []).forEach((b) => { (out[b.region || "Other"] = out[b.region || "Other"] || []).push(b); });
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
    <div><h5>Categories</h5>${SHOP_CATS.map((c) => `<a href="${catUrl(c)}">${c}</a>`).join("")}<a href="look.html">Shop the Look</a></div>
    ${brandColumnHtml()}
  </div>`;
}

function buildHeader() {
  const GENDERS = ["Women", "Men"];
  const catRow = GENDERS.map((g) => `<li class="cat-item"><a href="${catUrl(g)}">${g} <span class="cc">▾</span></a>${catDropdown(g)}</li>`).join("")
    + `<li class="cat-item"><a href="${catUrl("Dresses")}">Dresses <span class="cc">▾</span></a>${dressDropdown()}</li>`
    + `<li class="cat-item"><a href="${catUrl("Wedding")}">Wedding <span class="cc">▾</span></a>${subDropdown("Wedding", "Shop Wedding")}</li>`
    + SHOP_CATS.map((c) => `<li class="cat-item"><a href="${catUrl(c)}">${c}</a></li>`).join("")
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
      ${["Wedding", "Hair & Wigs"].map((c) => `<li class="m-acc"><div class="m-acc-head"><a href="${catUrl(c)}">${c}</a><button type="button" class="m-chev" onclick="zToggle(this)">▾</button></div>
        <ul class="m-acc-body">${SUBTYPES[c].map((t) => `<li><a href="${typeUrl(c, t)}">${t}</a></li>`).join("")}</ul></li>`).join("")}
      ${SHOP_CATS.map((c) => `<li><a href="${catUrl(c)}">${c}</a></li>`).join("")}
      <li><a class="sale" href="shop.html?cat=Sale">Sale</a></li>
      <li><a href="about.html">About</a></li>
      <li><a href="contact.html">Contact</a></li>
      <li><a href="wishlist.html">Wishlist</a></li>
    </ul>`;
  return `
    <div class="announce" id="announce">${ANNOUNCEMENTS[0]}</div>
    <header class="site-header">
      <div class="container nav-top">
        <button class="nav-toggle" id="navToggle" aria-label="Menu">&#9776;</button>
        <a class="brand" href="index.html">${ZARELL.name}</a>
        <ul class="nav-primary">
          <li><a href="index.html">Home</a></li>
          <li><a href="shop.html">Shop</a></li>
          <li><a href="capsule.html">Capsule</a></li>
          <li><a href="about.html#imported">Imported</a></li>
          <li><a class="sale" href="shop.html?cat=Sale">Sale</a></li>
          <li><a href="about.html">About</a></li>
          <li><a href="contact.html">Contact</a></li>
        </ul>
        <div class="nav-icons">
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
function buildFooter() {
  const y = new Date().getFullYear();
  const s = ZARELL.socials || {};
  const pays = ["Visa", "Mastercard", "AMEX", "PayPal", "Apple&nbsp;Pay", "G&nbsp;Pay", "Afterpay", "Zip", "Klarna"];
  return `
    <footer class="site-footer">
      <div class="foot-news"><div class="container foot-news-in">
        <div class="fn-copy"><span class="fn-tag">The List</span>
          <div><strong>Sign up &amp; save 10% on your first order</strong>
          <p>New collections, private sales &amp; styling notes, straight to your inbox.</p></div>
        </div>
        <form class="fn-form" data-form="Newsletter" data-success="Welcome to Zarell — check your inbox.">
          <input type="email" placeholder="Your email address" required>
          <button type="submit" class="btn btn--light">Sign up</button>
        </form>
      </div><div class="form-success" style="display:none;color:#fff;text-align:center;margin-top:10px"></div></div>

      <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="index.html">${ZARELL.name}</a>
          <p class="fb-kicker">Luxury Fashion House</p>
          <p>${ZARELL.blurb}</p>
          <p class="fb-loc">📍 ${ZARELL.location}</p>
          <div class="socials">
            <a href="${s.instagram || "#"}" target="_blank" rel="noopener">Instagram</a>
            <a href="${s.tiktok || "#"}" target="_blank" rel="noopener">TikTok</a>
            <a href="${s.facebook || "#"}" target="_blank" rel="noopener">Facebook</a>
            <a href="${s.pinterest || "#"}" target="_blank" rel="noopener">Pinterest</a>
          </div>
        </div>
        <div><h4>Shop</h4>
          <a href="shop.html?cat=Women">Women</a>
          <a href="shop.html?cat=Men">Men</a>
          <a href="shop.html?cat=Dresses">Dresses</a>
          <a href="shop.html?cat=Wedding">Wedding &amp; Asoebi</a>
          <a href="shop.html?cat=Bubu%20Gowns">Bubu Gowns</a>
          <a href="shop.html?cat=Bags">Bags</a>
          <a href="shop.html?cat=Slides">Slides</a>
          <a href="shop.html?cat=Shoes">Shoes</a>
          <a href="shop.html?cat=Hair%20%26%20Wigs">Hair &amp; Wigs</a>
          <a href="capsule.html">Zarell Capsule</a>
        </div>
        <div><h4>Customer Care</h4>
          <a href="https://wa.me/${ZARELL.whatsapp}" target="_blank" rel="noopener">WhatsApp us</a>
          <a href="contact.html">Contact us</a>
          <a href="contact.html">FAQs</a>
          <a href="contact.html">Delivery &amp; Shipping</a>
          <a href="contact.html">Returns &amp; Exchanges</a>
          <a href="contact.html">Size &amp; Fit Guide</a>
          <a href="contact.html">Track your order</a>
        </div>
        <div><h4>The House</h4>
          <a href="about.html">About Zarell</a>
          <a href="look.html">Shop the Look</a>
          <a href="shop.html?cat=Sale">On Sale</a>
          <a href="contact.html">Careers</a>
          <a href="contact.html">Stockists &amp; Wholesale</a>
          <a href="contact.html">Gift Cards</a>
        </div>
        <div><h4>Policies</h4>
          <a href="contact.html">Terms &amp; Conditions</a>
          <a href="contact.html">Privacy Policy</a>
          <a href="contact.html">Returns &amp; Warranty</a>
          <a href="contact.html">Cookies Policy</a>
        </div>
        <div class="foot-trust">
          <h4>Shop with confidence</h4>
          <span class="ft-li">✦ Imported from overseas</span>
          <span class="ft-li">✦ Free express shipping over ${money(ZARELL.freeShipOver)}</span>
          <span class="ft-li">✦ 30-day returns</span>
          <a class="ft-link" href="reviews.html">Client reviews →</a>
        </div>
      </div>

      <div class="footer-pay">
        <span class="fp-secure">🔒 Guaranteed safe &amp; secure checkout</span>
        <div class="fp-icons">${pays.map((p) => `<span class="pay-chip">${p}</span>`).join("")}</div>
      </div>

      <div class="footer-bottom">
        <span>© ${y} ${ZARELL.name}. All rights reserved.</span>
        <span>Free shipping over ${money(ZARELL.freeShipOver)} · 30-day returns</span>
      </div>
      </div>
    </footer>`;
}
function injectChrome() {
  const h = qs("#site-header"); if (h) h.innerHTML = buildHeader();
  const f = qs("#site-footer"); if (f) f.innerHTML = buildFooter();
  updateCartCount(); updateWishCount();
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

/* 20% welcome offer — appears 5 minutes after the shopper starts scrolling */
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
    <div class="promo-card" role="dialog" aria-label="20% off your first order">
      <button class="promo-close" type="button" aria-label="Close">×</button>
      <div class="promo-top">
        <span class="pp-eye">A gift for you</span>
        <h3>20% off</h3>
        <p>your first order at Zarell</p>
      </div>
      <div class="promo-body">
        <p class="muted" style="margin:0 0 4px">Use code at checkout</p>
        <span class="pp-code">ZARELL20</span>
        <a class="btn" href="shop.html">Shop the collection</a>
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

/* ---------- Product card + grid ---------- */
function productCard(p) {
  const onSale = p.was && p.was > p.price;
  const badge = p.isNew ? '<span class="badge">New In</span>' : (onSale ? '<span class="badge sale">Sale</span>' : "");
  const save = onSale ? `<span class="save">-${Math.round((1 - p.price / p.was) * 100)}%</span>` : "";
  const sw = (p.colours || []).slice(0, 5).map((c) => `<span class="swatch" title="${c.name}" style="background:${c.hex}"></span>`).join("");
  const price = onSale ? `<span class="now">${money(p.price)}</span> <s>${money(p.was)}</s>` : money(p.price);
  return `<a class="card reveal" href="product.html?id=${p.id}">
    <div class="card-media">${badge}${save}
      <button class="wish-btn ${isWished(p.id) ? "on" : ""}" data-wish="${p.id}" aria-label="Save to wishlist" onclick="toggleWish('${p.id}', this, event)">${ICONS.heart}</button>
      <div class="media-in">${productMedia(p)}</div>
      <button class="quick-add" onclick="quickAdd('${p.id}', event)">Quick add +</button>
    </div>
    <div class="card-body">
      <div class="card-cat">${p.brand ? p.brand : p.cat}<span class="card-imp">Imported</span></div>
      <div class="card-name">${p.name}</div>
      <div class="card-price">${price}</div>
      ${sw ? `<div class="swatches">${sw}</div>` : ""}
    </div></a>`;
}
function renderProducts(sel, list) {
  const el = qs(sel); if (!el) return;
  el.innerHTML = list.length ? list.map(productCard).join("") : `<p class="muted">Nothing here yet, check back soon.</p>`;
  initReveal();
}

/* ---------- Hero collage ---------- */
function renderHeroArt() {
  const el = qs("#heroArt"); if (!el) return;
  const pick = ["z27", "z06", "z31"].map(findProduct).filter(Boolean);
  el.innerHTML = pick.map((p, k) => `<a class="ha ha${k}" href="product.html?id=${p.id}">${productMedia(p)}<span>${p.name}<b>${money(p.price)}</b></span></a>`).join("");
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
  const key = (typeof ZARELL !== "undefined" && ZARELL.formAccessKey) || "";
  if (key) {
    try {
      const payload = { access_key: key, subject, from_name: ZARELL.name + " Website" };
      data.forEach(([k, v]) => (payload[k] = v));
      const res = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      return res.ok;
    } catch (e) { return false; }
  }
  return true; // demo mode
}
function wireForms() {
  document.querySelectorAll("form[data-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = [...form.querySelectorAll("input, textarea, select")].filter((i) => i.type !== "submit").map((i) => [i.getAttribute("placeholder") || i.name || "Field", i.value]);
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.dataset.l = btn.textContent; btn.textContent = "Sending…"; }
      await deliverForm(data, ZARELL.name + " — " + (form.dataset.form || "enquiry"));
      const ok = form.querySelector(".form-success");
      if (ok) { ok.style.display = "block"; ok.textContent = form.dataset.success || "Thank you! We'll be in touch soon."; }
      form.reset();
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
      <p class="muted">We only publish reviews from real Zarell orders. Bought from us? We'd love to hear from you.</p>
      <a class="btn btn--ghost" href="contact.html">Share your review</a></div>`;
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
  const c = qs("#shopCount"); if (c) c.textContent = `${list.length} ${list.length === 1 ? "item" : "items"} by ${brand}`;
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
    document.title = l.title + " — " + ZARELL.name;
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
    if (line) line.qty += 1; else cart.push({ id: p.id, name: p.name, price: p.price, cat: p.cat, ph: p.ph, colour, size, qty: 1 });
  });
  saveCart(cart); showToast("Full look added to your bag ✦");
}
function filterShop(cat) {
  shopCat = cat;
  renderShopPills();
  let list = applyDressFilters(filterList(cat));
  renderDressFilters(cat);
  const sort = (qs("#shopSort") || {}).value || "featured";
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  renderProducts("#shopGrid", list);
  const c = qs("#shopCount"); if (c) c.textContent = `${list.length} ${list.length === 1 ? "item" : "items"}`;
}

/* ---------- Page: Product detail ---------- */
let pdpQty = 1, pdpColour = null, pdpSize = null;
function renderProductPage() {
  const id = new URLSearchParams(location.search).get("id");
  const p = findProduct(id);
  const wrap = qs("#pdpWrap");
  if (!p) { wrap.innerHTML = `<div class="empty"><h2>Product not found</h2><a class="link-line" href="shop.html">Back to shop</a></div>`; return; }
  document.title = p.name + " — " + ZARELL.name;
  pdpColour = p.colours && p.colours.length ? p.colours[0].name : null;
  pdpSize = p.sizes && p.sizes.length ? p.sizes[0] : null;
  const onSale = p.was && p.was > p.price;
  const price = onSale ? `${money(p.price)} <s>${money(p.was)}</s>` : money(p.price);
  const colours = (p.colours || []).map((c, i) => `<button class="opt-sw ${i === 0 ? "active" : ""}" style="background:${c.hex}" title="${c.name}" onclick="pdpSetColour('${c.name.replace(/'/g, "\\'")}', this)"></button>`).join("");
  const sizes = (p.sizes || []).map((s, i) => `<button class="opt ${i === 0 ? "active" : ""}" onclick="pdpSetSize('${s}', this)">${s}</button>`).join("");
  wrap.innerHTML = `
    <div class="pdp">
      <div class="pdp-media" id="pdpMedia">${productMedia(p)}</div>
      <div>
        <div class="cat">${p.brand ? p.brand + " · " : ""}${p.cat}</div>
        <h1>${p.name}</h1>
        <span class="imp-pill">✈ Imported from overseas</span>
        <div class="price">${price}</div>
        <p class="pdp-lead">${p.desc || ""}</p>
        ${colours ? `<div class="opt-label">Colour: <strong id="pdpColour">${pdpColour}</strong></div><div class="opt-row">${colours}</div>` : ""}
        ${sizes ? `<div class="opt-label">Size</div><div class="opt-row">${sizes}</div>` : ""}
        <div class="pdp-buy">
          <div class="qty"><button onclick="pdpChangeQty(-1)">−</button><span id="pdpQty">1</span><button onclick="pdpChangeQty(1)">+</button></div>
          <button class="btn" onclick="addToCart('${p.id}', pdpQty, pdpColour, pdpSize)">Add to bag</button>
          <button class="btn btn--ghost wish-lg ${isWished(p.id) ? "on" : ""}" data-wish="${p.id}" onclick="toggleWish('${p.id}', this, event)" aria-label="Save to wishlist">${ICONS.heart}</button>
        </div>
        <div class="pdp-meta">
          <span>✦ Free express shipping over ${money(ZARELL.freeShipOver)}</span>
          <span>↺ 30-day returns</span>
          <span>🔒 Secure checkout</span>
        </div>
        <div class="acc">
          <details open><summary>The details</summary><p>${p.desc || ""}</p>${p.brand ? `<p class="muted">From the house of ${p.brand}${(BRANDS.find((b) => b.name === p.brand) || {}).region ? ", " + BRANDS.find((b) => b.name === p.brand).region : ""}.</p>` : ""}</details>
          <details><summary>Imported from overseas</summary><p>Every Zarell piece is sourced from designers and ateliers abroad and brought to you directly. Your order is tracked from dispatch to your door, and we'll email you a delivery estimate as soon as it's on its way.</p></details>
          <details><summary>Shipping &amp; returns</summary><p>Free express shipping on orders over ${money(ZARELL.freeShipOver)}. Changed your mind? Return unworn pieces within 30 days.</p></details>
          <details><summary>Need help with sizing?</summary><p>Our stylists are happy to help you choose. <a class="link-line" href="contact.html">Ask a stylist</a></p></details>
        </div>
      </div>
    </div>`;
  // related
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  if (related.length) { qs("#relatedSection").style.display = "block"; renderProducts("#relatedGrid", related); }
}
function pdpSetColour(name, btn) {
  const p = findProduct(new URLSearchParams(location.search).get("id"));
  const c = p && (p.colours || []).find((x) => x.name === name);
  const m = qs("#pdpMedia"); if (m && p && c && !p.img) m.innerHTML = productArt(p, c.hex);
  pdpColour = name; const l = qs("#pdpColour"); if (l) l.textContent = name; document.querySelectorAll(".opt-sw").forEach((s) => s.classList.remove("active")); btn.classList.add("active"); }
function pdpSetSize(s, btn) { pdpSize = s; document.querySelectorAll(".opt-row .opt").forEach((b) => b.classList.remove("active")); btn.classList.add("active"); }
function pdpChangeQty(d) { pdpQty = Math.max(1, pdpQty + d); qs("#pdpQty").textContent = pdpQty; }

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
        <div>${money(i.price * i.qty)}</div>
        <button class="rm" onclick="removeFromCart('${key}'); renderCartPage()">Remove</button>
      </div>
    </div>`;
  }).join("");
  const sub = cartTotal();
  const ship = sub >= ZARELL.freeShipOver || sub === 0 ? 0 : 12;
  summary.innerHTML = `
    <div class="summary">
      <div class="summary-row"><span>Subtotal</span><span>${money(sub)}</span></div>
      <div class="summary-row"><span>Shipping</span><span>${ship === 0 ? "Free" : money(ship)}</span></div>
      ${ship ? `<div class="muted" style="font-size:.82rem">Free shipping over ${money(ZARELL.freeShipOver)}</div>` : ""}
      <div class="summary-row total"><span>Total</span><span>${money(sub + ship)}</span></div>
      <button class="btn btn--block" style="margin-top:16px" onclick="showToast('Checkout is opening soon — contact us to order')">Checkout</button>
      <a class="link-line" href="shop.html" style="display:inline-block;margin-top:16px">Continue shopping</a>
    </div>`;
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

/* ---------- Zarell Capsule (personal styling) ---------- */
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
function capsuleStyle() {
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
  const results = qs("#capResults");
  results.innerHTML = `
    <div class="cap-result reveal">
      <div class="section-head" style="margin:36px 0 20px"><span class="eyebrow">Styled for you</span><h2>Your Zarell Capsule</h2>
        <p class="muted">${capsule.length} pieces curated to complete your ${occ.toLowerCase()} look. Add the whole capsule, or shop each piece.</p></div>
      <div class="grid" id="capGrid"></div>
      <div class="center" style="margin-top:28px"><button class="btn" type="button" onclick="capAddAll('${capsule.map((p) => p.id).join(",")}')">Add capsule to bag</button>
        <a class="btn btn--ghost" href="capsule.html" style="margin-left:10px">Style again</a></div>
    </div>`;
  renderProducts("#capGrid", capsule);
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}
function capAddAll(ids) {
  const cart = getCart();
  ids.split(",").forEach((id) => {
    const p = findProduct(id); if (!p) return;
    const colour = (p.colours && p.colours[0] && p.colours[0].name) || "", size = (p.sizes && p.sizes[0]) || "";
    const key = lineKey(p.id, colour, size);
    const line = cart.find((i) => lineKey(i.id, i.colour, i.size) === key);
    if (line) line.qty += 1; else cart.push({ id: p.id, name: p.name, price: p.price, cat: p.cat, ph: p.ph, colour, size, qty: 1 });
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
    renderProducts("#newGrid", PRODUCTS.filter((p) => p.isNew).slice(0, 8));
    renderHeroArt();
    document.querySelectorAll(".cat2[data-art]").forEach((t) => { const p = findProduct(t.dataset.art); const a = t.querySelector(".cat2-art"); if (p && a) a.innerHTML = productMedia(p); });
    renderLooks("#looksGrid");
    renderBrands("#brandsGrid");
    renderProducts("#saleGrid", PRODUCTS.filter((p) => p.was).slice(0, 4));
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
      if (wanted) shopCat = wanted;
      filterShop(shopCat);
    }
  } else if (page === "product") { renderProductPage(); }
  else if (page === "cart") { renderCartPage(); }
  else if (page === "look") { renderLookPage(); }
  else if (page === "capsule") { initCapsule(); }
  else if (page === "wishlist") { renderWishlistPage(); }
});
