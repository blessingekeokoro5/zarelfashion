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
    const R = (text, handoff) => ({ text, handoff: !!handoff });
    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t) && t.length < 25)
      return R("Hello and welcome to Zarell! I can help you find a piece, or answer questions about shipping, returns and sizing. What are you shopping for today?");
    if (/track|where.*order|order status|my order|order number|delay|late|cancel|refund|damaged|faulty|wrong (item|size)|complain|charged|payment (failed|issue)|custom|alter|wholesale/.test(t))
      return R("Our Customer Care team will look after this for you personally.", true);
    if (/human|person|agent|someone|real|call|whatsapp|talk to|live chat|ticket/.test(t))
      return R("Of course, let me connect you with our team.", true);
    if (/import|overseas|where.*(from|made)|origin|authentic|genuine/.test(t))
      return R("Every Zarell piece comes from designers in Europe, the UK, the USA and Africa, brought to you directly and tracked all the way. [How we source](about.html#imported)");
    if (/ship|deliver|postage|how long|arrive/.test(t))
      return R(`We offer free express shipping on orders over $${freeOver} (otherwise $12). Every order is tracked, and we email you a delivery estimate as soon as it ships.`);
    if (/return|exchange|change my mind/.test(t))
      return R("You can return unworn pieces within 30 days. Our team will arrange it for you.", true);
    if (/size|sizing|fit|measure/.test(t))
      return R("Sizes are shown on each product page. Not sure between two? Tell our team your usual size and a stylist will help you choose.", true);
    if (/discount|code|promo|coupon|sale|offer/.test(t))
      return R("Sign up at the bottom of the page for 10% off your first order, and see what's reduced in our [Sale](shop.html?cat=Sale).");
    if (/pay|afterpay|zip|klarna|paypal|card/.test(t))
      return R("You can pay securely by card at checkout, processed by Stripe.");
    if (/account|sign ?in|log ?in|sign ?up|register/.test(t))
      return R("You can [sign in or create a free account](account.html) any time.");
    if (/what (should|to) wear|style me|outfit idea/.test(t))
      return R("Our Zarell Capsule puts a look together for your occasion. [Start styling](capsule.html), or browse ready-made looks in [Shop the Look](look.html).");
    const found = findProducts(q);
    if (found.length)
      return R("Here's what I found:\n" + found.map((p) => `• [${p.name}](product.html?id=${p.id}) · $${p.price}`).join("\n") + "\nWould you like help with sizing or colours?");
    return R("I'm not completely sure about that one, so I'd love our team to help you.", true);
  }

  async function ask(q) {
    if (aiOn) {
      try {
        const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history, catalog: catalogText() }) });
        if (r.ok) { const d = await r.json(); if (d.reply) return { text: d.reply, handoff: !!d.handoff }; }
        if (r.status !== 429) { aiOn = false; setSub(); }
      } catch (e) { aiOn = false; setSub(); }
    }
    return localReply(q);
  }

  /* ---- Tickets (Netlify Forms "care-ticket") ---- */
  function newTicketId() {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return `ZR-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  window.ZarellCare = {
    async raiseTicket(data) {
      const ticket = newTicketId();
      const fields = Object.assign({ "form-name": "care-ticket", ticket, page: location.pathname }, data);
      const whatsapp = waLink(`Hi Zarell Customer Care — ticket ${ticket}\nName: ${data.name || ""}\nEmail: ${data.email || ""}${data.order ? "\nOrder: " + data.order : ""}\n\n${data.message || ""}`);
      try {
        const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString() });
        return { ok: r.ok, ticket, whatsapp };
      } catch (e) { return { ok: false, ticket, whatsapp }; }
    }
  };

  /* ---- UI ---- */
  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const ICON_WA = '<svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.9-1.9-6 0-5.9 4.9-10.7 11-10.7s11 4.8 11 10.7-4.9 10.8-11 10.8zm6-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>';

  function setSub() { const s = document.getElementById("zcSub"); if (s) s.textContent = aiOn ? "AI assistant · replies instantly" : "Instant answers · our team is here too"; }

  /* ---- Hand-off: live chat or ticket ---- */
  function transcript() { return history.map((m) => (m.role === "user" ? "Customer: " : "Assistant: ") + m.content).join("\n"); }
  function liveChatLink() {
    const lastQ = [...history].reverse().find((m) => m.role === "user");
    return waLink("Hi Zarell Customer Care, I need some help." + (lastQ ? "\n\nMy question: " + lastQ.content : ""));
  }
  function handoffCard(lastQ) {
    const d = bubble("bot care", `<strong>How would you like our team to help?</strong>
      <div class="zc-care">
        <a class="zc-care-btn wa" href="${liveChatLink()}" target="_blank" rel="noopener">${ICON_WA}<span><b>Live chat now</b><small>WhatsApp · fastest reply</small></span></a>
        <button class="zc-care-btn tk" type="button"><span class="zc-tk-ic">✉</span><span><b>Raise a ticket</b><small>We'll reply by email</small></span></button>
      </div>`);
    d.querySelector(".tk").onclick = () => ticketForm(lastQ);
  }
  function ticketForm(lastQ) {
    const d = bubble("bot care", `<strong>Raise a Customer Care ticket</strong>
      <form class="zc-tf">
        <input name="name" placeholder="Your name" required autocomplete="name">
        <input name="email" type="email" placeholder="Email" required autocomplete="email">
        <input name="order" placeholder="Order number (if you have one)">
        <textarea name="message" rows="3" placeholder="How can we help?" required></textarea>
        <button class="btn btn--sm btn--block" type="submit">Submit ticket</button>
      </form>`);
    const f = d.querySelector("form");
    if (lastQ) f.message.value = lastQ;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Sending…";
      const r = await window.ZarellCare.raiseTicket({ name: f.name.value, email: f.email.value, order: f.order.value, topic: "Chat hand-off", message: f.message.value, transcript: transcript() });
      d.innerHTML = r.ok
        ? fmt(`**Ticket ${r.ticket} received.** Thank you, ${f.name.value.split(" ")[0] || "there"}! Our Customer Care team will reply to ${f.email.value} as soon as possible. Need it faster? Use live chat on WhatsApp.`)
        : fmt(`We couldn't send your ticket just now. Please send it to us on WhatsApp instead and quote **${r.ticket}**.`) + `<a class="zc-care-btn wa" style="margin-top:8px" href="${r.whatsapp}" target="_blank" rel="noopener">${ICON_WA}<span><b>Send on WhatsApp</b></span></a>`;
      const log = document.getElementById("zcLog"); log.scrollTop = log.scrollHeight;
    };
  }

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
    const res = await ask(text);
    typing.remove();
    bubble("bot", fmt(res.text));
    history.push({ role: "assistant", content: res.text }); save();
    if (res.handoff) handoffCard(text);
  }

  function build() {
    if (document.getElementById("zchat")) return;
    const w = document.createElement("div"); w.id = "zchat";
    w.innerHTML = `
      ${WA ? `<a class="zc-wa" href="${waLink("Hi Zarell, I have a question")}" target="_blank" rel="noopener" aria-label="Chat with Zarell on WhatsApp">${ICON_WA}<span class="zc-tip">WhatsApp us</span></a>` : ""}
      <button class="zc-fab" id="zcFab" aria-label="Open chat">${ICON_CHAT}</button>
      <div class="zc-panel" id="zcPanel" role="dialog" aria-label="Zarell Customer Care">
        <div class="zc-head">
          <div class="zc-av">Z</div>
          <div><strong>Zarell Customer Care</strong><span id="zcSub">AI assistant · replies instantly</span></div>
          <button class="zc-x" id="zcX" aria-label="Close chat">×</button>
        </div>
        <div class="zc-log" id="zcLog"></div>
        <div class="zc-chips" id="zcChips">
          <button>Shipping &amp; delivery</button><button>Where is my order?</button><button>Help with sizing</button><button>Wedding guest dresses</button><button>Braided wigs</button>
        </div>
        <form class="zc-form" id="zcForm"><input id="zcIn" placeholder="Ask about a piece, sizing, delivery…" autocomplete="off" maxlength="500"><button aria-label="Send">➤</button></form>
        <div class="zc-actions"><a class="zc-act wa" id="zcLive" href="#" target="_blank" rel="noopener">${ICON_WA}<span>Live chat</span></a><button class="zc-act" id="zcTicket" type="button">✉ <span>Raise a ticket</span></button></div>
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
    document.getElementById("zcLive").addEventListener("click", (e) => { e.currentTarget.href = liveChatLink(); });
    document.getElementById("zcTicket").addEventListener("click", () => { if (!panel.classList.contains("open")) open(); const c = document.getElementById("zcChips"); if (c) c.remove(); ticketForm(""); });
    window.zarellChat = open;
    window.zarellTicket = () => { open(); const c = document.getElementById("zcChips"); if (c) c.remove(); ticketForm(""); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
