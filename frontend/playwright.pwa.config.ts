import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
const url = "http://127.0.0.1:5185";
export default defineConfig({
  ...base,
  testDir: "./tests/pwa",
  use: { ...base.use, baseURL: url },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 5185 --strictPort",
    url,
  },
});
