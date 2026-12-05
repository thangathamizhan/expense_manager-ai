import mongoose from "mongoose";
import { DEFAULT_CATEGORY}  from "../constants/categories.js";

export const SMART_ADD_PAYMENT_METHODS = [
  "Cash",
  "UPI",
  "Credit Card",
  "Debit Card",
  "Net Banking",
];

export const PAYMENT_METHODS = [
  ...SMART_ADD_PAYMENT_METHODS,
  "Card",
  "NetBanking",
  "Other",
];

const expenseSchema = new mongoose.Schema(
  {
    // Optional for now. After JWT: set from req.user.id and make required.
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },
    amount: { type: Number, required: true, min: [0.01, "Amount must be greater than 0"] },
    // Free-text category (NO enum) so users can enter e.g. "Bike Service"
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: [50, "Category must be at most 50 characters"],
      default: DEFAULT_CATEGORY,
    },
    subcategory: {
      type: String,
      trim: true,
      maxlength: [50, "Subcategory must be at most 50 characters"],
      default: "",
    },
    merchant: { type: String, trim: true, maxlength: 100, default: "" },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    date: { type: Date, required: true, default: Date.now },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: "Other" },

    // AI tracking (preserved for the AI phase)
    createdBy: { type: String, enum: ["manual", "ai"], default: "manual" },
    aiSourceText: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ userId: 1, category: 1 });
expenseSchema.index({ merchant: "text", description: "text" });

export default mongoose.model("Expense", expenseSchema);