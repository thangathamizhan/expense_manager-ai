import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createExpense, getCategories, getPaymentMethods, updateExpense } from "../api/expenses";
import { errorMessage, dateInputValue, FUTURE_DATE_ERROR_TYPE, FUTURE_DATE_MESSAGE, todayDateValue } from "../utils/format";
import { Button, Field, Notice } from "./ui";

const blank = {
  amount: "",
  category: "Other",
  subcategory: "",
  merchant: "",
  description: "",
  date: dateInputValue(),
  paymentMethod: "Other",
};

export default function ExpenseForm({ initialValues, expenseId, onSaved, submitLabel = "Save expense", aiSourceText }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => ({ ...blank, ...initialValues, date: dateInputValue(initialValues?.date || new Date()) }));
  const [categories, setCategories] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [error, setError] = useState("");
  const [categoriesError, setCategoriesError] = useState("");
  const [paymentMethodsError, setPaymentMethodsError] = useState("");
  const [errorTone, setErrorTone] = useState("error");
  const [futureDateAttempted, setFutureDateAttempted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getCategories()
      .then(({ data }) => {
        if (active) setCategories(Array.isArray(data.data) ? data.data : []);
      })
      .catch((requestError) => {
        if (active) setCategoriesError(errorMessage(requestError, "Could not load categories."));
      });
    getPaymentMethods()
      .then(({ data }) => {
        if (active) setPaymentMethods(Array.isArray(data.data) ? data.data : []);
      })
      .catch((requestError) => {
        if (active) setPaymentMethodsError(errorMessage(requestError, "Could not load payment methods."));
      });
    return () => { active = false; };
  }, []);

  const change = (event) => {
    const { name, value } = event.target;
    if (name === "category" && value !== "Transport") {
      setValues((current) => ({ ...current, category: value, subcategory: "" }));
      return;
    }
    if (name === "date") {
      if (value > todayDateValue()) {
        setFutureDateAttempted(true);
        setError(FUTURE_DATE_MESSAGE);
        setErrorTone("info");
        return;
      }
      setFutureDateAttempted(false);
      if (errorTone === "info") {
        setError("");
        setErrorTone("error");
      }
    }
    setValues((current) => ({ ...current, [name]: value }));
  };

  const rejectFutureDate = (event) => {
    if (!event.target.validity.rangeOverflow) return;
    event.preventDefault();
    setFutureDateAttempted(true);
    setError(FUTURE_DATE_MESSAGE);
    setErrorTone("info");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (futureDateAttempted) {
      setError(FUTURE_DATE_MESSAGE);
      setErrorTone("info");
      return;
    }
    setError("");
    setErrorTone("error");
    const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) return setError("Enter an amount greater than zero.");
    if (!values.category.trim()) return setError("Category is required.");
    if (!values.date) return setError("Date is required.");
    const { paymentMethod, ...expenseValues } = values;
    const payload = {
      ...expenseValues,
      amount,
      category: values.category.trim(),
      merchant: values.merchant.trim(),
      description: values.description.trim(),
      ...(paymentMethod ? { paymentMethod } : {}),
      ...(aiSourceText ? { createdBy: "ai", aiSourceText: aiSourceText.slice(0, 300) } : {}),
    };
    setSaving(true);
    try {
      const response = expenseId ? await updateExpense(expenseId, payload) : await createExpense(payload);
      onSaved(response.data.data);
    } catch (requestError) {
      setError(errorMessage(requestError));
      setErrorTone(requestError.response?.data?.errorType === FUTURE_DATE_ERROR_TYPE ? "info" : "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <Notice tone={errorTone}>{error}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Amount (₹)" name="amount" type="number" min="0.01" step="0.01" required value={values.amount} onChange={change} placeholder="0.00" />
        <Field label="Category" name="category" list="expense-category-options" maxLength="50" required value={values.category} onChange={change} placeholder="e.g. Food" />
        <datalist id="expense-category-options">{categories.map((category) => <option key={category} value={category} />)}</datalist>
        {categoriesError && <p className="mt-1 text-xs text-rose-600">{categoriesError}</p>}
        {values.category === "Transport" && (
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Subcategory</span>
            <select name="subcategory" value={values.subcategory || ""} onChange={change} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100">
              <option value="">Select subcategory</option>
              {["Petrol", "Public Transport", "Taxi / Cab", "Vehicle Maintenance", "Other Transport"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        )}
        <Field label="Merchant" name="merchant" maxLength="100" value={values.merchant} onChange={change} placeholder="e.g. Haldiram" />
        <Field label="Date" name="date" type="date" max={todayDateValue()} required value={values.date} onChange={change} onInvalid={rejectFutureDate} />
        <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Payment method</span><select name="paymentMethod" value={values.paymentMethod || ""} onChange={change} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"><option value="">Select payment method</option>{paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}</select>{paymentMethodsError && <p className="mt-1 text-xs text-rose-600">{paymentMethodsError}</p>}</label>
        <Field label="Description" name="description" as="textarea" maxLength="300" value={values.description} onChange={change} placeholder="Add a note about this expense" className="sm:col-span-2" />
      </div>
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={saving}>{saving ? "Saving…" : submitLabel}</Button><Button type="button" variant="secondary" onClick={() => navigate("/expenses")} disabled={saving}>Cancel</Button></div>
    </form>
  );
}
