
import {
  understandExpenseQuestion,
  generateExpenseAnswer
} from "../services/aiService.js";

import {
  getExpenseAnswerData
} from "../services/expenseQuestionService.js";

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

    // Step 2: Reject unsupported questions
    if (filters.intent === "unsupported") {
      return res.status(400).json({
        success: false,
        message: "I can only answer questions related to your expenses."
      });
    }

    // Step 3: Validate the filters returned by Gemini
    const allowedIntents = [
      "total_spending",
      "category_spending",
      "category_breakdown",
      "merchant_spending",
      "top_merchants",
      "expense_count",
      "expense_list"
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

    return res.status(500).json({
      success: false,
      message: "Unable to process your expense question."
    });
  }
};
