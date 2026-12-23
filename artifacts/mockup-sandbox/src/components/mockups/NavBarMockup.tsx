export default function NavBarMockup() {
  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "system-ui, sans-serif" }}>
      {/* The nav bar being designed */}
      <header style={{ background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "0 2rem", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🏘️</div>
          <span style={{ fontWeight: 700, color: "#1e293b", fontSize: 16 }}>LotLogic</span>
        </div>

        {/* Center nav links */}
        <nav style={{ display: "flex", gap: "0.25rem" }}>
          {["Dashboard", "Sites", "Residents", "Payments"].map(label => (
            <a key={label} style={{ padding: "0.5rem 0.875rem", borderRadius: 8, color: "#64748b", fontSize: 13, fontWeight: 500, cursor: "pointer", textDecoration: "none" }}>
              {label}
            </a>
          ))}
          <a style={{ padding: "0.5rem 0.875rem", borderRadius: 8, background: "#eef2ff", color: "#4f46e5", fontSize: 13, fontWeight: 600, cursor: "pointer", textDecoration: "none" }}>
            Work Orders
          </a>
        </nav>

        {/* Right side — ghost Resident Portal button */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {/* Ghost button — the key design element */}
          <a style={{
            border: "1.5px solid #6366f1",
            color: "#6366f1",
            borderRadius: 10,
            padding: "0.4rem 1rem",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            textDecoration: "none",
            background: "transparent",
            letterSpacing: "0.01em",
          }}>
            Resident Portal
          </a>

          {/* User avatar */}
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", color: "#6366f1", fontWeight: 700, fontSize: 13 }}>
            JD
          </div>
        </div>
      </header>

      {/* Annotation callout */}
      <div style={{ maxWidth: 700, margin: "3rem auto", padding: "0 2rem" }}>
        <div style={{ background: "#fff", border: "2px dashed #c7d2fe", borderRadius: 16, padding: "1.5rem 2rem", position: "relative" }}>
          <div style={{ position: "absolute", top: -12, left: 20, background: "#6366f1", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 6, padding: "2px 10px", letterSpacing: "0.06em", textTransform: "uppercase" }}>Design Note</div>
          <p style={{ color: "#475569", fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            The <strong style={{ color: "#4f46e5" }}>Resident Portal</strong> ghost button appears in the top-right of the staff nav bar — visible to admins so they can quickly switch to the resident view or share the link with residents. Outlined style (not filled) so it doesn't compete with primary actions.
          </p>
        </div>

        <div style={{ marginTop: "2rem", background: "#fafafa", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.25rem 1.5rem" }}>
          <p style={{ color: "#94a3b8", fontSize: 12, margin: 0, textTransform: "uppercase", fontWeight: 600, letterSpacing: "0.06em", marginBottom: "0.75rem" }}>Color reference</p>
          <div style={{ display: "flex", gap: "1rem" }}>
            {[
              { name: "Primary / Indigo", hex: "#6366f1", bg: "#6366f1" },
              { name: "Ghost border", hex: "#6366f1", bg: "transparent", border: "1.5px solid #6366f1" },
              { name: "Active nav bg", hex: "#eef2ff", bg: "#eef2ff" },
            ].map(s => (
              <div key={s.name} style={{ textAlign: "center" }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: s.bg, border: s.border, marginBottom: 6 }} />
                <div style={{ fontSize: 11, color: "#64748b" }}>{s.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
