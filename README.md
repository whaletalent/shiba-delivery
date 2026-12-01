# Shiba Delivery

A food delivery demo: pick a city, order from a restaurant, follow the order live, and run the restaurant's side from a kitchen panel.

[![CI](https://github.com/whaletalent/shiba-delivery/actions/workflows/ci.yml/badge.svg)](https://github.com/whaletalent/shiba-delivery/actions/workflows/ci.yml)
[![E2E](https://github.com/whaletalent/shiba-delivery/actions/workflows/e2e.yml/badge.svg)](https://github.com/whaletalent/shiba-delivery/actions/workflows/e2e.yml)
[![Deploy](https://github.com/whaletalent/shiba-delivery/actions/workflows/deploy.yml/badge.svg)](https://github.com/whaletalent/shiba-delivery/actions/workflows/deploy.yml)

**▶ Live demo: https://whaletalent.github.io/shiba-delivery/**

> The API runs on Render's free tier: it sleeps after about 15 minutes without traffic, and the first request can take up to a minute. The app shows a "waking up" banner while it starts.

![Shiba Delivery's landing page: a wine-red hero with the word SHIBA, an illustrated shiba inu in a red circle and illustrated dishes around it](docs/screenshots/landing.webp)

## What it is

Shiba Delivery started in 2019 as a Rails API with a small client. It was rebuilt in 2026 from scratch as a TypeScript monorepo: a typed Hono API, a React 19 single-page app and a shared package of Zod schemas. There are no accounts. Customers order with a name and phone number, and the restaurant panel is open to everyone, which makes the whole loop easy to try alone: place an order in one tab, move it along in another and watch the first one update.

## Features

| Area                 | What it does                                                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Customer flow**    | Choose a city and address (São Paulo starts with a sample address), browse restaurants (search, cuisine filter, closed restaurants flagged), add dishes with a comment, check out. |
| **Cart**             | A cart that belongs to one restaurant, kept in the browser, with subtotal, delivery fee and total.                                                                                 |
| **Order status**     | A public link per order with a Received, Preparing, Out for delivery, Delivered timeline that refreshes on its own. "My orders" lists yours.                                       |
| **Restaurant panel** | A board of four columns per restaurant; move an order forward one step at a time. Conflicting moves are rejected and the board catches up.                                         |
| **Reviews**          | Once an order is delivered the customer can rate it (1 to 5 stars) and comment; reviews show on the restaurant page.                                                               |
| **EN / PT**          | English and Brazilian Portuguese; follows the browser language and has a switch in the header.                                                                                     |

|                                                                                                                                         |                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![The restaurant list for São Paulo: search, cuisine chips and photo cards with Open or Closed tags](docs/screenshots/restaurants.webp) | ![A restaurant page with the cart sheet open](docs/screenshots/restaurant-cart.webp)               |
| ![The order timeline at the Preparing step](docs/screenshots/order-status.webp)                                                         | ![The restaurant panel with orders in Preparing and Out for delivery](docs/screenshots/panel.webp) |
| ![The restaurant list on a phone](docs/screenshots/restaurants-mobile.webp)                                                             |                                                                                                    |

## How it works

**Monorepo** (npm workspaces):

```
apps/api/         Hono + Drizzle API (@shiba/api)
apps/web/         Vite + React 19 single-page app (@shiba/web)
packages/shared/  Zod schemas, order status rules, city keys (@shiba/shared)
e2e/              Playwright end-to-end tests
```

- **Typed API client.** The API exports its `AppType`; the web app builds a Hono RPC client (`hc`) from it, so routes, params and responses are type-checked end to end. Request bodies are Zod schemas from `@shiba/shared`, used by the API to validate and by the web app for forms; response types are inferred from the Hono app, so the web app never redeclares them.
- **URL as state.** TanStack Router keeps filters such as the search text and cuisine in typed search params, so a filtered list is a shareable link. The route tree is generated and committed.
- **Server state.** TanStack Query holds API data through a set of query factories. The order page polls until the order is delivered, and the panel polls every 5 seconds, pausing while a move is in flight.
- **Client state.** Zustand stores, persisted to `localStorage`: the address, the cart and the list of your orders.
- **Forms** use TanStack Form with the shared Zod schemas; UI is Tailwind 4 with shadcn/ui components; text goes through i18next, with a test that keeps the English and Portuguese files in sync.
- **Look and motion.** The design tokens (palette, Dela Gothic One and Zen Kaku Gothic New, spacing, easing) live as CSS variables and Tailwind theme entries in `apps/web/src/index.css`. The landing's shiba is built from stacked image layers whose ears, tongue and eyes follow the pointer; the crossing text ribbons are a dependency-free port of React Bits' TextLoop. Motion uses only transforms and opacity and stops under `prefers-reduced-motion`.

**Data and hosting**

- The web app is a static build on **GitHub Pages**. The API is a Docker image on **Render** (free tier) backed by a **Neon** Postgres database. Locally, the API runs on **PGlite** (Postgres compiled to WebAssembly), so no database needs installing.
- On start the API runs the Drizzle migrations and seeds nine restaurants across two cities (São Paulo and Rio de Janeiro).
- **Demo hygiene.** Orders are deleted after 48 hours, write endpoints are rate limited per client, customers appear on reviews and the panel by first name only, and the delivery address is never exposed on the public order link. The footer reminds visitors not to enter real personal data.

## Tech stack

| Layer    | Tools                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite, TanStack Router / Query / Form, Zustand, Tailwind CSS 4, shadcn/ui, i18next       |
| Backend  | Hono, Drizzle ORM, Zod, PGlite (local) / Neon Postgres (production)                               |
| Shared   | `@shiba/shared`: Zod schemas and status rules, consumed as TypeScript source                      |
| Hosting  | GitHub Pages (web), Render with Docker (API), Neon (database)                                     |
| Tooling  | TypeScript (strict), ESLint, Prettier, Vitest, Testing Library, Playwright, sharp, GitHub Actions |

## Running locally

Requires Node 24 (`nvm use`). No database or environment variables are needed.

```bash
nvm use
npm ci
npm run dev
```

The web app is at <http://localhost:5173> and the API at <http://localhost:8080>. The API keeps data in memory and seeds itself on every start. To keep data between restarts, set `PGLITE_DIR` to a folder; to use Postgres, set `DATABASE_URL`.

## Environment variables

None are needed locally. The defaults below are what `npm run dev` uses.

**API** (`apps/api`, read in `src/env.ts` and `src/db/client.ts`)

| Variable       | Default                                       | Purpose                                                                                  |
| -------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `DATABASE_URL` | unset (PGlite)                                | Postgres connection string (Neon in production). When unset the API uses PGlite.         |
| `PGLITE_DIR`   | unset (in memory)                             | Folder where PGlite keeps its data between restarts. Ignored when `DATABASE_URL` is set. |
| `PORT`         | `8080`                                        | HTTP port.                                                                               |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:4173` | Comma-separated list of web origins allowed to call the API.                             |

**Web** (`apps/web`, read at build time)

| Variable       | Default                 | Purpose                                                                                                                 |
| -------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8080` | Base URL of the API. The Pages deploy sets it from the `API_URL` repository variable and fails if that is not set.      |
| `BASE_PATH`    | `/`                     | Path the site is served from (`/<repo>` on the default github.io URL). The Pages deploy sets it from `configure-pages`. |

## Scripts

| Script                 | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Start the API and the web app                   |
| `npm run build`        | Build every workspace                           |
| `npm run build:api`    | Build only the API (used by the Docker image)   |
| `npm run lint`         | ESLint                                          |
| `npm run format`       | Format with Prettier                            |
| `npm run format:check` | Check formatting (CI)                           |
| `npm run typecheck`    | TypeScript in every workspace and the e2e tests |
| `npm test`             | Unit and component tests of every workspace     |
| `npm run test:e2e`     | Playwright end-to-end tests                     |

`npx tsx scripts/screenshots.ts` regenerates `docs/screenshots/` from the local app.

## Testing

- **Unit and component tests (Vitest).** The API tests run against an in-memory PGlite database and cover routes, status rules, privacy of responses, rate limiting and cleanup. The web tests (Testing Library) cover the stores, formatting, the API client, each screen and the English/Portuguese dictionary parity.
- **End to end (Playwright, `e2e/`).** Starts the API and a production build of the web app, then plays the full story in Chromium: order, move it through the panel, review it, and check that closed restaurants can't be ordered from. First time only: `npx playwright install chromium`.

## CI and deploy

`ci.yml` runs lint, format check, type-check, tests and build on every push; `e2e.yml` runs the browser tests; `deploy.yml` publishes the web app to GitHub Pages from `main`, pointing it at the API through the `API_URL` repository variable. `render.yaml` is the Render Blueprint for the API; set its `DATABASE_URL` to a Neon connection string.

## License

[MIT](LICENSE)
