import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:8788";

export default defineConfig({
  testDir: "./tests/infra",
  outputDir: "test-results/infra",
  use: { baseURL },
  webServer: {
    command: "wrangler dev --local --port 8788 --live-reload=false",
    env: { WRANGLER_SEND_METRICS: "false" },
    url: baseURL,
  },
});
