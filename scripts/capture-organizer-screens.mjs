import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "docs", "organizer-screenshots");
fs.mkdirSync(outDir, { recursive: true });

const base = process.env.SHOT_BASE_URL || "http://localhost:3000";
const adminPassword = process.env.ADMIN_PASSWORD || "hustlebustle2026";

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

async function shot(name, doWork) {
  await doWork();
  await page.waitForTimeout(600);
  const file = path.join(outDir, name);
  await page.screenshot({ path: file, fullPage: false });
  console.log("saved", name);
}

await shot("01-landing-hero.png", async () => {
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 0));
});

await shot("02-pricing-tiers.png", async () => {
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("h2")].find((h) =>
      h.textContent?.includes("ENTRY OPTIONS")
    );
    el?.scrollIntoView({ block: "start" });
  });
});

await shot("03-ticket-shop.png", async () => {
  await page.goto(`${base}/#tickets`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    document.getElementById("tickets")?.scrollIntoView({ block: "start" });
  });
});

await shot("04-checkout-payment.png", async () => {
  const continueBtn = page.getByRole("button", { name: "Continue" });
  if (await continueBtn.count()) {
    await continueBtn.click();
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("p")].find((n) =>
      n.textContent?.includes("Pay by transfer")
    );
    el?.scrollIntoView({ block: "center" });
  });
});

await shot("05-how-it-works.png", async () => {
  await page.evaluate(() => {
    document.getElementById("how")?.scrollIntoView({ block: "start" });
  });
});

await shot("06-ticket-lookup.png", async () => {
  await page.goto(`${base}/lookup`, { waitUntil: "networkidle" });
});

await shot("07-admin-login.png", async () => {
  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
});

await shot("08-admin-orders.png", async () => {
  await page.fill('input[type="password"]', adminPassword);
  await page.getByRole("button", { name: /Enter dashboard/i }).click();
  await page.waitForURL("**/admin/dashboard**", { timeout: 15000 });
  await page.waitForTimeout(1200);
});

await shot("09-admin-check-in.png", async () => {
  await page.goto(`${base}/admin/check-in`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
});

await shot("10-admin-attendees.png", async () => {
  await page.goto(`${base}/admin/attendees`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
});

// Mobile hero for organizers who care about phone UX
const mobile = await context.newPage();
await mobile.setViewportSize({ width: 390, height: 844 });
await mobile.goto(`${base}/`, { waitUntil: "networkidle" });
await mobile.waitForTimeout(500);
await mobile.screenshot({
  path: path.join(outDir, "11-mobile-landing.png"),
});
console.log("saved 11-mobile-landing.png");

await browser.close();
console.log(`\nAll screenshots in ${outDir}`);
