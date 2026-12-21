/* IsraelStay Trip Match - reliable /api/ai-match engine with instant client-side fallback.
   Replaces legacy broken client-side Firebase Vertex AI 400 calls. */
(function () {
  var form = document.getElementById('tmForm');
  if (!form) return;
  var LANG = (document.documentElement.lang || 'he').indexOf('he') === 0 ? 'he' : 'en';
  var T = {
    he: {
      needAnswers: 'נא לענות לפחות על שאלות 1-3 כדי שנוכל להתאים.',
      cta: 'בדקו מחירים ב',
      saveSearchBtn: 'שמרו התאמה זו לחשבון',
      savedOk: 'נשמר בחיפושים שלכם!',
      fallbackSummary: 'על סמך הסגנון, ההרכב והתקציב שבחרתם, אלו 3 היעדים והשכונות בישראל שנותנים את התמורה הטובה ביותר:'
    },
    en: {
      needAnswers: 'Please answer at least questions 1-3 so we can match you.',
      cta: 'See live prices in ',
      saveSearchBtn: 'Save this match to my account',
      savedOk: 'Saved to your searches!',
      fallbackSummary: 'Based on your travel style, group and budget, here are the 3 best-fit destinations and hotel areas in Israel:'
    }
  }[LANG];

  var answers = { vibe: '', who: '', budget: '', region: '' };
  document.querySelectorAll('.tm-chips').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var chip = e.target.closest('.tm-chip');
      if (!chip) return;
      group.querySelectorAll('.tm-chip').forEach(function (c) { c.classList.remove('on'); });
      chip.classList.add('on');
      answers[group.getAttribute('data-q')] = chip.getAttribute('data-v');
    });
  });

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function localFallbackMatch(payload) {
    var allText = [payload.vibe, payload.who, payload.budget, payload.region, payload.notes].join(' ').toLowerCase();
    var he = LANG === 'he';
    var pool = [
      {
        key: 'tel-aviv-beach',
        score: (/ים|חוף|טיילת|מרכז|beach|tel aviv|city|עיר|אוכל/.test(allText) ? 6 : 2) + (/זוג|couple|חברים|friends/.test(allText) ? 2 : 0),
        destination: he ? 'טיילת תל אביב ונווה צדק' : 'Tel Aviv Promenade & Neve Tzedek',
        hotelType: he ? 'מלונות קו ראשון לים ובוטיק מעוצב' : 'True beachfront hotels & courtyard boutiques',
        why: he
          ? 'שילוב נדיר של חוף ים במרחק הליכה של דקה, מסעדות שף, בתי קפה ופארק המסילה. בדן תל אביב או בבוטיק בנווה צדק מקבלים גישה ישירה לטיילת בלי לבזבז זמן על נסיעות.'
          : 'Unmatched combination of direct sandy beach access, chef dining and walkable cafes. Front-row promenade stays or Neve Tzedek boutiques put everything steps away.',
        searchTerm: 'Tel Aviv Beach'
      },
      {
        key: 'jerusalem-colony',
        score: (/ירושלים|תרבות|מורשת|שבת|כשר|jerusalem|culture|heritage|משפחה|family/.test(allText) ? 7 : 2),
        destination: he ? 'המושבה הגרמנית וממילא, ירושלים' : 'German Colony & Mamilla, Jerusalem',
        hotelType: he ? 'מלונות אבן ירושלמית, כשרים עם בריכת גג' : 'Jerusalem stone hotels & rooftop-pool family stays',
        why: he
          ? 'שכונות שקטות, ירוקות ובטוחות במרחק הליכה נוח למתחם התחנה, מדרחוב ממילא והעיר העתיקה. מתאים במיוחד למשפחות ולשומרי שבת בלי צורך להזיז רכב.'
          : 'Leafy, calm neighborhoods within easy reach of the First Station, Mamilla and Old City. Ideal for families and Shabbat-friendly walking itineraries without a car.',
        searchTerm: 'Jerusalem'
      },
      {
        key: 'eilat-north',
        score: (/אילת|דרום|ים|משפחה|ילדים|eilat|south|family|kids|הכל כלול|all/.test(allText) ? 7 : 2),
        destination: he ? 'החוף הצפוני וחוף האלמוגים, אילת' : 'North Beach & Coral Beach, Eilat',
        hotelType: he ? 'ריזורטים 5 כוכבים על המים ומועדוני משפחות' : '5-star Red Sea resorts & coral reef suites',
        why: he
          ? 'שמש כמעט כל השנה, בריכות מחוממות, חוף צמוד ומועדוני ילדים מסודרים. לחופשה שקטה יותר עם שנורקלינג ישיר מהדק כדאי לבחור בחוף האלמוגים.'
          : 'Year-round Red Sea sunshine, resort pools, private beaches and kids clubs. Pick North Beach for boardwalk energy or Coral Beach for tranquil reef snorkeling.',
        searchTerm: 'Eilat'
      },
      {
        key: 'dead-sea-spa',
        score: (/ספא|פינוק|רוגע|מדבר|דרום|spa|pamper|dead sea|quiet/.test(allText) ? 8 : 1),
        destination: he ? 'עין בוקק, ים המלח' : 'Ein Bokek, Dead Sea',
        hotelType: he ? 'מלונות ספא מינרלי עם חוף פרטי וחצי פנסיון' : 'Mineral & sulfur spa resorts with private shore',
        why: he
          ? 'המקום הכי רגוע בישראל לניתוק אמיתי: בריכות מלח וגופרית, חוף ים המלח צמוד למלון, ומחירים משתלמים משמעותית באמצע השבוע.'
          : 'Israel’s top wellness reset: private Dead Sea beach access, heated mineral and sulfur pools, and strong midweek half-board value.',
        searchTerm: 'Dead Sea Ein Bokek'
      },
      {
        key: 'galilee-rosh-pina',
        score: (/צפון|טבע|טיולים|בוטיק|זוג|galilee|north|nature|hiking|couple/.test(allText) ? 8 : 1),
        destination: he ? 'ראש פינה והגליל העליון' : 'Rosh Pina & Upper Galilee',
        hotelType: he ? 'אחוזות אבן גלילית, יקבים ומלונות בוטיק' : 'Stone vineyard estates & Galilee boutiques',
        why: he
          ? 'אדריכלות אבן משוחזרת, כרמים, אוויר הרים ונקודת יציאה מושלמת לנחלי הגולן, צפת ויקבי הבוטיק של הצפון.'
          : 'Restored stone estates surrounded by vineyards and mountain views, offering a serene base for Golan trails, Safed and boutique wineries.',
        searchTerm: 'Rosh Pina Galilee'
      }
    ];
    pool.sort(function (a, b) { return b.score - a.score; });
    return {
      summary: T.fallbackSummary,
      recommendations: pool.slice(0, 3)
    };
  }

  async function fetchRecommendations(payload) {
    try {
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 8000);
      var resp = await fetch('/api/ai-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (resp.ok) {
        var json = await resp.json();
        if (json && Array.isArray(json.recommendations) && json.recommendations.length) {
          return json;
        }
      }
    } catch (e) {
      console.warn('TripMatch API fallback used:', e && e.message);
    }
    return localFallbackMatch(payload);
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!answers.vibe || !answers.who || !answers.budget) { alert(T.needAnswers); return; }
    var btn = document.getElementById('tmSubmit');
    var errEl = document.getElementById('tmErr');
    var loadEl = document.getElementById('tmLoading');
    var resEl = document.getElementById('tmResults');
    btn.disabled = true;
    if (errEl) errEl.style.display = 'none';
    if (loadEl) loadEl.style.display = 'block';
    var notes = (document.getElementById('tmFree') && document.getElementById('tmFree').value || '').trim();

    if (typeof trackEvent === 'function') {
      trackEvent('trip_match_submit', { vibe: answers.vibe, who: answers.who, budget: answers.budget, region: answers.region });
    }

    var payload = {
      mode: 'trip',
      lang: LANG,
      vibe: answers.vibe,
      who: answers.who,
      budget: answers.budget,
      region: answers.region || '',
      notes: notes
    };

    var data = await fetchRecommendations(payload);
    var recs = (data.recommendations || []).slice(0, 3);
    document.getElementById('tmSummary').textContent = data.summary || T.fallbackSummary;

    var html = '';
    recs.forEach(function (r, idx) {
      var dest = r.searchTerm || r.destination;
      var klookUrl = (typeof buildHotellookUrl === 'function')
        ? buildHotellookUrl({ destination: dest, subId: 'trip_match' })
        : ('https://tp.media/r?campaign_id=137&marker=720382&p=4110&sub_id=trip_match&trs=520067&u=' + encodeURIComponent('https://www.klook.com/en-US/search/result/?query=' + dest + ' Israel hotel'));
      var bookingUrl = (typeof window.buildStay22Url === 'function')
        ? window.buildStay22Url('booking', { address: dest, campaign: 'trip_match' })
        : klookUrl;
      var expediaUrl = (typeof window.buildStay22Url === 'function')
        ? window.buildStay22Url('expedia', { address: dest, campaign: 'trip_match' })
        : klookUrl;
      html += '<div class="tm-card">' +
        '<h3>' + (idx + 1) + '. ' + esc(r.destination) + '</h3>' +
        '<div class="tm-htype">' + esc(r.hotelType || '') + '</div>' +
        '<div class="tm-why">' + esc(r.why || '') + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
          '<a class="tm-cta" href="' + esc(bookingUrl) + '" target="_blank" rel="nofollow sponsored noopener" data-dest="' + esc(dest) + '">' + esc(T.cta + r.destination) + ' (Booking.com) ↗</a>' +
          '<a class="util-pill" href="' + esc(expediaUrl) + '" target="_blank" rel="nofollow sponsored noopener" style="border-color:var(--blue);color:var(--blue-dark);font-weight:700;">Expedia ↗</a>' +
          '<a class="util-pill" href="' + esc(klookUrl) + '" target="_blank" rel="nofollow sponsored noopener">Klook ↗</a>' +
        '</div>' +
      '</div>';
    });

    if (window.ISAccount) {
      html += '<div style="margin-top:16px;text-align:center;"><button type="button" id="tmSaveSearchBtn" class="tm-save-btn">' + esc(T.saveSearchBtn) + '</button></div>';
    }

    document.getElementById('tmCards').innerHTML = html;

    var saveBtn = document.getElementById('tmSaveSearchBtn');
    if (saveBtn && window.ISAccount) {
      saveBtn.onclick = async function () {
        await window.ISAccount.saveSearch({
          label: (answers.vibe + ' · ' + answers.who + (answers.region ? ' · ' + answers.region : '')).slice(0, 120),
          dest: (recs[0] && recs[0].searchTerm) || 'all',
          vibe: answers.vibe,
          adults: /זוג|couple/i.test(answers.who) ? 2 : (/לבד|solo/i.test(answers.who) ? 1 : 2),
          kids: /משפחה|family/i.test(answers.who) ? 2 : 0,
          shabbat: /שבת|כשר|kosher|shabbat/i.test(notes),
          queryText: notes
        });
        saveBtn.textContent = '✓ ' + T.savedOk;
        saveBtn.disabled = true;
      };
    }

    document.querySelectorAll('.tm-cta').forEach(function (a) {
      a.addEventListener('click', function () {
        if (typeof trackEvent === 'function') trackEvent('affiliate_click', { destination: a.getAttribute('data-dest'), placement: 'trip_match', sub_id: 'trip_match' });
      });
    });

    if (typeof trackEvent === 'function') trackEvent('trip_match_result', { count: recs.length });
    if (loadEl) loadEl.style.display = 'none';
    if (resEl) {
      resEl.style.display = 'block';
      resEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    btn.disabled = false;
  });

  var restart = document.getElementById('tmRestart');
  if (restart) {
    restart.addEventListener('click', function () {
      document.getElementById('tmResults').style.display = 'none';
      document.getElementById('tmSubmit').disabled = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
