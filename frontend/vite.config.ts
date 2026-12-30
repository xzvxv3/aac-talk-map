import { defineConfig } from "vite";

// Local API stays on loopback. No database settings enter the client bundle.
export default defineConfig({
  server: {
    proxy: { "/api/v1/catalog": "http://127.0.0.1:8080" },
  },
});
