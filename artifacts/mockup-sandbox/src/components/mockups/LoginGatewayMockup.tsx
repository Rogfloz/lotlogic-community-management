import { useState } from "react";

export default function LoginGatewayMockup() {
  const [tab, setTab] = useState<"staff" | "resident">("staff");

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", fontFamily: "system-ui, sans-serif", position: "relative" }}>
      {/* Back link */}
      <a style={{ position: "absolute", top: "1.5rem", left: "2rem", color: "rgba(255,255,255,0.45)", fontSize: 13, cursor: "pointer", textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}>
        ← Back to home
      </a>

      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, margin: "0 auto 1rem" }}>🏘️</div>
          <div style={{ fontWeight: 800, color: "#fff", fontSize: 22, letterSpacing: "-0.01em" }}>LotLogic</div>
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 4 }}>Community Management Engine</div>
        </div>

        {/* Card */}
        <div style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, padding: "2rem", backdropFilter: "blur(12px)", boxShadow: "0 25px 50px rgba(0,0,0,0.5)" }}>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: 4, marginBottom: "1.75rem" }}>
            {(["staff", "resident"] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  flex: 1, padding: "0.5rem", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all 0.15s",
                  background: tab === t ? "#6366f1" : "transparent",
                  color: tab === t ? "#fff" : "rgba(255,255,255,0.4)",
                  boxShadow: tab === t ? "0 2px 8px rgba(99,102,241,0.4)" : "none",
                }}
              >
                {t === "staff" ? "Staff Login" : "Resident Login"}
              </button>
            ))}
          </div>

          <h2 style={{ color: "#fff", fontWeight: 700, fontSize: 18, marginBottom: "1.25rem" }}>
            {tab === "staff" ? "Sign in to Staff Portal" : "Sign in to Resident Portal"}
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label style={{ display: "block", color: "rgba(255,255,255,0.6)", fontSize: 12, fontWeight: 600, marginBottom: 6, letterSpacing: "0.04em" }}>EMAIL ADDRESS</label>
              <input type="email" placeholder="you@example.com" style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.07)", color: "#fff", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", color: "rgba(255,255,255,0.6)", fontSize: 12, fontWeight: 600, marginBottom: 6, letterSpacing: "0.04em" }}>PASSWORD</label>
              <input type="password" placeholder="••••••••" style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.07)", color: "#fff", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
              <span style={{ color: "#818cf8", fontSize: 12, cursor: "pointer", marginTop: 6, display: "inline-block" }}>Forgot password?</span>
            </div>
          </div>

          <button style={{ width: "100%", marginTop: "1.5rem", padding: "0.85rem", background: "#6366f1", color: "#fff", border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.4)" }}>
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
