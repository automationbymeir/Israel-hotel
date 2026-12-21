/* IsraelStay Trip Match - shared embed module. Auto-inits when #tmForm exists.
   Language from <html lang>. Requires js/app.js (trackEvent, buildHotellookUrl) loaded first. */
(function () {
  var form = document.getElementById('tmForm');
  if (!form) return;
  var LANG = (document.documentElement.lang || 'he').indexOf('he') === 0 ? 'he' : 'en';
  var T = {
    he: {
      needAnswers: 'נא לענות לפחות על שאלות 1-3 כדי שנוכל להתאים.',
      cta: 'בדקו מחירים ב',
      promptHead: 'אתה מומחה תיירות בישראל. בהתבסס על ההעדפות הבאות של מטייל, המלץ על 3 יעדים/אזורים בישראל שמתאימים ללינה. ',
      labels: 'העדפות: אווירה: ',
      who: '; עם מי: ', budget: '; תקציב ללילה: ', region: '; אזור: ', notes: '; הערות: ',
      promptTail: '. החזר אך ורק JSON תקין במבנה: {"summary": "משפט-שניים בעברית שמסביר את ההתאמה הכללית", "recommendations": [{"destination": "שם יעד בעברית", "hotelType": "סוג המלון המומלץ בעברית", "why": "2-3 משפטים בעברית למה זה מתאים", "searchTerm": "שם לחיפוש מלונות באנגלית, למשל Eilat או Tel Aviv"}]}. ללא markdown, ללא הסברים מחוץ ל-JSON.'
    },
    en: {
      needAnswers: 'Please answer at least questions 1-3 so we can match you.',
      cta: 'See prices in ',
      promptHead: 'You are an Israel tourism expert. Based on the traveler preferences below, recommend 3 destinations/areas in Israel to stay. ',
      labels: 'Preferences - vibe: ',
      who: '; traveling as: ', budget: '; nightly budget: ', region: '; region: ', notes: '; notes: ',
      promptTail: '. Return ONLY valid JSON: {"summary": "1-2 sentences in English explaining the overall fit", "recommendations": [{"destination": "destination name in English", "hotelType": "recommended hotel type in English", "why": "2-3 sentences in English on why it fits", "searchTerm": "English hotel search term, e.g. Eilat or Tel Aviv"}]}. No markdown, no text outside the JSON.'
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

  function showErr(e) {
    var el = document.getElementById('tmErr');
    el.setAttribute('data-dbg', (e && e.message) ? e.message.slice(0, 300) : String(e || ''));
    el.style.display = 'block';
    document.getElementById('tmLoading').style.display = 'none';
    document.getElementById('tmSubmit').disabled = false;
  }

  function parseJsonLoose(text) {
    var t = (text || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '');
    var i = t.indexOf('{'); var j = t.lastIndexOf('}');
    if (i >= 0 && j > i) t = t.slice(i, j + 1);
    return JSON.parse(t);
  }

  function buildPrompt() {
    var free = (document.getElementById('tmFree').value || '').trim();
    return T.promptHead + T.labels + answers.vibe + T.who + answers.who + T.budget + answers.budget + T.region + answers.region +
      (free ? T.notes + free : '') + T.promptTail;
  }

  async function askGemini() {
    var cfgResp = await fetch('/__/firebase/init.json');
    var firebaseConfig = await cfgResp.json();
    var appMod = await import('https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js');
    var aiMod = await import('https://www.gstatic.com/firebasejs/12.2.1/firebase-ai.js');
    var app = appMod.initializeApp(firebaseConfig);
    var acMod = await import('https://www.gstatic.com/firebasejs/12.2.1/firebase-app-check.js');
    var appCheck = acMod.initializeAppCheck(app, { provider: new acMod.ReCaptchaEnterpriseProvider('6LfMdL4tAAAAAAK2CPlWQ8f94uppEViJ79QWMIyX'), isTokenAutoRefreshEnabled: true });
    for (var t = 0; t < 3; t++) {
      try { await acMod.getToken(appCheck); break; }
      catch (e) { console.warn('AppCheck warm-up ' + (t + 1), e); await new Promise(function (r) { setTimeout(r, 1200 * (t + 1)); }); }
    }
    var ai = aiMod.getAI(app, { backend: new aiMod.GoogleAIBackend() });
    var prompt = buildPrompt();
    var models = ['gemini-3.6-flash', 'gemini-2.5-flash'];
    var lastErr = null;
    for (var m = 0; m < models.length; m++) {
      try {
        var model = aiMod.getGenerativeModel(ai, { model: models[m] });
        var acc = null;
        for (var attempt = 0; attempt < 3; attempt++) {
          try {
            var streamResult = await model.generateContentStream(prompt);
            acc = '';
            for await (var chunk of streamResult.stream) { acc += chunk.text(); }
            if (acc.trim()) break;
          } catch (e2) { await new Promise(function (r) { setTimeout(r, 1500 * (attempt + 1)); }); if (attempt === 2) throw e2; }
        }
        if (!acc || !acc.trim()) throw new Error('empty stream');
        return acc;
      } catch (e) { lastErr = e; }
    }
    throw lastErr;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!answers.vibe || !answers.who || !answers.budget) { alert(T.needAnswers); return; }
    var btn = document.getElementById('tmSubmit');
    btn.disabled = true;
    document.getElementById('tmErr').style.display = 'none';
    document.getElementById('tmLoading').style.display = 'block';
    if (typeof trackEvent === 'function') trackEvent('trip_match_submit', { vibe: answers.vibe, who: answers.who, budget: answers.budget, region: answers.region, placement: 'home_hero' });
    try {
      var text = await askGemini();
      var data = parseJsonLoose(text);
      var recs = (data.recommendations || []).slice(0, 3);
      if (!recs.length) throw new Error('empty');
      document.getElementById('tmSummary').textContent = data.summary || '';
      var html = '';
      recs.forEach(function (r, idx) {
        var url = (typeof buildHotellookUrl === 'function') ? buildHotellookUrl({ destination: r.searchTerm || r.destination, subId: 'trip_match_home' }) : '#';
        html += '<div class="tm-card"><h3>' + (idx + 1) + '. ' + r.destination + '</h3>' +
          '<div class="tm-htype">' + (r.hotelType || '') + '</div>' +
          '<div class="tm-why">' + (r.why || '') + '</div>' +
          '<a class="tm-cta" href="' + url + '" target="_blank" rel="noopener sponsored" data-dest="' + (r.searchTerm || r.destination) + '"><i class="fa-solid fa-magnifying-glass-dollar"></i> ' + T.cta + r.destination + '</a></div>';
      });
      document.getElementById('tmCards').innerHTML = html;
      document.querySelectorAll('.tm-cta').forEach(function (a) {
        a.addEventListener('click', function () {
          if (typeof trackEvent === 'function') trackEvent('affiliate_click', { destination: a.getAttribute('data-dest'), placement: 'trip_match_home', sub_id: 'trip_match_home' });
        });
      });
      if (typeof trackEvent === 'function') trackEvent('trip_match_result', { count: recs.length, placement: 'home_hero' });
      document.getElementById('tmLoading').style.display = 'none';
      document.getElementById('tmResults').style.display = 'block';
      document.getElementById('tmResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) { console.error('TripMatch error', err); showErr(err); }
  });

  document.getElementById('tmRestart').addEventListener('click', function () {
    document.getElementById('tmResults').style.display = 'none';
    document.getElementById('tmSubmit').disabled = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
