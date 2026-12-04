import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Wallet } from "lucide-react";
import { register } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../utils/format";
import { Button, Field, Notice } from "../components/ui";

function AuthShell({ title, description, children, footer }) {
  return (
    <main className="flex min-h-screen bg-[#f7f8fc]">
      <section className="hidden flex-1 flex-col justify-between overflow-hidden bg-[#10152e] p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500"><Wallet className="h-5 w-5" /></div><span className="font-bold tracking-wide">Jarvis</span></div>
        <div className="relative max-w-xl"><div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" /><p className="relative mb-4 text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">A clearer view of your money</p><h2 className="relative text-5xl font-bold leading-[1.13] tracking-tight">Spend with clarity.<br /><span className="text-indigo-300">Save with purpose.</span></h2><p className="relative mt-6 max-w-md text-base leading-7 text-slate-400">One calm place to understand your spending, make better decisions, and stay in control.</p></div>
        <p className="text-xs text-slate-500">Personal finance, made thoughtful.</p>
      </section>
      <section className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-9 lg:hidden"><div className="mb-8 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><Wallet className="h-5 w-5" /></div><span className="font-bold text-slate-900">Jarvis</span></div></div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Expense studio</p><h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-7 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">{footer}</div>
        </div>
      </section>
    </main>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn({ email: values.email, password: values.password });
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" description="Sign in to pick up where you left off." footer={<>New to Jarvis? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an account</Link></>}>
      <form className="space-y-5" onSubmit={submit}>
        {error && <Notice>{error}</Notice>}
        <Field label="Email address" type="email" autoComplete="email" required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@example.com" />
        <div className="relative"><Field label="Password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder="Your password" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[37px] rounded-md p-1.5 text-slate-400 hover:text-slate-700" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
        <Button type="submit" disabled={busy} className="w-full">{busy ? "Signing in…" : "Sign in"} <ArrowRight className="h-4 w-4" /></Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (event) => setValues({ ...values, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (values.password.length < 8 || !/[a-z]/.test(values.password) || !/[A-Z]/.test(values.password) || !/[0-9]/.test(values.password)) {
      setError("Use at least 8 characters with a lowercase letter, an uppercase letter, and a number.");
      return;
    }
    setBusy(true);
    try {
      await register(values);
      setNotice("Your account is ready. Sign in to continue.");
      window.setTimeout(() => navigate("/login", { replace: true }), 900);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" description="A more thoughtful way to manage everyday spending." footer={<>Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Sign in</Link></>}>
      <form className="space-y-5" onSubmit={submit}>
        {error && <Notice>{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}
        <Field label="Full name" name="name" autoComplete="name" minLength="2" maxLength="60" required value={values.name} onChange={change} placeholder="Your name" />
        <Field label="Email address" name="email" type="email" autoComplete="email" required value={values.email} onChange={change} placeholder="you@example.com" />
        <div className="relative">
  <Field
    label="Password"
    name="password"
    type={showPassword ? "text" : "password"}
    autoComplete="new-password"
    minLength="8"
    maxLength="64"
    required
    value={values.password}
    onChange={change}
    placeholder="Create a strong password"
    hint="At least 8 characters, including uppercase, lowercase, and a number."
  />

  <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute right-3 top-[37px] rounded-md p-1.5 text-slate-400 hover:text-slate-700"
    aria-label={showPassword ? "Hide password" : "Show password"}
  >
    {showPassword ? (
      <EyeOff className="h-4 w-4" />
    ) : (
      <Eye className="h-4 w-4" />
    )}
  </button>
</div>
        <Button type="submit" disabled={busy} className="w-full">{busy ? "Creating account…" : "Create account"} <ArrowRight className="h-4 w-4" /></Button>
      </form>
    </AuthShell>
  );
}
