import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Read stylesheets as they are: styles.test.ts checks what they say
    css: true,
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
