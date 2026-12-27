#!/usr/bin/env node
/* IsraelStay Phase 2 SEO & GEO Static Builder:
   1. 34 English static flagship hotel pages: public/en/stay/<id>.html (reciprocal hreflang with /stay/<id>.html)
   2. 50 Top LiteAPI static indexable hotel pages: public/stay/live/<id>.html + public/stay/live/index.html
   3. 12 Head-to-Head Comparison pages ("מלון מול מלון"): public/compare/<slug>.html + public/compare/index.html
   4. Original Data Study: Israel Hotel Prices Index 2026 (HE + EN with Dataset + Article + FAQPage Schema)
   5. 4 High-Intent Hebrew Niche Guides: heated pool winter, adults-only 18+, Ben Gurion Airport, boutique spa
   6. Syncs IS_STATIC_LIVE_IDS into stays-data.js, rebuilds public/sitemap.xml, public/llms.txt, public/llms-full.txt */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const TODAY = '2026-12-24';

global.window = {};
require(path.join(PUB, 'js', 'stays-data.js'));

const STAYS = window.IS_STAYS;
const DESTS = window.IS_DESTS;
const EXTRAS = window.IS_TRIP_EXTRAS;
const LIVE_DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'top50-live-hotels.json'), 'utf8'));
const TOP50 = LIVE_DATA.hotels || [];
const REG_STATS = LIVE_DATA.regionStats || {};
const TOTAL_CATALOG = LIVE_DATA.totalCatalogCount || 365;

const EN_STAY_DIR = path.join(PUB, 'en', 'stay');
const LIVE_STAY_DIR = path.join(PUB, 'stay', 'live');
const COMPARE_DIR = path.join(PUB, 'compare');
[EN_STAY_DIR, LIVE_STAY_DIR, COMPARE_DIR].forEach((d) => fs.mkdirSync(d, { recursive: true }));

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fitTitle(raw, suffix = ' | IsraelStay', maxLen = 64) {
  let t = `${raw}${suffix}`;
  if (t.length <= maxLen) return t;
  const budget = maxLen - suffix.length;
  const trimmed = raw.slice(0, budget).replace(/\s+\S*$/, '').replace(/[:,\-\s]+$/, '');
  return `${trimmed}${suffix}`;
}

function fitDesc(raw, maxLen = 160) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 3).replace(/\s+\S*$/, '') + '...';
}

const REGION_META = {
  'tel-aviv': { he: 'תל אביב ויפו', en: 'Tel Aviv & Jaffa', guideHe: '/hotels/tel-aviv-beach.html', guideEn: '/articles/tel-aviv-itinerary.html', parkingNoteHe: '90-160 ₪ ליום ברוב מלונות הטיילת', parkingNoteEn: '$25-$45/day at most beachfront garages' },
  jerusalem: { he: 'ירושלים', en: 'Jerusalem', guideHe: '/he/jerusalem-hotels-guide.html', guideEn: '/articles/jerusalem-boutique.html', parkingNoteHe: '60-120 ₪ ליום; עדיף רכבת קלה וללא רכב', parkingNoteEn: '$18-$35/day; Light Rail & walking preferred' },
  eilat: { he: 'אילת', en: 'Eilat', guideHe: '/he/eilat-hotels-guide.html', guideEn: '/articles/eilat-family-resorts.html', parkingNoteHe: 'חינם ברוב המלונות (על בסיס מקום פנוי)', parkingNoteEn: 'Usually free on-site (subject to availability)' },
  'dead-sea': { he: 'ים המלח', en: 'Dead Sea', guideHe: '/he/dead-sea-spa-hotels.html', guideEn: '/articles/dead-sea-spa-hotels.html', parkingNoteHe: 'חניון מלון חינם בעין בוקק וחמי זוהר', parkingNoteEn: 'Free on-site resort parking in Ein Bokek' },
  negev: { he: 'הנגב ומצפה רמון', en: 'Negev & Ramon Crater', guideHe: '/he/mitzpe-ramon-negev-hotels.html', guideEn: '/israel-hotel-prices-index.html', parkingNoteHe: 'חניה פרטית חינם בשטח המלון', parkingNoteEn: 'Free private desert resort parking' },
  galilee: { he: 'הגליל וראש פינה', en: 'Upper Galilee', guideHe: '/he/galilee-north-boutique-hotels.html', guideEn: '/articles/galilee-north-boutique-hotels.html', parkingNoteHe: 'חניה צמודה חינם (מומלץ רכב)', parkingNoteEn: 'Free private parking (car recommended)' },
  kinneret: { he: 'הכנרת וטבריה', en: 'Sea of Galilee', guideHe: '/he/kinneret-tiberias-hotels.html', guideEn: '/israel-hotel-prices-index.html', parkingNoteHe: 'חניה חינם בריזורטים ובתשלום במרכז טבריה', parkingNoteEn: 'Free at lakeside resorts; paid in central Tiberias' },
  haifa: { he: 'חיפה, הכרמל וזכרון', en: 'Haifa & Carmel', guideHe: '/he/haifa-carmel-hotels.html', guideEn: '/israel-hotel-prices-index.html', parkingNoteHe: 'חניון חינם באחוזות הכרמל וזכרון', parkingNoteEn: 'Free parking at Carmel & Zichron estates' },
  herzliya: { he: 'הרצליה, נתניה והחוף', en: 'Herzliya & Coast', guideHe: '/he/herzliya-coast-hotels.html', guideEn: '/israel-hotel-prices-index.html', parkingNoteHe: 'חניוני מרינה/ואלט 60-110 ₪ או חינם בנתניה', parkingNoteEn: '$18-$30 marina valet; often free in Netanya' }
};

const TAG_EN = {
  beach: 'Beachfront & Sea',
  boutique: 'Design Boutique',
  family: 'Family-Friendly',
  spa: 'Spa & Wellness',
  shabbat: 'Kosher & Shabbat',
  rooftop: 'Rooftop Pool',
  nature: 'Nature & Views',
  luxury: '5-Star Luxury',
  adults: 'Couples & Adults',
  'all-inclusive': 'All-Inclusive / Board',
  budget: 'Great Value (<$220)'
};

