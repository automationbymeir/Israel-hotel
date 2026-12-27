#!/usr/bin/env node
/* IsraelStay SEO & GEO Static Generator:
   1. Generates 34 full static HTML hotel pages in public/stay/<id>.html (with Hotel + BreadcrumbList + FAQPage JSON-LD)
   2. Pre-renders static flagship cards + ItemList JSON-LD inside public/he/index.html and public/index.html
   3. Generates up-to-date public/llms.txt and public/llms-full.txt with structured 34-hotel comparison tables */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const STAY_DIR = path.join(PUB, 'stay');
fs.mkdirSync(STAY_DIR, { recursive: true });

global.window = {};
require(path.join(PUB, 'js', 'stays-data.js'));

const STAYS = window.IS_STAYS;
const DESTS = window.IS_DESTS;
const EXTRAS = window.IS_TRIP_EXTRAS;
const TODAY = '2026-12-22';

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const REGION_GUIDE_MAP = {
  'tel-aviv': { url: '/hotels/tel-aviv-beach.html', labelHe: 'מדריך מלונות בתל אביב על הים (2026)', labelEn: 'Tel Aviv Beach Hotels Guide' },
  'jerusalem': { url: '/he/jerusalem-hotels-guide.html', labelHe: 'מדריך מלונות מומלצים בירושלים לפי שכונה', labelEn: 'Jerusalem Neighborhood Hotels Guide' },
  'eilat': { url: '/he/eilat-hotels-guide.html', labelHe: 'מדריך מלונות מומלצים באילת (2026)', labelEn: 'Best Hotels in Eilat Guide' },
  'dead-sea': { url: '/he/dead-sea-spa-hotels.html', labelHe: 'מדריך מלונות ספא בים המלח (2026)', labelEn: 'Dead Sea Spa Hotels Guide' },
  'galilee': { url: '/he/galilee-north-boutique-hotels.html', labelHe: 'מדריך מלונות בוטיק בצפון ובגליל', labelEn: 'Galilee & North Boutique Guide' },
  'kinneret': { url: '/he/kinneret-tiberias-hotels.html', labelHe: 'מדריך מלונות בכנרת וטבריה (2026)', labelEn: 'Sea of Galilee & Tiberias Hotels' },
  'haifa': { url: '/he/haifa-carmel-hotels.html', labelHe: 'מדריך מלונות בחיפה, הכרמל וזכרון יעקב', labelEn: 'Haifa, Carmel & Zichron Hotels' },
  'negev': { url: '/he/mitzpe-ramon-negev-hotels.html', labelHe: 'מדריך מלונות במצפה רמון והנגב', labelEn: 'Mitzpe Ramon & Negev Desert Hotels' },
  'herzliya': { url: '/he/herzliya-coast-hotels.html', labelHe: 'מדריך מלונות בהרצליה, נתניה וקיסריה', labelEn: 'Herzliya & Coastal Israel Hotels' }
};

const TAG_LABELS = {
  beach: 'קו חוף וים',
  boutique: 'בוטיק מעוצב',
  family: 'מתאים למשפחות',
  spa: 'ספא ורוגע',
  shabbat: 'כשר / מתאים לשבת',
  rooftop: 'בריכת גג',
  nature: 'טבע ונופים',
  luxury: 'יוקרה 5★',
  adults: 'זוגות / מבוגרים',
  'all-inclusive': 'הכל כלול / פנסיון',
  budget: 'תמורה מעולה (עד ₪800)'
};

function shortTitle(st) {
  const base = st.nameHe.split('·')[0].trim();
  let t = `${base}: סקירה, חניה, כשרות ומחירים | IsraelStay`;
  if (t.length > 64) t = `${base}: סקירה ומחירים חיים | IsraelStay`;
  if (t.length > 64) t = `${base} | IsraelStay`;
  return t;
}

function buildMetaDesc(st, destObj) {
  const base = st.nameHe.split('·')[0].trim();
  const raw = `${base} (${destObj.he}): ${st.proHe} בדקו חניה, כשרות ושבת והשוו מחיר חי ב-Booking, Expedia ו-Klook.`;
  return raw.length > 162 ? raw.slice(0, 159).replace(/\s+\S*$/, '') + '...' : raw;
}

