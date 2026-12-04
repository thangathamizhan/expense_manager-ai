import api from "./client";

export const getExpenseSummary = () => api.get("/expenses/summary");
export const getExpenses = (params) => api.get("/expenses", { params });
export const getExpense = (id) => api.get(`/expenses/${id}`);
export const createExpense = (payload) => api.post("/expenses", payload);
export const updateExpense = (id, payload) => api.put(`/expenses/${id}`, payload);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);
export const getCategories = () => api.get("/categories");
export const getPaymentMethods = () => api.get("/expenses/payment-methods");
