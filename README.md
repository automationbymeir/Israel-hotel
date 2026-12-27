# IsraelStay (`israel-hotel.com`)

[![Live Site](https://img.shields.io/badge/Live-israel--hotel.com-0D63E5?style=flat-square)](https://israel-hotel.com/)
[![Hebrew Edition](https://img.shields.io/badge/Hebrew%20RTL-israel--hotel.com%2Fhe%2F-0949B2?style=flat-square)](https://israel-hotel.com/he/)
[![2026 Price Index](https://img.shields.io/badge/Dataset-2026%20Price%20Index-047857?style=flat-square)](https://israel-hotel.com/israel-hotel-prices-index.html)

**IsraelStay** is a bilingual (English & Hebrew RTL) AI hotel discovery, neighborhood comparison, and live-rate platform built exclusively for travel across Israel.

- **English Platform:** https://israel-hotel.com/
- **Hebrew RTL Platform:** https://israel-hotel.com/he/
- **Israel Hotel Prices Index 2026 (365+ Hotels):** https://israel-hotel.com/israel-hotel-prices-index.html | https://israel-hotel.com/he/israel-hotel-prices-index.html
- **AI Trip & Neighborhood Matcher:** https://israel-hotel.com/trip-match.html | https://israel-hotel.com/neighborhood-matcher.html
- **Head-to-Head Hotel Comparisons:** https://israel-hotel.com/compare/
- **Weekly Auto-Published Guides & RSS:** https://israel-hotel.com/weekly | https://israel-hotel.com/rss.xml
- **Machine-Readable GEO Feeds:** https://israel-hotel.com/llms.txt | https://israel-hotel.com/llms-full.txt

## Key Capabilities
- **365+ Live Israeli Properties Across 9 Regions:** Powered by LiteAPI v3.0 live hotel inventory & nightly rates cached in Firestore, paired with 34 deeply vetted flagship properties featuring honest trade-offs, verified nightly parking costs, and kosher/Shabbat logistics.
- **Interactive Google Maps & AI Matching:** Compare neighborhoods (such as Neve Tzedek vs. Old North in Tel Aviv, or Mamilla vs. German Colony in Jerusalem) before picking a hotel.
- **Date-Synced Multi-OTA Comparison & Price Alerts:** Synchronizes check-in, check-out, and guest counts directly across Booking.com, Expedia, and Klook with zero markup, plus email price-drop alerts (`/api/price-alert`).
- **196 Pre-Rendered Bilingual SEO & GEO Pages:** Nested `Hotel`, `Article`, `Dataset`, and `FAQPage` Schema.org JSON-LD, bidirectional `hreflang`, automated weekly Cloud Scheduler publishing, and instant Bing/IndexNow notifications.

## Architecture & Repository Layout
- `public/` — 196 canonical EN & HE static pages (`/stay/`, `/en/stay/`, `/stay/live/`, `/compare/`, `/hotels/`, `/he/`, `/articles/`), CRO engine (`public/js/cro-boost.js`), Google Maps explorer, `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`.
- `scripts/` — Deterministic SEO/GEO static page generators (`build-seo-geo.js`, `build-seo-geo-phase2.js`), bot-click filter sweep (`apply-cro-and-bot-filter.js`), and IndexNow utilities.
- `firebase.json` — Firebase Hosting routing, 301 redirect map, Cloud Functions rewrites (`/api/hotels`, `/api/ai-match`, `/api/price-alert`, `/weekly/**`, `/rss.xml`, `/sitemap-weekly.xml`), and cache/MIME headers.

## Press & Engineering Case Study
- **ABM Portfolio Case Study:** [English](https://www.automationbymeir.com/showcase-israelstay.html) | [עברית](https://www.automationbymeir.com/he/showcase-israelstay.html)
- **TrendingTechDaily Architecture Feature:** [English](https://www.trendingtechdaily.com/ai/vertical-ai-travel-discovery-israelstay-geo-architecture) | [עברית](https://www.trendingtechdaily.com/he/ai/vertical-ai-travel-discovery-israelstay-geo-architecture)

Built by [ABM (Automation by Meir)](https://www.automationbymeir.com/).
