
import {
  understandExpenseQuestion,
  generateExpenseAnswer,
  generateGeneralFinanceAnswer,
} from "../services/aiService.js";

import {
  getExpenseAnswerData
} from "../services/expenseQuestionService.js";
import { isRetryableError } from "../utils/aiRetry.js";

const unrelatedResponses = [
  "Haha! 😄 I'm your personal finance buddy, not a news reporter! I can help track expenses, understand spending, and save money. Shall we get back to your finances? 💰",
  "😂 I'd love to help, but my superpower is making sense of expenses—not every topic under the sun! Ask me about spending, categories, or merchants. 💸",
  "🌤️ That one's outside my finance toolkit! I'm here to keep your expenses organized and your money insights clear. What would you like to explore? 😊",
];
let lastUnrelatedResponseIndex = -1;

const getUnrelatedResponse = () => {
  const choices = unrelatedResponses
    .map((_, index) => index)
    .filter((index) => index !== lastUnrelatedResponseIndex);
  const index = choices[Math.floor(Math.random() * choices.length)];
  lastUnrelatedResponseIndex = index;
  return unrelatedResponses[index];
};

export const askExpenseQuestion = async (req, res) => {
  try {
    const { question } = req.body;

    // Validate user question
    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid expense question."
      });
    }

    // Step 1: Understand the user's question using Gemini
    const filters = await understandExpenseQuestion(
      question.trim()
    );

    if (
      filters?.classification === "general_finance" ||
      (!filters?.classification && filters?.intent === "general_finance")
    ) {
      const answer = await generateGeneralFinanceAnswer(question.trim());
      return res.status(200).json({
        success: true,
        message: "Personal-finance guidance generated successfully.",
        data: {
          question: question.trim(),
          filters,
          result: null,
          aiInsights: {
            answer,
            observation: null,
            suggestion: null,
          },
        },
      });
    }

    // Handle unrelated questions without querying expense data.
    if (
      filters?.classification === "unsupported" ||
      (!filters?.classification && filters?.intent === "unsupported")
    ) {
      return res.status(200).json({
        success: true,
        message: "Let's bring the conversation back to your expenses.",
        data: {
          question: question.trim(),
          filters,
          result: null,
          aiInsights: {
            answer: getUnrelatedResponse(),
            observation: null,
            suggestion: null,
          },
        },
      });
    }

    // Step 3: Validate the filters returned by Gemini
    const normalizedQuestion = question.trim().toLowerCase();
    const asksLatest = /\b(last|latest|most recent|previously)\b/.test(normalizedQuestion);
    const asksPetrol = /\b(petrol|fuel|gasoline|diesel|gas station)\b/.test(normalizedQuestion);

    if (asksPetrol) {
      filters.category = "Transport";
      filters.subcategory = "Petrol";
      if (["petrol", "fuel", "gasoline", "diesel", "gas"].includes(
        String(filters.merchant || "").trim().toLowerCase()
      )) {
        filters.merchant = null;
      }
    }
    if (asksLatest) {
      filters.intent = "latest_transaction";
    }

    const allowedIntents = [
      "total_spending",
      "category_spending",
      "category_breakdown",
      "merchant_spending",
      "top_merchants",
      "expense_count",
      "expense_list",
      "latest_transaction"
    ];

    const allowedPeriods = [
      "today",
      "this_week",
      "this_month",
      "previous_month",
      "this_year",
      "all_time"
    ];

    if (
      !filters ||
      (filters.classification && filters.classification !== "expense_data") ||
      !allowedIntents.includes(filters.intent) ||
      !allowedPeriods.includes(filters.period)
    ) {
      return res.status(400).json({
        success: false,
        message: "Unable to understand the expense question."
      });
    }

    // Step 4: Fetch matching data from MongoDB
    const result = await getExpenseAnswerData(
      req.user.id,
      filters
    );

    if (filters.intent === "latest_transaction") {
      const transaction = result.transaction;
      const aiInsights = transaction
        ? {
            answer: `Your latest matching expense was ₹${transaction.amount} at ${transaction.merchant || "an unspecified merchant"} on ${new Date(transaction.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}.`,
            observation: `Category: ${transaction.category}${transaction.subcategory ? ` / ${transaction.subcategory}` : ""}.`,
            suggestion: "Review this transaction or use it as a reference for your recent fuel spending."
          }
        : {
            answer: "No matching expense records were found.",
            observation: "The backend found no transaction matching the petrol/fuel filters.",
            suggestion: "Check your transaction details or add the expense if it is missing."
          };

      return res.status(200).json({
        success: true,
        message: "Latest expense found successfully",
        data: {
          question: question.trim(),
          filters,
          result,
          aiInsights
        }
      });
    }

    // Step 5: Generate a natural-language answer using Gemini
    const aiResponse = await generateExpenseAnswer(
      question.trim(),
      filters,
      result
    );

    // Step 6: Return the complete AI response
    return res.status(200).json({
      success: true,
      message: "Expense question answered successfully",
      data: {
        question: question.trim(),
        filters,
        result,
        aiInsights: {
          answer: aiResponse.answer,
          observation: aiResponse.observation,
          suggestion: aiResponse.suggestion
        }
      }
    });

  } catch (error) {
    console.error("Expense Assistant Error:", error);

    const status = isRetryableError(error) ? 503 : 500;
    return res.status(status).json({
      success: false,
      message: status === 503
        ? "The AI expense assistant is temporarily unavailable. Please try again shortly."
        : "Unable to process your expense question."
    });
  }
};
