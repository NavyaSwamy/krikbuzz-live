import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  geminiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
  adminEmail: process.env.ADMIN_EMAIL ?? "admin@krikbuzz.live",
  adminPassword: process.env.ADMIN_PASSWORD ?? "Admin#Krikbuzz1",
  syncAi: process.env.SYNC_AI === "1",
  nodeEnv: process.env.NODE_ENV ?? "development",
};
