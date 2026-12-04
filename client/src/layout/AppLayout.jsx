import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, ChevronRight, CircleHelp, LayoutDashboard, LogOut,
  Menu, Plus, ReceiptText, Sparkles, UserRound, Wallet, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button, Modal } from "../components/ui";

const navigation = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, end: true },
  { label: "All expenses", to: "/expenses", icon: ReceiptText },
  { label: "Add expense", to: "/add-expense", icon: Plus },
  { label: "Smart add", to: "/smart-add", icon: Sparkles },
  { label: "AI insights", to: "/insights", icon: BarChart3 },
  { label: "Ask your expenses", to: "/ask", icon: CircleHelp },
  { label: "Profile", to: "/profile", icon: UserRound },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const confirmLogout = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  const sidebar = (
    <aside className="flex h-full flex-col bg-[#10152e] px-4 py-5 text-white">
      <div className="flex items-center gap-3 px-2 pb-8 pt-1">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 shadow-lg shadow-indigo-950/40"><Wallet className="h-5 w-5" /></div>
        <div><p className="text-sm font-bold tracking-wide">Jarvis</p><p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-indigo-200/70">expense studio</p></div>
      </div>
      <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
      <nav className="space-y-1">
        {navigation.map(({ label, to, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? "bg-indigo-500/20 text-white shadow-inner shadow-indigo-400/10" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
            <Icon className="h-[17px] w-[17px] shrink-0" /><span className="flex-1">{label}</span>{location.pathname === to && <ChevronRight className="h-3.5 w-3.5 text-indigo-300" />}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto">
        <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="mb-2 flex items-center gap-2 text-indigo-200"><Sparkles className="h-4 w-4" /><span className="text-xs font-semibold">Your money, understood</span></div>
          <p className="text-[11px] leading-5 text-slate-400">Use AI to turn everyday spending into clearer decisions.</p>
          <NavLink to="/insights" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-300 hover:text-white">Explore insights <ChevronRight className="h-3 w-3" /></NavLink>
        </div>
        <button onClick={() => setLogoutConfirmationOpen(true)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-200"><LogOut className="h-[17px] w-[17px]" />Log out</button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <div className="fixed inset-y-0 left-0 z-30 hidden w-[252px] lg:block">{sidebar}</div>
      {mobileOpen && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/40" /><div className="relative h-full w-[280px]">{sidebar}<button aria-label="Close menu" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-slate-300"><X className="h-5 w-5" /></button></div></div>}
      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-7">
          <div className="flex items-center gap-3"><button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button><div className="hidden text-xs text-slate-400 sm:block">Workspace <span className="mx-1.5">/</span><span className="font-semibold text-slate-700">{navigation.find((item) => item.to === location.pathname)?.label || "Expense overview"}</span></div></div>
          <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-800">{user?.name || "Your account"}</p><p className="text-[11px] text-slate-400">{user?.email || ""}</p></div><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{user?.name?.trim()?.[0]?.toUpperCase() || "U"}</div></div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9"><Outlet /></main>
      </div>
      {logoutConfirmationOpen && (
        <Modal title="Confirm Logout" onClose={() => setLogoutConfirmationOpen(false)}>
          <p className="mb-6 text-sm leading-6 text-slate-600">Are you sure you want to log out of your account?</p>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setLogoutConfirmationOpen(false)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={confirmLogout}>Yes, Logout</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
