import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, ArrowRight, CalendarDays, CirclePlus, ReceiptText, Sparkles, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getExpenseSummary, getExpenses } from "../api/expenses";
import { Amount, Card, EmptyState, Notice, PageHeading, Skeleton, SkeletonCard, SkeletonChart } from "../components/ui";
import { errorMessage, formatDate } from "../utils/format";

const colors = ["#6366f1", "#14b8a6", "#f59e0b", "#a78bfa", "#fb7185", "#38bdf8", "#84cc16", "#f97316"];

function StatCard({ title, value, caption, icon: Icon, accent = "indigo", delta }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600",
    teal: "bg-teal-50 text-teal-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">{delta && <>{delta.direction === "up" ? <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" /> : <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />}</>}{caption}</p></div><div className={`grid h-10 w-10 place-items-center rounded-xl ${styles[accent]}`}><Icon className="h-5 w-5" /></div></div>
    </Card>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [expensesError, setExpensesError] = useState("");

  const loadSummary = useCallback(async (signal) => {
    setSummaryLoading(true);
    setSummaryError("");
    try {
      const summaryResponse = await getExpenseSummary({ signal });
      setSummary(summaryResponse.data.data);
    } catch (requestError) {
      if (requestError?.code !== "ERR_CANCELED") {
        setSummaryError(errorMessage(requestError, "Could not load dashboard summary."));
      }
    } finally {
      if (!signal?.aborted) setSummaryLoading(false);
    }
  }, []);

  const loadRecent = useCallback(async (signal) => {
    setExpensesLoading(true);
    setExpensesError("");
    try {
      const expenseResponse = await getExpenses({ page: 1, limit: 5 }, { signal });
      setRecent(expenseResponse.data.data);
    } catch (requestError) {
      if (requestError?.code !== "ERR_CANCELED") {
        setExpensesError(errorMessage(requestError, "Could not load recent transactions."));
      }
    } finally {
      if (!signal?.aborted) setExpensesLoading(false);
    }
  }, []);

  useEffect(() => {
    const summaryController = new AbortController();
    const expensesController = new AbortController();
    queueMicrotask(() => {
      loadSummary(summaryController.signal);
      loadRecent(expensesController.signal);
    });
    return () => {
      summaryController.abort();
      expensesController.abort();
    };
  }, [loadRecent, loadSummary]);

  const previousMonth = useMemo(() => {
    if (!summary?.byMonth) return 0;
    const now = new Date();
    const previous = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const key = `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, "0")}`;
    return summary.byMonth.find((item) => item.month === key)?.total || 0;
  }, [summary]);

  const chartMonths = useMemo(() => (summary?.byMonth || []).slice(-6).map((item) => ({
    ...item,
    label: new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${item.month}-01T00:00:00Z`)),
  })), [summary]);

  return (
    <>
      <PageHeading eyebrow="Your overview" title="Good to see you" description="Here’s a clear picture of where your money is going." action={<Link to="/add-expense" className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"><CirclePlus className="h-4 w-4" />Add expense</Link>} />
      {summaryLoading ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <SkeletonCard key={item} />)}
          </div>
          <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
            <SkeletonChart />
            <SkeletonChart variant="pie" />
          </div>
        </>
      ) : summaryError ? (
        <Card className="mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Notice>{summaryError}</Notice>
            <button type="button" onClick={() => loadSummary()} className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry summary</button>
          </div>
        </Card>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="All-time expenses" value={<Amount value={summary.overall.total} />} caption="Across all recorded transactions" icon={Wallet} accent="indigo" />
            <StatCard title="This month" value={<Amount value={summary.thisMonth.total} />} caption={`${summary.thisMonth.count} transactions this month`} icon={CalendarDays} accent="teal" />
            <StatCard title="Previous month" value={<Amount value={previousMonth} />} caption="Based on your monthly totals" icon={ArrowDownRight} accent="violet" />
            <StatCard title="Transactions" value={summary.overall.count.toLocaleString("en-IN")} caption="Recorded in your account" icon={ReceiptText} accent="amber" />
          </div>
          <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
            <Card>
              <div className="mb-5 flex items-start justify-between"><div><h2 className="font-bold text-slate-900">Spending over time</h2><p className="mt-1 text-xs text-slate-500">Monthly totals from your expense records</p></div><div className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-600">INR</div></div>
              {chartMonths.length ? <div className="h-[270px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartMonths} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}><CartesianGrid stroke="#eef0f6" vertical={false} /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(value) => `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`} /><Tooltip formatter={(value) => [new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value)), "Spent"]} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} /><Bar dataKey="total" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={40} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No monthly totals yet" description="Add an expense and your monthly spending will appear here." /> }
            </Card>
            <Card>
              <div className="mb-5"><h2 className="font-bold text-slate-900">Category breakdown</h2><p className="mt-1 text-xs text-slate-500">Your recorded spend by category</p></div>
              {summary.byCategory?.length ? <><div className="h-[190px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={summary.byCategory} dataKey="total" nameKey="category" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="none">{summary.byCategory.map((item, index) => <Cell key={item.category} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => [new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value)), "Spent"]} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} /></PieChart></ResponsiveContainer></div><div className="mt-4 space-y-3">{summary.byCategory.slice(0, 5).map((item, index) => <div key={item.category} className="flex items-center justify-between gap-3 text-sm"><div className="flex min-w-0 items-center gap-2.5"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="truncate text-slate-600">{item.category}</span></div><Amount value={item.total} className="shrink-0 font-semibold text-slate-800" /></div>)}</div></> : <EmptyState title="No categories to show" description="Your category breakdown will appear after your first expense." />}
            </Card>
          </div>
          <div className="mt-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white sm:flex sm:items-center sm:justify-between sm:px-7"><div className="flex items-start gap-3"><div className="rounded-xl bg-white/15 p-2.5"><Sparkles className="h-5 w-5" /></div><div><h2 className="font-bold">Make sense of your spending</h2><p className="mt-1 text-sm text-indigo-100">Get personalized observations and practical suggestions.</p></div></div><Link to="/insights" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 sm:mt-0">View AI insights <ArrowRight className="h-4 w-4" /></Link></div>
        </>
      ) : null}
      <Card className="mt-6 overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 className="font-bold text-slate-900">Recent transactions</h2><p className="mt-1 text-xs text-slate-500">The latest activity in your account</p></div><Link to="/expenses" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">All expenses <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        {expensesLoading ? (
          <div className="divide-y divide-slate-100">{[0, 1, 2, 3, 4].map((item) => <div key={item} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><Skeleton className="h-10 w-10 shrink-0 rounded-xl" /><div className="min-w-0"><Skeleton className="h-4 w-40 max-w-full" /><Skeleton className="mt-2 h-3 w-52 max-w-full" /></div></div><Skeleton className="h-4 w-20 shrink-0" /></div>)}</div>
        ) : expensesError ? (
          <div className="p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><Notice>{expensesError}</Notice><button type="button" onClick={() => loadRecent()} className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry transactions</button></div></div>
        ) : recent.length ? (
          <div className="divide-y divide-slate-100">{recent.map((expense) => <div key={expense._id} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><ReceiptText className="h-4 w-4" /></div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{expense.merchant || expense.description || expense.category}</p><p className="mt-1 truncate text-xs text-slate-500">{expense.category} · {formatDate(expense.date)} · {expense.paymentMethod || "Other"}</p></div></div><Amount value={expense.amount} className="shrink-0 text-sm font-bold text-slate-900" /></div>)}</div>
        ) : (
          <EmptyState title="Your first expense starts here" description="Once you add an expense, recent activity will show up in this space." action={<Link to="/add-expense" className="text-sm font-semibold text-indigo-600">Add your first expense</Link>} />
        )}
      </Card>
    </>
  );
}
