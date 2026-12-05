
import { GoogleGenAI } from "@google/genai";
import { SMART_ADD_PAYMENT_METHODS } from "../models/expense.js";
import { generateWithRetry } from "../utils/aiRetry.js";
import {
  normalizeExpenseCategory,
  TRANSPORT_SUBCATEGORIES
} from "../constants/categories.js";

console.log("Gemini API call started...");
console.log("Selected model:", process.env.GEMINI_MODEL);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});


// Feature 1: Smart Add Expense
export const smartAddExpense = async (text) => {

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());

  const prompt = `
    You are an expense data extraction assistant.

    Today's date is ${today}.

    Extract expense details from the user's sentence.

    Currency rules:
    - The application uses Indian Rupees (INR).
    - Treat all expense amounts as INR.
    - Extract the amount as a numeric value without converting it.
    - Never convert INR into USD or another currency.
    - Do not interpret the amount as paise.

    Rules:
    1. Extract the amount as a number.
    2. Identify the most suitable category.
    3. Extract the merchant name if available.
    4. Convert relative dates like yesterday and today
       into YYYY-MM-DD format.
    5. If the date is not mentioned, use today's date.
    6. Extract the payment method only when the user explicitly mentions it.
       Use exactly one of: ${SMART_ADD_PAYMENT_METHODS.join(", ")}.
       For "credit card", use Credit Card; for "debit card", use Debit Card;
       for "net banking", use Net Banking.
    7. Return null for paymentMethod when no payment method is mentioned.
    8. Do not invent missing information.
    9. Return only data matching the requested JSON schema.

    Categories:
    Food, Transport, Shopping, Bills, Entertainment,
    Healthcare, Education, Travel, Other.
    Subcategories for Transport:
    ${TRANSPORT_SUBCATEGORIES.join(", ")}.
    Fuel, petrol, gasoline, and gas purchases must use
    category "Transport" and subcategory "Petrol".

    User sentence: ${text}
  `;

  const response = await generateWithRetry(()=> ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          amount: { type: "number" },
          category: { type: "string" },
          subcategory: {
            type: ["string", "null"],
            enum: [...TRANSPORT_SUBCATEGORIES, null]
          },
          merchant: { type: "string" },
          date: { type: "string" },
          description: { type: "string" },
          paymentMethod: {
            type: ["string", "null"],
            enum: [...SMART_ADD_PAYMENT_METHODS, null]
          }
        },
        required: [
          "amount",
          "category",
          "subcategory",
          "merchant",
          "date",
          "description",
          "paymentMethod"
        ]
      }
    }
  }), "Smart Add");


  console.log("Gemini API call completed");

  const expenseDetails = JSON.parse(response.text);
  const lowerText = String(text || "").trim().toLowerCase();
  const mentionsFuel = /\b(petrol|fuel|gasoline|diesel|gas station)\b/.test(lowerText);
  const normalized = mentionsFuel
    ? { category: "Transport", subcategory: "Petrol" }
    : normalizeExpenseCategory(
        expenseDetails.category,
        expenseDetails.subcategory
      );
  return {
    ...expenseDetails,
    ...normalized,
    paymentMethod: SMART_ADD_PAYMENT_METHODS.includes(expenseDetails.paymentMethod)
      ? expenseDetails.paymentMethod
      : null
  };
};


