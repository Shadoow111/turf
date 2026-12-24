import { defineConfig, devices } from "@playwright/test";

const chrome = process.env.CI ? {} : { launchOptions: { executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] } };
export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  use: { baseURL: "http://localhost:4179/turf/", timezoneId: "Europe/Paris", locale: "fr-FR", ...chrome },
  webServer: { command: "npx vite preview --port 4179 --strictPort", url: "http://localhost:4179/turf/", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "telephone", use: { ...devices["Pixel 7"] } },
    { name: "ordinateur", use: { viewport: { width: 1280, height: 850 } } },
  ],
});
