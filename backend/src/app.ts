import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { HttpError } from "./lib/errors.js";
import { authRoutes } from "./routes/auth.js";
import { matchRoutes } from "./routes/matches.js";
import { engagementRoutes } from "./routes/engagement.js";
import { adminRoutes } from "./routes/admin.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: "256kb" }));

  // Request logging — method, path, status, duration.
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const ms = Date.now() - start;
      if (req.path.startsWith("/api/health")) return; // skip health noise
      console.log(`[api] ${req.method} ${req.path} ${res.statusCode} ${ms}ms`);
    });
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", ok: true, service: "krikbuzz-live", time: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/matches", matchRoutes);
  app.use("/api", engagementRoutes);
  app.use("/api/admin", adminRoutes);

  app.use((_req, _res, next) => next(new HttpError(404, "Route not found")));

  // Central error handler — never leak internals.
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message, details: error.details });
      return;
    }
    if (error instanceof Error && error.name === "ZodError") {
      res.status(400).json({ error: "Validation failed", details: (error as { issues?: unknown }).issues });
      return;
    }
    console.error("[api] unhandled error:", error);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