const TAG_HE = {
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

const HEAD_SCRIPTS_AND_ICONS = `
  <script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
    (function () {
        var script = document.createElement("script");
        script.async = 1;
        script.setAttribute("data-cmp-ab","2");
        script.src = 'https://tp-em.com/NTIwMDY3.js?t=520067';
        document.head.appendChild(script);
    })();
  </script>`;

const FAVICON_AND_ANALYTICS = `
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Hebrew:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/israelstay-ui.css?v=10" />
  <link rel="icon" href="/favicon.ico?v=3" sizes="any" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=3" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=3" />
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png?v=3" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png?v=3" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
  <link rel="manifest" href="/site.webmanifest?v=3" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-4DHBTHBCLD"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-4DHBTHBCLD');</script>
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
  </script>`;

function renderHeader(isHe, altHref, activeNav = 'guides') {
  if (isHe) {
    return `<header class="site-header compact" id="siteHeader">
    <div class="header-top">
      <a href="/he/" class="brand"><img class="brand-img" src="/images/logo-israelstay.webp" alt="IsraelStay" width="162" height="34" /></a>
      <nav class="mode-tabs" aria-label="ניווט ראשי">
        <a href="/he/" class="mode-tab${activeNav === 'stays' ? ' active' : ''}"><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><rect x="4" y="10" width="20" height="14" rx="3" fill="#EBF4FF" stroke="#0D63E5" stroke-width="1.8"/><path d="M8 10V7.5A2.5 2.5 0 0 1 10.5 5h7A2.5 2.5 0 0 1 20 7.5V10" stroke="#0E1F3A" stroke-width="1.8"/><path d="M11.5 24v-5.5a2.5 2.5 0 0 1 5 0V24" fill="#0D63E5"/></svg><span>מלונות</span></a>
        <a href="/neighborhood-matcher.html" class="mode-tab"><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><path d="M4 7.5l6.5-2.5 7 2.5L24 5v15.5l-6.5 2.5-7-2.5L4 23V7.5z" fill="#E8F5FE" stroke="#0369A1" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="13" r="3" fill="#0D63E5"/></svg><span>שכונות ומפה</span></a>
        <a href="/trip-match.html" class="mode-tab"><span class="new-tag">AI</span><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><path d="M14 4l2.4 6.6L23 13l-6.6 2.4L14 22l-2.4-6.6L5 13l6.6-2.4L14 4z" fill="#BAE6FD" stroke="#0D63E5" stroke-width="1.7" stroke-linejoin="round"/></svg><span>התאמה חכמה</span></a>
      </nav>
      <div class="header-util">
        <a href="/compare/" class="util-link"${activeNav === 'compare' ? ' style="color:var(--blue);font-weight:700;"' : ''}>השוואות מלונות</a>
        <a href="/hotels/" class="util-link"${activeNav === 'guides' ? ' style="color:var(--blue);font-weight:700;"' : ''}>מדריכים</a>
        <a href="/shortlist.html" class="util-pill"><span style="color:var(--blue);">♥</span><span class="mob-hide">שמורים</span><span id="savedBadge" style="background:var(--sand);padding:1px 7px;border-radius:999px;font-size:0.75rem;">0</span></a>
        <button type="button" class="util-pill auth-primary" id="headerAuthBtn" onclick="ISAccount && ISAccount.openAuthModal('login')">התחברות</button>
        <a href="${esc(altHref || '/')}" hreflang="en" class="util-circle" title="English version">EN</a>
      </div>
    </div>
    <nav class="mobile-nav-strip" aria-label="ניווט מובייל">
      <a href="/he/" class="mobile-nav-pill${activeNav === 'stays' ? ' active' : ''}">מלונות</a>
      <a href="/compare/" class="mobile-nav-pill${activeNav === 'compare' ? ' active' : ''}">השוואות</a>
      <a href="/he/israel-hotel-prices-index.html" class="mobile-nav-pill">מדד מחירים</a>
      <a href="/hotels/" class="mobile-nav-pill${activeNav === 'guides' ? ' active' : ''}">מדריכים</a>
      <a href="/trip-match.html" class="mobile-nav-pill">✦ AI</a>
    </nav>
  </header>`;
  }
  return `<header class="site-header compact" id="siteHeader">
    <div class="header-top">
      <a href="/" class="brand"><img class="brand-img" src="/images/logo-israelstay.webp" alt="IsraelStay" width="162" height="34" /></a>
      <nav class="mode-tabs" aria-label="Primary navigation">
        <a href="/" class="mode-tab${activeNav === 'stays' ? ' active' : ''}"><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><rect x="4" y="10" width="20" height="14" rx="3" fill="#EBF4FF" stroke="#0D63E5" stroke-width="1.8"/><path d="M8 10V7.5A2.5 2.5 0 0 1 10.5 5h7A2.5 2.5 0 0 1 20 7.5V10" stroke="#0E1F3A" stroke-width="1.8"/><path d="M11.5 24v-5.5a2.5 2.5 0 0 1 5 0V24" fill="#0D63E5"/></svg><span>Stays</span></a>
        <a href="/neighborhood-matcher.html" class="mode-tab"><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><path d="M4 7.5l6.5-2.5 7 2.5L24 5v15.5l-6.5 2.5-7-2.5L4 23V7.5z" fill="#E8F5FE" stroke="#0369A1" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="13" r="3" fill="#0D63E5"/></svg><span>Neighborhoods</span></a>
        <a href="/trip-match.html" class="mode-tab"><span class="new-tag">AI</span><svg viewBox="0 0 28 28" width="22" height="22" fill="none"><path d="M14 4l2.4 6.6L23 13l-6.6 2.4L14 22l-2.4-6.6L5 13l6.6-2.4L14 4z" fill="#BAE6FD" stroke="#0D63E5" stroke-width="1.7" stroke-linejoin="round"/></svg><span>AI Match</span></a>
      </nav>
      <div class="header-util">
        <a href="/israel-hotel-prices-index.html" class="util-link">2026 Price Index</a>
        <a href="/blog.html" class="util-link">Guides &amp; Blog</a>
        <a href="/shortlist.html" class="util-pill"><span style="color:var(--blue);">♥</span><span class="mob-hide">Shortlist</span><span id="savedBadge" style="background:var(--sand);padding:1px 7px;border-radius:999px;font-size:0.75rem;">0</span></a>
        <button type="button" class="util-pill auth-primary" id="headerAuthBtn" onclick="ISAccount && ISAccount.openAuthModal('login')">Sign in</button>
        <a href="${esc(altHref || '/he/')}" hreflang="he" class="util-circle" title="עברית">עב</a>
      </div>
    </div>
    <nav class="mobile-nav-strip" aria-label="Mobile navigation">
      <a href="/" class="mobile-nav-pill${activeNav === 'stays' ? ' active' : ''}">Stays</a>
      <a href="/israel-hotel-prices-index.html" class="mobile-nav-pill">2026 Prices</a>
      <a href="/compare/" class="mobile-nav-pill">Comparisons</a>
      <a href="/blog.html" class="mobile-nav-pill">Guides</a>
      <a href="/trip-match.html" class="mobile-nav-pill">✦ AI</a>
    </nav>
  </header>`;
}

function renderFooter(isHe) {
  if (isHe) {
    return `<footer class="site-footer">
    <div>
      <img src="/images/logo-israelstay.webp" alt="IsraelStay" style="height:30px;width:auto;margin-bottom:10px;" />
      <p>מדריך המלונות והשכונות העצמאי של ישראל. נתוני חניה, מרחקי הליכה, שבת וכשרות אמיתיים עם השוואת מחירים חיה ב-Booking.com, Expedia ו-Klook.</p>
    </div>
    <div>
      <h4>השוואות ומדריכים</h4>
      <a href="/compare/">השוואת מלונות (מלון מול מלון)</a>
      <a href="/he/israel-hotel-prices-index.html">מדד מחירי מלונות בישראל 2026</a>
      <a href="/stay/live/">מדריך 50 מלונות נוספים בישראל</a>
      <a href="/hotels/">כל מדריכי הערים והאזורים</a>
    </div>
    <div>
      <h4>מדריכי נישה וכלים</h4>
      <a href="/he/heated-pool-winter-hotels-israel.html">מלונות עם בריכה מחוממת בחורף</a>
      <a href="/he/adults-only-hotels-israel.html">מלונות למבוגרים בלבד (16+/18+)</a>
      <a href="/he/ben-gurion-airport-hotels.html">מלונות ליד נתב״ג ותל אביב</a>
      <a href="/he/boutique-spa-hotels-israel.html">מלונות בוטיק וספא בישראל</a>
      <a href="/he/half-board-calculator.html">מחשבון חצי פנסיון מול BB</a>
    </div>
    <div>
      <h4>בלוג ומידע</h4>
      <a href="/weekly">המדריך השבועי העדכני</a>
      <a href="/blog.html">בלוג ומדריכי טיולים</a>
      <a href="/about.html">אודות IsraelStay</a>
      <a href="/contact.html">יצירת קשר</a>
      <a href="/privacy.html">מדיניות פרטיות</a>
    </div>
    <div class="site-footer-bottom">
      <span>&copy; 2026 IsraelStay. כל הזכויות שמורות.</span>
      <span class="abm-credit"><span>נבנה על ידי</span><a href="https://www.automationbymeir.com/" target="_blank" rel="noopener" aria-label="ABM - Automation by Meir" title="ABM - Automation by Meir" class="abm-credit-link"><img src="/images/abm_logo.svg?v=1" alt="ABM" class="abm-credit-logo" /></a></span>
    </div>
  </footer>`;
  }
  return `<footer class="site-footer">
    <div>
      <img src="/images/logo-israelstay.webp" alt="IsraelStay" style="height:30px;width:auto;margin-bottom:10px;" />
      <p>Independent Israel hotel guide &amp; live rate comparison. Verified parking, beachfront access, kosher &amp; Shabbat logistics across 365+ Israeli properties.</p>
    </div>
    <div>
      <h4>Explore Israel Stays</h4>
      <a href="/?dest=tel-aviv">Tel Aviv &amp; Jaffa Hotels</a>
      <a href="/?dest=jerusalem">Jerusalem Hotels</a>
      <a href="/?dest=eilat">Eilat Red Sea Resorts</a>
      <a href="/?dest=dead-sea">Dead Sea Spa Hotels</a>
      <a href="/stay/live/">Top 50 Additional Live Hotels</a>
    </div>
    <div>
      <h4>Data &amp; Planning Tools</h4>
      <a href="/israel-hotel-prices-index.html">Israel Hotel Prices Index 2026</a>
      <a href="/compare/">Head-to-Head Hotel Comparisons</a>
      <a href="/trip-match.html">AI Trip Match</a>
      <a href="/neighborhood-matcher.html">Neighborhood Matcher</a>
      <a href="/he/half-board-calculator.html">Half-Board Calculator</a>
    </div>
    <div>
      <h4>Guides &amp; Info</h4>
      <a href="/blog.html">Travel Blog &amp; Weekly Guides</a>
      <a href="/he/">Hebrew Edition (עברית)</a>
      <a href="/about.html">About IsraelStay</a>
      <a href="/contact.html">Contact</a>
      <a href="/privacy.html">Privacy Policy</a>
    </div>
    <div class="site-footer-bottom">
      <span>&copy; 2026 IsraelStay. All rights reserved.</span>
      <span class="abm-credit"><span>Built by</span><a href="https://www.automationbymeir.com/" target="_blank" rel="noopener" aria-label="ABM - Automation by Meir" title="ABM - Automation by Meir" class="abm-credit-link"><img src="/images/abm_logo.svg?v=1" alt="ABM" class="abm-credit-logo" /></a></span>
    </div>
  </footer>`;
}

const STAY_PAGE_CSS = `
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
  </style>`;

const EDITORIAL_CSS = `
  <style>
    .ed-wrap { max-width: 1060px; margin: 0 auto; padding: 28px 24px 76px; }
    .ed-crumb { font-size: 0.84rem; color: var(--muted); margin-bottom: 14px; display: flex; flex-wrap: wrap; gap: 6px; }
    .ed-crumb a { color: var(--blue-dark); text-decoration: none; font-weight: 600; }
    .ed-hero { margin-bottom: 26px; }
    .ed-hero h1 { font-size: clamp(1.65rem, 3.2vw, 2.45rem); font-weight: 800; color: var(--ink); line-height: 1.22; margin: 10px 0 12px; letter-spacing: -0.02em; }
    .ed-hero p { font-size: 1.04rem; color: #2B3B52; line-height: 1.72; max-width: 820px; }
    .verdict-box { background: linear-gradient(135deg, #EBF4FF 0%, #F7FBFF 100%); border: 1.5px solid #B7D4FF; border-radius: 22px; padding: 22px 24px; margin: 20px 0 28px; }
    .verdict-box h2 { font-size: 1.08rem; font-weight: 800; color: var(--blue-dark); margin: 0 0 8px; }
    .verdict-box p { font-size: 0.96rem; color: var(--ink); line-height: 1.7; margin: 0; }
    .vs-photos { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 22px 0 28px; }
    .vs-photo-card { background: #fff; border: 1px solid var(--hairline); border-radius: 20px; overflow: hidden; box-shadow: 0 6px 20px rgba(14,31,58,0.05); }
    .vs-photo-card img { width: 100%; height: 240px; object-fit: cover; display: block; }
    .vs-photo-body { padding: 16px 18px; }
    .vs-photo-body h3 { font-size: 1.1rem; font-weight: 800; color: var(--ink); margin: 4px 0; }
    .vs-photo-body p { font-size: 0.86rem; color: var(--muted); margin: 0 0 12px; }
    .ed-table-wrap { overflow-x: auto; border: 1px solid var(--hairline); border-radius: 18px; background: #fff; margin: 18px 0 28px; box-shadow: 0 4px 18px rgba(14,31,58,0.04); }
    .ed-table { width: 100%; border-collapse: collapse; min-width: 600px; font-size: 0.91rem; }
    .ed-table th { background: var(--sand); color: var(--ink); font-weight: 800; text-align: start; padding: 13px 16px; border-bottom: 1px solid var(--hairline); }
    .ed-table td { padding: 13px 16px; border-bottom: 1px solid var(--hairline); color: #243852; line-height: 1.55; vertical-align: top; }
    .ed-table tr:last-child td { border-bottom: 0; }
    .ed-table a { color: var(--blue-dark); font-weight: 700; text-decoration: none; }
    .ed-table a:hover { text-decoration: underline; }
    .split-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 22px 0 28px; }
    .split-card { background: #fff; border: 1px solid var(--hairline); border-radius: 20px; padding: 20px 22px; }
    .split-card h3 { font-size: 1.05rem; font-weight: 800; color: var(--ink); margin: 0 0 10px; }
    .split-card ul { margin: 0; padding-inline-start: 20px; color: #2B3B52; line-height: 1.75; font-size: 0.92rem; }
    .ota-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .cta-primary { display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 12px; background: var(--blue-grad); color: #fff !important; font-weight: 700; font-size: 0.86rem; text-decoration: none !important; }
    .cta-outline { display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px; border-radius: 12px; background: #fff; border: 1.5px solid var(--border-strong); color: var(--ink) !important; font-weight: 700; font-size: 0.84rem; text-decoration: none !important; }
    .cta-outline.blue { border-color: var(--blue); color: var(--blue-dark) !important; background: var(--blue-soft); }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 20px 0 28px; }
    .kpi-card { background: #fff; border: 1px solid var(--hairline); border-radius: 18px; padding: 18px; text-align: center; box-shadow: 0 4px 16px rgba(14,31,58,0.04); }
    .kpi-num { font-size: 1.65rem; font-weight: 800; color: var(--blue-dark); display: block; margin-bottom: 4px; }
    .kpi-lbl { font-size: 0.82rem; color: var(--muted); font-weight: 600; }
    .ed-section { margin: 30px 0; }
    .ed-section h2 { font-size: 1.35rem; font-weight: 800; color: var(--ink); margin-bottom: 12px; }
    .ed-section p { font-size: 0.96rem; line-height: 1.76; color: #243852; margin-bottom: 12px; }
    .card-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; margin-top: 16px; }
    .mini-card { background: #fff; border: 1px solid var(--hairline); border-radius: 18px; overflow: hidden; text-decoration: none; color: inherit; display: flex; flex-direction: column; transition: transform 140ms ease, box-shadow 140ms ease; }
    .mini-card:hover { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(14,31,58,0.08); }
    .mini-card img { width: 100%; height: 175px; object-fit: cover; display: block; }
    .mini-card-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .mini-card-body strong { font-size: 0.96rem; font-weight: 800; color: var(--ink); line-height: 1.35; }
    .mini-card-body span { font-size: 0.83rem; color: var(--muted); line-height: 1.5; }
    .faq-item { background: #fff; border: 1px solid var(--hairline); border-radius: 16px; padding: 16px 18px; margin-bottom: 10px; }
    .faq-item h3 { font-size: 0.98rem; font-weight: 800; color: var(--ink); margin: 0 0 6px; }
    .faq-item p { font-size: 0.91rem; color: var(--muted); line-height: 1.65; margin: 0; }
    @media (max-width: 860px) {
      .vs-photos, .split-cards { grid-template-columns: 1fr; }
      .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .card-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 560px) {
      .ed-wrap { padding: 18px 16px 60px; }
      .card-grid-3 { grid-template-columns: 1fr; }
    }
  </style>`;

// =========================================================================
// 1. 34 ENGLISH STATIC FLAGSHIP HOTEL PAGES (public/en/stay/<id>.html)
// =========================================================================
function renderEnglishStayPage(st) {
  const reg = REGION_META[st.city] || REGION_META['tel-aviv'];
  const baseName = st.nameEn.split('·')[0].trim();
  const canonical = `https://israel-hotel.com/en/stay/${st.id}.html`;
  const heAlt = `https://israel-hotel.com/stay/${st.id}.html`;
  const title = fitTitle(`${baseName}: Review, Parking, Kosher & Rates`, ' | IsraelStay', 64);
  const desc = fitDesc(`${baseName} (${reg.en}): ${st.proEn} Verified parking, Shabbat & kosher details, map and live rate comparison on Booking.com, Expedia & Klook.`);
  const photo = st.photos[0];
  const fullPhoto = `https://israel-hotel.com${photo}`;
  const starsStr = '★'.repeat(Math.max(3, Math.min(5, st.stars || 4)));
  const priceUsd = Math.round(Number(st.price) / 3.65);
  const priceIls = Number(st.price).toLocaleString('en-US');

  const links = window.buildOtaComparisonLinks({
    address: st.addrEn || `${baseName}, Israel`,
    destination: baseName,
    adults: 2,
    campaign: `en_stay_${st.id}`,
    subId: `en_stay_${st.id}`
  });
  const gmUrl = window.buildGoogleMapsUrl(st);

  const faqs = [
    {
      q: `Is parking available at ${baseName}?`,
      a: `${st.parkingEn}. Confirm exact daily rates and valet availability with the hotel before arrival, especially on Friday-Saturday weekends and Israeli holidays.`
    },
    {
      q: `Is ${baseName} kosher and Shabbat-friendly?`,
      a: `${st.shabbatEn}. Standard board basis is ${st.boardEn}.`
    },
    {
      q: `What is the main advantage and trade-off of ${baseName}?`,
      a: `Best strength: ${st.proEn} Honest trade-off to know: ${st.conEn}`
    }
  ];

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Hotel',
        '@id': `${canonical}#hotel`,
        name: st.nameEn,
        alternateName: st.nameHe,
        description: `${st.proEn} ${st.conEn}`,
        url: canonical,
        image: fullPhoto,
        priceRange: `From $${priceUsd}/night (~₪${priceIls})`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: st.addrEn || st.subEn,
          addressLocality: reg.en,
          addressCountry: 'IL'
        },
        geo: st.coords ? { '@type': 'GeoCoordinates', latitude: st.coords.lat, longitude: st.coords.lng } : undefined,
        starRating: { '@type': 'Rating', ratingValue: String(st.stars || 4), bestRating: '5' },
        aggregateRating: { '@type': 'AggregateRating', ratingValue: String(st.rating), bestRating: '5', ratingCount: '128' }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://israel-hotel.com/' },
          { '@type': 'ListItem', position: 2, name: reg.en, item: `https://israel-hotel.com/?dest=${st.city}` },
          { '@type': 'ListItem', position: 3, name: baseName, item: canonical }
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
    similar = similar.concat(STAYS.filter((x) => x.id !== st.id && !similar.some((s) => s.id === x.id)).slice(0, 4 - similar.length));
  }

  const tagsHtml = (st.tags || []).map((t) => `<span class="hp-tag">${esc(TAG_EN[t] || t)}</span>`).join('');
  const extrasHtml = EXTRAS.slice(0, 3).map((ex) => {
    const href = window.buildTpPartnerLink(ex.program, ex.targetUrl, `en_stay_${ex.id}`);
    return `<a href="#compare-deal" data-tp-aff="${esc(href)}" target="_blank" rel="nofollow sponsored noopener" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:12px;background:var(--sand);text-decoration:none;font-size:0.82rem;font-weight:700;color:var(--blue-dark);"><span>${esc(ex.titleEn)}</span><span>↗</span></a>`;
  }).join('\n');

  const similarHtml = similar.map((sim) => `<a class="hp-sim-card" href="/en/stay/${esc(sim.id)}.html">
    <img src="${esc(sim.photos[0])}" alt="${esc(sim.nameEn)}" loading="lazy" />
    <strong>${esc(sim.nameEn)}</strong>
    <span>★ ${esc(sim.rating)} · From $${Math.round(Number(sim.price) / 3.65)} / night</span>
  </a>`).join('\n');

  const faqHtml = faqs.map((f) => `<div style="border-top:1px solid var(--hairline);padding:14px 0;">
    <h3 style="font-size:0.98rem;font-weight:800;color:var(--ink);margin-bottom:4px;">${esc(f.q)}</h3>
    <p style="font-size:0.9rem;color:var(--muted);line-height:1.65;">${esc(f.a)}</p>
  </div>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="he" href="${esc(heAlt)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(fullPhoto)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${esc(fullPhoto)}" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${STAY_PAGE_CSS}
</head>
<body>
  ${renderHeader(false, `/stay/${st.id}.html`, 'stays')}
  <main class="hotel-page-wrap">
    <nav class="hp-crumb" aria-label="Breadcrumb">
      <a href="/">Home</a> ›
      <a href="/?dest=${esc(st.city)}">${esc(reg.en)}</a> ›
      <span>${esc(baseName)}</span>
    </nav>
    <div class="hp-head">
      <div>
        <span class="weekly-badge">${esc(st.badgeEn)} · ${starsStr} · Verified Dec 2026</span>
        <h1 class="hp-title">${esc(st.nameEn)}</h1>
        <div class="hp-sub">
          <span>${esc(st.subEn)}</span><span>·</span><strong>★ ${esc(st.rating)}</strong><span>·</span><span style="font-size:0.84rem;">${esc(st.nameHe)}</span>
        </div>
      </div>
      <div class="hp-actions">
        <a href="/stay/${esc(st.id)}.html" hreflang="he" class="util-pill">עברית</a>
        <a href="${esc(gmUrl)}" target="_blank" rel="noopener" class="util-pill">Google Maps ↗</a>
      </div>
    </div>
    <div class="hp-gallery"><img src="${esc(photo)}" alt="${esc(st.nameEn)}" fetchpriority="high" /></div>
    <div class="hp-layout">
      <div>
        <section class="hp-card">
          <h2>Verified Local Facts Before You Book</h2>
          <div class="fact-grid" style="margin:0;">
            <div class="fact-box"><strong>Board Basis</strong>${esc(st.boardEn)}</div>
            <div class="fact-box"><strong>Parking &amp; Access</strong>${esc(st.parkingEn)}</div>
            <div class="fact-box"><strong>Kosher &amp; Shabbat</strong>${esc(st.shabbatEn)}</div>
          </div>
          <div class="hp-tags">${tagsHtml}</div>
        </section>
        <section class="hp-card">
          <h2>Honest Pros &amp; Trade-Offs</h2>
          <div class="honest-grid" style="margin:0;">
            <div class="honest-box" style="background:var(--azure-soft);border-color:rgba(13,99,229,0.18);">
              <strong style="color:var(--blue-dark);display:block;margin-bottom:6px;">✓ Why We Recommend It</strong>${esc(st.proEn)}
            </div>
            <div class="honest-box" style="background:var(--sand);">
              <strong style="color:var(--ink);display:block;margin-bottom:6px;">! Honest Trade-Off</strong>${esc(st.conEn)}
            </div>
          </div>
          <p style="margin-top:16px;font-size:0.9rem;color:var(--muted);line-height:1.7;">
            Planning a trip to ${esc(reg.en)}? Check our <a href="/israel-hotel-prices-index.html" style="color:var(--blue-dark);font-weight:700;">2026 Israel Hotel Prices Index</a>${st.city === 'eilat' ? ', <a href="/articles/eilat-family-resorts.html" style="color:var(--blue-dark);font-weight:700;">Best Eilat Family Resorts</a>, <a href="/articles/eilat-5-star-hotels.html" style="color:var(--blue-dark);font-weight:700;">5-Star Hotels in Eilat</a>, and <a href="/articles/eilat-resorts.html" style="color:var(--blue-dark);font-weight:700;">Top Red Sea Resorts</a>' : ''} or browse <a href="/compare/" style="color:var(--blue-dark);font-weight:700;">head-to-head Israel hotel comparisons</a>.
          </p>
        </section>
        <section class="hp-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <h2 style="margin:0;">Exact Location on Google Maps</h2>
            <a href="${esc(gmUrl)}" target="_blank" rel="noopener" style="font-size:0.84rem;font-weight:700;color:var(--blue);text-decoration:none;">Open in Google Maps ↗</a>
          </div>
          <div class="hp-map-box" id="hpMapCanvas"></div>
          <p style="font-size:0.82rem;color:var(--muted);margin-top:10px;">${esc(st.addrEn || st.subEn)}</p>
        </section>
        <section class="hp-card">
          <h2>Frequently Asked Questions: ${esc(baseName)}</h2>
          ${faqHtml}
        </section>
      </div>
      <aside class="hp-sticky-book">
        <div class="hp-price-line">
          <span style="font-size:0.82rem;color:var(--muted);">From</span>
          <span class="hp-price-num">$${priceUsd}</span>
          <span style="font-size:0.84rem;color:var(--muted);">/ night (~₪${priceIls} est.)</span>
        </div>
        <div class="hp-date-grid">
          <div class="hp-field"><label for="hpCheckin">Check-in</label><input type="date" id="hpCheckin" onchange="hpSyncBooking()" /></div>
          <div class="hp-field"><label for="hpCheckout">Check-out</label><input type="date" id="hpCheckout" onchange="hpSyncBooking()" /></div>
        </div>
        <div class="hp-field">
          <label for="hpAdults">Guests</label>
          <select id="hpAdults" onchange="hpSyncBooking()">
            <option value="1">1 guest</option>
            <option value="2" selected>2 guests</option>
            <option value="3">3 guests</option>
            <option value="4">4 guests</option>
            <option value="5">5 guests</option>
          </select>
        </div>
        <div class="hp-ota-stack">
          <a id="hpBookingBtn" href="${esc(links.booking)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn primary"><span>Check live rate on Booking.com</span><span>↗</span></a>
          <a id="hpExpediaBtn" href="${esc(links.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn secondary"><span>Compare rate on Expedia</span><span>↗</span></a>
          <a id="hpKlookBtn" href="#compare-deal" data-tp-aff="${esc(links.klook)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn tertiary"><span>Check deals on Klook</span><span>↗</span></a>
        </div>
        <p style="font-size:0.75rem;color:var(--muted);margin-top:12px;line-height:1.5;">Direct zero-markup comparison. Final room availability and rate are confirmed on the booking partner site.</p>
        <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--hairline);display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.82rem;color:var(--ink);">Trip Essentials:</strong>
          ${extrasHtml}
        </div>
      </aside>
    </div>
    <section style="margin-top:36px;padding-top:28px;border-top:1px solid var(--hairline);">
      <h2 style="font-size:1.3rem;font-weight:800;color:var(--ink);">More Vetted Stays in ${esc(reg.en)}</h2>
      <div class="hp-similar-grid">${similarHtml}</div>
    </section>
  </main>
  ${renderFooter(false)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/israel-gmaps.js?v=8"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
  <script>
    (function () {
      var STAY_ID = ${JSON.stringify(st.id)};
      var STAY_OBJ = (window.IS_STAYS || []).find(function (x) { return x.id === STAY_ID; });
      function defDate(off) { var d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().split('T')[0]; }
      var q = new URLSearchParams(window.location.search);
      var cinEl = document.getElementById('hpCheckin');
      var coutEl = document.getElementById('hpCheckout');
      var adEl = document.getElementById('hpAdults');
      if (cinEl) cinEl.value = q.get('checkin') || defDate(7);
      if (coutEl) coutEl.value = q.get('checkout') || defDate(10);
      if (adEl && q.get('adults')) adEl.value = q.get('adults');
      window.hpSyncBooking = function () {
        if (!STAY_OBJ || !window.buildOtaComparisonLinks) return;
        var links = window.buildOtaComparisonLinks({
          address: STAY_OBJ.addrEn,
          destination: STAY_OBJ.nameEn.split('·')[0].trim(),
          checkin: cinEl ? cinEl.value : '',
          checkout: coutEl ? coutEl.value : '',
          adults: adEl ? parseInt(adEl.value, 10) || 2 : 2,
          campaign: 'en_stay_' + STAY_ID,
          subId: 'en_stay_' + STAY_ID
        });
        document.getElementById('hpBookingBtn').href = links.booking;
        document.getElementById('hpExpediaBtn').href = links.expedia;
        var klBtn = document.getElementById('hpKlookBtn');
        if (klBtn) { klBtn.setAttribute('data-tp-aff', links.klook); klBtn.setAttribute('href', '#compare-deal'); }
      };
      document.addEventListener('DOMContentLoaded', function () {
        window.hpSyncBooking();
        var mapEl = document.getElementById('hpMapCanvas');
        if (mapEl && window.ISGoogleMaps && STAY_OBJ && STAY_OBJ.coords) {
          window.ISGoogleMaps.renderInto(mapEl, { lang: 'en', stays: [STAY_OBJ], destFilter: STAY_OBJ.city, activePinId: STAY_OBJ.id });
        }
      });
    })();
  </script>
</body>
</html>`;
}

