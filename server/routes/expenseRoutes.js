import { Router } from "express";
import { validate, validateExpenseDate, validateObjectId } from "../middleware/validate.js";
import {
  expenseSchema,
  expenseUpdateSchema,
  expenseQuerySchema,
} from "../validators/schema.js";
import {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getSummary,
  getPaymentMethods,
} from "../contollers/expenseController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.use(authenticateToken);

// LATER: router.use(auth)  <- add JWT middleware here

router.get("/summary", getSummary); // keep this before "/:id"
router.get("/payment-methods", getPaymentMethods);
router.get("/", validate(expenseQuerySchema, "query"), getExpenses);
router.post("/", validate(expenseSchema), validateExpenseDate, createExpense);
router.get("/:id", validateObjectId, getExpenseById);
router.put("/:id", validateObjectId, validate(expenseUpdateSchema), validateExpenseDate, updateExpense);
router.delete("/:id", validateObjectId, deleteExpense);

export default router;