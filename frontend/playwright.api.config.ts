import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testDir: "./tests/integration",
  webServer: {
    command: "npm run dev:api -- --host 127.0.0.1 --port 5183 --strictPort",
    url: "http://127.0.0.1:5183",
  },
});
