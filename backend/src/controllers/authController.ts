import type { Request, Response } from "express";
import { asyncRoute } from "../lib/asyncRoute.js";
import { login, loginSchema, me, signup, signupSchema, updateProfile } from "../services/authService.js";
import { HttpError } from "../lib/errors.js";
import { z } from "zod";

export const authController = {
  signup: asyncRoute(async (req: Request, res: Response) => {
    const input = signupSchema.parse(req.body);
    res.status(201).json(await signup(input));
  }),

  login: asyncRoute(async (req: Request, res: Response) => {
    const input = loginSchema.parse(req.body);
    res.json(await login(input));
  }),

  me: asyncRoute(async (req: Request, res: Response) => {
    if (!req.auth) throw new HttpError(401, "Sign in to continue");
    res.json(await me(req.auth.userId));
  }),

  updateProfile: asyncRoute(async (req: Request, res: Response) => {
    if (!req.auth) throw new HttpError(401, "Sign in to continue");
    const schema = z.object({
      displayName: z.string().trim().min(1).max(40).optional(),
      favoriteTeam: z.string().max(8).nullable().optional(),
    });
    res.json(await updateProfile(req.auth.userId, schema.parse(req.body)));
  }),
};
