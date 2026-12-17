import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    locale: "pt-PT",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `NEXT_DIST_DIR=.next-e2e npm run dev -- -p ${PORT}`,
        url: `${baseURL}/login`,
        timeout: 180_000,
        reuseExistingServer: !process.env.CI,
        env: { E2E_TEST_MODE: "1", NEXT_DIST_DIR: ".next-e2e" },
      },
});
