
import mongoose from "mongoose";
import Expense from "../models/expense.js";

// Calculate the date range based on the requested period
const getDateRange = (period) => {
  const now = new Date();

  const today = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  ));

  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  const startOfWeek = new Date(today);
  const day = startOfWeek.getUTCDay();
  const daysFromMonday = (day + 6) % 7;
  startOfWeek.setUTCDate(
    startOfWeek.getUTCDate() - daysFromMonday
  );

  const startOfMonth = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    1
  ));

  const startOfPreviousMonth = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth() - 1,
    1
  ));

  const startOfYear = new Date(Date.UTC(
    now.getUTCFullYear(),
    0,
    1
  ));

  switch (period) {
    case "today":
      return { $gte: today, $lt: tomorrow };

    case "this_week":
      return { $gte: startOfWeek, $lt: tomorrow };

    case "this_month":
      return {
        $gte: startOfMonth,
        $lt: new Date(Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() + 1,
          1
        ))
      };

    case "previous_month":
      return {
        $gte: startOfPreviousMonth,
        $lt: startOfMonth
      };

    case "this_year":
      return {
        $gte: startOfYear,
        $lt: new Date(Date.UTC(
          now.getUTCFullYear() + 1,
          0,
          1
        ))
      };

    case "all_time":
    default:
      return null;
  }
};

// Fetch and calculate expense information
export const getExpenseAnswerData = async (userId, filters) => {
  const match = {
    userId: new mongoose.Types.ObjectId(userId)
  };

  // Apply category filter unless all categories are requested
  if (filters.category && filters.intent !== "category_breakdown") {
    const escapedCategory = filters.category.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    match.category = {
      $regex: `^${escapedCategory}$`,
      $options: "i"
    };
  }

  // Apply merchant filter
  if (filters.merchant) {
    const escapedMerchant = filters.merchant.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    match.merchant = {
      $regex: `^${escapedMerchant}$`,
      $options: "i"
    };
  }

  // Apply date filter
  const dateRange = getDateRange(filters.period);

  if (dateRange) {
    match.date = dateRange;
  }

  // Calculate category-wise spending
  if (filters.intent === "category_breakdown") {
    const [summaryResult, categoryResults] = await Promise.all([
      Expense.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        }
      ]),

      Expense.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $cond: [
                {
                  $eq: [
                    { $ifNull: ["$category", ""] },
                    ""
                  ]
                },
                "Uncategorized",
                "$category"
              ]
            },
            total: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { total: -1 } },
        {
          $project: {
            _id: 0,
            category: "$_id",
            total: 1,
            count: 1
          }
        }
      ])
    ]);

    const total = summaryResult[0]?.total || 0;
    const count = summaryResult[0]?.count || 0;

    return {
      total,
      count,
      categories: categoryResults,
      highestCategory: categoryResults.length > 0
        ? categoryResults[0]
        : null
    };
  }

  // Calculate total spending and transaction count
  if (
    filters.intent === "total_spending" ||
    filters.intent === "category_spending" ||
    filters.intent === "merchant_spending"
  ) {
    const [result] = await Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      }
    ]);

    return {
      total: result?.total || 0,
      count: result?.count || 0,
      category: filters.category || null,
      merchant: filters.merchant || null,
      period: filters.period
    };
  }

  // Count matching expenses
  if (filters.intent === "expense_count") {
    const count = await Expense.countDocuments(match);

    return {
      count,
      period: filters.period
    };
  }

  // Find top five merchants
  if (filters.intent === "top_merchants") {
    return await Expense.aggregate([
      { $match: match },
      {
        $match: {
          merchant: { $nin: ["", null] }
        }
      },
      {
        $group: {
          _id: "$merchant",
          total: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 5 }
    ]);
  }

  // Return matching expense records
  if (filters.intent === "expense_list") {
    return await Expense.find(match)
      .select("amount category merchant description date paymentMethod")
      .sort({ date: -1 })
      .limit(20)
      .lean();
  }

  return {
    message: "Unsupported expense question."
  };
};
