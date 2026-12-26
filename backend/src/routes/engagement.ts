import { Router } from "express";
import { engagementController } from "../controllers/engagementController.js";
import { requireAuth } from "../middleware/auth.js";

export const engagementRoutes = Router();
engagementRoutes.post("/predictions", requireAuth, engagementController.predict);
engagementRoutes.get("/predictions/me", requireAuth, engagementController.myPredictions);
engagementRoutes.get("/matches/:id/predictions", engagementController.matchPredictions);
engagementRoutes.get("/leaderboard", engagementController.leaderboard);
engagementRoutes.post("/chat", requireAuth, engagementController.sendChat);
engagementRoutes.get("/matches/:id/ai-commentary", engagementController.aiCommentary);
