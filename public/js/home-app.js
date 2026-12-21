/* IsraelStay Production Homepage Interactive Controller (shared by /he/ RTL and / LTR) */
(function () {
  window.__IS_HOME_APP__ = true;
  var IS_HE = (document.documentElement.lang || 'he').indexOf('he') === 0;
  var STAYS = window.IS_STAYS || [];
  var DESTS = window.IS_DESTS || [];

  function defaultDate(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  var S = {
    topTab: 'stays',
    mapMode: false,
    openPop: null,
    destFilter: 'all',
    vibeFilter: 'all',
    aiMood: 'beach',
    aiActive: false,
    aiSummaryText: '',
    checkin: defaultDate(7),
    checkout: defaultDate(10),
    dateLabel: '',
    adults: 2,
    kids: 0,
    shabbat: false,
    photoIdx: {},
    activePinId: 'dan-tlv'
  };

  function formatShortRange(cin, cout) {
    if (!cin || !cout) return IS_HE ? 'בחרו תאריכים' : 'Add dates';
    try {
      var a = new Date(cin + 'T12:00:00');
      var b = new Date(cout + 'T12:00:00');
      var loc = IS_HE ? 'he-IL' : 'en-US';
      var opt = { day: 'numeric', month: 'short' };
      return a.toLocaleDateString(loc, opt) + ' - ' + b.toLocaleDateString(loc, opt);
    } catch (e) { return cin + ' - ' + cout; }
  }
  S.dateLabel = formatShortRange(S.checkin, S.checkout);

  // Restore saved search from query params (e.g. /he/?dest=eilat&vibe=family&adults=2&kids=2&shabbat=1)
  (function applyUrlParams() {
    try {
      var q = new URLSearchParams(window.location.search);
      if (q.get('dest')) S.destFilter = q.get('dest');
      if (q.get('vibe')) S.vibeFilter = q.get('vibe');
      if (q.get('checkin')) S.checkin = q.get('checkin');
      if (q.get('checkout')) S.checkout = q.get('checkout');
      if (q.get('adults')) S.adults = Math.max(1, parseInt(q.get('adults'), 10) || 2);
      if (q.get('kids')) S.kids = Math.max(0, parseInt(q.get('kids'), 10) || 0);
      if (q.get('shabbat') === '1') S.shabbat = true;
      if (q.get('mode') === 'map') { S.mapMode = true; S.topTab = 'map'; }
      if (q.get('mode') === 'ai') { S.topTab = 'ai'; }
      S.dateLabel = formatShortRange(S.checkin, S.checkout);
    } catch (e) {}
  })();

  var FILTERS = [
    { id: 'all', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M12 3l2.2 6.2L20.5 11.5l-6.3 2.3L12 20l-2.2-6.2L3.5 11.5l6.3-2.3L12 3z"/></svg>', he: 'הכל', en: 'All stays' },
    { id: 'beach', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M2 15c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/><path d="M2 19c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0"/><circle cx="12" cy="8" r="3"/></svg>', he: 'קו ראשון לים', en: 'Beachfront' },
    { id: 'boutique', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 20h16M6 20V10a6 6 0 0 1 12 0v10M10 20v-5a2 2 0 0 1 4 0v5"/></svg>', he: 'בוטיק מעוצב', en: 'Boutique' },
    { id: 'family', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.2"/><path d="M3 20a6 6 0 0 1 12 0M15 20a4.5 4.5 0 0 1 6 0"/></svg>', he: 'משפחות וילדים', en: 'Family' },
    { id: 'spa', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M12 3c4 4 6 7.2 6 10.5a6 6 0 1 1-12 0C6 10.2 8 7 12 3z"/></svg>', he: 'ספא ורוגע', en: 'Spa' },
    { id: 'shabbat', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M6 20h12"/></svg>', he: 'שבת וכשרות', en: 'Kosher & Shabbat' },
    { id: 'rooftop', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M3 17h18M5 17v-5h14v5M12 4v5M9 7l3-3 3 3"/></svg>', he: 'בריכת גג', en: 'Rooftop pool' },
    { id: 'nature', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l6 9h-4l4 6H6l4-6H6l6-9z"/><path d="M12 18v3"/></svg>', he: 'צפון וטבע', en: 'Galilee' },
    { id: 'all-inclusive', icon: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M4 11a8 8 0 0 1 16 0v2H4v-2z"/><path d="M2 16h20M12 3v2"/></svg>', he: 'חצי פנסיון', en: 'Half-Board' }
  ];

  var AI_MOODS = [
    { id: 'beach', he: 'חוף וים בתל אביב/אילת', en: 'Beach & sea escape' },
    { id: 'boutique', he: 'בוטיק שקט לזוג', en: 'Quiet couple boutique' },
    { id: 'family', he: 'משפחה עם ילדים', en: 'Family with kids' },
    { id: 'spa', he: 'ספא, מדבר ורוגע', en: 'Desert spa reset' },
    { id: 'shabbat', he: 'סופ״ש שבת וכשרות', en: 'Kosher Shabbat stay' }
  ];

  function showToast(msg) {
    var t = document.getElementById('isToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'isToast';
      t.className = 'is-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function partnerUrl(st, sub) {
    return window.buildIsraelStayUrl({
      destination: st.nameEn.split('·')[0].trim(),
      checkin: S.checkin,
      checkout: S.checkout,
      adults: S.adults,
      subId: sub || ('home_' + st.id)
    });
  }

  function isSaved(id) {
    return window.ISAccount ? window.ISAccount.isHotelSaved(id) : false;
  }

  function getFiltered() {
    return STAYS.filter(function (st) {
      if (S.destFilter !== 'all' && st.city !== S.destFilter) return false;
      if (S.vibeFilter !== 'all' && st.tags.indexOf(S.vibeFilter) === -1) return false;
      if (S.shabbat && st.tags.indexOf('shabbat') === -1) return false;
      return true;
    });
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stayCardHTML(st) {
    var saved = isSaved(st.id);
    var pIdx = S.photoIdx[st.id] || 0;
    var priceText = IS_HE ? ('מ-₪' + st.price.toLocaleString('he-IL')) : ('From $' + Math.round(st.price / 3.65));
    var nightText = IS_HE ? 'ללילה · בדיקת מחיר חי' : '/ night · live rate';

    return '<article class="stay-card" onclick="ISHome.openStay(\'' + st.id + '\')" onmouseenter="ISHome.highlightPin(\'' + st.id + '\')">' +
      '<div class="photo-box">' +
        '<img src="' + st.photos[pIdx] + '" alt="' + esc(IS_HE ? st.nameHe : st.nameEn) + '" loading="lazy" />' +
        '<span class="card-pill">' + esc(IS_HE ? st.badgeHe : st.badgeEn) + '</span>' +
        '<button type="button" class="card-heart ' + (saved ? 'saved' : '') + '" onclick="ISHome.toggleHeart(event,\'' + st.id + '\')" aria-label="' + (IS_HE ? 'שמור מלון' : 'Save stay') + '">' +
          '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>' +
        '</button>' +
        (st.photos.length > 1 ? (
          '<button type="button" class="photo-nav prev" onclick="ISHome.cyclePhoto(event,\'' + st.id + '\',-1)" aria-label="Previous">‹</button>' +
          '<button type="button" class="photo-nav next" onclick="ISHome.cyclePhoto(event,\'' + st.id + '\',1)" aria-label="Next">›</button>' +
          '<div class="photo-dots">' + st.photos.map(function (_, i) { return '<span class="p-dot ' + (i === pIdx ? 'on' : '') + '"></span>'; }).join('') + '</div>'
        ) : '') +
      '</div>' +
      '<div class="card-meta-top"><div class="card-title">' + esc(IS_HE ? st.nameHe : st.nameEn) + '</div><div class="card-rating">★ ' + st.rating + '</div></div>' +
      '<div class="card-sub">' + esc(IS_HE ? st.subHe : st.subEn) + '</div>' +
      '<div class="card-price-row"><strong>' + priceText + '</strong> ' + nightText + '</div>' +
    '</article>';
  }

  function renderHeaderAuth(accState) {
    var badge = document.getElementById('savedBadge');
    if (badge) badge.textContent = String((accState.hotels || []).length);
    var authBtn = document.getElementById('headerAuthBtn');
    if (!authBtn) return;
    if (accState.user) {
      var first = (accState.user.displayName || accState.user.email || 'U').split(' ')[0];
      authBtn.className = 'util-pill auth-signed';
      authBtn.innerHTML = '<span>●</span><span>' + esc(first) + '</span>';
    } else {
      authBtn.className = 'util-pill auth-primary';
      authBtn.innerHTML = '<span>' + (IS_HE ? 'התחברות' : 'Sign in') + '</span>';
    }
  }

  function renderAll() {
    var he = IS_HE;
    document.getElementById('tabStays').classList.toggle('active', S.topTab === 'stays');
    document.getElementById('tabMap').classList.toggle('active', S.topTab === 'map');
    document.getElementById('tabAi').classList.toggle('active', S.topTab === 'ai');

    var isAiTab = S.topTab === 'ai';
    document.getElementById('searchPill').style.display = isAiTab ? 'none' : '';
    document.getElementById('aiShell').classList.toggle('show', isAiTab);
    document.body.classList.toggle('map-open', S.mapMode);

    var destObj = DESTS.find(function (d) { return d.id === S.destFilter; }) || DESTS[0];
    var valW = document.getElementById('valWhere');
    valW.textContent = S.destFilter === 'all' ? (he ? 'חיפוש עיר או שכונה בישראל' : 'Search Israeli cities & areas') : (he ? destObj.he : destObj.en);
    valW.classList.toggle('filled', S.destFilter !== 'all');

    var valWhen = document.getElementById('valWhen');
    valWhen.textContent = S.dateLabel;
    valWhen.classList.add('filled');

    var guestStr = he
      ? (S.adults + ' מבוגרים' + (S.kids ? ', ' + S.kids + ' ילדים' : '') + (S.shabbat ? ' · כשר' : ''))
      : (S.adults + ' adults' + (S.kids ? ', ' + S.kids + ' kids' : '') + (S.shabbat ? ' · Kosher' : ''));
    document.getElementById('valWho').textContent = guestStr;
    document.getElementById('valWho').classList.add('filled');
    document.getElementById('cntAdults').textContent = S.adults;
    document.getElementById('cntKids').textContent = S.kids;
    document.getElementById('chkShabbat').checked = S.shabbat;
    document.getElementById('inDate').value = S.checkin;
    document.getElementById('outDate').value = S.checkout;

    document.getElementById('mobSearchTitle').textContent = S.destFilter === 'all' ? (he ? 'לאן נוסעים בישראל?' : 'Where in Israel?') : (he ? destObj.he : destObj.en);
    document.getElementById('mobSearchSub').textContent = S.dateLabel + ' · ' + guestStr;

    document.getElementById('destPopList').innerHTML = DESTS.map(function (d) {
      return '<button type="button" class="dest-item" onclick="ISHome.pickDest(\'' + d.id + '\')">' +
        '<img src="' + d.img + '" class="dest-thumb" alt="' + esc(he ? d.he : d.en) + '" loading="eager" />' +
        '<div><strong>' + esc(he ? d.he : d.en) + '</strong><span>' + esc(he ? d.subHe : d.subEn) + '</span></div>' +
      '</button>';
    }).join('');

    var flexOpts = he
      ? [['סופ״ש הקרוב', 3, 5], ['3 לילות באמצע שבוע', 7, 10], ['חופשה בחודש הבא', 30, 34]]
      : [['This weekend', 3, 5], ['3 midweek nights', 7, 10], ['Next month escape', 30, 34]];
    document.getElementById('flexGrid').innerHTML = flexOpts.map(function (o) {
      return '<button type="button" class="month-card ' + (S.dateLabel === o[0] ? 'on' : '') + '" onclick="ISHome.pickFlex(\'' + esc(o[0]) + '\',' + o[1] + ',' + o[2] + ')">' + esc(o[0]) + '</button>';
    }).join('');

    document.getElementById('aiMoodChips').innerHTML = AI_MOODS.map(function (m) {
      return '<button type="button" class="ai-mood ' + (S.aiMood === m.id ? 'on' : '') + '" onclick="ISHome.pickAiMood(\'' + m.id + '\')">' + esc(he ? m.he : m.en) + '</button>';
    }).join('');

    document.getElementById('filterStrip').innerHTML = FILTERS.map(function (f) {
      return '<button type="button" class="f-chip ' + (S.vibeFilter === f.id ? 'on' : '') + '" onclick="ISHome.pickVibe(\'' + f.id + '\')">' +
        f.icon + '<span>' + esc(he ? f.he : f.en) + '</span></button>';
    }).join('');

    document.getElementById('mapToggleTop').classList.toggle('on', S.mapMode);
    document.getElementById('lblMapTop').textContent = S.mapMode ? (he ? 'חזרה לרשימה' : 'Show list') : (he ? 'תצוגת מפה ושכונות' : 'Show map');
    document.getElementById('lblFloatMap').textContent = S.mapMode ? (he ? 'הצג רשימה' : 'Show list') : (he ? 'הצג מפה' : 'Show map');

    var filtered = getFiltered();
    var hasFilter = S.destFilter !== 'all' || S.vibeFilter !== 'all' || S.shabbat || S.aiActive;
    var ribbon = document.getElementById('aiRibbon');
    ribbon.classList.toggle('show', hasFilter);
    if (hasFilter) {
      var moodObj = AI_MOODS.find(function (m) { return m.id === S.aiMood; }) || AI_MOODS[0];
      document.getElementById('aiRibbonText').textContent = S.aiActive
        ? (S.aiSummaryText || (he ? ('✦ התאמת AI: נמצאו ' + filtered.length + ' מלונות שמתאימים בול ל-"' + moodObj.he + '" (' + guestStr + ')') : ('✦ AI Match: ' + filtered.length + ' curated stays for "' + moodObj.en + '" (' + guestStr + ')')))
        : (he ? ('מציג ' + filtered.length + ' מלונות מאומתים לפי הסינון שבחרתם') : ('Showing ' + filtered.length + ' verified stays matching your filters'));
    }

    var browseEl = document.getElementById('browseView');
    var splitEl = document.getElementById('splitView');
    browseEl.style.display = S.mapMode ? 'none' : 'block';
    splitEl.classList.toggle('show', S.mapMode);

    if (!S.mapMode) {
      if (hasFilter) {
        browseEl.innerHTML = !filtered.length
          ? '<div style="text-align:center;padding:56px 20px;color:var(--muted);"><p style="font-size:1.05rem;margin-bottom:14px;">' + (he ? 'לא נמצאו מלונות בשילוב הסינונים הזה.' : 'No stays match this exact combination.') + '</p><button type="button" class="search-go" onclick="ISHome.clearFilters()">' + (he ? 'אפס סינונים' : 'Reset filters') + '</button></div>'
          : '<section class="city-row"><div class="cards-grid">' + filtered.map(stayCardHTML).join('') + '</div></section>';
      } else {
        var sections = [
          { key: 'tel-aviv', title: he ? 'קו ראשון לים ובוטיק נבחר בתל אביב' : 'Beachfront & boutique stays in Tel Aviv', list: STAYS.filter(function (x) { return x.city === 'tel-aviv'; }) },
          { key: 'jerusalem', title: he ? 'הפנינים הכי מבוקשות בירושלים' : 'Top-rated stays in Jerusalem', list: STAYS.filter(function (x) { return x.city === 'jerusalem'; }) },
          { key: 'all', title: he ? 'שמש, ספא וטבע: אילת, ים המלח והגליל' : 'Sun, spa & nature: Eilat, Dead Sea & Galilee', list: STAYS.filter(function (x) { return ['eilat', 'dead-sea', 'galilee'].indexOf(x.city) >= 0; }) }
        ];
        browseEl.innerHTML = sections.map(function (sec) {
          return '<section class="city-row"><div class="row-head">' +
            '<h2 class="row-title" onclick="ISHome.openMapFor(\'' + sec.key + '\')"><span>' + esc(sec.title) + '</span><span class="chev">' + (he ? '‹' : '›') + '</span></h2>' +
            '<button type="button" class="row-map-btn" onclick="ISHome.openMapFor(\'' + sec.key + '\')">' +
              '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/></svg>' +
              '<span>' + (he ? 'על המפה' : 'Map view') + '</span>' +
            '</button></div><div class="cards-grid">' + sec.list.map(stayCardHTML).join('') + '</div></section>';
        }).join('');
      }
    } else {
      var mapList = filtered.length ? filtered : STAYS;
      var activePin = mapList.find(function (x) { return x.id === S.activePinId; }) || mapList[0];
      S.activePinId = activePin.id;
      document.getElementById('splitCards').innerHTML = mapList.map(stayCardHTML).join('');
      renderSplitMap(mapList, activePin);
    }
  }

  function renderMapPopup(activePin) {
    var he = IS_HE;
    var popEl = document.getElementById('gmapPopup');
    if (!popEl || !activePin) return;
    var gmUrl = window.buildGoogleMapsUrl ? window.buildGoogleMapsUrl(activePin) : 'https://maps.google.com';
    popEl.innerHTML =
      '<img src="' + activePin.photos[0] + '" alt="" onclick="ISHome.openStay(\'' + activePin.id + '\')" />' +
      '<div style="min-width:0;flex:1;" onclick="ISHome.openStay(\'' + activePin.id + '\')">' +
        '<div style="font-size:0.74rem;color:var(--blue);font-weight:700;">' + esc(he ? activePin.badgeHe : activePin.badgeEn) + ' · ★ ' + activePin.rating + '</div>' +
        '<div style="font-size:0.9rem;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(he ? activePin.nameHe : activePin.nameEn) + '</div>' +
        '<div style="font-size:0.77rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(he ? activePin.subHe : activePin.subEn) + '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;flex-shrink:0;">' +
        '<button type="button" onclick="ISHome.openStay(\'' + activePin.id + '\')" style="border:0;background:var(--blue);color:#fff;padding:5px 11px;border-radius:999px;font-size:0.76rem;font-weight:700;cursor:pointer;">' + (he ? 'פרטים' : 'Details') + '</button>' +
        '<a href="' + esc(gmUrl) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="font-size:0.71rem;font-weight:700;color:var(--azure);text-decoration:none;">Google Maps ↗</a>' +
      '</div>';
  }

  function renderSplitMap(mapList, activePin) {
    var he = IS_HE;
    var sticky = document.getElementById('mapSticky');
    var mapCities = [
      ['all', he ? 'כל ישראל' : 'All Israel'],
      ['tel-aviv', he ? 'תל אביב' : 'Tel Aviv'],
      ['jerusalem', he ? 'ירושלים' : 'Jerusalem'],
      ['eilat', he ? 'אילת' : 'Eilat'],
      ['dead-sea', he ? 'ים המלח' : 'Dead Sea'],
      ['galilee', he ? 'הגליל' : 'Galilee']
    ];

    // Preserve persistent #gmapCanvas so Google Maps doesn't reload or flicker on every state change!
    if (!document.getElementById('gmapCanvas')) {
      sticky.innerHTML =
        '<div id="gmapCanvas" class="gmap-canvas"></div>' +
        '<div class="map-city-bar" id="gmapCityBar"></div>' +
        '<div class="map-popup" id="gmapPopup"></div>';
    }

    document.getElementById('gmapCityBar').innerHTML = mapCities.map(function (c) {
      return '<button type="button" class="map-city-btn ' + (S.destFilter === c[0] ? 'on' : '') + '" onclick="ISHome.pickDest(\'' + c[0] + '\')">' + esc(c[1]) + '</button>';
    }).join('');
    renderMapPopup(activePin);

    var canvas = document.getElementById('gmapCanvas');
    if (window.ISGoogleMaps) {
      window.ISGoogleMaps.renderInto(canvas, {
        lang: he ? 'he' : 'en',
        stays: mapList,
        destFilter: S.destFilter,
        activePinId: activePin.id,
        onSelect: function (id) {
          S.activePinId = id;
          window.ISGoogleMaps.highlightPin(id, true);
          var chosen = mapList.find(function (x) { return x.id === id; });
          if (chosen) renderMapPopup(chosen);
        }
      }).then(function (ok) {
        if (!ok) renderSvgFallbackMap(canvas, mapList, activePin);
      });
    } else {
      renderSvgFallbackMap(canvas, mapList, activePin);
    }
  }

  function renderSvgFallbackMap(canvas, mapList, activePin) {
    var he = IS_HE;
    canvas.innerHTML =
      '<svg class="map-bg-svg" viewBox="0 0 100 100" preserveAspectRatio="none">' +
        '<rect width="100" height="100" fill="#CFE7F9"/>' +
        '<path d="M40 0 L84 0 L94 42 L85 74 L60 98 L44 96 L22 64 L24 34 Z" fill="#F8FBFF"/>' +
        '<ellipse cx="77" cy="58" rx="4.8" ry="10" fill="#7CC0F2"/>' +
        '<ellipse cx="67" cy="22" rx="3" ry="4.2" fill="#7CC0F2"/>' +
      '</svg>' +
      mapList.map(function (st) {
        return '<button type="button" class="price-pin ' + (st.id === activePin.id ? 'active' : '') + '" data-pin="' + st.id + '" style="left:' + st.map.x + '%;top:' + st.map.y + '%;" onclick="ISHome.selectPin(\'' + st.id + '\')">' +
          (he ? ('₪' + st.price.toLocaleString('he-IL')) : ('$' + Math.round(st.price / 3.65))) + '</button>';
      }).join('');
  }

  function renderPopovers() {
    var pill = document.getElementById('searchPill');
    if (pill) pill.classList.toggle('has-open', Boolean(S.openPop));
    ['where', 'when', 'who'].forEach(function (k) {
      var cap = k[0].toUpperCase() + k.slice(1);
      var sEl = document.getElementById('seg' + cap);
      var pEl = document.getElementById('pop' + cap);
      if (sEl) sEl.classList.toggle('open', S.openPop === k);
      if (pEl) pEl.classList.toggle('open', S.openPop === k);
    });
  }

  async function loadWeeklyPostsStrip() {
    var grid = document.getElementById('weeklyHomeGrid');
    if (!grid) return;
    try {
      var resp = await fetch('/api/weekly-posts?limit=3');
      if (!resp.ok) throw new Error('feed status ' + resp.status);
      var data = await resp.json();
      var posts = data.posts || [];
      if (!posts.length) return;
      grid.innerHTML = posts.map(function (p) {
        var dateTxt = p.publishedIso ? new Date(p.publishedIso).toLocaleDateString(IS_HE ? 'he-IL' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        return '<a class="weekly-card" href="/weekly-guide.html?slug=' + encodeURIComponent(p.slug) + '">' +
          '<img src="' + esc(p.coverImage || '/images/stays/dest-tlv.webp') + '" alt="' + esc(IS_HE ? p.titleHe : p.titleEn) + '" loading="lazy" />' +
          '<div class="weekly-card-body">' +
            '<div>' +
              '<div style="font-size:0.74rem;font-weight:700;color:var(--blue);margin-bottom:4px;">' + esc(IS_HE ? p.categoryHe : p.categoryEn) + ' · ' + esc(dateTxt) + '</div>' +
              '<h3>' + esc(IS_HE ? p.titleHe : p.titleEn) + '</h3>' +
              '<p style="margin-top:6px;">' + esc(IS_HE ? p.excerptHe : p.excerptEn) + '</p>' +
            '</div>' +
            '<div style="font-size:0.82rem;font-weight:700;color:var(--blue);">' + (IS_HE ? 'לקריאת המדריך השבועי ←' : 'Read weekly guide →') + '</div>' +
          '</div>' +
        '</a>';
      }).join('');
    } catch (e) {
      // Static fallback cards already in HTML remain cleanly visible
    }
  }

  function openStay(id) {
    var st = STAYS.find(function (x) { return x.id === id; });
    if (!st) return;
    var he = IS_HE;
    var saved = isSaved(st.id);
    var klookUrl = partnerUrl(st, 'modal_' + st.id);
    var s22Opts = {
      address: st.addrEn || (st.nameEn.split('·')[0].trim() + ', Israel'),
      checkin: S.checkin,
      checkout: S.checkout,
      adults: S.adults + S.kids,
      campaign: 'modal_' + st.id
    };
    var bookingUrl = window.buildStay22Url ? window.buildStay22Url('booking', s22Opts) : klookUrl;
    var expediaUrl = window.buildStay22Url ? window.buildStay22Url('expedia', s22Opts) : klookUrl;
    var guestsTxt = he ? (S.adults + ' מבוגרים' + (S.kids ? ' + ' + S.kids + ' ילדים' : '')) : (S.adults + ' adults' + (S.kids ? ' + ' + S.kids + ' kids' : ''));

    document.getElementById('modalCard').innerHTML =
      '<div class="modal-gallery">' +
        '<img src="' + st.photos[0] + '" alt="' + esc(he ? st.nameHe : st.nameEn) + '" />' +
        '<img src="' + (st.photos[1] || st.photos[0]) + '" alt="" />' +
        '<button type="button" class="modal-close" onclick="ISHome.closeModal()">✕</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">' +
          '<div>' +
            '<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:var(--blue-soft);color:var(--blue-dark);font-size:0.74rem;font-weight:700;margin-bottom:6px;">' + esc(he ? st.badgeHe : st.badgeEn) + '</span>' +
            '<h2 style="font-size:1.4rem;font-weight:800;margin-bottom:4px;">' + esc(he ? st.nameHe : st.nameEn) + '</h2>' +
            '<p style="font-size:0.88rem;color:var(--muted);">' + esc(he ? st.subHe : st.subEn) + ' · ★ ' + st.rating + '</p>' +
          '</div>' +
          '<button type="button" class="util-pill" onclick="ISHome.toggleHeart(event,\'' + st.id + '\');ISHome.openStay(\'' + st.id + '\');">' +
            '<span style="color:' + (saved ? 'var(--blue)' : 'var(--ink)') + ';">' + (saved ? '♥' : '♡') + '</span> ' +
            (he ? (saved ? 'נשמר' : 'שמור') : (saved ? 'Saved' : 'Save')) +
          '</button>' +
        '</div>' +
        '<div class="fact-grid">' +
          '<div class="fact-box"><strong>' + (he ? 'בסיס אירוח' : 'Board') + '</strong>' + esc(he ? st.boardHe : st.boardEn) + '</div>' +
          '<div class="fact-box"><strong>' + (he ? 'חניה' : 'Parking') + '</strong>' + esc(he ? st.parkingHe : st.parkingEn) + '</div>' +
          '<div class="fact-box"><strong>' + (he ? 'שבת וכשרות' : 'Shabbat & Kosher') + '</strong>' + esc(he ? st.shabbatHe : st.shabbatEn) + '</div>' +
        '</div>' +
        '<div class="honest-grid">' +
          '<div class="honest-box" style="background:var(--azure-soft);border-color:rgba(13,99,229,0.18);">' +
            '<strong style="color:var(--blue-dark);display:block;margin-bottom:4px;">✓ ' + (he ? 'למה אנחנו ממליצים' : 'Why we recommend it') + '</strong>' + esc(he ? st.proHe : st.proEn) +
          '</div>' +
          '<div class="honest-box" style="background:var(--sand);">' +
            '<strong style="color:var(--ink);display:block;margin-bottom:4px;">! ' + (he ? 'חשוב לדעת לפני הזמנה' : 'Honest trade-off') + '</strong>' + esc(he ? st.conHe : st.conEn) +
          '</div>' +
        '</div>' +
        '<div class="modal-cta-row">' +
          '<div>' +
            '<div style="font-size:0.78rem;color:var(--muted);">' + (he ? 'מסונכרן לחיפוש שלכם:' : 'Synced to your dates:') + ' ' + esc(S.dateLabel) + ' · ' + esc(guestsTxt) + '</div>' +
            '<div style="font-size:1.08rem;font-weight:800;">' + (he ? ('החל מ-₪' + st.price.toLocaleString('he-IL') + ' ללילה') : ('From $' + Math.round(st.price / 3.65) + ' / night')) + ' <span style="font-size:0.78rem;font-weight:400;color:var(--muted);">(' + (he ? 'השוואת מחירים חיים ב-3 ספקים' : 'compare live rates across 3 OTAs') + ')</span></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            '<a href="' + esc(bookingUrl) + '" target="_blank" rel="nofollow sponsored noopener" class="search-go" onclick="if(typeof trackEvent===\'function\')trackEvent(\'affiliate_click\',{partner:\'stay22_booking\',hotel:\'' + esc(st.id) + '\',placement:\'stay_modal\'});">' +
              (he ? 'בדיקת מחיר ב-Booking.com' : 'Check on Booking.com') +
            '</a>' +
            '<a href="' + esc(expediaUrl) + '" target="_blank" rel="nofollow sponsored noopener" class="util-pill" style="border-color:var(--blue);color:var(--blue-dark);font-weight:700;" onclick="if(typeof trackEvent===\'function\')trackEvent(\'affiliate_click\',{partner:\'stay22_expedia\',hotel:\'' + esc(st.id) + '\',placement:\'stay_modal\'});">Expedia ↗</a>' +
            '<a href="' + esc(klookUrl) + '" target="_blank" rel="nofollow sponsored noopener" class="util-pill" onclick="if(typeof trackEvent===\'function\')trackEvent(\'affiliate_click\',{partner:\'klook_hotels\',hotel:\'' + esc(st.id) + '\',placement:\'stay_modal\'});">Klook ↗</a>' +
            '<a href="' + esc(window.buildGoogleMapsUrl ? window.buildGoogleMapsUrl(st) : 'https://maps.google.com') + '" target="_blank" rel="noopener" class="util-pill">' +
              '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
              '<span>' + (he ? 'Google Maps' : 'Maps') + '</span>' +
            '</a>' +
          '</div>' +
        '</div>' +
        '<div style="margin-top:14px;padding:12px 14px;border-radius:14px;background:var(--sand);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:0.8rem;">' +
          '<strong style="color:var(--ink);">' + (he ? 'משלימים את הנסיעה:' : 'Add trip essentials:') + '</strong>' +
          '<div style="display:flex;flex-wrap:wrap;gap:12px;font-weight:700;color:var(--blue-dark);">' +
            '<a href="' + esc(window.buildTpPartnerLink('welcomePickups', st.city === 'jerusalem' ? 'https://www.welcomepickups.com/jerusalem/' : 'https://www.welcomepickups.com/tel-aviv/', 'modal_transfer_' + st.city)) + '" target="_blank" rel="nofollow sponsored noopener">' + (he ? 'הסעה מנתב״ג ↗' : 'Airport Transfer ↗') + '</a>' +
            '<a href="' + esc(window.buildTpPartnerLink('localrent', 'https://localrent.com/en/israel/', 'modal_car_' + st.city)) + '" target="_blank" rel="nofollow sponsored noopener">' + (he ? 'השכרת רכב ↗' : 'Car Rental ↗') + '</a>' +
            '<a href="' + esc(window.buildTpPartnerLink('airalo', 'https://www.airalo.com/israel-esim', 'modal_esim_' + st.city)) + '" target="_blank" rel="nofollow sponsored noopener">' + (he ? 'Israel eSIM ↗' : 'Israel eSIM ↗') + '</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.getElementById('modalBg').classList.add('open');
  }

  window.ISHome = {
    resetAll: function () { S.destFilter = 'all'; S.vibeFilter = 'all'; S.aiActive = false; S.aiSummaryText = ''; S.mapMode = false; S.topTab = 'stays'; S.openPop = null; renderPopovers(); renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    clearFilters: function () { S.destFilter = 'all'; S.vibeFilter = 'all'; S.aiActive = false; S.aiSummaryText = ''; S.shabbat = false; renderAll(); },
    switchTopTab: function (tab) { S.topTab = tab; S.openPop = null; renderPopovers(); if (tab === 'map') S.mapMode = true; else if (tab === 'stays') S.mapMode = false; renderAll(); },
    toggleMapMode: function () { S.mapMode = !S.mapMode; S.topTab = S.mapMode ? 'map' : 'stays'; S.openPop = null; renderPopovers(); renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    openMapFor: function (cityKey) { S.destFilter = cityKey; S.mapMode = true; S.topTab = 'map'; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    togglePop: function (name) { S.openPop = S.openPop === name ? null : name; renderPopovers(); },
    pickDest: function (id) { S.destFilter = id; S.openPop = null; renderPopovers(); renderAll(); },
    syncDates: function () {
      S.checkin = document.getElementById('inDate').value || S.checkin;
      S.checkout = document.getElementById('outDate').value || S.checkout;
      S.dateLabel = formatShortRange(S.checkin, S.checkout);
      renderAll();
    },
    pickFlex: function (lbl, off1, off2) {
      S.checkin = defaultDate(off1);
      S.checkout = defaultDate(off2);
      S.dateLabel = lbl;
      S.openPop = null;
      renderPopovers();
      renderAll();
    },
    stepGuest: function (type, delta) {
      if (type === 'adults') S.adults = Math.max(1, Math.min(12, S.adults + delta));
      if (type === 'kids') S.kids = Math.max(0, Math.min(8, S.kids + delta));
      renderAll();
    },
    toggleShabbat: function (checked) { S.shabbat = Boolean(checked); renderAll(); },
    pickVibe: function (id) { S.vibeFilter = id; S.aiActive = false; S.aiSummaryText = ''; renderAll(); },
    pickAiMood: function (id) { S.aiMood = id; renderAll(); },
    executeSearch: function () {
      S.openPop = null; renderPopovers(); renderAll();
      document.querySelector('.main-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    saveCurrentSearch: async function () {
      var destObj = DESTS.find(function (d) { return d.id === S.destFilter; }) || DESTS[0];
      var qTxt = (document.getElementById('aiPromptInput') && document.getElementById('aiPromptInput').value || '').trim();
      var label = (IS_HE ? destObj.he : destObj.en) + ' · ' + S.dateLabel + ' · ' + S.adults + (IS_HE ? ' מבוגרים' : ' adults') + (S.shabbat ? (IS_HE ? ' · כשר' : ' · Kosher') : '');
      if (window.ISAccount) {
        await window.ISAccount.saveSearch({
          label: label, dest: S.destFilter, vibe: S.vibeFilter,
          checkin: S.checkin, checkout: S.checkout, adults: S.adults, kids: S.kids, shabbat: S.shabbat, queryText: qTxt
        });
        var signed = Boolean(window.ISAccount.getState().user);
        showToast(IS_HE
          ? (signed ? '✓ החיפוש נשמר וסונכרן לחשבון שלך!' : '✓ החיפוש נשמר! התחברו כדי לסנכרן בין מכשירים.')
          : (signed ? '✓ Search saved & synced to your account!' : '✓ Search saved! Sign in to sync across devices.'));
      }
    },
    applyAiPick: async function () {
      var q = (document.getElementById('aiPromptInput') && document.getElementById('aiPromptInput').value || '').trim();
      var low = q.toLowerCase();
      S.destFilter = 'all';
      if (low) {
        if (/תל אביב|tel aviv|tlv|טיילת|נווה צדק/.test(low)) S.destFilter = 'tel-aviv';
        else if (/ירושלים|jerusalem|ממילא|כותל/.test(low)) S.destFilter = 'jerusalem';
        else if (/אילת|eilat|אלמוג/.test(low)) S.destFilter = 'eilat';
        else if (/ים המלח|dead sea|בוץ|גופרית/.test(low)) S.destFilter = 'dead-sea';
        else if (/גליל|צפון|ראש פינה|galilee/.test(low)) S.destFilter = 'galilee';

        if (/שבת|כשר|kosher|shabbat/.test(low)) S.aiMood = 'shabbat';
        else if (/ספא|רגוע|מדבר|spa|quiet/.test(low)) S.aiMood = 'spa';
        else if (/משפח|ילד|family|kids/.test(low)) S.aiMood = 'family';
        else if (/בוטיק|זוג|רומנט|boutique|couple/.test(low)) S.aiMood = 'boutique';
        else if (/ים|חוף|beach|sea/.test(low)) S.aiMood = 'beach';
      }
      S.vibeFilter = S.aiMood;
      S.aiActive = true;
      S.mapMode = false;
      S.aiSummaryText = '';
      renderAll();
      document.querySelector('.main-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      try {
        var r = await fetch('/api/ai-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'trip', lang: IS_HE ? 'he' : 'en', vibe: S.aiMood, who: S.kids ? 'family' : 'couple', region: S.destFilter, notes: q })
        });
        if (r.ok) {
          var d = await r.json();
          if (d && d.summary) { S.aiSummaryText = '✦ ' + d.summary; renderAll(); }
        }
      } catch (e) {}
    },
    toggleHeart: async function (ev, id) {
      ev.stopPropagation();
      var st = STAYS.find(function (x) { return x.id === id; });
      if (!st || !window.ISAccount) return;
      var added = await window.ISAccount.toggleSavedHotel({
        id: st.id, nameHe: st.nameHe, nameEn: st.nameEn, city: st.city,
        subHe: st.subHe, subEn: st.subEn, photo: st.photos[0], price: st.price,
        url: partnerUrl(st, 'saved_' + st.id)
      });
      showToast(added ? (IS_HE ? '♥ נשמר ברשימת המלונות שלך' : '♥ Saved to your shortlist') : (IS_HE ? 'הוסר מרשימת השמורים' : 'Removed from shortlist'));
      renderAll();
    },
    cyclePhoto: function (ev, id, delta) {
      ev.stopPropagation();
      var st = STAYS.find(function (x) { return x.id === id; });
      if (!st) return;
      var cur = S.photoIdx[id] || 0;
      S.photoIdx[id] = (cur + delta + st.photos.length) % st.photos.length;
      renderAll();
    },
    highlightPin: function (id) {
      if (!S.mapMode) return;
      S.activePinId = id;
      if (window.ISGoogleMaps) window.ISGoogleMaps.highlightPin(id, false);
      document.querySelectorAll('.price-pin, .gmap-price-pin').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-pin') === id);
      });
      var st = STAYS.find(function (x) { return x.id === id; });
      if (st) renderMapPopup(st);
    },
    selectPin: function (id) {
      S.activePinId = id;
      if (window.ISGoogleMaps) window.ISGoogleMaps.highlightPin(id, true);
      var st = STAYS.find(function (x) { return x.id === id; });
      if (st) renderMapPopup(st);
    },
    openStay: openStay,
    closeModal: function () { document.getElementById('modalBg').classList.remove('open'); }
  };

  document.addEventListener('click', function (e) {
    var shell = document.getElementById('searchShell');
    if (shell && !shell.contains(e.target)) { S.openPop = null; renderPopovers(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      ISHome.closeModal();
      S.openPop = null;
      renderPopovers();
    }
  });
  window.addEventListener('scroll', function () {
    var hdr = document.getElementById('siteHeader');
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  document.addEventListener('DOMContentLoaded', function () {
    renderAll();
    loadWeeklyPostsStrip();
    if (window.ISAccount && window.ISAccount.onChange) {
      window.ISAccount.onChange(function (st) {
        renderHeaderAuth(st);
        renderAll();
      });
    }
  });
})();
