/* IsraelStay CRO, Bot-Click Protection, Synced Dates, Live Rate Hydration & Price-Drop Alerts */
(function () {
  if (window.__IS_CRO_BOOST_INIT__) return;
  window.__IS_CRO_BOOST_INIT__ = true;

  var STORAGE_KEY = 'is_cro_dates_v1';
  var ALERT_STORAGE_KEY = 'is_cro_alert_sent_v1';
  var isHe = (document.documentElement.lang || '').toLowerCase().indexOf('he') === 0 || document.documentElement.dir === 'rtl';
  var path = window.location.pathname || '/';

  function isoDateOffset(days) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function todayIso() {
    return isoDateOffset(0);
  }

  function isValidIso(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  }

  function addDays(iso, days) {
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d.getTime())) return isoDateOffset(days);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function loadDateState() {
    var q = new URLSearchParams(window.location.search);
    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (e) {
      saved = {};
    }
    var today = todayIso();
    var checkin = q.get('checkin') || saved.checkin || isoDateOffset(7);
    if (!isValidIso(checkin) || checkin < today) checkin = isoDateOffset(7);
    var checkout = q.get('checkout') || saved.checkout || addDays(checkin, 3);
    if (!isValidIso(checkout) || checkout <= checkin) checkout = addDays(checkin, 3);
    var adultsRaw = parseInt(q.get('adults') || saved.adults || 2, 10);
    var adults = isNaN(adultsRaw) ? 2 : Math.max(1, Math.min(6, adultsRaw));
    return { checkin: checkin, checkout: checkout, adults: adults };
  }

  function saveDateState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function pageSlug() {
    return path
      .replace(/^\/+|\/+$/g, '')
      .replace(/\.html$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 36) || 'home';
  }

  // ── 1. Bot-Click Protection for Travelpayouts (tp.media/r) ────────────────
  // Keeps raw tp.media/r URLs out of href until real human pointer/focus/click,
  // eliminating crawler-inflated clicks in Travelpayouts while preserving 100% native UX.
  window.ISSetTpLink = function (el, url) {
    if (!el || !url) return;
    el.setAttribute('data-tp-aff', url);
    if (el.getAttribute('href') !== '#compare-deal') {
      el.setAttribute('href', '#compare-deal');
    }
  };

  function hydrateTpTarget(e) {
    if (e && e.isTrusted === false) return;
    var el = e && e.target && e.target.closest ? e.target.closest('a[data-tp-aff]') : null;
    if (!el) return;
    var aff = el.getAttribute('data-tp-aff');
    if (aff && /^https:\/\/tp\.media\/r\?/.test(aff)) {
      el.setAttribute('href', aff);
      if (!el.getAttribute('rel')) el.setAttribute('rel', 'nofollow sponsored noopener');
    }
  }

  ['pointerdown', 'mouseenter', 'touchstart', 'focusin', 'click'].forEach(function (evName) {
    document.addEventListener(evName, hydrateTpTarget, { capture: true, passive: true });
  });

  // ── 2. Styles Injection ──────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById('isCroStyles')) return;
    var css = [
      '.is-cro-datebar{background:linear-gradient(135deg,#F4F9FF 0%,#FFFFFF 100%);border:1.5px solid #C8DDFB;border-radius:18px;padding:14px 16px;margin:16px 0 24px;box-shadow:0 6px 20px rgba(14,31,58,0.06);font-family:"Noto Sans Hebrew","Plus Jakarta Sans",sans-serif;}',
      '.is-cro-datebar-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;}',
      '.is-cro-datebar-title{font-size:0.9rem;font-weight:800;color:#0E1F3A;display:flex;align-items:center;gap:6px;}',
      '.is-cro-sync-pill{font-size:0.75rem;font-weight:700;color:#047857;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:999px;padding:3px 10px;}',
      '.is-cro-datebar-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}',
      '.is-cro-field{background:#FFFFFF;border:1px solid #C9D9EE;border-radius:12px;padding:7px 11px;display:flex;flex-direction:column;gap:2px;}',
      '.is-cro-field label{font-size:0.71rem;font-weight:700;color:#526A8A;}',
      '.is-cro-field input,.is-cro-field select{border:0;background:transparent;font-size:0.87rem;font-weight:700;color:#0E1F3A;outline:none;width:100%;font-family:inherit;}',
      '.is-cro-trust{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:10px;padding-top:9px;border-top:1px solid #E3EEF9;font-size:0.76rem;font-weight:600;color:#355070;}',
      '.is-cro-trust span{display:inline-flex;align-items:center;gap:4px;}',
      '.is-cro-trust-inline{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:11px;padding:9px 11px;border-radius:12px;background:#F3F8FF;border:1px solid #DCEAFF;font-size:0.74rem;font-weight:600;color:#1E3A5F;}',
      '.is-cro-live-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;background:#ECFDF5;border:1px solid #A7F3D0;color:#047857;font-size:0.73rem;font-weight:700;margin-top:4px;}',
      '.is-cro-alert{background:linear-gradient(135deg,#EBF4FF 0%,#F8FBFF 100%);border:1.5px solid #B7D4FF;border-radius:20px;padding:22px 24px;margin:28px 0 18px;box-shadow:0 6px 22px rgba(13,99,229,0.06);font-family:"Noto Sans Hebrew","Plus Jakarta Sans",sans-serif;}',
      '.is-cro-alert h3{font-size:1.08rem;font-weight:800;color:#0E1F3A;margin:0 0 6px;}',
      '.is-cro-alert p{font-size:0.88rem;color:#3B516E;margin:0 0 14px;line-height:1.55;}',
      '.is-cro-alert-form{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch;}',
      '.is-cro-alert-form input[type="email"]{flex:1 1 220px;min-height:44px;padding:0 14px;border-radius:12px;border:1.5px solid #BFD5F4;background:#FFFFFF;font-size:0.9rem;color:#0E1F3A;outline:none;font-family:inherit;}',
      '.is-cro-alert-form input[type="email"]:focus{border-color:#0D63E5;box-shadow:0 0 0 3px rgba(13,99,229,0.14);}',
      '.is-cro-alert-form button{min-height:44px;padding:0 20px;border-radius:12px;border:0;background:linear-gradient(135deg,#0D63E5,#0949B2);color:#FFFFFF;font-size:0.88rem;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;box-shadow:0 4px 14px rgba(13,99,229,0.24);}',
      '.is-cro-alert-form button:disabled{opacity:0.65;cursor:wait;}',
      '.is-cro-alert-msg{margin-top:10px;font-size:0.84rem;font-weight:700;}',
      '.is-cro-alert-msg.ok{color:#047857;}',
      '.is-cro-alert-msg.err{color:#B91C1C;}',
      '.is-cro-alert-fine{font-size:0.73rem;color:#5D7390;margin-top:8px;display:block;}',
      '.is-cro-mobile-cta{display:none;}',
      '@media (max-width:860px){',
      '  .is-cro-datebar-grid{grid-template-columns:1fr 1fr;}',
      '  .is-cro-datebar-grid .is-cro-field:last-child{grid-column:1 / -1;}',
      '  .is-cro-mobile-cta{position:fixed;left:0;right:0;bottom:0;z-index:940;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(255,255,255,0.97);backdrop-filter:blur(12px);border-top:1px solid #D4E4F7;box-shadow:0 -8px 24px rgba(14,31,58,0.12);transition:transform 220ms ease;font-family:"Noto Sans Hebrew","Plus Jakarta Sans",sans-serif;}',
      '  .is-cro-mobile-cta.is-hidden{transform:translateY(120%);pointer-events:none;}',
      '  .is-cro-mobile-meta{display:flex;flex-direction:column;min-width:0;}',
      '  .is-cro-mobile-price{font-size:0.96rem;font-weight:800;color:#0E1F3A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '  .is-cro-mobile-sub{font-size:0.72rem;color:#526A8A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '  .is-cro-mobile-btn{flex-shrink:0;display:inline-flex;align-items:center;gap:6px;padding:11px 16px;border-radius:12px;background:linear-gradient(135deg,#0D63E5,#0949B2);color:#FFFFFF !important;font-size:0.86rem;font-weight:800;text-decoration:none !important;box-shadow:0 4px 14px rgba(13,99,229,0.28);}',
      '  body.has-cro-mobile-bar{padding-bottom:74px;}',
      '}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'isCroStyles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ── 3. Sync Every Stay22 Link With Dates, Guests & Page Campaign ─────────
  function syncStay22Links(state) {
    var slug = pageSlug();
    var links = document.querySelectorAll('a[href*="stay22.com/allez/"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      try {
        var u = new URL(a.getAttribute('href'), window.location.origin);
        if (state.checkin) u.searchParams.set('checkin', state.checkin);
        if (state.checkout) u.searchParams.set('checkout', state.checkout);
        if (state.adults) u.searchParams.set('adults', String(state.adults));
        if (!u.searchParams.get('campaign')) {
          u.searchParams.set('campaign', 'cro_' + slug);
        }
        a.setAttribute('href', u.toString());
      } catch (e) {}
    }
    var mobBtn = document.getElementById('isCroMobileBtn');
    if (mobBtn) {
      var src = document.getElementById('hpBookingBtn') || document.querySelector('a[href*="stay22.com/allez/booking"]');
      if (src && src.getAttribute('href')) {
        mobBtn.setAttribute('href', src.getAttribute('href'));
      }
    }
  }

  // ── 4. Synced Date & Guests Bar on Guides, Comparisons & Weekly Posts ────
  function mountGuideDateBar(state) {
    if (document.getElementById('hpCheckin') || document.getElementById('inDate') || document.getElementById('search-checkin')) {
      return;
    }
    if (!document.querySelector('a[href*="stay22.com/allez/"]')) return;
    if (path === '/' || path === '/he/' || path === '/he/index.html' || path === '/index.html') return;

    var main = document.querySelector('main');
    if (!main) return;

    var bar = document.createElement('section');
    bar.className = 'is-cro-datebar';
    bar.id = 'isCroDateBar';
    bar.setAttribute('aria-label', isHe ? 'בחירת תאריכים להשוואת מחיר חי' : 'Select dates for live price comparison');

    var guestsOpts = [1, 2, 3, 4, 5, 6].map(function (n) {
      var lbl = isHe ? (n === 1 ? 'אורח 1' : n + ' אורחים') : (n === 1 ? '1 guest' : n + ' guests');
      return '<option value="' + n + '"' + (n === state.adults ? ' selected' : '') + '>' + lbl + '</option>';
    }).join('');

    bar.innerHTML =
      '<div class="is-cro-datebar-head">' +
        '<div class="is-cro-datebar-title">' + (isHe ? '📅 בדקו מחיר חי לתאריכים שלכם בכל המלונות בעמוד' : '📅 Check live rates for your exact dates across this guide') + '</div>' +
        '<span class="is-cro-sync-pill" id="isCroSyncPill">' + (isHe ? '✓ Booking ו-Expedia מסונכרנים' : '✓ Booking & Expedia synced') + '</span>' +
      '</div>' +
      '<div class="is-cro-datebar-grid">' +
        '<div class="is-cro-field"><label for="croCheckin">' + (isHe ? 'צ׳ק-אין' : 'Check-in') + '</label><input type="date" id="croCheckin" value="' + state.checkin + '" min="' + todayIso() + '" /></div>' +
        '<div class="is-cro-field"><label for="croCheckout">' + (isHe ? 'צ׳ק-אאוט' : 'Check-out') + '</label><input type="date" id="croCheckout" value="' + state.checkout + '" min="' + addDays(state.checkin, 1) + '" /></div>' +
        '<div class="is-cro-field"><label for="croAdults">' + (isHe ? 'אורחים' : 'Guests') + '</label><select id="croAdults">' + guestsOpts + '</select></div>' +
      '</div>' +
      '<div class="is-cro-trust">' +
        (isHe
          ? '<span>✓ ביטול חינם ברוב החדרים</span><span>✓ ללא עמלת תיווך</span><span>✓ השוואה ישירה ב-Booking.com ו-Expedia</span>'
          : '<span>✓ Free cancellation on most rooms</span><span>✓ Zero booking markup</span><span>✓ Direct Booking.com &amp; Expedia rates</span>') +
      '</div>';

    var hero = main.querySelector('.ed-hero, .hp-head');
    if (hero && hero.parentNode === main) {
      hero.insertAdjacentElement('afterend', bar);
    } else {
      main.insertBefore(bar, main.firstChild);
    }

    var cin = document.getElementById('croCheckin');
    var cout = document.getElementById('croCheckout');
    var ad = document.getElementById('croAdults');
    var pill = document.getElementById('isCroSyncPill');

    function onDateChange() {
      var nextIn = cin.value || isoDateOffset(7);
      var nextOut = cout.value || addDays(nextIn, 3);
      if (nextOut <= nextIn) {
        nextOut = addDays(nextIn, 2);
        cout.value = nextOut;
      }
      cout.min = addDays(nextIn, 1);
      var nextState = { checkin: nextIn, checkout: nextOut, adults: parseInt(ad.value, 10) || 2 };
      saveDateState(nextState);
      syncStay22Links(nextState);
      if (pill) {
        pill.textContent = isHe
          ? '✓ עודכן ל-' + nextIn.slice(5) + ' עד ' + nextOut.slice(5)
          : '✓ Updated for ' + nextIn.slice(5) + ' to ' + nextOut.slice(5);
      }
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'cro_dates_synced', { page: pageSlug(), adults: nextState.adults });
      }
    }

    cin.addEventListener('change', onDateChange);
    cout.addEventListener('change', onDateChange);
    ad.addEventListener('change', onDateChange);
  }

  // ── 5. Stay Page Enhancements: Inline Trust Strip + Date Persistence + Live LiteAPI Rates ──
  function haversineKm(lat1, lng1, lat2, lng2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/^the\s+/, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\b(hotel|resort|spa|tel|aviv|jerusalem|eilat|dead|sea|israel|boutique|suites|by|isrotel|dan|fattal|brown)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findBestLiteMatch(curated, liveHotels) {
    if (!curated || !Array.isArray(liveHotels) || !liveHotels.length) return null;
    var targetBase = String(curated.nameEn || '').split('·')[0].trim().toLowerCase();
    var targetNorm = normName(targetBase);
    var targetTokens = targetNorm.split(' ').filter(function (w) { return w.length >= 3; });
    var best = null;
    var bestScore = 0;

    for (var i = 0; i < liveHotels.length; i++) {
      var h = liveHotels[i];
      if (!h || !h.livePriceIls || h.livePriceIls < 150) continue;
      var hName = String(h.nameEn || '').toLowerCase();
      var score = 0;
      if (targetBase && hName.indexOf(targetBase) >= 0) score += 100;
      if (targetTokens.length) {
        var hits = 0;
        for (var t = 0; t < targetTokens.length; t++) {
          if (hName.indexOf(targetTokens[t]) >= 0) hits++;
        }
        if (hits === targetTokens.length) score += 80;
        else if (hits > 0 && hits / targetTokens.length >= 0.6) score += 45;
      }
      if (curated.coords && h.coords) {
        var dist = haversineKm(curated.coords.lat, curated.coords.lng, h.coords.lat, h.coords.lng);
        if (dist < 0.18) score += 75;
        else if (dist < 0.35 && score >= 45) score += 35;
      }
      if (score > bestScore) {
        bestScore = score;
        best = h;
      }
    }
    return bestScore >= 75 ? best : null;
  }

  function enhanceStayPage(state) {
    var cin = document.getElementById('hpCheckin');
    var cout = document.getElementById('hpCheckout');
    var ad = document.getElementById('hpAdults');
    if (!cin || !cout) return;

    // Ensure Klook button on stay pages never exposes raw tp.media/r on initial load
    var klookBtn = document.getElementById('hpKlookBtn');
    if (klookBtn && /^https:\/\/tp\.media\/r\?/.test(klookBtn.getAttribute('href') || '')) {
      window.ISSetTpLink(klookBtn, klookBtn.getAttribute('href'));
    }

    // Wrap hpSyncBooking so date updates persist and keep Klook bot-safe
    if (typeof window.hpSyncBooking === 'function' && !window.hpSyncBooking.__croWrapped) {
      var origSync = window.hpSyncBooking;
      var wrapped = function () {
        origSync();
        var kb = document.getElementById('hpKlookBtn');
        if (kb && /^https:\/\/tp\.media\/r\?/.test(kb.getAttribute('href') || '')) {
          window.ISSetTpLink(kb, kb.getAttribute('href'));
        }
        var cur = {
          checkin: cin.value || state.checkin,
          checkout: cout.value || state.checkout,
          adults: ad ? (parseInt(ad.value, 10) || 2) : 2
        };
        if (cur.checkout <= cur.checkin) {
          cur.checkout = addDays(cur.checkin, 2);
          cout.value = cur.checkout;
        }
        saveDateState(cur);
        syncStay22Links(cur);
        hydrateLiveStayRate(cur);
      };
      wrapped.__croWrapped = true;
      window.hpSyncBooking = wrapped;
    }

    // Add trust micro-badges right inside .hp-sticky-book
    var otaStack = document.querySelector('.hp-sticky-book .hp-ota-stack');
    if (otaStack && !document.getElementById('isCroTrustInline')) {
      var trust = document.createElement('div');
      trust.id = 'isCroTrustInline';
      trust.className = 'is-cro-trust-inline';
      trust.innerHTML = isHe
        ? '<span>✓ ביטול חינם ברוב החדרים</span><span>✓ ללא עמלת תיווך</span><span>✓ אישור מיידי אצל הספק</span>'
        : '<span>✓ Free cancellation on most rooms</span><span>✓ Zero markup</span><span>✓ Instant confirmation</span>';
      otaStack.insertAdjacentElement('afterend', trust);
    }

    // Sync initial dates if saved state differs and query string didn't override
    var q = new URLSearchParams(window.location.search);
    if (!q.get('checkin') && state.checkin) cin.value = state.checkin;
    if (!q.get('checkout') && state.checkout) cout.value = state.checkout;
    if (!q.get('adults') && ad && state.adults) ad.value = String(state.adults);

    if (typeof window.hpSyncBooking === 'function') {
      window.hpSyncBooking();
    } else {
      hydrateLiveStayRate({ checkin: cin.value, checkout: cout.value, adults: ad ? parseInt(ad.value, 10) || 2 : 2 });
    }
  }

  var liveFetchSeq = 0;
  function hydrateLiveStayRate(dates) {
    var priceEl = document.querySelector('.hp-price-num');
    if (!priceEl || !dates || !dates.checkin || !dates.checkout) return;

    var seq = ++liveFetchSeq;
    var liveMatch = path.match(/^\/stay\/live\/(lp_[a-zA-Z0-9_-]+)\.html$/);
    var curatedMatch = path.match(/^\/(?:en\/)?stay\/([a-z0-9-]+)\.html$/);
    var isEnStay = path.indexOf('/en/stay/') === 0;

    function applyLivePrice(ilsPrice) {
      if (seq !== liveFetchSeq || !ilsPrice || ilsPrice < 150) return;
      var ilsNum = Math.round(Number(ilsPrice));
      var usdNum = Math.round(ilsNum / 3.65);
      priceEl.textContent = isEnStay
        ? '$' + usdNum.toLocaleString('en-US')
        : '₪' + ilsNum.toLocaleString('he-IL');

      var line = priceEl.closest('.hp-price-line');
      if (line) {
        var badge = document.getElementById('isCroLiveRateBadge');
        if (!badge) {
          badge = document.createElement('span');
          badge.id = 'isCroLiveRateBadge';
          badge.className = 'is-cro-live-badge';
          line.appendChild(badge);
        }
        badge.textContent = isEnStay
          ? '● Live rate for your dates (~₪' + ilsNum.toLocaleString('en-US') + ')'
          : '● מחיר חי לתאריכים שלכם (~$' + usdNum + ')';
      }

      var mobPrice = document.getElementById('isCroMobilePrice');
      if (mobPrice) {
        mobPrice.textContent = isEnStay
          ? 'From $' + usdNum + ' / night (live)'
          : 'החל מ-₪' + ilsNum.toLocaleString('he-IL') + ' ללילה (מחיר חי)';
      }
    }

    if (liveMatch) {
      var hid = liveMatch[1];
      fetch('/api/hotels?hotelId=' + encodeURIComponent(hid) +
        '&checkin=' + encodeURIComponent(dates.checkin) +
        '&checkout=' + encodeURIComponent(dates.checkout) +
        '&adults=' + encodeURIComponent(dates.adults || 2))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && data.hotel && data.hotel.livePriceIls) {
            applyLivePrice(data.hotel.livePriceIls);
          }
        })
        .catch(function () {});
      return;
    }

    if (curatedMatch && Array.isArray(window.IS_STAYS)) {
      var stayId = curatedMatch[1];
      var st = window.IS_STAYS.find(function (x) { return x.id === stayId; });
      if (!st || !st.city) return;
      fetch('/api/hotels?city=' + encodeURIComponent(st.city) +
        '&rates=1&checkin=' + encodeURIComponent(dates.checkin) +
        '&checkout=' + encodeURIComponent(dates.checkout) +
        '&adults=' + encodeURIComponent(dates.adults || 2))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !Array.isArray(data.hotels)) return;
          var matched = findBestLiteMatch(st, data.hotels);
          if (matched && matched.livePriceIls) {
            applyLivePrice(matched.livePriceIls);
          }
        })
        .catch(function () {});
    }
  }

  // ── 6. Lightweight Price-Drop / Deal Alert Box ───────────────────────────
  function mountPriceAlertBox(state) {
    if (path === '/' || path === '/he/' || path === '/he/index.html' || path === '/index.html' ||
        /\/(shortlist|privacy|contact|about)\.html$/i.test(path)) {
      return;
    }
    var main = document.querySelector('main');
    if (!main || document.getElementById('isPriceAlertBox')) return;
    if (!document.querySelector('a[href*="stay22.com/allez/"]')) return;

    var h1 = document.querySelector('h1');
    var hotelOrGuide = h1 ? h1.textContent.trim().slice(0, 90) : 'IsraelStay';

    var box = document.createElement('section');
    box.id = 'isPriceAlertBox';
    box.className = 'is-cro-alert';
    box.setAttribute('aria-label', isHe ? 'התראת ירידת מחיר' : 'Price drop alert');

    var alreadySent = '';
    try {
      alreadySent = localStorage.getItem(ALERT_STORAGE_KEY + '_' + pageSlug()) || '';
    } catch (e) {}

    box.innerHTML =
      '<h3>' + (isHe ? '🔔 רוצים התראה כשהמחיר יורד לתאריכים שלכם?' : '🔔 Want a price-drop alert for these dates?') + '</h3>' +
      '<p>' + (isHe
        ? 'השאירו מייל ונעדכן אתכם כשמופיע מבצע או ירידת מחיר משמעותית עבור ' + hotelOrGuide + '.'
        : 'Leave your email and we will alert you if rates drop or seasonal deals open for ' + hotelOrGuide + '.') + '</p>' +
      '<form class="is-cro-alert-form" id="isCroAlertForm">' +
        '<input type="email" id="isCroAlertEmail" required autocomplete="email" placeholder="' + (isHe ? 'האימייל שלכם (למשל name@gmail.com)' : 'Your email (e.g. you@example.com)') + '" />' +
        '<button type="submit" id="isCroAlertSubmit">' + (isHe ? 'שלחו לי התראת מחיר' : 'Get price alert') + '</button>' +
      '</form>' +
      '<div class="is-cro-alert-msg" id="isCroAlertMsg" role="status" aria-live="polite"></div>' +
      '<span class="is-cro-alert-fine">' + (isHe ? 'ללא ספאם · הסרה בלחיצה אחת בכל עת · מעקב מותאם לתאריכים שבחרתם.' : 'Zero spam · One-click unsubscribe anytime · Tracked to your selected dates.') + '</span>';

    main.appendChild(box);

    var form = document.getElementById('isCroAlertForm');
    var emailInput = document.getElementById('isCroAlertEmail');
    var submitBtn = document.getElementById('isCroAlertSubmit');
    var msgEl = document.getElementById('isCroAlertMsg');

    if (alreadySent && msgEl) {
      msgEl.className = 'is-cro-alert-msg ok';
      msgEl.textContent = isHe ? '✓ נרשמתם כבר להתראת מחיר בעמוד זה.' : '✓ You are already subscribed to price alerts for this page.';
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = (emailInput.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        msgEl.className = 'is-cro-alert-msg err';
        msgEl.textContent = isHe ? 'נא להזין כתובת מייל תקינה.' : 'Please enter a valid email address.';
        return;
      }
      var curDates = loadDateState();
      var cinEl = document.getElementById('hpCheckin') || document.getElementById('croCheckin');
      var coutEl = document.getElementById('hpCheckout') || document.getElementById('croCheckout');
      var adEl = document.getElementById('hpAdults') || document.getElementById('croAdults');

      submitBtn.disabled = true;
      submitBtn.textContent = isHe ? 'שומר התראה...' : 'Saving alert...';
      msgEl.textContent = '';

      fetch('/api/price-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          hotelName: hotelOrGuide,
          pageUrl: path,
          checkin: (cinEl && cinEl.value) || curDates.checkin,
          checkout: (coutEl && coutEl.value) || curDates.checkout,
          adults: (adEl && parseInt(adEl.value, 10)) || curDates.adults,
          lang: isHe ? 'he' : 'en'
        })
      })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok, body: j }; }); })
        .then(function (out) {
          if (out.ok && out.body && out.body.ok) {
            msgEl.className = 'is-cro-alert-msg ok';
            msgEl.textContent = isHe
              ? '✓ מעולה! נעדכן אתכם במייל אם המחיר יירד לתאריכים שבחרתם.'
              : '✓ Saved! We will email you if rates drop for your dates.';
            emailInput.value = '';
            try { localStorage.setItem(ALERT_STORAGE_KEY + '_' + pageSlug(), '1'); } catch (e) {}
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'price_alert_signup', { page: pageSlug(), lang: isHe ? 'he' : 'en' });
            }
          } else {
            throw new Error((out.body && out.body.error) || 'Failed');
          }
        })
        .catch(function () {
          msgEl.className = 'is-cro-alert-msg err';
          msgEl.textContent = isHe ? 'לא הצלחנו לשמור כרגע. נסו שוב בעוד רגע.' : 'Could not save alert right now. Please try again.';
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = isHe ? 'שלחו לי התראת מחיר' : 'Get price alert';
        });
    });
  }

  // ── 7. Sticky Bottom Mobile CTA Bar (<= 860px) ───────────────────────────
  function mountMobileStickyCta() {
    if (path === '/' || path === '/he/' || path === '/he/index.html' || path === '/index.html' ||
        /\/(shortlist|privacy|contact|about)\.html$/i.test(path)) {
      return;
    }
    var primaryLink = document.getElementById('hpBookingBtn') || document.querySelector('a[href*="stay22.com/allez/booking"]');
    if (!primaryLink || document.getElementById('isCroMobileCta')) return;

    var priceEl = document.querySelector('.hp-price-num');
    var h1 = document.querySelector('h1');
    var titleText = priceEl
      ? (isHe ? 'החל מ-' + priceEl.textContent.trim() + ' ללילה' : 'From ' + priceEl.textContent.trim() + ' / night')
      : (h1 ? h1.textContent.trim().split(':')[0].slice(0, 32) : (isHe ? 'השוואת מחיר חי' : 'Compare live rates'));

    var bar = document.createElement('div');
    bar.id = 'isCroMobileCta';
    bar.className = 'is-cro-mobile-cta is-hidden';
    bar.innerHTML =
      '<div class="is-cro-mobile-meta">' +
        '<span class="is-cro-mobile-price" id="isCroMobilePrice">' + titleText.replace(/</g, '&lt;') + '</span>' +
        '<span class="is-cro-mobile-sub">' + (isHe ? 'ביטול חינם ברוב החדרים · ללא עמלה' : 'Free cancellation · Direct rate') + '</span>' +
      '</div>' +
      '<a id="isCroMobileBtn" class="is-cro-mobile-btn" href="' + primaryLink.getAttribute('href') + '" target="_blank" rel="nofollow sponsored noopener">' +
        (isHe ? 'מחיר ב-Booking ↗' : 'Check Booking ↗') +
      '</a>';

    document.body.appendChild(bar);
    document.body.classList.add('has-cro-mobile-bar');

    var mobBtn = document.getElementById('isCroMobileBtn');
    if (mobBtn) {
      mobBtn.addEventListener('click', function () {
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'affiliate_click', { partner: 'stay22_booking', placement: 'mobile_sticky_cta', page: pageSlug() });
        }
      });
    }

    var hiddenByTarget = false;
    function updateVis() {
      var scrolledEnough = window.scrollY > 220;
      if (scrolledEnough && !hiddenByTarget) bar.classList.remove('is-hidden');
      else bar.classList.add('is-hidden');
    }

    if ('IntersectionObserver' in window) {
      var visibleSet = new Set();
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) visibleSet.add(entry.target);
          else visibleSet.delete(entry.target);
        });
        hiddenByTarget = visibleSet.size > 0;
        updateVis();
      }, { threshold: 0.1 });

      ['.hp-sticky-book', 'footer', '#isPriceAlertBox'].forEach(function (sel) {
        var el = document.querySelector(sel);
        if (el) obs.observe(el);
      });
    }

    window.addEventListener('scroll', updateVis, { passive: true });
    updateVis();
  }

  function boot() {
    injectStyles();
    var state = loadDateState();
    mountGuideDateBar(state);
    enhanceStayPage(state);
    syncStay22Links(state);
    mountPriceAlertBox(state);
    mountMobileStickyCta();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
