import { useLocation } from "wouter";
import { MapPin, CreditCard, Wrench, MessageSquare, Bot, Map, ArrowRight } from "lucide-react";

const FEATURES = [
  { icon: MapPin, label: "Site Management" },
  { icon: CreditCard, label: "Payments" },
  { icon: Wrench, label: "Work Orders" },
  { icon: MessageSquare, label: "Messaging" },
  { icon: Bot, label: "AI Assistant" },
  { icon: Map, label: "GPS Utility Map" },
];

export default function LandingPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0f172a 100%)" }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-10 py-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}images/logo.png`}
            alt="LotLogic"
            className="w-9 h-9 rounded-xl bg-white/10 p-1"
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
          <div>
            <div className="font-bold text-white text-[15px] leading-tight tracking-wide">LotLogic</div>
            <div className="text-[10px] text-white/40 leading-tight tracking-wider">Community Management Engine</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/login?role=resident")}
            className="border border-white/25 text-white/80 hover:border-indigo-400 hover:text-indigo-300 rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
          >
            Resident Portal
          </button>
          <button
            onClick={() => navigate("/login")}
            className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-4 py-2 text-sm font-bold transition-colors shadow-lg shadow-indigo-900/40"
          >
            Staff Login →
          </button>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16 md:py-24">
        <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/25 rounded-full px-4 py-1.5 text-xs text-indigo-300 font-semibold uppercase tracking-widest mb-8">
          Park Management Platform
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-[1.12] tracking-tight mb-6 max-w-2xl">
          The Command Center<br />for Your Community
        </h1>

        <p className="text-white/50 text-lg leading-relaxed mb-10 max-w-xl">
          LotLogic gives park managers and residents one elegant platform to handle sites, payments, work orders, and communications — all in one place.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate("/login")}
            className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl px-8 py-4 text-base transition-all shadow-xl shadow-indigo-900/50 hover:shadow-indigo-700/40 hover:-translate-y-0.5"
          >
            Staff Portal
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate("/login?role=resident")}
            className="flex items-center justify-center gap-2 bg-transparent border-2 border-white/20 hover:border-white/40 text-white/85 hover:text-white font-semibold rounded-2xl px-8 py-4 text-base transition-all hover:-translate-y-0.5"
          >
            Resident Portal
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      {/* Feature strip */}
      <section className="px-6 md:px-10 pb-12 max-w-4xl mx-auto w-full">
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6 md:p-8">
          <p className="text-white/30 text-xs font-semibold uppercase tracking-widest text-center mb-6">Everything you need to run a modern park</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 group">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-indigo-400" />
                </div>
                <span className="text-white/70 text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] px-6 md:px-10 py-5">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-white/25 text-xs">© {new Date().getFullYear()} LotLogic · All parks managed</p>
          <button
            onClick={() => navigate("/login?role=resident")}
            className="text-indigo-400 hover:text-indigo-300 text-sm font-medium underline underline-offset-2 transition-colors"
          >
            Resident Portal Login
          </button>
        </div>
      </footer>
    </div>
  );
}
