#!/usr/bin/env node
/* Pings IndexNow (Bing + ChatGPT Search + IndexNow network) with all URLs from public/sitemap.xml
   plus the latest live /weekly/<slug> articles from https://israel-hotel.com/rss.xml. */

const fs = require("fs");
const path = require("path");

const HOST = "israel-hotel.com";
const KEY = process.env.INDEXNOW_KEY || "7c4e9a2b8f1d603e5a9c4b2d8e7f10a6";
const SITEMAP_PATH = path.resolve(__dirname, "..", "public", "sitemap.xml");

async function main() {
  const xml = fs.readFileSync(SITEMAP_PATH, "utf8");
  const urls = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()));
  urls.add(`https://${HOST}/weekly`);
  urls.add(`https://${HOST}/rss.xml`);

  try {
    const rssRes = await fetch(`https://${HOST}/rss.xml`);
    if (rssRes.ok) {
      const rssText = await rssRes.text();
      for (const m of rssText.matchAll(/<link>(https:\/\/israel-hotel\.com\/weekly\/[^<]+)<\/link>/g)) {
        urls.add(m[1].trim());
      }
    }
  } catch (err) {
    console.warn("Could not fetch live RSS links:", err.message);
  }

  const urlList = [...urls];
  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList,
  };

  console.log(`Pinging IndexNow with ${urlList.length} URLs...`);
  for (const endpoint of ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"]) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    console.log(`${endpoint} -> HTTP ${res.status} ${text || "(ok)"}`);
    if (res.status !== 200 && res.status !== 202) {
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
