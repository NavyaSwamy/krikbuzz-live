import { Router } from "express";
import { matchController } from "../controllers/matchController.js";
import { engagementController } from "../controllers/engagementController.js";
import { requireAdmin, requireAuth, optionalAuth } from "../middleware/auth.js";

export const matchRoutes = Router();
matchRoutes.get("/", matchController.list);
matchRoutes.get("/teams", matchController.teams);
matchRoutes.get("/slug/:slug", matchController.bySlug);
matchRoutes.get("/:id", matchController.byId);
matchRoutes.get("/slug/:slug/balls", matchController.balls);
matchRoutes.get("/slug/:slug/commentary", matchController.commentary);

// Contract endpoints (competition API shape)
matchRoutes.get("/:id/balls", matchController.ballsById);
matchRoutes.post("/:id/simulate", requireAdmin, matchController.simulate);
matchRoutes.post("/:id/predictions", requireAuth, engagementController.predictForMatch);
matchRoutes.get("/:id/leaderboard", engagementController.matchLeaderboard);
matchRoutes.post("/:id/chat", requireAuth, engagementController.sendChatForMatch);
matchRoutes.get("/:id/chat", optionalAuth, engagementController.chat);
matchRoutes.post("/:id/ask", optionalAuth, engagementController.ask);

// Admin-only match operations
matchRoutes.post("/", requireAdmin, matchController.create);
matchRoutes.post("/:id/step", requireAdmin, matchController.step);
matchRoutes.post("/:id/simulator/start", requireAdmin, matchController.simulatorStart);
matchRoutes.post("/:id/simulator/stop", requireAdmin, matchController.simulatorStop);
matchRoutes.post("/:id/simulator/speed", requireAdmin, matchController.simulatorSpeed);
