import { useRef, useState } from "react";
import { Bot, Send, Sparkles, UserRound } from "lucide-react";
import { askExpenses } from "../api/ai";
import { Amount, Button, Card, Field, PageHeading } from "../components/ui";
import { errorMessage, formatDate } from "../utils/format";
import { getAiRateLimitMessage, getRetryAfterSeconds, useAiCooldown } from "../utils/rateLimit";

const suggestions = [
  "💰 How much did I spend this month?",
  "🍔 How much did I spend on food this month?",
  "🏆 Which merchant did I spend the most money at?",
  "🚗 Show me all my travel expenses this month.",
  "📊 How much did I spend last month?",
];

const getContextualSuggestions = (answerData = {}) => {
  const filters = answerData?.filters || {};
  const { classification, intent, category, merchant, period } = filters;
  const monthly = period === "this_month" || period === "previous_month";
  const categoryName = category || "this category";
  const merchantName = merchant || "that merchant";

  if (
    classification === "general_finance" ||
    (!classification && intent === "general_finance")
  ) {
    const context = `${answerData.question || ""} ${answerData.aiInsights?.answer || ""}`.toLowerCase();
    if (/food|grocer|meal/.test(context)) {
      return [
        "🍔 How can I reduce food expenses?",
        "💰 How much should I save monthly?",
        "🗓️ Help me create a monthly budget.",
      ];
    }
    if (/budget|50\/30\/20|salary/.test(context)) {
      return [
        "📊 Explain the 50/30/20 rule.",
        "💰 How much did I spend this month?",
        "🏆 Show my highest spending category.",
      ];
    }
    return [
      "🍔 How can I reduce food expenses?",
      "💰 How much should I save monthly?",
      "🗓️ Help me create a monthly budget.",
    ];
  }

  if (
    classification === "unsupported" ||
    (!classification && intent === "unsupported")
  ) {
    return [
      "💰 How much did I spend this month?",
      "📊 Show my category-wise breakdown.",
      "🏆 Which merchant has the highest expenses?",
    ];
  }

  if (intent === "total_spending" && monthly) {
    return [
      "📈 Show my category-wise breakdown.",
      "🏆 Which category has the highest spending?",
      "💡 Give me some saving tips.",
    ];
  }

  if (intent === "total_spending") {
    return [
      "📊 Which category did I spend the most on?",
      "💰 Show my monthly spending.",
      "🏆 Which merchant has the highest expenses?",
    ];
  }

  if (intent === "category_spending") {
    return [
      `🍔 Show my recent ${categoryName} expenses.`,
      `📅 Compare my ${categoryName} spending with last month.`,
      `💡 How can I reduce my ${categoryName} expenses?`,
    ];
  }

  if (intent === "merchant_spending") {
    return [
      "🏪 Show my top five merchants.",
      "💰 How much did I spend overall?",
      `📊 Compare my spending at ${merchantName} with last month.`,
    ];
  }

  if (intent === "top_merchants") {
    return [
      "📊 Show my merchant-wise breakdown.",
      "💰 How much did I spend overall?",
      "📈 Show my monthly spending.",
    ];
  }

  if (intent === "category_breakdown") {
    return [
      "💰 How much did I spend overall?",
      "🏪 Show my top five merchants.",
      "💡 Give me some saving tips.",
    ];
  }

  if (intent === "expense_count") {
    return [
      "💰 How much did I spend overall?",
      "📋 Show me my recent expenses.",
      "📊 Show my category-wise breakdown.",
    ];
  }

  if (intent === "expense_list") {
    return [
      category
        ? `💰 How much did I spend on ${categoryName}?`
        : "💰 How much did I spend this month?",
      "📊 Show my category-wise breakdown.",
      "🏆 Which merchant has the highest expenses?",
    ];
  }

  return [
    "💰 How much did I spend this month?",
    "📊 Show my category-wise breakdown.",
    "🏪 Show my top five merchants.",
  ];
};

