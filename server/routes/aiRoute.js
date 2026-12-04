import { Router } from "express";
import { smartAdd } from "../contollers/aiController.js";
import { authenticateToken } from "../middleware/auth.js";
import { aiRateLimiter } from "../middleware/aiRateLimiter.js";
import { getSpendingInsights } from "../contollers/insightsController.js";
import { askExpenseQuestion } from "../contollers/expenseAssistantController.js";

import { testExpenseQuestion } from "../contollers/aiController.js";
const router = Router();

// All AI routes require login
router.use(authenticateToken);
router.use(aiRateLimiter);

// Smart Add API
router.post("/smart-add", smartAdd);
router.get("/spending-insights", getSpendingInsights);
// Temporary: Test AI expense question understanding
router.post("/test-expense-question", testExpenseQuestion);
// Feature 3: Ask Your Expenses
router.post("/ask-expenses", askExpenseQuestion);

export default router;
