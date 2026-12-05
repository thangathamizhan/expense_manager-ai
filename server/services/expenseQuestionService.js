
import mongoose from "mongoose";
import Expense from "../models/expense.js";

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const FUEL_KEYWORDS = ["petrol", "fuel", "gasoline", "diesel", "gas station"];

export const isFuelCategory = (filters) => {
  const category = String(filters.category || "").trim().toLowerCase();
  const subcategory = String(filters.subcategory || "").trim().toLowerCase();
  return (
    subcategory === "petrol" ||
    ["petrol", "fuel", "gasoline"].includes(category)
  );
};

const exactRegex = (value) => ({
  $regex: `^${escapeRegex(value)}$`,
  $options: "i"
});

export const buildFilterMatch = (filters) => {
  const match = {};

  if (filters.merchant) {
    match.merchant = exactRegex(filters.merchant);
  }

  if (isFuelCategory(filters)) {
    const fuelDescriptions = FUEL_KEYWORDS.map(
      (keyword) => ({
        description: {
          $regex: escapeRegex(keyword),
          $options: "i"
        }
      })
    );
    match.$and = [
      {
        $or: [
          {
            category: exactRegex("Transport"),
            subcategory: exactRegex("Petrol")
          },
          { category: exactRegex("Petrol") },
          ...fuelDescriptions
        ]
      }
    ];
  } else if (filters.subcategory) {
    match.$and = [
      {
        $or: [
          {
            category: exactRegex("Transport"),
            subcategory: exactRegex(filters.subcategory)
          },
          { category: exactRegex(filters.subcategory) }
        ]
      }
    ];
  } else if (
    filters.category &&
    filters.intent !== "category_breakdown"
  ) {
    const categoryLower = filters.category.trim().toLowerCase();
    if (categoryLower === "transport") {
      match.category = {
        $regex: "^(Transport|Taxi|Cab|Taxi / Cab|Public Transport|Vehicle Maintenance|Other Transport)$",
        $options: "i"
      };
    } else {
      match.category = exactRegex(filters.category);
    }
  }

  return match;
};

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
  Object.assign(match, buildFilterMatch(filters));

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
      .select("amount category subcategory merchant description date paymentMethod")
      .sort({ date: -1, createdAt: -1, _id: -1 })
      .limit(20)
      .lean();
  }

  // Find the latest matching transaction in MongoDB.
  if (filters.intent === "latest_transaction") {
    const transaction = await Expense.findOne(match)
      .select("amount category subcategory merchant description date paymentMethod")
      .sort({ date: -1, createdAt: -1, _id: -1 })
      .lean();

    return transaction
      ? { transaction, count: 1 }
      : { transaction: null, count: 0 };
  }

  return {
    message: "Unsupported expense question."
  };
};
