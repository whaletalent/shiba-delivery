# Shiba Delivery Modernization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Shiba Delivery as a TypeScript monorepo (Vite + TanStack SPA, Hono + Drizzle API) with a restaurant panel, reviews and a live free-tier demo.

**Architecture:** npm workspaces: `apps/api` (Hono, Drizzle, PGlite locally / Neon in production), `apps/web` (React 19, TanStack Router/Query/Form, Zustand, Tailwind 4 + shadcn/ui), `packages/shared` (Zod schemas, status rules, city keys). The web app calls the API through Hono's typed `hc<AppType>` client. Web deploys to GitHub Pages, API to Render (Docker), DB on Neon.

**Tech Stack:** Node 24, TypeScript strict, Hono, Drizzle ORM + drizzle-kit, `pg`, `@electric-sql/pglite`, Zod, Vite, React 19, `@tanstack/react-router` (+ router plugin), `@tanstack/react-query`, `@tanstack/react-form`, Zustand, Tailwind CSS 4, shadcn/ui, lucide-react, Embla, i18next + react-i18next, Vitest, Testing Library, MSW, Playwright, tsup.

**Spec:** `docs/superpowers/specs/2026-11-30-shiba-modernization-design.md`

## Global Constraints

- Node 24 (`.nvmrc` `24`, `engines.node` `>=24`), npm workspaces, lockfile committed. TypeScript `strict`.
- Tooling and repo files copied from `whaletalent/.github` `templates/` (local: `~/Work/Pessoal/.github/templates`); extras: `server/*`, `workflows/e2e.yml`, `vite.config.ts`.
- Root scripts: `dev`, `build`, `build:api`, `lint`, `format`, `format:check`, `typecheck`, `test`, `test:e2e` — CI runs them from the root.
- Money is integer cents everywhere (`*Cents`). Prices shown with `Intl.NumberFormat(locale, { style: "currency", currency: "BRL" })` regardless of UI language.
- Order status: `received → preparing → out_for_delivery → delivered`, forward-only, one step at a time.
- Error body shape: `{ "error": { "code": string, "message": string } }`.
- The panel never returns `phone`, `street`, `number`, `cep`, `complement`, `reference` or `publicId`.
- UI strings in `en` and `pt-BR` (browser detection, switch in header, remembered). Code, commits, docs in English. Seed content stays in Portuguese.
- Ports: API `8080`, web dev `5173`, web preview `4173`. Web base path from `BASE_PATH` (`/shiba-delivery/` on Pages).
- Commits: Conventional Commits. One PR per phase; each green before the next; merge commit.
- Package names: `@shiba/web`, `@shiba/api`, `@shiba/shared`.

## Review Focus

1. **Persisted cart after the world changed** (restaurant now closed, product removed): checkout must show a translated, actionable error, not a blank failure. → Task 6 (API codes) + Task 14 test `shows restaurant closed error`.
2. **Double submit / double advance** (double-click "Place order", two panel tabs advancing the same order): no duplicate orders, no skipped status. → Task 7 test `rejects skipping a status`; Task 14 and Task 16 tests assert the button is disabled while pending.
3. **City and search input with accents, case, spaces and SQL wildcards** (`"  SAO paulo "`, `q=50%`): must match São Paulo and treat `%`/`_` literally. → Task 2 `toCityKey` tests; Task 5 tests `matches city regardless of accents` and `escapes LIKE wildcards`.
4. **Malformed order ids in URLs** (`/orders/not-a-uuid`): 404, never 500. → Task 6 test `returns 404 for a malformed public id`.
5. **API asleep or down** (Render cold start, network error): the user sees the wake-up banner, then an error state with Retry — never an empty screen. → Task 9 banner test; Task 12 test `shows retry on error`.

---

## Phase 1 — Monorepo foundation (PR `chore/monorepo`)

### Task 1: Replace CRA with the monorepo skeleton and tooling

**Files:**

- Delete: `src/`, `public/`, `package.json`, `package-lock.json`, root `README.md` content (rewritten in Task 19)
- Create: `package.json`, `.nvmrc`, `.editorconfig`, `.gitignore`, `.prettierrc`, `.prettierignore`, `eslint.config.mjs`, `tsconfig.base.json`, `LICENSE` (MIT, `Copyright (c) 2019-2026 whaletalent`), `CLAUDE.md`, `.github/dependabot.yml`, `.github/workflows/ci.yml`, `.github/workflows/pr-title.yml`
- Move: `src/assets/images/logo.png`, `logo2.png`, `endOrder.png`, `bg.png` → `assets-legacy/` (consumed in Task 4/9, then deleted)

**Interfaces:**

- Produces: root scripts listed in Global Constraints; `tsconfig.base.json` that every package extends.

