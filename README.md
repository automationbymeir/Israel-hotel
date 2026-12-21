# IsraelStay (`israel-hotel.com`)

Bilingual (English & Hebrew) Israel hotel recommendation guide, AI Trip & Neighborhood Matchers, and live price-comparison portal hosted on Firebase Hosting (`israel-hotel`).

## Structure
- `public/` — Static production site (43 canonical EN/HE pages, `/hotels/`, `/he/`, `/articles/`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/robots.txt`, Google-Search-compliant favicons, and `/404.html`).
- `firebase.json` — Firebase Hosting configuration (`cleanUrls: false`, complete `301` redirect map, SEO/GEO MIME & cache headers).
- `.firebaserc` — Firebase project mapping (`israel-hotel`).

## Deploy
```bash
npx -y firebase-tools@latest deploy --only hosting --project israel-hotel
```
