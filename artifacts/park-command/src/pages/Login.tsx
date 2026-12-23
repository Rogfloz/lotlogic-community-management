import { useState, useEffect, FormEvent } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../lib/useAuth";

type LoginTab = "staff" | "resident";
type Mode = "login" | "forgot" | "forgot-sent";

export default function Login() {
  const { login } = useAuth();
  const [, navigate] = useLocation();

  const [tab, setTab] = useState<LoginTab>("staff");
  const [mode, setMode] = useState<Mode>("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("role") === "resident") setTab("resident");
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email, password);
    if (result.error) setError(result.error);
    setLoading(false);
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setForgotError("");
    setForgotLoading(true);
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      await fetch(`${base}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      setMode("forgot-sent");
    } catch {
      setForgotError("Something went wrong. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 relative"
      style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0f172a 100%)" }}
    >
      {/* Back link */}
      <button
        onClick={() => navigate("/")}
        className="absolute top-5 left-6 flex items-center gap-1.5 text-white/40 hover:text-white/80 text-sm transition-colors"
      >
        ← Back to home
      </button>

      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-900/60">
            <span className="text-2xl">🏘️</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">LotLogic</h1>
          <p className="text-white/40 text-sm mt-1">Community Management Engine</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-6 shadow-2xl"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)", backdropFilter: "blur(16px)" }}
        >
          {mode === "login" && (
            <>
              {/* Tab toggle */}
              <div className="flex gap-1 rounded-xl p-1 mb-6" style={{ background: "rgba(0,0,0,0.3)" }}>
                {(["staff", "resident"] as LoginTab[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setTab(t); setError(""); }}
                    className="flex-1 py-2 rounded-[10px] text-sm font-semibold transition-all"
                    style={{
                      background: tab === t ? "#6366f1" : "transparent",
                      color: tab === t ? "#fff" : "rgba(255,255,255,0.38)",
                      boxShadow: tab === t ? "0 2px 8px rgba(99,102,241,0.45)" : "none",
                    }}
                  >
                    {t === "staff" ? "Staff Login" : "Resident Login"}
                  </button>
                ))}
              </div>

              <h2 className="text-white font-bold text-[17px] mb-5">
                {tab === "staff" ? "Sign in to Staff Portal" : "Sign in to Resident Portal"}
              </h2>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.11)" }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.11)" }}
                  />
                  <button
                    type="button"
                    onClick={() => { setMode("forgot"); setForgotEmail(email); setForgotError(""); }}
                    className="mt-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded-xl text-sm text-red-400" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-sm transition-colors shadow-lg shadow-indigo-900/40"
                >
                  {loading ? "Signing in…" : "Sign In"}
                </button>
              </form>
            </>
          )}

          {mode === "forgot" && (
            <>
              <button
                type="button"
                onClick={() => setMode("login")}
                className="flex items-center gap-1 text-sm text-white/40 hover:text-white/70 mb-4 -mt-1 transition-colors"
              >
                ← Back to sign in
              </button>
              <h2 className="text-white font-bold text-[17px] mb-2">Reset your password</h2>
              <p className="text-sm text-white/45 mb-5">
                Enter your email and we'll send you a link to reset your password.
              </p>
              <form onSubmit={handleForgot} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Email address</label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.11)" }}
                  />
                </div>

                {forgotError && (
                  <div className="p-3 rounded-xl text-sm text-red-400" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}>
                    {forgotError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-sm transition-colors shadow-lg shadow-indigo-900/40"
                >
                  {forgotLoading ? "Sending…" : "Send Reset Link"}
                </button>
              </form>
            </>
          )}

          {mode === "forgot-sent" && (
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(34,197,94,0.12)" }}>
                <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-white font-bold text-[17px] mb-2">Check your email</h2>
              <p className="text-sm text-white/45 mb-5">
                If <span className="font-medium text-white/70">{forgotEmail}</span> is associated with an account, you'll receive a reset link shortly.
              </p>
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Back to sign in
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-white/25 mt-6">
          Don't have an account? Contact your park manager.
        </p>
      </div>
    </div>
  );
}
