// Budget Korea Travel - lightweight, privacy-friendly analytics.
// No cookies, no IP storage. Counts pageviews, visits and link clicks only.
// Failures are silent and never affect the page.
(function () {
  try {
    if (location.pathname.indexOf('/admin') === 0) return;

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

    var vid = id('bkt_vid', window.localStorage);
    var isNewSession = false;
    try {
      if (!sessionStorage.getItem('bkt_sess')) {
        sessionStorage.setItem('bkt_sess', '1');
        isNewSession = true;
      }
    } catch (e) { /* ignore */ }

    function send(payload) {
      try {
        payload.path = location.pathname;
        payload.lang = (document.documentElement.lang || 'en').toLowerCase();
        payload.vid = vid;
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/collect', new Blob([body], { type: 'application/json' }));
        } else {
          fetch('/api/collect', { method: 'POST', body: body, keepalive: true,
            headers: { 'Content-Type': 'application/json' } }).catch(function () {});
        }
      } catch (e) { /* ignore */ }
    }

    var ref = '';
    try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch (e) { /* ignore */ }
    var utm = '';
    try {
      var q = new URLSearchParams(location.search);
      var us = (q.get('utm_source') || '').toLowerCase();
      var um = (q.get('utm_medium') || '').toLowerCase();
      if (/^[a-z0-9_-]{1,40}$/.test(us)) utm = us + (/^[a-z0-9_-]{1,40}$/.test(um) ? '/' + um : '');
    } catch (e) { /* ignore */ }
    send({ type: 'pageview', visit: isNewSession ? 1 : 0, ref: ref, utm: utm });

    document.addEventListener('click', function (ev) {
      try {
        var tracked = ev.target && ev.target.closest ? ev.target.closest('[data-track]') : null;
        if (tracked) { send({ type: 'click', kind: tracked.getAttribute('data-track'), target: tracked.getAttribute('data-track-target') || location.pathname }); return; }
        var shareBtn = ev.target && ev.target.closest ? ev.target.closest('[data-share]') : null;
        if (shareBtn) { send({ type: 'click', kind: 'share', target: location.pathname }); return; }
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!a) return;
        var href = a.getAttribute('href') || '';
        var kind = 'internal', target = href.slice(0, 200);
        if (href.charAt(0) === '#') { kind = 'anchor'; }
        else if (/instagram\.com/i.test(href)) { kind = 'instagram'; target = 'instagram.com'; }
        else if (/airalo\.tpo\.mx/i.test(href)) { kind = 'affiliate-airalo'; target = 'airalo'; }
        else if (/klook\.tpo\.mx/i.test(href)) { kind = 'affiliate-klook'; target = 'klook'; }
        else if (/aviasales\.tpo\.mx/i.test(href)) { kind = 'affiliate-aviasales'; target = 'aviasales'; }
        else if (/kit\.com/i.test(href)) { kind = 'kit'; target = 'kit.com'; }
        else if (/pinterest\.com/i.test(href)) { kind = 'pinterest'; target = 'pinterest.com'; }
        else if (/\.tpo\.mx/i.test(href)) { kind = 'affiliate'; target = 'travelpayouts'; }
        else if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/i.test(href)) {
          kind = 'google-maps';
          try { target = decodeURIComponent(new URL(href).searchParams.get('query') || 'maps').slice(0, 120); }
          catch (e) { target = 'maps'; }
        }
        else if (/^https?:\/\//i.test(href)) {
          try {
            var u = new URL(href);
            if (u.hostname !== location.hostname) { kind = 'external'; target = u.hostname; }
            else target = u.pathname;
          } catch (e) { /* ignore */ }
        }
        if (kind === 'internal') {
          var p = target.split('?')[0].split('#')[0];
          if (/\/guides\//.test(p)) kind = 'guide';
          else if (/free-this-week/.test(p)) kind = 'free-this-week';
          else if (/^\/(ko|ja|zh-cn|zh-tw|vi|th)?\/?$/.test(p)) kind = 'language-home';
          target = p;
        }
        /* Mobile sticky CTA bar clicks get their own kinds so the bar's
           effect can be measured separately from nav/related links. */
        if (a.closest && a.closest('.mobile-cta')) {
          if (/free-this-week/.test(href)) kind = 'cta-free';
          else if (/#calculator/.test(href)) kind = 'cta-calculator';
          else if (/\/guides\//.test(href)) kind = 'cta-guide';
          target = href.split('?')[0];
        }
        send({ type: 'click', kind: kind, target: target });
      } catch (e) { /* ignore */ }
    }, true);
  } catch (e) { /* ignore */ }
})();
