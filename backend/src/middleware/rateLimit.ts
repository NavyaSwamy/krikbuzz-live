import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/errors.js";

/**
 * Simple in-memory sliding-window rate limiter.
 * Suitable for a single-instance deployment; swap for Redis in multi-instance.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(opts: { windowMs: number; max: number; key?: (req: Request) => string }) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = (opts.key ?? ((r) => r.ip ?? "unknown"))(req);
    const now = Date.now();
    const cutoff = now - opts.windowMs;
    const hits = (buckets.get(key) ?? []).filter((t) => t > cutoff);
    if (hits.length >= opts.max) {
      return next(new HttpError(429, "Too many requests — please slow down."));
    }
    hits.push(now);
    buckets.set(key, hits);
    next();
  };
}
