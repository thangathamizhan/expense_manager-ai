import { useState } from "react";
import { ArrowRight, Check, Sparkles, WandSparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createSmartExpense } from "../api/ai";
import ExpenseForm from "../components/ExpenseForm";
import { Button, Card, Field, Notice, PageHeading } from "../components/ui";
import { errorMessage, formatDate, formatRupees } from "../utils/format";
import { getAiRateLimitMessage, getRetryAfterSeconds, useAiCooldown } from "../utils/rateLimit";

export default function SmartAdd() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [extracted, setExtracted] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { remainingSeconds, startCooldown } = useAiCooldown();

  const parseText = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await createSmartExpense(text);
      setExtracted(response.data.data);
      setSourceText(text);
      setFormKey((current) => current + 1);
    } catch (requestError) {
      if (requestError.response?.status === 429) {
        startCooldown(getRetryAfterSeconds(requestError));
        setError(getAiRateLimitMessage(requestError));
      } else setError(requestError.response?.status === 503
        ? "The AI service is temporarily unavailable. Please try again shortly."
        : errorMessage(requestError, "Could not understand this expense. Please try another description."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeading eyebrow="AI powered" title="Smart add" description="Describe an expense naturally. Review the details, make any edits, then save it." />
      {error && <div className="mb-5"><Notice>{error}</Notice></div>}
      <div className="grid items-start gap-5 xl:grid-cols-[0.88fr_1.12fr]">
        <Card>
          <div className="mb-5 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-600"><WandSparkles className="h-5 w-5" /></div><div><h2 className="font-bold text-slate-900">Describe your purchase</h2><p className="mt-1 text-xs text-slate-500">The AI will extract the key details.</p></div></div>
          <form onSubmit={parseText} className="space-y-4">
            <Field label="Expense description" as="textarea" maxLength="300" required minLength="3" value={text} onChange={(event) => setText(event.target.value)} placeholder="e.g. Spent 500 on lunch yesterday at Haldiram" hint={`${text.length}/300 characters`} />
            <Button type="submit" disabled={loading || remainingSeconds > 0 || text.trim().length < 3}>{loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Thinking…</> : remainingSeconds > 0 ? <>Try again in {remainingSeconds}s</> : <><Sparkles className="h-4 w-4" />Extract details <ArrowRight className="h-4 w-4" /></>}</Button>
            {loading && <p role="status" className="text-sm text-slate-500">AI is processing your expense. This may take a few seconds.</p>}
          </form>
          <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4"><p className="text-xs font-semibold text-indigo-900">Try a natural description</p><p className="mt-1.5 text-xs leading-5 text-indigo-800/75">“Paid ₹1,250 for groceries at Nature’s Basket this morning”</p></div>
        </Card>
        <div>
          {extracted ? (
            <Card className="border-indigo-100">
              <div className="mb-5 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Review before saving</p><h2 className="mt-1 text-lg font-bold text-slate-900">We found these details</h2></div><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><Check className="h-3.5 w-3.5" />Ready to review</span></div>
              <div className="mb-5 grid grid-cols-2 gap-3">{[["Amount", formatRupees(extracted.amount)], ["Category", extracted.category], ["Merchant", extracted.merchant || "—"], ["Date", formatDate(extracted.date)], ["Description", extracted.description || "—"], ["Payment method", extracted.paymentMethod || "Not specified"]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{value}</p></div>)}</div>
              <p className="mb-5 text-xs leading-5 text-slate-500">Review and edit any field below. Nothing is saved until you confirm.</p>
              <ExpenseForm key={formKey} initialValues={{ ...extracted, paymentMethod: extracted.paymentMethod || "" }} aiSourceText={sourceText} submitLabel="Confirm and save expense" onSaved={() => navigate("/expenses", { state: { notice: "Expense added." } })} />
            </Card>
          ) : (
            <Card className="flex min-h-[310px] flex-col items-center justify-center bg-gradient-to-br from-white to-indigo-50/40 text-center">
              <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-indigo-200"><Sparkles className="h-6 w-6" /></div><h2 className="font-bold text-slate-900">Your expense, understood</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Enter a description and we’ll prepare an editable expense form using the details we can identify.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
