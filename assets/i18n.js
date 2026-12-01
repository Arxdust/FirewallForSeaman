// Site languages. English is the page itself; the others come from assets/i18n/<lang>.json and
// replace the content of every element marked data-i18n="key" (data-i18n-content="key" sets the
// content attribute instead). The choice is kept in this browser; a link can name it with ?lang=xx.
// English stays the default: nothing is guessed from the browser.
(function () {
  var LANGS = ['en', 'ru', 'uk', 'fil', 'el', 'sw'];
  var VIDEOS = { en: 'en', ru: 'ru', uk: 'uk', fil: 'fil', el: 'el' }; // no Swahili video: English one
  var EXTRA_EN = { 'price.perMonth': '/ month' }; // strings used by scripts, not in the page
  var KEY = 'ffs_lang';
  var root = document.documentElement;
  var originals = null; // English: element → original content
  var dicts = {};
  var current = 'en';

  function stored() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (LANGS.indexOf(q) >= 0) return q;
      var s = localStorage.getItem(KEY);
      if (LANGS.indexOf(s) >= 0) return s;
    } catch (e) {}
    return 'en';
  }

  function remember(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
  }

  function elements() {
    return document.querySelectorAll('[data-i18n], [data-i18n-content]');
  }

  function saveOriginals() {
    if (originals) return;
    originals = [];
    elements().forEach(function (el) {
      originals.push({
        el: el,
        html: el.hasAttribute('data-i18n') ? el.innerHTML : null,
        content: el.hasAttribute('data-i18n-content') ? el.getAttribute('content') : null
      });
    });
  }

  function show() { root.classList.remove('i18n-wait'); }

  function apply(lang, dict) {
    saveOriginals();
    originals.forEach(function (o) {
      var el = o.el;
      if (o.html !== null) {
        var k = el.getAttribute('data-i18n');
        el.innerHTML = dict && dict[k] != null ? dict[k] : o.html;
      }
      if (o.content !== null) {
        var c = el.getAttribute('data-i18n-content');
        el.setAttribute('content', dict && dict[c] != null ? dict[c] : o.content);
      }
    });
    current = lang;
    root.lang = lang;
    var sel = document.getElementById('lang');
    if (sel) sel.value = lang;
    setVideo(lang);
    show();
    document.dispatchEvent(new CustomEvent('ffs:lang', { detail: { lang: lang } }));
  }

  // The promo video in the page's language. It has no src until the play button is pressed: on
  // board every megabyte is paid for, so nothing is downloaded before that.
  function setVideo(lang) {
    var v = document.getElementById('promo');
    if (!v) return;
    var name = VIDEOS[lang] || 'en';
    if (v.getAttribute('data-video') === name) return;
    v.setAttribute('data-video', name);
    v.setAttribute('poster', 'assets/video/ad-' + name + '.jpg');
    if (v.getAttribute('src')) { // already watched: switch to the new language, paused
      v.pause();
      v.setAttribute('src', 'assets/video/ad-' + name + '.mp4');
    }
  }

  function playVideo() {
    var v = document.getElementById('promo');
    var btn = document.querySelector('.video-play');
    if (!v || !btn) return;
    btn.addEventListener('click', function () {
      v.setAttribute('src', 'assets/video/ad-' + (v.getAttribute('data-video') || 'en') + '.mp4');
      v.controls = true;
      btn.hidden = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }

  function use(lang) {
    if (lang === 'en') return apply('en', null);
    if (dicts[lang]) return apply(lang, dicts[lang]);
    fetch('assets/i18n/' + lang + '.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { dicts[lang] = d; apply(lang, d); })
      .catch(function () { apply('en', null); });
  }

  window.ffsI18n = {
    lang: function () { return current; },
    t: function (key) {
      var d = dicts[current];
      return (d && d[key] != null) ? d[key] : EXTRA_EN[key];
    }
  };

  // Never leave the page hidden, even if a translation can't be loaded.
  setTimeout(show, 2500);

  function start() {
    playVideo();
    var sel = document.getElementById('lang');
    if (sel) {
      sel.addEventListener('change', function () {
        remember(sel.value);
        // A ?lang= in the address would win on the next visit: keep it in step.
        try {
          var u = new URL(location.href);
          if (u.searchParams.has('lang')) {
            u.searchParams.set('lang', sel.value);
            history.replaceState(null, '', u);
          }
        } catch (e) {}
        use(sel.value);
      });
    }
    var lang = stored();
    if (lang !== 'en') remember(lang);
    use(lang);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