- [ ] **Step 1:** Rename the default branch: `git branch -m master main && git push -u origin main`, then `GH_TOKEN=$(gh auth token --user whaletalent) gh repo edit whaletalent/shiba-delivery --default-branch main` and delete remote `master`. Expected: `gh repo view --json defaultBranchRef` → `main`.
- [ ] **Step 2:** On branch `chore/monorepo`, delete the CRA files and copy the base templates (`cp -r ~/Work/Pessoal/.github/templates/. . && rm -rf extras`), remove `deploy.yml` for now (Task 9 adds it).
- [ ] **Step 3:** Write root `package.json`: `"workspaces": ["packages/*", "apps/*"]`, `"type": "module"`, `engines.node >=24`, scripts:
      `dev` = `npm run dev -w @shiba/api & npm run dev -w @shiba/web`; `build` = `npm run build -w @shiba/web`; `build:api` = `npm run build -w @shiba/api`; `lint` = `eslint .`; `format`/`format:check` = prettier; `typecheck` = `npm run typecheck --workspaces --if-present`; `test` = `npm test --workspaces --if-present`; `test:e2e` = `playwright test`. Dev deps from the `.github` README install line.
- [ ] **Step 4:** Edit `ci.yml` to add `- run: npm run build:api` after `build`. Add `commit-message` prefix already present in the template's Dependabot; add a `docker` entry for `/apps/api`.
- [ ] **Step 5:** Run `npm install && npm run lint && npm run format:check`. Expected: both pass (no packages yet; `typecheck`/`test` no-op).
- [ ] **Step 6:** Commit `chore: replace CRA app with npm workspaces monorepo`.

### Task 2: Shared package (`@shiba/shared`)

**Files:**

- Create: `packages/shared/package.json` (`"exports": { ".": "./src/index.ts" }`, scripts `test`=`vitest run`, `typecheck`=`tsc --noEmit`), `packages/shared/tsconfig.json`, `src/index.ts`, `src/status.ts`, `src/city.ts`, `src/schemas.ts`
- Test: `packages/shared/src/*.test.ts`

**Interfaces:**

- Produces:
  - `ORDER_STATUSES = ["received","preparing","out_for_delivery","delivered"] as const`; `type OrderStatus`; `nextStatus(s: OrderStatus): OrderStatus | null`
  - `toCityKey(city: string): string`
  - `addressSchema`, `orderInputSchema`, `reviewInputSchema` (Zod) and inferred types `Address`, `OrderInput`, `ReviewInput`
  - `ERROR_CODES` union `ErrorCode = "validation_error" | "not_found" | "restaurant_closed" | "product_not_in_restaurant" | "order_not_delivered" | "already_reviewed" | "invalid_transition" | "rate_limited"`

- [ ] **Step 1: Write failing tests**

```ts
expect(nextStatus("received")).toBe("preparing");
expect(nextStatus("out_for_delivery")).toBe("delivered");
expect(nextStatus("delivered")).toBeNull();

expect(toCityKey("  São   Paulo ")).toBe("sao paulo");
expect(toCityKey("SAO PAULO")).toBe("sao paulo");
expect(toCityKey("Rio de Janeiro")).toBe("rio de janeiro");

const ok = {
  restaurantId: 1,
  customerName: "Ana Souza",
  phone: "(11) 98765-4321",
  address: {
    state: "SP",
    city: "São Paulo",
    neighborhood: "Brás",
    street: "Rua A",
    number: "10",
    cep: "01000-000",
  },
  items: [{ productId: 3, quantity: 2, comment: "sem cebola" }],
};
expect(orderInputSchema.parse(ok).phone).toBe("11987654321"); // normalized to digits
expect(orderInputSchema.safeParse({ ...ok, items: [] }).success).toBe(false);
expect(
  orderInputSchema.safeParse({ ...ok, items: [{ productId: 3, quantity: 31 }] })
    .success,
).toBe(false);
expect(orderInputSchema.safeParse({ ...ok, phone: "123" }).success).toBe(false);
expect(
  orderInputSchema.safeParse({ ...ok, address: { ...ok.address, cep: "0100" } })
    .success,
).toBe(false);
expect(reviewInputSchema.safeParse({ rating: 0 }).success).toBe(false);
expect(
  reviewInputSchema.safeParse({ rating: 5, comment: "ótimo" }).success,
).toBe(true);
```

- [ ] **Step 2:** `npm test -w @shiba/shared` → FAIL (modules missing).
- [ ] **Step 3:** Implement. Rules: `toCityKey` = NFD, strip `\p{Diacritic}`, lowercase, trim, collapse whitespace. Schemas: `customerName` trimmed 2–80; `phone` strip non-digits then 10–11 digits; `address.state` `/^[A-Z]{2}$/`; `city` 1–80; `neighborhood` 1–80; `street` 1–120; `number` 1–10; `cep` `/^\d{5}-?\d{3}$/`; `complement` ≤80 optional; `reference` ≤120 optional; `items` 1–50 of `{ productId: int>0, quantity: int 1–30, comment ≤140 optional }`; `review.rating` int 1–5, `comment` ≤500 optional.
- [ ] **Step 4:** `npm test -w @shiba/shared && npm run typecheck` → PASS.
- [ ] **Step 5:** Commit `feat(shared): add status rules, city keys and request schemas`. Open the PR, wait for CI, merge. Then create the `main` ruleset (copy of the one on `whaletalent/jabuti`, required checks `checks` + `conventional-commits`; `e2e` is added in Task 18).

