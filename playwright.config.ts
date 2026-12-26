import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:4187",
    channel: process.env.PW_CHANNEL || "chrome",
    launchOptions: {
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  webServer: {
    command: "npm run build && npm run preview -- --port 4187 --strictPort",
    url: "http://127.0.0.1:4187",
    timeout: 120000,
    reuseExistingServer: false,
  },
});
