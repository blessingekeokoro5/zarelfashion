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

/* ---------- Toast ---------- */
let toastT;
function showToast(msg) {
  let t = qs("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- Header / footer ---------- */
function buildHeader() {
  const cats = CATEGORIES.map((c) => `<li><a class="${c === "Sale" ? "sale" : ""}" href="shop.html?cat=${encodeURIComponent(c)}">${c}</a></li>`).join("");
  return `
    <div class="announce" id="announce">${ANNOUNCEMENTS[0]}</div>
    <header class="site-header"><div class="container nav">
      <button class="nav-toggle" id="navToggle" aria-label="Menu">&#9776;</button>
      <a class="brand" href="index.html">${ZARELL.name}</a>
      <ul class="nav-links" id="navLinks">
        ${cats}
        <li><a href="look.html">Shop the Look</a></li>
        <li><a class="sale" href="shop.html?cat=Sale">Sale</a></li>
        <li><a href="about.html">About</a></li>
        <li><a href="contact.html">Contact</a></li>
      </ul>
      <div class="nav-icons">
        <a href="cart.html" aria-label="Bag">Bag<span class="cart-count" id="cartCount" style="display:none">0</span></a>
      </div>
    </div></header>`;
}
function buildFooter() {
  const y = new Date().getFullYear();
  const s = ZARELL.socials || {};
  return `
    <footer class="site-footer"><div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="index.html">${ZARELL.name}</a>
          <p>${ZARELL.blurb}</p>
          <div class="socials">
            <a href="${s.instagram || "#"}" target="_blank" rel="noopener">Instagram</a>
            <a href="${s.tiktok || "#"}" target="_blank" rel="noopener">TikTok</a>
            <a href="${s.facebook || "#"}" target="_blank" rel="noopener">Facebook</a>
          </div>
        </div>
        <div><h4>Shop</h4>${CATEGORIES.map((c) => `<a href="shop.html?cat=${encodeURIComponent(c)}">${c}</a>`).join("")}</div>
        <div><h4>Help</h4><a href="contact.html">Contact</a><a href="shop.html">Shipping</a><a href="shop.html">Returns</a><a href="shop.html">Size guide</a></div>
        <div><h4>Company</h4><a href="about.html">About</a><a href="contact.html">Careers</a><a href="contact.html">Stockists</a></div>
      </div>
      <div class="footer-bottom">
        <span>© ${y} ${ZARELL.name}. All rights reserved.</span>
        <span>${ZARELL.location} · Free shipping over ${money(ZARELL.freeShipOver)}</span>
      </div>
    </div></footer>`;
}
function injectChrome() {
  const h = qs("#site-header"); if (h) h.innerHTML = buildHeader();
  const f = qs("#site-footer"); if (f) f.innerHTML = buildFooter();
  updateCartCount();
  // mobile nav
  const t = qs("#navToggle"), links = qs("#navLinks");
  if (t && links) t.addEventListener("click", () => links.classList.toggle("open"));
  // announcement rotation
  const a = qs("#announce");
  if (a && typeof ANNOUNCEMENTS !== "undefined" && ANNOUNCEMENTS.length > 1) {
    let i = 0; setInterval(() => { i = (i + 1) % ANNOUNCEMENTS.length; a.style.opacity = 0; setTimeout(() => { a.textContent = ANNOUNCEMENTS[i]; a.style.opacity = 1; }, 300); }, 4000);
    a.style.transition = "opacity .3s ease";
  }
}

/* ---------- Product card + grid ---------- */
function productCard(p) {
  const onSale = p.was && p.was > p.price;
  const badge = p.isNew ? '<span class="badge">New In</span>' : (onSale ? '<span class="badge sale">Sale</span>' : "");
  const save = onSale ? `<span class="save">-${Math.round((1 - p.price / p.was) * 100)}%</span>` : "";
  const sw = (p.colours || []).slice(0, 5).map((c) => `<span class="swatch" style="background:${c.hex}"></span>`).join("");
  const price = onSale ? `<span class="now">${money(p.price)}</span> <s>${money(p.was)}</s>` : money(p.price);
  return `<a class="card reveal" href="product.html?id=${p.id}">
    <div class="card-media">${badge}${save}<div class="ph ${p.ph}">${p.name}</div></div>
    <div class="card-body">
      <div class="card-cat">${p.cat}</div>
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
  return all.filter((p) => p.cat === cat);
}
function renderShopPills() {
  const el = qs("#shopPills"); if (!el) return;
  const cats = ["All", "New In"].concat(CATEGORIES).concat(["Sale"]);
  el.innerHTML = cats.map((c) => `<button class="pill ${c === shopCat ? "active" : ""} ${c === "Sale" ? "sale" : ""}" onclick="filterShop('${c.replace(/'/g, "\\'")}')">${c}</button>`).join("");
}

/* Shop the Look (grid of looks) */
function renderLooks(sel) {
  const el = qs(sel); if (!el || typeof LOOKS === "undefined") return;
  el.innerHTML = LOOKS.map((l) => `
    <a class="look-card reveal" href="look.html?id=${l.id}">
      <div class="ph ${l.ph}"></div>
      <div class="look-info"><h3>${l.title}</h3><span class="look-cta">Shop the look →</span></div>
    </a>`).join("");
  initReveal();
}

/* Shop the Brand (brand tiles) */
function renderBrands(sel) {
  const el = qs(sel); if (!el || typeof BRANDS === "undefined") return;
  el.innerHTML = BRANDS.map((b) => `
    <a class="brand-tile reveal ${b.ph}" href="shop.html?brand=${encodeURIComponent(b.name)}">
      <div><h3>${b.name}</h3><span>${b.tag}</span></div>
    </a>`).join("");
  initReveal();
}
function renderBrandView(brand) {
  const pills = qs("#shopPills");
  if (pills) pills.innerHTML = `<a class="pill" href="shop.html">← All designers</a><span class="pill active">${brand}</span>`;
  const list = PRODUCTS.filter((p) => p.brand === brand);
  renderProducts("#shopGrid", list);
  const c = qs("#shopCount"); if (c) c.textContent = `${list.length} ${list.length === 1 ? "item" : "items"} by ${brand}`;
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
        <div class="media"><div class="ph ${l.ph}" style="font-size:1.6rem">${l.title}</div></div>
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
  let list = filterList(cat);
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
      <div class="pdp-media"><div class="ph ${p.ph}" style="font-size:1.6rem">${p.name}</div></div>
      <div>
        <div class="cat">${p.cat}</div>
        <h1>${p.name}</h1>
        <div class="price">${price}</div>
        <p style="margin-top:10px">${p.desc || ""}</p>
        ${colours ? `<div class="opt-label">Colour: <strong id="pdpColour">${pdpColour}</strong></div><div class="opt-row">${colours}</div>` : ""}
        ${sizes ? `<div class="opt-label">Size</div><div class="opt-row">${sizes}</div>` : ""}
        <div class="pdp-buy">
          <div class="qty"><button onclick="pdpChangeQty(-1)">−</button><span id="pdpQty">1</span><button onclick="pdpChangeQty(1)">+</button></div>
          <button class="btn" onclick="addToCart('${p.id}', pdpQty, pdpColour, pdpSize)">Add to bag</button>
        </div>
        <div class="pdp-meta">
          <span>✦ Free shipping over ${money(ZARELL.freeShipOver)}</span>
          <span>↺ 30-day easy returns</span>
          <span>● In stock, ships in 1–2 business days</span>
        </div>
      </div>
    </div>`;
  // related
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  if (related.length) { qs("#relatedSection").style.display = "block"; renderProducts("#relatedGrid", related); }
}
function pdpSetColour(name, btn) { pdpColour = name; const l = qs("#pdpColour"); if (l) l.textContent = name; document.querySelectorAll(".opt-sw").forEach((s) => s.classList.remove("active")); btn.classList.add("active"); }
function pdpSetSize(s, btn) { pdpSize = s; document.querySelectorAll(".opt-row .opt").forEach((b) => b.classList.remove("active")); btn.classList.add("active"); }
function pdpChangeQty(d) { pdpQty = Math.max(1, pdpQty + d); qs("#pdpQty").textContent = pdpQty; }

/* ---------- Page: Cart ---------- */
function renderCartPage() {
  const cart = getCart();
  const items = qs("#cartItems"), summary = qs("#cartSummary");
  if (!cart.length) {
    items.innerHTML = `<div class="empty"><div class="em">🛍</div><h2>Your bag is empty</h2><p class="muted">Discover pieces made to last.</p><a class="btn" href="shop.html" style="margin-top:18px">Shop new in</a></div>`;
    summary.innerHTML = ""; return;
  }
  items.innerHTML = cart.map((i) => {
    const key = lineKey(i.id, i.colour, i.size);
    const opts = [i.colour, i.size].filter(Boolean).join(" · ");
    return `<div class="cart-line">
      <div class="thumb"><div class="ph ${i.ph}" style="font-size:.7rem">${i.name}</div></div>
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
      <button class="btn btn--block" style="margin-top:16px" onclick="showToast('Checkout is a demo — connect Stripe to go live')">Checkout</button>
      <a class="link-line" href="shop.html" style="display:inline-block;margin-top:16px">Continue shopping</a>
    </div>`;
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  injectChrome();
  initReveal();
  wireForms();
  const page = document.body.dataset.page;
  if (page === "index") {
    renderProducts("#newGrid", PRODUCTS.filter((p) => p.isNew).slice(0, 4));
    renderLooks("#looksGrid");
    renderBrands("#brandsGrid");
    renderProducts("#saleGrid", PRODUCTS.filter((p) => p.was).slice(0, 4));
  } else if (page === "shop") {
    const params = new URLSearchParams(location.search);
    const brand = params.get("brand");
    if (brand) { renderBrandView(brand); }
    else {
      const wanted = params.get("cat");
      const allowed = ["All", "New In", "Sale"].concat(CATEGORIES);
      if (wanted && allowed.includes(wanted)) shopCat = wanted;
      filterShop(shopCat);
    }
  } else if (page === "product") { renderProductPage(); }
  else if (page === "cart") { renderCartPage(); }
  else if (page === "look") { renderLookPage(); }
});