---

## Phase 2 — API (PR `feat/api`)

### Task 3: API skeleton, database and health check

**Files:**

- Create: `apps/api/package.json` (deps: hono, @hono/node-server, @hono/zod-validator, drizzle-orm, pg, @electric-sql/pglite, zod, @shiba/shared; dev: drizzle-kit, tsx, tsup, vitest, @types/pg; scripts: `dev`=`tsx watch src/server.ts`, `build`=`tsup src/server.ts --format esm --target node24 --noExternal @shiba/shared`, `test`=`vitest run`, `typecheck`, `db:generate`=`drizzle-kit generate`, `db:seed`=`tsx src/db/seed-cli.ts`), `tsconfig.json`, `drizzle.config.ts`
- Create: `src/env.ts`, `src/db/schema.ts`, `src/db/client.ts`, `src/app.ts`, `src/errors.ts`, `src/server.ts`, `drizzle/` (generated)
- Test: `apps/api/test/helpers.ts`, `apps/api/test/health.test.ts`

**Interfaces:**

- Produces:
  - `loadEnv(source = process.env): { DATABASE_URL?: string; PORT: number /*8080*/; CORS_ORIGINS: string[] /*default http://localhost:5173,http://localhost:4173*/ }`
  - Drizzle tables in `schema.ts`: `categories`, `restaurants`, `menuSections`, `products`, `orders`, `orderItems`, `reviews` — columns exactly as in the spec (camelCase in TS, snake_case in SQL). `orders.publicId uuid default gen_random_uuid() unique`; `orders.status` text constrained to `ORDER_STATUSES`, default `received`; `orderItems.orderId` and `reviews.orderId` `on delete cascade`; `reviews.orderId` nullable unique; `reviews.customerName text not null`.
  - `type Db` (a `PgDatabase` with the schema); `createDb(databaseUrl?: string): Promise<{ db: Db; migrate(): Promise<void>; close(): Promise<void> }>` — `pg` Pool when a URL is given, in-memory PGlite otherwise (`dataDir` `.data/pglite` when `PGLITE_DIR` env is set, for persistent local dev).
  - `createApp(deps: { db: Db; corsOrigins: string[]; now?: () => Date }): Hono` and `export type AppType = ReturnType<typeof createApp>`. Routes are chained so the RPC type carries every route.
  - `apiError(c, status, code: ErrorCode, message: string)`; `app.onError` maps Zod/validator failures to 400 `validation_error` and unknown errors to 500 `internal_error`.
  - Test helper `makeTestApp(opts?: { seed?: boolean /*default true*/; now?: () => Date }): Promise<{ app: Hono; db: Db; close(): Promise<void> }>` — fresh in-memory PGlite, migrated, seeded (seed lands in Task 4; until then `seed: false`).

- [ ] **Step 1: Failing test** `health.test.ts`: `GET /health` → 200 `{ ok: true }`; `GET /nope` → 404 with body `{ error: { code: "not_found" } }` (use `toMatchObject`).
- [ ] **Step 2:** `npm test -w @shiba/api` → FAIL.
- [ ] **Step 3:** Implement env, schema, client, app, errors; `npm run db:generate -w @shiba/api` to create the first migration. `server.ts`: load env, `createDb`, `migrate`, `serve` on `PORT`.
- [ ] **Step 4:** `npm test -w @shiba/api && npm run typecheck && npm run build:api` → PASS; `node apps/api/dist/server.js` answers `curl localhost:8080/health`.
- [ ] **Step 5:** Commit `feat(api): add Hono app, Drizzle schema and database client`.

### Task 4: Seed data and images

**Files:**

- Create: `apps/api/src/db/seed-data.ts`, `apps/api/src/db/seed.ts`, `apps/api/src/db/seed-cli.ts`, `scripts/convert-images.mjs`
- Create: `apps/web/public/images/{categories,restaurants,products}/*.webp`, `apps/web/public/images/brand/{logo,logo-mark,order-done}.webp`
- Test: `apps/api/test/seed.test.ts`

**Interfaces:**

- Produces: `seed(db: Db): Promise<void>` — no-op when `categories` already has rows. Image fields store paths relative to `/images/`, e.g. `restaurants/los-sombreros.webp`.

Seed decisions (from the spec plus one plan-level call):

- Categories (slug/title): `mexicana`, `italiana`, `japonesa`, `vegana`, `peruana`.
- The 8 Rails restaurants keep names, descriptions, fees and menus. **Moved to Rio de Janeiro (RJ):** Ola Que Tal, La Pergoletti, Okuyamah (builder picks Rio street addresses). **Closed:** Casa Natural.
- **Plan-level call:** the Rails seed has no Peruvian restaurant, so the `peruana` filter would be empty. Add one Peruvian restaurant in São Paulo using `public/images/restaurants/9.jpeg` and 2 dishes (one can use `salada-de-quinoa.jpg`). Total: 9 restaurants.
- Each restaurant gets 2–4 seeded reviews (`orderId` null, Portuguese first names, ratings 3–5 varied).
- `convert-images.mjs` (run once with `npx --yes sharp-cli` or `sharp` as a dev dependency of the script): source `../shiba-delivery-api/public/images/**` and `assets-legacy/*`, output WebP ≤ 800 px wide, quality 75, kebab-case names. Delete `assets-legacy/` afterwards.

