import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppLayout from "./layout/AppLayout";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ExpensesPage = lazy(() => import("./pages/ExpensesPage"));
const ExpenseEditor = lazy(() => import("./pages/ExpenseEditor"));
const SmartAdd = lazy(() => import("./pages/SmartAdd"));
const Insights = lazy(() => import("./pages/Insights"));
const AskExpenses = lazy(() => import("./pages/AskExpenses"));
const Profile = lazy(() => import("./pages/Profile"));

function ProtectedRoutes() {
  const { token, loading } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading your workspace…</div>;
  }

  return token ? <AppLayout /> : <Navigate to="/login" replace />;
}

function PublicOnly({ children }) {
  const { token, loading } = useAuth();
  if (loading) return null;
  return token ? <Navigate to="/" replace /> : children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading your workspace…</div>}>
    <Routes>
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
      <Route element={<ProtectedRoutes />}>
        <Route index element={<Dashboard />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="expenses/:id/edit" element={<ExpenseEditor />} />
        <Route path="add-expense" element={<ExpenseEditor />} />
        <Route path="smart-add" element={<SmartAdd />} />
        <Route path="insights" element={<Insights />} />
        <Route path="ask" element={<AskExpenses />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
