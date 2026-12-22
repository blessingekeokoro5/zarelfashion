/* ============================================================
   ZAREL — AI chat assistant + live chat + tickets
   Talks to /api/chat (Claude). If AI isn't switched on yet, it answers
   from the built-in replies below so shoppers always get a response.
   ============================================================ */
(function () {
  const EMAIL = (typeof ZAREL !== "undefined" && ZAREL.email) || "";
  /* Live chat with the Customer Care team (our own /api/live). The team is "online"
     while someone has the Customer Care desk (care-desk.html) open and set to Available. */
  async function teamOnline() {
    try { const r = await fetch("/api/live?action=status", { cache: "no-store" }); if (!r.ok) return false; return !!(await r.json()).online; }
    catch (e) { return false; }
  }
  const LIVE_KEY = "zarell_live_v2";
  let live = null; try { live = JSON.parse(sessionStorage.getItem(LIVE_KEY) || "null"); } catch (e) {}
  const saveLive = () => { try { live ? sessionStorage.setItem(LIVE_KEY, JSON.stringify(live)) : sessionStorage.removeItem(LIVE_KEY); } catch (e) {} };
  let livePoll = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (s) => esc(s)
    .replace(/\[([^\]]+)\]\((product\.html\?id=[a-z0-9]+|shop\.html[^)\s]*|contact\.html|customer-care\.html|look\.html|capsule\.html|track\.html|about\.html|account\.html|hair-journal\.html|hair-wig-care\.html|services\.html|bulk-orders\.html|gift-cards\.html|custom-order\.html|hair-booking\.html|gift-packaging\.html|community\.html|work-with-us\.html)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
  let history = [];
  let aiOn = true;
  const KEY = "zarell_chat_v2";   /* new key so chats saved by older versions are not reused */
  try { history = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-20))); } catch (e) {} };

  function catalogText() {
    if (typeof PRODUCTS === "undefined") return "";
    return PRODUCTS.map((p) => `${p.id} | ${p.name} | ${p.cat}${p.type ? "/" + p.type : ""}${p.style ? " | style: " + p.style : ""}${p.length ? " " + p.length : ""}${p.occasion ? " | occasions: " + p.occasion.join(", ") : ""} | ${p.brand || ""} | ${p.prices ? "from " : ""}$${p.price}${p.was ? " (was $" + p.was + ")" : ""}${p.isNew ? " | new" : ""} | colours: ${(p.colours || []).map((c) => c.name).join(", ")}${p.sizes ? " | sizes: " + p.sizes.join(", ") : ""}`).join("\n");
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
    const freeOver = (typeof ZAREL !== "undefined" && ZAREL.freeShipOver) || 2500;
    const R = (text, handoff) => ({ text, handoff: !!handoff });
    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t) && t.length < 25)
      return R("Hello and welcome to Zarel! I can help you find a piece, or answer questions about shipping, returns and sizing. What are you shopping for today?");
    if (/urgent|asap|emergency|right away|immediately/.test(t))
      return R("For urgent enquiries, please raise a ticket and our team will get back to you shortly.", true);
    if (/(book|appointment|stylist|braider).*(hair|braid|wig)|(hair|braid|wig).*(book|appointment|stylist)|hair ?stylist/.test(t))
      return R("You can [book our hair stylist](hair-booking.html) in Adelaide or Brisbane. A 20% deposit of the booking fee secures your appointment and comes off your total once it's done. Prices and our hairstyle catalogue are coming soon.");
    if (/made.to.order|custom.?(made|dress|piece|outfit|gown)|tailor|asoebi.*(make|sew|made)|sew/.test(t) && !/my order|cancel|refund/.test(t))
      return R("Start your piece on our [Made to order page](custom-order.html). Please order at least 4 weeks ahead. You can send your own measurements, or in Adelaide book a tailor to come to you for $80 AUD.");
    if (/gift ?(wrap|pack|box|bag)|packaging/.test(t) && !/return/.test(t))
      return R("We offer [gift packaging](gift-packaging.html) on any piece from any collection. Send a request and we'll reply with the options and any cost.");
    if (/get gifted|newsletter|subscribe/.test(t))
      return R("Subscribe to join [Engage. Get Noticed. Get Gifted.](community.html), our free newsletter program.");
    if (/work (with|for) (you|us)|partner|vendor|supplier|vacanc|career|job|hiring|i('| a)?m a (tailor|hair ?stylist|braider)/.test(t))
      return R("Hair stylists, tailors and vendors can apply on our [Work with us](work-with-us.html) page with a CV or catalogue and their prices.");
    if (/human hair|non.?braided|not braided|unbraided/.test(t))
      return R("We recommend braided wigs and non-braided wigs such as human hair. [Non-braided human hair wigs](shop.html?cat=Hair+%26+Wigs&type=Non-Braided+Human+Hair+Wigs) are coming soon, so please raise a ticket and our team will help you.", true);
    if (/(recommend|which|what|best).*wig/.test(t))
      return R("We recommend braided wigs and non-braided wigs such as human hair. Browse our [braided styles](shop.html?cat=Hair+%26+Wigs), or raise a ticket to ask about human hair.");
    if (/track|where.*order|order status/.test(t) && !/cancel|refund|damaged|wrong/.test(t))
      return R("You can check your order any time on our [Track Order page](track.html) with your order number (it starts with ZFH-11020) and email. Need more help? Our team is here.", true);
    if (/bulk|wholesale/.test(t)) return R("You can enquire about bulk orders in our categories on the [Bulk Orders page](bulk-orders.html).");
    if (/my order|order number|delay|late|cancel|refund|damaged|faulty|wrong (item|size)|complain|charged|payment (failed|issue)|custom|alter/.test(t))
      return R("Our Customer Care team will look after this for you personally.", true);
    if (/human|person|agent|someone|real|call|talk to|live chat|ticket/.test(t))
      return R("Of course, let me connect you with our team.", true);
    if (/where.*(you|store|based|located)|australia|local|authentic|genuine/.test(t))
      return R("Zarel is an Australian-based fashion house. We hand-pick pieces from designers around the world and look after every order ourselves. [About Zarel](about.html)");
    if (/ship|deliver|postage|how long|arrive/.test(t))
      return R(`We ship with Australia Post within Australia: free express shipping on orders over $${freeOver.toLocaleString("en-AU")}, otherwise $12. Outside Australia we ship with DHL, so please ask our team for a quote before ordering. You will be notified by email how your parcel will be delivered.`);
    if (/return|exchange|change my mind/.test(t))
      return R("You can return unworn pieces in original, untampered packaging within 30 days for an exchange or store credit (issued as a gift card). Return postage is paid by the customer. Faulty items are covered by Australian Consumer Law. Our team will arrange it for you.", true);
    if (/(wig|braid|hair|lace|frontal)/.test(t) && /(care|wash|clean|store|storage|install|tutorial|how (do|to)|dry|detangle|maintain|blog|tips)/.test(t))
      return R("Our [Wig Care Guide](hair-wig-care.html) covers washing, drying and storage, and the [Hair & Wigs Journal](hair-journal.html) has step-by-step tutorials.");
    if (/size|sizing|fit|measure/.test(t))
      return R("Sizes are shown on each product page. Not sure between two? Tell our team your usual size and a stylist will help you choose.", true);
    if (/discount|code|promo|coupon|sale|offer/.test(t))
      return R("Zarel members get 10% off their first order. [Join free](account.html), then sign in before you check out and the 10% comes off automatically. See what's reduced in our [Sale](shop.html?cat=Sale).");
    if (/paypal|afterpay/.test(t))
      return R("We don't take PayPal or Afterpay. You can pay by Visa, Mastercard or Amex, Apple Pay or Google Pay, or spread the cost with Zip or Klarna. WeChat Pay is available too, all through Stripe's secure checkout.");
    if (/pay|zip|klarna|card|wechat/.test(t))
      return R("You can pay by Visa, Mastercard or Amex, Apple Pay or Google Pay, or spread the cost with Zip or Klarna. WeChat Pay is available too. All payments go through Stripe's secure checkout.");
    if (/account|sign ?in|log ?in|sign ?up|register/.test(t))
      return R("You can [sign in or create a free account](account.html) any time.");
    if (/what (should|to) wear|style me|outfit idea/.test(t))
      return R("Our Zarel Capsule puts a look together for your occasion. [Start styling](capsule.html), or browse ready-made looks in [Shop the Look](look.html).");
    const found = findProducts(q);
    if (found.length)
      return R("Here's what I found:\n" + found.map((p) => `• [${p.name}](product.html?id=${p.id}) · $${p.price}`).join("\n") + "\nWould you like help with sizing or colours?");
    return R("I'm not completely sure about that one, so I'd love our team to help you.", true);
  }

  async function ask(q) {
    if (aiOn) {
      try {
        const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history, catalog: catalogText() }) });
        if (r.ok) { const d = await r.json(); if (d.reply) return { text: d.reply.replace(/(?:\+?61|0)[\s-]?4(?:[\s-]?\d){8}/g, "").trim(), handoff: !!d.handoff }; }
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
  window.ZarelCare = {
    async raiseTicket(data) {
      const payload = Object.assign({ page: location.pathname }, data);
      let ticket = newTicketId();
      try {
        const r = await fetch("/api/ticket", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const j = await r.json().catch(() => ({}));
        if (j.ticket) ticket = j.ticket;
        if (r.ok && j.ok) return { ok: true, ticket, mail: "" };
      } catch (e) {}
      // Fallback: Netlify Forms (if form detection is on)
      try {
        const r2 = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(Object.assign({ "form-name": "care-ticket", ticket }, payload)).toString() });
        if (r2.ok) return { ok: true, ticket, mail: "" };
      } catch (e) {}
      const mail = EMAIL ? `mailto:${EMAIL}?subject=${encodeURIComponent("Customer Care ticket " + ticket)}&body=${encodeURIComponent(`Name: ${data.name || ""}\nEmail: ${data.email || ""}${data.order ? "\nOrder: " + data.order : ""}\n\n${data.message || ""}`)}` : "customer-care.html";
      return { ok: false, ticket, mail };
    }
  };

  /* ---- UI ---- */
  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const ICON_LIVE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c.8-3.3 3.4-5.2 6.5-5.2s5.7 1.9 6.5 5.2"/></svg>';

  function setSub() { const s = document.getElementById("zcSub"); if (s) s.textContent = aiOn ? "AI assistant · replies instantly" : "Instant answers · our team is here too"; }

  /* ---- Hand-off: live chat or ticket ---- */
  function transcript() { return history.map((m) => (m.role === "user" ? "Customer: " : "Assistant: ") + m.content).join("\n"); }
  /* Live chat: connect to a team member if one is online, otherwise raise a ticket. */
  async function liveChat(lastQ) {
    if (live) { setLiveUI(true); return; }
    const checking = bubble("bot typing", "<span></span><span></span><span></span>");
    const on = await teamOnline();
    checking.remove();
    if (!on) {
      bubble("bot", fmt("**Live chat:** no one from our team is online right now. Faster replies are Monday to Friday, 9–5. Leave your details below and we'll reply by email, usually within one business day.")).dataset.temp = "1";
      return ticketForm(lastQ);
    }
    const d = bubble("bot care", `<strong>Chat with our Customer Care team</strong><p class="zc-note">A team member is online now.</p>
      <form class="zc-tf">
        <input name="name" placeholder="Your name" required autocomplete="name">
        <input name="email" type="email" placeholder="Email (in case we get disconnected)" required autocomplete="email">
        <button class="btn btn--sm btn--block" type="submit">Start live chat</button>
      </form>`);
    const f = d.querySelector("form");
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Connecting…";
      try {
        const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "start", name: f.name.value, email: f.email.value, message: lastQ || "", transcript: transcript(), page: location.pathname }) });
        const j = await r.json();
        if (!r.ok || !j.id) throw new Error(j.error || "start_failed");
        live = { id: j.id, token: j.token, name: f.name.value.trim().split(" ")[0], since: "", asked: !!lastQ, mine: j.key ? { [j.key]: 1 } : {} }; saveLive();
        d.remove();
        setLiveUI(true);
        showSteps();
        pollLive();
      } catch (err) {
        btn.disabled = false; btn.textContent = "Start live chat";
        d.insertAdjacentHTML("beforeend", `<p class="zc-note">We couldn't connect you just now. Please raise a ticket instead.</p>`);
      }
    };
  }
  /* Waiting status: three steps shown one after the other until a team member opens the chat */
  let stepsEl = null;
  function showSteps(instant) {
    stepsEl = bubble("bot zc-steps", `<ol>
      <li><i></i><span>Thanks for getting in touch${live.name ? ", " + esc(live.name) : ""}.</span></li>
      <li class="wait"><i></i><span>We're getting you connected shortly.</span></li>
      <li><i></i><span>${live.asked ? "In the meantime, is there anything you'd like to add?" : "In the meantime, what's your request?"}</span></li></ol>`);
    stepsEl.setAttribute("role", "status");
    const el = stepsEl;
    el.querySelectorAll("li").forEach((li, n) => {
      if (instant) return li.classList.add("on");
      setTimeout(() => { li.classList.add("on"); const log = document.getElementById("zcLog"); if (log) log.scrollTop = log.scrollHeight; }, 200 + n * 1400);
    });
  }
  function connected() {
    live.joined = true; saveLive();
    if (stepsEl) { const li = stepsEl.querySelector(".wait"); if (li) { li.classList.remove("wait"); li.querySelector("span").textContent = "You're connected."; } }
    bubble("sys", "You're now chatting with our Customer Care team.");
  }
  /* Header status during a live chat: connecting → online, or away if the team steps out */
  function liveStatus(online) {
    const w = document.getElementById("zchat"), sub = document.getElementById("zcSub"); if (!w || !sub || !live) return;
    const st = online === false ? "away" : live.joined && online ? "online" : "connecting";
    w.dataset.live = st;
    const label = { online: "Online", away: "Away · we'll email you", connecting: "Connecting you…" }[st];
    if (sub.textContent !== label) sub.textContent = label;
  }
  function setLiveUI(on) {
    const w = document.getElementById("zchat"); if (!w) return;
    w.classList.toggle("is-live", on);
    const sub = document.getElementById("zcSub");
    if (on) liveStatus(live.online); else delete w.dataset.live;
    if (sub && !on) sub.textContent = (aiOn ? "AI assistant · replies instantly" : "Instant answers · our team is here too");
    const inp = document.getElementById("zcIn"); if (inp) inp.placeholder = on ? "Message our team…" : "Ask about a piece, sizing, delivery…";
    const end = document.getElementById("zcEnd"); if (end) end.hidden = !on;
    clearTimeout(livePoll);
    if (on) livePoll = setTimeout(pollLive, 300);
  }
  let pollBusy = false;
  async function pollLive() {
    clearTimeout(livePoll);
    if (!live) return;
    if (!pollBusy) {
      pollBusy = true;
      try {
        const r = await fetch(`/api/live?action=poll&id=${encodeURIComponent(live.id)}&token=${encodeURIComponent(live.token)}&since=${encodeURIComponent(live.since || "")}`, { cache: "no-store" });
        if (r.status === 404) { endLive(true); return; }
        const j = await r.json();
        if (j.joined && !live.joined) connected();
        live.online = !!j.online; liveStatus(live.online);
        const panelOpen = document.getElementById("zcPanel") && document.getElementById("zcPanel").classList.contains("open");
        (j.messages || []).forEach((m) => {
          live.since = m.key;
          if (m.wait) return;
          if (m.from === "customer" && live.mine && live.mine[m.key]) return;
          if (m.from === "customer" && live.shown && live.shown[m.key]) return;
          live.shown = live.shown || {}; live.shown[m.key] = 1;
          const img = m.image ? `<a href="${liveImg(m.image)}" target="_blank" rel="noopener"><img class="zc-photo" src="${liveImg(m.image)}" alt="Photo"></a>` : "";
          if (m.from === "agent") { hideTyping(); bubble("agent", `<span class="zc-who">Zarel team</span>` + img + (m.text ? fmt(m.text) : "")); if (!panelOpen) unread(1); }
          else if (m.from === "system") bubble("sys", esc(m.text));
          else bubble("user", img + (m.text ? esc(m.text) : ""));
        });
        saveLive();
        if (j.agentTyping) showTyping(); else hideTyping();
        if (j.closed) { hideTyping(); const ended = { ...live }; bubble("sys", "This chat has ended. We've emailed you a copy of the conversation."); endLive(true); ratingCard(ended); return; }
      } catch (e) {}
      pollBusy = false;
    }
    const open = document.getElementById("zcPanel") && document.getElementById("zcPanel").classList.contains("open");
    livePoll = setTimeout(pollLive, open ? 2500 : 8000);
  }
  const liveImg = (k) => `/api/live?action=img&id=${encodeURIComponent(live.id)}&k=${encodeURIComponent(k)}&token=${encodeURIComponent(live.token)}`;
  let typingEl = null;
  function showTyping() { if (typingEl && typingEl.isConnected) return; typingEl = bubble("agent typing", `<span class="zc-who">Zarel team is typing</span><span></span><span></span><span></span>`); }
  function hideTyping() { if (typingEl) { typingEl.remove(); typingEl = null; } }
  let lastTypingSent = 0;
  function sendTypingPing() {
    if (!live || Date.now() - lastTypingSent < 3000) return;
    lastTypingSent = Date.now();
    fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "typing", id: live.id, token: live.token }) }).catch(() => {});
  }
  /* Shrink a photo in the browser before sending (max 1600px, JPEG) */
  function shrinkImage(file) {
    return new Promise((res, rej) => {
      if (!/^image\//.test(file.type)) return rej(new Error("type"));
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => {
        const k = Math.min(1, 1600 / Math.max(im.width, im.height)); const c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.85)); }; im.onerror = rej; im.src = fr.result; };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  async function sendPhoto(file) {
    if (!live) return;
    let data; try { data = await shrinkImage(file); } catch (e) { bubble("sys", "Please choose a photo (JPG or PNG)."); return; }
    const b = bubble("user", `<img class="zc-photo" src="${data}" alt="Photo"><small class="zc-sending">Sending…</small>`);
    clearTimeout(livePoll); pollBusy = true;
    try {
      const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send-image", id: live.id, token: live.token, data }) });
      const j = await r.json();
      if (r.ok && j.key) { live.mine = live.mine || {}; live.mine[j.key] = 1; saveLive(); const s2 = b.querySelector(".zc-sending"); if (s2) s2.remove(); }
      else throw new Error("fail");
    } catch (e) { const s2 = b.querySelector(".zc-sending"); if (s2) s2.textContent = "Photo not sent. Please try again."; }
    pollBusy = false; if (live) pollLive();
  }
  function ratingCard(ended) {
    const d = bubble("bot care", `<strong>How was your chat?</strong>
      <div class="zc-stars" role="radiogroup" aria-label="Rate your chat">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-s="${n}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`).join("")}</div>
      <textarea class="zc-rate-c" rows="2" placeholder="Anything we could do better? (optional)" hidden></textarea>
      <button class="btn btn--sm btn--block zc-rate-go" type="button" hidden>Send feedback</button>`);
    let stars = 0;
    d.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { stars = +b.dataset.s; d.querySelectorAll("[data-s]").forEach((x) => x.classList.toggle("on", +x.dataset.s <= stars)); d.querySelector(".zc-rate-c").hidden = false; d.querySelector(".zc-rate-go").hidden = false; }));
    d.querySelector(".zc-rate-go").onclick = async () => {
      try { await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "rate", id: ended.id, token: ended.token, stars, comment: d.querySelector(".zc-rate-c").value }) }); } catch (e) {}
      d.innerHTML = `<strong>Thank you for your feedback!</strong> ${"★".repeat(stars)}`;
    };
  }
  async function sendLive(text) {
    bubble("user", esc(text));
    clearTimeout(livePoll); pollBusy = true;
    try {
      const r = await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send", id: live.id, token: live.token, text }) });
      const j = await r.json();
      if (r.ok && j.key) { live.mine = live.mine || {}; live.mine[j.key] = 1; saveLive(); }
      else if (r.status === 409 || r.status === 404) { bubble("sys", "This chat has ended."); endLive(false); }
    } catch (e) { bubble("sys", "Message not sent. Please check your connection."); }
    pollBusy = false;
    if (live) pollLive();
  }
  async function endLive(silent) {
    pollBusy = false;
    if (live && !silent) {
      try { await fetch("/api/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "end", id: live.id, token: live.token }) }); } catch (e) {}
    }
    live = null; saveLive(); setLiveUI(false);
  }
  function unread(n) {
    const f = document.getElementById("zcFab"); if (!f) return;
    let b = f.querySelector(".zc-badge"); if (!b) { b = document.createElement("span"); b.className = "zc-badge"; b.textContent = "0"; f.appendChild(b); }
    b.textContent = String((parseInt(b.textContent, 10) || 0) + n);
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
      const r = await window.ZarelCare.raiseTicket({ name: f.name.value, email: f.email.value, order: f.order.value, topic: "Chat hand-off", message: f.message.value, transcript: transcript() });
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
    if (live) return sendLive(text);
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
      <button class="zc-fab" id="zcFab" aria-label="We are here to help. Open chat">${ICON_CHAT}<span class="zc-help">We are here to help</span></button>
      <div class="zc-panel" id="zcPanel" role="dialog" aria-label="Zarel Customer Care">
        <div class="zc-head">
          <div class="zc-av">Z</div>
          <div><strong>Zarel Customer Care</strong><span id="zcSub">AI assistant · replies instantly</span></div>
          <button class="zc-end" id="zcEnd" type="button" hidden>End chat</button>
          <button class="zc-x" id="zcX" aria-label="Close chat">×</button>
        </div>
        <div class="zc-log" id="zcLog"></div>
        <div class="zc-chips" id="zcChips">
          <button>Shipping &amp; delivery</button><button>Where is my order?</button><button>Help with sizing</button><button>Wedding guest dresses</button><button>Braided wigs</button><button>Human hair wigs</button>
        </div>
        <form class="zc-form" id="zcForm"><button type="button" class="zc-attach" id="zcAttach" aria-label="Send a photo" title="Send a photo"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-7 8"/></svg></button><input type="file" id="zcPhoto" accept="image/*" hidden><input id="zcIn" placeholder="Ask about a piece, sizing, delivery…" autocomplete="off" maxlength="500"><button aria-label="Send">➤</button></form>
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
        } else bubble("bot", fmt("Welcome to Zarel ✦ Discover pieces from designers around the world. What are you shopping for today?\nFor urgent enquiries, raise a ticket and our team will get back to you shortly."));
      }
      const b = document.querySelector("#zcFab .zc-badge"); if (b) b.remove();
      if (live) { const c = document.getElementById("zcChips"); if (c) c.remove(); setLiveUI(true); }
      setTimeout(() => document.getElementById("zcIn").focus(), 100);
    };
    const close = () => { panel.classList.remove("open"); w.classList.remove("is-open"); };
    document.getElementById("zcFab").addEventListener("click", () => (panel.classList.contains("open") ? close() : open()));
    document.getElementById("zcX").addEventListener("click", close);
    document.getElementById("zcForm").addEventListener("submit", (e) => { e.preventDefault(); const i = document.getElementById("zcIn"); const v = i.value; i.value = ""; send(v); });
    document.querySelectorAll("#zcChips button").forEach((b) => b.addEventListener("click", () => send(b.textContent)));
    document.getElementById("zcLive").addEventListener("click", () => { if (!panel.classList.contains("open")) open(); const c = document.getElementById("zcChips"); if (c) c.remove(); liveChat(); });
    document.getElementById("zcTicket").addEventListener("click", () => { if (!panel.classList.contains("open")) open(); const c = document.getElementById("zcChips"); if (c) c.remove(); ticketForm(""); });
    document.getElementById("zcEnd").addEventListener("click", async () => { const ended = { ...live }; bubble("sys", "You ended the live chat. We've emailed you a copy of the conversation."); await endLive(false); ratingCard(ended); });
    const photoIn = document.getElementById("zcPhoto");
    document.getElementById("zcAttach").addEventListener("click", () => photoIn.click());
    photoIn.addEventListener("change", () => { const f = photoIn.files && photoIn.files[0]; photoIn.value = ""; if (f) sendPhoto(f); });
    document.getElementById("zcIn").addEventListener("input", () => { if (live) sendTypingPing(); });
    if (live) { live.shown = {}; live.mine = {}; live.since = ""; setLiveUI(true); if (!live.joined) showSteps(true); }
    // Footer and page buttons open exactly what they name, clearing any unfinished form from an earlier click
    const fresh = () => {
      open();
      const c = document.getElementById("zcChips"); if (c) c.remove();
      document.querySelectorAll("#zcLog .zc-msg").forEach((m) => { if (m.querySelector("form.zc-tf") || m.dataset.temp) m.remove(); });
    };
    const temp = (html) => { bubble("bot", fmt(html)).dataset.temp = "1"; };
    window.zarellChat = () => {
      fresh();
      if (!live) temp("You're chatting with our **AI assistant**. Type your question below, any time of day.");
    };
    window.zarellTicket = (msg) => { fresh(); ticketForm(typeof msg === "string" ? msg : ""); };
    window.zarellLiveChat = () => { fresh(); liveChat(); };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