- [ ] **Step 1: Failing test**

```ts
const { db } = await makeTestApp({ seed: false });
await seed(db);
await seed(db); // idempotent
expect(await count(db, categories)).toBe(5);
expect(await count(db, restaurants)).toBe(9);
expect(rows.filter((r) => r.state === "RJ")).toHaveLength(3);
expect(rows.filter((r) => !r.open).map((r) => r.name)).toEqual([
  "Casa Natural",
]);
for (const r of rows) expect(reviewCount(r.id)).toBeGreaterThanOrEqual(2); // and ≤ 4
for (const p of allProducts) expect(Number.isInteger(p.priceCents)).toBe(true);
for (const img of allImagePaths)
  expect(existsSync(`../web/public/images/${img}`)).toBe(true);
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Run the conversion script, write `seed-data.ts` and `seed.ts`; switch `makeTestApp` default to `seed: true`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): seed categories, restaurants, menus and reviews`.

### Task 5: Catalog endpoints

**Files:**

- Create: `apps/api/src/routes/catalog.ts`, `apps/api/src/queries/restaurants.ts`
- Test: `apps/api/test/catalog.test.ts`

**Interfaces:**

- Produces (JSON):
  - `GET /categories` → `Category[]` `{ id, slug, title, image }` ordered by title.
  - `GET /cities` → `{ city, state, key }[]` distinct, ordered by city.
  - `GET /restaurants?city=<key|name>&category=<slug>&q=<text>` → `RestaurantSummary[]` `{ id, name, description, open, deliveryFeeCents, city, state, neighborhood, image, category: { slug, title }, rating: { average: number | null /*1 decimal*/, count } }`, open first then by name.
  - `GET /restaurants/:id` → `RestaurantDetail` = summary + `{ street, number, menu: { id, title, products: { id, name, description, priceCents, image }[] }[], latestReviews: { id, customerName, rating, comment, createdAt }[] /*5, newest first*/ }`; 404 `not_found` for unknown or non-numeric id.

- [ ] **Step 1: Failing tests** (names are the contract):
  - `lists five categories ordered by title`
  - `lists the two cities` → `[{ city: "Rio de Janeiro", state: "RJ", key: "rio de janeiro" }, { city: "São Paulo", state: "SP", key: "sao paulo" }]`
  - `matches city regardless of accents` → `?city=SAO%20PAULO` returns 6 restaurants, all `state === "SP"`
  - `filters by category` → `?category=japonesa` all have `category.slug === "japonesa"`
  - `searches name and description` → `?q=sushi` includes "Sushi Eterno"
  - `escapes LIKE wildcards` → `?q=%25` returns `[]`
  - `computes rating average and count` → for a restaurant with seeded reviews 4 and 5, `{ average: 4.5, count: 2 }` (insert a known restaurant in the test rather than relying on seed values)
  - `returns menu grouped by section with integer prices`
  - `returns 404 for unknown restaurant` (ids `999` and `abc`)
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with Drizzle query builder; rating via `avg`/`count` subquery; `q` escaped (`\`, `%`, `_`) and matched with `ilike` on name and description; city param passed through `toCityKey`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): add categories, cities and restaurant endpoints`.

### Task 6: Orders and reviews

**Files:**

- Create: `apps/api/src/routes/orders.ts`, `apps/api/src/services/orders.ts`
- Test: `apps/api/test/orders.test.ts`

**Interfaces:**

- Consumes: `orderInputSchema`, `reviewInputSchema`, `toCityKey`.
- Produces:
  - `POST /orders` (body `OrderInput`) → 201 `{ publicId }`. Errors: 400 `validation_error`; 404 `not_found` (restaurant); 409 `restaurant_closed`; 422 `product_not_in_restaurant`.
  - `GET /orders/:publicId` → `Order` `{ publicId, number /*=id*/, status, createdAt, statusChangedAt, restaurant: { id, name, image }, items: { productId, name, quantity, comment, unitPriceCents }[], subtotalCents, deliveryFeeCents, totalCents, delivery: { city, neighborhood }, review: { rating, comment, createdAt } | null }`. 404 for unknown **or malformed** id (validate UUID before querying).
  - `POST /orders/:publicId/review` (body `ReviewInput`) → 201 review. Errors: 404; 409 `order_not_delivered`; 409 `already_reviewed`. `customerName` = first word of the order's `customerName`.

- [ ] **Step 1: Failing tests:**
  - `creates an order with server-side prices` → items `[{ productId: A /*1900*/, quantity: 2 }, { productId: B /*2500*/, quantity: 1 }]` at a restaurant with fee 550 → `subtotalCents 6300`, `deliveryFeeCents 550`, `totalCents 6850`, `status "received"`, `unitPriceCents` copied
  - `rejects a closed restaurant` → Casa Natural → 409 `restaurant_closed`
  - `rejects a product from another restaurant` → 422 `product_not_in_restaurant`, and no order row was written
  - `rejects invalid input` → quantity 31 → 400 `validation_error`
  - `returns 404 for a malformed public id` → `/orders/not-a-uuid` → 404 `not_found`
  - `does not expose phone or street on the order page` → keys of the body exclude `phone`, `street`, `number`, `cep`
  - `rejects a review before delivery` → 409 `order_not_delivered`
  - `accepts one review after delivery` → set status `delivered` directly in DB, POST → 201; second POST → 409 `already_reviewed`; `GET /restaurants/:id` `rating.count` increased by 1
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; order creation in one `db.transaction`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): add order creation, order page and reviews`.

### Task 7: Restaurant panel endpoints

**Files:**

- Create: `apps/api/src/routes/panel.ts`
- Test: `apps/api/test/panel.test.ts`

**Interfaces:**

- Consumes: `nextStatus`.
- Produces:
  - `GET /panel/restaurants/:id/orders` → `{ restaurant: { id, name }, orders: Record<OrderStatus, PanelOrder[]> }`, last 24 h (by `createdAt`, using `deps.now`), oldest first. `PanelOrder` = `{ id, number, status, customerFirstName, neighborhood, items: { name, quantity, comment }[], totalCents, createdAt, statusChangedAt }`.
  - `PATCH /panel/orders/:id/status` body `{ status: OrderStatus }` → 200 `PanelOrder` when `status === nextStatus(current)`, updates `statusChangedAt`; otherwise 409 `invalid_transition`; 404 unknown id.

- [ ] **Step 1: Failing tests:**
  - `groups recent orders by status`
  - `masks customer data` → `JSON.stringify(body)` does not contain the order's phone digits, street, number or `publicId`; `customerFirstName` is `"Ana"` for `"Ana Souza"`
  - `hides orders older than 24 hours` (via `now`)
  - `advances one step` → received → preparing → 200
  - `rejects skipping a status` → received → out_for_delivery → 409 `invalid_transition`; repeating the same advance twice → second is 409
  - `rejects advancing a delivered order` → 409
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (conditional `UPDATE … WHERE id = ? AND status = <current>` so concurrent advances can't both win). **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(api): add restaurant panel endpoints`.

