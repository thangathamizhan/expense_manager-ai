import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Lightbulb, Sparkles, Store, Tags, TrendingUp } from "lucide-react";
import { getSpendingInsights } from "../api/ai";
import { Amount, Card, EmptyState, InsightsSkeleton, Notice, PageHeading } from "../components/ui";
import { errorMessage } from "../utils/format";
import { getAiRateLimitMessage, getRetryAfterSeconds, useAiCooldown } from "../utils/rateLimit";

export default function Insights() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { remainingSeconds, startCooldown } = useAiCooldown();

  const handleInsightsError = useCallback((requestError, fallback) => {
    if (requestError.response?.status === 429) {
      startCooldown(getRetryAfterSeconds(requestError));
      setError(getAiRateLimitMessage(requestError));
    } else {
      setError(errorMessage(requestError, fallback));
    }
  }, [startCooldown]);

  useEffect(() => {
    let active = true;
    getSpendingInsights().then(({ data: response }) => { if (active) setData(response.data); })
      .catch((requestError) => { if (active) handleInsightsError(requestError, "Could not generate spending insights."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [handleInsightsError]);

  const spending = data?.spendingData;
  const insights = data?.insights;

  if (loading && !data) return <InsightsSkeleton />;

  return (
    <>
      <PageHeading eyebrow="Personalized with AI" title="Spending insights" description="A data-backed look at your spending patterns, with practical ideas to help you stay intentional." action={<button disabled={loading || remainingSeconds > 0} onClick={() => { setLoading(true); setError(""); getSpendingInsights().then(({ data: response }) => setData(response.data)).catch((requestError) => handleInsightsError(requestError, "Could not generate spending insights.")).finally(() => setLoading(false)); }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"><Sparkles className={`h-4 w-4 text-indigo-600 ${loading ? "animate-spin" : ""}`} />{loading ? "Refreshing…" : remainingSeconds > 0 ? `Try again in ${remainingSeconds}s` : "Refresh analysis"}</button>} />
      {error && <div className="mb-5"><Notice>{error}</Notice></div>}
      {spending && insights ? <>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-gradient-to-br from-indigo-600 to-violet-600 text-white !border-0"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-indigo-100">Current month</p><p className="mt-3 text-3xl font-bold"><Amount value={spending.currentMonth.total} /></p><p className="mt-2 text-xs text-indigo-100">{spending.currentMonth.count} transactions</p></div><div className="rounded-xl bg-white/15 p-2.5"><TrendingUp className="h-5 w-5" /></div></div></Card>
          <Card><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">Previous month</p><p className="mt-3 text-3xl font-bold text-slate-900"><Amount value={spending.previousMonth.total} /></p><p className="mt-2 text-xs text-slate-500">{spending.previousMonth.count} transactions</p></div><div className="rounded-xl bg-teal-50 p-2.5 text-teal-600"><ArrowDownRight className="h-5 w-5" /></div></div></Card>
        </div>
        <Card className="mt-5 border-indigo-100 bg-indigo-50/40">
          <div className="mb-4 flex items-center gap-2"><div className="rounded-lg bg-indigo-100 p-2 text-indigo-600"><Sparkles className="h-4 w-4" /></div><h2 className="font-bold text-slate-900">Your spending summary</h2></div>
          <p className="text-sm leading-7 text-slate-700">{insights.summary}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-white/80 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Month-on-month</p><p className="mt-2 text-sm leading-6 text-slate-700">{insights.spendingComparison}</p></div><div className="rounded-xl bg-white/80 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Highest category</p><p className="mt-2 text-sm font-semibold text-slate-800">{insights.highestSpendingCategory}</p></div></div>
        </Card>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Card><div className="mb-5 flex items-center gap-2"><Tags className="h-4 w-4 text-indigo-600" /><h2 className="font-bold text-slate-900">Category breakdown</h2></div>{spending.categoryBreakdown.length ? <div className="space-y-4">{spending.categoryBreakdown.map((item, index) => { const max = spending.categoryBreakdown[0]?.total || 1; return <div key={item.category}><div className="mb-1.5 flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-700">{item.category}</span><span className="text-right font-semibold text-slate-900"><Amount value={item.total} /> <span className="text-xs font-normal text-slate-400">· {item.count}</span></span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${index === 0 ? "bg-indigo-500" : "bg-violet-300"}`} style={{ width: `${Math.min((item.total / max) * 100, 100)}%` }} /></div></div>; })}</div> : <EmptyState title="No current-month categories" description="Once you record spending this month, category details will appear here." />}</Card>
          <Card><div className="mb-5 flex items-center gap-2"><Store className="h-4 w-4 text-teal-600" /><h2 className="font-bold text-slate-900">Top merchants this month</h2></div>{spending.topMerchants.length ? <div className="space-y-3">{spending.topMerchants.map((merchant, index) => <div key={merchant.merchant} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-xs font-bold text-slate-500">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{merchant.merchant}</p><p className="mt-0.5 text-xs text-slate-500">{merchant.count} transactions</p></div></div><Amount value={merchant.total} className="shrink-0 text-sm font-bold text-slate-900" /></div>)}</div> : <EmptyState title="No merchant data yet" description="Merchant spending for the current month will appear here." />}</Card>
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Card><div className="mb-4 flex items-center gap-2"><ArrowUpRight className="h-4 w-4 text-violet-600" /><h2 className="font-bold text-slate-900">Observations</h2></div>{insights.observations?.length ? <ul className="space-y-3">{insights.observations.map((observation, index) => <li key={`${index}-${observation}`} className="flex gap-3 text-sm leading-6 text-slate-600"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />{observation}</li>)}</ul> : <p className="text-sm text-slate-500">No observations available.</p>}</Card>
          <Card className="border-emerald-100 bg-emerald-50/40"><div className="mb-4 flex items-center gap-2"><Lightbulb className="h-4 w-4 text-emerald-600" /><h2 className="font-bold text-slate-900">Ideas to consider</h2></div>{insights.recommendations?.length ? <ul className="space-y-3">{insights.recommendations.map((recommendation, index) => <li key={`${index}-${recommendation}`} className="flex gap-3 text-sm leading-6 text-slate-700"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{recommendation}</li>)}</ul> : <p className="text-sm text-slate-500">No suggestions available.</p>}</Card>
        </div>
      </> : null}
    </>
  );
}
