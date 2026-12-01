// Plans and prices come from Paddle (through the license server), so a price changed in Paddle
// shows here without editing the site. The prices written in the page stay when it can't be reached.
//
// Markup: data-plan="<plan code>" plus data-show="price" (the price), "per" (price per month),
// "month" (per-month number for the table) or "buy" (sets the button's data-price to the price id).
// Pages that need the whole list listen for the "ffs:prices" event.
(function () {
  var API = 'https://api.firewallforseaman.download/prices';

  function apply(data) {
    var plans = {};
    data.plans.forEach(function (p) { plans[p.code] = p; });
    document.querySelectorAll('[data-plan]').forEach(function (el) {
      var p = plans[el.getAttribute('data-plan')];
      if (!p) return;
      switch (el.getAttribute('data-show')) {
        case 'price': el.textContent = p.price; break;
        case 'per': if (p.perMonth) el.textContent = p.perMonth; break;
        case 'month':
          if (p.perMonth) el.textContent = p.perMonth.replace(/ \/ month$/, '');
          else if (p.months === 1) el.textContent = p.price;
          break;
        case 'buy': el.setAttribute('data-price', p.priceId); break;
      }
    });
    document.dispatchEvent(new CustomEvent('ffs:prices', { detail: data }));
  }

  fetch(API)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.plans && d.plans.length) apply(d); })
    .catch(function () { /* offline or blocked: keep the prices in the page */ });
})();