### Task 8: Demo hygiene, server entry and deploy files

**Files:**

- Create: `apps/api/src/services/cleanup.ts`, `apps/api/src/middleware/rate-limit.ts`, `apps/api/Dockerfile`, `.dockerignore`, `render.yaml`
- Modify: `apps/api/src/app.ts` (CORS, rate limit), `apps/api/src/server.ts` (cleanup on start + hourly)
- Test: `apps/api/test/hygiene.test.ts`

**Interfaces:**

- Produces: `cleanupOldOrders(db: Db, now: Date): Promise<number>` (deletes orders with `createdAt < now − 48 h`, cascades items and order reviews; returns deleted count); `rateLimit({ limit: 20, windowMs: 600_000 })` keyed by first `x-forwarded-for` entry, else `"local"`, applied to `POST /orders` and `POST /orders/:publicId/review`, 429 `rate_limited`.

- [ ] **Step 1: Failing tests:**
  - `deletes orders older than 48 hours and keeps seeded reviews` → one order at now−49 h with a review, one at now−1 h → returns 1; seeded reviews count unchanged
  - `rate limits order creation per IP` → 21st POST from the same `x-forwarded-for` → 429; another IP → not 429
  - `allows configured CORS origins only` → `Origin: http://localhost:5173` gets `access-control-allow-origin`; `Origin: https://evil.example` does not
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Dockerfile from `templates/extras/server/Dockerfile`, adjusted: copy `packages/shared` too, build with `npm run build -w @shiba/api`, run `node apps/api/dist/server.js`; `server.ts` runs migrations, then `seed` when tables are empty, then cleanup. `render.yaml` from the extras template: service `shiba-delivery-api`, `healthCheckPath: /health`, env `DATABASE_URL` (`sync: false`), `CORS_ORIGINS=https://whaletalent.github.io`, `buildFilter` paths `apps/api/**`, `packages/shared/**`, root `package*.json`, `tsconfig.base.json`, `render.yaml`. **Step 4:** Run → PASS; `docker build -f apps/api/Dockerfile -t shiba-api . && docker run --rm -p 8080:8080 shiba-api` then `curl localhost:8080/restaurants` returns 9 items.
- [ ] **Step 5:** Commit `feat(api): add cleanup, rate limit, CORS and Docker deploy`. Open PR `feat/api`, CI green, merge.

---

## Phase 3 — Web foundation (PR `feat/web-foundation`)

### Task 9: Vite app, styling, router, query client, i18n, API client, wake-up banner, Pages deploy

**Files:**

