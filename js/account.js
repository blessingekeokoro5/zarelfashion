/* ============================================================
   ZARELL — customer accounts (Netlify Identity)
   Sign in, create account, forgot password, set new password, sign out.
   ============================================================ */
(function () {
  const A = window.ZarellAuth;
  const app = document.getElementById("acctApp");
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nameOf = (u) => (u && ((u.userMetadata && u.userMetadata.full_name) || u.name || (u.email || "").split("@")[0])) || "";
  const firstName = (u) => nameOf(u).split(" ")[0];
  let settings = { providers: {}, disableSignup: false, autoconfirm: false };

  function msg(el, text, ok) { el.textContent = text; el.className = "acct-msg " + (ok ? "ok" : "err"); el.hidden = false; }
  function friendly(e) {
    const t = ((e && e.message) || "").toLowerCase();
    if (e && e.status === 429) return "Too many attempts. Please wait a few minutes and check your inbox.";
    if (/invalid|credentials|password/.test(t) && /grant|login|credential|invalid/.test(t)) return "That email and password don't match. Please try again.";
    if (/not confirmed|confirm/.test(t)) return "Please confirm your email first — check your inbox for our link.";
    if (/already|registered|exists/.test(t)) return "An account with this email already exists. Try signing in.";
    if (/signup.*disabled|disabled/.test(t)) return "New sign-ups are paused at the moment. Please contact us.";
    if (/password.*(short|least|6)/.test(t)) return "Please choose a password of at least 6 characters.";
    return "Something went wrong. Please try again, or message us on WhatsApp.";
  }
  async function busy(btn, fn) { const l = btn.textContent; btn.disabled = true; btn.textContent = "Please wait…"; try { await fn(); } finally { btn.disabled = false; btn.textContent = l; } }

  function unavailable() {
    app.innerHTML = `<div class="acct-card center"><h2>Accounts are opening soon</h2>
      <p class="muted">You can still shop as a guest, save pieces to your wishlist, and reach our team on WhatsApp.</p>
      <a class="btn" href="shop.html" style="margin-top:16px">Continue shopping</a></div>`;
  }

  function signedIn(u, note) {
    zSetAcctLabel(firstName(u));
    document.getElementById("acctTitle").textContent = "Hello, " + esc(firstName(u) || "there");
    const wish = (typeof getWish === "function" ? getWish().length : 0);
    app.innerHTML = `
      ${note ? `<p class="acct-msg ok">${esc(note)}</p>` : ""}
      <div class="acct-dash">
        <div class="acct-card"><span class="eyebrow">Your details</span><h3>${esc(nameOf(u))}</h3><p class="muted">${esc(u.email)}</p>
          <button class="link-line acct-linkbtn" id="aEdit">Edit name or password</button>
          <form class="acct-form" id="aEditForm" hidden>
            <div class="field"><label>Full name</label><input id="aEName" value="${esc(nameOf(u))}"></div>
            <div class="field"><label>New password <span class="muted">(optional)</span></label><input id="aEPass" type="password" minlength="6" autocomplete="new-password"></div>
            <button class="btn btn--sm" type="submit">Save changes</button><p class="acct-msg" id="aEMsg" hidden></p>
          </form></div>
        <div class="acct-card"><span class="eyebrow">Wishlist</span><h3>${wish} saved ${wish === 1 ? "piece" : "pieces"}</h3><a class="link-line" href="wishlist.html">View wishlist</a></div>
        <div class="acct-card"><span class="eyebrow">Orders &amp; help</span><h3>Need help with an order?</h3><p class="muted">Our team replies fastest on WhatsApp.</p>
          <a class="link-line" href="https://wa.me/${ZARELL.whatsapp}" target="_blank" rel="noopener">Chat on WhatsApp</a></div>
      </div>
      <div class="center" style="margin-top:28px"><button class="btn btn--ghost" id="aOut">Sign out</button></div>`;
    document.getElementById("aOut").onclick = async () => { try { await A.logout(); } catch (e) {} zSetAcctLabel(""); render(null); };
    document.getElementById("aEdit").onclick = () => { document.getElementById("aEditForm").hidden = false; };
    const f = document.getElementById("aEditForm");
    f.onsubmit = (e) => { e.preventDefault(); const b = f.querySelector("button"), m = document.getElementById("aEMsg");
      busy(b, async () => { try {
        const up = { data: { full_name: document.getElementById("aEName").value.trim() } };
        const p = document.getElementById("aEPass").value; if (p) up.password = p;
        const nu = await A.updateUser(up); zSetAcctLabel(firstName(nu)); msg(m, "Saved.", true);
      } catch (err) { msg(m, friendly(err)); } }); };
  }

  function setPassword(user, inviteToken) {
    document.getElementById("acctTitle").textContent = inviteToken ? "Create your password" : "Set a new password";
    app.innerHTML = `<div class="acct-card acct-narrow"><form class="acct-form" id="aSet">
      <div class="field"><label>New password</label><input id="aNew" type="password" minlength="6" required autocomplete="new-password"></div>
      <button class="btn btn--block" type="submit">Save password</button><p class="acct-msg" id="aSetMsg" hidden></p></form></div>`;
    const f = document.getElementById("aSet");
    f.onsubmit = (e) => { e.preventDefault(); const b = f.querySelector("button"), m = document.getElementById("aSetMsg");
      busy(b, async () => { try {
        const pw = document.getElementById("aNew").value;
        const u = inviteToken ? await A.acceptInvite(inviteToken, pw) : await A.updateUser({ password: pw });
        signedIn(u, "Your password has been saved.");
      } catch (err) { msg(m, friendly(err)); } }); };
  }

  function render(user, tab) {
    if (user) return signedIn(user);
    document.getElementById("acctTitle").textContent = "My Account";
    tab = tab || "in";
    const prov = Object.keys(settings.providers || {}).filter((k) => k !== "email" && settings.providers[k]);
    const oauth = prov.length ? `<div class="acct-or"><span>or</span></div>${prov.map((p) => `<button type="button" class="btn btn--ghost btn--block acct-oauth" data-p="${p}">Continue with ${p.charAt(0).toUpperCase() + p.slice(1)}</button>`).join("")}` : "";
    app.innerHTML = `
      <div class="acct-card acct-narrow">
        <div class="acct-tabs"><button data-t="in" class="${tab === "in" ? "on" : ""}">Sign in</button>${settings.disableSignup ? "" : `<button data-t="up" class="${tab === "up" ? "on" : ""}">Create account</button>`}</div>
        ${tab === "in" ? `
        <form class="acct-form" id="aIn">
          <div class="field"><label>Email</label><input id="aEmail" type="email" required autocomplete="email"></div>
          <div class="field"><label>Password</label><input id="aPass" type="password" required autocomplete="current-password"></div>
          <button class="btn btn--block" type="submit">Sign in</button>
          <button type="button" class="acct-linkbtn" id="aForgot">Forgot your password?</button>
          <p class="acct-msg" id="aMsg" hidden></p>
        </form>` : tab === "up" ? `
        <form class="acct-form" id="aUp">
          <div class="field"><label>Full name</label><input id="aName" required autocomplete="name"></div>
          <div class="field"><label>Email</label><input id="aEmail" type="email" required autocomplete="email"></div>
          <div class="field"><label>Password</label><input id="aPass" type="password" minlength="6" required autocomplete="new-password"></div>
          <button class="btn btn--block" type="submit">Create account</button>
          <p class="acct-fine">Members get early access to new arrivals and private sales.</p>
          <p class="acct-msg" id="aMsg" hidden></p>
        </form>` : `
        <form class="acct-form" id="aRec">
          <p class="muted">Enter your email and we'll send you a link to reset your password.</p>
          <div class="field"><label>Email</label><input id="aEmail" type="email" required autocomplete="email"></div>
          <button class="btn btn--block" type="submit">Send reset link</button>
          <button type="button" class="acct-linkbtn" data-t="in">Back to sign in</button>
          <p class="acct-msg" id="aMsg" hidden></p>
        </form>`}
        ${tab !== "rec" ? oauth : ""}
      </div>`;
    app.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => render(null, b.dataset.t)));
    app.querySelectorAll(".acct-oauth").forEach((b) => (b.onclick = () => A.oauthLogin(b.dataset.p)));
    const m = document.getElementById("aMsg");
    const fIn = document.getElementById("aIn"), fUp = document.getElementById("aUp"), fRec = document.getElementById("aRec");
    if (fIn) {
      document.getElementById("aForgot").onclick = () => render(null, "rec");
      fIn.onsubmit = (e) => { e.preventDefault(); busy(fIn.querySelector("button[type=submit]"), async () => {
        try { const u = await A.login(document.getElementById("aEmail").value.trim(), document.getElementById("aPass").value); signedIn(u, "Welcome back."); }
        catch (err) { msg(m, friendly(err)); } }); };
    }
    if (fUp) fUp.onsubmit = (e) => { e.preventDefault(); busy(fUp.querySelector("button[type=submit]"), async () => {
      try {
        const u = await A.signup(document.getElementById("aEmail").value.trim(), document.getElementById("aPass").value, { full_name: document.getElementById("aName").value.trim() });
        if (settings.autoconfirm) signedIn(u, "Welcome to Zarell! Your account is ready.");
        else { fUp.reset(); msg(m, "Almost there! We've emailed you a link to confirm your account.", true); }
      } catch (err) { msg(m, friendly(err)); } }); };
    if (fRec) fRec.onsubmit = (e) => { e.preventDefault(); busy(fRec.querySelector("button[type=submit]"), async () => {
      try { await A.requestPasswordRecovery(document.getElementById("aEmail").value.trim()); msg(m, "If there's an account for that email, a reset link is on its way.", true); }
      catch (err) { msg(m, friendly(err)); } }); };
  }

  async function boot() {
    if (!A) return unavailable();
    try { settings = await A.getSettings(); } catch (e) { return unavailable(); }
    try {
      const r = await A.handleAuthCallback();
      if (r) {
        history.replaceState(null, "", location.pathname);
        if (r.type === "invite" && r.token) return setPassword(null, r.token);
        if (r.type === "recovery") return setPassword(r.user);
        if (r.user) return signedIn(r.user, r.type === "confirmation" ? "Your email is confirmed. Welcome to Zarell!" : "");
      }
    } catch (e) {
      history.replaceState(null, "", location.pathname);
      render(null); const m = document.getElementById("aMsg"); if (m) msg(m, "That link has expired or was already used. Please try again."); return;
    }
    let u = null; try { u = await A.getUser(); } catch (e) {}
    render(u, new URLSearchParams(location.search).get("tab") === "signup" ? "up" : "in");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
