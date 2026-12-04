const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const formatRupees = (value) => inrFormatter.format(Number(value) || 0);

export const dateInputValue = (value = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

export const FUTURE_DATE_ERROR_TYPE = "FUTURE_DATE_NOT_ALLOWED";
export const FUTURE_DATE_MESSAGE = "Oops! 😊 You can't save an expense for a future date. Please select today or an earlier date to continue.";

export const todayDateValue = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export const errorMessage = (error, fallback = "Something went wrong. Please try again.") =>
  error.response?.data?.errorType === FUTURE_DATE_ERROR_TYPE
    ? FUTURE_DATE_MESSAGE
    : error.response?.data?.message || error.message || fallback;