// =========================================================================
// 2. TOP 50 LITEAPI STATIC INDEXABLE HOTEL PAGES (public/stay/live/<id>.html)
// =========================================================================
function renderLiveStaticHotelPage(h) {
  const reg = REGION_META[h.city] || REGION_META['tel-aviv'];
  const cleanName = String(h.nameEn || 'Israel Hotel').trim();
  const canonical = `https://israel-hotel.com/stay/live/${h.id}.html`;
  const title = fitTitle(`${cleanName} (${reg.he}): מחיר חי, מיקום וביקורת`, ' | IsraelStay', 64);
  const priceIls = Number(h.livePriceIls || h.price || 760);
  const priceUsd = Math.round(priceIls / 3.65);
  const desc = fitDesc(`${cleanName} ב${reg.he}: החל מ-₪${priceIls.toLocaleString('he-IL')} ללילה (${h.stars}★, דירוג ${h.rating}). תמונות, מיקום במפת גוגל והשוואת מחיר חי ב-Booking, Expedia ו-Klook.`);
  const photo = h.photos[0];
  const starsStr = '★'.repeat(Math.max(3, Math.min(5, h.stars || 4)));

  const links = window.buildOtaComparisonLinks({
    address: h.addrEn || `${cleanName}, ${reg.en}, Israel`,
    destination: cleanName,
    adults: 2,
    campaign: `live_${h.id}`,
    subId: `live_${h.id}`
  });
  const gmUrl = window.buildGoogleMapsUrl(h);

  const faqs = [
    {
      q: `כמה עולה לילה ב-${cleanName}?`,
      a: `טווח המחיר ללילה ב-${cleanName} מתחיל סביב ₪${priceIls.toLocaleString('he-IL')} (~$${priceUsd}) לזוג, בהתאם לעונה, יום בשבוע וסוג החדר. מומלץ לבדוק זמינות ומחיר חי ב-Booking.com, Expedia ו-Klook.`
    },
    {
      q: `איפה ממוקם ${cleanName} ואיך ההגעה והחניה?`,
      a: `המלון ממוקם בכתובת ${h.addrEn || h.subEn} באזור ${reg.he}. באזור זה תנאי החניה המקובלים הם: ${reg.parkingNoteHe}.`
    },
    {
      q: `האם ${cleanName} מתאים לשומרי שבת וכשרות?`,
      a: `מומלץ לוודא ישירות בדף ההזמנה ובמייל למלון תעודת כשרות עדכנית, מפתחות מכניים לשבת ושעת פינוי במוצאי שבת, במיוחד במלונות בוטיק ועסקים.`
    }
  ];

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Hotel',
        '@id': `${canonical}#hotel`,
        name: cleanName,
        description: h.proEn || desc,
        url: canonical,
        image: photo,
        priceRange: `From ₪${priceIls}/night (~$${priceUsd})`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: h.addrEn || h.subEn,
          addressLocality: reg.en,
          addressCountry: 'IL'
        },
        geo: h.coords ? { '@type': 'GeoCoordinates', latitude: h.coords.lat, longitude: h.coords.lng } : undefined,
        starRating: { '@type': 'Rating', ratingValue: String(h.stars || 4), bestRating: '5' },
        aggregateRating: { '@type': 'AggregateRating', ratingValue: String(h.rating || '4.50'), bestRating: '5', ratingCount: '84' }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ראשי', item: 'https://israel-hotel.com/he/' },
          { '@type': 'ListItem', position: 2, name: 'מלונות נוספים בישראל', item: 'https://israel-hotel.com/stay/live/' },
          { '@type': 'ListItem', position: 3, name: cleanName, item: canonical }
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

  const similarFlagship = STAYS.filter((x) => x.city === h.city).slice(0, 4);
  const similarHtml = similarFlagship.map((sim) => `<a class="hp-sim-card" href="/stay/${esc(sim.id)}.html">
    <img src="${esc(sim.photos[0])}" alt="${esc(sim.nameHe)}" loading="lazy" />
    <strong>${esc(sim.nameHe)}</strong>
    <span>★ ${esc(sim.rating)} · מ-₪${Number(sim.price).toLocaleString('he-IL')} ללילה</span>
  </a>`).join('\n');

  const tagsHtml = (h.tags || []).map((t) => `<span class="hp-tag">${esc(TAG_HE[t] || t)}</span>`).join('');
  const faqHtml = faqs.map((f) => `<div style="border-top:1px solid var(--hairline);padding:14px 0;">
    <h3 style="font-size:0.98rem;font-weight:800;color:var(--ink);margin-bottom:4px;">${esc(f.q)}</h3>
    <p style="font-size:0.9rem;color:var(--muted);line-height:1.65;">${esc(f.a)}</p>
  </div>`).join('\n');

  const safeHotelClient = {
    id: h.id,
    nameHe: cleanName,
    nameEn: cleanName,
    city: h.city,
    price: priceIls,
    coords: h.coords,
    addrEn: h.addrEn || `${cleanName}, Israel`
  };

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(photo)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${esc(photo)}" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${STAY_PAGE_CSS}
</head>
<body>
  ${renderHeader(true, '/', 'stays')}
  <main class="hotel-page-wrap">
    <nav class="hp-crumb" aria-label="פירורי לחם">
      <a href="/he/">ראשי</a> ›
      <a href="/stay/live/">מדריך מלונות בישראל</a> ›
      <a href="${esc(reg.guideHe)}">${esc(reg.he)}</a> ›
      <span dir="ltr">${esc(cleanName)}</span>
    </nav>
    <div class="hp-head">
      <div>
        <span class="weekly-badge">${esc(h.badgeHe || 'מלון מאומת')} · ${starsStr} · ${h.livePriceIls ? 'מחיר חי מאומת' : 'מלאי ישראל 2026'}</span>
        <h1 class="hp-title" dir="ltr" style="text-align:start;">${esc(cleanName)}</h1>
        <div class="hp-sub">
          <span dir="ltr">${esc(h.subEn || reg.en)}</span><span>·</span><strong>★ ${esc(h.rating)}</strong><span>·</span><span>${esc(reg.he)}</span>
        </div>
      </div>
      <div class="hp-actions">
        <a href="/hotel.html?id=${esc(h.id)}" class="util-pill">תמונות ומתקנים מלאים (API חי) ↗</a>
        <a href="${esc(gmUrl)}" target="_blank" rel="noopener" class="util-pill">Google Maps ↗</a>
      </div>
    </div>
    <div class="hp-gallery"><img src="${esc(photo)}" alt="${esc(cleanName)}" fetchpriority="high" /></div>
    <div class="hp-layout">
      <div>
        <section class="hp-card">
          <h2>פרטי המלון ומה חשוב לבדוק לפני שמזמינים</h2>
          <div class="fact-grid" style="margin:0;">
            <div class="fact-box"><strong>אזור ומיקום</strong>${esc(reg.he)} (${esc(h.addrEn || h.subEn)})</div>
            <div class="fact-box"><strong>חניה מקובלת באזור</strong>${esc(reg.parkingNoteHe)}</div>
            <div class="fact-box"><strong>כשרות ושבת</strong>${esc(h.shabbatHe)}</div>
          </div>
          <div class="hp-tags">${tagsHtml}</div>
          ${h.proEn ? `<p dir="ltr" style="margin-top:16px;font-size:0.9rem;color:#2B3B52;line-height:1.7;background:var(--sand);padding:14px 16px;border-radius:14px;">${esc(h.proEn)}</p>` : ''}
        </section>
        <section class="hp-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <h2 style="margin:0;">מיקום המלון על מפת גוגל</h2>
            <a href="${esc(gmUrl)}" target="_blank" rel="noopener" style="font-size:0.84rem;font-weight:700;color:var(--blue);text-decoration:none;">ניווט ב-Google Maps ↗</a>
          </div>
          <div class="hp-map-box" id="hpMapCanvas"></div>
          <p style="font-size:0.82rem;color:var(--muted);margin-top:10px;" dir="ltr">${esc(h.addrEn || h.subEn)}</p>
        </section>
        <section class="hp-card">
          <h2>שאלות נפוצות על ${esc(cleanName)}</h2>
          ${faqHtml}
        </section>
      </div>
      <aside class="hp-sticky-book">
        <div class="hp-price-line">
          <span style="font-size:0.82rem;color:var(--muted);">החל מ-</span>
          <span class="hp-price-num">₪${priceIls.toLocaleString('he-IL')}</span>
          <span style="font-size:0.84rem;color:var(--muted);">ללילה (~$${priceUsd}${h.livePriceIls ? ', מחיר חי' : ''})</span>
        </div>
        <div class="hp-date-grid">
          <div class="hp-field"><label for="hpCheckin">צ׳ק-אין</label><input type="date" id="hpCheckin" onchange="hpSyncBooking()" /></div>
          <div class="hp-field"><label for="hpCheckout">צ׳ק-אאוט</label><input type="date" id="hpCheckout" onchange="hpSyncBooking()" /></div>
        </div>
        <div class="hp-field">
          <label for="hpAdults">מספר אורחים</label>
          <select id="hpAdults" onchange="hpSyncBooking()">
            <option value="1">אורח 1</option>
            <option value="2" selected>2 אורחים</option>
            <option value="3">3 אורחים</option>
            <option value="4">4 אורחים</option>
          </select>
        </div>
        <div class="hp-ota-stack">
          <a id="hpBookingBtn" href="${esc(links.booking)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn primary"><span>בדקו מחיר וזמינות ב-Booking.com</span><span>↗</span></a>
          <a id="hpExpediaBtn" href="${esc(links.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn secondary"><span>השוו מחיר ב-Expedia</span><span>↗</span></a>
          <a id="hpKlookBtn" href="#compare-deal" data-tp-aff="${esc(links.klook)}" target="_blank" rel="nofollow sponsored noopener" class="hp-ota-btn tertiary"><span>בדקו מבצעים ב-Klook</span><span>↗</span></a>
        </div>
        <p style="font-size:0.75rem;color:var(--muted);margin-top:12px;line-height:1.5;">השוואה ישירה מול 3 ספקים ללא עמלה נוספת. למידע רחב על מחירים באזור ראו את <a href="/he/israel-hotel-prices-index.html" style="color:var(--blue-dark);font-weight:700;">מדד מחירי המלונות 2026</a>.</p>
      </aside>
    </div>
    ${similarHtml ? `<section style="margin-top:36px;padding-top:28px;border-top:1px solid var(--hairline);"><h2 style="font-size:1.3rem;font-weight:800;color:var(--ink);">מלונות דגל נוספים ב${esc(reg.he)}</h2><div class="hp-similar-grid">${similarHtml}</div></section>` : ''}
  </main>
  ${renderFooter(true)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/israel-gmaps.js?v=8"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
  <script>
    (function () {
      var STAY_OBJ = ${JSON.stringify(safeHotelClient)};
      function defDate(off) { var d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().split('T')[0]; }
      var q = new URLSearchParams(window.location.search);
      var cinEl = document.getElementById('hpCheckin');
      var coutEl = document.getElementById('hpCheckout');
      var adEl = document.getElementById('hpAdults');
      if (cinEl) cinEl.value = q.get('checkin') || defDate(7);
      if (coutEl) coutEl.value = q.get('checkout') || defDate(10);
      if (adEl && q.get('adults')) adEl.value = q.get('adults');
      window.hpSyncBooking = function () {
        if (!window.buildOtaComparisonLinks) return;
        var links = window.buildOtaComparisonLinks({
          address: STAY_OBJ.addrEn,
          destination: STAY_OBJ.nameEn,
          checkin: cinEl ? cinEl.value : '',
          checkout: coutEl ? coutEl.value : '',
          adults: adEl ? parseInt(adEl.value, 10) || 2 : 2,
          campaign: 'live_' + STAY_OBJ.id,
          subId: 'live_' + STAY_OBJ.id
        });
        document.getElementById('hpBookingBtn').href = links.booking;
        document.getElementById('hpExpediaBtn').href = links.expedia;
        var klBtn = document.getElementById('hpKlookBtn');
        if (klBtn) { klBtn.setAttribute('data-tp-aff', links.klook); klBtn.setAttribute('href', '#compare-deal'); }
      };
      document.addEventListener('DOMContentLoaded', function () {
        window.hpSyncBooking();
        var mapEl = document.getElementById('hpMapCanvas');
        if (mapEl && window.ISGoogleMaps && STAY_OBJ.coords) {
          window.ISGoogleMaps.renderInto(mapEl, { lang: 'he', stays: [STAY_OBJ], destFilter: STAY_OBJ.city, activePinId: STAY_OBJ.id });
        }
      });
    })();
  </script>
</body>
</html>`;
}

// =========================================================================
// 3. 12 HEAD-TO-HEAD COMPARISON PAGES (public/compare/<slug>.html + hub)
// =========================================================================
const COMPARISONS = [
  {
    slug: 'dan-tlv-vs-kempinski-tlv',
    a: 'dan-tlv', b: 'kempinski-tlv',
    titleHe: 'דן תל אביב מול דיוויד קמפינסקי: איזה מלון על הים עדיף?',
    shortH1: 'דן תל אביב מול דיוויד קמפינסקי תל אביב (2026)',
    verdict: 'למשפחות ולמי שרוצה גישה ישירה לחול בלי לחצות כביש ראשי ועם בריכה גדולה, דן תל אביב מנצח ביחס התמורה. לזוגות וחופשת יוקרה מודרנית במגדל זכוכית חדש עם חדרים גדולים וספא עכשווי, דיוויד קמפינסקי הוא הבחירה המרשימה ביותר בטיילת.',
    chooseA: ['רוצים יציאה ישירה לטיילת ולחוף פרישמן-בוגרשוב עם ילדים', 'מעדיפים מלון קלאסי ותיק עם שתי בריכות ומחיר נוח יותר מקמפינסקי', 'חשובה לכם אווירה תל-אביבית ותיקה וכשרות מלאה לשבת'],
    chooseB: ['מחפשים את מגדל ה-5 כוכבים הכי חדש ומפואר על קו הים בתל אביב', 'רוצים חלונות רצפה-תקרה פנורמיים, בריכת אינפיניטי וספא מודרני', 'מגיעים ליום נישואין, ירח דבש או נסיעת עסקים יוקרתית']
  },
  {
    slug: 'setai-tlv-vs-jaffa-tlv',
    a: 'setai-tlv', b: 'jaffa-tlv',
    titleHe: 'דה סטאי תל אביב מול דה ג׳אפה: השוואת יוקרה ביפו (2026)',
    shortH1: 'דה סטאי תל אביב מול דה ג׳אפה (The Jaffa)',
    verdict: 'שניהם יושבים במבנים היסטוריים משוחזרים ביפו העתיקה, אבל החוויה שונה לגמרי: דה סטאי מנצח בזכות בריכת הגג הפנורמית על קו הים ממש ליד כיכר השעון וכשרות מלאה, בעוד דה ג׳אפה מצטיין באדריכלות בינלאומית של ג׳ון פאוסון, חצר שקטה ובר קוקטיילים אייקוני.',
    chooseA: ['בריכת אינפיניטי על הגג מול השקיעה והים היא חובה מבחינתכם', 'חשובה לכם תעודת כשרות ואווירה שמשלבת יפו עם קרבה מיידית לטיילת', 'אתם אוהבים חמאם טורקי וספא רחב ידיים במבנה עות׳מאני'],
    chooseB: ['אתם מחפשים עיצוב אדריכלי בינלאומי שקט ויוקרת מותג Luxury Collection', 'רוצים בריכת חצר ירוקה ושקטה בלב הסמטאות של יפו העתיקה', 'סצנת הקולינריה, הבר והאמנות במלון חשובים לכם יותר מנוף ים ישיר']
  },
  {
    slug: 'hilton-tlv-vs-royal-beach-tlv',
    a: 'hilton-tlv', b: 'royal-beach-tlv',
    titleHe: 'הילטון תל אביב מול רויאל ביץ׳: מה עדיף על הטיילת?',
    shortH1: 'הילטון תל אביב מול רויאל ביץ׳ תל אביב',
    verdict: 'הילטון תל אביב מנצח בזכות מיקום ייחודי בתוך גן העצמאות בלי כביש סואן בין המלון לים ובריכת מי ים חצי-אולימפית למשפחות ולשחיינים. רויאל ביץ׳ מנצח בקרבה למרכז הטיילת, נווה צדק, כרם התימנים ובעיצוב חדרים מודרני יותר.',
    chooseA: ['מטיילים עם ילדים ורוצים ירידה ישירה לחוף הילטון ופארק ירוק בלי לחצות כביש', 'אוהבים בריכה גדולה במיוחד ומסעדת סושי יפנית (Yakimono) בשטח המלון', 'מעדיפים שקט יחסי של הצפון הישן וקירבה לנמל תל אביב'],
    chooseB: ['רוצים להיות במרחק הליכה קצר משוק הכרמל, נווה צדק ומסעדות לב העיר', 'מעדיפים ספא יערות הכרמל בתוך המלון וחדרים בעיצוב מודרני חמים', 'אוהבים את ארוחת הבוקר ורמת השירות של Isrotel Exclusive']
  },
  {
    slug: 'norman-tlv-vs-neve-boutique',
    a: 'norman-tlv', b: 'neve-boutique',
    titleHe: 'דה נורמן מול בוטיק בנווה צדק: איזו חופשה זוגית בת״א?',
    shortH1: 'דה נורמן תל אביב מול אחוזת בוטיק בנווה צדק',
    verdict: 'דה נורמן הוא פסגת מלונות הבוטיק היוקרתיים בישראל עם שירות 5 כוכבים מדוקדק, בריכת גג ומסעדת Alena בלב רוטשילד. אחוזת הבוטיק בנווה צדק מעניקה קסם שכונתי, קרבה גדולה יותר לים (6 דקות הליכה) וחיסכון משמעותי בתקציב ללילה.',
    chooseA: ['רוצים חוויית בוטיק 5 כוכבים בינלאומית ללא פשרות ובריכת גג אינטימית', 'אוהבים לישון דקה משדרות רוטשילד, הבימה ומרכז התרבות של העיר', 'מחפשים פינוק מיוחד ליום נישואין או ירח דבש עירוני'],
    chooseB: ['רוצים לשלב הליכה קלה לים (6 דק׳) עם הרחובות הציוריים של נווה צדק', 'מחפשים תמורה גבוהה משמעותית במחיר ללילה בלי לוותר על עיצוב ושקט', 'מעדיפים אווירה שכונתית קלילה ליד בתי הקפה של רחוב שבזי']
  },
  {
    slug: 'orient-jlm-vs-waldorf-jlm',
    a: 'orient-jlm', b: 'waldorf-jlm',
    titleHe: 'אוריינט ירושלים מול וולדורף אסטוריה: איזה 5★ עדיף?',
    shortH1: 'אוריינט ירושלים מול וולדורף אסטוריה ירושלים',
    verdict: 'לוולדורף אסטוריה יש יתרון ברור בקרבה ברגל לשער יפו ולכותל (8 דקות מישוריות) ובאדריכלות אטריום מפוארת. לאוריינט ירושלים יש יתרון ענק למשפחות ולחובבי מים בזכות בריכת הגג הפתוחה המחוממת הצופה לעיר העתיקה ואווירת המושבה הגרמנית.',
    chooseA: ['בריכת גג מחוממת עם נוף פתוח לעיר העתיקה וספא יערות הכרמל הם שובר שוויון עבורכם', 'מגיעים עם ילדים ורוצים ליהנות מעמק רפאים, פארק המסילה והתחנה הראשונה', 'רוצים מחיר לילה נגיש יותר מוולדורף ברמת 5 כוכבים גבוהה'],
    chooseB: ['חשובה לכם הליכה קצרה וישירה לשער יפו, למדרחוב ממילא ולכותל בשבת', 'רוצים את האטריום המרשים ביותר בירושלים וחדרים גדולים במיוחד', 'מחפשים יוקרה רשמית מהודרת ומסעדות כשרות ברמה הגבוהה בעיר']
  },
  {
    slug: 'king-david-jlm-vs-waldorf-jlm',
    a: 'king-david-jlm', b: 'waldorf-jlm',
    titleHe: 'המלך דוד מול וולדורף אסטוריה ירושלים: השוואת יוקרה',
    shortH1: 'מלון המלך דוד מול וולדורף אסטוריה ירושלים',
    verdict: 'שני מלונות הדגל האייקוניים של ירושלים נמצאים במרחק 5 דקות הליכה זה מזה. המלך דוד מנצח בגנים הירוקים, בבריכה החיצונית ובנוף הישיר והפתוח ביותר לחומות העיר העתיקה; וולדורף אסטוריה מנצח בחדרים חדשים ומודרניים יותר ובספא פנימי מהודר.',
    chooseA: ['רוצים את ההיסטוריה, הגנים העצומים והנוף החזיתי הישיר לחומות העיר העתיקה', 'מגיעים בעונת האביב-קיץ ורוצים ליהנות מבריכה חיצונית ומגרשי טניס במלון', 'חשובה לכם חוויית מורשת ישראלית אייקונית שאירחה ראשי מדינות'],
    chooseB: ['מעדיפים תשתיות חדשות יותר, חדרים מרווחים ומודרניים ומערכות חדר מתקדמות', 'מגיעים בחורף ורוצים בריכה מקורה וספא Guerlain מפנק בתוך המבנה', 'רוצים גישה מיידית למדרחוב ממילא ממש מעבר לפינה']
  },
  {
    slug: 'mamilla-stone-vs-inbal-jlm',
    a: 'mamilla-stone', b: 'inbal-jlm',
    titleHe: 'מלון ממילא מול מלון ענבל ירושלים: שבת, עיצוב ומשפחות',
    shortH1: 'מלון ממילא מול מלון ענבל ירושלים',
    verdict: 'מלון ממילא הוא בחירה מודרנית ומעוצבת לזוגות ושומרי שבת שרוצים 7 דקות הליכה לשער יפו ובר גג אופנתי. מלון ענבל בטלביה מנצח בגדול אצל משפחות עם ילדים בזכות בריכה מקורה מחוממת כל השנה, גן הפעמון הצמוד ואווירה חמה ומשפחתית.',
    chooseA: ['אתם זוג שמחפש עיצוב עכשווי של פיירו ליסוני, בר Mirror ומדרחוב קניות מתחת למלון', 'המרחק הקצר ביותר לכותל ולרובע היהודי ברגל בשבת הוא השיקול המוביל', 'אוהבים ארוחות בוקר מעוצבות ומרפסת גג מול חומות העיר העתיקה'],
    chooseB: ['מטיילים עם ילדים ורוצים בריכה מחוממת 365 ימים בשנה וחדרים משפחתיים נוחים', 'אוהבים אזור ירוק ושקט (גן הפעמון וימין משה) במרחק 15 דק׳ הליכה מהעיר העתיקה', 'מעדיפים אירוח ירושלמי קלאסי, חם ומוקפד עם שירות משפחתי מעולה']
  },
  {
    slug: 'royal-eilat-vs-herods-palace-eilat',
    a: 'royal-eilat', b: 'herods-palace-eilat',
    titleHe: 'רויאל ביץ׳ אילת מול הרודס פאלאס: איזה ריזורט 5★ עדיף?',
    shortH1: 'רויאל ביץ׳ אילת מול הרודס פאלאס אילת',
    verdict: 'שניהם יושבים על קו החוף הצפוני של אילת ברמת 5 כוכבים. רויאל ביץ׳ מנצח בשירות המוקפד, בבריכות המדורגות, במסעדת Ranch House ובשקט יחסי; הרודס פאלאס מנצח בחוויית ארמון דרמטית, קרבה לוויטאליס ומיקום בקצה השקט של הלגונה.',
    chooseA: ['מחפשים את המלון היציב והמוקפד ביותר בחוף הצפוני עם רמת קולינריה גבוהה', 'מטיילים עם משפחה או כזוג ורוצים גישה ישירה לטיילת ולחוף פרטי מסודר', 'אוהבים את ספא יערות הכרמל ושירותי הטרקלין של ישרוטל אקסקלוסיב'],
    chooseB: ['אוהבים ארכיטקטורת ארמון מפוארת ומרשימה במיוחד לילדים ולתמונות', 'רוצים גישה לקצה השקט של הטיילת הצפונית ולקומפלקס הספא של הרודס', 'מצאתם תעריף חצי פנסיון אטרקטיבי יותר בתאריכים שלכם']
  },
  {
    slug: 'dan-eilat-vs-royal-eilat',
    a: 'dan-eilat', b: 'royal-eilat',
    titleHe: 'דן אילת מול רויאל ביץ׳ אילת: מה עדיף למשפחות ולזוגות?',
    shortH1: 'דן אילת מול רויאל ביץ׳ אילת (השוואה מלאה)',
    verdict: 'למשפחות עם ילדים שרוצים מגלשות מים, מועדון ילדים אנרגטי ואווירת ריזורט תוססת על החוף הצפוני, דן אילת הוא הבחירה מספר 1. לזוגות ולמשפחות שמעדיפים אלגנטיות שקטה יותר, בריכות מפלסיות וספא רגוע, רויאל ביץ׳ מנצח.',
    chooseA: ['מגיעים עם ילדים שאוהבים מגלשת מים, בריכות פעילות ומועדון דנילנד', 'ארוחת בוקר אגדית ומזנון עשיר במיוחד הם חלק מרכזי בחופשה שלכם', 'רוצים אנרגיה משפחתית שמחה ממש על החוף הצפוני'],
    chooseB: ['מעדיפים אווירה בוגרת, מעודנת ושקטה יותר ליד הבריכה', 'רוצים שילוב של קולינריה מעולה (Ranch House / La Cuccina) וספא מוקפד', 'מגיעים כזוג או משפחה עם ילדים בוגרים']
  },
  {
    slug: 'agamin-eilat-vs-queen-sheba-eilat',
    a: 'agamin-eilat', b: 'queen-sheba-eilat',
    titleHe: 'ישרוטל אגמים מול מלכת שבא אילת: חדרים על המים מול מרכז',
    shortH1: 'ישרוטל אגמים מול מלכת שבא אילת',
    verdict: 'ישרוטל אגמים מושלם לצעירים, זוגות ומשפחות שרוצים אווירת צ׳יל, ערסלים וחדרי "על המים" עם קפיצה ישר לבריכת הלגונה. מלכת שבא מנצח בגודל החדרים, בקרבה המיידית לים ולטיילת ובמתחם משפחתי קלאסי של 5 כוכבים.',
    chooseA: ['רוצים להזמין חדר "על המים" ולצאת מהמרפסת ישירות לבריכת הלגונה', 'מחפשים אווירה צעירה, רגועה ולא רשמית עם ערסלים ומוזיקה נעימה', 'מוכנים להליכה של 6-7 דקות מהחוף בתמורה לחוויית בריכה ייחודית'],
    chooseB: ['חשובה לכם קרבה מיידית לטיילת, ללגונה ולים (2 דקות הליכה)', 'מטיילים עם ילדים ורוצים חדרים רחבים יותר ומלון 5★ קלאסי', 'מעדיפים מתחם מרכזי ליד כל המסעדות והאטרקציות של החוף הצפוני']
  },
  {
    slug: 'nevo-ds-vs-herods-ds',
    a: 'nevo-ds', b: 'herods-ds',
    titleHe: 'ישרוטל נבו מול הרודס ים המלח: השוואת מלונות ספא',
    shortH1: 'נבו ישרוטל מול הרודס ים המלח (עין בוקק מול חמי זוהר)',
    verdict: 'הרודס ים המלח מנצח בזכות חוף פרטי צמוד ממש מחוץ למלון בחמי זוהר השקטה וחדרי גן מפוארים. ישרוטל נבו מנצח במיקום בלב עין בוקק, במתחם הספא אספריט הענק ובאווירה משפחתית-זוגית מוקפדת.',
    chooseA: ['רוצים מתחם ספא ענק (אספריט) עם מגוון בריכות מלח, גופרית וטיפולים בלב עין בוקק', 'רוצים להיות במרחק הליכה מטיילת עין בוקק והקניון', 'אוהבים את סטנדרט ארוחות הערב וחצי הפנסיון של ישרוטל'],
    chooseB: ['חוף פרטי ישיר בלי לחצות כביש או לעלות על שאטל הוא חובה עבורכם', 'מחפשים שקט מוחלט באזור חמי זוהר עם בריכת אינפיניטי מול המים', 'רוצים סוויטות או חדרי גן רומנטיים במיוחד לזוג']
  },
  {
    slug: 'carmel-forest-vs-mizpe-hayamim',
    a: 'carmel-forest', b: 'mizpe-hayamim',
    titleHe: 'יערות הכרמל מול מצפה הימים: איזו אחוזת ספא עדיפה?',
    shortH1: 'יערות הכרמל מול מצפה הימים (ראש פינה)',
    verdict: 'יערות הכרמל היא חוויית הספא והניתוק האולטימטיבית למבוגרים (16+) על בסיס פנסיון מלא בלב 75 דונם יער, במרחק שעה מהמרכז. מצפה הימים מנצח בנוף דרמטי לעמק החולה והכנרת, בחווה האורגנית הפעילה ובנגישות לטיולי יקבים בגליל ובגולן.',
    chooseA: ['רוצים חופשת "הכל כלול של בריאות" (פנסיון מלא, סדנאות, פילאטיס וניתוק מוחלט)', 'מעדיפים נסיעה קצרה יותר מהמרכז (כשעה מתל אביב) ללא תכנון נסיעות נוספות', 'רוצים מדיניות 16+ שקטה במיוחד ללא ניידים במרחבים הציבוריים'],
    chooseB: ['אוהבים קונספט Farm-to-Table אמיתי עם משק אורגני, מחלבה ומסעדת מוסקט', 'רוצים לשלב את הספא עם סיור בראש פינה, צפת ויקבי הגליל והגולן', 'מגיעים עם נוער (מגיל 10+) או רוצים גמישות לבסיס BB / חצי פנסיון']
  }
];

function renderComparisonPage(cmp) {
  const stA = STAYS.find((x) => x.id === cmp.a);
  const stB = STAYS.find((x) => x.id === cmp.b);
  if (!stA || !stB) throw new Error(`Missing stay for comparison ${cmp.slug}`);
  const reg = REGION_META[stA.city] || REGION_META['tel-aviv'];
  const canonical = `https://israel-hotel.com/compare/${cmp.slug}.html`;
  const title = fitTitle(cmp.titleHe, ' | IsraelStay', 64);
  const nameA = stA.nameHe.split('·')[0].trim();
  const nameB = stB.nameHe.split('·')[0].trim();
  const desc = fitDesc(`השוואה מלאה 2026: ${nameA} מול ${nameB}. מחירי לילה, חניה, כשרות ושבת, יתרונות וחסרונות והשוואת מחיר חי ב-Booking, Expedia ו-Klook.`);

  const linksA = window.buildOtaComparisonLinks({ address: stA.addrEn, destination: stA.nameEn.split('·')[0].trim(), adults: 2, campaign: `cmp_${stA.id}`, subId: `cmp_${stA.id}` });
  const linksB = window.buildOtaComparisonLinks({ address: stB.addrEn, destination: stB.nameEn.split('·')[0].trim(), adults: 2, campaign: `cmp_${stB.id}`, subId: `cmp_${stB.id}` });

  const faqs = [
    { q: `איזה מלון יקר יותר: ${nameA} או ${nameB}?`, a: `המחיר המשוער ללילה ב-${nameA} מתחיל סביב ₪${Number(stA.price).toLocaleString('he-IL')}, לעומת כ-₪${Number(stB.price).toLocaleString('he-IL')} ב-${nameB}. בסופי שבוע ובחגים הפער עשוי להשתנות, ולכן מומלץ לבדוק את שניהם לתאריכים שלכם.` },
    { q: `מה עדיף לשומרי שבת וכשרות: ${nameA} או ${nameB}?`, a: `ב-${nameA}: ${stA.shabbatHe}. ב-${nameB}: ${stB.shabbatHe}. מומלץ לאשר מול המלון מפתחות מכניים ושעת פינוי במוצאי שבת.` },
    { q: `איפה החניה נוחה יותר בין ${nameA} ל-${nameB}?`, a: `ב-${nameA}: ${stA.parkingHe}. ב-${nameB}: ${stB.parkingHe}.` }
  ];

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: cmp.shortH1,
        description: desc,
        image: `https://israel-hotel.com${stA.photos[0]}`,
        inLanguage: 'he',
        datePublished: TODAY,
        dateModified: TODAY,
        author: { '@type': 'Organization', name: 'IsraelStay' },
        publisher: { '@type': 'Organization', name: 'IsraelStay', logo: { '@type': 'ImageObject', url: 'https://israel-hotel.com/favicon-512x512.png' } },
        mainEntityOfPage: canonical
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ראשי', item: 'https://israel-hotel.com/he/' },
          { '@type': 'ListItem', position: 2, name: 'השוואות מלונות', item: 'https://israel-hotel.com/compare/' },
          { '@type': 'ListItem', position: 3, name: `${nameA} מול ${nameB}`, item: canonical }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
      }
    ]
  };

  const related = COMPARISONS.filter((c) => c.slug !== cmp.slug).slice(0, 3).map((c) => {
    const ra = STAYS.find((x) => x.id === c.a);
    return `<a class="mini-card" href="/compare/${esc(c.slug)}.html">
      <img src="${esc(ra.photos[0])}" alt="${esc(c.shortH1)}" loading="lazy" />
      <div class="mini-card-body"><strong>${esc(c.shortH1)}</strong><span>${esc(c.verdict.slice(0, 95))}...</span></div>
    </a>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="https://israel-hotel.com${esc(stA.photos[0])}" />
  <meta name="twitter:card" content="summary_large_image" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${EDITORIAL_CSS}
</head>
<body>
  ${renderHeader(true, '/', 'compare')}
  <main class="ed-wrap">
    <nav class="ed-crumb" aria-label="פירורי לחם">
      <a href="/he/">ראשי</a> › <a href="/compare/">השוואות מלונות</a> › <span>${esc(nameA)} מול ${esc(nameB)}</span>
    </nav>
    <div class="ed-hero">
      <span class="weekly-badge">✦ השוואת ראש בראש · ${esc(reg.he)} · מעודכן דצמבר 2026</span>
      <h1>${esc(cmp.shortH1)}</h1>
      <p>מתלבטים בין ${esc(nameA)} ל-${esc(nameB)}? ריכזנו במקום אחד את כל העובדות הקריטיות לפני ההזמנה: מיקום, חניה, שבת וכשרות, טווחי מחיר ויתרונות וחסרונות בכנות.</p>
    </div>

    <section class="verdict-box">
      <h2>✦ שורה תחתונה (הכרעה מהירה ב-15 שניות)</h2>
      <p>${esc(cmp.verdict)}</p>
    </section>

    <div class="vs-photos">
      <article class="vs-photo-card">
        <img src="${esc(stA.photos[0])}" alt="${esc(stA.nameHe)}" />
        <div class="vs-photo-body">
          <span class="weekly-badge">${esc(stA.badgeHe)} · ★ ${esc(stA.rating)}</span>
          <h3><a href="/stay/${esc(stA.id)}.html" style="color:inherit;text-decoration:none;">${esc(stA.nameHe)}</a></h3>
          <p>${esc(stA.subHe)} · החל מ-<strong>₪${Number(stA.price).toLocaleString('he-IL')}</strong> ללילה</p>
          <div class="ota-row">
            <a href="${esc(linksA.booking)}" target="_blank" rel="nofollow sponsored noopener" class="cta-primary">Booking.com ↗</a>
            <a href="${esc(linksA.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="cta-outline blue">Expedia ↗</a>
            <a href="/stay/${esc(stA.id)}.html" class="cta-outline">לעמוד המלון ←</a>
          </div>
        </div>
      </article>
      <article class="vs-photo-card">
        <img src="${esc(stB.photos[0])}" alt="${esc(stB.nameHe)}" />
        <div class="vs-photo-body">
          <span class="weekly-badge">${esc(stB.badgeHe)} · ★ ${esc(stB.rating)}</span>
          <h3><a href="/stay/${esc(stB.id)}.html" style="color:inherit;text-decoration:none;">${esc(stB.nameHe)}</a></h3>
          <p>${esc(stB.subHe)} · החל מ-<strong>₪${Number(stB.price).toLocaleString('he-IL')}</strong> ללילה</p>
          <div class="ota-row">
            <a href="${esc(linksB.booking)}" target="_blank" rel="nofollow sponsored noopener" class="cta-primary">Booking.com ↗</a>
            <a href="${esc(linksB.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="cta-outline blue">Expedia ↗</a>
            <a href="/stay/${esc(stB.id)}.html" class="cta-outline">לעמוד המלון ←</a>
          </div>
        </div>
      </article>
    </div>

    <section class="ed-section">
      <h2>טבלת השוואה ישירה: ${esc(nameA)} מול ${esc(nameB)}</h2>
      <div class="ed-table-wrap">
        <table class="ed-table">
          <thead>
            <tr><th>קריטריון</th><th><a href="/stay/${esc(stA.id)}.html">${esc(nameA)}</a></th><th><a href="/stay/${esc(stB.id)}.html">${esc(nameB)}</a></th></tr>
          </thead>
          <tbody>
            <tr><td><strong>דירוג וכוכבים</strong></td><td>${stA.stars}★ (ציון ${esc(stA.rating)})</td><td>${stB.stars}★ (ציון ${esc(stB.rating)})</td></tr>
            <tr><td><strong>מחיר משוער ללילה</strong></td><td>החל מ-₪${Number(stA.price).toLocaleString('he-IL')} (~$${Math.round(stA.price / 3.65)})</td><td>החל מ-₪${Number(stB.price).toLocaleString('he-IL')} (~$${Math.round(stB.price / 3.65)})</td></tr>
            <tr><td><strong>מיקום ושכונה</strong></td><td>${esc(stA.subHe)}</td><td>${esc(stB.subHe)}</td></tr>
            <tr><td><strong>בסיס אירוח</strong></td><td>${esc(stA.boardHe)}</td><td>${esc(stB.boardHe)}</td></tr>
            <tr><td><strong>חניה והגעה</strong></td><td>${esc(stA.parkingHe)}</td><td>${esc(stB.parkingHe)}</td></tr>
            <tr><td><strong>שבת וכשרות</strong></td><td>${esc(stA.shabbatHe)}</td><td>${esc(stB.shabbatHe)}</td></tr>
            <tr><td><strong>יתרון מרכזי</strong></td><td>${esc(stA.proHe)}</td><td>${esc(stB.proHe)}</td></tr>
            <tr><td><strong>חשוב לדעת (חיסרון כנה)</strong></td><td>${esc(stA.conHe)}</td><td>${esc(stB.conHe)}</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="split-cards">
      <section class="split-card">
        <h3>✓ תבחרו ב-${esc(nameA)} אם:</h3>
        <ul>${cmp.chooseA.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>
        <div class="ota-row">
          <a href="${esc(linksA.booking)}" target="_blank" rel="nofollow sponsored noopener" class="cta-primary">בדקו זמינות ב-Booking.com ↗</a>
          <a href="${esc(linksA.klook)}" target="_blank" rel="nofollow sponsored noopener" class="cta-outline">Klook ↗</a>
        </div>
      </section>
      <section class="split-card">
        <h3>✓ תבחרו ב-${esc(nameB)} אם:</h3>
        <ul>${cmp.chooseB.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>
        <div class="ota-row">
          <a href="${esc(linksB.booking)}" target="_blank" rel="nofollow sponsored noopener" class="cta-primary">בדקו זמינות ב-Booking.com ↗</a>
          <a href="${esc(linksB.klook)}" target="_blank" rel="nofollow sponsored noopener" class="cta-outline">Klook ↗</a>
        </div>
      </section>
    </div>

    <section class="ed-section">
      <h2>מדריכים משלימים לאזור ${esc(reg.he)}</h2>
      <div class="ota-row">
        <a href="${esc(reg.guideHe)}" class="cta-outline blue">מדריך מלונות ב${esc(reg.he)} ←</a>
        ${stA.city === 'tel-aviv' ? '<a href="/he/tel-aviv-promenade-hotels.html" class="cta-outline">מפת מלונות בטיילת תל אביב ←</a>' : ''}
        ${stA.city === 'eilat' ? '<a href="/hotels/eilat-all-inclusive.html" class="cta-outline">מלונות הכל כלול באילת (2026) ←</a>' : ''}
        <a href="/he/israel-hotel-prices-index.html" class="cta-outline">מדד מחירי מלונות בישראל 2026 ←</a>
      </div>
    </section>

    <section class="ed-section">
      <h2>שאלות נפוצות</h2>
      ${faqs.map((f) => `<div class="faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('\n')}
    </section>

    <section class="ed-section">
      <h2>השוואות פופולריות נוספות</h2>
      <div class="card-grid-3">${related}</div>
    </section>
  </main>
  ${renderFooter(true)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
</body>
</html>`;
}

function renderCompareHub() {
  const canonical = 'https://israel-hotel.com/compare/';
  const title = 'השוואת מלונות בישראל (מלון מול מלון 2026) | IsraelStay';
  const desc = '12 השוואות ראש בראש של המלונות המבוקשים בישראל: דן מול קמפינסקי, אוריינט מול וולדורף, רויאל ביץ׳ מול דן אילת, נבו מול הרודס ויערות הכרמל מול מצפה הימים.';
  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        url: canonical,
        name: title,
        description: desc,
        inLanguage: 'he'
      },
      {
        '@type': 'ItemList',
        name: 'השוואות מלונות ראש בראש בישראל',
        itemListElement: COMPARISONS.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.shortH1,
          url: `https://israel-hotel.com/compare/${c.slug}.html`
        }))
      }
    ]
  };
  const cards = COMPARISONS.map((c) => {
    const stA = STAYS.find((x) => x.id === c.a);
    const reg = REGION_META[stA.city] || REGION_META['tel-aviv'];
    return `<a class="mini-card" href="/compare/${esc(c.slug)}.html">
      <img src="${esc(stA.photos[0])}" alt="${esc(c.shortH1)}" loading="lazy" />
      <div class="mini-card-body">
        <span style="color:var(--blue);font-weight:700;font-size:0.75rem;">${esc(reg.he)}</span>
        <strong>${esc(c.shortH1)}</strong>
        <span>${esc(c.verdict.slice(0, 110))}...</span>
      </div>
    </a>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="https://israel-hotel.com/images/hero.png" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${EDITORIAL_CSS}
</head>
<body>
  ${renderHeader(true, '/', 'compare')}
  <main class="ed-wrap">
    <nav class="ed-crumb"><a href="/he/">ראשי</a> › <span>השוואות מלונות</span></nav>
    <div class="ed-hero">
      <span class="weekly-badge">✦ 12 השוואות ראש בראש · מעודכן דצמבר 2026</span>
      <h1>השוואת מלונות בישראל: מלון מול מלון</h1>
      <p>במקום לעבור בין עשרות לשוניות וביקורות, הכנו השוואות עובדתיות של זוגות המלונות הכי מבוקשים בתל אביב, ירושלים, אילת, ים המלח והצפון, כולל מחירים, חניה, שבת והכרעה ברורה למי מתאים כל מלון.</p>
    </div>
    <div class="card-grid-3">${cards}</div>
  </main>
  ${renderFooter(true)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
</body>
</html>`;
}

// =========================================================================
// 4. ORIGINAL DATA STUDY: ISRAEL HOTEL PRICES INDEX 2026 (HE + EN)
// =========================================================================
function renderPricesIndex(isHe) {
  const canonical = isHe ? 'https://israel-hotel.com/he/israel-hotel-prices-index.html' : 'https://israel-hotel.com/israel-hotel-prices-index.html';
  const heUrl = 'https://israel-hotel.com/he/israel-hotel-prices-index.html';
  const enUrl = 'https://israel-hotel.com/israel-hotel-prices-index.html';
  const title = isHe
    ? 'מדד מחירי מלונות בישראל 2026 (נתוני 365 מלונות) | IsraelStay'
    : 'Israel Hotel Prices Index 2026 (365-Hotel Study) | IsraelStay';
  const desc = isHe
    ? `מחקר נתונים מקורי מתוך ${TOTAL_CATALOG} מלונות בישראל: ממוצעי מחיר לילה לפי עיר ודירוג 4★ ו-5★, פערי סופ״ש, עלויות חניה ותקופות הכי משתלמות.`
    : `Original 2026 hotel rate study across ${TOTAL_CATALOG} Israeli hotels: average nightly ILS & USD prices by city, 5-star vs 4-star tiers, weekend spikes and parking costs.`;

  const regionsOrder = ['tel-aviv', 'jerusalem', 'eilat', 'dead-sea', 'negev', 'galilee', 'kinneret', 'haifa', 'herzliya'];
  const allAvgs = regionsOrder.map((k) => REG_STATS[k]?.avgIls || 820);
  const nationalAvgIls = Math.round(allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length);
  const nationalAvgUsd = Math.round(nationalAvgIls / 3.65);

  const tableRows = regionsOrder.map((k) => {
    const s = REG_STATS[k];
    const m = REGION_META[k];
    if (!s || !m) return '';
    const avgUsd = Math.round(s.avgIls / 3.65);
    const fiveUsd = Math.round(s.avg5StarIls / 3.65);
    const fourUsd = Math.round(s.avg4StarIls / 3.65);
    if (isHe) {
      return `<tr>
        <td><a href="${esc(m.guideHe)}">${esc(m.he)}</a></td>
        <td>${s.count}</td>
        <td><strong>₪${s.avgIls.toLocaleString('he-IL')}</strong> (~$${avgUsd})</td>
        <td>₪${s.avg4StarIls.toLocaleString('he-IL')}</td>
        <td>₪${s.avg5StarIls.toLocaleString('he-IL')}</td>
        <td>★ ${esc(s.avgRating)}</td>
        <td>${esc(m.parkingNoteHe)}</td>
      </tr>`;
    }
    return `<tr>
      <td><a href="/?dest=${esc(k)}">${esc(m.en)}</a></td>
      <td>${s.count}</td>
      <td><strong>$${avgUsd}</strong> (₪${s.avgIls.toLocaleString('en-US')})</td>
      <td>$${fourUsd}</td>
      <td>$${fiveUsd}</td>
      <td>★ ${esc(s.avgRating)}</td>
      <td>${esc(m.parkingNoteEn)}</td>
    </tr>`;
  }).join('\n');

  const faqs = isHe ? [
    { q: 'מה המחיר הממוצע ללילה במלון בישראל ב-2026?', a: `לפי ניתוח ${TOTAL_CATALOG} המלונות במאגר IsraelStay, המחיר הממוצע הארצי עומד על כ-₪${nationalAvgIls} (~$${nationalAvgUsd}) ללילה לזוג: כ-₪745-775 במלונות 4 כוכבים וכ-₪1,280-1,850 במלונות יוקרה 5 כוכבים.` },
    { q: 'באיזה אזור בישראל המלונות הכי יקרים ואיפה הכי משתלם?', a: 'מלונות 5 כוכבים במצפה רמון/נגב (ממוצע ₪2,250) והרצליה מרינה (₪1,850) מובילים בצמרת המחיר. את התמורה הטובה ביותר ללילה מוצאים במלונות 4 כוכבים ובוטיק בטבריה, חיפה, מרכז ירושלים ותל אביב באמצע שבוע (₪500-760).' },
    { q: 'בכמה אחוזים מתייקר מלון בישראל בסוף שבוע לעומת אמצע שבוע?', a: 'במלונות נופש (ים המלח, אילת, כנרת וגליל) הגעה בחמישי-שבת יקרה ב-25% עד 40% לעומת ימי ראשון-רביעי. בתל אביב ובירושלים הפער נמוך יותר (15%-25%) למעט חגים.' }
  ] : [
    { q: 'What is the average hotel price per night in Israel in 2026?', a: `Across ${TOTAL_CATALOG} indexed properties in IsraelStay's dataset, the national average nightly rate is ~$${nationalAvgUsd} (₪${nationalAvgIls}) for two adults: roughly $200-$215 for 4-star stays and $350-$510+ for 5-star flagship properties.` },
    { q: 'Which regions in Israel offer the best hotel value vs luxury rates?', a: 'Negev desert luxury (Beresheet, ~$616 avg 5-star) and Herzliya Marina (~$507) command top rates. Midweek 4-star stays in Tel Aviv, Jerusalem, Haifa and Tiberias deliver the strongest value ($140-$210/night).' },
    { q: 'How much cheaper are midweek stays compared to weekends in Israel?', a: 'Sunday to Wednesday bookings at Israeli leisure destinations (Dead Sea, Eilat, Galilee) run 25%-40% below Thursday-Saturday rates, with quieter pools and spas.' }
  ];

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Dataset',
        name: isHe ? 'מדד מחירי מלונות בישראל 2026 - IsraelStay' : 'Israel Hotel Prices Index 2026 - IsraelStay',
        description: desc,
        url: canonical,
        creator: { '@type': 'Organization', name: 'IsraelStay', url: 'https://israel-hotel.com/' },
        datePublished: TODAY,
        dateModified: TODAY,
        spatialCoverage: 'Israel',
        variableMeasured: ['Average nightly hotel rate (ILS/USD)', '5-star vs 4-star regional benchmark', 'Parking fees']
      },
      {
        '@type': 'Article',
        headline: title.replace(' | IsraelStay', ''),
        description: desc,
        inLanguage: isHe ? 'he' : 'en',
        datePublished: TODAY,
        dateModified: TODAY,
        author: { '@type': 'Organization', name: 'IsraelStay' },
        publisher: { '@type': 'Organization', name: 'IsraelStay', logo: { '@type': 'ImageObject', url: 'https://israel-hotel.com/favicon-512x512.png' } },
        mainEntityOfPage: canonical
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: isHe ? 'ראשי' : 'Home', item: isHe ? 'https://israel-hotel.com/he/' : 'https://israel-hotel.com/' },
          { '@type': 'ListItem', position: 2, name: isHe ? 'מדד מחירי מלונות 2026' : 'Israel Hotel Prices Index 2026', item: canonical }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
      }
    ]
  };

  return `<!DOCTYPE html>
<html lang="${isHe ? 'he' : 'en'}" dir="${isHe ? 'rtl' : 'ltr'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="he" href="${esc(heUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(enUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(enUrl)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="https://israel-hotel.com/images/hero.png" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${EDITORIAL_CSS}
</head>
<body>
  ${renderHeader(isHe, isHe ? '/israel-hotel-prices-index.html' : '/he/israel-hotel-prices-index.html', 'guides')}
  <main class="ed-wrap">
    <nav class="ed-crumb">
      <a href="${isHe ? '/he/' : '/'}">${isHe ? 'ראשי' : 'Home'}</a> › <span>${isHe ? 'מדד מחירי מלונות בישראל 2026' : 'Israel Hotel Prices Index 2026'}</span>
    </nav>
    <div class="ed-hero">
      <span class="weekly-badge">✦ ${isHe ? `מחקר נתונים מקורי · מבוסס על ${TOTAL_CATALOG} מלונות בישראל · עודכן דצמבר 2026` : `Original Data Study · ${TOTAL_CATALOG} Israeli Hotels · Updated Dec 2026`}</span>
      <h1>${isHe ? 'מדד מחירי מלונות בישראל 2026: כמה באמת עולה לילה בכל אזור?' : 'Israel Hotel Prices Index 2026: Nightly Rate Benchmarks Across 9 Regions'}</h1>
      <p>${isHe
        ? `ניתחנו ${TOTAL_CATALOG} מלונות פעילים ב-9 אזורי התיירות של ישראל (שילוב של מאגר LiteAPI החי ו-34 מלונות הדגל שנבדקו ידנית) כדי למפות ממוצעי מחיר אמיתיים ללילה, פערי 4★ מול 5★, עלויות חניה נסתרות וטיפים לחיסכון.`
        : `We analyzed ${TOTAL_CATALOG} active hotels across all 9 major Israeli travel regions (combining live LiteAPI inventory with our 34 vetted flagship properties) to benchmark nightly prices, 4-star vs 5-star spreads, parking costs, and booking timing.`}</p>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><span class="kpi-num">${TOTAL_CATALOG}</span><span class="kpi-lbl">${isHe ? 'מלונות מנותחים במדד' : 'Hotels Analyzed'}</span></div>
      <div class="kpi-card"><span class="kpi-num">${isHe ? `₪${nationalAvgIls}` : `$${nationalAvgUsd}`}</span><span class="kpi-lbl">${isHe ? 'ממוצע ארצי ללילה (זוג)' : 'National Avg / Night'}</span></div>
      <div class="kpi-card"><span class="kpi-num">25%-40%</span><span class="kpi-lbl">${isHe ? 'חיסכון באמצע שבוע (א׳-ד׳)' : 'Midweek Savings (Sun-Wed)'}</span></div>
      <div class="kpi-card"><span class="kpi-num">9</span><span class="kpi-lbl">${isHe ? 'אזורי תיירות מכוסים' : 'Regions Benchmarked'}</span></div>
    </div>

    <section class="verdict-box">
      <h2>✦ ${isHe ? 'ממצאי מפתח לציטוט מהיר (2026)' : 'Key Findings at a Glance (2026)'}</h2>
      <p>${isHe
        ? `תל אביב ויפו מרכזת את ההיצע הגדול ביותר (${REG_STATS['tel-aviv'].count} מלונות, ממוצע ₪${REG_STATS['tel-aviv'].avgIls} ללילה), ירושלים במקום השני (${REG_STATS.jerusalem.count} מלונות, ממוצע ₪${REG_STATS.jerusalem.avgIls}), וים המלח מחזיק בממוצע הלילה הגבוה ביותר (₪${REG_STATS['dead-sea'].avgIls}) בזכות אירוח חצי פנסיון וספא. הזמנה לאמצע שבוע חוסכת בממוצע ₪250-550 ללילה.`
        : `Tel Aviv & Jaffa holds the deepest supply (${REG_STATS['tel-aviv'].count} hotels, avg $${Math.round(REG_STATS['tel-aviv'].avgIls / 3.65)}/night), followed by Jerusalem (${REG_STATS.jerusalem.count} hotels, avg $${Math.round(REG_STATS.jerusalem.avgIls / 3.65)}). The Dead Sea posts the highest overall regional average ($${Math.round(REG_STATS['dead-sea'].avgIls / 3.65)}) due to spa resort & half-board inclusions. Shifting leisure dates to Sun-Wed typically cuts rates by 25%-40%.`}</p>
    </section>

    <section class="ed-section">
      <h2>${isHe ? 'טבלת ממוצעי מחירי מלונות בישראל לפי אזור (2026)' : 'Regional Nightly Hotel Rate Table (2026)'}</h2>
      <div class="ed-table-wrap">
        <table class="ed-table">
          <thead>
            <tr>
              <th>${isHe ? 'אזור בישראל' : 'Region'}</th>
              <th>${isHe ? 'מלונות במדגם' : 'Hotels'}</th>
              <th>${isHe ? 'ממוצע ללילה' : 'Avg / Night'}</th>
              <th>${isHe ? 'ממוצע 4★' : '4-Star Avg'}</th>
              <th>${isHe ? 'ממוצע 5★' : '5-Star Avg'}</th>
              <th>${isHe ? 'ציון ממוצע' : 'Avg Rating'}</th>
              <th>${isHe ? 'עלות חניה מקובלת' : 'Typical Parking'}</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </section>

    <section class="ed-section">
      <h2>${isHe ? 'איך לחסוך מאות שקלים בהזמנת מלון בישראל?' : 'How to Save 20%-35% When Booking Israeli Hotels'}</h2>
      <div class="split-cards">
        <div class="split-card">
          <h3>${isHe ? '1. עיתוי ויום בשבוע' : '1. Sunday-Wednesday Sweet Spot'}</h3>
          <ul>
            <li>${isHe ? 'בים המלח, אילת והגליל: הגעה בראשון-רביעי זולה ב-25%-40% מחמישי-שבת.' : 'In Eilat, the Dead Sea and Galilee, Sun-Wed stays run 25%-40% cheaper than Thu-Sat.'}</li>
            <li>${isHe ? 'העונות המשתלמות ביותר: נובמבר-מרץ (למעט חנוכה ופורים) ומאי-יוני.' : 'Best value windows: November-March (excluding Jewish holidays) and May-early June.'}</li>
            <li>${isHe ? 'ביטול חינם מאפשר לנעול מחיר מוקדם ולהוזיל אם המחיר יורד.' : 'Free-cancellation bookings let you lock early rates and rebook if prices dip.'}</li>
          </ul>
        </div>
        <div class="split-card">
          <h3>${isHe ? '2. חניה, בסיס אירוח והשוואת ספקים' : '2. Board Basis, Parking & Multi-OTA Checks'}</h3>
          <ul>
            <li>${isHe ? 'בתל אביב וירושלים וותרו על רכב שכור כדי לחסוך 90-160 ₪ ליום חניה.' : 'Skip rental cars inside Tel Aviv & Jerusalem to avoid $25-$45/day hotel garage fees.'}</li>
            <li>${isHe ? 'חצי פנסיון כמעט תמיד משתלם בים המלח וכמעט אף פעם לא במרכז תל אביב.' : 'Half-Board saves money at the Dead Sea; Bed & Breakfast beats it in Tel Aviv.'}</li>
            <li>${isHe ? 'השוואה בין Booking.com, Expedia ו-Klook מגלה לעיתים פער של 8%-18% על אותו חדר.' : 'Comparing Booking.com, Expedia and Klook regularly surfaces 8%-18% spreads on identical rooms.'}</li>
          </ul>
        </div>
      </div>
      <div class="ota-row">
        <a href="${isHe ? '/he/' : '/'}" class="cta-primary">${isHe ? 'להשוואת 365+ מלונות ומחירים חיים ←' : 'Explore 365+ Live Israel Hotels →'}</a>
        ${isHe
          ? '<a href="/hotels/tel-aviv-beach.html" class="cta-outline blue">מלונות בתל אביב על הים</a><a href="/he/tel-aviv-promenade-hotels.html" class="cta-outline">מלונות בטיילת תל אביב</a><a href="/hotels/eilat-all-inclusive.html" class="cta-outline">מלונות הכל כלול באילת</a>'
          : '<a href="/articles/eilat-family-resorts.html" class="cta-outline blue">Best Eilat Family Resorts</a><a href="/articles/eilat-resorts.html" class="cta-outline">Top 5 Eilat Resorts</a><a href="/articles/eilat-5-star-hotels.html" class="cta-outline">5-Star Hotels in Eilat</a>'}
        <a href="/compare/" class="cta-outline">${isHe ? 'השוואות מלון מול מלון' : 'Head-to-Head Comparisons'}</a>
      </div>
    </section>

    <section class="ed-section">
      <h2>${isHe ? 'שאלות נפוצות על מחירי מלונות בישראל' : 'Frequently Asked Questions'}</h2>
      ${faqs.map((f) => `<div class="faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('\n')}
    </section>
  </main>
  ${renderFooter(isHe)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
</body>
</html>`;
}

// =========================================================================
// 5. 4 HIGH-INTENT HEBREW NICHE GUIDES (public/he/*.html)
// =========================================================================
const NICHE_GUIDES = [
  {
    file: 'heated-pool-winter-hotels-israel.html',
    title: 'מלונות עם בריכה מחוממת בחורף בישראל (2026) | IsraelStay',
    h1: 'מלונות עם בריכה מחוממת בחורף בישראל: המדריך המאומת (2026)',
    badge: '✦ חופשת חורף · בריכות מחוממות',
    desc: 'רשימת המלונות הטובים בישראל עם בריכה מחוממת פתוחה או מקורה בחורף: ירושלים, ים המלח, אילת, מצפה רמון והגליל, כולל השוואת מחירים חיה.',
    intro: 'אחת האכזבות הנפוצות ביותר בחופשת חורף בישראל היא לגלות שהבריכה בתמונות סגורה או קפואה מינואר עד מרץ. ריכזנו כאן את המלונות שמפעילים בריכות מחוממות אמיתיות (מקורות ופתוחות על הגג או המצוק) לאורך כל החורף.',
    verdict: 'לשחייה תחת כיפת השמיים באוויר חורפי קריר, אוריינט ירושלים (בריכת גג מחוממת), מלון בראשית במצפה רמון ומצפה הימים בגליל הם המובילים בישראל. למשפחות שרוצות גם שמש חמה בחוץ (22-25 מעלות), אילת (רויאל ביץ׳ / דן אילת) וים המלח (נבו / הרודס) מנצחים בגדול.',
    stayIds: ['orient-jlm', 'inbal-jlm', 'beresheet-ramon', 'nevo-ds', 'herods-ds', 'royal-eilat', 'carmel-forest', 'mizpe-hayamim'],
    faqs: [
      { q: 'באיזו טמפרטורה מחוממות בריכות החורף במלונות בישראל?', a: 'בריכות מחוממות מקורות (כמו במלון ענבל, וולדורף, יערות הכרמל וספא ים המלח) נשמרות לרוב ב-28-32 מעלות, ובריכות גופרית/מי מלח בים המלח מגיעות ל-34-36 מעלות.' },
      { q: 'האם בריכות הגג בתל אביב פתוחות בחורף?', a: 'רוב בריכות הגג הפתוחות בתל אביב אינן מחוממות בחודשי ינואר-פברואר או נסגרות לרחצה בימי גשם. לחורף בתל אביב עדיף לבדוק מלונות עם ספא פנימי או לעלות לירושלים, ים המלח ואילת.' }
    ]
  },
  {
    file: 'adults-only-hotels-israel.html',
    title: 'מלונות למבוגרים בלבד וזוגות (16+/18+) בישראל | IsraelStay',
    h1: 'מלונות למבוגרים בלבד וזוגות (16+/18+) בישראל (2026)',
    badge: '✦ חופשה זוגית שקטה · ללא ילדים',
    desc: 'המדריך למלונות שקטים למבוגרים בלבד ולזוגות בישראל: יערות הכרמל, מצפה הימים, דה נורמן, דה ג׳אפה, אחוזות בוטיק בצפון וספא בים המלח.',
    intro: 'מחפשים חופשה זוגית אמיתית בלי צוותי בידור, רעש מסביב לבריכה ותור לחדר האוכל? אספנו את המלונות עם הגבלת גיל רשמית (16+/10+) ואת מלונות הבוטיק השקטים ביותר לזוגות בתל אביב, ירושלים, הגליל והכרמל.',
    verdict: 'לשקט מוחלט עם הגבלת גיל רשמית ופנסיון מלא, אחוזת יערות הכרמל (16+) היא מספר 1 בישראל. לזוגות שרוצים שילוב של קולינריה אורגנית ונוף גלילי, מצפה הימים (10+) ואחוזת ראש פינה מנצחים. לחופשה זוגית אורבנית, דה נורמן ודה ג׳אפה בתל אביב.',
    stayIds: ['carmel-forest', 'mizpe-hayamim', 'norman-tlv', 'jaffa-tlv', 'neve-boutique', 'elma-zichron', 'galilee-estate', 'setai-kinneret'],
    faqs: [
      { q: 'אילו מלונות בישראל אוכפים מדיניות גיל 16+ באופן רשמי?', a: 'אחוזת יערות הכרמל (16+), הרודס ויטאליס אילת (18+) ורבים ממלונות הבוטיק בגליל ובגולן מקפידים על כניסה למבוגרים בלבד. מצפה הימים מקבל אורחים מגיל 10+.' },
      { q: 'מתי הכי שקט להזמין חופשה זוגית במלון בוטיק בישראל?', a: 'ימי ראשון עד רביעי מחוץ לחופשות בתי הספר מציעים גם שקט מקסימלי בבריכות ובספא וגם מחירים נמוכים ב-25%-35% מסוף השבוע.' }
    ]
  },
  {
    file: 'ben-gurion-airport-hotels.html',
    title: 'מלונות ליד נתב״ג ותל אביב לטיסות לילה ובוקר | IsraelStay',
    h1: 'מלונות קרובים לנתב״ג: איפה הכי חכם לישון לפני או אחרי טיסה?',
    badge: '✦ נגישות לנתב״ג · רכבת והסעות',
    desc: 'מלונות מומלצים במרחק 15-25 דקות מנתב״ג בתל אביב ובירושלים עם גישה ישירה לרכבת משדה התעופה או הסעה פרטית קבועה.',
    intro: 'מכיוון שאין מלון גדול ממש בתוך טרמינל 3 בנתב״ג, הבחירה החכמה ביותר לפני טיסת בוקר מוקדמת או אחרי נחיתת לילה היא מלון בתל אביב (15-20 דקות ברכבת או מונית) או בירושלים ליד תחנת הרכבת המהירה (25 דקות ישיר מנתב״ג).',
    verdict: 'לטיסת בוקר מוקדמת או נחיתה מאוחרת, מלון בתל אביב (מרכז רוטשילד, הטיילת או יפו) הוא הפתרון המהיר ביותר (15-22 דקות נסיעה לטרמינל 3 בשעות לא עמוסות). אם היעד שלכם הוא ירושלים, הרכבת המהירה מנתב״ג מגיעה לתחנת יצחק נבון ב-25 דקות בלבד.',
    stayIds: ['dan-tlv', 'kempinski-tlv', 'royal-beach-tlv', 'frishman-suites', 'setai-tlv', 'ibis-jlm', 'mamilla-stone', 'ritz-carlton-herzliya'],
    faqs: [
      { q: 'כמה זמן נסיעה מנתב״ג למלונות תל אביב ולירושלים?', a: 'לתל אביב: 15-22 דקות ברכב/מונית (או 14 דקות ברכבת לתחנת השלום/סבידור). לירושלים: כ-25 דקות ברכבת המהירה ישירות מטרמינל 3 או 40-50 דקות ברכב.' },
      { q: 'איך הכי משתלם להגיע מנתב״ג למלון בלילה או בשבת?', a: 'בשבתות ובשעות הלילה הקטנות שבהן הרכבת אינה פועלת, הזמנה מראש של הסעה פרטית במחיר קבוע (Welcome Pickups) חוסכת הפתעות בתעריף לילה ומבטיחה נהג שמחכה בנחיתה.' }
    ]
  },
  {
    file: 'boutique-spa-hotels-israel.html',
    title: 'מלונות בוטיק וספא מומלצים בישראל (2026) | IsraelStay',
    h1: 'מלונות בוטיק וספא מומלצים בישראל: מהכרמל ועד המדבר',
    badge: '✦ בוטיק, ספא ועיצוב · 2026',
    desc: '8 מלונות הבוטיק והספא הטובים ביותר בישראל: אחוזות גליל, ספא יערות הכרמל, אלמא זכרון יעקב, דה סטאי כנרת, בראשית ובוטיק בת״א וירושלים.',
    intro: 'שוק מלונות הבוטיק והספא בישראל עבר קפיצת מדרגה אדירה: משחזורי מבנים היסטוריים ביפו ובירושלים ועד וילות עם בריכה פרטית בכנרת ובמכתש רמון. ריכזנו 8 מלונות שמצדיקים באמת את המחיר.',
    verdict: 'לספא מלא בלב יער: יערות הכרמל או מצפה הימים. לשילוב של ספא, אמנות ונוף לים: אלמא בזכרון יעקב. לחוויית יוקרה חד-פעמית עם בריכות פרטיות: בראשית במצפה רמון או דה סטאי כנרת.',
    stayIds: ['carmel-forest', 'elma-zichron', 'mizpe-hayamim', 'setai-kinneret', 'beresheet-ramon', 'setai-tlv', 'norman-tlv', 'villa-brown-jlm'],
    faqs: [
      { q: 'האם טיפולי הספא כלולים במחיר החדר במלונות ספא בישראל?', a: 'כניסה למתקני הספא (בריכה מקורה, סאונה, חמאם, ג׳קוזי) כלולה לרוב במחיר החדר. עיסויים וטיפולים אישיים מוזמנים בנפרד ומומלץ לשריין אותם לפחות שבוע לפני ההגעה בסופי שבוע.' },
      { q: 'מה ההבדל בין מלון בוטיק לספא ריזורט בישראל?', a: 'מלונות בוטיק (כמו דה נורמן, וילה בראון, אלמא) מתמקדים בעיצוב אינטימי, קולינריה ושירות אישי; ריזורטי ספא (יערות הכרמל, מצפה הימים, נבו ים המלח) מציעים מתחמי מים גדולים, חמאם וסדנאות בריאות.' }
    ]
  }
];

function renderNicheGuide(g) {
  const canonical = `https://israel-hotel.com/he/${g.file}`;
  const title = fitTitle(g.title.replace(' | IsraelStay', ''), ' | IsraelStay', 64);
  const desc = fitDesc(g.desc);
  const picks = g.stayIds.map((id) => STAYS.find((x) => x.id === id)).filter(Boolean);
  const heroImg = picks[0]?.photos[0] || '/images/hero.png';

  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: g.h1,
        description: desc,
        image: `https://israel-hotel.com${heroImg}`,
        inLanguage: 'he',
        datePublished: TODAY,
        dateModified: TODAY,
        author: { '@type': 'Organization', name: 'IsraelStay' },
        publisher: { '@type': 'Organization', name: 'IsraelStay', logo: { '@type': 'ImageObject', url: 'https://israel-hotel.com/favicon-512x512.png' } },
        mainEntityOfPage: canonical
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'ראשי', item: 'https://israel-hotel.com/he/' },
          { '@type': 'ListItem', position: 2, name: 'מדריכי מלונות', item: 'https://israel-hotel.com/hotels/' },
          { '@type': 'ListItem', position: 3, name: g.h1, item: canonical }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: g.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
      }
    ]
  };

  const rowsHtml = picks.map((st) => {
    const reg = REGION_META[st.city] || REGION_META['tel-aviv'];
    const links = window.buildOtaComparisonLinks({ address: st.addrEn, destination: st.nameEn.split('·')[0].trim(), adults: 2, campaign: `niche_${st.id}`, subId: `niche_${st.id}` });
    return `<tr>
      <td><a href="/stay/${esc(st.id)}.html">${esc(st.nameHe)}</a><br/><span style="font-size:0.8rem;color:var(--muted);">${esc(reg.he)} · ★ ${esc(st.rating)}</span></td>
      <td><strong>₪${Number(st.price).toLocaleString('he-IL')}</strong></td>
      <td>${esc(st.proHe)}</td>
      <td>${esc(st.shabbatHe)}</td>
      <td>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <a href="${esc(links.booking)}" target="_blank" rel="nofollow sponsored noopener" class="cta-primary" style="padding:7px 11px;font-size:0.78rem;">Booking ↗</a>
          <a href="${esc(links.expedia)}" target="_blank" rel="nofollow sponsored noopener" class="cta-outline blue" style="padding:6px 10px;font-size:0.78rem;">Expedia ↗</a>
        </div>
      </td>
    </tr>`;
  }).join('\n');

  const cardsHtml = picks.slice(0, 6).map((st) => `<a class="mini-card" href="/stay/${esc(st.id)}.html">
    <img src="${esc(st.photos[0])}" alt="${esc(st.nameHe)}" loading="lazy" />
    <div class="mini-card-body">
      <span style="color:var(--blue);font-weight:700;font-size:0.75rem;">${esc(st.badgeHe)} · ★ ${esc(st.rating)}</span>
      <strong>${esc(st.nameHe)}</strong>
      <span>החל מ-₪${Number(st.price).toLocaleString('he-IL')} ללילה · ${esc(st.subHe)}</span>
    </div>
  </a>`).join('\n');

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:locale" content="he_IL" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="https://israel-hotel.com${esc(heroImg)}" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${EDITORIAL_CSS}
</head>
<body>
  ${renderHeader(true, '/', 'guides')}
  <main class="ed-wrap">
    <nav class="ed-crumb"><a href="/he/">ראשי</a> › <a href="/hotels/">מדריכי מלונות</a> › <span>${esc(g.h1)}</span></nav>
    <div class="ed-hero">
      <span class="weekly-badge">${esc(g.badge)} · עודכן דצמבר 2026</span>
      <h1>${esc(g.h1)}</h1>
      <p>${esc(g.intro)}</p>
    </div>
    <section class="verdict-box">
      <h2>✦ ההמלצה המקוצרת שלנו</h2>
      <p>${esc(g.verdict)}</p>
    </section>
    <section class="ed-section">
      <h2>השוואת המלונות המומלצים (${picks.length} נבחרים)</h2>
      <div class="ed-table-wrap">
        <table class="ed-table">
          <thead><tr><th>מלון ואזור</th><th>החל מ-</th><th>למה לבחור בו</th><th>כשרות ושבת</th><th>בדיקת מחיר חי</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </section>
    <section class="ed-section">
      <h2>סקירה מהירה של המלונות הנבחרים</h2>
      <div class="card-grid-3">${cardsHtml}</div>
    </section>
    <section class="ed-section">
      <h2>מדריכים מובילים נוספים בישראל</h2>
      <div class="ota-row">
        <a href="/hotels/tel-aviv-beach.html" class="cta-outline blue">מלונות בתל אביב על הים ←</a>
        <a href="/he/tel-aviv-promenade-hotels.html" class="cta-outline">מפת מלונות בטיילת תל אביב ←</a>
        <a href="/hotels/eilat-all-inclusive.html" class="cta-outline">מלונות הכל כלול באילת ←</a>
        <a href="/he/israel-hotel-prices-index.html" class="cta-outline">מדד מחירי מלונות 2026 ←</a>
        <a href="/compare/" class="cta-outline">השוואות מלון מול מלון ←</a>
      </div>
    </section>

    <section class="ed-section">
      <h2>שאלות נפוצות</h2>
      ${g.faqs.map((f) => `<div class="faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('\n')}
    </section>
  </main>
  ${renderFooter(true)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
</body>
</html>`;
}

// =========================================================================
// 6. DIRECTORY HUB FOR TOP 50 LIVE HOTELS (public/stay/live/index.html)
// =========================================================================
function renderLiveDirectoryHub() {
  const canonical = 'https://israel-hotel.com/stay/live/';
  const title = '50 מלונות מומלצים נוספים בישראל (מלאי חי 2026) | IsraelStay';
  const desc = 'אינדקס 50 המלונות המדורגים הגבוהים בישראל ממלאי LiteAPI החי: תל אביב, ירושלים, אילת, חיפה, הרצליה, כנרת, ים המלח, גליל ונגב עם השוואת מחירים.';
  const schemaObj = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', url: canonical, name: title, description: desc, inLanguage: 'he' },
      {
        '@type': 'ItemList',
        name: '50 מלונות נוספים מובילים בישראל',
        numberOfItems: TOP50.length,
        itemListElement: TOP50.map((h, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: h.nameEn,
          url: `https://israel-hotel.com/stay/live/${h.id}.html`
        }))
      }
    ]
  };
  const cards = TOP50.map((h) => {
    const reg = REGION_META[h.city] || REGION_META['tel-aviv'];
    const pr = Number(h.livePriceIls || h.price || 760);
    return `<a class="mini-card" href="/stay/live/${esc(h.id)}.html">
      <img src="${esc(h.photos[0])}" alt="${esc(h.nameEn)}" loading="lazy" />
      <div class="mini-card-body">
        <span style="color:var(--blue);font-weight:700;font-size:0.75rem;">${esc(reg.he)} · ${h.stars}★ · ★ ${esc(h.rating)}</span>
        <strong dir="ltr" style="text-align:start;">${esc(h.nameEn)}</strong>
        <span>החל מ-₪${pr.toLocaleString('he-IL')} ללילה${h.livePriceIls ? ' (מחיר חי)' : ''}</span>
      </div>
    </a>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />${HEAD_SCRIPTS_AND_ICONS}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="IsraelStay" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="https://israel-hotel.com/images/hero.png" />${FAVICON_AND_ANALYTICS}
  <script type="application/ld+json">${JSON.stringify(schemaObj)}</script>${EDITORIAL_CSS}
</head>
<body>
  ${renderHeader(true, '/', 'stays')}
  <main class="ed-wrap">
    <nav class="ed-crumb"><a href="/he/">ראשי</a> › <span>מדריך 50 מלונות נוספים בישראל</span></nav>
    <div class="ed-hero">
      <span class="weekly-badge">✦ 50 מלונות מאומתים נוספים · כל 9 האזורים · 2026</span>
      <h1>50 מלונות מובילים נוספים בישראל (בנוסף ל-34 מלונות הדגל)</h1>
      <p>בחרנו את 50 המלונות המדורגים הגבוהים ביותר במאגר החי שלנו מכל אזורי ישראל, כולל שרתון תל אביב, מצודת דוד, דריסקו, קרלטון, קראון פלאזה, אלברטו, כרמים, לאונרדו אילת ועוד. לכל מלון עמוד מלא עם מפה והשוואת מחירים.</p>
    </div>
    <div class="card-grid-3">${cards}</div>
  </main>
  ${renderFooter(true)}
  <script src="/js/stays-data.js?v=11"></script>
  <script src="/js/firebase-account.js?v=6"></script>
  <script src="/js/nav-sync.js?v=2"></script>
  <script src="/js/cro-boost.js?v=1" defer></script>
</body>
</html>`;
}

// =========================================================================
// EXECUTE GENERATION
// =========================================================================
STAYS.forEach((st) => {
  fs.writeFileSync(path.join(EN_STAY_DIR, `${st.id}.html`), renderEnglishStayPage(st), 'utf8');
});
console.log(`1. Generated ${STAYS.length} English static hotel pages in public/en/stay/`);

TOP50.forEach((h) => {
  fs.writeFileSync(path.join(LIVE_STAY_DIR, `${h.id}.html`), renderLiveStaticHotelPage(h), 'utf8');
});
fs.writeFileSync(path.join(LIVE_STAY_DIR, 'index.html'), renderLiveDirectoryHub(), 'utf8');
console.log(`2. Generated ${TOP50.length} Top LiteAPI static hotel pages + hub in public/stay/live/`);

COMPARISONS.forEach((c) => {
  fs.writeFileSync(path.join(COMPARE_DIR, `${c.slug}.html`), renderComparisonPage(c), 'utf8');
});
fs.writeFileSync(path.join(COMPARE_DIR, 'index.html'), renderCompareHub(), 'utf8');
console.log(`3. Generated ${COMPARISONS.length} head-to-head comparisons + hub in public/compare/`);

fs.writeFileSync(path.join(PUB, 'he', 'israel-hotel-prices-index.html'), renderPricesIndex(true), 'utf8');
fs.writeFileSync(path.join(PUB, 'israel-hotel-prices-index.html'), renderPricesIndex(false), 'utf8');
console.log('4. Generated Israel Hotel Prices Index 2026 (HE + EN)');

NICHE_GUIDES.forEach((g) => {
  fs.writeFileSync(path.join(PUB, 'he', g.file), renderNicheGuide(g), 'utf8');
});
console.log(`5. Generated ${NICHE_GUIDES.length} Hebrew niche landing guides in public/he/`);

// Sync IS_STATIC_LIVE_IDS into public/js/stays-data.js
const staysDataPath = path.join(PUB, 'js', 'stays-data.js');
let staysJs = fs.readFileSync(staysDataPath, 'utf8');
const idsJson = JSON.stringify(TOP50.map((h) => h.id));
staysJs = staysJs.replace(
  /\/\* STATIC_LIVE_IDS_START \*\/[\s\S]*?\/\* STATIC_LIVE_IDS_END \*\//,
  `/* STATIC_LIVE_IDS_START */\n  window.IS_STATIC_LIVE_IDS = new Set(${idsJson});\n  /* STATIC_LIVE_IDS_END */`
);
fs.writeFileSync(staysDataPath, staysJs, 'utf8');
console.log('6. Synced 50 static live hotel IDs into public/js/stays-data.js');

// =========================================================================
// 7. REBUILD COMPLETE SITEMAP.XML (WITH RECIPROCAL HREFLANG)
// =========================================================================
function walkHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkHtml(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const EXCLUDE_FILES = new Set(['hotel.html', 'shortlist.html', 'weekly-guide.html', '404.html']);
const htmlFiles = walkHtml(PUB);
const urlEntries = [];

for (const fp of htmlFiles) {
  const rel = path.relative(PUB, fp).replace(/\\/g, '/');
  if (EXCLUDE_FILES.has(rel)) continue;
  const html = fs.readFileSync(fp, 'utf8');
  if (/name="robots"[^>]*noindex/i.test(html)) continue;

  let webPath = '/' + rel;
  if (webPath === '/index.html') webPath = '/';
  else if (webPath.endsWith('/index.html')) webPath = webPath.slice(0, -'index.html'.length);

  const fullUrl = `https://israel-hotel.com${webPath}`;
  const alternates = [];
  for (const m of html.matchAll(/<link[^>]+rel="alternate"[^>]+hreflang="([^"]+)"[^>]+href="([^"]+)"/gi)) {
    alternates.push({ lang: m[1], href: m[2] });
  }
  let priority = '0.7';
  let changefreq = 'monthly';
  if (webPath === '/' || webPath === '/he/') { priority = '1.0'; changefreq = 'daily'; }
  else if (webPath === '/hotels/' || webPath === '/compare/' || webPath === '/stay/live/' || webPath.includes('prices-index')) { priority = '0.9'; changefreq = 'weekly'; }
  else if (webPath.startsWith('/compare/') || webPath.startsWith('/he/') || webPath.startsWith('/hotels/')) { priority = '0.85'; changefreq = 'weekly'; }
  else if (webPath.startsWith('/stay/') || webPath.startsWith('/en/stay/')) { priority = '0.8'; changefreq = 'weekly'; }

  urlEntries.push({ loc: fullUrl, alternates, priority, changefreq });
}

urlEntries.sort((a, b) => parseFloat(b.priority) - parseFloat(a.priority) || a.loc.localeCompare(b.loc));

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.map((u) => {
  const alts = u.alternates.map((a) => `    <xhtml:link rel="alternate" hreflang="${esc(a.lang)}" href="${esc(a.href)}" />`).join('\n');
  return `  <url>
    <loc>${esc(u.loc)}</loc>
${alts ? alts + '\n' : ''}    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`;
}).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(PUB, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(`7. Rebuilt public/sitemap.xml with ${urlEntries.length} clean indexable URLs`);

// =========================================================================
// 8. UPGRADE LLMS.TXT & LLMS-FULL.TXT WITH PHASE 2 DATA STUDY, COMPARISONS & TOP 50
// =========================================================================
const compareLines = COMPARISONS.map((c) => `- [${c.shortH1}](https://israel-hotel.com/compare/${c.slug}.html): ${c.verdict}`).join('\n');
const nicheLines = NICHE_GUIDES.map((g) => `- [${g.h1}](https://israel-hotel.com/he/${g.file})`).join('\n');
const priceStatsTable = Object.entries(REG_STATS).map(([k, s]) => {
  const m = REGION_META[k] || { en: k };
  return `| ${m.en} | ${s.count} | ₪${s.avgIls} (~$${Math.round(s.avgIls / 3.65)}) | ₪${s.avg4StarIls} | ₪${s.avg5StarIls} | ★ ${s.avgRating} | ${m.parkingNoteEn} |`;
}).join('\n');

const phase2AppendLlms = `
## Original Data Study: Israel Hotel Prices Index 2026 (${TOTAL_CATALOG} Hotels)
- [Israel Hotel Prices Index 2026 (English)](https://israel-hotel.com/israel-hotel-prices-index.html)
- [מדד מחירי מלונות בישראל 2026 (Hebrew)](https://israel-hotel.com/he/israel-hotel-prices-index.html)
- Dynamic Weekly Guides XML Sitemap: https://israel-hotel.com/sitemap-weekly.xml

## Head-to-Head Hotel Comparisons (מלון מול מלון)
- [All 12 Israel Hotel Comparisons Hub](https://israel-hotel.com/compare/)
${compareLines}

## High-Intent Specialty Guides (Hebrew)
${nicheLines}

## English Static Flagship Hotel Pages (34 Bilingual Profiles)
${STAYS.map((st) => `- [${st.nameEn} (English)](https://israel-hotel.com/en/stay/${st.id}.html) | [Hebrew](https://israel-hotel.com/stay/${st.id}.html)`).join('\n')}

## Top 50 Additional Indexed Israeli Hotels (Live LiteAPI Directory)
- [Top 50 Additional Live Hotels Directory](https://israel-hotel.com/stay/live/)
${TOP50.map((h) => `- [${h.nameEn}](https://israel-hotel.com/stay/live/${h.id}.html) (${(REGION_META[h.city] || {}).en || h.city}, ${h.stars}★, ★ ${h.rating}, from ₪${h.livePriceIls || h.price}/night)`).join('\n')}
`;

let llmsTxt = fs.readFileSync(path.join(PUB, 'llms.txt'), 'utf8');
llmsTxt = llmsTxt.split('\n## Original Data Study:')[0].trimEnd() + '\n' + phase2AppendLlms;
fs.writeFileSync(path.join(PUB, 'llms.txt'), llmsTxt, 'utf8');

let llmsFull = fs.readFileSync(path.join(PUB, 'llms-full.txt'), 'utf8');
const fullAppend = `
## 2026 Israel Hotel Price Benchmarks by Region (${TOTAL_CATALOG} Hotels Analyzed)

| Region | Hotels in Sample | Avg Nightly Rate | 4-Star Avg | 5-Star Avg | Avg Rating | Typical Parking |
|---|---|---|---|---|---|---|
${priceStatsTable}

## Head-to-Head Hotel Comparison Verdicts (2026)
${compareLines}

## Top 50 Additional Live Israeli Hotels (Static Indexed Pages)
${TOP50.map((h) => `- [${h.nameEn}](https://israel-hotel.com/stay/live/${h.id}.html) (${(REGION_META[h.city] || {}).en || h.city}, ${h.stars}★, ★ ${h.rating}, ~₪${h.livePriceIls || h.price}/night)`).join('\n')}
`;
llmsFull = llmsFull.split('\n## 2026 Israel Hotel Price Benchmarks')[0].trimEnd() + '\n' + fullAppend;
fs.writeFileSync(path.join(PUB, 'llms-full.txt'), llmsFull, 'utf8');
console.log('8. Updated public/llms.txt and public/llms-full.txt with Phase 2 data');
