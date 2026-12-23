import { useState, useRef } from "react";
import { useAuth } from "../lib/useAuth";
import {
  useListResidents, useListMessages, useListAnnouncements,
  useListPayments, useSendMessage, useCreateWorkOrder, useListWorkOrders,
  getListWorkOrdersQueryKey, getListPaymentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Home, MessageSquare, Megaphone, CreditCard, LogOut, Send, User, Wrench, Plus, Camera, CheckCircle2, Clock, AlertTriangle, X } from "lucide-react";
import PayWithCardModal from "../components/PayWithCardModal";

const CATEGORIES = [
  { value: "general",     label: "General" },
  { value: "plumbing",    label: "Plumbing" },
  { value: "electrical",  label: "Electrical" },
  { value: "structural",  label: "Structural" },
  { value: "landscaping", label: "Landscaping" },
  { value: "pest_control",label: "Pest Control" },
];

type Tab = "home" | "messages" | "announcements" | "payments" | "maintenance";

export default function ResidentPortal() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("home");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏘️</span>
          <div>
            <div className="font-bold text-sm leading-tight">LotLogic</div>
            <div className="text-xs text-muted-foreground">Resident Portal</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground hidden sm:block">{user?.firstName} {user?.lastName}</span>
          <button onClick={logout} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6 pb-24">
        {tab === "home"          && <HomeTab />}
        {tab === "messages"      && <MessagesTab />}
        {tab === "announcements" && <AnnouncementsTab />}
        {tab === "payments"      && <PaymentsTab />}
        {tab === "maintenance"   && <MaintenanceTab />}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border flex z-20">
        {([
          { id: "home",          icon: Home,         label: "Home" },
          { id: "messages",      icon: MessageSquare, label: "Messages" },
          { id: "announcements", icon: Megaphone,    label: "News" },
          { id: "maintenance",   icon: Wrench,       label: "Maintenance" },
          { id: "payments",      icon: CreditCard,   label: "Payments" },
        ] as { id: Tab; icon: any; label: string }[]).map(item => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors
              ${tab === item.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            <item.icon className={`w-5 h-5 ${tab === item.id ? "stroke-[2.5]" : ""}`} />
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ─── Home Tab ────────────────────────────────────────────────────────────────
function HomeTab() {
  const { user } = useAuth();
  const { data: residents = [] } = useListResidents();
  const mine = residents.find(r => r.id === user?.residentId);

  return (
    <div className="space-y-4">
      <div className="bg-primary/10 border border-primary/20 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-bold text-lg">{user?.firstName} {user?.lastName}</div>
            <div className="text-sm text-muted-foreground">{user?.email}</div>
          </div>
        </div>
      </div>

      {mine ? (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <h2 className="font-semibold text-base">Your Site Info</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <InfoRow label="Site #" value={`Site ${mine.siteId}`} />
            <InfoRow label="Status" value={mine.status.replace("_", " ")} />
            <InfoRow label="Moved In" value={new Date(mine.moveInDate).toLocaleDateString()} />
            <InfoRow label="Orientation" value={mine.orientationComplete ? "✅ Complete" : "⏳ Pending"} />
            {mine.phone && <InfoRow label="Phone" value={mine.phone} />}
            {mine.email && <InfoRow label="Email" value={mine.email} />}
          </div>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-5 text-sm text-muted-foreground text-center">
          Your resident profile hasn't been linked yet. Contact park management.
        </div>
      )}

      {/* Quick action */}
      <button
        onClick={() => {
          // Trigger maintenance tab — easiest via a custom event
          document.dispatchEvent(new CustomEvent("axion:switch-tab", { detail: "maintenance" }));
        }}
        className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-2xl py-4 font-semibold text-base shadow-md hover:bg-primary/90 transition-colors"
      >
        <Wrench className="w-5 h-5" />
        Submit Maintenance Request
      </button>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">{label}</div>
      <div className="font-medium capitalize">{value}</div>
    </div>
  );
}

// ─── Maintenance Tab ──────────────────────────────────────────────────────────
function MaintenanceTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: residents = [] } = useListResidents();
  const { data: orders = [], isLoading } = useListWorkOrders();
  const createWO = useCreateWorkOrder({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListWorkOrdersQueryKey() }) }
  });

  const mine = residents.find(r => r.id === user?.residentId);
  const myOrders = orders
    .filter((o: any) => o.siteId === mine?.siteId)
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", category: "general", priority: "medium", photoUrl: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(file);
    });

  const handlePhotoChange = async (file: File) => {
    const url = await fileToBase64(file);
    setForm(f => ({ ...f, photoUrl: url }));
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim() || !mine) return;
    setSubmitting(true);
    await createWO.mutateAsync({
      data: {
        siteId: mine.siteId,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category as any,
        priority: form.priority as any,
        photoUrl: form.photoUrl || null,
      }
    });
    setSubmitting(false);
    setSubmitted(true);
    setShowForm(false);
    setForm({ title: "", description: "", category: "general", priority: "medium", photoUrl: "" });
    setTimeout(() => setSubmitted(false), 4000);
  };

  const statusIcon = (status: string) => {
    if (status === "complete") return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    if (status === "in_progress") return <Clock className="w-4 h-4 text-amber-500" />;
    return <AlertTriangle className="w-4 h-4 text-blue-500" />;
  };

  const statusLabel = (s: string) => s.replace(/_/g, " ");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Maintenance Requests</h2>
        {mine && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground rounded-xl px-4 py-2 text-sm font-semibold shadow hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" /> New Request
          </button>
        )}
      </div>

      {/* Success toast */}
      {submitted && (
        <div className="flex items-center gap-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Your maintenance request was submitted! We'll be in touch soon.</span>
        </div>
      )}

      {/* Create form */}
      {showForm && (
        <div className="bg-card border-2 border-primary/30 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-base flex items-center gap-2">
              <Wrench className="w-4 h-4 text-primary" /> New Maintenance Request
            </h3>
            <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">
                What's the problem? *
              </label>
              <input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Leaking faucet in bathroom"
                className="w-full px-4 py-3 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Urgency</label>
                <select
                  value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="low">Low — Not urgent</option>
                  <option value="medium">Medium — Soon</option>
                  <option value="high">High — ASAP</option>
                  <option value="emergency">Emergency — Right now</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">
                Describe the issue *
              </label>
              <textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Please give as much detail as possible — when did it start, how bad is it, etc."
                rows={4}
                className="w-full px-4 py-3 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {/* Photo upload */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">
                Photo (optional)
              </label>
              {form.photoUrl ? (
                <div className="relative">
                  <img src={form.photoUrl} alt="Attached" className="w-full rounded-xl object-cover max-h-40" />
                  <button
                    onClick={() => setForm(f => ({ ...f, photoUrl: "" }))}
                    className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => photoRef.current?.click()}
                  className="w-full border-2 border-dashed border-border rounded-xl py-5 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <Camera className="w-5 h-5" />
                  <span className="text-sm">Tap to add a photo</span>
                </button>
              )}
              <input
                ref={photoRef} type="file" accept="image/*" className="hidden"
                onChange={e => e.target.files?.[0] && handlePhotoChange(e.target.files[0])}
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!form.title.trim() || !form.description.trim() || submitting || !mine}
            className="w-full bg-primary text-primary-foreground font-semibold rounded-xl py-3.5 text-sm disabled:opacity-50 transition-colors hover:bg-primary/90 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</>
            ) : (
              <><Wrench className="w-4 h-4" /> Submit Request</>
            )}
          </button>
          {!mine && (
            <p className="text-xs text-muted-foreground text-center">Your resident profile must be linked before submitting.</p>
          )}
        </div>
      )}

      {/* Existing requests */}
      {isLoading ? (
        <div className="py-8 text-center text-muted-foreground text-sm">Loading your requests…</div>
      ) : myOrders.length === 0 && !showForm ? (
        <div className="py-10 text-center text-muted-foreground">
          <Wrench className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No maintenance requests yet</p>
          <p className="text-sm mt-1">Tap "New Request" to report an issue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {myOrders.length > 0 && <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Your Requests</h3>}
          {myOrders.map((order: any) => (
            <div key={order.id} className="bg-card border border-border rounded-2xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {statusIcon(order.status)}
                  <span className="font-semibold text-sm">{order.title}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 capitalize
                  ${order.priority === "emergency" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                    order.priority === "high" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                    "bg-muted text-muted-foreground"}`}>
                  {order.priority}
                </span>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{order.description}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="capitalize font-medium">{statusLabel(order.status)}</span>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
              {order.closedBy && (
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Closed by {order.closedBy}
                </div>
              )}
              {order.techNotes && (
                <div className="bg-muted/50 rounded-lg px-3 py-2 text-xs text-foreground border border-border/50">
                  <span className="font-semibold text-muted-foreground">Tech note: </span>{order.techNotes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Messages Tab ─────────────────────────────────────────────────────────────
function MessagesTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: messages = [], isLoading } = useListMessages();
  const createMessage = useSendMessage();
  const [text, setText] = useState("");
  const { data: residents = [] } = useListResidents();
  const mine = residents.find(r => r.id === user?.residentId);

  const myMessages = messages.filter(m =>
    m.senderId === user?.residentId || m.recipientId === user?.residentId
  );

  const handleSend = async () => {
    if (!text.trim() || !mine) return;
    await createMessage.mutateAsync({
      data: {
        senderId: mine.id,
        recipientId: 0,
        subject: "Message from resident",
        body: text.trim(),
        parkId: mine.parkId,
      } as any
    });
    setText("");
    qc.invalidateQueries({ queryKey: ["listMessages"] });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      <h2 className="font-semibold text-lg mb-3">Messages with Management</h2>
      <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0">
        {isLoading ? (
          <p className="text-muted-foreground text-sm text-center py-8">Loading…</p>
        ) : myMessages.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-8">No messages yet. Send one below!</p>
        ) : (
          myMessages.map(m => {
            const isFromMe = m.senderId === user?.residentId;
            return (
              <div key={m.id} className={`flex ${isFromMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm
                  ${isFromMe ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border rounded-tl-sm"}`}>
                  <p>{m.body}</p>
                  <p className={`text-xs mt-1 ${isFromMe ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {new Date(m.sentAt).toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
      {mine ? (
        <div className="flex gap-2">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Type a message…"
            className="flex-1 px-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            onClick={handleSend}
            disabled={!text.trim() || createMessage.isPending}
            className="bg-primary text-primary-foreground px-4 py-2.5 rounded-xl disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground text-center">Link your resident profile to send messages.</p>
      )}
    </div>
  );
}

// ─── Announcements Tab ────────────────────────────────────────────────────────
function AnnouncementsTab() {
  const { data: announcements = [], isLoading } = useListAnnouncements();
  return (
    <div>
      <h2 className="font-semibold text-lg mb-4">Park Announcements</h2>
      {isLoading ? (
        <p className="text-muted-foreground text-center py-8">Loading…</p>
      ) : announcements.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No announcements yet.</p>
      ) : (
        <div className="space-y-3">
          {[...announcements].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(a => (
            <div key={a.id} className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-sm">{a.title}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0
                  ${a.priority === "urgent" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                    a.priority === "important" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                    "bg-muted text-muted-foreground"}`}>
                  {a.priority}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{a.body}</p>
              <p className="text-xs text-muted-foreground mt-2">{new Date(a.createdAt).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Payments Tab ─────────────────────────────────────────────────────────────
function PaymentsTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: allPayments = [], isLoading } = useListPayments();
  const { data: residents = [] } = useListResidents();
  const mine = residents.find(r => r.id === user?.residentId);

  const myPayments = allPayments.filter(p => p.residentId === user?.residentId);
  const balance = myPayments.reduce((sum, p) => {
    if (p.status === "paid") return sum;
    return sum + Number(p.amount);
  }, 0);

  const oldestUnpaid = [...myPayments]
    .filter(p => p.status !== "paid")
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];

  const [payingId, setPayingId] = useState<number | null>(null);
  const payingPayment = myPayments.find(p => p.id === payingId);

  const handlePaid = () => {
    qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
    setPayingId(null);
  };

  return (
    <div>
      <h2 className="font-semibold text-lg mb-4">Your Payments</h2>
      {mine && (
        <div className={`rounded-2xl p-5 mb-4 border ${balance > 0 ? "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800" : "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800"}`}>
          <div className={`text-2xl font-bold ${balance > 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
            {balance > 0 ? `$${balance.toFixed(2)} Due` : "All Paid Up ✓"}
          </div>
          <div className={`text-sm mt-0.5 ${balance > 0 ? "text-red-600 dark:text-red-500" : "text-emerald-600 dark:text-emerald-500"}`}>
            {balance > 0 ? "Pay your balance securely with credit or debit card" : "No outstanding balance"}
          </div>
          {balance > 0 && oldestUnpaid && (
            <button
              onClick={() => setPayingId(oldestUnpaid.id)}
              className="mt-3 w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold shadow hover:bg-primary/90"
            >
              <CreditCard className="w-4 h-4" />
              Pay ${Number(oldestUnpaid.amount).toFixed(2)} Now
            </button>
          )}
        </div>
      )}
      {isLoading ? (
        <p className="text-muted-foreground text-center py-8">Loading…</p>
      ) : myPayments.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No payment history yet.</p>
      ) : (
        <div className="space-y-2">
          {[...myPayments].sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()).map(p => (
            <div key={p.id} className="bg-card border border-border rounded-xl px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium capitalize">{p.type.replace(/_/g, " ")}</div>
                  <div className="text-xs text-muted-foreground">Due {new Date(p.dueDate).toLocaleDateString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">${Number(p.amount).toFixed(2)}</div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full
                    ${p.status === "paid" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                      p.status === "overdue" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"}`}>
                    {p.status}
                  </span>
                </div>
              </div>
              {p.status !== "paid" && (
                <button
                  onClick={() => setPayingId(p.id)}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg py-2 text-xs font-semibold"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Pay with Card
                </button>
              )}
              {p.status === "paid" && p.paidAt && (
                <div className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Paid {new Date(p.paidAt).toLocaleDateString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {payingPayment && (
        <PayWithCardModal
          payment={{
            id: payingPayment.id,
            type: payingPayment.type,
            amount: Number(payingPayment.amount),
            dueDate: payingPayment.dueDate,
          }}
          onClose={() => setPayingId(null)}
          onPaid={handlePaid}
        />
      )}
    </div>
  );
}
