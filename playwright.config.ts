import { defineConfig } from "@playwright/test";

const PORT = 5179;

/** Layout, scrolling and motion, which the unit tests can't see. Runs in the Chrome already on the computer. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  timeout: 15_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: `pnpm exec vite --port ${PORT} --strictPort`,
    port: PORT,
  },
});
