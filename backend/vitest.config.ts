import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

dotenv.config({ path: new URL("./.env.test", import.meta.url).pathname });

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    hookTimeout: 40000,
    testTimeout: 30000,
    env: {
      DATABASE_URL: "postgresql://krikbuzz:krikbuzz@localhost:5432/krikbuzz_test",
      JWT_SECRET: process.env.JWT_SECRET ?? "test-secret",
      ADMIN_EMAIL: process.env.ADMIN_EMAIL ?? "admin@krikbuzz.live",
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? "Admin#Krikbuzz1",
      CLIENT_ORIGIN: "http://localhost:5173",
      GEMINI_API_KEY: "",
      GEMINI_MODEL: "gemini-2.0-flash",
      NODE_ENV: "test",
      SYNC_AI: "1",
    },
  },
});
