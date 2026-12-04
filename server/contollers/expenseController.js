import mongoose from "mongoose";
import Expense, { PAYMENT_METHODS } from "../models/expense.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// TEMPORARY DEVELOPMENT BEHAVIOUR: there is no authentication yet, so req.user
// is undefined and this returns {} -> ALL expense APIs operate on ALL data
// (NOT user-isolated, NOT production-secure). Once JWT sets req.user,
// every query below is automatically restricted to { userId: req.user.id }.
const ownerFilter = (req) => ({
  userId: req.user.id
});

// GET /api/expenses/payment-methods
export const getPaymentMethods = (req, res) => {
  res.json({ success: true, data: PAYMENT_METHODS });
};

// POST /api/expenses
export const createExpense = async (req, res, next) => {
  try {
    const expense = await Expense.create({ ...req.validated, ...ownerFilter(req) });
    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

// GET /api/expenses?category=&from=&to=&search=&page=&limit=
export const getExpenses = async (req, res, next) => {
  try {
    const { category, from, to, search, page, limit } = req.validated;

    const filter = { ...ownerFilter(req) };

    // Custom categories: case-insensitive exact match
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");

    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) {
        const end = new Date(to);
        end.setUTCHours(23, 59, 59, 999); // include the whole 'to' day
        filter.date.$lte = end;
      }
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ merchant: rx }, { description: rx }];
    }

    const [data, total] = await Promise.all([
      Expense.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Expense.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/expenses/:id
export const getExpenseById = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, ...ownerFilter(req) });
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }
    res.json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

// PUT /api/expenses/:id  (partial update)
export const updateExpense = async (req, res, next) => {
  try {
    // The update schema has no defaults, so req.validated holds ONLY supplied fields
    const updates = req.validated;

    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No valid fields to update" });
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, ...ownerFilter(req) },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }
    res.json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/expenses/:id
export const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      ...ownerFilter(req),
    });
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }
    res.json({ success: true, message: "Expense deleted" });
  } catch (err) {
    next(err);
  }
};

// GET /api/expenses/summary
export const getSummary = async (req, res, next) => {
  try {
   const match = {
  userId: new mongoose.Types.ObjectId(req.user.id)
};

    // UTC boundaries so they agree with the UTC month grouping below
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const startOfNextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [result] = await Expense.aggregate([
      { $match: match },
      {
        $facet: {
          overall: [{ $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }],
          thisMonth: [
            { $match: { date: { $gte: startOfMonth, $lt: startOfNextMonth } } },
            { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
          ],
          byCategory: [
            { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
            { $sort: { total: -1 } },
          ],
          byMonth: [
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
                total: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const pick = (arr) => ({ total: arr[0]?.total || 0, count: arr[0]?.count || 0 });

    res.json({
      success: true,
      data: {
        overall: pick(result.overall),
        thisMonth: pick(result.thisMonth),
        byCategory: result.byCategory.map((c) => ({
          category: c._id,
          total: c.total,
          count: c.count,
        })),
        byMonth: result.byMonth.map((m) => ({
          month: m._id,
          total: m.total,
          count: m.count,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};