// Feature 2: AI Spending Insights
export const generateSpendingInsights = async (spendingData) => {

  const prompt = `
    You are a personal finance assistant for an Indian user.

    Currency rules:
    - All expense amounts are stored in Indian Rupees (INR).
    - Always display monetary amounts using the ₹ symbol.
    - Never convert INR into another currency.
    - Never invent or change any amount.

    Analyse the following monthly expense data and generate
    useful spending insights.

    Expense data:
    ${JSON.stringify(spendingData, null, 2)}

    Instructions:
    1. Summarize the user's current month spending.
    2. Compare current month spending with previous month.
    3. Identify the highest spending category.
    4. Identify important spending patterns supported by data.
    5. Give 2 or 3 practical recommendations.
    6. If there is no previous month data, mention that
       comparison is unavailable.
    7. If there are no current month expenses, clearly
       mention that no expenses have been recorded.
    8. Do not invent amounts, percentages or transactions.
    9. Use only the provided data.
    10. Keep the language simple and easy to understand.
  `;

  const response = await generateWithRetry(()=>ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          summary: { type: "string" },
          spendingComparison: { type: "string" },
          highestSpendingCategory: { type: "string" },
          observations: {
            type: "array",
            items: { type: "string" }
          },
          recommendations: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: [
          "summary",
          "spendingComparison",
          "highestSpendingCategory",
          "observations",
          "recommendations"
        ]
      }
    }
  }),"Spending Insights")



  return JSON.parse(response.text);
};


// Feature 3: Understand Expense Question

// Feature 3: Understand Expense Question
export const understandExpenseQuestion = async (question) => {
  const prompt = `
    You are an assistant that classifies questions for a personal finance app.

    Classify the user's question into exactly one category:

    1. expense_data:
       The answer requires the user's actual saved expense records.
       Examples: total or category spending, merchants, transaction lists,
       expense counts, and comparisons based on recorded expenses.

    2. general_finance:
       General personal-finance education or advice that does not require
       the user's saved expense records. This includes saving tips, budgeting,
       managing salary, emergency funds, the 50/30/20 rule, reducing expenses,
       grocery-saving ideas, avoiding impulse purchases, and spending habits.
       Do NOT classify these as unsupported just because the user has not
       provided expense data.

    3. unsupported:
       The question is unrelated to personal finance or expense management,
       such as general trivia, weather, unrelated jokes, or unrelated science.

    If the user explicitly asks for advice based on their recorded expenses,
    classify as expense_data. If they ask for general advice, classify as
    general_finance and do not imply that you know their personal records.

    User question: "${question}"

    Existing expense-data intents:

    1. total_spending:
       User wants total spending across expenses.

    2. category_spending:
       User wants spending for one particular category.
       Example: How much did I spend on Food?

    3. category_breakdown:
       User wants spending grouped by all categories,
       wants to identify the highest-spending category,
       or asks for a category-wise spending report.
       Examples:
       - Show my spending by category.
       - Which category has the highest spending?
       - Give me a breakdown of all categories.
       - Rank my categories from highest to lowest spending.
       - Show category-wise spending this month.

    4. merchant_spending:
       User wants spending for a particular merchant.

    5. top_merchants:
       User wants to know which merchants have the highest spending.

    6. expense_count:
       User wants the number of transactions.

    7. expense_list:
       User wants to see matching expense records.

    8. latest_transaction:
       User wants to know the last or latest matching transaction.
       Examples: "When did I last spend money on petrol?",
       "What was my latest taxi expense?"

    Supported periods:
    - today
    - this_week
    - this_month
    - previous_month
    - this_year
    - all_time

    Classification and intent rules:
    - For expense_data, choose the most suitable existing expense-data intent.
    - For general_finance, set intent to general_finance.
    - For unsupported, set intent to unsupported.
    - For category-wise reports or highest-category questions,
      always use category_breakdown.
    - Do not use total_spending for a category-breakdown question.
    - For category_breakdown, set category to null because
      all categories must be included.
    - Extract category only when the user asks about one
      particular category.
    - Extract merchant if mentioned.
    - Extract subcategory only for a clearly identified Transport subcategory
      (Petrol, Public Transport, Taxi / Cab, Vehicle Maintenance,
      Other Transport).
    - Treat petrol, fuel, gasoline, and gas purchases as subcategory
      "Petrol" with category "Transport", not as merchant names.
    - For latest matching-record questions, use intent latest_transaction.
    - Use category "Transport" and subcategory "Petrol" for petrol/fuel
      questions unless the existing response format requires a merchant filter.
    - Identify the requested time period.
    - If no time period is mentioned, use all_time.
    - Do not invent category or merchant values.
    - Extract category or merchant only when explicitly mentioned.
    - For general_finance and unsupported, use null category and merchant
      and all_time period.
    - Return only structured JSON.
  `;

  const response = await generateWithRetry(()=>
  ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          classification: {
            type: "string",
            enum: ["expense_data", "general_finance", "unsupported"]
          },
          intent: {
            type: "string",
            enum: [
              "total_spending",
              "category_spending",
              "category_breakdown",
              "merchant_spending",
              "top_merchants",
              "expense_count",
              "expense_list",
              "latest_transaction",
              "general_finance",
              "unsupported"
            ]
          },
          category: {
            type: ["string", "null"]
          },
          subcategory: {
            type: ["string", "null"],
            enum: [...TRANSPORT_SUBCATEGORIES, null]
          },
          merchant: {
            type: ["string", "null"]
          },
          period: {
            type: "string",
            enum: [
              "today",
              "this_week",
              "this_month",
              "previous_month",
              "this_year",
              "all_time"
            ]
          }
        },
        required: [
          "classification",
          "intent",
          "category",
          "subcategory",
          "merchant",
          "period"
        ]
      }
    }
  }),"Understand Expense Question"
  )



  return JSON.parse(response.text);
};

