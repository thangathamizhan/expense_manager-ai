import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, LoaderCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { deleteExpense, getCategories, getExpense, getExpenses } from "../api/expenses";
import { Button, Card, EmptyState, ExpensesSkeleton, Field, Loading, Modal, Notice, PageHeading } from "../components/ui";
import { errorMessage, formatDate, formatRupees } from "../utils/format";

const INITIAL_FILTERS = { search: "", category: "", from: "", to: "" };

function ExpenseDetails({ expense }) {
  const fields = [
    ["Amount", formatRupees(expense.amount)],
    ["Category", expense.subcategory ? `${expense.category} / ${expense.subcategory}` : expense.category],
    ["Merchant", expense.merchant || "—"],
    ["Date", formatDate(expense.date)],
    ["Payment method", expense.paymentMethod || "Other"],
    ["Description", expense.description || "—"],
  ];
  return <dl className="grid gap-4 sm:grid-cols-2">{fields.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{value}</dd></div>)}</dl>;
}

export default function ExpensesPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [categories, setCategories] = useState([]);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(() => location.state?.notice || "");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const requestId = useRef(0);
  const filterDebounce = useRef(null);
  const requestedFilters = useRef(INITIAL_FILTERS);
  const deleteInProgress = useRef(false);
  const listController = useRef(null);

  const load = useCallback(async (page, nextFilters, showLoading = true) => {
    listController.current?.abort();
    const controller = new AbortController();
    listController.current = controller;
    const currentRequestId = ++requestId.current;
    if (showLoading) {
      setLoading(true);
      setError("");
    }
    try {
      const params = { page, limit: pagination.limit };
      Object.entries(nextFilters).forEach(([key, value]) => { if (value) params[key] = value; });
      const response = await getExpenses(params, { signal: controller.signal });
      if (currentRequestId !== requestId.current) return;
      setRecords(response.data.data);
      setPagination(response.data.pagination);
    } catch (requestError) {
      if (requestError?.code === "ERR_CANCELED") return;
      if (currentRequestId === requestId.current) {
        setError(errorMessage(requestError, "Could not load expenses."));
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [pagination.limit]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    listController.current = controller;
    const currentRequestId = ++requestId.current;
    getCategories()
      .then(({ data }) => { if (active) setCategories(data.data || []); })
      .catch((requestError) => { if (active) setError(errorMessage(requestError, "Could not load category suggestions.")); });
    getExpenses({ page: 1, limit: 10 }, { signal: controller.signal })
      .then(({ data }) => {
        if (!active || currentRequestId !== requestId.current) return;
        setRecords(data.data);
        setPagination(data.pagination);
      })
      .catch((requestError) => {
        if (requestError?.code === "ERR_CANCELED") return;
        if (active && currentRequestId === requestId.current) {
          setError(errorMessage(requestError, "Could not load expenses."));
        }
      })
      .finally(() => {
        if (active && currentRequestId === requestId.current) {
          setLoading(false);
          setInitialLoading(false);
        }
      });
    return () => { active = false; controller.abort(); };
  }, []);

  useEffect(() => {
    if (Object.keys(INITIAL_FILTERS).every((key) => filters[key] === requestedFilters.current[key])) {
      return;
    }

    const timeout = setTimeout(() => {
      filterDebounce.current = null;
      requestedFilters.current = filters;
      load(1, filters);
    }, 500);
    filterDebounce.current = timeout;

    return () => {
      clearTimeout(timeout);
      if (filterDebounce.current === timeout) filterDebounce.current = null;
    };
  }, [filters, load]);

  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!pendingDelete) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !deleteInProgress.current) setPendingDelete(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [pendingDelete]);

  const submitFilters = (event) => {
    event.preventDefault();
    setNotice("");
    if (filterDebounce.current !== null) {
      clearTimeout(filterDebounce.current);
      filterDebounce.current = null;
    }
    requestedFilters.current = filters;
    load(1, filters);
  };

  const updateFilter = (key, value) => {
    requestId.current += 1;
    setLoading(false);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const clearFilters = () => {
    const clean = { ...INITIAL_FILTERS };
    if (filterDebounce.current !== null) {
      clearTimeout(filterDebounce.current);
      filterDebounce.current = null;
    }
    requestedFilters.current = clean;
    setFilters(clean);
    setNotice("");
    load(1, clean);
  };

  const showDetail = async (id) => {
    setDetailLoading(true);
    setDetail(null);
    try {
      const response = await getExpense(id);
      setDetail(response.data.data);
    } catch (requestError) {
      setError(errorMessage(requestError, "Could not load this expense."));
    } finally {
      setDetailLoading(false);
    }
  };

  const remove = async () => {
    if (!pendingDelete || deleteInProgress.current) return;
    deleteInProgress.current = true;
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      await deleteExpense(pendingDelete._id);
      setNotice("Expense deleted.");
      const nextPage = records.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      await load(nextPage, filters);
    } catch (requestError) {
      setError(errorMessage(requestError, "Could not delete the expense."));
    } finally {
      deleteInProgress.current = false;
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const closeDeleteDialog = () => {
    if (!deleteInProgress.current) setPendingDelete(null);
  };

  if (initialLoading) return <ExpensesSkeleton />;

  return (
    <>
      <PageHeading eyebrow="Your records" title="All expenses" description="Search, filter, and manage every transaction in one place." action={<Link to="/add-expense" className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"><Plus className="h-4 w-4" />Add expense</Link>} />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}{notice && <div className="mb-4"><Notice tone="success" onDismiss={() => setNotice("")}>{notice}</Notice></div>}
      <Card className="mb-5">
        <form onSubmit={submitFilters} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <Field label="Search merchant or description" type="search" value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Search expenses…" />
          <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Category</span><select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"><option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          <Field label="From" type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} />
          <Field label="To" type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} />
          <div className="flex items-end gap-2"><Button type="submit"><Search className="h-4 w-4" />Filter</Button><Button type="button" variant="secondary" onClick={clearFilters}>Clear</Button></div>
        </form>
      </Card>
      <Card className="!p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="font-bold text-slate-900">Transactions</h2><p className="mt-1 text-xs text-slate-500">{pagination.total.toLocaleString("en-IN")} matching records</p></div><div className="flex items-center gap-3"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">Page {pagination.page} of {Math.max(pagination.totalPages, 1)}</span>{loading && <span role="status" className="inline-flex items-center gap-1.5 text-xs text-slate-500"><LoaderCircle className="h-3.5 w-3.5 animate-spin text-indigo-600" />Updating</span>}</div></div>
        {loading && !records.length ? <Loading label="Updating transactions…" /> : records.length ? <>
          <div className="hidden overflow-x-auto sm:block"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400"><th className="px-6 py-3 font-semibold">Transaction</th><th className="px-4 py-3 font-semibold">Category</th><th className="px-4 py-3 font-semibold">Date</th><th className="px-4 py-3 font-semibold">Payment method</th><th className="px-4 py-3 text-right font-semibold">Amount</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{records.map((expense) => <tr key={expense._id} className="group hover:bg-slate-50/70"><td className="px-6 py-4"><p className="max-w-[240px] truncate text-sm font-semibold text-slate-800">{expense.merchant || expense.description || expense.category}</p><p className="mt-1 max-w-[240px] truncate text-xs text-slate-400">{expense.description || "—"}</p></td><td className="px-4 py-4"><span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{expense.category}</span></td><td className="px-4 py-4 text-sm text-slate-500">{formatDate(expense.date)}</td><td className="px-4 py-4 text-sm text-slate-500">{expense.paymentMethod || "Other"}</td><td className="px-4 py-4 text-right text-sm font-bold text-slate-900">{formatRupees(expense.amount)}</td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="View details" onClick={() => showDetail(expense._id)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"><Eye className="h-4 w-4" /></button><Link title="Edit expense" to={`/expenses/${expense._id}/edit`} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></Link><button title="Delete expense" onClick={() => setPendingDelete(expense)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div>
          <div className="divide-y divide-slate-100 sm:hidden">{records.map((expense) => <article key={expense._id} className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{expense.merchant || expense.description || expense.category}</p><p className="mt-1 text-xs text-slate-500">{expense.category} · {formatDate(expense.date)}</p><p className="mt-1 text-xs text-slate-500">{expense.paymentMethod || "Other"}</p></div><p className="shrink-0 text-sm font-bold text-slate-900">{formatRupees(expense.amount)}</p></div><div className="mt-3 flex justify-end gap-1"><button aria-label="View details" onClick={() => showDetail(expense._id)} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Eye className="h-4 w-4" /></button><Link aria-label="Edit expense" to={`/expenses/${expense._id}/edit`} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></Link><button aria-label="Delete expense" onClick={() => setPendingDelete(expense)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button></div></article>)}</div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6"><p className="text-xs text-slate-500">Showing {Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total)}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}</p><div className="flex gap-2"><Button variant="secondary" className="!min-h-9 !px-3 !py-1.5" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1, filters)}><ChevronLeft className="h-4 w-4" />Previous</Button><Button variant="secondary" className="!min-h-9 !px-3 !py-1.5" disabled={pagination.page >= pagination.totalPages} onClick={() => load(pagination.page + 1, filters)}>Next<ChevronRight className="h-4 w-4" /></Button></div></div>
        </> : <EmptyState title="No expenses found" description="Try adjusting your filters, or add an expense to get started." action={<Link to="/add-expense" className="text-sm font-semibold text-indigo-600">Add an expense</Link>} />}
      </Card>
      {(detail || detailLoading) && <Modal title="Expense details" onClose={() => setDetail(null)}>{detailLoading ? <Loading label="Loading details…" /> : detail && <ExpenseDetails expense={detail} />}</Modal>}
      {pendingDelete && (
        <Modal title="Delete Expense?" onClose={closeDeleteDialog}>
          <p className="mb-6 text-sm leading-6 text-slate-600">Are you sure you want to delete this expense? This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={closeDeleteDialog} disabled={deleting}>Cancel</Button>
            <Button type="button" variant="danger" onClick={remove} disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
