// Browser tests against the prerendered build (`npm run build` first). Run: npm run test:e2e
import { defineConfig, devices } from "@playwright/test";

// 127.0.0.1, not localhost: `vite preview` may bind IPv6 only, while the readiness check uses IPv4.
const BASE_URL = "http://127.0.0.1:4173/pogo-event-calendar/";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
  },
});
