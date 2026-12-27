import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Files are linked relative to the page, so the built site works from any folder
  base: "./",
  plugins: [react()],
  server: {
    port: 5178,
  },
});
