#!/usr/bin/env node
/**
 * Submit SKULint's core URLs to IndexNow (Bing, Yandex, Naver, Seznam — also feeds ChatGPT Search).
 *
 * Usage:
 *   node scripts/ping-indexnow.mjs
 *   SITE_URL=https://sku-lint.com node scripts/ping-indexnow.mjs
 */

const INDEXNOW_KEY = "7a3f9c2e8b144d6a9f0c5e2b8a41d7e3";
const SITE_URL = (process.env.SITE_URL || "https://www.sku-lint.cn").replace(/\/+$/, "");
const host = new URL(SITE_URL).host;

const urlList = [
  `${SITE_URL}/`,
  `${SITE_URL}/zh`,
  `${SITE_URL}/lint`,
  `${SITE_URL}/zh/lint`,
  `${SITE_URL}/rules`,
  `${SITE_URL}/zh/rules`,
  `${SITE_URL}/rules/amazon`,
  `${SITE_URL}/zh/rules/amazon`,
  `${SITE_URL}/rules/tiktok-shop`,
  `${SITE_URL}/zh/rules/tiktok-shop`,
  `${SITE_URL}/rules/walmart`,
  `${SITE_URL}/zh/rules/walmart`,
  `${SITE_URL}/rules/google-merchant`,
  `${SITE_URL}/zh/rules/google-merchant`,
  `${SITE_URL}/rules/etsy`,
  `${SITE_URL}/zh/rules/etsy`,
];

const payload = {
  host,
  key: INDEXNOW_KEY,
  keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
  urlList,
};

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});

console.log(`IndexNow -> ${res.status} ${res.statusText} (${urlList.length} URLs for ${host})`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
