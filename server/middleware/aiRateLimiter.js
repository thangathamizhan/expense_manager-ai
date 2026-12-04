
import { rateLimit } from "express-rate-limit";

export const aiRateLimiter = rateLimit({
  windowMs: 2 * 60 * 1000, // 2 minutes
  limit: 20, // Maximum 20 requests

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many AI requests. Please try again after 2 minutes."
  }
});
