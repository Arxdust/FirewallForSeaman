// Plans and prices come from Paddle (through the license server), so a price changed in Paddle
// shows here without editing the site. The prices written in the page stay when it can't be reached.
//
// Markup: data-plan="<plan code>" plus data-show="price" (the price), "per" (price per month),
// "month" (per-month number for the table) or "buy" (sets the button's data-price to the price id).
// Pages that need the whole list listen for the "ffs:prices" event. "per" follows the page language
// (assets/i18n.js) when the page has one.
(function () {
  var API = 'https://api.firewallforseaman.download/prices';
  var plans = null;

  // "$2.00 / month" → "$2.00 / мес." in the page's language.
  function perMonth(raw) {
    var amount = String(raw).replace(/\s*\/\s*month$/, '');
    var suffix = (window.ffsI18n && window.ffsI18n.t('price.perMonth')) || '/ month';
    return amount + ' ' + suffix;
  }

  function render() {
    document.querySelectorAll('[data-plan]').forEach(function (el) {
      var show = el.getAttribute('data-show');
      var p = plans && plans[el.getAttribute('data-plan')];
      if (show === 'per') {
        // The price per month from Paddle, or the one written in the page.
        if (!el.hasAttribute('data-raw')) el.setAttribute('data-raw', el.textContent);
        var raw = p && p.perMonth ? p.perMonth : el.getAttribute('data-raw');
        el.textContent = perMonth(raw);
        return;
      }
      if (!p) return;
      switch (show) {
        case 'price': el.textContent = p.price; break;
        case 'month':
          if (p.perMonth) el.textContent = p.perMonth.replace(/\s*\/\s*month$/, '');
          else if (p.months === 1) el.textContent = p.price;
          break;
        case 'buy': el.setAttribute('data-price', p.priceId); break;
      }
    });
  }

  document.addEventListener('ffs:lang', render);

  fetch(API)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.plans || !d.plans.length) return;
      plans = {};
      d.plans.forEach(function (p) { plans[p.code] = p; });
      render();
      document.dispatchEvent(new CustomEvent('ffs:prices', { detail: d }));
    })
    .catch(function () { /* offline or blocked: keep the prices in the page */ });
})();