- Create: `apps/web/` via Vite React-TS template, then: `vite.config.ts` (from extras; plus `@tanstack/router-plugin/vite`, `@tailwindcss/vite`, `@` alias), `index.html`, `src/main.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx` (placeholder), `src/lib/api.ts`, `src/lib/query-client.ts`, `src/lib/format.ts`, `src/lib/image.ts`, `src/i18n/index.ts`, `src/i18n/en.json`, `src/i18n/pt-BR.json`, `src/components/layout/header.tsx`, `src/components/layout/wake-up-banner.tsx`, `src/components/layout/demo-notice.tsx`, `src/components/ui/*` (shadcn: button, dialog, sheet, input, select, label, badge, card, carousel, skeleton, textarea, sonner), `src/test/setup.ts`, `src/test/msw.ts`
- Create: `.github/workflows/deploy.yml` (template; `upload-pages-artifact` path `apps/web/dist`; env `VITE_API_URL: ${{ vars.API_URL }}`)
- Test: `src/components/layout/wake-up-banner.test.tsx`, `src/lib/format.test.ts`, `src/i18n/parity.test.ts`

**Interfaces:**

- Consumes: `type AppType` from `@shiba/api` (dev dependency, `import type` only).
- Produces:
  - `api = hc<AppType>(import.meta.env.VITE_API_URL ?? "http://localhost:8080")`; `ApiError extends Error { status: number; code: ErrorCode | "internal_error" | "network_error" }`; `unwrap<T>(res: Promise<ClientResponse<T>>): Promise<T>` throws `ApiError`.
  - `queryClient` (retry 1, `staleTime` 30 s).
  - `formatBRL(cents: number, locale: string): string`; `imageUrl(path: string): string` → `${import.meta.env.BASE_URL}images/${path}`.
  - i18n: namespaces flat JSON; detector order `localStorage` (key `shiba-lang`) → `navigator`; fallback `en`; `pt` maps to `pt-BR`.
  - `<WakeUpBanner />` visible after any query or mutation has been pending ≥ 3000 ms continuously; `main.tsx` fires `fetch(`${API}/health`)` on load.
  - Brand: Tailwind theme token `--color-brand: #ff2a2a`; logo from `public/images/brand/`.

- [ ] **Step 1: Failing tests:**
  - `formatBRL(6850, "en")` → `"R$68.50"`; `formatBRL(6850, "pt-BR")` → `"R$ 68,50"` (compare after replacing ` ` with a space)
  - parity: `Object.keys(flatten(en))` equals `Object.keys(flatten(ptBR))`
  - banner: with fake timers and a query whose fetch never resolves, banner text absent at 2999 ms, present at 3000 ms; resolving the query hides it
- [ ] **Step 2:** Run `npm test -w @shiba/web` → FAIL. **Step 3:** Implement; header has logo (link `/`), "My orders" link, "Panel" link, language switch (`EN`/`PT`). **Step 4:** `npm test -w @shiba/web && npm run typecheck && npm run build && npm run lint` → PASS; `npm run dev` shows the header at `http://localhost:5173/`.
- [ ] **Step 5:** Commit `feat(web): add Vite app with TanStack Router, Query, i18n and typed API client`.

### Task 10: Client stores

**Files:**

- Create: `apps/web/src/stores/cart.ts`, `src/stores/address.ts`, `src/stores/my-orders.ts`
- Test: `src/stores/*.test.ts`

**Interfaces:**

- Produces:
  - `useCartStore`: state `{ restaurant: CartRestaurant | null; items: CartItem[] }`, `CartRestaurant = { id; name; deliveryFeeCents }`, `CartItem = { key: string; productId; name; description; priceCents; image; quantity; comment?: string }`; actions `addItem(r: CartRestaurant, item: Omit<CartItem,"key">): "added" | "needs_replace"`, `replaceWith(r, item)`, `removeItem(key)`, `clear()`; selectors `selectSubtotalCents(s)`, `selectTotalCents(s)` (subtotal + fee; 0 when empty). Persist key `shiba-cart`.
  - `useAddressStore`: `{ address: Address | null; setAddress(a: Address) }`, key `shiba-address`.
  - `useMyOrdersStore`: `{ orders: { publicId; restaurantName; createdAt }[]; add(o) }` newest first, max 20, key `shiba-orders`.
- [ ] **Step 1: Failing tests:** adding the same product twice keeps two lines; adding from another restaurant returns `"needs_replace"` and leaves state untouched; `replaceWith` empties and adds; totals `2×1900 + 2500 + 550 = 6850`; `my-orders` keeps 20 newest; state survives `useCartStore.persist.rehydrate()` from `localStorage`.
- [ ] **Step 2–4:** FAIL → implement with `zustand/middleware` `persist` → PASS.
- [ ] **Step 5:** Commit `feat(web): add cart, address and my-orders stores`. Open PR, CI green, merge.

---

## Phase 4 — Customer flow (PR `feat/web-customer-flow`)

