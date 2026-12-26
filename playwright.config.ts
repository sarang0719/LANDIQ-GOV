import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 120000,
  use: {
    baseURL: "http://127.0.0.1:4180",
    channel: process.env.PW_CHANNEL || "chrome",
    launchOptions: {
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  projects: [
    { name: "sign-in", testMatch: /session\.setup\.ts/ },
    {
      name: "workspace",
      testMatch: /workspace\.spec\.ts/,
      dependencies: ["sign-in"],
      use: { storageState: ".local/citizen-session.json" },
    },
    { name: "access", testMatch: /access\.spec\.ts/ },
  ],
});
