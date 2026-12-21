/* IsraelStay Firebase Auth + Cloud Firestore Account, Saved Hotels & Saved Searches
   Works seamlessly offline/guest via localStorage and syncs automatically to Firestore on sign-in. */
(function () {
  var LS_HOTELS = 'israelstay_hotels_v2';
  var LS_SEARCHES = 'israelstay_searches_v2';
  var LS_LEGACY = 'ih_shortlist_v1';

  var state = {
    ready: false,
    user: null,
    profile: { displayName: '', weeklyDigestOptIn: false, lang: 'he' },
    hotels: [],
    searches: [],
    firebaseReady: false,
    auth: null,
    db: null,
    fb: null
  };

  var listeners = [];
  function emit() {
    syncLegacyShortlist();
    listeners.forEach(function (fn) { try { fn(state); } catch (e) {} });
  }

  function isHe() {
    return (document.documentElement.lang || 'he').indexOf('he') === 0;
  }

  function safeParse(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || '') || fallback; } catch (e) { return fallback; }
  }

  function persistLocal() {
    try {
      localStorage.setItem(LS_HOTELS, JSON.stringify(state.hotels));
      localStorage.setItem(LS_SEARCHES, JSON.stringify(state.searches));
    } catch (e) {}
  }

  function syncLegacyShortlist() {
    try {
      var legacy = state.hotels.slice(0, 12).map(function (h) {
        return { n: isHe() ? (h.nameHe || h.nameEn) : (h.nameEn || h.nameHe), u: h.url || '' };
      });
      localStorage.setItem(LS_LEGACY, JSON.stringify(legacy));
    } catch (e) {}
  }

  function loadLocalInitial() {
    state.hotels = safeParse(LS_HOTELS, []);
    state.searches = safeParse(LS_SEARCHES, []);
    // Migrate legacy ih_shortlist_v1 entries if new store is empty
    if (!state.hotels.length) {
      var leg = safeParse(LS_LEGACY, []);
      if (Array.isArray(leg) && leg.length) {
        state.hotels = leg.map(function (x, i) {
          return {
            id: 'saved_' + i + '_' + Math.abs(hashStr(x.u || x.n || String(i))),
            nameHe: x.n || 'מלון שמור',
            nameEn: x.n || 'Saved Hotel',
            city: 'israel',
            subHe: '', subEn: '',
            photo: '/images/stays/dest-tlv.webp',
            price: 0,
            url: x.u || '',
            note: '',
            savedAt: Date.now()
          };
        });
        persistLocal();
      }
    }
  }

  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; }
    return h;
  }

  function sanitizeId(raw) {
    return String(raw || 'item').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'item';
  }

  function normalizeHotel(h) {
    var id = sanitizeId(h.id || ('stay_' + Math.abs(hashStr(h.url || h.nameEn || h.nameHe || String(Date.now())))));
    var url = h.url || (window.buildIsraelStayUrl ? window.buildIsraelStayUrl({ destination: (h.nameEn || h.nameHe || 'Tel Aviv').split('·')[0].trim(), subId: 'saved_hotel' }) : '');
    return {
      id: id,
      nameHe: String(h.nameHe || h.nameEn || 'מלון בישראל').slice(0, 160),
      nameEn: String(h.nameEn || h.nameHe || 'Israel Hotel').slice(0, 160),
      city: String(h.city || 'israel').slice(0, 60),
      subHe: String(h.subHe || '').slice(0, 220),
      subEn: String(h.subEn || '').slice(0, 220),
      photo: String(h.photo || (h.photos && h.photos[0]) || '/images/stays/dest-tlv.webp').slice(0, 500),
      price: Number(h.price || 0) || 0,
      url: String(url).slice(0, 1000),
      note: String(h.note || '').slice(0, 500),
      savedAt: Number(h.savedAt || Date.now())
    };
  }

  function normalizeSearch(s) {
    var id = sanitizeId(s.id || ('srch_' + Date.now() + '_' + Math.floor(Math.random() * 999)));
    return {
      id: id,
      label: String(s.label || 'חיפוש שמור').slice(0, 160),
      dest: String(s.dest || 'all').slice(0, 60),
      vibe: String(s.vibe || 'all').slice(0, 60),
      checkin: String(s.checkin || '').slice(0, 20),
      checkout: String(s.checkout || '').slice(0, 20),
      adults: Math.max(1, Math.min(16, parseInt(s.adults, 10) || 2)),
      kids: Math.max(0, Math.min(12, parseInt(s.kids, 10) || 0)),
      shabbat: Boolean(s.shabbat),
      queryText: String(s.queryText || '').slice(0, 240),
      savedAt: Number(s.savedAt || Date.now())
    };
  }

  async function initFirebase() {
    try {
      var resp = await fetch('/__/firebase/init.json');
      if (!resp.ok) throw new Error('Firebase init config unavailable');
      var cfg = await resp.json();
      var appMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js');
      var authMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
      var fsMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

      var existing = appMod.getApps();
      var app = existing.length ? existing[0] : appMod.initializeApp(cfg);
      var auth = authMod.getAuth(app);
      var db = fsMod.getFirestore(app);

      state.auth = auth;
      state.db = db;
      state.fb = { authMod: authMod, fsMod: fsMod };
      state.firebaseReady = true;

      authMod.onAuthStateChanged(auth, async function (user) {
        state.user = user ? {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'IsraelStay User'),
          photoURL: user.photoURL || ''
        } : null;
        if (user) {
          await syncUserFromCloud(user);
        } else {
          state.profile = { displayName: '', weeklyDigestOptIn: false, lang: isHe() ? 'he' : 'en' };
        }
        state.ready = true;
        emit();
      });
    } catch (e) {
      console.warn('ISAccount offline/local mode:', e && e.message);
      state.ready = true;
      emit();
    }
  }

  async function syncUserFromCloud(user) {
    if (!state.db || !state.fb) return;
    var fs = state.fb.fsMod;
    try {
      var userRef = fs.doc(state.db, 'users', user.uid);
      var snap = await fs.getDoc(userRef);
      var nowTs = fs.Timestamp.now();
      if (!snap.exists()) {
        var newDoc = {
          displayName: (state.profile.displayName || user.displayName || '').slice(0, 80),
          lang: isHe() ? 'he' : 'en',
          weeklyDigestOptIn: Boolean(state.profile.weeklyDigestOptIn),
          createdAt: nowTs,
          updatedAt: nowTs
        };
        if (user.email) newDoc.email = user.email.slice(0, 254);
        await fs.setDoc(userRef, newDoc);
      } else {
        var d = snap.data() || {};
        state.profile = {
          displayName: d.displayName || user.displayName || '',
          weeklyDigestOptIn: Boolean(d.weeklyDigestOptIn),
          lang: d.lang || (isHe() ? 'he' : 'en')
        };
      }

      // Fetch cloud saved hotels and merge with local guest hotels
      var hSnap = await fs.getDocs(fs.collection(state.db, 'users', user.uid, 'savedHotels'));
      var cloudHotels = {};
      hSnap.forEach(function (docSnap) {
        var x = docSnap.data();
        cloudHotels[docSnap.id] = normalizeHotel(Object.assign({}, x, {
          id: docSnap.id,
          savedAt: x.savedAt && x.savedAt.toMillis ? x.savedAt.toMillis() : Date.now()
        }));
      });
      // Push local items not yet in cloud
      for (var i = 0; i < state.hotels.length; i++) {
        var lh = normalizeHotel(state.hotels[i]);
        if (!cloudHotels[lh.id]) {
          cloudHotels[lh.id] = lh;
          await writeHotelCloud(user.uid, lh);
        }
      }
      state.hotels = Object.values(cloudHotels).sort(function (a, b) { return b.savedAt - a.savedAt; });

      // Fetch cloud saved searches and merge with local guest searches
      var sSnap = await fs.getDocs(fs.collection(state.db, 'users', user.uid, 'savedSearches'));
      var cloudSearches = {};
      sSnap.forEach(function (docSnap) {
        var x = docSnap.data();
        cloudSearches[docSnap.id] = normalizeSearch(Object.assign({}, x, {
          id: docSnap.id,
          savedAt: x.savedAt && x.savedAt.toMillis ? x.savedAt.toMillis() : Date.now()
        }));
      });
      for (var j = 0; j < state.searches.length; j++) {
        var ls = normalizeSearch(state.searches[j]);
        if (!cloudSearches[ls.id]) {
          cloudSearches[ls.id] = ls;
          await writeSearchCloud(user.uid, ls);
        }
      }
      state.searches = Object.values(cloudSearches).sort(function (a, b) { return b.savedAt - a.savedAt; });
      persistLocal();
    } catch (e) {
      console.warn('Firestore sync notice:', e && e.message);
    }
  }

  async function writeHotelCloud(uid, h) {
    if (!state.db || !state.fb) return;
    var fs = state.fb.fsMod;
    await fs.setDoc(fs.doc(state.db, 'users', uid, 'savedHotels', h.id), {
      id: h.id,
      nameHe: h.nameHe,
      nameEn: h.nameEn,
      city: h.city,
      subHe: h.subHe,
      subEn: h.subEn,
      photo: h.photo,
      price: Number(h.price || 0),
      url: h.url,
      note: h.note || '',
      savedAt: fs.Timestamp.fromMillis(h.savedAt || Date.now())
    });
  }

  async function writeSearchCloud(uid, s) {
    if (!state.db || !state.fb) return;
    var fs = state.fb.fsMod;
    await fs.setDoc(fs.doc(state.db, 'users', uid, 'savedSearches', s.id), {
      id: s.id,
      label: s.label,
      dest: s.dest,
      vibe: s.vibe,
      checkin: s.checkin,
      checkout: s.checkout,
      adults: Number(s.adults),
      kids: Number(s.kids),
      shabbat: Boolean(s.shabbat),
      queryText: s.queryText || '',
      savedAt: fs.Timestamp.fromMillis(s.savedAt || Date.now())
    });
  }

  async function toggleSavedHotel(rawHotel) {
    var h = normalizeHotel(rawHotel);
    var idx = state.hotels.findIndex(function (x) { return x.id === h.id; });
    var added = false;
    if (idx >= 0) {
      state.hotels.splice(idx, 1);
      if (state.user && state.db && state.fb) {
        try { await state.fb.fsMod.deleteDoc(state.fb.fsMod.doc(state.db, 'users', state.user.uid, 'savedHotels', h.id)); } catch (e) {}
      }
    } else {
      state.hotels.unshift(h);
      added = true;
      if (state.user && state.db && state.fb) {
        try { await writeHotelCloud(state.user.uid, h); } catch (e) {}
      }
      if (typeof gtag === 'function') gtag('event', 'shortlist_save', { item_id: h.id, signed_in: Boolean(state.user) });
    }
    persistLocal();
    emit();
    return added;
  }

  async function updateHotelNote(hotelId, note) {
    var h = state.hotels.find(function (x) { return x.id === hotelId; });
    if (!h) return;
    h.note = String(note || '').slice(0, 500);
    persistLocal();
    if (state.user && state.db && state.fb) {
      try { await writeHotelCloud(state.user.uid, h); } catch (e) {}
    }
    emit();
  }

  async function saveSearch(rawSearch) {
    var s = normalizeSearch(rawSearch);
    // Avoid exact duplicate consecutively
    var dup = state.searches.find(function (x) {
      return x.dest === s.dest && x.vibe === s.vibe && x.checkin === s.checkin && x.checkout === s.checkout && x.adults === s.adults && x.shabbat === s.shabbat && x.queryText === s.queryText;
    });
    if (dup) return dup;
    state.searches.unshift(s);
    if (state.searches.length > 25) state.searches = state.searches.slice(0, 25);
    persistLocal();
    if (state.user && state.db && state.fb) {
      try { await writeSearchCloud(state.user.uid, s); } catch (e) {}
    }
    if (typeof gtag === 'function') gtag('event', 'search_saved', { dest: s.dest, signed_in: Boolean(state.user) });
    emit();
    return s;
  }

  async function deleteSavedSearch(searchId) {
    state.searches = state.searches.filter(function (x) { return x.id !== searchId; });
    persistLocal();
    if (state.user && state.db && state.fb) {
      try { await state.fb.fsMod.deleteDoc(state.fb.fsMod.doc(state.db, 'users', state.user.uid, 'savedSearches', searchId)); } catch (e) {}
    }
    emit();
  }

  async function signUpWithEmail(email, password, displayName, weeklyOptIn) {
    if (!state.firebaseReady) throw new Error(isHe() ? 'שירות ההתחברות נטען, נסו שוב בעוד רגע.' : 'Auth service loading, please retry.');
    state.profile.displayName = (displayName || '').trim().slice(0, 80);
    state.profile.weeklyDigestOptIn = Boolean(weeklyOptIn);
    var cred = await state.fb.authMod.createUserWithEmailAndPassword(state.auth, email.trim(), password);
    if (displayName && displayName.trim()) {
      await state.fb.authMod.updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
    }
    var fs = state.fb.fsMod;
    var userRef = fs.doc(state.db, 'users', cred.user.uid);
    var existingSnap = await fs.getDoc(userRef);
    var nowTs = fs.Timestamp.now();
    var payload = {
      displayName: state.profile.displayName || email.split('@')[0],
      email: email.trim().slice(0, 254),
      lang: isHe() ? 'he' : 'en',
      weeklyDigestOptIn: Boolean(weeklyOptIn),
      updatedAt: nowTs
    };
    if (!existingSnap.exists()) {
      payload.createdAt = nowTs;
    }
    await fs.setDoc(userRef, payload, { merge: true });
    if (typeof gtag === 'function') gtag('event', 'sign_up', { method: 'email' });
    return cred.user;
  }

  async function signInWithEmail(email, password) {
    if (!state.firebaseReady) throw new Error(isHe() ? 'שירות ההתחברות נטען, נסו שוב בעוד רגע.' : 'Auth service loading, please retry.');
    var cred = await state.fb.authMod.signInWithEmailAndPassword(state.auth, email.trim(), password);
    if (typeof gtag === 'function') gtag('event', 'login', { method: 'email' });
    return cred.user;
  }

  async function signInWithGoogle() {
    if (!state.firebaseReady) throw new Error(isHe() ? 'שירות ההתחברות נטען, נסו שוב בעוד רגע.' : 'Auth service loading, please retry.');
    var provider = new state.fb.authMod.GoogleAuthProvider();
    var cred = await state.fb.authMod.signInWithPopup(state.auth, provider);
    if (typeof gtag === 'function') gtag('event', 'login', { method: 'google' });
    return cred.user;
  }

  async function resetPassword(email) {
    if (!state.firebaseReady) throw new Error('Auth not ready');
    await state.fb.authMod.sendPasswordResetEmail(state.auth, email.trim());
  }

  async function updatePreferences(opts) {
    if (!state.user || !state.db || !state.fb) return;
    var fs = state.fb.fsMod;
    var payload = {
      displayName: String(opts.displayName || state.profile.displayName || '').slice(0, 80),
      weeklyDigestOptIn: Boolean(opts.weeklyDigestOptIn),
      lang: (opts.lang === 'en' ? 'en' : 'he'),
      updatedAt: fs.Timestamp.now()
    };
    await fs.setDoc(fs.doc(state.db, 'users', state.user.uid), payload, { merge: true });
    state.profile = Object.assign({}, state.profile, payload);
    if (state.auth.currentUser && payload.displayName) {
      try { await state.fb.authMod.updateProfile(state.auth.currentUser, { displayName: payload.displayName }); } catch (e) {}
    }
    emit();
  }

  async function signOut() {
    if (state.auth && state.fb) {
      await state.fb.authMod.signOut(state.auth);
    }
  }

  function friendlyAuthError(err) {
    var code = (err && err.code) || '';
    var he = isHe();
    if (code.includes('email-already-in-use')) return he ? 'האימייל הזה כבר רשום. נסו להתחבר.' : 'This email is already registered. Try signing in.';
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return he ? 'אימייל או סיסמה שגויים.' : 'Incorrect email or password.';
    if (code.includes('weak-password')) return he ? 'יש לבחור סיסמה של לפחות 6 תווים.' : 'Password must be at least 6 characters.';
    if (code.includes('invalid-email')) return he ? 'כתובת האימייל אינה תקינה.' : 'Please enter a valid email address.';
    if (code.includes('popup-closed-by-user')) return he ? 'חלון ההתחברות נסגר לפני השלמה.' : 'Sign-in popup was closed.';
    if (code.includes('unauthorized-domain')) return he ? 'התחברות Google זמינה מהדומיין הראשי israel-hotel.com (אפשר להירשם באימייל וסיסמה).' : 'Google sign-in works on israel-hotel.com (you can register with email & password).';
    return (err && err.message) || (he ? 'שגיאה בהתחברות. נסו שוב.' : 'Authentication error. Please try again.');
  }

  /* ==================== REUSABLE AUTH MODAL ==================== */
  function ensureAuthModal() {
    if (document.getElementById('isAuthModalBg')) return;
    var style = document.createElement('style');
    style.textContent =
      '#isAuthModalBg{position:fixed;inset:0;background:rgba(14,31,58,.52);backdrop-filter:blur(5px);z-index:9999;display:none;align-items:center;justify-content:center;padding:18px;font-family:"Noto Sans Hebrew","Plus Jakarta Sans",sans-serif}' +
      '#isAuthModalBg.open{display:flex}' +
      '.is-auth-box{width:min(440px,100%);background:#fff;border-radius:24px;padding:28px 26px;box-shadow:0 24px 60px rgba(14,31,58,.24);position:relative;color:#0E1F3A}' +
      '.is-auth-close{position:absolute;top:16px;inset-inline-end:16px;width:34px;height:34px;border-radius:50%;border:1px solid #E2ECF7;background:#fff;cursor:pointer;font-weight:700;color:#0E1F3A}' +
      '.is-auth-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#F2F7FD;padding:4px;border-radius:999px;margin:14px 0 18px}' +
      '.is-auth-tab{border:0;background:transparent;padding:9px;border-radius:999px;font-weight:700;font-size:.86rem;color:#526A8A;cursor:pointer}' +
      '.is-auth-tab.on{background:#fff;color:#0E1F3A;box-shadow:0 2px 8px rgba(14,31,58,.08)}' +
      '.is-auth-field{width:100%;padding:11px 14px;border-radius:12px;border:1.5px solid #C6DAEE;font-size:.9rem;margin-bottom:10px;color:#0E1F3A;font-family:inherit}' +
      '.is-auth-field:focus{outline:none;border-color:#0D63E5}' +
      '.is-auth-btn{width:100%;padding:12px;border-radius:999px;border:0;background:linear-gradient(135deg,#1A7BFF 0%,#0A52C7 100%);color:#fff;font-weight:700;font-size:.94rem;cursor:pointer;margin-top:4px}' +
      '.is-auth-btn:disabled{opacity:.6;cursor:wait}' +
      '.is-auth-google{width:100%;padding:11px;border-radius:999px;border:1.5px solid #C6DAEE;background:#fff;color:#0E1F3A;font-weight:700;font-size:.88rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:12px}' +
      '.is-auth-google:hover{background:#F2F7FD}' +
      '.is-auth-err{display:none;background:#FEF2F2;color:#B91C1C;border:1px solid #FECACA;border-radius:12px;padding:9px 12px;font-size:.82rem;margin-bottom:10px}' +
      '.is-auth-ok{display:none;background:#E8F5FE;color:#0369A1;border:1px solid #BAE6FD;border-radius:12px;padding:9px 12px;font-size:.82rem;margin-bottom:10px}';
    document.head.appendChild(style);

    var wrap = document.createElement('div');
    wrap.id = 'isAuthModalBg';
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeAuthModal(); });
    wrap.innerHTML = '<div class="is-auth-box" id="isAuthBox"></div>';
    document.body.appendChild(wrap);
  }

  var authMode = 'login';
  function renderAuthModal() {
    ensureAuthModal();
    var he = isHe();
    var box = document.getElementById('isAuthBox');
    box.dir = he ? 'rtl' : 'ltr';
    if (state.user) {
      box.innerHTML =
        '<button class="is-auth-close" onclick="ISAccount.closeAuthModal()">✕</button>' +
        '<h3 style="font-size:1.25rem;font-weight:800;margin-bottom:4px;">' + (he ? 'החשבון שלי ב-IsraelStay' : 'My IsraelStay Account') + '</h3>' +
        '<p style="font-size:.84rem;color:#526A8A;margin-bottom:16px;">' + escapeHtml(state.user.displayName) + ' · ' + escapeHtml(state.user.email) + '</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">' +
          '<a href="/shortlist.html" style="padding:14px;border-radius:16px;background:#F2F7FD;text-decoration:none;color:#0E1F3A;text-align:center;"><strong style="display:block;font-size:1.3rem;color:#0D63E5;">' + state.hotels.length + '</strong><span style="font-size:.8rem;">' + (he ? 'מלונות שמורים' : 'Saved hotels') + '</span></a>' +
          '<a href="/shortlist.html#searches" style="padding:14px;border-radius:16px;background:#F2F7FD;text-decoration:none;color:#0E1F3A;text-align:center;"><strong style="display:block;font-size:1.3rem;color:#0D63E5;">' + state.searches.length + '</strong><span style="font-size:.8rem;">' + (he ? 'חיפושים שמורים' : 'Saved searches') + '</span></a>' +
        '</div>' +
        '<a href="/shortlist.html" class="is-auth-btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:10px;">' + (he ? 'מעבר לרשימת המלונות והחיפושים שלי' : 'Open My Saved Hub') + '</a>' +
        '<button class="is-auth-google" onclick="ISAccount.signOut().then(function(){ISAccount.closeAuthModal();})">' + (he ? 'התנתקות מהחשבון' : 'Sign out') + '</button>';
      return;
    }

    var isReg = authMode === 'register';
    box.innerHTML =
      '<button class="is-auth-close" onclick="ISAccount.closeAuthModal()">✕</button>' +
      '<h3 style="font-size:1.28rem;font-weight:800;margin-bottom:4px;">' + (he ? 'שומרים מלונות וחיפושים בכל מכשיר' : 'Save hotels & searches everywhere') + '</h3>' +
      '<p style="font-size:.83rem;color:#526A8A;">' + (he ? 'הרשמה חינמית בשנייה אחת. כל המלונות ששמרתם יסתנכרנו אוטומטית.' : 'Free 10-second account. All saved stays and searches sync automatically.') + '</p>' +
      '<div class="is-auth-tabs">' +
        '<button type="button" class="is-auth-tab ' + (!isReg ? 'on' : '') + '" id="isTabLogin">' + (he ? 'התחברות' : 'Sign in') + '</button>' +
        '<button type="button" class="is-auth-tab ' + (isReg ? 'on' : '') + '" id="isTabReg">' + (he ? 'הרשמה חדשה' : 'Create account') + '</button>' +
      '</div>' +
      '<div class="is-auth-err" id="isAuthErr"></div>' +
      '<div class="is-auth-ok" id="isAuthOk"></div>' +
      '<button type="button" class="is-auth-google" id="isGoogleBtn">' +
        '<svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>' +
        '<span>' + (he ? 'המשיכו עם Google' : 'Continue with Google') + '</span>' +
      '</button>' +
      '<div style="text-align:center;font-size:.76rem;color:#526A8A;margin-bottom:10px;">' + (he ? 'או באמצעות אימייל וסיסמה' : 'or with email & password') + '</div>' +
      '<form id="isAuthForm">' +
        (isReg ? '<input type="text" class="is-auth-field" id="isAuthName" placeholder="' + (he ? 'שם מלא' : 'Full name') + '" required />' : '') +
        '<input type="email" class="is-auth-field" id="isAuthEmail" placeholder="' + (he ? 'כתובת אימייל' : 'Email address') + '" required />' +
        '<input type="password" class="is-auth-field" id="isAuthPass" placeholder="' + (he ? 'סיסמה (לפחות 6 תווים)' : 'Password (min 6 characters)') + '" minlength="6" required />' +
        (isReg ? '<label style="display:flex;align-items:flex-start;gap:8px;font-size:.76rem;color:#526A8A;margin:4px 0 12px;cursor:pointer;"><input type="checkbox" id="isAuthOptIn" style="margin-top:3px;accent-color:#0D63E5;" /><span>' + (he ? 'אני מאשר/ת לקבל מדי שבוע עדכונים ומדריכי מלונות חדשים מ-IsraelStay (ניתן להסיר בכל עת).' : 'I agree to receive weekly Israel hotel guides & updates from IsraelStay (unsubscribe anytime).') + '</span></label>' : '') +
        '<button type="submit" class="is-auth-btn" id="isAuthSubmit">' + (isReg ? (he ? 'פתיחת חשבון חינמי' : 'Create free account') : (he ? 'התחברות' : 'Sign in')) + '</button>' +
      '</form>' +
      (!isReg ? '<div style="text-align:center;margin-top:10px;"><button type="button" id="isResetBtn" style="border:0;background:transparent;color:#0D63E5;font-size:.8rem;font-weight:600;cursor:pointer;">' + (he ? 'שכחתם סיסמה?' : 'Forgot password?') + '</button></div>' : '');

    document.getElementById('isTabLogin').onclick = function () { authMode = 'login'; renderAuthModal(); };
    document.getElementById('isTabReg').onclick = function () { authMode = 'register'; renderAuthModal(); };
    document.getElementById('isGoogleBtn').onclick = async function () {
      var errEl = document.getElementById('isAuthErr');
      errEl.style.display = 'none';
      try { await signInWithGoogle(); closeAuthModal(); } catch (err) { errEl.textContent = friendlyAuthError(err); errEl.style.display = 'block'; }
    };
    if (!isReg) {
      document.getElementById('isResetBtn').onclick = async function () {
        var em = (document.getElementById('isAuthEmail').value || '').trim();
        var errEl = document.getElementById('isAuthErr');
        var okEl = document.getElementById('isAuthOk');
        errEl.style.display = 'none'; okEl.style.display = 'none';
        if (!em) { errEl.textContent = he ? 'הזינו קודם את כתובת האימייל שלכם למעלה.' : 'Enter your email above first.'; errEl.style.display = 'block'; return; }
        try { await resetPassword(em); okEl.textContent = he ? 'נשלח קישור לאיפוס סיסמה למייל שלכם.' : 'Password reset link sent to your email.'; okEl.style.display = 'block'; }
        catch (err) { errEl.textContent = friendlyAuthError(err); errEl.style.display = 'block'; }
      };
    }
    document.getElementById('isAuthForm').onsubmit = async function (ev) {
      ev.preventDefault();
      var btn = document.getElementById('isAuthSubmit');
      var errEl = document.getElementById('isAuthErr');
      errEl.style.display = 'none';
      btn.disabled = true;
      try {
        var em = document.getElementById('isAuthEmail').value;
        var pw = document.getElementById('isAuthPass').value;
        if (isReg) {
          var nm = document.getElementById('isAuthName').value;
          var opt = document.getElementById('isAuthOptIn').checked;
          await signUpWithEmail(em, pw, nm, opt);
        } else {
          await signInWithEmail(em, pw);
        }
        closeAuthModal();
      } catch (err) {
        errEl.textContent = friendlyAuthError(err);
        errEl.style.display = 'block';
        btn.disabled = false;
      }
    };
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function openAuthModal(mode) {
    if (mode === 'register' || mode === 'login') authMode = mode;
    renderAuthModal();
    document.getElementById('isAuthModalBg').classList.add('open');
  }

  function closeAuthModal() {
    var bg = document.getElementById('isAuthModalBg');
    if (bg) bg.classList.remove('open');
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAuthModal(); });

  loadLocalInitial();
  initFirebase();

  window.ISAccount = {
    getState: function () { return state; },
    onChange: function (fn) { listeners.push(fn); fn(state); },
    isHotelSaved: function (id) { return state.hotels.some(function (h) { return h.id === id; }); },
    toggleSavedHotel: toggleSavedHotel,
    updateHotelNote: updateHotelNote,
    saveSearch: saveSearch,
    deleteSavedSearch: deleteSavedSearch,
    signUpWithEmail: signUpWithEmail,
    signInWithEmail: signInWithEmail,
    signInWithGoogle: signInWithGoogle,
    resetPassword: resetPassword,
    updatePreferences: updatePreferences,
    signOut: signOut,
    openAuthModal: openAuthModal,
    closeAuthModal: closeAuthModal
  };
})();