Shared for Tasks 11–15: queries live in `apps/web/src/api/queries.ts` as factories — `categoriesQuery()`, `citiesQuery()`, `restaurantsQuery(f: { city?: string; category?: string; q?: string })`, `restaurantQuery(id: number)`, `orderQuery(publicId: string)` (refetchInterval 5000 until `status === "delivered"`), `panelOrdersQuery(restaurantId: number)` (refetchInterval 5000). Route loaders call `queryClient.ensureQueryData`. Component tests use MSW handlers in `src/test/msw.ts` returning the API shapes from Tasks 5–7.

### Task 11: Home and address dialog

**Files:** Create `src/routes/index.tsx`, `src/components/address/address-dialog.tsx`, `src/components/address/address-form.tsx`; Test `address-form.test.tsx`

**Interfaces:** Produces `<AddressDialog open onOpenChange onSaved?(a: Address) />` — TanStack Form + `addressSchema`; city `Select` from `citiesQuery()` (value = city key, sets `city` and `state`), São Paulo preselected; prefilled from `useAddressStore`. Home: hero (logo, title, subtitle copy from the old app, translated), "Find restaurants" opens the dialog; on save → `setAddress` and navigate `/restaurants?city=<key>`.

- [ ] Tests: `preselects São Paulo`; `shows a validation error for an invalid CEP`; `saves and navigates to restaurants with the city key`. FAIL → implement → PASS → commit `feat(web): add home page and address dialog`.

### Task 12: Restaurants list

**Files:** Create `src/routes/restaurants/index.tsx`, `src/components/restaurants/category-carousel.tsx`, `search-box.tsx`, `restaurant-card.tsx`, `src/components/common/query-error.tsx`; Test `restaurants-page.test.tsx`

**Interfaces:** Route search schema `z.object({ city: z.string().optional(), category: z.string().optional(), q: z.string().optional() })`. Category click toggles `category`; search writes `q` after 300 ms debounce; card shows image, name, category, fee, rating (★ average or "New"), "Closed" badge. `<QueryError onRetry />` used by every page.

- [ ] Tests: `renders restaurants for the city in the URL`; `selecting a category updates the URL`; `debounces search into q`; `shows empty state with a link to São Paulo`; `shows retry on error` (MSW 500 → Retry button → refetch succeeds). FAIL → implement → PASS → commit `feat(web): add restaurants list with typed search params`.

### Task 13: Restaurant page, product dialog, cart sheet

**Files:** Create `src/routes/restaurants/$restaurantId.tsx`, `src/components/restaurant/menu-section.tsx`, `product-dialog.tsx`, `reviews-list.tsx`, `src/components/cart/cart-sheet.tsx`, `cart-summary.tsx`; Test `restaurant-page.test.tsx`, `cart-sheet.test.tsx`

**Interfaces:** Search schema `{ product: z.coerce.number().optional() }`; product card click sets `?product=<id>`; dialog closes by clearing it. Product dialog: TanStack Form, quantity 1–30 (stepper), comment ≤140, "Add" → `addItem`; on `"needs_replace"` show a confirm ("Your cart has items from X. Start a new cart?") → `replaceWith`. Closed restaurant: add buttons disabled with notice. `<CartSummary />` (items, remove, subtotal, fee, total) reused by checkout. Header shows a cart button with item count opening `<CartSheet />` with "Checkout" → `/checkout`.

- [ ] Tests: `opens the product dialog from the URL`; `adds to cart with quantity and comment`; `asks before replacing a cart from another restaurant`; `disables ordering when closed`; `cart sheet shows totals in BRL` (`R$ 68,50` in pt-BR). FAIL → implement → PASS → commit `feat(web): add restaurant page, product dialog and cart`.

### Task 14: Checkout

**Files:** Create `src/routes/checkout.tsx`, `src/components/checkout/checkout-form.tsx`; Test `checkout.test.tsx`

**Interfaces:** Redirect to `/restaurants` when the cart is empty (loader `beforeLoad`). Form: name, phone (mask `(00) 00000-0000`), address summary with "Edit" opening `<AddressDialog />`, demo notice ("This is a demo — don't enter real personal data"), `<CartSummary />`, "Place order". Mutation → `POST /orders` → `myOrders.add`, `cart.clear()`, navigate `/orders/$publicId`. Error code → translated message (`restaurant_closed`, `product_not_in_restaurant`, `rate_limited`, fallback).

- [ ] Tests: `places the order and navigates to its page`; `disables the button while the order is being placed` (second click sends no second request); `shows restaurant closed error`; `redirects when the cart is empty`. FAIL → implement → PASS → commit `feat(web): add checkout`.

### Task 15: Order status page and My orders

**Files:** Create `src/routes/orders/$publicId.tsx`, `src/routes/orders/index.tsx`, `src/components/order/status-timeline.tsx`, `order-details.tsx`; Test `order-page.test.tsx`

**Interfaces:** Timeline of the 4 statuses with the current one highlighted and `statusChangedAt` time; illustration `brand/order-done.webp` when delivered. 404 → "Order not found" with link home. `/orders` lists `useMyOrdersStore` entries (restaurant name, date, link).

- [ ] Tests: `shows the current status`; `updates when polling returns a new status` (fake timers, MSW returns `preparing` then `delivered`; polling stops after `delivered`); `shows not found for an unknown order`; `lists my orders`. FAIL → implement → PASS → commit `feat(web): add order status page and my orders`. Open PR, CI green, merge.

