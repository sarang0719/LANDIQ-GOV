import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 120000,
  use: {
    baseURL: "http://127.0.0.1:4174",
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
    { name: "reader", testMatch: /reader.spec.ts/ },
    { name: "studio", testMatch: /studio.spec.ts/ },
    {
      name: "workspace",
      testMatch: /workspace.spec.ts/,
      grepInvert: /parcel-specific draft/,
    },
  ],
});
