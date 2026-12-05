import api from "./client";

let categoriesPromise = null;
let paymentMethodsPromise = null;

export const getExpenseSummary = (config) => api.get("/expenses/summary", config);
export const getExpenses = (params, config) => api.get("/expenses", { params, ...config });
export const getExpense = (id) => api.get(`/expenses/${id}`);
export const createExpense = (payload) => api.post("/expenses", payload);
export const updateExpense = (id, payload) => api.put(`/expenses/${id}`, payload);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
export const getCategories = () => {
  if (!categoriesPromise) {
    categoriesPromise = api.get("/categories").catch((error) => {
      categoriesPromise = null;
      throw error;
    });
  }
  return categoriesPromise;
};

export const getPaymentMethods = () => {
  if (!paymentMethodsPromise) {
    paymentMethodsPromise = api.get("/expenses/payment-methods").catch((error) => {
      paymentMethodsPromise = null;
      throw error;
    });
  }
  return paymentMethodsPromise;
};
