import { z } from "zod";
import { PAYMENT_METHODS } from "../models/expense.js";
import { CATEGORY_SUGGESTIONS, TRANSPORT_SUBCATEGORIES } from "../constants/categories.js";

// ---------- Auth ----------
export const registerSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name must be at most 60 characters")
    .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u, "Name contains invalid characters"),
  email: z
    .string({ error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Invalid email"),
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be at most 64 characters")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

// ---------- Expense ----------
// Single source of truth for field rules (matches the Mongoose schema).
const amountField = z.coerce
  .number({ error: "Amount must be a number" })
  .positive("Amount must be greater than 0");
// Any non-empty string. NOT an enum.
const categoryField = z
  .string({ error: "Category is required" })
  .trim()
  .min(1, "Category is required")
  .max(50, "Category must be at most 50 characters");
const subcategoryField = z
  .string()
  .trim()
  .max(50, "Subcategory must be at most 50 characters");
const merchantField = z.string().trim().max(100, "Merchant must be at most 100 characters");
const descriptionField = z.string().trim().max(300, "Description must be at most 300 characters");
const dateField = z.coerce.date({ error: "Invalid date" });
const paymentMethodField = z.enum(PAYMENT_METHODS, {
  error: `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`,
});
const createdByField = z.enum(["manual", "ai"]);
const aiSourceTextField = z.string().trim().max(300);

export const expenseSchema = z.object({
  amount: amountField,
  category: categoryField,
  subcategory: subcategoryField.optional().default(""),
  merchant: merchantField.default(""),
  description: descriptionField.default(""),
  date: dateField,
  paymentMethod: paymentMethodField.default("Other"),
  createdBy: createdByField.default("manual"),
  aiSourceText: aiSourceTextField.optional(),
}).superRefine((expense, ctx) => {
  if (expense.subcategory) {
    if (expense.category.toLowerCase() !== "transport") {
      ctx.addIssue({
        code: "custom",
        path: ["subcategory"],
        message: "Subcategory is only valid for the Transport category.",
      });
    } else if (!TRANSPORT_SUBCATEGORIES.some(
      (item) => item.toLowerCase() === expense.subcategory.toLowerCase()
    )) {
      ctx.addIssue({
        code: "custom",
        path: ["subcategory"],
        message: `Subcategory must be one of: ${TRANSPORT_SUBCATEGORIES.join(", ")}`,
      });
    }
  }
});

// Built WITHOUT defaults so a partial update never overwrites untouched fields.
export const expenseUpdateSchema = z
  .object({
    amount: amountField,
    category: categoryField,
    subcategory: subcategoryField,
    merchant: merchantField,
    description: descriptionField,
    date: dateField,
    paymentMethod: paymentMethodField,
    createdBy: createdByField,
    aiSourceText: aiSourceTextField,
  })
  .partial();

export const expenseQuerySchema = z
  .object({
    category: categoryField.optional(), // custom strings allowed
    from: z.coerce.date({ error: "Invalid 'from' date" }).optional(),
    to: z.coerce.date({ error: "Invalid 'to' date" }).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((q) => !(q.from && q.to) || q.from <= q.to, {
    message: "'from' date must be before 'to' date",
    path: ["from"],
  });

// ---------- AI (preserved, not used yet) ----------
export const parseTextInputSchema = z.object({
  text: z.string().trim().min(3, "Please type a few words").max(300),
});

// What we expect the LLM to return. Validate before sending to the frontend.
export const aiExpenseOutputSchema = z.object({
  amount: z.coerce.number().positive(),
  category: z.enum(CATEGORY_SUGGESTIONS).catch("Other"),
  subcategory: z.enum(TRANSPORT_SUBCATEGORIES).optional().catch("").default(""),
  merchant: z.string().trim().max(100).optional().default(""),
  description: z.string().trim().max(300).optional().default(""),
  date: z.coerce.date(),
});

export const suggestCategoryInputSchema = z.object({
  description: z.string().trim().min(2).max(300),
});