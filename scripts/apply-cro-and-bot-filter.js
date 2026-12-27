#!/usr/bin/env node
/* Idempotent sweep across all IsraelStay static HTML files:
   1. Protects Travelpayouts (tp.media/r) links from search/AI crawler click inflation
      by moving raw href="https://tp.media/r?..." -> href="#compare-deal" data-tp-aff="https://tp.media/r?..."
   2. Ensures /js/cro-boost.js?v=1 is loaded cleanly before </body>
   3. Audits every HTML file for zero remaining raw tp.media/r hrefs, intact Stay22/Travelpayouts scripts, and valid JSON-LD */

const fs = require('fs');
const path = require('path');

const PUB = path.resolve(__dirname, '..', 'public');

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const files = walkHtml(PUB);
let filesModified = 0;
let linksProtected = 0;
let scriptsInjected = 0;
let badJsonLd = 0;
let rawRemaining = 0;
let missingStay22 = 0;

for (const file of files) {
  const orig = fs.readFileSync(file, 'utf8');
  let html = orig;

  // Convert raw anchor href="https://tp.media/r?..." (or single-quoted) into bot-safe data-tp-aff
  html = html.replace(/<a\b([^>]*?)\bhref=(["'])(https:\/\/tp\.media\/r\?[^"']+)\2([^>]*)>/gi, (full, pre, q, url, post) => {
    if (/data-tp-aff=/i.test(pre + post)) return full;
    linksProtected++;
    return `<a${pre}href="#compare-deal" data-tp-aff=${q}${url}${q}${post}>`;
  });

  // Ensure /js/cro-boost.js?v=1 is loaded before </body>
  if (html.includes('</body>') && !html.includes('/js/cro-boost.js')) {
    html = html.replace('</body>', '  <script src="/js/cro-boost.js?v=1" defer></script>\n</body>');
    scriptsInjected++;
  }

  if (html !== orig) {
    fs.writeFileSync(file, html, 'utf8');
    filesModified++;
  }

  // Audit
  if (/href=["']https:\/\/tp\.media\/r\?/i.test(html)) {
    rawRemaining++;
    console.error('RAW TP.MEDIA REMAINING:', path.relative(PUB, file));
  }
  if (!html.includes('6b296404ad340f03bb4dd657') && !path.basename(file).includes('404')) {
    missingStay22++;
  }

  const ldRegex = /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = ldRegex.exec(html)) !== null) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      badJsonLd++;
      console.error('BAD JSON-LD:', path.relative(PUB, file), e.message);
    }
  }
}

console.log(JSON.stringify({
  totalHtmlFiles: files.length,
  filesModified,
  linksProtected,
  scriptsInjected,
  rawTpMediaHrefRemaining: rawRemaining,
  badJsonLd,
  pagesWithoutStay22: missingStay22
}, null, 2));

if (rawRemaining > 0 || badJsonLd > 0) {
  process.exit(1);
}
