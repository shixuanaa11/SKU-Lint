import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:4310";
const OUT = path.resolve("shots");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});

const results = [];
const errors = [];

async function capture(
  name,
  url,
  { width = 1440, height = 960, waitFor, fullPage = false, expect404 = false } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

  await page.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  if (waitFor) {
    await page.waitForSelector(waitFor, { timeout: 45_000 }).catch(() => {});
  }
  await page.waitForTimeout(1_000);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    title: document.title,
  }));

  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage });
  const meaningfulErrors = expect404
    ? consoleErrors.filter((message) => !/404/.test(message))
    : consoleErrors;
  results.push({
    name,
    url,
    screenshot: path.relative(process.cwd(), file),
    overflowX: metrics.scrollWidth > metrics.innerWidth + 1,
    consoleErrors: meaningfulErrors,
  });
  errors.push(...meaningfulErrors.map((message) => `${name}: ${message}`));
  await context.close();
}

async function workbenchFlow() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

  await page.goto(`${BASE}/lint?sample=off-white`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });

  const analysis = await page
    .waitForSelector("text=High risk", { timeout: 45_000 })
    .then(() => "completed")
    .catch(() => "timeout");

  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, "workbench-1440.png") });

  const score = await page
    .locator('[aria-label^="Compliance score"]')
    .getAttribute("aria-label")
    .catch(() => null);

  let disclosure = "skipped";
  let disclosureDownload = "skipped";
  let receiptDownload = "skipped";

  if (analysis === "completed") {
    await page.getByRole("button", { name: /Write disclosure metadata/i }).click();
    await page.waitForSelector("text=Write AI disclosure", { timeout: 10_000 }).catch(() => {});
    await page.getByRole("checkbox").first().check({ force: true }).catch(() => {});
    await page.getByRole("button", { name: /^Write metadata$/ }).click();
    disclosure = await page
      .waitForSelector("text=Compliance receipt generated", { timeout: 20_000 })
      .then(() => "written")
      .catch(() => "failed");
    await page.screenshot({ path: path.join(OUT, "disclosure-dialog.png") });

    if (disclosure === "written") {
      const [imageDownload] = await Promise.all([
        page.waitForEvent("download", { timeout: 15_000 }),
        page.getByRole("button", { name: "Download image" }).click(),
      ]);
      const imagePath = await imageDownload.path();
      const imageBytes = fs.readFileSync(imagePath);
      disclosureDownload = imageDownload.suggestedFilename();
      const isPng =
        imageBytes[0] === 0x89 &&
        imageBytes.toString("latin1", 1, 4) === "PNG";
      if (!isPng || !imageBytes.toString("latin1").includes("contains-synthetic-performer")) {
        errors.push("workbench: downloaded image is missing the XMP tag");
      }

      const [receiptDownloadEvent] = await Promise.all([
        page.waitForEvent("download", { timeout: 15_000 }),
        page.getByRole("button", { name: "Receipt" }).click(),
      ]);
      const receiptPath = await receiptDownloadEvent.path();
      const receipt = JSON.parse(fs.readFileSync(receiptPath, "utf8"));
      receiptDownload = receiptDownloadEvent.suggestedFilename();
      if (receipt.schema !== "skulint.compliance-receipt/1.0") {
        errors.push("workbench: receipt schema missing");
      }
    }

    await page.keyboard.press("Escape");
  }

  let overlays = "skipped";
  let download = "skipped";

  if (analysis === "completed") {
    await page.getByRole("button", { name: "Margin", exact: true }).click();
    await page.waitForSelector("text=2.5% margin", { timeout: 5_000 }).catch(() => {});
    await page.getByRole("button", { name: "1:1 crop", exact: true }).click();
    await page.waitForSelector("text=1:1 crop preview", { timeout: 5_000 }).catch(() => {});
    await page.getByRole("button", { name: "Lens", exact: true }).click();
    const box = await page.locator('img[alt^="Product image"]').boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const lensVisible = await page
        .locator('[aria-hidden="true"]')
        .filter({ hasText: "RGB" })
        .first()
        .isVisible()
        .catch(() => false);
      if (!lensVisible) errors.push("workbench: lens did not show an RGB readout");
    }
    overlays = "toggled";
    await page.screenshot({ path: path.join(OUT, "workbench-overlays.png") });

    const [downloadEvent] = await Promise.all([
      page.waitForEvent("download", { timeout: 15_000 }),
      page.getByRole("button", { name: "Export report" }).click(),
    ]);
    download = downloadEvent.suggestedFilename();
    if (!download.endsWith(".audit.json")) {
      errors.push("workbench: report export has the wrong filename");
    }
  }

  let batch = "skipped";
  if (analysis === "completed") {
    const sample = path.resolve("apps/web/public/samples/edge-shadow.png");
    for (let index = 0; index < 4; index++) {
      await page.setInputFiles(
        'input[aria-label="Choose product images"]',
        sample,
      );
      await page.waitForTimeout(300);
    }
    batch = await page
      .waitForSelector("text=Managing a full catalog", { timeout: 20_000 })
      .then(() => "loaded")
      .catch(() => "timeout");
    await page.waitForTimeout(2_500);
    await page.screenshot({ path: path.join(OUT, "workbench-batch.png") });
  }

  let autofix = "skipped";
  if (analysis === "completed") {
    await page.getByRole("button", { name: /Auto-Fix with AI/ }).first().click();
    await page.waitForSelector("text=What the commercial pass adds", {
      timeout: 10_000,
    }).catch(() => {});
    await page.fill("#autofix-email", "seller@example.com");
    await page.selectOption("#autofix-band", "11-50 SKUs");
    await page.screenshot({ path: path.join(OUT, "autofix-dialog.png") });
    await page.getByRole("button", { name: "Request early access" }).click();
    autofix = await page
      .waitForSelector("text=Request saved", { timeout: 10_000 })
      .then(() => "saved")
      .catch(() => "failed");
    await page.getByRole("button", { name: "Close" }).click().catch(() => {});
  }

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));

  results.push({
    name: "workbench-flow",
    url: "/lint?sample=off-white",
    analysis,
    score,
    disclosure,
    disclosureDownload,
    receiptDownload,
    overlays,
    download,
    batch,
    autofix,
    overflowX: metrics.scrollWidth > metrics.innerWidth + 1,
    consoleErrors,
  });
  errors.push(...consoleErrors.map((message) => `workbench: ${message}`));
  await context.close();
}

