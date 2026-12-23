import { useState } from "react";
import {
  useListViolations, useUpdateViolation, useCreateViolation, useListSites,
  getListViolationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import { AlertTriangle, Calendar, CheckCircle2, X, Plus } from "lucide-react";

const VIOLATION_TYPES = [
  { value: "clutter",              label: "Clutter / Junk" },
  { value: "overgrown_grass",      label: "Overgrown Grass" },
  { value: "unauthorized_vehicle", label: "Unauthorized Vehicle" },
  { value: "noise",                label: "Noise Complaint" },
  { value: "pet",                  label: "Pet Violation" },
  { value: "structural",           label: "Structural Issue" },
  { value: "other",                label: "Other" },
];

export default function Violations() {
  const { data: violations, isLoading } = useListViolations();
  const { data: sites = [] } = useListSites();
  const qc = useQueryClient();

  const updateMutation = useUpdateViolation({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListViolationsQueryKey() }) }
  });
  const createMutation = useCreateViolation({
    mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getListViolationsQueryKey() }); setShowForm(false); resetForm(); } }
  });

  const [showForm, setShowForm] = useState(false);
  const [siteSearch, setSiteSearch] = useState("");
  const [form, setForm] = useState({
    siteId: "" as string | number,
    type: "clutter",
    description: "",
    dueDate: "",
  });
  const [formError, setFormError] = useState("");

  const resetForm = () => {
    setForm({ siteId: "", type: "clutter", description: "", dueDate: "" });
    setSiteSearch("");
    setFormError("");
  };

  const filteredSites = sites.filter(s =>
    siteSearch.trim() === "" ? false :
    s.siteNumber.toLowerCase().includes(siteSearch.toLowerCase())
  );

  const selectedSite = sites.find(s => s.id === Number(form.siteId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.siteId) { setFormError("Please select a site."); return; }
    if (!form.description.trim()) { setFormError("Please enter a description."); return; }
    setFormError("");
    await createMutation.mutateAsync({
      data: {
        siteId: Number(form.siteId),
        type: form.type as any,
        description: form.description.trim(),
        dueDate: form.dueDate ? new Date(form.dueDate) : null,
        photoUrl: null,
      }
    });
  };

  return (
    <>
      <PageHeader title="Rule Enforcement" description="Track notices to comply and park violations.">
        <Button variant="destructive" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4" /> Issue Notice
        </Button>
      </PageHeader>

      {/* Issue Notice Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                <h2 className="font-semibold text-base">Issue a Notice to Comply</h2>
              </div>
              <button
                onClick={() => { setShowForm(false); resetForm(); }}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
              {/* Site selector */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Site Number <span className="text-destructive">*</span>
                </label>
                {selectedSite ? (
                  <div className="flex items-center justify-between bg-primary/10 border border-primary/20 rounded-xl px-4 py-2.5">
                    <span className="text-sm font-semibold">Site {selectedSite.siteNumber}</span>
                    <button
                      type="button"
                      onClick={() => { setForm(f => ({ ...f, siteId: "" })); setSiteSearch(""); }}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="text"
                      value={siteSearch}
                      onChange={e => setSiteSearch(e.target.value)}
                      placeholder="Type site number to search…"
                      className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    {filteredSites.length > 0 && (
                      <div className="absolute z-20 top-full mt-1 left-0 right-0 bg-card border border-border rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        {filteredSites.map(s => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => { setForm(f => ({ ...f, siteId: s.id })); setSiteSearch(""); }}
                            className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted flex items-center justify-between"
                          >
                            <span className="font-medium">Site {s.siteNumber}</span>
                            <span className="text-xs text-muted-foreground capitalize">{s.status}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Violation type */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Violation Type <span className="text-destructive">*</span>
                </label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {VIOLATION_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Description / Notes <span className="text-destructive">*</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the violation in detail — what was observed, when, any prior warnings…"
                  rows={4}
                  className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              {/* Due date */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  Compliance Due Date <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full px-3 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {formError && (
                <p className="text-sm text-destructive flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {formError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); resetForm(); }}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-[2] flex items-center justify-center gap-2 bg-destructive text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow hover:bg-destructive/90 disabled:opacity-50"
                >
                  {createMutation.isPending ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Issuing…</>
                  ) : (
                    <><AlertTriangle className="w-4 h-4" /> Issue Notice</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Violations list */}
      <div className="space-y-4">
        {isLoading && <div className="text-muted-foreground text-sm py-6 text-center">Loading violations…</div>}
        {!isLoading && violations?.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            <AlertTriangle className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No violations on record</p>
            <p className="text-sm mt-1">Use "Issue Notice" to log one.</p>
          </div>
        )}
        {violations?.map(v => (
          <Card key={v.id} className={`p-0 overflow-hidden flex flex-col md:flex-row ${v.status === 'open' ? 'border-l-4 border-l-destructive' : ''}`}>
            <div className="p-6 md:w-1/4 bg-muted/10 border-b md:border-b-0 md:border-r border-border flex flex-col justify-center">
              <h3 className="font-display font-bold text-xl">Site {v.siteNumber}</h3>
              <p className="text-sm text-muted-foreground capitalize mt-1">
                {VIOLATION_TYPES.find(t => t.value === v.type)?.label ?? v.type.replace(/_/g, " ")}
              </p>
              <div className="mt-4">
                <Badge variant={v.status === 'open' ? 'danger' : 'success'}>{v.status.toUpperCase()}</Badge>
              </div>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-center">
              <p className="text-foreground">{v.description}</p>
              <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground font-medium">
                <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> Issued: {new Date(v.createdAt).toLocaleDateString()}</span>
                {v.dueDate && (
                  <span className="flex items-center gap-1.5 text-amber-600">
                    <AlertTriangle className="w-4 h-4"/> Due: {new Date(v.dueDate).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
            <div className="p-6 md:w-48 bg-muted/10 border-t md:border-t-0 md:border-l border-border flex items-center justify-center">
              {v.status === 'open' ? (
                <Button
                  onClick={() => updateMutation.mutate({ id: v.id, data: { status: 'resolved', resolvedAt: new Date().toISOString() } })}
                  disabled={updateMutation.isPending}
                  className="w-full"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Resolve
                </Button>
              ) : (
                <div className="text-emerald-600 flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-5 h-5" /> Resolved
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
