import mongoose from "mongoose";

const FUTURE_DATE_MESSAGE = "Oops! 😊 You can't save an expense for a future date. Please select today or an earlier date to continue.";
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const applicationDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Validates req.body (or req.query / req.params) with a Zod schema.
// Clean data is available as req.validated
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return res.status(400).json({ success: false, message: "Validation failed", errors });
    }

    req.validated = result.data;
    next();
  };

export const validateExpenseDate = (req, res, next) => {
  if (!req.validated?.date) return next();

  const rawDate = req.body?.date;
  const expenseDate = typeof rawDate === "string" && DATE_ONLY_PATTERN.test(rawDate)
    ? rawDate
    : applicationDate.format(req.validated.date);
  const today = applicationDate.format(new Date());

  if (expenseDate > today) {
    return res.status(400).json({
      success: false,
      message: FUTURE_DATE_MESSAGE,
      errorType: "FUTURE_DATE_NOT_ALLOWED",
    });
  }

  next();
};

// Checks that :id in the URL is a valid MongoDB ObjectId
export const validateObjectId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid id" });
  }
  next();
};