function renderStaticHotelPage(st) {
  const destObj = DESTS.find((d) => d.id === st.city) || { id: st.city, he: 'ישראל', en: 'Israel' };
  const guide = REGION_GUIDE_MAP[st.city] || REGION_GUIDE_MAP['tel-aviv'];
  const canonical = `https://israel-hotel.com/stay/${st.id}.html`;
  const title = shortTitle(st);
  const desc = buildMetaDesc(st, destObj);
  const photo = st.photos[0];
  const fullPhoto = `https://israel-hotel.com${photo}`;
  const starsStr = '★'.repeat(Math.max(3, Math.min(5, st.stars || 4)));
  const priceIls = Number(st.price).toLocaleString('he-IL');
  const priceUsd = Math.round(Number(st.price) / 3.65);

  const defaultLinks = window.buildOtaComparisonLinks({
    address: st.addrEn || `${st.nameEn.split('·')[0].trim()}, Israel`,
    destination: st.nameEn.split('·')[0].trim(),
    adults: 2,
    campaign: `staypage_${st.id}`,
    subId: `staypage_${st.id}`
  });
  const gmUrl = window.buildGoogleMapsUrl(st);
  const baseNameHe = st.nameHe.split('·')[0].trim();

  const faqs = [
    {
      q: `האם יש חניה ב${baseNameHe}?`,
      a: `${st.parkingHe}. מומלץ לאשר זמינות ותעריף חניה עדכני בעת ההזמנה, במיוחד בסופי שבוע ובחגים.`
    },
    {
      q: `האם ${baseNameHe} כשר ומתאים לשומרי שבת?`,
      a: `${st.shabbatHe}. בסיס האירוח המקובל במלון הוא ${st.boardHe}.`
    },
    {
      q: `מה היתרון המרכזי ומה חשוב לדעת לפני שמזמינים את ${baseNameHe}?`,
      a: `יתרון בולט: ${st.proHe} חשוב לדעת: ${st.conHe}`
    }
  ];

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Hotel',
        '@id': `${canonical}#hotel`,
        name: st.nameHe,
        alternateName: st.nameEn,
        description: `${st.proHe} ${st.conHe}`,
        url: canonical,
        image: fullPhoto,
        priceRange: `₪${priceIls} / night (~$${priceUsd})`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: st.addrEn,
          addressLocality: destObj.en,
          addressCountry: 'IL'
        },
        geo: st.coords ? { '@type': 'GeoCoordinates', latitude: st.coords.lat, longitude: st.coords.lng } : undefined,
        starRating: { '@type': 'Rating', ratingValue: st.stars || 5, bestRating: 5 },
        amenityFeature: (st.tags || []).map((t) => ({
          '@type': 'LocationFeatureSpecification',
          name: TAG_LABELS[t] || t,
          value: true
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ראשי', item: 'https://israel-hotel.com/he/' },
          { '@type': 'ListItem', position: 2, name: destObj.he, item: `https://israel-hotel.com${guide.url}` },
          { '@type': 'ListItem', position: 3, name: baseNameHe, item: canonical }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  };

  let similar = STAYS.filter((x) => x.city === st.city && x.id !== st.id).slice(0, 4);
  if (similar.length < 4) {
    const extra = STAYS.filter((x) => x.id !== st.id && !similar.some((s) => s.id === x.id)).slice(0, 4 - similar.length);
    similar = similar.concat(extra);
  }

  const tagsHtml = (st.tags || [])
    .map((t) => `<span class="hp-tag">${esc(TAG_LABELS[t] || t)}</span>`)
    .join('');

  const extrasHtml = EXTRAS.slice(0, 3)
    .map((ex) => {
      const href = window.buildTpPartnerLink(ex.program, ex.targetUrl, `staypage_${ex.id}`);
      return `<a href="#compare-deal" data-tp-aff="${esc(href)}" target="_blank" rel="nofollow sponsored noopener" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:var(--sand);text-decoration:none;font-size:0.82rem;font-weight:700;color:var(--blue-dark);"><span>${esc(ex.titleHe)}</span><span>↗</span></a>`;
    })
    .join('\n');

  const similarHtml = similar
    .map((sim) => `<a class="hp-sim-card" href="/stay/${esc(sim.id)}.html">
            <img src="${esc(sim.photos[0])}" alt="${esc(sim.nameHe)}" loading="lazy" />
            <strong>${esc(sim.nameHe)}</strong>
            <span>★ ${esc(sim.rating)} · מ-₪${Number(sim.price).toLocaleString('he-IL')} ללילה</span>
          </a>`)
    .join('\n');

  const faqHtml = faqs
    .map((f) => `<div style="border-top:1px solid var(--hairline);padding:14px 0;">
            <h3 style="font-size:0.98rem;font-weight:800;color:var(--ink);margin-bottom:4px;">${esc(f.q)}</h3>
            <p style="font-size:0.9rem;color:var(--muted);line-height:1.65;">${esc(f.a)}</p>
          </div>`)
    .join('\n');

  const waText = encodeURIComponent(`בדקו את ${st.nameHe} ב-IsraelStay: ${canonical}`);

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
    (function () {
        var script = document.createElement("script");
        script.async = 1;
        script.setAttribute("data-cmp-ab","2");
        script.src = 'https://tp-em.com/NTIwMDY3.js?t=520067';
        document.head.appendChild(script);
    })();
  </script>
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="he" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en" href="https://israel-hotel.com/en/stay/${esc(st.id)}.html" />
  <link rel="alternate" hreflang="x-default" href="https://israel-hotel.com/en/stay/${esc(st.id)}.html" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(fullPhoto)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${esc(fullPhoto)}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Hebrew:wght@300;400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/israelstay-ui.css?v=10" />

  <link rel="icon" href="/favicon.ico?v=3" sizes="any" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=3" />
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png?v=3" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png?v=3" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
  <link rel="manifest" href="/site.webmanifest?v=3" />

  <script async src="https://www.googletagmanager.com/gtag/js?id=G-4DHBTHBCLD"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-4DHBTHBCLD');
  </script>
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>
  <script>
    (function (s, t, a, y, twenty, two) {
      s.Stay22 = s.Stay22 || {};
      s.Stay22.params = { lmaID: '6b296404ad340f03bb4dd657' };
      twenty = t.createElement(a);
      two = t.getElementsByTagName(a)[0];
      twenty.async = 1;
      twenty.src = y;
      two.parentNode.insertBefore(twenty, two);
    })(window, document, 'script', 'https://lma.stay22.com/letmeallez.js');
  </script>
  <style>
    .hotel-page-wrap { max-width: 1220px; margin: 0 auto; padding: 24px 32px 72px; }
    .hp-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 0.84rem; color: var(--muted); margin-bottom: 16px; }
    .hp-crumb a { color: var(--blue-dark); text-decoration: none; font-weight: 600; }
    .hp-crumb a:hover { text-decoration: underline; }
    .hp-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
    .hp-title { font-size: clamp(1.5rem, 2.8vw, 2.2rem); font-weight: 800; color: var(--ink); letter-spacing: -0.025em; line-height: 1.22; margin: 6px 0; }
    .hp-sub { font-size: 0.94rem; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .hp-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .hp-gallery { height: 420px; border-radius: 24px; overflow: hidden; margin-bottom: 28px; background: var(--sand); }
    .hp-gallery img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .hp-layout { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.95fr); gap: 32px; align-items: start; }
    .hp-card { background: #FFFFFF; border: 1px solid var(--hairline); border-radius: 22px; padding: 24px; margin-bottom: 20px; box-shadow: 0 4px 18px rgba(14, 31, 58, 0.04); }
    .hp-card h2 { font-size: 1.15rem; font-weight: 800; color: var(--ink); margin-bottom: 14px; }
    .hp-sticky-book { position: sticky; top: 96px; background: #FFFFFF; border: 1px solid var(--border-strong); border-radius: 24px; padding: 24px; box-shadow: 0 14px 36px rgba(14, 31, 58, 0.09); }
    .hp-price-line { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .hp-price-num { font-size: 1.65rem; font-weight: 800; color: var(--ink); }
    .hp-date-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
    .hp-field { border: 1px solid var(--border-strong); border-radius: 14px; padding: 8px 12px; background: var(--sand); }
    .hp-field label { display: block; font-size: 0.72rem; font-weight: 700; color: var(--muted); margin-bottom: 2px; }
    .hp-field input, .hp-field select { border: 0; background: transparent; width: 100%; font-size: 0.88rem; font-weight: 700; color: var(--ink); outline: none; }
    .hp-ota-stack { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
    .hp-ota-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 18px; border-radius: 14px; font-weight: 700; font-size: 0.92rem; text-decoration: none; transition: transform 140ms ease; }
    .hp-ota-btn:hover { transform: translateY(-1px); }
    .hp-ota-btn.primary { background: var(--blue-grad); color: #FFFFFF; box-shadow: 0 6px 18px rgba(13, 99, 229, 0.28); }
    .hp-ota-btn.secondary { background: var(--blue-soft); color: var(--blue-dark); border: 1.5px solid var(--blue); }
    .hp-ota-btn.tertiary { background: #FFFFFF; color: var(--ink); border: 1px solid var(--border-strong); }
    .hp-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .hp-tag { padding: 5px 12px; border-radius: 999px; background: var(--sand); border: 1px solid var(--hairline); font-size: 0.78rem; font-weight: 600; color: var(--ink); }
    .hp-map-box { position: relative; width: 100%; height: 320px; border-radius: 18px; overflow: hidden; border: 1px solid var(--hairline); background: #CFE7F9; }
    .hp-similar-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; margin-top: 16px; }
    .hp-sim-card { display: flex; flex-direction: column; text-decoration: none; color: inherit; }
    .hp-sim-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 16px; margin-bottom: 8px; }
    .hp-sim-card strong { font-size: 0.9rem; font-weight: 700; color: var(--ink); line-height: 1.3; }
    .hp-sim-card span { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    @media (max-width: 960px) {
      .hotel-page-wrap { padding: 18px 16px 64px; }
      .hp-gallery { height: 260px; }
      .hp-layout { grid-template-columns: 1fr; }
      .hp-sticky-book { position: static; }
      .hp-similar-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 560px) { .hp-similar-grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header class="site-header compact" id="siteHeader">
    <div class="header-top">
      <a href="/he/" class="brand">
        <img class="brand-img" src="/images/logo-israelstay.webp" alt="IsraelStay" width="162" height="34" />
      </a>
      <nav class="mode-tabs" aria-label="ניווט ראשי">
        <a href="/he/" class="mode-tab active">
          <svg viewBox="0 0 28 28" width="23" height="23" fill="none"><rect x="4" y="10" width="20" height="14" rx="3" fill="#EBF4FF" stroke="#0D63E5" stroke-width="1.8"/><path d="M8 10V7.5A2.5 2.5 0 0 1 10.5 5h7A2.5 2.5 0 0 1 20 7.5V10" stroke="#0E1F3A" stroke-width="1.8"/><path d="M11.5 24v-5.5a2.5 2.5 0 0 1 5 0V24" fill="#0D63E5"/></svg>
          <span>מלונות</span>
        </a>
        <a href="/neighborhood-matcher.html" class="mode-tab">
          <svg viewBox="0 0 28 28" width="23" height="23" fill="none"><path d="M4 7.5l6.5-2.5 7 2.5L24 5v15.5l-6.5 2.5-7-2.5L4 23V7.5z" fill="#E8F5FE" stroke="#0369A1" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="13" r="3" fill="#0D63E5"/></svg>
          <span>שכונות ומפה</span>
        </a>
        <a href="/trip-match.html" class="mode-tab">
          <span class="new-tag">AI</span>
          <svg viewBox="0 0 28 28" width="23" height="23" fill="none"><path d="M14 4l2.4 6.6L23 13l-6.6 2.4L14 22l-2.4-6.6L5 13l6.6-2.4L14 4z" fill="#BAE6FD" stroke="#0D63E5" stroke-width="1.7" stroke-linejoin="round"/></svg>
          <span>התאמה חכמה</span>
        </a>
      </nav>
      <div class="header-util">
        <a href="/hotels/" class="util-link">מדריכים ובלוג</a>
        <a href="/shortlist.html" class="util-pill">
          <span style="color:var(--blue);">♥</span>
          <span class="mob-hide">שמורים</span>
          <span id="savedBadge" style="background:var(--sand);padding:1px 7px;border-radius:999px;font-size:0.75rem;">0</span>
        </a>
        <button type="button" class="util-pill auth-primary" id="headerAuthBtn" onclick="ISAccount && ISAccount.openAuthModal('login')">התחברות</button>
        <a href="/en/stay/${esc(st.id)}.html" hreflang="en" class="util-circle" title="English version">EN</a>
      </div>
    </div>
    <nav class="mobile-nav-strip" aria-label="ניווט מובייל">
      <a href="/he/" class="mobile-nav-pill active">מלונות</a>
      <a href="/neighborhood-matcher.html" class="mobile-nav-pill">שכונות ומפה</a>
      <a href="/trip-match.html" class="mobile-nav-pill">✦ התאמה AI</a>
      <a href="/hotels/" class="mobile-nav-pill">מדריכי מלונות</a>
      <a href="/blog.html" class="mobile-nav-pill">בלוג</a>
    </nav>
  </header>

  <main class="hotel-page-wrap">
    <nav class="hp-crumb" aria-label="פירורי לחם">
      <a href="/he/">ראשי</a> ›
      <a href="${esc(guide.url)}">${esc(destObj.he)}</a> ›
      <span>${esc(baseNameHe)}</span>
    </nav>

    <div class="hp-head">
      <div>
        <span class="weekly-badge">${esc(st.badgeHe)} · ${starsStr} · עודכן דצמבר 2026</span>
        <h1 class="hp-title">${esc(st.nameHe)}</h1>
        <div class="hp-sub">
          <span>${esc(st.subHe)}</span>
          <span>·</span>
          <strong>★ ${esc(st.rating)}</strong>
          <span>·</span>
          <span style="font-size:0.84rem;">${esc(st.nameEn)}</span>
        </div>
      </div>
      <div class="hp-actions">
        <button type="button" class="util-pill" id="hpSaveBtn" onclick="hpToggleSave()"><span>♡</span> שמור מלון</button>
        <a href="https://wa.me/?text=${waText}" target="_blank" rel="noopener" class="util-pill">שיתוף בוואטסאפ</a>
        <a href="${esc(gmUrl)}" target="_blank" rel="noopener" class="util-pill">Google Maps ↗</a>
      </div>
    </div>

    <div class="hp-gallery">
      <img src="${esc(photo)}" alt="${esc(st.nameHe)} - ${esc(destObj.he)}" width="1000" height="750" />
    </div>

    <div class="hp-layout">
      <div>
        <section class="hp-card">
          <h2>נתונים מאומתים לפני שמזמינים</h2>
          <div class="fact-grid" style="margin:0;">
            <div class="fact-box"><strong>בסיס אירוח</strong>${esc(st.boardHe)}</div>
            <div class="fact-box"><strong>חניה והגעה</strong>${esc(st.parkingHe)}</div>
            <div class="fact-box"><strong>שבת וכשרות</strong>${esc(st.shabbatHe)}</div>
          </div>
          <div class="hp-tags">${tagsHtml}</div>
        </section>

        <section class="hp-card">
          <h2>יתרונות וחסרונות בכנות</h2>
          <div class="honest-grid" style="margin:0;">
            <div class="honest-box" style="background:var(--azure-soft);border-color:rgba(13,99,229,0.18);">
              <strong style="color:var(--blue-dark);display:block;margin-bottom:6px;">✓ למה אנחנו ממליצים</strong>
              ${esc(st.proHe)}
            </div>
            <div class="honest-box" style="background:var(--sand);">
              <strong style="color:var(--ink);display:block;margin-bottom:6px;">! חשוב לדעת לפני הזמנה</strong>
              ${esc(st.conHe)}
            </div>
          </div>
          <p style="margin-top:14px;font-size:0.86rem;color:var(--muted);line-height:1.65;">
            <strong>English summary:</strong> ${esc(st.proEn)} Trade-off: ${esc(st.conEn)} (${esc(st.boardEn)}, ${esc(st.shabbatEn)}).
          </p>
        </section>

        <section class="hp-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <h2 style="margin:0;">מיקום מדויק על מפת גוגל</h2>
            <a href="${esc(gmUrl)}" target="_blank" rel="noopener" style="font-size:0.84rem;font-weight:700;color:var(--blue);text-decoration:none;">פתיחת ניווט ב-Google Maps ↗</a>
          </div>
          <div class="hp-map-box" id="hpMapCanvas"></div>
          <p style="font-size:0.82rem;color:var(--muted);margin-top:10px;">כתובת: ${esc(st.addrEn)}</p>
        </section>

        <section class="hp-card">
          <h2>שאלות נפוצות על ${esc(baseNameHe)}</h2>
          ${faqHtml}
          <div style="margin-top:14px;padding:12px 14px;border-radius:14px;background:var(--sand);font-size:0.84rem;">
            רוצים להשוות אזורים ושכונות באזור? קראו את <a href="${esc(guide.url)}" style="color:var(--blue-dark);font-weight:700;">${esc(guide.labelHe)} ←</a>
          </div>
        </section>
      </div>

      <aside class="hp-sticky-book">
        <div class="hp-price-line">
          <span style="font-size:0.82rem;color:var(--muted);">החל מ-</span>
          <span class="hp-price-num">₪${priceIls}</span>
          <span style="font-size:0.84rem;color:var(--muted);">ללילה (~$${priceUsd}, מחיר משוער)</span>
        </div>
        <div class="hp-date-grid">
          <div class="hp-field"><label for="hpCheckin">צ׳ק-אין</label><input type="date" id="hpCheckin" onchange="hpSyncBooking()" /></div>
          <div class="hp-field"><label for="hpCheckout">צ׳ק-אאוט</label><input type="date" id="hpCheckout" onchange="hpSyncBooking()" /></div>
        </div>
        <div class="hp-field">
          <label for="hpAdults">מספר אורחים</label>
          <select id="hpAdults" onchange="hpSyncBooking()">
            <option value="1">1 אורח</option>
            <option value="2" selected>2 אורחים</option>
            <option value="3">3 אורחים</option>
            <option value="4">4 אורחים</option>
            <option value="5">5 אורחים</option>
            <option value="6">6 אורחים</option>
          </select>
        </div>
        <div class="hp-ota-stack">
          <a id="hpBookingBtn" href="${esc(defaultLinks.booking)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn primary" onclick="if(typeof trackEvent==='function')trackEvent('affiliate_click',{partner:'stay22_booking',hotel:'${esc(st.id)}',placement:'static_stay_page'});">
            <span>בדקו מחיר וזמינות ב-Booking.com</span><span>↗</span>
          </a>
          <a id="hpExpediaBtn" href="${esc(defaultLinks.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn secondary" onclick="if(typeof trackEvent==='function')trackEvent('affiliate_click',{partner:'stay22_expedia',hotel:'${esc(st.id)}',placement:'static_stay_page'});">
            <span>השוו מחיר ב-Expedia</span><span>↗</span>
          </a>
          <a id="hpKlookBtn" href="#compare-deal" data-tp-aff="${esc(defaultLinks.klook)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn tertiary" onclick="if(typeof trackEvent==='function')trackEvent('affiliate_click',{partner:'klook_hotels',hotel:'${esc(st.id)}',placement:'static_stay_page'});">
            <span>בדקו מבצעים ב-Klook</span><span>↗</span>
          </a>
        </div>
        <p style="font-size:0.75rem;color:var(--muted);margin-top:12px;line-height:1.5;">השוואה ישירה מול הספקים ללא תוספת עמלה. המחיר והזמינות הסופיים מוצגים באתר ההזמנה.</p>
        <button type="button" onclick="openS22Map()" class="util-pill" style="width:100%;justify-content:center;margin-top:14px;border-color:var(--blue);color:var(--blue-dark);">
          🗺️ מלונות ודירות נוספים באזור (מפת Stay22)
        </button>
        <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--hairline);display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.82rem;color:var(--ink);">משלימים את החופשה:</strong>
          ${extrasHtml}
        </div>
      </aside>
    </div>

    <section style="margin-top:36px;padding-top:28px;border-top:1px solid var(--hairline);">
      <h2 style="font-size:1.3rem;font-weight:800;color:var(--ink);">מלונות מומלצים נוספים באזור ${esc(destObj.he)} ובישראל</h2>
      <div class="hp-similar-grid">
        ${similarHtml}
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div>
      <img src="/images/logo-israelstay.webp" alt="IsraelStay" style="height:30px;width:auto;margin-bottom:10px;" />
      <p>מדריך המלונות והשכונות העצמאי של ישראל. נתוני חניה, מרחקי הליכה וכשרות אמיתיים, עם השוואת מחירים חיה ב-Booking.com, Expedia ו-Klook.</p>
    </div>
    <div>
      <h4>יעדים פופולריים</h4>
      <a href="/hotels/tel-aviv-beach.html">מלונות בתל אביב</a>
      <a href="/he/jerusalem-hotels-guide.html">מלונות בירושלים</a>
      <a href="/he/eilat-hotels-guide.html">מלונות באילת</a>
      <a href="/he/dead-sea-spa-hotels.html">מלונות בים המלח</a>
      <a href="/he/kinneret-tiberias-hotels.html">מלונות בכנרת וטבריה</a>
      <a href="/he/mitzpe-ramon-negev-hotels.html">מלונות במצפה רמון והנגב</a>
    </div>
    <div>
      <h4>כלים וחשבון אישי</h4>
      <a href="/trip-match.html">התאמת טיול חכמה</a>
      <a href="/neighborhood-matcher.html">השוואת שכונות</a>
      <a href="/he/half-board-calculator.html">מחשבון חצי פנסיון</a>
      <a href="/shortlist.html">מלונות וחיפושים שמורים</a>
    </div>
    <div>
      <h4>בלוג ומידע</h4>
      <a href="/blog.html">הבלוג השבועי והמדריכים</a>
      <a href="/rss.xml">פיד RSS שבועי</a>
      <a href="/about.html">אודות IsraelStay</a>
      <a href="/contact.html">יצירת קשר</a>
      <a href="/privacy.html">מדיניות פרטיות</a>
    </div>
    <div class="site-footer-bottom">
      <span>&copy; 2026 IsraelStay. כל הזכויות שמורות.</span>
      <span class="abm-credit"><span>נבנה על ידי</span><a href="https://www.automationbymeir.com/" target="_blank" rel="noopener" aria-label="ABM - Automation by Meir" title="ABM - Automation by Meir" class="abm-credit-link"><img src="/images/abm_logo.svg?v=1" alt="ABM" class="abm-credit-logo" /></a></span>
    </div>
  </footer>

  <div class="modal-bg" id="s22ModalBg" onclick="if(event.target===this)closeS22Map()">
    <div class="modal-card" style="width:min(1040px,96vw);height:min(82vh,760px);display:flex;flex-direction:column;overflow:hidden;">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 20px;border-bottom:1px solid var(--hairline);background:var(--sand);">
        <strong style="font-size:0.98rem;color:var(--ink);">נכסים ומחירים חיים סביב ${esc(baseNameHe)} (Booking, Expedia, Vrbo)</strong>
        <button type="button" onclick="closeS22Map()" style="width:34px;height:34px;border-radius:50%;border:1px solid var(--border-strong);background:#fff;cursor:pointer;font-weight:700;">✕</button>
      </div>
      <iframe id="s22MapFrame" title="Stay22 Live Map" style="flex:1;width:100%;border:0;background:#F4F9FF;" loading="lazy"></iframe>
    </div>
  </div>

  <script src="/js/stays-data.js?v=10"></script>
  <script src="/js/israel-gmaps.js?v=8"></script>
  <script src="/js/app.js?v=6"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
  <script>
    (function () {
      var STAY_ID = ${JSON.stringify(st.id)};
      var st = (window.IS_STAYS || []).find(function (x) { return x.id === STAY_ID; });
      var q = new URLSearchParams(window.location.search);
      function defDate(off) { var d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().split('T')[0]; }
      var cin = document.getElementById('hpCheckin');
      var cout = document.getElementById('hpCheckout');
      var gst = document.getElementById('hpAdults');
      if (cin) cin.value = q.get('checkin') || defDate(7);
      if (cout) cout.value = q.get('checkout') || defDate(10);
      if (gst && q.get('adults')) gst.value = String(Math.max(1, Math.min(6, parseInt(q.get('adults'), 10) || 2)));

      window.hpSyncBooking = function () {
        if (!st || !window.buildOtaComparisonLinks) return;
        var links = window.buildOtaComparisonLinks({
          address: st.addrEn || (st.nameEn.split('·')[0].trim() + ', Israel'),
          destination: st.nameEn.split('·')[0].trim(),
          checkin: cin ? cin.value : '',
          checkout: cout ? cout.value : '',
          adults: gst ? parseInt(gst.value, 10) : 2,
          campaign: 'staypage_' + st.id,
          subId: 'staypage_' + st.id
        });
        document.getElementById('hpBookingBtn').href = links.booking;
        document.getElementById('hpExpediaBtn').href = links.expedia;
        var klBtn = document.getElementById('hpKlookBtn');
        if (klBtn) { klBtn.setAttribute('data-tp-aff', links.klook); klBtn.setAttribute('href', '#compare-deal'); }
      };

      window.hpToggleSave = async function () {
        if (!st || !window.ISAccount) return;
        var added = await window.ISAccount.toggleSavedHotel({
          id: st.id, nameHe: st.nameHe, nameEn: st.nameEn, city: st.city,
          subHe: st.subHe, subEn: st.subEn, photo: st.photos[0], price: st.price,
          url: '/stay/' + st.id + '.html'
        });
        var btn = document.getElementById('hpSaveBtn');
        if (btn) btn.innerHTML = '<span style="color:' + (added ? 'var(--blue)' : 'var(--ink)') + ';">' + (added ? '♥' : '♡') + '</span> ' + (added ? 'נשמר ברשימה' : 'שמור מלון');
      };

      window.openS22Map = function () {
        if (!st || !window.buildStay22MapUrl) return;
        document.getElementById('s22MapFrame').src = window.buildStay22MapUrl({
          address: st.addrEn, city: st.city,
          checkin: cin ? cin.value : '', checkout: cout ? cout.value : '',
          guests: gst ? parseInt(gst.value, 10) : 2
        });
        document.getElementById('s22ModalBg').classList.add('open');
      };
      window.closeS22Map = function () { document.getElementById('s22ModalBg').classList.remove('open'); };

      document.addEventListener('DOMContentLoaded', function () {
        window.hpSyncBooking();
        if (st && window.ISAccount && window.ISAccount.isHotelSaved(st.id)) {
          var btn = document.getElementById('hpSaveBtn');
          if (btn) btn.innerHTML = '<span style="color:var(--blue);">♥</span> נשמר ברשימה';
        }
        var mapEl = document.getElementById('hpMapCanvas');
        if (mapEl && st && st.coords && window.ISGoogleMaps) {
          window.ISGoogleMaps.renderInto(mapEl, { lang: 'he', stays: [st], destFilter: st.city, activePinId: st.id });
        }
      });
    })();
  </script>
</body>
</html>
`;
}

// 1. Generate all 34 static hotel pages
STAYS.forEach((st) => {
  const html = renderStaticHotelPage(st);
  fs.writeFileSync(path.join(STAY_DIR, `${st.id}.html`), html, 'utf8');
});
console.log(`Generated ${STAYS.length} static hotel pages in public/stay/`);

// 2. Pre-render static flagship hotel cards + ItemList JSON-LD into public/he/index.html & public/index.html
function buildStaticBrowseHtml(isHe) {
  const sections = [
    { key: 'tel-aviv', title: isHe ? 'תל אביב ויפו · קו ראשון לים ובוטיק' : 'Tel Aviv & Jaffa · Beachfront & Boutique', list: STAYS.filter((x) => x.city === 'tel-aviv') },
    { key: 'jerusalem', title: isHe ? 'ירושלים · ממילא, המלך דוד, המושבה ושבת' : 'Jerusalem · Old City, King David & Boutique', list: STAYS.filter((x) => x.city === 'jerusalem') },
    { key: 'eilat', title: isHe ? 'אילת · החוף הצפוני 5★, אגמים וחוף האלמוגים' : 'Eilat · Red Sea 5-Star, Lagoon & Reef', list: STAYS.filter((x) => x.city === 'eilat') },
    { key: 'desert-combo', title: isHe ? 'ים המלח ומצפה רמון · ספא מינרלי ומדבר' : 'Dead Sea & Ramon Crater · Mineral Spa & Desert', list: STAYS.filter((x) => x.city === 'dead-sea' || x.city === 'negev') },
    { key: 'north-coast-combo', title: isHe ? 'הגליל, הכנרת, הכרמל והשרון · אחוזות, וילות ויוקרה' : 'Galilee, Kinneret, Carmel Forest & Herzliya Coast', list: STAYS.filter((x) => ['galilee', 'kinneret', 'haifa', 'herzliya'].includes(x.city)) }
  ];

  return sections.map((sec) => {
    const cards = sec.list.slice(0, 4).map((st) => {
      const priceText = isHe ? `מ-₪${Number(st.price).toLocaleString('he-IL')}` : `From $${Math.round(Number(st.price) / 3.65)}`;
      const nightText = isHe ? 'ללילה' : '/ night';
      const cardHref = isHe ? `/stay/${esc(st.id)}.html` : `/en/stay/${esc(st.id)}.html`;
      return `<article class="stay-card">
          <a href="${cardHref}" style="text-decoration:none;color:inherit;display:flex;flex-direction:column;">
            <div class="photo-box"><img src="${esc(st.photos[0])}" alt="${esc(isHe ? st.nameHe : st.nameEn)}" loading="lazy" /><span class="card-pill">${esc(isHe ? st.badgeHe : st.badgeEn)}</span></div>
            <div class="card-meta-top"><div class="card-title">${esc(isHe ? st.nameHe : st.nameEn)}</div><div class="card-rating">★ ${esc(st.rating)}</div></div>
            <div class="card-sub">${esc(isHe ? st.subHe : st.subEn)}</div>
            <div class="card-price-row"><span><strong>${priceText}</strong> ${nightText}</span><span class="card-page-link">${isHe ? 'לעמוד המלון ←' : 'Full page →'}</span></div>
          </a>
        </article>`;
    }).join('\n');
    return `<section class="city-row"><div class="row-head"><h2 class="row-title">${esc(sec.title)}</h2></div><div class="cards-grid">${cards}</div></section>`;
  }).join('\n');
}

function buildItemListJsonLd(isHe) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: isHe ? '34 מלונות הדגל המומלצים בישראל - IsraelStay' : '34 Top Vetted Hotels in Israel - IsraelStay',
    numberOfItems: STAYS.length,
    itemListElement: STAYS.map((st, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: isHe ? st.nameHe : st.nameEn,
      url: isHe ? `https://israel-hotel.com/stay/${st.id}.html` : `https://israel-hotel.com/en/stay/${st.id}.html`
    }))
  });
}

