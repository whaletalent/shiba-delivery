# Shiba Delivery modernization — design

Date: 2026-11-30 · Status: draft for approval (builder check done)

## Intent

Shiba Delivery is a food-delivery MVP from 2019: a React 16 / Redux / Bulma front end (`whaletalent/shiba-delivery`) and a Rails 5.2 API (`whaletalent/shiba-delivery-api`). Both stacks are out of support and the Heroku demo is gone.

The goal is a **portfolio piece**: rebuild it on a current TypeScript stack, with a working live demo, so a visitor can place an order, watch it move through the kitchen, and review the restaurant. It should show off **TanStack (Router, Query, Form)** on the front end and typed end-to-end contracts with the back end. It follows the project standard in [`whaletalent/.github`](https://github.com/whaletalent/.github).

## Goals

1. Parity with the original customer flow: set a delivery address → browse restaurants by city, category and search → open a menu → add products (quantity + comment) to a cart → check out → see the order status.
2. **Restaurant panel**: a page per restaurant listing its orders and advancing their status. The customer's status page follows along within seconds.
3. **Reviews**: once an order is delivered, the customer can rate the restaurant (1–5 stars + optional comment). Restaurants show their average rating, review count and latest reviews.
4. A live demo: web on GitHub Pages, API on Render, database on Neon, all on free plans.
5. Repository meets the standard: CI (lint, format, typecheck, test, build, e2e), Dependabot, `main` ruleset, README with live link, screenshots and stack table.

## Non-goals

- Authentication, user accounts, payments.
- Real geolocation or distance sorting (the original geocoder is dropped; filtering is by city).
- WebSockets/SSE. Near-real-time is done with polling.
- Restaurant/menu administration (data comes from the seed).
- Keeping the Rails code.

## Anti-goals (failure even if it works)

- A public demo that exposes what visitors type: the panel is public, so it must never show a customer's phone or full address.
- A demo that looks broken while the free API wakes up (Render free sleeps after ~15 min idle; first request takes 30–60 s).
- Prices computed on the client being trusted by the server.
- Over-engineering: no Redux, no microservices, no auth scaffolding "for later".

## Constraints

- Node 24, TypeScript strict, npm workspaces, ESLint + Prettier, Vitest, Playwright — the standard's toolchain.
- Free hosting only. Web on GitHub Pages under `/shiba-delivery/` (base path from `configure-pages`).
- UI in English and Brazilian Portuguese (follows the browser, switchable, choice remembered). Code, commits and docs in English. Prices always in BRL (`Intl.NumberFormat`), whatever the UI language.
- Seed content (restaurant names, descriptions, dishes) stays in Portuguese — it is data, not UI.

## Approaches considered

| Approach                                                             | Trade-off                                                                                                                                                                        | Decision         |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| **A. TypeScript monorepo: Vite SPA + Hono API + Drizzle + Postgres** | Rewrites the 5-endpoint API, but types flow from the API to TanStack Query/Router via Hono's RPC client and shared Zod schemas. Matches the rest of the portfolio (all TS/Node). | **Chosen**       |
| B. Keep Rails, upgrade to Rails 8 API                                | Reuses models and logic, shows a second language; the API contract becomes manual or OpenAPI-generated, weakening the TanStack showcase.                                         | Rejected         |
| C. TanStack Start full-stack (server functions, no separate API)     | Fewer moving parts, but needs SSR hosting instead of Pages and hides the "separate typed API" story.                                                                             | Rejected for now |

State management: **Redux is dropped.** Server state (restaurants, menu, orders, reviews) moves to TanStack Query; filters and the open product move into typed URL search params; the only client state left — cart, delivery address, "my orders" — goes to Zustand with `persist`. Redux Toolkit was considered and rejected as ceremony for two small slices.

Scope: three options were offered (parity only / + restaurant panel / + panel and reviews); **parity + panel + reviews** was chosen.

## Decided design

### Repository

- Reuse `whaletalent/shiba-delivery` (keeps its history). Rename the default branch `master` → `main`.
- Remove the CRA app; new layout:

```
apps/web        Vite + React 19 SPA
apps/api        Hono API
packages/shared Zod schemas, enums and money helpers used by both
```

- `whaletalent/shiba-delivery-api` is archived once the new demo is live, with its README pointing to the new repo (no history import).
- Seed data and images are ported from the Rails repo (`db/seeds.rb`, `public/images`).

### Back end (`apps/api`)

- **Hono** on Node 24, **Drizzle ORM**, **Zod** validation (`@hono/zod-validator`), exported `AppType` for the `hc` RPC client.
- **Database drivers:** Neon Postgres in production (`DATABASE_URL`); **PGlite** (in-process Postgres) when `DATABASE_URL` is unset — local dev, unit tests and e2e run with no Docker and no external DB. Same Drizzle schema and migrations for both.
- **Schema** (money as integer cents everywhere):
  - `categories(id, slug, title, image)`
  - `restaurants(id, name, description, open, delivery_fee_cents, state, city, city_key, neighborhood, street, number, image, category_id)` — `city_key` is the city lower-cased without accents, for matching "sao paulo" to "São Paulo".
  - `menu_sections(id, restaurant_id, title, position)`
  - `products(id, menu_section_id, name, description, price_cents, image)`
  - `orders(id, public_id uuid, restaurant_id, customer_name, phone, address fields (state, city, neighborhood, street, number, cep, complement, reference), status, subtotal_cents, delivery_fee_cents, total_cents, created_at, status_changed_at)`
  - `order_items(id, order_id, product_id, quantity, comment, unit_price_cents)`
  - `reviews(id, order_id unique nullable, restaurant_id, customer_name, rating 1–5, comment, created_at)` — seeded reviews have no order (`order_id` null) and are never cleaned up, so ratings are not empty on day one.
- **Order status:** `received → preparing → out_for_delivery → delivered`, forward-only, one step at a time.
- **Endpoints:**

| Method & path                       | Purpose                                                                                                                                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`                       | Liveness for Render and the front end's wake-up check                                                                                                                                        |
| `GET /categories`                   | All categories                                                                                                                                                                               |
| `GET /cities`                       | Cities that have restaurants (`{ city, state, key }`), for the address dialog                                                                                                                |
| `GET /restaurants?city&category&q`  | Filtered list (city via `city_key`, category by slug, `q` ILIKE on name/description), with rating average and count                                                                          |
| `GET /restaurants/:id`              | Restaurant, menu grouped by section, rating summary, latest 5 reviews                                                                                                                        |
| `POST /orders`                      | Create an order. In one transaction: restaurant must be open, every product must belong to it, quantities 1–30; prices come from the DB; total = subtotal + delivery fee. Returns `publicId` |
| `GET /orders/:publicId`             | Status, timestamps, items, totals, restaurant, delivery city/neighborhood, and the review if any                                                                                             |
| `POST /orders/:publicId/review`     | Only when `delivered`, once per order                                                                                                                                                        |
| `GET /panel/restaurants/:id/orders` | Orders from the last 24 h grouped by status, **masked**: order number, customer first name, neighborhood, items, total, timestamps. Never phone, street, number, or `publicId`               |
| `PATCH /panel/orders/:id/status`    | Advance to the next status only (409 otherwise)                                                                                                                                              |

- The customer's `publicId` (UUID) is the only key to their order page and review; the panel works with the internal numeric id and never sees it.
- **Demo hygiene:** orders (with their items and reviews) older than 48 h are deleted; seeded reviews (no order) stay. The cleanup runs on API start and hourly while running. A simple in-memory per-IP rate limit on `POST /orders` and `POST …/review`. CORS restricted to the Pages origin and localhost.
- Errors: one JSON shape `{ error: { code, message } }`; env validated with Zod at boot.
- Deploy: Docker image (`node:24-alpine`, multi-stage) on Render free via `render.yaml`, `autoDeployTrigger: checksPass`. Migrations run on start. Seed via `npm run db:seed` (idempotent).

### Front end (`apps/web`)

- **Vite + React 19 + TypeScript**, **Tailwind CSS 4 + shadcn/ui** (Radix), **lucide-react** icons, **Embla** carousel (via shadcn) for categories. Bulma, rbx, Sass and react-slick are removed.
- **TanStack Router** (file-based, typed search params validated with Zod):

| Route                          | Screen                                                                                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                            | Hero + "Find restaurants" → address dialog. The city is a select fed by `GET /cities` (São Paulo preselected), so a visitor can never land on an empty list; the rest of the address is free text |
| `/restaurants?city&category&q` | Category carousel, search box (debounced, writes `q`), restaurant cards with rating                                                                                                               |
| `/restaurants/$id?product=`    | Header (image, description, fee, rating), menu by section, product dialog driven by `?product=`, cart sheet, latest reviews                                                                       |
| `/checkout`                    | Name + phone (masked) form, delivery address summary (editable), order summary, place order                                                                                                       |
| `/orders/$publicId`            | Status timeline, polling every 5 s until `delivered`; review form when delivered; the review once sent                                                                                            |
| `/orders`                      | "My orders" — the orders this browser placed (from local storage)                                                                                                                                 |
| `/panel`                       | Pick a restaurant                                                                                                                                                                                 |
| `/panel/$restaurantId`         | Board with one column per status; "advance" button on each card; polling every 5 s                                                                                                                |

- **TanStack Query** for all server state, with query-option factories per resource used by route loaders (`ensureQueryData`) and components. Mutations: place order (then navigate), advance status (optimistic update + invalidate), send review (invalidate order and restaurant).
- **TanStack Form** + Zod (shared schemas) for: address, add-product (quantity 1–30, comment), checkout, review.
- **Zustand + persist** for: cart (single restaurant; adding from another restaurant asks to replace the cart), delivery address, my-order ids.
- **API client:** Hono `hc<AppType>` with base URL from `VITE_API_URL` (repository variable in the deploy).
- **Server wake-up UX:** if a request is pending for more than ~3 s, show a non-blocking banner "Waking up the demo server… (free hosting, up to a minute)". The app pings `/health` on load to start the wake-up early.
- **Demo notice:** a small banner/footer note that this is a demo and not to enter real personal data (checkout shows it next to the form).
- **i18n:** `i18next` + `react-i18next`, `en` and `pt-BR`, browser detection, switch in the header, choice remembered.
- **Look:** keep the Shiba identity (existing logo, the red-orange `#ff2a2a` accent) on a clean, mobile-first layout. Images are converted once to WebP and served by Pages from `apps/web/public/images`; the API returns image file names.

### Seed

- Port the 5 categories, 8 restaurants, menus and images from `db/seeds.rb`.
- Spread the restaurants over two cities so the city picker means something: keep most in São Paulo, move 3 to Rio de Janeiro (new street addresses there).
- Add 2–4 seeded reviews per restaurant (Portuguese, varied ratings).
- One restaurant seeded as closed, to show the "closed" state and the API refusing orders.

### Quality

- **API tests (Vitest + PGlite):** order total and validation rules, status transitions, review rules, masking of the panel response, filters (city without accents, category, search).
- **Web tests (Vitest + Testing Library + MSW):** cart store, forms, status/review screens.
- **E2E (Playwright, own workflow):** address → restaurant → add two products → checkout → status page; panel advances the order to delivered; status page reaches "delivered"; leave a review; it appears on the restaurant page. Runs against the API on PGlite and the web dev/preview server.
- CI per the standard (`checks`, `e2e`, `conventional-commits` required on `main`).

### Delivery

One PR per step, each green before the next:

1. Monorepo skeleton, tooling, CI, `master` → `main`, ruleset.
2. API: schema, migrations, seed, endpoints, tests, Dockerfile, `render.yaml`.
3. Web foundation: Vite, Tailwind/shadcn, Router, Query client, i18n, stores, API client, wake-up banner.
4. Customer flow screens (home → status).
5. Restaurant panel and reviews.
6. E2E, Pages deploy, Render + Neon setup, README with screenshots, archive the old API repo.

### Accounts and admin steps

- Done by the builder with the owner's GitHub access: rename `master` → `main`; create the `main` ruleset **after** the workflows have run once (required checks must exist); set the `API_URL` repository variable; enable Pages; archive `shiba-delivery-api` and point its README to the new repo.
- Done by the owner, from a short checklist the builder writes in the PR: create the Neon project and copy its connection string into Render; create the Render service from the Blueprint. The builder stops at that point and resumes once the API URL exists.

## Left to the builder

- Exact visual design within the brand constraints above (spacing, typography, card layouts, empty and loading states).
- Library versions (latest stable at implementation time).
- Internal file layout inside each app, naming, and how the PGlite/Neon driver switch is wired.
- The exact Rio de Janeiro addresses and the wording of the seeded reviews.
