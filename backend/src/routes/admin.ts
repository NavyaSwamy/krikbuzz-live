import { Router } from "express";
import { adminController } from "../controllers/adminController.js";
import { requireAdmin } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";

export const adminRoutes = Router();
adminRoutes.use(requireAdmin);
// Admin API is read-heavy but sensitive — cap abuse.
adminRoutes.use(rateLimit({ windowMs: 10_000, max: 60 }));
adminRoutes.get("/stats", adminController.stats);
adminRoutes.get("/overview", adminController.overview);
adminRoutes.get("/chat", adminController.chat);
adminRoutes.get("/users", adminController.users);