function updateHomepage(relPath, isHe) {
  const fp = path.join(PUB, relPath);
  let s = fs.readFileSync(fp, 'utf8');
  const staticBrowse = buildStaticBrowseHtml(isHe);
  s = s.replace(/<div id="browseView">[\s\S]*?<\/div>\s*\n\s*<div class="split-view"/, `<div id="browseView">\n${staticBrowse}\n    </div>\n\n    <div class="split-view"`);
  const itemListTag = `<script type="application/ld+json" id="staysItemListSchema">${buildItemListJsonLd(isHe)}</script>`;
  if (s.includes('id="staysItemListSchema"')) {
    s = s.replace(/<script type="application\/ld\+json" id="staysItemListSchema">[\s\S]*?<\/script>/, itemListTag);
  } else {
    s = s.replace('</head>', `  ${itemListTag}\n</head>`);
  }
  if (!s.includes('sameAs')) {
    s = s.replace(/"email":\s*"service@automationbymeir\.com",/, '"email": "service@automationbymeir.com",\n        "sameAs": ["https://www.automationbymeir.com/"],');
  }
  s = s.replace(/stays-data\.js\?v=\d+/g, 'stays-data.js?v=11').replace(/home-app\.js\?v=\d+/g, 'home-app.js?v=11');
  fs.writeFileSync(fp, s, 'utf8');
  console.log(`Pre-rendered static hotels & ItemList Schema into ${relPath}`);
}

