// 운정 한바퀴 (play.budgetkoreatravel.com) pageview counter.
// Sends one anonymous pageview/visit event to the main site's /api/collect,
// which stores it under 'play:' kinds for the /admin dashboard.
// No cookies, no IP storage. Failures are silent and never affect the game.
//
// Install on the play site (either way works):
//   <script src="https://budgetkoreatravel.com/assets/play-analytics.js" defer></script>
// or inject the same tag through Cloudflare Zaraz Custom HTML on the
// play.budgetkoreatravel.com host.
(function () {
  try {
    if (location.hostname !== 'play.budgetkoreatravel.com') return;

    function id(key, store) {
      try {
        var v = store.getItem(key);
        if (!v) {
          v = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
          store.setItem(key, v);
        }
        return v;
      } catch (e) { return ''; }
    }

    var vid = id('play_vid', window.localStorage);
    var isNewSession = false;
    try {
      if (!sessionStorage.getItem('play_sess')) {
        sessionStorage.setItem('play_sess', '1');
        isNewSession = true;
      }
    } catch (e) { /* ignore */ }

    var ref = '';
    try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch (e) { /* ignore */ }
    var utm = '';
    try {
      var q = new URLSearchParams(location.search);
      var us = (q.get('utm_source') || '').toLowerCase();
      var um = (q.get('utm_medium') || '').toLowerCase();
      if (/^[a-z0-9_-]{1,40}$/.test(us)) utm = us + (/^[a-z0-9_-]{1,40}$/.test(um) ? '/' + um : '');
    } catch (e) { /* ignore */ }

    var body = JSON.stringify({
      type: 'pageview',
      visit: isNewSession ? 1 : 0,
      path: location.pathname,
      lang: 'ko',
      vid: vid,
      ref: ref,
      utm: utm
    });
    var url = 'https://budgetkoreatravel.com/api/collect';
    // text/plain keeps this a CORS "simple request" (no preflight);
    // the server parses the JSON body regardless of content type.
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
    } else {
      fetch(url, { method: 'POST', body: body, keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' } }).catch(function () {});
    }
  } catch (e) { /* ignore */ }
})();
