/* IsraelStay — Lightweight Unified Header Sync (Saved Badge + On-Demand Auth Modal + Scroll Shadow) */
(function () {
  function readSavedCount() {
    try {
      var raw = localStorage.getItem('ih_shortlist_v1');
      if (!raw) return 0;
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.length : 0;
    } catch (e) {
      return 0;
    }
  }

  function syncSavedBadges() {
    var count = readSavedCount();
    var els = document.querySelectorAll('#savedBadge, .js-saved-badge');
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = String(count);
    }
  }

  function loadScript(src, cb) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = cb;
    document.body.appendChild(s);
  }

  window.ISNavAuthClick = function () {
    if (window.ISAccount && typeof window.ISAccount.openAuthModal === 'function') {
      window.ISAccount.openAuthModal('login');
      return;
    }
    loadScript('/js/firebase-account.js?v=6', function () {
      if (window.ISAccount && typeof window.ISAccount.openAuthModal === 'function') {
        window.ISAccount.openAuthModal('login');
      } else {
        window.location.href = '/shortlist.html#account';
      }
    });
  };

  function initHeaderScroll() {
    var hdr = document.querySelector('.site-header');
    if (!hdr) return;
    window.addEventListener('scroll', function () {
      if (window.scrollY > 8) hdr.classList.add('scrolled');
      else hdr.classList.remove('scrolled');
    }, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncSavedBadges();
    initHeaderScroll();
    if (!window.__IS_CRO_BOOST_INIT__ && !document.querySelector('script[src*="/js/cro-boost.js"]')) {
      loadScript('/js/cro-boost.js?v=1');
    }
  });
  window.addEventListener('storage', syncSavedBadges);
})();