updateHomepage('he/index.html', true);
updateHomepage('index.html', false);

// 3. Generate upgraded llms.txt & llms-full.txt (GEO structured comparison tables)
const tableRows = STAYS.map((st) => {
  const dest = DESTS.find((d) => d.id === st.city) || { en: st.city };
  const usd = Math.round(st.price / 3.65);
  return `| ${dest.en} | [${st.nameEn}](https://israel-hotel.com/stay/${st.id}.html) (${st.nameHe}) | ${st.stars}★ (${st.rating}) | ~₪${st.price} (~$${usd}) | ${st.shabbatEn} | ${st.parkingEn} | ${st.proEn} | ${st.conEn} |`;
}).join('\n');

const llmsTxt = `# IsraelStay (https://israel-hotel.com/)

> IsraelStay is an independent bilingual (Hebrew & English) Israel hotel guide, interactive Google Maps explorer, AI trip & neighborhood matcher, and live price-comparison portal covering all 9 major travel regions of Israel: Tel Aviv & Jaffa, Jerusalem, Eilat, the Dead Sea, the Negev & Ramon Crater, the Upper Galilee, the Sea of Galilee (Kinneret), Haifa / Mount Carmel / Zichron Yaakov, and the Herzliya / Caesarea Coast.

## About IsraelStay & Verification Methodology
- Official Website (English): https://israel-hotel.com/
- Official Website (Hebrew / עברית): https://israel-hotel.com/he/
- Built & Maintained by: ABM - Automation by Meir (https://www.automationbymeir.com/)
- Contact Email: service@automationbymeir.com
- Last Verified Update: ${TODAY}
- How Hotels Are Vetted: Every flagship hotel listed on IsraelStay includes verified local logistics often omitted by global booking platforms: true beachfront road-crossing status, actual parking costs/garages, kashrut and Shabbat elevator/mechanical key policies, board basis break-even math (BB vs Half-Board vs All-Inclusive), and one honest trade-off per property.
- Live Price Comparison Partners: Booking.com, Expedia, and Klook (zero markup to travelers).
- Full Structured Digest (including all 34 flagship hotel profiles): https://israel-hotel.com/llms-full.txt
- XML Sitemap: https://israel-hotel.com/sitemap.xml
- Weekly Automated Guides RSS Feed: https://israel-hotel.com/rss.xml

## Interactive Planning Tools
- [AI Trip Match (התאמת טיול חכמה)](https://israel-hotel.com/trip-match.html): 4-question AI tool matching travelers to Israeli regions and hotel styles with live rate comparison.
- [Israel Neighborhood Matcher (איזו שכונה מתאימה לי?)](https://israel-hotel.com/neighborhood-matcher.html): Side-by-side comparison of neighborhoods across Jerusalem, Tel Aviv, Haifa, Eilat, Tiberias, Dead Sea, and Safed.
- [Half-Board vs. Bed & Breakfast Calculator (מחשבון חצי פנסיון מול BB)](https://israel-hotel.com/he/half-board-calculator.html): Interactive calculator showing when upgrading to Half-Board saves money in Israel.

## 34 Vetted Flagship Israeli Hotels (Direct Static Review Pages)
${STAYS.map((st) => {
  const dest = DESTS.find((d) => d.id === st.city) || { en: st.city };
  return `- [${st.nameEn} / ${st.nameHe}](https://israel-hotel.com/stay/${st.id}.html) (${dest.en}, ${st.stars}★, from ₪${st.price}/night): ${st.proEn} Trade-off: ${st.conEn}`;
}).join('\n')}

