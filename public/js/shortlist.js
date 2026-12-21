/* IsraelStay Smart Shortlist - save 3-5 options locally, share via URL/WhatsApp. No account. */
(function () {
  var KEY = 'ih_shortlist_v1';
  var MAX = 5;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function save(list) { localStorage.setItem(KEY, JSON.stringify(list)); }
  function isSaved(url) { return load().some(function (x) { return x.u === url; }); }
  function track(ev, params) { try { if (typeof gtag === 'function') gtag('event', ev, params || {}); } catch (e) {} }

  function shortUrl(url) {
    try {
      var u = new URL(url);
      var m = u.searchParams.get('marker') || '';
      var parts = m.split('.');
      var sub = parts.length > 1 ? parts.slice(1).join('.') : '';
      sub = ('shortlist_' + sub).replace(/_+$/, '').slice(0, 48);
      u.searchParams.set('marker', '720382.' + sub);
      u.searchParams.set('trs', '520067');
      return u.toString();
    } catch (e) { return url; }
  }

  function linkName(a) {
    var t = a.textContent.trim().replace(/\s+/g, ' ');
    if (!t || /^(check|see|search|find|view|book|get)\b/i.test(t)) {
      var hs = document.querySelectorAll('h1, h2, h3, h4');
      var best = null;
      for (var i = 0; i < hs.length; i++) {
        if (hs[i].compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) best = hs[i];
      }
      if (best) t = best.textContent.trim().replace(/\s+/g, ' ');
    }
    if (t.length > 70) t = t.slice(0, 67) + '...';
    return t || 'Hotel option';
  }

  function updateBadge() {
    var n = load().length;
    var pill = document.getElementById('ih-sl-pill');
    if (pill) {
      pill.textContent = '\u2605 Shortlist (' + n + ')';
      pill.style.display = n ? 'inline-flex' : 'none';
    }
    document.querySelectorAll('.ih-sl-btn').forEach(function (b) {
      var on = isSaved(b.getAttribute('data-ih-url'));
      b.innerHTML = on ? '\u2665' : '\u2661';
      b.classList.toggle('ih-sl-on', on);
    });
  }

  function toggle(url, name) {
    var list = load();
    var i = list.findIndex(function (x) { return x.u === url; });
    if (i >= 0) { list.splice(i, 1); }
    else {
      if (list.length >= MAX) { alert('Shortlist holds up to ' + MAX + ' options. Remove one to add another.'); return; }
      list.push({ n: name, u: url });
      track('shortlist_save', { item: name.slice(0, 60) });
    }
    save(list);
    updateBadge();
  }

  function decorate(root) {
    (root || document).querySelectorAll('a[href*="hotellook.com"]').forEach(function (a) {
      if (a.getAttribute('data-ih-sl')) return;
      a.setAttribute('data-ih-sl', '1');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ih-sl-btn';
      b.setAttribute('data-ih-url', a.href);
      b.title = 'Save to shortlist';
      b.setAttribute('aria-label', 'Save to shortlist');
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        toggle(a.href, linkName(a));
      });
      if (a.parentNode) a.parentNode.insertBefore(b, a.nextSibling);
      b.innerHTML = isSaved(a.href) ? '\u2665' : '\u2661';
      b.classList.toggle('ih-sl-on', isSaved(a.href));
    });
  }

  function inject() {
    var css = document.createElement('style');
    css.textContent =
      '.ih-sl-btn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;margin-inline-start:8px;border-radius:50%;border:2px solid #6C5CE7;background:#fff;color:#6C5CE7;font-size:15px;cursor:pointer;vertical-align:middle;transition:transform .15s}' +
      '.ih-sl-btn:hover{transform:scale(1.12)}' +
      '.ih-sl-btn.ih-sl-on{background:#6C5CE7;color:#fff}' +
      '#ih-sl-pill{position:fixed;bottom:18px;inset-inline-end:18px;z-index:9999;display:none;align-items:center;gap:6px;background:#6C5CE7;color:#fff;padding:10px 16px;border-radius:30px;font-family:inherit;font-size:14px;font-weight:700;text-decoration:none;box-shadow:0 6px 20px rgba(108,92,231,.4)}' +
      '#ih-sl-pill:hover{background:#5848c2;color:#fff}';
    document.head.appendChild(css);
    var pill = document.createElement('a');
    pill.id = 'ih-sl-pill';
    pill.href = '/shortlist.html';
    pill.style.display = 'none';
    document.body.appendChild(pill);
  }

  window.IHShortlist = { load: load, save: save, shortUrl: shortUrl, track: track, MAX: MAX };

  if (window.__IH_SL_PAGE__) return; /* shortlist.html renders its own UI */
  document.addEventListener('DOMContentLoaded', function () {
    inject();
    decorate();
    updateBadge();
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1) decorate(n); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  });
})();
