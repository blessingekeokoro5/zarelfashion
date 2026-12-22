/* Shipping estimate for made-to-order and gift requests (shop products show shipping at checkout) */
(function () {
  var FEE = 12; // keep in step with SHIP_FEE in netlify/functions/checkout.mjs
  var free = (window.ZAREL && ZAREL.freeShipOver) || (typeof ZAREL !== "undefined" && ZAREL.freeShipOver) || 2500;
  document.querySelectorAll("[data-ship-calc]").forEach(function (box, n) {
    var kind = box.dataset.shipCalc;
    var type = kind ? "" : '<div class="field"><label for="scType' + n + '">Order type</label><select id="scType' + n + '"><option>Made-to-order piece</option><option>Gift packaging order</option></select></div>';
    box.innerHTML = '<h3>Shipping estimate</h3><p>For made-to-order and gift orders.</p>' + type +
      '<div class="field"><label for="scTo' + n + '">Deliver to</label><select id="scTo' + n + '"><option value="au">Within Australia (Australia Post)</option><option value="int">Outside Australia (DHL)</option></select></div>' +
      '<div class="field"><label for="scVal' + n + '">Order value in AUD <span class="muted">(optional)</span></label><input id="scVal' + n + '" type="number" min="0" step="1" inputmode="decimal"></div>' +
      '<p class="sc-out" role="status"></p>' +
      '<p class="sc-note"><strong>This is an estimate only.</strong> Your final shipping fee will be issued to you for all custom orders, including gift orders. Shop products show their shipping fee at checkout.</p>';
    var to = box.querySelector("#scTo" + n), val = box.querySelector("#scVal" + n), out = box.querySelector(".sc-out");
    function calc() {
      var v = parseFloat(val.value) || 0;
      out.innerHTML = to.value === "int"
        ? 'Depends on your country and parcel. <a href="customer-care.html">Ask us for a DHL quote</a>.'
        : v >= free ? "Estimated shipping: <b>Free</b> express shipping"
        : "Estimated shipping: <b>$" + FEE + " AUD</b> express" + (v ? "" : " (free on orders over $" + free.toLocaleString("en-AU") + ")");
    }
    to.addEventListener("change", calc); val.addEventListener("input", calc); calc();
  });
})();