async function languageFlow() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const defaultEnglish = await page
    .waitForSelector("text=Ship images the", { timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  if (!defaultEnglish) errors.push("i18n: default locale is not English");

  await page.getByRole("button", { name: "中文" }).click();
  const switched = await page
    .waitForSelector("text=让每张商品图", { timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  if (!switched) errors.push("i18n: switching to Chinese did not update the page");
  const lang = await page.evaluate(() => document.documentElement.lang);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "home-1440-zh.png") });

  await page.goto(`${BASE}/lint?sample=off-white`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  const persisted = await page
    .waitForSelector("text=高风险", { timeout: 45_000 })
    .then(() => true)
    .catch(() => false);
  if (!persisted) errors.push("i18n: Chinese locale did not persist to the workbench");
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, "workbench-1440-zh.png") });

  await page.goto(`${BASE}/rules`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector("text=结论背后的规则", { timeout: 20_000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "rules-1440-zh.png") });

  await page.getByRole("button", { name: "English" }).click();
  const back = await page
    .waitForSelector("text=The rules behind the verdict.", { timeout: 10_000 })
    .then(() => true)
    .catch(() => false);
  if (!back) errors.push("i18n: switching back to English failed");

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));

  results.push({
    name: "language-flow",
    defaultEnglish,
    switched,
    lang,
    persisted,
    back,
    overflowX: metrics.scrollWidth > metrics.innerWidth + 1,
    consoleErrors,
  });
  errors.push(...consoleErrors.map((message) => `language: ${message}`));
  await context.close();
}

try {
  await capture("home-1440", "/");
  await capture("home-1440-full", "/", { fullPage: true });
  await capture("rules-1440", "/rules");
  await capture("not-found-1440", "/catalog/missing-page", { expect404: true });
  await capture("workbench-mobile", "/lint?sample=off-white", {
    width: 390,
    height: 844,
    fullPage: true,
  });
  await capture("home-mobile", "/", { width: 390, height: 844, fullPage: true });
  await workbenchFlow();
  await languageFlow();
} finally {
  await browser.close();
}

fs.writeFileSync(
  path.join(OUT, "report.json"),
  JSON.stringify({ results, errors }, null, 2),
);
console.log(JSON.stringify({ results, errors }, null, 2));
