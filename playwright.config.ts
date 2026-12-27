import { defineConfig } from "@playwright/test";

const PORT = 5179;
/** Node's own, as far as this file needs it. */
declare const process: { env: Record<string, string | undefined> };
/** Set MARGIN_URL (ending in /) to test a site that is already up, such as the one online. */
const SITE = process.env.MARGIN_URL;

/** Layout, scrolling and motion, which the unit tests can't see. Runs in the Chrome already on the computer. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  timeout: 30_000,
  use: {
    baseURL: SITE ?? `http://localhost:${PORT}/`,
    channel: "chrome",
    actionTimeout: 5_000,
    viewport: { width: 1440, height: 900 },
  },
  webServer: SITE
    ? undefined
    : { command: `pnpm exec vite --port ${PORT} --strictPort`, port: PORT },
});
