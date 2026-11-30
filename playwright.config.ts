import { defineConfig, devices } from "@playwright/test";

const API_URL = "http://localhost:8080";
const WEB_URL = "http://localhost:4173";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB_URL,
    locale: "en-US",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // In-memory PGlite, seeded on start (DATABASE_URL unset).
      command: "npm run dev -w @shiba/api",
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command:
        "npm run build -w @shiba/web && npm run preview -w @shiba/web -- --port 4173",
      url: WEB_URL,
      env: { VITE_API_URL: API_URL },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
