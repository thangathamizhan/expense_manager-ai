
import { getMonthlySpendingData } from "../services/spendingAnalyticsService.js";
import { generateSpendingInsights } from "../services/aiService.js";
import { isRetryableError } from "../utils/aiRetry.js";

export const getSpendingInsights = async (req, res) => {
  try {
    // 1. Get logged-in user's ID from JWT middleware
    const userId = req.user.id;

    // 2. Fetch and calculate monthly spending data
    const spendingData = await getMonthlySpendingData(userId);

    // 3. Send calculated data to Gemini
    const insights = await generateSpendingInsights(spendingData);

    // 4. Return the AI-generated insights
    return res.status(200).json({
      success: true,
      message: "Spending insights generated successfully",
      data: {
        spendingData,
        insights
      }
    });

  } catch (error) {
    console.error("Spending Insights Error:", error);

    const status = isRetryableError(error) ? 503 : 500;
    return res.status(status).json({
      success: false,
      message: status === 503
        ? "AI insights are temporarily unavailable. Please try again shortly."
        : "Unable to generate spending insights."
    });
  }
};
