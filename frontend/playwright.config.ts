import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3001",
    channel: process.env.BROWSER_CHANNEL,
  },
  projects: [
    { name: "desktop", use: { viewport: {width: 1440, height: 900} } },
    { name: "phone", use: { viewport: {width: 375, height: 812} } },
  ],
  webServer: process.env.NEXUS_COMPOSE_TEST === "1" ? undefined : [
    {
      command: "python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers",
      cwd: "../backend",
      url: "http://127.0.0.1:8015/health",
    },
    { command: "npm start", url: "http://127.0.0.1:3001" },
  ],
});