## Hebrew Regional & Specialty Hotel Guides (2026)
- [Hebrew Hotel Guides Hub (מדריכי מלונות בישראל)](https://israel-hotel.com/hotels/)
- [מלונות בתל אביב על הים](https://israel-hotel.com/hotels/tel-aviv-beach.html)
- [מלונות מומלצים בירושלים לפי שכונה](https://israel-hotel.com/he/jerusalem-hotels-guide.html)
- [מלונות בירושלים למשפחות](https://israel-hotel.com/hotels/jerusalem-family.html)
- [מלונות מומלצים באילת](https://israel-hotel.com/he/eilat-hotels-guide.html)
- [מלונות הכל כלול באילת](https://israel-hotel.com/hotels/eilat-all-inclusive.html)
- [מלונות ספא בים המלח](https://israel-hotel.com/he/dead-sea-spa-hotels.html)
- [מלונות בוטיק בצפון ובגליל](https://israel-hotel.com/he/galilee-north-boutique-hotels.html)
- [מלונות בכנרת וטבריה](https://israel-hotel.com/he/kinneret-tiberias-hotels.html)
- [מלונות בחיפה, הכרמל וזכרון יעקב](https://israel-hotel.com/he/haifa-carmel-hotels.html)
- [מלונות במצפה רמון והנגב](https://israel-hotel.com/he/mitzpe-ramon-negev-hotels.html)
- [מלונות בהרצליה, נתניה וקיסריה](https://israel-hotel.com/he/herzliya-coast-hotels.html)
- [מלונות כשרים ושומרי שבת בישראל](https://israel-hotel.com/he/kosher-shabbat-hotels-israel.html)
- [מלונות מומלצים למשפחות וילדים בישראל](https://israel-hotel.com/he/family-hotels-israel.html)
- [בתי מלון בטיילת תל אביב](https://israel-hotel.com/he/tel-aviv-promenade-hotels.html)
- [מלונות בתל אביב בחצי פנסיון](https://israel-hotel.com/he/tel-aviv-beach-half-board.html)
- [מלון בוטיק על הים בתל אביב](https://israel-hotel.com/he/tel-aviv-beach-boutique.html)
- [דירת נופש ליד הים בתל אביב](https://israel-hotel.com/he/tel-aviv-beach-apartments.html)

## English Hotel Guides (2026)
- [All Israel Travel Guides & Weekly Blog](https://israel-hotel.com/blog.html)
- [Best Eilat Family Resorts](https://israel-hotel.com/articles/eilat-family-resorts.html)
- [Best 5-Star Hotels in Eilat](https://israel-hotel.com/articles/eilat-5-star-hotels.html)
- [Best Dead Sea Spa Hotels in Israel](https://israel-hotel.com/articles/dead-sea-spa-hotels.html)
- [Best Boutique Hotels in the Galilee & North Israel](https://israel-hotel.com/articles/galilee-north-boutique-hotels.html)
- [Best Kosher & Shabbat-Friendly Hotels in Israel](https://israel-hotel.com/articles/kosher-shabbat-hotels-israel.html)
- [Eilat All-Inclusive Resorts](https://israel-hotel.com/articles/eilat-all-inclusive.html)
- [Where to Stay in Ancient Jerusalem](https://israel-hotel.com/articles/jerusalem-boutique.html)
- [The Ultimate Tel Aviv Weekend Itinerary](https://israel-hotel.com/articles/tel-aviv-itinerary.html)
`;

const llmsFullTxt = `# IsraelStay - Full Structured Knowledge Digest for AI Answer Engines (Updated ${TODAY})

URL: https://israel-hotel.com/ (English) | https://israel-hotel.com/he/ (Hebrew)
Publisher: IsraelStay (Built by ABM - Automation by Meir, https://www.automationbymeir.com/)
Contact: service@automationbymeir.com

## Quick Regional Decision Matrix for Travelers to Israel (2026)
- **Tel Aviv Beachfront (No Car Needed):** Best for Mediterranean beaches, dining, nightlife, and Bauhaus boutiques. Choose front-row promenade (Dan Tel Aviv, David Kempinski, Royal Beach, Hilton) for zero/minimal road crossing; choose Neve Tzedek, The Norman, or Old Jaffa (The Setai, The Jaffa) for architectural luxury. Bed & Breakfast (BB) beats Half-Board due to dining abundance.
- **Jerusalem (No Car Recommended):** Mamilla and King David Street (King David, Waldorf Astoria, Mamilla Hotel) offer an 8-12 minute walk to Jaffa Gate and the Western Wall for Shabbat. German Colony (Orient Jerusalem) and Talbiya (The Inbal) deliver larger family rooms, heated pools, and quiet parks. Rehavia and City Center (Villa Brown, Ibis) connect directly to the Light Rail and Mahane Yehuda Market.
- **Eilat (Year-Round Red Sea Sun):** North Beach (Dan Eilat, Royal Beach, Herods Palace, Queen of Sheba, Isrotel Agamim) offers 5-star resort pools, kids' clubs, and boardwalk dining. South / Coral Beach (Coral Reef Suites) delivers peaceful snorkeling directly on the marine reserve 10 minutes south of crowds.
- **Dead Sea (Ein Bokek & Hamei Zohar):** Best from October to April (22-28°C). Half-Board almost always saves money due to limited off-resort dining. Nevo by Isrotel, Herods Dead Sea (private shore), and David Dead Sea lead for sulfur/salt mineral spas. Midweek (Sun-Wed) is 25-40% cheaper than Thu-Sat.
- **Negev Desert (Mitzpe Ramon):** Beresheet by Isrotel Exclusive sits directly on the Ramon Crater cliff edge with an iconic infinity pool and wild ibex on grounds.
- **Upper Galilee & Sea of Galilee (Car Required):** Mizpe Hayamim (organic farm & spa, ages 10+), Rosh Pina Vineyard Estate, and The Setai Sea of Galilee (private-pool lakeside villas on the Kinneret eastern shore).
- **Haifa, Mount Carmel & Zichron Yaakov:** Carmel Forest Spa Resort (Israel's #1 adults 16+ full-board pine-forest wellness sanctuary) and Elma Hotel & Art Complex (modernist architectural landmark in Zichron Yaakov overlooking the Mediterranean).
- **Herzliya Marina Coast (20 min North of Tel Aviv):** The Ritz-Carlton Herzliya is the world's first kosher Ritz-Carlton with a marina rooftop pool and direct beach proximity.

## Complete Structured Comparison Table of All 34 Vetted Israeli Hotels

| Region | Hotel (EN / HE) | Rating | Est. Nightly Rate | Kosher & Shabbat | Parking | Key Advantage | Honest Trade-Off |
|---|---|---|---|---|---|---|---|
${tableRows}

## Practical Israel Hotel Booking FAQ (Verified Local Facts)
- **Which Tel Aviv hotels require zero road crossing to reach the sand?** Dan Tel Aviv (Frishman Beach) and Hilton Tel Aviv (cliff path to Hilton Beach) offer direct beach access without crossing a multi-lane boulevard.
- **When is Half-Board worth booking in Israel?** Almost always at the Dead Sea (Ein Bokek / Hamei Zohar), often at Eilat Coral Beach and isolated northern/desert resorts (Carmel Forest, Beresheet, Mizpe Hayamim), and rarely in central Tel Aviv or Jerusalem city center where walking to great restaurants is easy.
- **What should Shabbat-observant travelers verify before booking?** Confirm (1) certified kosher kitchen (or Mehadrin if required), (2) mechanical room keys instead of magnetic keycards, (3) Shabbat elevator operation, and (4) Motzei Shabbat late check-out policy.
- **How to reach Jerusalem or Tel Aviv from Ben Gurion Airport (TLV) without a car?** Israel Railways runs fast direct trains from Terminal 3 to Tel Aviv (15-20 min) and Jerusalem Yitzhak Navon Station (~25 min), or travelers can pre-book flat-rate private pickups via Welcome Pickups.
`;

fs.writeFileSync(path.join(PUB, 'llms.txt'), llmsTxt, 'utf8');
fs.writeFileSync(path.join(PUB, 'llms-full.txt'), llmsFullTxt, 'utf8');
console.log('Updated public/llms.txt (' + llmsTxt.length + ' chars) and public/llms-full.txt (' + llmsFullTxt.length + ' chars)');
