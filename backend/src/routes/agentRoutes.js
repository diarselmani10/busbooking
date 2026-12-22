import express from "express";
import { protect } from "../middlewares/auth.js";
import { agentLimiter, agentDailyLimiter } from "../middlewares/rateLimit.js";
import { handleAgentChat } from "../controllers/agentController.js";

const router = express.Router();

router.post("/chat", protect, agentLimiter, agentDailyLimiter, handleAgentChat);

export default router;
