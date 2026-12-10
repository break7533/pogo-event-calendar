import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so the React Router plugin does not run under Vitest.
export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts", "tests/**/*.test.ts"],
    setupFiles: ["./vitest.setup.ts"],
    // An odd machine zone (UTC+13:45, southern DST) makes any accidental use of it fail loudly.
    env: { TZ: "Pacific/Chatham" },
  },
});
