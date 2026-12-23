export default function LandingPageMockup() {
  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)", fontFamily: "system-ui, sans-serif" }}>
      {/* Nav */}
      <nav style={{ padding: "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏘️</div>
          <div>
            <div style={{ fontWeight: 700, color: "#fff", fontSize: 16, letterSpacing: "0.02em" }}>LotLogic</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", letterSpacing: "0.05em" }}>Community Management Engine</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span style={{ border: "1.5px solid rgba(255,255,255,0.25)", color: "rgba(255,255,255,0.8)", borderRadius: 10, padding: "0.4rem 1rem", fontSize: 13, cursor: "pointer" }}>Resident Portal</span>
          <span style={{ background: "#6366f1", color: "#fff", borderRadius: 10, padding: "0.4rem 1rem", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Staff Login →</span>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign: "center", padding: "5rem 2rem 3rem", maxWidth: 700, margin: "0 auto" }}>
        <div style={{ display: "inline-block", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", borderRadius: 100, padding: "0.3rem 1rem", fontSize: 12, color: "#a5b4fc", marginBottom: "1.5rem", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
          Park Management Platform
        </div>
        <h1 style={{ fontSize: "clamp(2.2rem, 5vw, 3.5rem)", fontWeight: 800, color: "#fff", lineHeight: 1.15, marginBottom: "1.25rem", letterSpacing: "-0.02em" }}>
          The Command Center<br />for Your Community
        </h1>
        <p style={{ fontSize: 17, color: "rgba(255,255,255,0.55)", lineHeight: 1.65, marginBottom: "2.5rem", maxWidth: 520, margin: "0 auto 2.5rem" }}>
          LotLogic gives park managers and residents one elegant platform to handle sites, payments, work orders, and communications — all in one place.
        </p>
        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
          <button style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 12, padding: "0.9rem 2rem", fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 20px rgba(99,102,241,0.4)" }}>
            Staff Portal →
          </button>
          <button style={{ background: "transparent", color: "rgba(255,255,255,0.85)", border: "2px solid rgba(255,255,255,0.25)", borderRadius: 12, padding: "0.9rem 2rem", fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
            Resident Portal →
          </button>
        </div>
      </div>

      {/* Feature strip */}
      <div style={{ maxWidth: 860, margin: "3rem auto", padding: "0 2rem" }}>
        <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "2rem", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
          {[
            { icon: "🗺️", label: "Site Management" },
            { icon: "💳", label: "Payments" },
            { icon: "🔧", label: "Work Orders" },
            { icon: "💬", label: "Messaging" },
            { icon: "🤖", label: "AI Assistant" },
            { icon: "📍", label: "GPS Map" },
          ].map(f => (
            <div key={f.label} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ fontSize: 22 }}>{f.icon}</span>
              <span style={{ color: "rgba(255,255,255,0.75)", fontSize: 14, fontWeight: 500 }}>{f.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "1.5rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: 860, margin: "0 auto" }}>
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>© 2026 LotLogic · Sunrise Estates · Maplewood Park</span>
        <span style={{ color: "#6366f1", fontSize: 13, cursor: "pointer", textDecoration: "underline" }}>Resident Portal Login</span>
      </div>
    </div>
  );
}
