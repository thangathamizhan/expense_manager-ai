import { LoaderCircle, Search, X } from "lucide-react";
import { formatRupees } from "../utils/format";

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 ${className}`}>{children}</section>;
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  const variants = {
    primary: "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 focus-visible:ring-indigo-500",
    secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400",
    danger: "bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500",
    quiet: "text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-400",
  };
  return (
    <button className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Field({ label, hint, className = "", as, inputClassName = "", ...props }) {
  const controlClass = `w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 ${inputClassName}`;
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {as === "textarea" ? (
        <textarea {...props} className={`min-h-28 py-3 ${controlClass}`} />
      ) : (
        <input {...props} className={`h-11 ${controlClass}`} />
      )}
      {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, options, value, onChange, name, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <select name={name} value={value} onChange={onChange} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

export function Loading({ label = "Loading…" }) {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin text-indigo-600" />{label}</div>;
}

export function Skeleton({ className = "", ...props }) {
  return <div {...props} aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function SkeletonCard({ className = "" }) {
  return (
    <Card className={className}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-4 w-28 max-w-full" />
          <Skeleton className="mt-4 h-7 w-36 max-w-full" />
          <Skeleton className="mt-3 h-3 w-44 max-w-full" />
        </div>
        <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
      </div>
    </Card>
  );
}

export function SkeletonChart({ variant = "bar", className = "" }) {
  return (
    <Card className={className}>
      <Skeleton className="h-5 w-40 max-w-full" />
      <Skeleton className="mt-2 h-3 w-56 max-w-full" />
      {variant === "pie" ? (
        <div className="mt-6 flex flex-col items-center">
          <Skeleton className="h-36 w-36 rounded-full" />
          <div className="mt-5 w-full space-y-3">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex items-center justify-between gap-4">
                <Skeleton className="h-3 w-28 max-w-[55%]" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex h-[240px] items-end justify-around gap-3 border-b border-slate-100 px-2 sm:h-[270px]">
          {[45, 70, 52, 88, 63, 76].map((height, item) => (
            <Skeleton key={item} className="w-7 max-w-[12%] rounded-t-md sm:w-10" style={{ height: `${height}%` }} />
          ))}
        </div>
      )}
    </Card>
  );
}

export function InsightsSkeleton() {
  return (
    <div role="status" aria-label="Loading spending insights">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1">
          <Skeleton className="mb-3 h-3 w-36" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <Card className="mt-5">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="mt-5 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6 max-w-full" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4"><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-4 w-full" /><Skeleton className="mt-2 h-4 w-4/5 max-w-full" /></div>
          <div className="rounded-xl bg-slate-50 p-4"><Skeleton className="h-3 w-28" /><Skeleton className="mt-3 h-4 w-full" /></div>
        </div>
      </Card>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {[0, 1].map((panel) => (
          <Card key={panel}>
            <Skeleton className="mb-5 h-5 w-44" />
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="mb-5 last:mb-0">
                <div className="mb-2 flex justify-between gap-4"><Skeleton className="h-4 w-28" /><Skeleton className="h-4 w-20" /></div>
                <Skeleton className="h-2 w-full" />
              </div>
            ))}
          </Card>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {[0, 1].map((panel) => (
          <Card key={panel}>
            <Skeleton className="mb-5 h-5 w-36" />
            {[0, 1, 2].map((item) => <Skeleton key={item} className="mb-4 h-4 w-full last:mb-0" />)}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1">
          <Skeleton className="mb-3 h-3 w-32" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <SkeletonCard key={item} />)}
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <SkeletonChart />
        <SkeletonChart variant="pie" />
      </div>
      <Card className="mt-6 overflow-hidden !p-0">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-3 w-52" />
        </div>
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1"><Skeleton className="h-4 w-40 max-w-full" /><Skeleton className="mt-2 h-3 w-52 max-w-full" /></div>
            </div>
            <Skeleton className="h-4 w-20 shrink-0" />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ExpensesSkeleton() {
  return (
    <div role="status" aria-label="Loading expenses">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1">
          <Skeleton className="mb-3 h-3 w-32" />
          <Skeleton className="h-9 w-56 max-w-full" />
          <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <Skeleton className="h-[66px] w-full" />
          <Skeleton className="h-[66px] w-full" />
          <Skeleton className="h-[66px] w-full" />
          <Skeleton className="h-[66px] w-full" />
          <Skeleton className="h-10 w-28 self-end" />
        </div>
      </Card>
      <Card className="!p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div><Skeleton className="h-5 w-32" /><Skeleton className="mt-2 h-3 w-40" /></div>
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="hidden overflow-hidden sm:block">
          <div className="flex gap-4 border-b border-slate-100 px-6 py-3">
            {[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-3 flex-1" />)}
          </div>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="flex items-center gap-4 border-b border-slate-100 px-6 py-5 last:border-b-0">
              {[0, 1, 2, 3, 4, 5].map((cell) => <Skeleton key={cell} className={`h-4 ${cell === 0 ? "w-40 flex-[2]" : "flex-1"}`} />)}
            </div>
          ))}
        </div>
        <div className="divide-y divide-slate-100 sm:hidden">
          {[0, 1, 2, 3, 4].map((item) => (
            <div key={item} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1"><Skeleton className="h-4 w-40 max-w-full" /><Skeleton className="mt-2 h-3 w-32" /><Skeleton className="mt-2 h-3 w-24" /></div>
              <Skeleton className="h-4 w-20 shrink-0" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
          <Skeleton className="h-3 w-40 max-w-[45%]" />
          <div className="flex gap-2"><Skeleton className="h-9 w-24" /><Skeleton className="h-9 w-20" /></div>
        </div>
      </Card>
    </div>
  );
}

export function Notice({ children, tone = "error", onDismiss }) {
  if (!children) return null;
  const toneClass = tone === "success"
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : tone === "info"
      ? "border-indigo-200 bg-indigo-50 text-indigo-800"
      : "border-rose-200 bg-rose-50 text-rose-800";
  return <div role="status" className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${toneClass}`}><span>{children}</span>{onDismiss && <button aria-label="Dismiss message" onClick={onDismiss}><X className="h-4 w-4" /></button>}</div>;
}

export function EmptyState({ title, description, action }) {
  return <div className="flex flex-col items-center px-6 py-12 text-center"><div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Search className="h-5 w-5" /></div><h3 className="font-semibold text-slate-900">{title}</h3><p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function Amount({ value, className = "" }) {
  return <span className={className}>{formatRupees(value)}</span>;
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">{title}</h2><button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={onClose} aria-label="Close dialog"><X className="h-5 w-5" /></button></div>
        {children}
      </div>
    </div>
  );
}
