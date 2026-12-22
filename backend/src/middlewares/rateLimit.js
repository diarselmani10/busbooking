import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const limiter = (options, message) =>
  rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
    ...options,
  });

const MINUTE = 60 * 1000;
const ip = (req) => ipKeyGenerator(req.ip ?? "unknown");
const byUser = (req) => `user:${req.user.id}`;

// Password guessing. Keyed by account as well as address, so one person's
// mistakes never lock out everybody behind the same proxy or network.
// Successful logins don't count.
export const loginLimiter = limiter(
  {
    windowMs: 15 * MINUTE,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const email = req.body?.email;
      const account =
        typeof email === "string" ? email.trim().toLowerCase().slice(0, 254) : "";
      return `${ip(req)}|${account}`;
    },
  },
  "Too many login attempts. Please try again in a few minutes.",
);

// Guessing one password against many accounts. Deliberately loose because
// many real users can share one address.
export const loginAddressLimiter = limiter(
  { windowMs: 15 * MINUTE, limit: 100, skipSuccessfulRequests: true, keyGenerator: ip },
  "Too many login attempts. Please try again in a few minutes.",
);

export const registerLimiter = limiter(
  { windowMs: 60 * MINUTE, limit: 30, keyGenerator: ip },
  "Too many sign-ups from this network. Please try again later.",
);

// The assistant calls a paid model: cap bursts and the daily total per user.
// These must run after `protect`, which sets req.user.
export const agentLimiter = limiter(
  { windowMs: MINUTE, limit: 12, keyGenerator: byUser },
  "Too many messages. Please wait a moment and try again.",
);

export const agentDailyLimiter = limiter(
  { windowMs: 24 * 60 * MINUTE, limit: 200, keyGenerator: byUser },
  "You've reached today's message limit for the assistant.",
);

export const bookingLimiter = limiter(
  { windowMs: 10 * MINUTE, limit: 20, keyGenerator: byUser },
  "Too many booking attempts. Please try again in a few minutes.",
);
