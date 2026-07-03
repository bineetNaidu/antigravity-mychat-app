import { rateLimit } from "express-rate-limit";
import { AuthRequest } from "./auth";

// Auth Limiter: 10 requests per minute per IP
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => {
    const rawIp = req.ip || req.headers["x-forwarded-for"];
    return Array.isArray(rawIp) ? rawIp[0] : (rawIp || "ip-fallback");
  },
  message: { error: "Too many attempts. Please try again in a minute." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Messages Limiter: 30 requests per minute per user/IP
export const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => {
    const authReq = req as AuthRequest;
    if (authReq.userId) return authReq.userId;
    const rawIp = req.ip || req.headers["x-forwarded-for"];
    return Array.isArray(rawIp) ? rawIp[0] : (rawIp || "generic");
  },
  message: { error: "Please slow down. You are sending messages too fast." },
  standardHeaders: true,
  legacyHeaders: false,
});
