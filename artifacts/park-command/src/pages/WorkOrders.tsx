import { useState, useRef, useCallback } from "react";
import { useListWorkOrders, useListResidents, useListSites, useSendMessage, useCreateWorkOrder, getListWorkOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../lib/useAuth";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import {
  Hammer, Clock, CheckCircle2, AlertTriangle, X, Camera,
  User, Phone, Mail, MessageSquare, ChevronDown, Pencil,
  Save, XCircle, ImageIcon, Wrench, Shield, Search, Plus
} from "lucide-react";

const TECHS = ["Ali S", "Scott S", "Unassigned"];
const CATEGORIES = ["general", "plumbing", "electrical", "structural", "landscaping", "pest_control"];
const PRIORITIES = ["low", "medium", "high", "emergency"];
const STATUSES = ["open", "in_progress", "complete", "cancelled"];

const BASE = import.meta.env.BASE_URL ?? "/";
const apiUrl = (path: string) => `${BASE}api${path}`;

async function patchWorkOrder(id: number, data: Record<string, unknown>) {
  const res = await fetch(apiUrl(`/work-orders/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  return res.json();
}

function priorityColor(p: string) {
  return p === "emergency" ? "danger" : p === "high" ? "warning" : "default";
}
function statusColor(s: string) {
  return s === "complete" ? "success" : s === "in_progress" ? "warning" : s === "cancelled" ? "danger" : "default";
}
function statusLabel(s: string) { return s.replace(/_/g, " "); }

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function WorkOrders() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: orders = [], isLoading } = useListWorkOrders();
  const [selected, setSelected] = useState<(typeof orders)[0] | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [search, setSearch] = useState("");

  const canEdit = user?.role === "admin" || user?.role === "staff";
  const [showCreate, setShowCreate] = useState(false);

  const filtered = orders.filter(o =>
    (filterStatus === "all" || o.status === filterStatus) &&
    (filterPriority === "all" || o.priority === filterPriority) &&
    (search === "" || o.title.toLowerCase().includes(search.toLowerCase()) ||
      String(o.siteNumber).includes(search))
  );

  const counts = {
    open: orders.filter(o => o.status === "open").length,
    in_progress: orders.filter(o => o.status === "in_progress").length,
    complete: orders.filter(o => o.status === "complete").length,
    emergency: orders.filter(o => o.priority === "emergency").length,
  };

  const refresh = () => qc.invalidateQueries({ queryKey: ["listWorkOrders"] });

  return (
    <div className="flex gap-6 h-full">
      <div className="flex-1 min-w-0">
        <PageHeader title="Work Orders" description="Track, assign, and close maintenance tickets.">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search orders…"
              className="pl-9 pr-3 py-2 border border-border rounded-xl text-sm bg-card focus:ring-2 focus:ring-primary outline-none w-44"
            />
          </div>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
            className="border border-border rounded-xl px-3 py-2 text-sm bg-card focus:ring-2 focus:ring-primary outline-none">
            <option value="all">All Priority</option>
            {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="border border-border rounded-xl px-3 py-2 text-sm bg-card focus:ring-2 focus:ring-primary outline-none">
            <option value="all">All Status</option>
            {STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
          </select>
          {canEdit && (
            <Button onClick={() => setShowCreate(true)} className="py-2 px-4 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> New Work Order
            </Button>
          )}
        </PageHeader>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3 mt-4">
          {[
            { label: "Open", val: counts.open, color: "text-blue-600" },
            { label: "In Progress", val: counts.in_progress, color: "text-amber-600" },
            { label: "Completed", val: counts.complete, color: "text-emerald-600" },
            { label: "Emergency", val: counts.emergency, color: "text-red-600" },
          ].map(s => (
            <div key={s.label} className="bg-card border border-border rounded-xl p-3 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.val}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className={`grid gap-4 mt-5 ${selected ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
          {isLoading && [...Array(6)].map((_, i) => <div key={i} className="h-40 bg-muted animate-pulse rounded-2xl" />)}
          {filtered.map(order => (
            <button key={order.id} onClick={() => setSelected(s => s?.id === order.id ? null : order)}
              className={`text-left rounded-2xl border transition-all duration-200 overflow-hidden group
                ${selected?.id === order.id
                  ? "border-primary ring-2 ring-primary/30 shadow-lg shadow-primary/10"
                  : "border-border bg-card hover:border-primary/40 hover:shadow-lg"}`}>
              <div className="p-4 border-b border-border">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={priorityColor(order.priority) as any}>{order.priority.toUpperCase()}</Badge>
                  <Badge variant={statusColor(order.status) as any}>{statusLabel(order.status)}</Badge>
                  {order.closedBy && <span className="ml-auto text-xs text-emerald-600 font-medium flex items-center gap-1"><Shield className="w-3 h-3"/>Verified</span>}
                </div>
                <h3 className={`font-semibold line-clamp-1 transition-colors ${selected?.id === order.id ? "text-primary" : "group-hover:text-primary"}`}>
                  {order.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Site #{order.siteNumber} · {order.category}</p>
              </div>
              <div className="p-4 bg-muted/20 space-y-2">
                <p className="text-sm text-muted-foreground line-clamp-2">{order.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Hammer className="w-3 h-3"/>{order.assignedTo || "Unassigned"}</span>
                  <div className="flex items-center gap-2">
                    {order.photoUrl && <span className="flex items-center gap-1 text-primary"><ImageIcon className="w-3 h-3"/>Photo</span>}
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
          {!isLoading && filtered.length === 0 && (
            <div className="col-span-3 text-center py-16 text-muted-foreground">No work orders match your filters.</div>
          )}
        </div>
      </div>

      {/* Detail pane — desktop */}
      {selected && (
        <div className="hidden lg:block w-[26rem] shrink-0">
          <WorkOrderDetail
            key={selected.id}
            order={selected}
            canEdit={canEdit}
            onClose={() => setSelected(null)}
            onUpdated={updated => { setSelected(updated); refresh(); }}
          />
        </div>
      )}

      {/* Mobile overlay */}
      {selected && (
        <div className="lg:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end">
          <div className="w-full max-h-[92vh] overflow-y-auto bg-background rounded-t-2xl border-t border-border shadow-2xl">
            <WorkOrderDetail
              key={selected.id}
              order={selected}
              canEdit={canEdit}
              onClose={() => setSelected(null)}
              onUpdated={updated => { setSelected(updated); refresh(); }}
            />
          </div>
        </div>
      )}

      {/* Create Work Order Modal */}
      {showCreate && (
        <CreateWorkOrderModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); refresh(); }}
        />
      )}
    </div>
  );
}

// ─── Detail Pane ─────────────────────────────────────────────────────────────
function WorkOrderDetail({
  order, canEdit, onClose, onUpdated
}: {
  order: any; canEdit: boolean;
  onClose: () => void; onUpdated: (o: any) => void;
}) {
  const { user } = useAuth();
  const { data: residents = [] } = useListResidents();
  const { data: sites = [] } = useListSites();
  const sendMsg = useSendMessage();
  const qc = useQueryClient();

  const site = sites.find(s => s.id === order.siteId);
  const resident = residents.find(r => r.siteId === order.siteId);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [showMsgTenant, setShowMsgTenant] = useState(false);
  const [showMsgOffice, setShowMsgOffice] = useState(false);
  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Edit state
  const [edit, setEdit] = useState({
    title: order.title,
    description: order.description,
    category: order.category,
    priority: order.priority,
    assignedTo: order.assignedTo ?? "",
    techNotes: order.techNotes ?? "",
    status: order.status,
  });

  const photoInputRef = useRef<HTMLInputElement>(null);
  const completedPhotoInputRef = useRef<HTMLInputElement>(null);

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(file);
    });

  const uploadProblemPhoto = async (file: File) => {
    const url = await fileToBase64(file);
    const updated = await patchWorkOrder(order.id, { photoUrl: url });
    onUpdated(updated);
  };

  const uploadCompletedPhoto = async (file: File) => {
    const url = await fileToBase64(file);
    const updated = await patchWorkOrder(order.id, { completedPhotoUrl: url });
    onUpdated(updated);
  };

  const saveEdit = async () => {
    setSaving(true);
    const updated = await patchWorkOrder(order.id, {
      ...edit,
      assignedTo: edit.assignedTo || null,
      techNotes: edit.techNotes || null,
    });
    setSaving(false);
    setEditing(false);
    onUpdated(updated);
  };

  const verifyClose = async (techName: string) => {
    const updated = await patchWorkOrder(order.id, {
      status: "complete",
      closedBy: techName,
      verifiedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });
    setShowVerify(false);
    onUpdated(updated);
  };

  const sendMessage = async (toTenant: boolean) => {
    if (!msgText.trim()) return;
    setSendingMsg(true);
    await sendMsg.mutateAsync({
      data: {
        senderId: 0,
        recipientId: resident?.id ?? 0,
        subject: `Re: Work Order #${order.id} – ${order.title}`,
        body: msgText.trim(),
        parkId: order.parkId,
      } as any
    });
    qc.invalidateQueries({ queryKey: ["listMessages"] });
    setMsgText("");
    setSendingMsg(false);
    setShowMsgTenant(false);
    setShowMsgOffice(false);
  };

  const isVerified = !!order.closedBy;

  return (
    <div className="bg-card border border-border rounded-2xl shadow-xl flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-start justify-between p-5 border-b border-border bg-muted/30 gap-3 shrink-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge variant={priorityColor(order.priority) as any}>{order.priority.toUpperCase()}</Badge>
            <Badge variant={statusColor(order.status) as any}>{statusLabel(order.status)}</Badge>
            {isVerified && (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <Shield className="w-3 h-3" /> Verified
              </span>
            )}
          </div>
          <h2 className="font-bold text-base line-clamp-2 leading-tight">
            {editing ? (
              <input value={edit.title} onChange={e => setEdit(x => ({ ...x, title: e.target.value }))}
                className="w-full font-bold text-base border border-primary rounded-lg px-2 py-1 bg-background" />
            ) : order.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">Work Order #{order.id} · Site #{order.siteNumber}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          {canEdit && !editing && (
            <button onClick={() => setEditing(true)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground" title="Edit">
              <Pencil className="w-4 h-4" />
            </button>
          )}
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">

        {/* Verified banner */}
        {isVerified && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              Verified: Work Order has been closed by {order.closedBy}
            </div>
            {order.verifiedAt && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                {new Date(order.verifiedAt).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {/* Description */}
        <Section title="Problem Description">
          {editing ? (
            <textarea value={edit.description} onChange={e => setEdit(x => ({ ...x, description: e.target.value }))}
              className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background resize-none" rows={4} />
          ) : (
            <p className="text-sm text-foreground whitespace-pre-wrap">{order.description}</p>
          )}
        </Section>

        {/* Edit fields */}
        {editing && (
          <Section title="Work Order Details">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Category</label>
                <select value={edit.category} onChange={e => setEdit(x => ({ ...x, category: e.target.value }))}
                  className="w-full mt-1 text-sm border border-border rounded-lg px-2 py-1.5 bg-background capitalize">
                  {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c.replace("_", " ")}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Priority</label>
                <select value={edit.priority} onChange={e => setEdit(x => ({ ...x, priority: e.target.value }))}
                  className="w-full mt-1 text-sm border border-border rounded-lg px-2 py-1.5 bg-background capitalize">
                  {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Status</label>
                <select value={edit.status} onChange={e => setEdit(x => ({ ...x, status: e.target.value }))}
                  className="w-full mt-1 text-sm border border-border rounded-lg px-2 py-1.5 bg-background">
                  {STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Assigned To</label>
                <select value={edit.assignedTo} onChange={e => setEdit(x => ({ ...x, assignedTo: e.target.value }))}
                  className="w-full mt-1 text-sm border border-border rounded-lg px-2 py-1.5 bg-background">
                  {TECHS.map(t => <option key={t} value={t === "Unassigned" ? "" : t}>{t}</option>)}
                </select>
              </div>
            </div>
          </Section>
        )}

        {/* Tech Notes */}
        {(canEdit || order.techNotes) && (
          <Section title="Tech Notes">
            {editing ? (
              <textarea value={edit.techNotes} onChange={e => setEdit(x => ({ ...x, techNotes: e.target.value }))}
                placeholder="Notes for the maintenance team…"
                className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background resize-none" rows={3} />
            ) : order.techNotes ? (
              <p className="text-sm text-foreground whitespace-pre-wrap">{order.techNotes}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No tech notes yet.</p>
            )}
          </Section>
        )}

        {/* Problem Photo */}
        <Section title="Problem Photo">
          {order.photoUrl ? (
            <div className="space-y-2">
              <img src={order.photoUrl} alt="Problem photo" className="w-full rounded-xl object-cover max-h-48" />
              {canEdit && (
                <button onClick={() => photoInputRef.current?.click()} className="text-xs text-primary hover:underline">
                  Replace photo
                </button>
              )}
            </div>
          ) : canEdit ? (
            <button onClick={() => photoInputRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-xl py-6 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors">
              <Camera className="w-6 h-6" />
              <span className="text-sm">Upload problem photo</span>
            </button>
          ) : (
            <p className="text-sm text-muted-foreground italic">No photo attached.</p>
          )}
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden"
            onChange={e => e.target.files?.[0] && uploadProblemPhoto(e.target.files[0])} />
        </Section>

        {/* Completed Photo */}
        {canEdit && (
          <Section title="Completion Photo">
            {order.completedPhotoUrl ? (
              <div className="space-y-2">
                <img src={order.completedPhotoUrl} alt="Completed work" className="w-full rounded-xl object-cover max-h-48" />
                <button onClick={() => completedPhotoInputRef.current?.click()} className="text-xs text-primary hover:underline">
                  Replace photo
                </button>
              </div>
            ) : (
              <button onClick={() => completedPhotoInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-xl py-6 flex flex-col items-center gap-2 text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-600 transition-colors">
                <Camera className="w-6 h-6" />
                <span className="text-sm">Upload completed work photo</span>
              </button>
            )}
            <input ref={completedPhotoInputRef} type="file" accept="image/*" className="hidden"
              onChange={e => e.target.files?.[0] && uploadCompletedPhoto(e.target.files[0])} />
          </Section>
        )}

        {/* Resident */}
        {resident && (
          <Section title="Tenant">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                {resident.firstName[0]}{resident.lastName[0]}
              </div>
              <div>
                <div className="text-sm font-semibold">{resident.firstName} {resident.lastName}</div>
                <div className="text-xs text-muted-foreground">{resident.phone}</div>
              </div>
            </div>
            {canEdit && (
              <div className="flex gap-2 mt-3">
                <button onClick={() => { setShowMsgTenant(!showMsgTenant); setShowMsgOffice(false); }}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium border border-border rounded-lg py-2 hover:border-primary/50 hover:text-primary transition-colors">
                  <MessageSquare className="w-3.5 h-3.5" /> Message Tenant
                </button>
                <button onClick={() => { setShowMsgOffice(!showMsgOffice); setShowMsgTenant(false); }}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium border border-border rounded-lg py-2 hover:border-primary/50 hover:text-primary transition-colors">
                  <MessageSquare className="w-3.5 h-3.5" /> Message Office
                </button>
              </div>
            )}
            {(showMsgTenant || showMsgOffice) && (
              <div className="mt-2 space-y-2">
                <textarea value={msgText} onChange={e => setMsgText(e.target.value)}
                  placeholder={showMsgTenant ? `Message to ${resident.firstName}…` : "Message to front office…"}
                  className="w-full text-sm border border-border rounded-lg px-3 py-2 bg-background resize-none" rows={3} />
                <button onClick={() => sendMessage(showMsgTenant)} disabled={!msgText.trim() || sendingMsg}
                  className="w-full bg-primary text-primary-foreground text-sm font-medium py-2 rounded-lg disabled:opacity-50">
                  {sendingMsg ? "Sending…" : "Send Message"}
                </button>
              </div>
            )}
          </Section>
        )}

        {/* Meta info */}
        <Section title="Details">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <MetaRow label="Category" value={order.category.replace("_", " ")} />
            <MetaRow label="Assigned" value={order.assignedTo || "Unassigned"} />
            <MetaRow label="Created" value={new Date(order.createdAt).toLocaleDateString()} />
            {order.completedAt && <MetaRow label="Completed" value={new Date(order.completedAt).toLocaleDateString()} />}
          </div>
        </Section>
      </div>

      {/* Footer actions */}
      <div className="p-4 border-t border-border shrink-0 space-y-2">
        {editing ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(false)} className="flex-1 py-2 text-sm">
              <XCircle className="w-4 h-4" /> Cancel
            </Button>
            <Button onClick={saveEdit} disabled={saving} className="flex-1 py-2 text-sm">
              <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        ) : canEdit && !isVerified ? (
          <>
            {!showVerify ? (
              <Button onClick={() => setShowVerify(true)} className="w-full py-2.5 text-sm bg-emerald-600 hover:bg-emerald-700 text-white">
                <CheckCircle2 className="w-4 h-4" /> Verify & Close Work Order
              </Button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-medium text-center text-muted-foreground">Select the tech who completed this work:</p>
                <div className="grid grid-cols-2 gap-2">
                  {["Ali S", "Scott S"].map(tech => (
                    <button key={tech} onClick={() => verifyClose(tech)}
                      className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors">
                      ✓ {tech}
                    </button>
                  ))}
                </div>
                <button onClick={() => setShowVerify(false)} className="w-full text-xs text-muted-foreground hover:text-foreground py-1">
                  Cancel
                </button>
              </div>
            )}
          </>
        ) : isVerified ? (
          <div className="text-center text-sm text-emerald-600 font-medium py-1">
            ✓ Closed by {order.closedBy}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── Create Work Order Modal ──────────────────────────────────────────────────
function CreateWorkOrderModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const qc = useQueryClient();
  const { data: sites = [] } = useListSites();
  const createWO = useCreateWorkOrder({
    mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListWorkOrdersQueryKey() }); onCreated(); } }
  });

  const [form, setForm] = useState({
    siteId: "", title: "", description: "",
    category: "general", priority: "medium", assignedTo: "", photoUrl: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = reject; r.readAsDataURL(file);
    });

  const handleSubmit = async () => {
    if (!form.siteId || !form.title.trim() || !form.description.trim()) return;
    setSubmitting(true);
    await createWO.mutateAsync({
      data: {
        siteId: Number(form.siteId),
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category as any,
        priority: form.priority as any,
        assignedTo: form.assignedTo || null,
        photoUrl: form.photoUrl || null,
      }
    });
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" /> New Work Order
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Site */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Site *</label>
            <select value={form.siteId} onChange={e => setForm(f => ({ ...f, siteId: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">Select a site…</option>
              {[...sites].sort((a, b) => String(a.siteNumber).localeCompare(String(b.siteNumber), undefined, { numeric: true }))
                .map(s => <option key={s.id} value={s.id}>Site #{s.siteNumber}</option>)}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Broken water heater"
              className="w-full px-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none" />
          </div>

          {/* Category + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Category</label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none capitalize">
                {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c.replace("_", " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Priority</label>
              <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none capitalize">
                {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Description *</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Describe the issue in detail…"
              rows={4}
              className="w-full px-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none resize-none" />
          </div>

          {/* Assign To */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Assign To</label>
            <select value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}
              className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:ring-2 focus:ring-primary outline-none">
              <option value="">Unassigned</option>
              {["Ali S", "Scott S"].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Photo */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1 block">Photo (optional)</label>
            {form.photoUrl ? (
              <div className="relative">
                <img src={form.photoUrl} alt="Attached" className="w-full rounded-xl object-cover max-h-36" />
                <button onClick={() => setForm(f => ({ ...f, photoUrl: "" }))}
                  className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1"><X className="w-3 h-3" /></button>
              </div>
            ) : (
              <button onClick={() => photoRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-xl py-5 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors">
                <Camera className="w-5 h-5" /><span className="text-sm">Attach a photo</span>
              </button>
            )}
            <input ref={photoRef} type="file" accept="image/*" className="hidden"
              onChange={e => e.target.files?.[0] && fileToBase64(e.target.files[0]).then(url => setForm(f => ({ ...f, photoUrl: url })))} />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose}
            className="flex-1 border border-border rounded-xl py-2.5 text-sm font-medium hover:bg-muted transition-colors">
            Cancel
          </button>
          <button onClick={handleSubmit}
            disabled={!form.siteId || !form.title.trim() || !form.description.trim() || submitting}
            className="flex-1 bg-primary text-primary-foreground rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 transition-colors hover:bg-primary/90 flex items-center justify-center gap-2">
            {submitting ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating…</> : <><Plus className="w-4 h-4" /> Create Work Order</>}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{title}</h3>
      <div className="bg-muted/30 rounded-xl p-3 border border-border/50">{children}</div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted-foreground">{label}</div>
      <div className="font-medium capitalize mt-0.5">{value}</div>
    </div>
  );
}
