import { expect, test, type Page } from "@playwright/test";

async function fillAddress(page: Page, city: string) {
  const dialog = page.getByRole("dialog", { name: "Where should we deliver?" });
  await dialog.getByRole("combobox", { name: "City" }).click();
  await page.getByRole("option", { name: city }).click();
  await dialog.getByLabel("Neighborhood").fill("Pinheiros");
  await dialog.getByLabel("Street").fill("Rua dos Pinheiros");
  await dialog.getByLabel("Number").fill("100");
  await dialog.getByLabel("ZIP code (CEP)").fill("05422-001");
  await dialog.getByRole("button", { name: "Save address" }).click();
}

test("customer orders, restaurant delivers, customer reviews", async ({
  page,
  context,
}, testInfo) => {
  // Unique per attempt/run: the in-memory DB survives retries and reused servers.
  const first = `Ana${testInfo.retry}${Date.now().toString(36).slice(-4)}`;
  await page.goto("/");
  await page.getByRole("button", { name: "Find restaurants" }).click();
  await fillAddress(page, "São Paulo - SP");
  await expect(
    page.getByRole("heading", { name: "Restaurants in São Paulo" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Los Sombreros/ }).click();
  await expect(
    page.getByRole("heading", { name: "Los Sombreros" }).first(),
  ).toBeVisible();
  const restaurantUrl = page.url();
  const restaurantId = new URL(restaurantUrl).pathname.split("/").pop();
  expect(restaurantId).toMatch(/^\d+$/);

  await page
    .getByRole("button", { name: "Add Nacho Guacamole", exact: true })
    .click();
  let product = page.getByRole("dialog", { name: "Nacho Guacamole" });
  await product.getByRole("button", { name: "Increase quantity" }).click();
  await product.getByLabel("Comment (optional)").fill("no onions");
  await product.getByRole("button", { name: /^Add · / }).click();
  await expect(product).toBeHidden();

  await page.getByRole("button", { name: "Add Nacho", exact: true }).click();
  product = page.getByRole("dialog", { name: "Nacho", exact: true });
  await product.getByRole("button", { name: /^Add · / }).click();
  await expect(product).toBeHidden();

  await page.getByRole("button", { name: "Cart (3 items)" }).click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await page.getByLabel("Name", { exact: true }).fill(`${first} Souza`);
  await page.getByLabel("Phone").fill("11912345678");
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page).toHaveURL(/\/orders\/.+/);
  const progress = page.getByRole("list", { name: "Order progress" });
  const current = progress.locator('[aria-current="step"]');
  await expect(current).toContainText("Received");

  const panel = await context.newPage();
  await panel.goto(`/panel/${restaurantId}`);
  const card = panel.getByRole("listitem").filter({ hasText: `${first} ·` });
  await card.getByRole("button", { name: "Move to Preparing" }).click();
  await card.getByRole("button", { name: "Move to Out for delivery" }).click();
  await card.getByRole("button", { name: "Move to Delivered" }).click();
  await expect(
    panel.getByRole("region", { name: "Delivered" }).getByText(`${first} ·`),
  ).toBeVisible();

  await expect(current).toContainText("Delivered", { timeout: 10_000 });

  await page.getByRole("radio", { name: "5 stars" }).locator("..").click();
  await page.getByLabel("Comment (optional)").fill("Muito bom");
  await page.getByRole("button", { name: "Submit review" }).click();
  await expect(
    page.getByRole("heading", { name: "Thanks for your review" }),
  ).toBeVisible();

  await page.goto(restaurantUrl);
  const review = page
    .getByRole("listitem")
    .filter({ has: page.getByText(first, { exact: true }) });
  await expect(review).toContainText("Muito bom");
  await expect(review.getByRole("img", { name: "5 stars" })).toBeVisible();
});

test("switching city lists only that city; closed restaurants cannot be ordered from", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Find restaurants" }).click();
  await fillAddress(page, "São Paulo - SP");
  await expect(page.getByRole("link", { name: /Casa Natural/ })).toContainText(
    "Closed",
  );

  await page.getByRole("button", { name: "Change" }).click();
  await fillAddress(page, "Rio de Janeiro - RJ");
  await expect(
    page.getByRole("heading", { name: "Restaurants in Rio de Janeiro" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(3);
  await expect(page.getByRole("link", { name: /Los Sombreros/ })).toHaveCount(
    0,
  );

  await page.getByRole("button", { name: "Change" }).click();
  await fillAddress(page, "São Paulo - SP");
  await page.getByRole("link", { name: /Casa Natural/ }).click();
  await expect(
    page.getByText("This restaurant is closed right now"),
  ).toBeVisible();
  const add = page.getByRole("button", { name: /^Add / });
  await expect(add.first()).toBeDisabled();
  for (const button of await add.all()) await expect(button).toBeDisabled();
});