---

## Phase 5 — Panel and reviews (PR `feat/panel-reviews`)

### Task 16: Restaurant panel

**Files:** Create `src/routes/panel/index.tsx`, `src/routes/panel/$restaurantId.tsx`, `src/components/panel/order-board.tsx`, `order-card.tsx`; Test `panel.test.tsx`

**Interfaces:** `/panel` lists all restaurants (`restaurantsQuery({})`) as links. Board: 4 columns in `ORDER_STATUSES` order; card shows `#number`, first name, neighborhood, items, total, minutes since `statusChangedAt`; button "Move to <next>" (absent on delivered). Mutation: optimistic move to the next column, rollback + toast on 409, invalidate `panelOrdersQuery` on settle. A note at the top: "Demo panel — anyone can move orders."

- [ ] Tests: `renders orders in their columns`; `moves an order optimistically`; `rolls back on conflict`; `disables the button while advancing`. FAIL → implement → PASS → commit `feat(web): add restaurant panel`.

### Task 17: Reviews on the order page and restaurant page

**Files:** Create `src/components/order/review-form.tsx`; Modify `src/routes/orders/$publicId.tsx`, `src/components/restaurant/reviews-list.tsx`; Test `review-form.test.tsx`

**Interfaces:** Shown only when `order.status === "delivered" && order.review === null`. Star rating (1–5, keyboard accessible radio group) + optional comment ≤500, TanStack Form + `reviewInputSchema`. On success invalidate `orderQuery(publicId)` and `restaurantQuery(order.restaurant.id)`; then the order page shows "Your review" read-only.

- [ ] Tests: `hidden until delivered`; `requires a rating`; `submits and shows the review`; `shows already reviewed error gracefully`. FAIL → implement → PASS → commit `feat(web): add restaurant reviews`. Open PR, CI green, merge.

---

## Phase 6 — E2E, deploy, docs (PR `feat/e2e-deploy`)

### Task 18: End-to-end tests

**Files:** Create `playwright.config.ts`, `e2e/order-flow.spec.ts`, `e2e/tsconfig.json`, `.github/workflows/e2e.yml` (from extras)

**Interfaces:** `webServer` entries: API `npm run dev -w @shiba/api` (PGlite in memory, port 8080, waits on `/health`) and web `npm run build -w @shiba/web && npm run preview -w @shiba/web -- --port 4173` with `VITE_API_URL=http://localhost:8080`. Chromium only, traces on failure.

- [ ] **Step 1:** Write `order-flow.spec.ts`: set address (São Paulo) → open "Los Sombreros" → add 2× "Nacho Guacamole" with a comment and 1 other product → checkout (name "Ana Souza", phone) → order page shows "Received" → open `/panel/<id>` in a second page, advance three times → order page shows "Delivered" within 10 s → leave 5 stars "Muito bom" → restaurant page lists "Ana" with 5 stars. Second test: switching to Rio de Janeiro lists only RJ restaurants; Casa Natural shows "Closed" and no add buttons.
- [ ] **Step 2:** `npm run test:e2e` → PASS locally.
- [ ] **Step 3:** Commit `test: add end-to-end order flow`. Push; after `e2e` runs once on the PR, add `e2e` to the `main` ruleset's required checks.

### Task 19: Deploy, README, retire the old API repo

**Files:** Create `README.md` (template from `.github`), `docs/screenshots/*.webp`; Modify `CLAUDE.md`

- [ ] **Step 1 (owner checklist, put in the PR description, then wait):** (1) Neon: create project `shiba-delivery`, copy the pooled connection string. (2) Render: New → Blueprint → `whaletalent/shiba-delivery`, set `DATABASE_URL`. (3) Reply with the service URL.
- [ ] **Step 2:** `gh variable set API_URL --body https://<service>.onrender.com -R whaletalent/shiba-delivery`; enable Pages (source GitHub Actions); repo homepage `https://whaletalent.github.io/shiba-delivery/`, description and topics (`react`, `tanstack`, `hono`, `drizzle`, `typescript`, `food-delivery`, `portfolio`).
- [ ] **Step 3:** After merge, verify: deploy workflow green; `curl https://<service>.onrender.com/restaurants` returns 9; the live site completes the e2e flow manually once.
- [ ] **Step 4:** Screenshots (Playwright script or manual) of restaurants list, restaurant + cart, order timeline, panel; README sections per the standard (what it is, live link, screenshots, how it works incl. cold-start note, tech stack table, run locally — `npm ci && npm run dev`, no DB needed — scripts). Update `CLAUDE.md` with the real commands and layout.
- [ ] **Step 5:** Commit `docs: add README and screenshots`; PR, CI green, merge.
- [ ] **Step 6 (confirm with the owner first):** In `whaletalent/shiba-delivery-api`, replace README with a "Moved to whaletalent/shiba-delivery" note (via PR), then `gh repo archive whaletalent/shiba-delivery-api`.
