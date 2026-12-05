
import { smartAddExpense } from "../services/aiService.js";

import {
  understandExpenseQuestion
} from "../services/aiService.js";
import { isRetryableError } from "../utils/aiRetry.js";

export const smartAdd = async (req, res) => {
  try {
    console.log("1. Smart Add API request received");

    const { text } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide an expense description."
      });
    }

    console.log("2. Input validation successful");
    console.log("3. Calling Gemini service...");

    const expenseDetails = await smartAddExpense(text.trim());

    console.log("4. Gemini response received:", expenseDetails);

    return res.status(200).json({
      success: true,
      message: "Expense details extracted successfully",
      data: expenseDetails
    });

  } catch (error) {
    console.error("Smart Add Error:", error);

    const temporarilyUnavailable = isRetryableError(error);
    return res.status(temporarilyUnavailable ? 503 : 500).json({
      success: false,
      message: temporarilyUnavailable
        ? "The AI service is temporarily unavailable. Please try again shortly."
        : "Unable to process expense using AI."
    });
  }
};


export const testExpenseQuestion = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a question."
      });
    }

    const result = await understandExpenseQuestion(
      question.trim()
    );

    return res.status(200).json({
      success: true,
      message: "Expense question understood successfully",
      data: result
    });

  } catch (error) {
    console.error("Expense Question Error:", error);

    const status = isRetryableError(error) ? 503 : 500;
    return res.status(status).json({
      success: false,
      message: status === 503
        ? "The AI expense classifier is temporarily unavailable. Please try again shortly."
        : "Unable to understand the expense question."
    });
  }
};
