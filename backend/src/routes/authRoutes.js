import express from "express";
import {
  register,
  login,
  refreshToken,
  logout,
} from "../controllers/authController.js";
import {
  googleRedirect,
  googleCallback,
} from "../controllers/oauthController.js";
import {
  loginLimiter,
  loginAddressLimiter,
  registerLimiter,
} from "../middlewares/rateLimit.js";

const router = express.Router();
router.get("/google", googleRedirect);
router.get("/google/callback", googleCallback);
router.post("/register", registerLimiter, register);
router.post("/login", loginAddressLimiter, loginLimiter, login);
// Not rate limited: refresh tokens are 512-bit random values that can't be
// guessed, and a shared limit here would log real users out.
router.post("/refresh", refreshToken);
router.post("/logout", logout);

export default router;
