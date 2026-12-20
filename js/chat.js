/* ============================================================
   ZARELL — AI chat assistant + WhatsApp
   Talks to /api/chat (Claude). If AI isn't switched on yet, it answers
   from the built-in replies below so shoppers always get a response.
   ============================================================ */
(function () {
  const WA = (typeof ZARELL !== "undefined" && ZARELL.whatsapp) || "";
  const waLink = (text) => `https://wa.me/${WA}${text ? "?text=" + encodeURIComponent(text) : ""}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((product\.html\?id=[a-z0-9]+|shop\.html[^)\s]*|contact\.html|look\.html|capsule\.html)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
  let history = [];
  let aiOn = true;
  const KEY = "zarell_chat";
  try { history = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-20))); } catch (e) {} };

  function catalogText() {
    if (typeof PRODUCTS === "undefined") return "";
    return PRODUCTS.map((p) => `${p.id} | ${p.name} | ${p.cat}${p.type ? "/" + p.type : ""}${p.style ? " | style: " + p.style : ""}${p.length ? " " + p.length : ""}${p.occasion ? " | occasions: " + p.occasion.join(", ") : ""} | ${p.brand || ""} | $${p.price}${p.was ? " (was $" + p.was + ")" : ""}${p.isNew ? " | new" : ""} | colours: ${(p.colours || []).map((c) => c.name).join(", ")}${p.sizes ? " | sizes: " + p.sizes.join(", ") : ""}`).join("\n");
  }

  /* ---- Built-in instant answers (fallback) ---- */
  function findProducts(q) {
    if (typeof PRODUCTS === "undefined") return [];
    const words = q.toLowerCase().replace(/[^a-z0-9 &]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^(the|and|for|you|have|any|show|want|need|looking|some|with|what|your|are|can|get|buy|shop|me)$/.test(w));
    if (!words.length) return [];
    const score = (p) => {
      const hay = `${p.name} ${p.cat} ${p.type || ""} ${p.style || ""} ${(p.occasion || []).join(" ")} ${p.brand || ""} ${(p.colours || []).map((c) => c.name).join(" ")}`.toLowerCase();
      return words.reduce((n, w) => n + (hay.indexOf(w.replace(/s$/, "")) >= 0 ? 1 : 0), 0);
    };
    return PRODUCTS.map((p) => [score(p), p]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  }
  function localReply(q) {
    const t = q.toLowerCase();
    const freeOver = (typeof ZARELL !== "undefined" && ZARELL.freeShipOver) || 250;
    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t) && t.length < 25)
      return "Hello and welcome to Zarell! I can help you find a piece, or answer questions about shipping, returns and sizing. What are you shopping for today?";
    if (/track|where.*order|order status|my order|delay|late|refund status/.test(t))
      return "For anything about an existing order, our team can help fastest on WhatsApp. Tap **Chat on WhatsApp** below and include your order number.";
    if (/import|overseas|where.*(from|made)|origin|authentic|genuine/.test(t))
      return "Every Zarell piece is imported. We source from designers and ateliers in Europe, the UK, the USA and Africa, and bring each order to you directly, tracked all the way. [How we source](about.html#imported)";
    if (/ship|deliver|postage|how long|arrive/.test(t))
      return `We offer free express shipping on orders over $${freeOver}. Every order is tracked, and we email you a delivery estimate as soon as your order ships. For a specific date, message us on WhatsApp.`;
    if (/return|exchange|refund|change my mind/.test(t))
      return "You can return unworn pieces within 30 days. Message us on WhatsApp or through the [contact page](contact.html) and we'll arrange it.";
    if (/size|sizing|fit|measure/.test(t))
      return "Sizes are shown on each product page. Not sure between two? Send us your usual size on WhatsApp and a stylist will help you choose.";
    if (/discount|code|promo|coupon|sale|offer/.test(t))
      return "Sign up to The List at the bottom of the page for 10% off your first order, and see what's reduced in our [Sale](shop.html?cat=Sale).";
    if (/pay|afterpay|zip|klarna|paypal|card/.test(t))
      return "You can pay securely by card at checkout (processed by Stripe). Prefer to order with a person? Message our team on WhatsApp.";
    if (/what (should|to) wear|style me|outfit idea/.test(t))
      return "Our Zarell Capsule puts a look together for your occasion. [Start styling](capsule.html), or browse our ready-made looks in [Shop the Look](look.html).";
    if (/human|person|agent|someone|call|whatsapp|talk/.test(t))
      return "Of course. Our team replies fastest on WhatsApp. Tap **Chat on WhatsApp** below.";
    const found = findProducts(q);
    if (found.length)
      return "Here's what I found:\n" + found.map((p) => `• [${p.name}](product.html?id=${p.id}) · $${p.price}`).join("\n") + "\nWould you like help with sizing or colours?";
    return "I'm not sure about that one, but our team can help straight away on WhatsApp. You can also browse [Dresses](shop.html?cat=Dresses), [Wedding](shop.html?cat=Wedding), [Bubu Gowns](shop.html?cat=Bubu%20Gowns), [Women](shop.html?cat=Women), [Men](shop.html?cat=Men), [Bags](shop.html?cat=Bags), [Slides](shop.html?cat=Slides), [Shoes](shop.html?cat=Shoes), [Sunglasses](shop.html?cat=Sunglasses), [Jewellery](shop.html?cat=Jewellery) or [Hair & Wigs](shop.html?cat=Hair%20%26%20Wigs).";
  }

  async function ask(q) {
    if (aiOn) {
      try {
        const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history, catalog: catalogText() }) });
        if (r.ok) { const d = await r.json(); if (d.reply) return d.reply; }
        if (r.status !== 429) { aiOn = false; setSub(); }
      } catch (e) { aiOn = false; setSub(); }
    }
    return localReply(q);
  }

  /* ---- UI ---- */
  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const ICON_WA = '<svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.9-1.9-6 0-5.9 4.9-10.7 11-10.7s11 4.8 11 10.7-4.9 10.8-11 10.8zm6-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

  function setSub() { const s = document.getElementById("zcSub"); if (s) s.textContent = aiOn ? "AI assistant · replies instantly" : "Instant answers · or chat with our team"; }

  function bubble(role, html) {
    const log = document.getElementById("zcLog");
    const d = document.createElement("div"); d.className = "zc-msg " + role; d.innerHTML = html;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }

  async function send(text) {
    text = (text || "").trim(); if (!text) return;
    const chips = document.getElementById("zcChips"); if (chips) chips.remove();
    bubble("user", esc(text));
    history.push({ role: "user", content: text });
    const typing = bubble("bot typing", "<span></span><span></span><span></span>");
    const reply = await ask(text);
    typing.remove();
    bubble("bot", fmt(reply));
    history.push({ role: "assistant", content: reply }); save();
  }

  function build() {
    if (document.getElementById("zchat")) return;
    const w = document.createElement("div"); w.id = "zchat";
    w.innerHTML = `
      ${WA ? `<a class="zc-wa" href="${waLink("Hi Zarell, I have a question")}" target="_blank" rel="noopener" aria-label="Chat with Zarell on WhatsApp">${ICON_WA}<span class="zc-tip">WhatsApp us</span></a>` : ""}
      <button class="zc-fab" id="zcFab" aria-label="Open chat">${ICON_CHAT}</button>
      <div class="zc-panel" id="zcPanel" role="dialog" aria-label="Zarell chat">
        <div class="zc-head">
          <div class="zc-av">Z</div>
          <div><strong>Zarell Assistant</strong><span id="zcSub">AI assistant · replies instantly</span></div>
          <button class="zc-x" id="zcX" aria-label="Close chat">×</button>
        </div>
        <div class="zc-log" id="zcLog"></div>
        <div class="zc-chips" id="zcChips">
          <button>Shipping &amp; delivery</button><button>Returns</button><button>Help with sizing</button><button>Wedding guest dresses</button><button>Braided wigs</button>
        </div>
        <form class="zc-form" id="zcForm"><input id="zcIn" placeholder="Ask about a piece, sizing, delivery…" autocomplete="off" maxlength="500"><button aria-label="Send">➤</button></form>
        ${WA ? `<a class="zc-wa-line" href="${waLink("Hi Zarell, I'd like some help")}" target="_blank" rel="noopener">${ICON_WA}<span>Chat on WhatsApp for a faster response</span></a>` : ""}
      </div>`;
    document.body.appendChild(w);
    const panel = document.getElementById("zcPanel");
    const open = () => {
      panel.classList.add("open"); w.classList.add("is-open");
      const log = document.getElementById("zcLog");
      if (!log.children.length) {
        if (history.length) {
          const c = document.getElementById("zcChips"); if (c) c.remove();
          history.forEach((m) => bubble(m.role === "user" ? "user" : "bot", m.role === "user" ? esc(m.content) : fmt(m.content)));
        } else bubble("bot", fmt("Welcome to Zarell ✦ Discover pieces from designers around the world. What are you shopping for today?"));
      }
      setTimeout(() => document.getElementById("zcIn").focus(), 100);
    };
    const close = () => { panel.classList.remove("open"); w.classList.remove("is-open"); };
    document.getElementById("zcFab").addEventListener("click", () => (panel.classList.contains("open") ? close() : open()));
    document.getElementById("zcX").addEventListener("click", close);
    document.getElementById("zcForm").addEventListener("submit", (e) => { e.preventDefault(); const i = document.getElementById("zcIn"); const v = i.value; i.value = ""; send(v); });
    document.querySelectorAll("#zcChips button").forEach((b) => b.addEventListener("click", () => send(b.textContent)));
    window.zarellChat = open;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
