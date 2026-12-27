import { defineConfig } from "@playwright/test";

const puerto = 4321;
const baseURL = `http://127.0.0.1:${puerto}`;

export default defineConfig({
  testDir: "./tests/e2e",
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  use: { baseURL },
  webServer: {
    command: `npm run preview -- --ignore-lock --host 127.0.0.1 --port ${puerto}`,
    url: baseURL,
  },
});
