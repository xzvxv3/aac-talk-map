import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: "http://127.0.0.1:5184" },
  testDir: "./tests/maps",
  webServer: {
    env: { VITE_KAKAO_MAP_KEY: "playwright-fixture" },
    command: "npm run dev -- --host 127.0.0.1 --port 5184 --strictPort",
    url: "http://127.0.0.1:5184",
  },
});