function SuggestedQuestions({ questions, disabled, centered = false, onSelect }) {
  return (
    <div className={`mt-5 flex flex-wrap gap-2 ${centered ? "justify-center" : ""}`}>
      {questions.map((item) => (
        <button
          key={item}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(item)}
          className="rounded-full border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function ResultSummary({ result }) {
  if (Array.isArray(result)) {
    return result.length ? <div className="mt-3 space-y-2">{result.map((item, index) => <div key={`${item._id || item.date}-${index}`} className="rounded-lg border border-slate-200 bg-white p-3 text-xs"><div className="flex justify-between gap-3"><span className="font-semibold text-slate-800">{item.merchant || item.description || item.category || item._id || "Transaction"}</span><Amount value={item.amount ?? item.total} className="font-bold text-slate-900" /></div><p className="mt-1 text-slate-500">{item.category ? `${item.category}${item.subcategory ? ` / ${item.subcategory}` : ""} · ` : ""}{item.date ? formatDate(item.date) : item.count !== undefined ? `${item.count} transaction${item.count === 1 ? "" : "s"}` : ""}</p></div>)}</div> : <p className="mt-2 text-xs text-slate-500">No matching transactions were found.</p>;
  }
  if (!result || typeof result !== "object") return null;
  if (Array.isArray(result) === false && result.total !== undefined) {
    return <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-600">Backend result: <Amount value={result.total} className="font-bold text-slate-900" /> across {result.count} transaction{result.count === 1 ? "" : "s"}.</p>;
  }
  if (result.count !== undefined) return <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-slate-600">{result.count} matching transaction{result.count === 1 ? "" : "s"}.</p>;
  return null;
}

export default function AskExpenses() {
  const [messages, setMessages] = useState([{
    id: "welcome",
    role: "assistant",
    welcome: true,
    suggestions,
  }]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { remainingSeconds, startCooldown } = useAiCooldown();
  const bottomRef = useRef(null);

  const send = async (nextQuestion) => {
    const text = (nextQuestion || question).trim();
    if (!text || loading || remainingSeconds > 0) return;
    setQuestion("");
    setError("");
    setMessages((current) => [...current, { id: `${Date.now()}-user`, role: "user", text }]);
    setLoading(true);
    try {
      const response = await askExpenses(text);
      const answerData = response.data.data;
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: "assistant",
        data: answerData,
        suggestions: getContextualSuggestions(answerData),
      }]);
    } catch (requestError) {
      const message = requestError.response?.status === 429
        ? (startCooldown(getRetryAfterSeconds(requestError)), getAiRateLimitMessage(requestError))
        : errorMessage(requestError, "Could not answer that question.");
      setError(message);
      setMessages((current) => [...current, { id: `${Date.now()}-assistant-error`, role: "assistant", error: message }]);
    } finally {
      setLoading(false);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 40);
    }
  };

  return (
    <>
      <PageHeading eyebrow="Ask your expenses" title="A conversation with your data" description="Ask about your recorded spending or get general personal-finance guidance." />
      <Card className="mx-auto max-w-4xl !p-0">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white"><Bot className="h-5 w-5" /></div><div><h2 className="text-sm font-bold text-slate-900">Jarvis assistant</h2><p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Ready to help</p></div></div>
        <div className="min-h-[350px] space-y-5 px-4 py-5 sm:px-6">
          {messages.map((message) => {
            if (message.role === "user") {
              return <div key={message.id} className="flex justify-end gap-2.5"><div className="max-w-[85%] rounded-2xl rounded-tr-md bg-indigo-600 px-4 py-3 text-sm leading-6 text-white">{message.text}</div><div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-100 text-indigo-600"><UserRound className="h-4 w-4" /></div></div>;
            }

            if (message.welcome) {
              return (
                <div key={message.id} className="mx-auto max-w-xl py-7 text-center">
                  <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Sparkles className="h-5 w-5" /></div>
                  <h3 className="font-semibold text-slate-900">What would you like to know?</h3>
                  <p className="mt-1 text-sm text-slate-500">Try a question or choose a suggestion below.</p>
                  <SuggestedQuestions questions={message.suggestions} disabled={loading || remainingSeconds > 0} centered onSelect={send} />
                </div>
              );
            }

            return (
              <div key={message.id} className="flex items-start gap-2.5">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-600"><Bot className="h-4 w-4" /></div>
                <div className="max-w-[90%] rounded-2xl rounded-tl-md bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700">
                  {message.error ? <p>{message.error}</p> : <>
                    <p className={`font-medium text-slate-900 ${message.data.filters?.classification === "general_finance" ? "whitespace-pre-line" : ""}`}>{message.data.aiInsights?.answer}</p>
                    {message.data.aiInsights?.observation && <p className="mt-2 text-slate-600"><span className="font-semibold text-slate-700">Observation:</span> {message.data.aiInsights.observation}</p>}
                    {message.data.aiInsights?.suggestion && <p className="mt-2 text-slate-600"><span className="font-semibold text-slate-700">Suggestion:</span> {message.data.aiInsights.suggestion}</p>}
                    <ResultSummary result={message.data.result} />
                    <SuggestedQuestions questions={message.suggestions} disabled={loading || remainingSeconds > 0} onSelect={send} />
                  </>}
                </div>
              </div>
            );
          })}
          {loading && <div className="flex items-center gap-2.5"><div className="grid h-8 w-8 place-items-center rounded-full bg-violet-100 text-violet-600"><Bot className="h-4 w-4" /></div><div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500"><span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-indigo-500" />Looking at your expense records…</div></div>}
          <div ref={bottomRef} />
        </div>
        {error && <p role="status" className="px-5 pb-2 text-xs text-rose-600">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-slate-100 p-4 sm:p-5"><Field label="Your question" aria-label="Your question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about spending or personal finance…" className="flex-1" /><Button type="submit" aria-label={remainingSeconds > 0 ? `Try again in ${remainingSeconds} seconds` : "Send question"} disabled={loading || remainingSeconds > 0 || !question.trim()} className="!h-11 !w-11 !px-0">{remainingSeconds > 0 ? <span className="text-[10px]">{remainingSeconds}</span> : <Send className="h-4 w-4" />}</Button></form>
      </Card>
    </>
  );
}