export const generateGeneralFinanceAnswer = async (question) => {
  const prompt = `
    You are a friendly, beginner-friendly personal finance guide.

    Answer the user's general personal-finance question directly and
    practically. Use clear language and concrete actions where useful.
    Use a few relevant emojis naturally, without overdoing them.

    Do not claim to know the user's income, savings, transactions, or expense
    history. Do not present generic advice as personalized analysis. Avoid
    guarantees and do not invent facts about the user.

    User question: "${question}"

    Return one conversational answer as JSON matching the requested schema.
  `;

  const response = await generateWithRetry(() => ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          answer: { type: "string" },
        },
        required: ["answer"],
      },
    },
  }), "General Finance Guidance");

  const parsed = JSON.parse(response.text);
  if (
    !parsed ||
    typeof parsed.answer !== "string" ||
    !parsed.answer.trim() ||
    parsed.answer.length > 5000
  ) {
    throw new Error("Gemini returned an invalid personal-finance answer.");
  }

  return parsed.answer.trim();
};




// Feature 4: Generate AI Expense Answer
export const generateExpenseAnswer = async (
  question,
  filters,
  result
) => {
  const prompt = `
    You are an intelligent personal finance assistant.

    Currency rules:
    - All amounts are in Indian Rupees (INR).
    - Always display amounts using the ₹ symbol.
    - Treat numeric amounts as rupees, not paise.
    - Never convert INR into another currency.
    - Never invent, modify or recalculate backend amounts.

    User question:
    ${question}

    Identified filters:
    ${JSON.stringify(filters)}

    Actual expense data calculated by MongoDB:
    ${JSON.stringify(result)}

    General instructions:
    1. Answer the user's question directly.
    2. Use only the actual backend data.
    3. Never invent amounts, transactions, merchants or categories.
    4. Provide one meaningful observation based on the data.
    5. Provide one practical suggestion.
    6. If no matching expenses are found, clearly mention that.
    7. Do not claim a spending trend without supporting data.
    8. Keep the response simple and conversational.
    9. Avoid repeating the same information in all three fields.

    Category breakdown instructions:
    - If intent is category_breakdown, use the categories array.
    - Show each category with its total spending and transaction count.
    - Identify the highest-spending category using highestCategory.
    - Categories are already sorted from highest to lowest spending.
    - Mention the overall total and transaction count.
    - If categories is empty, say no expenses were found.
    - Do not say category information is unavailable when
      the categories array contains data.
    - Never calculate or change the category totals yourself.

    Return the response in the requested JSON format.
  `;

  const response = await generateWithRetry(()=>

     ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: {
          answer: { type: "string" },
          observation: { type: "string" },
          suggestion: { type: "string" }
        },
        required: [
          "answer",
          "observation",
          "suggestion"
        ]
      }
    }
  }),"Generate Expense Answer"

  )




  return JSON.parse(response.text);
};
