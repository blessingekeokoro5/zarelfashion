/* Made-to-order and hair stylist request forms */
(function () {
  var form = document.getElementById("requestForm"); if (!form) return;
  var day = function (n) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Adelaide" }).format(new Date(Date.now() + n * 864e5)); };
  form.querySelectorAll("input[type=date]").forEach(function (i) { i.min = day(+i.dataset.lead || 0); });
  var choice = document.getElementById("measureChoice");
  function sets() {
    form.querySelectorAll(".req-set").forEach(function (f) { f.hidden = f.disabled = !choice || f.dataset.for !== choice.value; });
  }
  if (choice) { choice.addEventListener("change", sets); form.addEventListener("reset", function () { setTimeout(sets); }); sets(); }
  function shrink(file) {
    return new Promise(function (done, fail) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); done(c.toDataURL("image/jpeg", 0.8).split(",")[1]);
      };
      img.onerror = function () { fail(new Error("photo")); };
      img.src = url;
    });
  }
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = form.querySelector("button[type=submit]"), out = document.getElementById("requestMsg"), label = btn.textContent;
    var say = function (t) { out.hidden = false; out.textContent = t; };
    var file = form.querySelector("input[type=file]:not([data-docs])");
    var docInput = form.querySelector("input[data-docs]"), docFiles = docInput ? Array.from(docInput.files) : [];
    if (docFiles.length > 3 || docFiles.reduce(function (n, f) { return n + f.size; }, 0) > 4 * 1024 * 1024) return say("Please attach up to 3 files, 4 MB in total.");
    if (file && file.files.length > 3) return say("Please choose up to 3 photos.");
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      var fields = {};
      new FormData(form).forEach(function (v, k) { if (typeof v === "string") fields[k] = v; });
      var photos = file ? await Promise.all(Array.from(file.files).map(shrink)) : [];
      var docs = await Promise.all(docFiles.map(function (f) {
        return new Promise(function (done, fail) { var fr = new FileReader(); fr.onload = function () { done({ name: f.name, content: fr.result.split(",")[1] }); }; fr.onerror = fail; fr.readAsDataURL(f); });
      }));
      var r = await fetch("/api/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: form.dataset.type, fields: fields, photos: photos, docs: docs }) });
      var j = await r.json();
      if (!j.ok) throw new Error(j.error);
      form.reset(); say("Thank you! Your reference is " + j.ticket + (form.dataset.type === "hair" || form.dataset.type === "partner" ? ". Please always check your email and phone for our response." : ". We will reply by email."));
    } catch (err) {
      say(err.message === "date_too_soon" ? "Please choose a later date." : err.message === "bad_file" ? "Please attach a PDF, Word, JPG or PNG file, up to 4 MB in total." : err.message === "photo" ? "We couldn't read one of those photos. Please try a JPG or PNG." : "We couldn't send your request. Please try again, or email zarelfashion@hotmail.com.");
    }
    btn.disabled = false; btn.textContent = label;
  });
})();
