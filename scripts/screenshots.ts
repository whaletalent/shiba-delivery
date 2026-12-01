// Regenerates docs/screenshots/*.webp from the local app.
// Usage: npx tsx scripts/screenshots.ts   (Chromium: npx playwright install chromium)
// Starts the API (in-memory PGlite) and the web dev server unless they already run.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "docs/screenshots");
// SHOT_API_PORT: use a fresh API (clean demo data) when :8080 is taken by a dev server.
const API_PORT = process.env.SHOT_API_PORT ?? "8080";
const API = `http://localhost:${API_PORT}/health`;
const WEB = "http://localhost:5173";

const children: ChildProcess[] = [];

async function isUp(url: string) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function ensure(
  url: string,
  args: string[],
  env: NodeJS.ProcessEnv = {},
) {
  if (await isUp(url)) return;
  children.push(
    spawn("npm", args, {
      cwd: root,
      stdio: "ignore",
      detached: true,
      env: { ...process.env, ...env },
    }),
  );
  for (let i = 0; i < 120; i++) {
    if (await isUp(url)) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`${url} did not start`);
}

async function save(page: Page, name: string) {
  await page.waitForTimeout(600);
  const png = await page.screenshot();
  await sharp(png)
    .webp({ quality: 80 })
    .toFile(join(out, `${name}.webp`));
  console.log("saved", name);
}

async function setAddress(page: Page, city: string) {
  const dialog = page.getByRole("dialog", { name: "Where should we deliver?" });
  await dialog.getByRole("combobox", { name: "City" }).click();
  await page.getByRole("option", { name: city }).click();
  await dialog.getByLabel("Neighborhood").fill("Pinheiros");
  await dialog.getByLabel("Street").fill("Rua dos Pinheiros");
  await dialog.getByLabel("Number").fill("100");
  await dialog.getByLabel("ZIP code (CEP)").fill("05422-001");
  await dialog.getByRole("button", { name: "Save address" }).click();
}

async function addDish(page: Page, name: string, quantity = 1) {
  await page.getByRole("button", { name: `Add ${name}`, exact: true }).click();
  const dialog = page.getByRole("dialog", { name, exact: true });
  for (let i = 1; i < quantity; i++) {
    await dialog.getByRole("button", { name: "Increase quantity" }).click();
  }
  await dialog.getByRole("button", { name: /^Add · / }).click();
  await dialog.waitFor({ state: "hidden" });
}

async function placeOrder(
  page: Page,
  customer: string,
  rid: string,
  cartReady = false,
) {
  if (!cartReady) {
    await page.goto(`/restaurants/${rid}`);
    await addDish(page, "Nacho Guacamole", 2);
    await addDish(page, "Nacho");
    await page.getByRole("button", { name: /^Cart \(/ }).click();
  }
  await page.getByRole("link", { name: "Checkout" }).click();
  await page.getByLabel("Name", { exact: true }).fill(customer);
  await page.getByLabel("Phone").fill("11912345678");
  await page.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL(/\/orders\/.+/);
}

async function main() {
  await mkdir(out, { recursive: true });
  await ensure(API, ["run", "dev", "-w", "@shiba/api"], { PORT: API_PORT });
  await ensure(WEB, ["run", "dev", "-w", "@shiba/web"], {
    VITE_API_URL: `http://localhost:${API_PORT}`,
  });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    baseURL: WEB,
    locale: "en-US",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  await page.goto("/");
  // Landing hero: let the entrance animations settle first.
  await page.getByRole("img", { name: /shiba inu/i }).waitFor();
  await page.waitForTimeout(2500);
  await save(page, "landing");

  await page.getByRole("button", { name: "Find restaurants" }).click();
  await setAddress(page, "São Paulo - SP");
  await page
    .getByRole("heading", { name: "Restaurants in São Paulo" })
    .waitFor();
  await page.getByRole("link", { name: /Los Sombreros/ }).waitFor();
  await page.waitForLoadState("networkidle");
  await save(page, "restaurants");

  // Mobile shot of the same list.
  const mobile = await browser.newContext({
    baseURL: WEB,
    locale: "en-US",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const m = await mobile.newPage();
  await m.addInitScript(
    (state) => {
      localStorage.setItem("shiba-address", state);
    },
    await page.evaluate(() => localStorage.getItem("shiba-address") ?? ""),
  );
  await m.goto("/restaurants");
  await m.getByRole("link", { name: /Los Sombreros/ }).waitFor();
  await m.waitForLoadState("networkidle");
  await save(m, "restaurants-mobile");
  await mobile.close();

  await page.getByRole("link", { name: /Los Sombreros/ }).click();
  await page.getByRole("heading", { name: "Los Sombreros" }).first().waitFor();
  const rid = new URL(page.url()).pathname.split("/").pop() ?? "";
  await addDish(page, "Nacho Guacamole", 2);
  await addDish(page, "Nacho");
  await page.getByRole("button", { name: /^Cart \(/ }).click();
  await page.getByRole("link", { name: "Checkout" }).waitFor();
  await page.waitForLoadState("networkidle");
  await page.getByText("Added to cart").first().waitFor({ state: "hidden" });
  await save(page, "restaurant-cart");

  // Orders for the panel, then one customer's timeline.
  await placeOrder(page, "Bruno Lima", rid, true);
  await placeOrder(page, "Carla Mendes", rid);
  await placeOrder(page, "Ana Souza", rid);
  const timeline = page.url();

  const panel = await context.newPage();
  await panel.goto(`/panel/${rid}`);
  const card = (n: string) =>
    panel.getByRole("listitem").filter({ hasText: `${n} ·` });
  await card("Bruno")
    .getByRole("button", { name: "Move to Preparing" })
    .click();
  await card("Bruno")
    .getByRole("button", { name: "Move to Out for delivery" })
    .click();
  await card("Carla")
    .getByRole("button", { name: "Move to Preparing" })
    .click();
  await card("Ana").getByRole("button", { name: "Move to Preparing" }).click();
  await panel.getByRole("region", { name: "Preparing" }).waitFor();
  await panel.waitForLoadState("networkidle");
  await save(panel, "panel");

  await page.goto(timeline);
  await page
    .getByRole("list", { name: "Order progress" })
    .locator('[aria-current="step"]')
    .filter({ hasText: "Preparing" })
    .waitFor();
  await page.waitForLoadState("networkidle");
  await save(page, "order-status");

  await browser.close();
}

try {
  await main();
} finally {
  for (const c of children) {
    try {
      if (c.pid) process.kill(-c.pid);
    } catch {
      /* already gone */
    }
  }
}
