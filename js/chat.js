/* ============================================================
   ZARELL — AI chat assistant + live chat + tickets
   Talks to /api/chat (Claude). If AI isn't switched on yet, it answers
   from the built-in replies below so shoppers always get a response.
   ============================================================ */
(function () {
  const LC = (typeof ZARELL !== "undefined" && ZARELL.liveChat) || {};
  const EMAIL = (typeof ZARELL !== "undefined" && ZARELL.email) || "";
  /* Is a Customer Care team member available for live chat right now? */
  function teamOnline() {
    if (!LC.tidioKey) return false;
    try {
      const parts = new Intl.DateTimeFormat("en-AU", { timeZone: LC.timeZone || "Australia/Adelaide", weekday: "short", hour: "numeric", hour12: false }).formatToParts(new Date());
      const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[parts.find((x) => x.type === "weekday").value];
      const hr = parseInt(parts.find((x) => x.type === "hour").value, 10) % 24;
      return (LC.days || [1, 2, 3, 4, 5]).includes(wd) && hr >= (LC.from ?? 9) && hr < (LC.to ?? 17);
    } catch (e) { return false; }
  }
  /* Load the live chat provider (Tidio) once a key is set; keep its own bubble hidden — our button opens it. */
  if (LC.tidioKey) {
    document.addEventListener("tidioChat-ready", () => { try { window.tidioChatApi.hide(); window.tidioChatApi.on("close", () => window.tidioChatApi.hide()); } catch (e) {} });
    const s = document.createElement("script"); s.src = "https://code.tidio.co/" + encodeURIComponent(LC.tidioKey) + ".js"; s.async = true; document.head.appendChild(s);
  }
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
    if (/human|person|agent|someone|real|call|talk to|live chat|ticket/.test(t))
      return R("Of course, let me connect you with our team.", true);
    if (/where.*(you|store|based|located)|australia|local|authentic|genuine/.test(t))
      return R("Zarell is an Australian-based fashion house. We hand-pick pieces from designers around the world and look after every order ourselves. [Our promise](about.html#our-promise)");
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
      const mail = EMAIL ? `mailto:${EMAIL}?subject=${encodeURIComponent("Customer Care ticket " + ticket)}&body=${encodeURIComponent(`Name: ${data.name || ""}\nEmail: ${data.email || ""}${data.order ? "\nOrder: " + data.order : ""}\n\n${data.message || ""}`)}` : "contact.html";
      try {
        const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString() });
        return { ok: r.ok, ticket, mail };
      } catch (e) { return { ok: false, ticket, mail }; }
    }
  };

  /* ---- UI ---- */
  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const ICON_LIVE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c.8-3.3 3.4-5.2 6.5-5.2s5.7 1.9 6.5 5.2"/></svg>';

  function setSub() { const s = document.getElementById("zcSub"); if (s) s.textContent = aiOn ? "AI assistant · replies instantly" : "Instant answers · our team is here too"; }

  /* ---- Hand-off: live chat or ticket ---- */
  function transcript() { return history.map((m) => (m.role === "user" ? "Customer: " : "Assistant: ") + m.content).join("\n"); }
  /* Live chat: hand over to a team member if one is online, otherwise raise a ticket. */
  function liveChat(lastQ) {
    if (lastQ === undefined) { const u = [...history].reverse().find((m) => m.role === "user"); lastQ = u ? u.content : ""; }
    if (teamOnline() && window.tidioChatApi) {
      bubble("bot", fmt("Connecting you to a member of our Customer Care team…"));
      try { if (lastQ) window.tidioChatApi.messageFromVisitor && window.tidioChatApi.messageFromVisitor(lastQ); window.tidioChatApi.show(); window.tidioChatApi.open(); return; } catch (e) {}
    }
    bubble("bot", fmt("No one from our Customer Care team is online right now. Leave your details below and we'll reply by email, usually within one business day."));
    ticketForm(lastQ);
  }
  function handoffCard(lastQ) {
    const d = bubble("bot care", `<strong>How would you like our team to help?</strong>
      <div class="zc-care">
        <button class="zc-care-btn lc" type="button">${ICON_LIVE}<span><b>Live chat</b><small>Talk to our team</small></span></button>
        <button class="zc-care-btn tk" type="button"><span class="zc-tk-ic">✉</span><span><b>Raise a ticket</b><small>We'll reply by email</small></span></button>
      </div>`);
    d.querySelector(".lc").onclick = () => liveChat(lastQ);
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
        ? fmt(`**Ticket ${r.ticket} received.** Thank you, ${f.name.value.split(" ")[0] || "there"}! Our Customer Care team will reply to ${f.email.value} as soon as possible.`)
        : fmt(`We couldn't send your ticket just now. Please email it to us instead and quote **${r.ticket}**.`) + `<a class="zc-care-btn tk" style="margin-top:8px" href="${esc(r.mail)}"><span class="zc-tk-ic">✉</span><span><b>Email our team</b></span></a>`;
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
        <div class="zc-actions"><button class="zc-act" id="zcLive" type="button">${ICON_LIVE}<span>Live chat</span></button><button class="zc-act" id="zcTicket" type="button">✉ <span>Raise a ticket</span></button></div>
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
    document.getElementById("zcLive").addEventListener("click", () => { if (!panel.classList.contains("open")) open(); const c = document.getElementById("zcChips"); if (c) c.remove(); liveChat(); });
    document.getElementById("zcTicket").addEventListener("click", () => { if (!panel.classList.contains("open")) open(); const c = document.getElementById("zcChips"); if (c) c.remove(); ticketForm(""); });
    window.zarellChat = open;
    window.zarellTicket = (msg) => { open(); const c = document.getElementById("zcChips"); if (c) c.remove(); ticketForm(typeof msg === "string" ? msg : ""); };
    window.zarellLiveChat = () => { open(); const c = document.getElementById("zcChips"); if (c) c.remove(); liveChat(); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
