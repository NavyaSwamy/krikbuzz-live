import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { HttpError } from "../lib/errors.js";

export interface AuthToken {
  sub: string;
  role: "FAN" | "ADMIN";
  username: string;
}

export function signToken(user: { id: string; role: "FAN" | "ADMIN"; username: string }): string {
  return jwt.sign({ sub: user.id, role: user.role, username: user.username }, config.jwtSecret, { expiresIn: "7d" });
}

export function readToken(token: string): AuthToken {
  const payload = jwt.verify(token, config.jwtSecret);
  if (typeof payload === "string" || !payload.sub || (payload.role !== "FAN" && payload.role !== "ADMIN")) {
    throw new HttpError(401, "Session expired or invalid");
  }
  return { sub: payload.sub, role: payload.role, username: String(payload.username ?? "") };
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header) return next();
  if (!header.startsWith("Bearer ")) return next(new HttpError(401, "Authorization header is malformed"));
  try {
    const token = readToken(header.slice(7));
    req.auth = { userId: token.sub, role: token.role, username: token.username };
    next();
  } catch {
    next(new HttpError(401, "Session expired or invalid"));
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  optionalAuth(req, res, (error?: unknown) => {
    if (error) return next(error);
    if (!req.auth) return next(new HttpError(401, "Sign in to continue"));
    next();
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, (error?: unknown) => {
    if (error) return next(error);
    if (req.auth?.role !== "ADMIN") return next(new HttpError(403, "Admin access is required"));
    next();
  });
}
