import { useState, useCallback, useRef, useEffect } from "react";
import { useListResidents, useCreateResident, getListResidentsQueryKey, useListParks, useListSites } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import { Plus, Search, UserCheck, Mail, Phone, Upload, FileText, ChevronRight, CheckCircle2, AlertCircle, ArrowLeft, Download, X, KeyRound, User, ShieldCheck } from "lucide-react";
import Papa from "papaparse";

const BASE = import.meta.env.BASE_URL ?? "/";
const api = (path: string) => `${BASE}api${path}`;

// ─── Field definitions for import mapping ───────────────────────────────────
const IMPORT_FIELDS = [
  { key: "parkName",   label: "Park Name",    required: true,  hints: ["park", "park_name", "property", "community"] },
  { key: "siteNumber", label: "Site / Lot #", required: true,  hints: ["site", "lot", "space", "unit", "site_number", "lot_number"] },
  { key: "firstName",  label: "First Name",   required: true,  hints: ["first", "fname", "given", "first_name"] },
  { key: "lastName",   label: "Last Name",    required: true,  hints: ["last", "lname", "surname", "family", "last_name"] },
  { key: "phone",      label: "Phone",        required: true,  hints: ["phone", "cell", "mobile", "telephone", "contact"] },
  { key: "email",      label: "Email",        required: false, hints: ["email", "e-mail", "mail"] },
  { key: "moveInDate", label: "Move-in Date", required: false, hints: ["move", "movein", "move_in", "start", "date", "lease_start"] },
  { key: "notes",      label: "Notes",        required: false, hints: ["note", "notes", "comment", "remarks", "memo"] },
] as const;

type FieldKey = typeof IMPORT_FIELDS[number]["key"];

function autoMap(headers: string[]): Record<FieldKey, string> {
  const mapping: Record<string, string> = {};
  for (const field of IMPORT_FIELDS) {
    const match = headers.find(h =>
      field.hints.some(hint => h.toLowerCase().replace(/[\s_-]/g, "").includes(hint.replace(/[\s_-]/g, "")))
    );
    mapping[field.key] = match ?? "";
  }
  return mapping as Record<FieldKey, string>;
}

function downloadTemplate() {
  const csv = [
    ["park_name", "site_number", "first_name", "last_name", "phone", "email", "move_in_date", "notes"],
    ["Kris Kay Park", "101", "Jane", "Smith", "989-555-0101", "jane@example.com", "2022-03-15", ""],
    ["Edgewood Village Mobile Home", "205", "Bob", "Johnson", "989-555-0205", "", "2021-09-01", "Long-term tenant"],
  ].map(r => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "tenancy_import_template.csv"; a.click();
  URL.revokeObjectURL(url);
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function Residents() {
  const [isAdding, setIsAdding]   = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [search, setSearch]       = useState("");
  const [selectedResident, setSelectedResident] = useState<any | null>(null);
  const { data: residents, isLoading } = useListResidents();

  const filtered = residents?.filter(r =>
    r.firstName.toLowerCase().includes(search.toLowerCase()) ||
    r.lastName.toLowerCase().includes(search.toLowerCase()) ||
    r.phone.includes(search)
  );

  return (
    <>
      <PageHeader title="Resident Roster" description="Manage contact info, orientations, and status.">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search residents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 bg-card border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none w-64"
          />
        </div>
        <Button variant="outline" onClick={() => setIsImporting(true)}>
          <Upload className="w-4 h-4" /> Import CSV
        </Button>
        <Button onClick={() => setIsAdding(true)}><Plus className="w-4 h-4" /> Add Resident</Button>
      </PageHeader>

      {isAdding    && <AddResidentDialog onClose={() => setIsAdding(false)} />}
      {isImporting && <ImportCSVDialog   onClose={() => setIsImporting(false)} />}
      {selectedResident && (
        <ResidentDetailPanel
          resident={selectedResident}
          onClose={() => setSelectedResident(null)}
        />
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-muted/50 border-b border-border uppercase tracking-wider text-muted-foreground text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Resident</th>
                <th className="px-6 py-4">Site & Park</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Orientation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : filtered?.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No residents found.</td></tr>
              ) : (
                filtered?.map(r => (
                  <tr
                    key={r.id}
                    className="hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => setSelectedResident(r)}
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{r.firstName} {r.lastName}</div>
                      <div className="text-xs text-muted-foreground">Moved in {new Date(r.moveInDate).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">Site {r.siteId}</div>
                      <div className="text-xs text-muted-foreground">Park {r.parkId}</div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center gap-2 text-muted-foreground"><Phone className="w-3 h-3"/> {r.phone}</div>
                      {r.email && <div className="flex items-center gap-2 text-muted-foreground"><Mail className="w-3 h-3"/> {r.email}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={r.status === "active" ? "success" : r.status === "inactive" ? "default" : "warning"}>
                        {r.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      {r.orientationComplete ? (
                        <span className="flex items-center gap-1 text-emerald-600 font-medium"><UserCheck className="w-4 h-4"/> Done</span>
                      ) : (
                        <span className="text-amber-600 font-medium">Pending</span>
                      )}
                    </td>
                    <td className="px-3 py-4 text-muted-foreground">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

// ─── Resident Detail Panel ───────────────────────────────────────────────────
function ResidentDetailPanel({ resident, onClose }: { resident: any; onClose: () => void }) {
  const { data: parks = [] } = useListParks();
  const { data: sites = [] } = useListSites();
  const park = parks.find(p => p.id === resident.parkId);
  const site = sites.find(s => s.id === resident.siteId);

  const [account, setAccount] = useState<any | null | "loading">("loading");
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState(resident.email ?? "");
  const [tempPass, setTempPass] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);

  // Load existing account for this resident
  useEffect(() => {
    fetch(api("/auth/users"), { credentials: "include" })
      .then(r => r.json())
      .then((users: any[]) => {
        const match = users.find((u: any) => u.residentId === resident.id);
        setAccount(match ?? null);
      })
      .catch(() => setAccount(null));
  }, [resident.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!email) { setFormError("Email is required"); return; }
    if (tempPass.length < 6) { setFormError("Password must be at least 6 characters"); return; }
    setCreating(true);
    const res = await fetch(api("/auth/users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        email,
        firstName: resident.firstName,
        lastName: resident.lastName,
        tempPassword: tempPass,
        residentId: resident.id,
        role: "resident",
      }),
    });
    const data = await res.json();
    setCreating(false);
    if (!res.ok) { setFormError(data.error ?? "Failed to create account"); return; }
    setAccount(data);
    setSuccess(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      {/* Panel */}
      <div className="w-full max-w-md bg-background border-l border-border shadow-2xl flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-background z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold text-foreground">{resident.firstName} {resident.lastName}</div>
              <div className="text-xs text-muted-foreground">{park?.name ?? `Park ${resident.parkId}`} · Site {site?.siteNumber ?? resident.siteId}</div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic info */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Contact Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" />{resident.phone}</div>
              {resident.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" />{resident.email}</div>}
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Tenancy</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-muted/40 rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Status</div>
                <div className="font-medium capitalize">{resident.status.replace("_", " ")}</div>
              </div>
              <div className="bg-muted/40 rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Move-in</div>
                <div className="font-medium">{new Date(resident.moveInDate).toLocaleDateString()}</div>
              </div>
              <div className="bg-muted/40 rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Orientation</div>
                <div className={`font-medium ${resident.orientationComplete ? "text-emerald-600" : "text-amber-600"}`}>
                  {resident.orientationComplete ? "Complete" : "Pending"}
                </div>
              </div>
              <div className="bg-muted/40 rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Monthly Rent</div>
                <div className="font-medium">${Number(site?.monthlyRent ?? 0).toFixed(2)}</div>
              </div>
            </div>
          </section>

          {/* Portal Account */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Resident Portal Account</h3>

            {account === "loading" && (
              <p className="text-sm text-muted-foreground">Checking account status…</p>
            )}

            {account !== "loading" && account && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Portal account active</span>
                </div>
                <div className="text-sm text-emerald-700 dark:text-emerald-400">{account.email}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {account.lastLoginAt
                    ? `Last login: ${new Date(account.lastLoginAt).toLocaleDateString()}`
                    : "Never logged in"}
                </div>
                {account.mustChangePassword && (
                  <div className="mt-2 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-1 rounded-lg">
                    Awaiting password change on first login
                  </div>
                )}
              </div>
            )}

            {account !== "loading" && !account && !success && (
              <form onSubmit={handleCreate} className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Create a login so this resident can access the portal to view payments, submit maintenance requests, and message management.
                </p>
                <div>
                  <label className="block text-xs font-medium mb-1">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="resident@example.com"
                    className="w-full px-3 py-2 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Temporary password</label>
                  <input
                    type="text"
                    value={tempPass}
                    onChange={e => setTempPass(e.target.value)}
                    required
                    placeholder="Min. 6 characters"
                    className="w-full px-3 py-2 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">They'll be prompted to change it on first login.</p>
                </div>
                {formError && <p className="text-sm text-destructive">{formError}</p>}
                <Button type="submit" disabled={creating} className="w-full">
                  <KeyRound className="w-4 h-4" />
                  {creating ? "Creating…" : "Create Portal Account"}
                </Button>
              </form>
            )}

            {success && account && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Account created!</span>
                </div>
                <p className="text-xs text-muted-foreground">Share these credentials with {resident.firstName}:</p>
                <div className="mt-2 space-y-1 text-sm font-mono bg-muted/50 rounded-lg p-3">
                  <div><span className="text-muted-foreground">Email: </span>{account.email}</div>
                  <div><span className="text-muted-foreground">Password: </span>{tempPass}</div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ─── Import CSV Dialog ───────────────────────────────────────────────────────
function ImportCSVDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [headers, setHeaders]   = useState<string[]>([]);
  const [rows, setRows]         = useState<Record<string, string>[]>([]);
  const [mapping, setMapping]   = useState<Record<FieldKey, string>>({} as any);
  const [importing, setImporting] = useState(false);
  const [result, setResult]     = useState<{ created: number; skipped: number; errors: { row: number; reason: string }[] } | null>(null);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setFileName(file.name);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const hdrs = results.meta.fields ?? [];
        setHeaders(hdrs);
        setRows(results.data);
        setMapping(autoMap(hdrs));
        setStep("map");
      },
    });
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  // Build mapped rows for preview / import
  const mappedRows = rows.map(row => {
    const obj: Record<string, string> = {};
    for (const field of IMPORT_FIELDS) {
      const col = mapping[field.key];
      obj[field.key] = col ? (row[col] ?? "") : "";
    }
    return obj;
  });

  const handleImport = async () => {
    setImporting(true);
    try {
      const base = (import.meta as any).env?.BASE_URL ?? "/";
      const res = await fetch(`${base}api/residents/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mappedRows }),
      });
      const data = await res.json();
      setResult(data);
      setStep("done");
      qc.invalidateQueries({ queryKey: getListResidentsQueryKey() });
    } finally {
      setImporting(false);
    }
  };

  const requiredMapped = IMPORT_FIELDS.filter(f => f.required).every(f => mapping[f.key]);

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            {step !== "upload" && step !== "done" && (
              <button onClick={() => setStep(step === "preview" ? "map" : "upload")} className="p-1 rounded-lg hover:bg-muted text-muted-foreground">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="text-xl font-bold font-display">Import Tenants from CSV</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {step === "upload"  && "Upload a spreadsheet exported from Excel, Google Sheets, or your previous software"}
                {step === "map"     && `${rows.length} rows found — match your columns to our fields`}
                {step === "preview" && `Preview first ${Math.min(rows.length, 5)} of ${rows.length} rows before importing`}
                {step === "done"    && "Import complete"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl leading-none px-2">×</button>
        </div>

        {/* Steps indicator */}
        {step !== "done" && (
          <div className="flex items-center gap-2 px-6 py-3 border-b border-border bg-muted/30 shrink-0">
            {(["upload", "map", "preview"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                  ${step === s ? "bg-primary text-primary-foreground" :
                    ["upload","map","preview"].indexOf(step) > i ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"}`}>
                  {["upload","map","preview"].indexOf(step) > i ? "✓" : i + 1}
                </div>
                <span className={`text-xs font-medium capitalize ${step === s ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
                {i < 2 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
              </div>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">

          {/* ── Step 1: Upload ── */}
          {step === "upload" && (
            <div className="space-y-4">
              <div
                onDrop={onDrop}
                onDragOver={e => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
              >
                <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-semibold text-foreground">Drop your CSV here, or click to browse</p>
                <p className="text-sm text-muted-foreground mt-1">Supports .csv files from Excel, Google Sheets, AppFolio, RentManager, and more</p>
                <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/40 rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-primary" />
                  <div>
                    <div className="text-sm font-medium">Not sure of the format?</div>
                    <div className="text-xs text-muted-foreground">Download a ready-to-fill template with all the right columns</div>
                  </div>
                </div>
                <button onClick={downloadTemplate} className="flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                  <Download className="w-4 h-4" /> Template
                </button>
              </div>

              <div className="text-xs text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">Required columns (any order, any column names):</p>
                <p>Park name · Site/lot number · First name · Last name · Phone number</p>
                <p className="font-medium text-foreground mt-2">Optional columns:</p>
                <p>Email · Move-in date · Notes</p>
              </div>
            </div>
          )}

          {/* ── Step 2: Map Columns ── */}
          {step === "map" && (
            <div className="space-y-3">
              <div className="p-3 bg-primary/10 border border-primary/20 rounded-lg text-sm text-primary">
                <strong>{fileName}</strong> — {rows.length} rows detected. We auto-matched what we could. Check and correct any that are wrong.
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] gap-x-4 gap-y-3 items-center">
                <div className="text-xs font-semibold uppercase text-muted-foreground">Our Field</div>
                <div />
                <div className="text-xs font-semibold uppercase text-muted-foreground">Your Column</div>
                {IMPORT_FIELDS.map(field => (
                  <>
                    <div key={field.key + "-label"} className="flex items-center gap-2">
                      <span className="text-sm font-medium">{field.label}</span>
                      {field.required && <span className="text-xs text-red-500 font-bold">*</span>}
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    <select
                      key={field.key + "-select"}
                      value={mapping[field.key] ?? ""}
                      onChange={e => setMapping(m => ({ ...m, [field.key]: e.target.value }))}
                      className={`text-sm border rounded-lg px-3 py-2 bg-background w-full
                        ${field.required && !mapping[field.key] ? "border-red-400 bg-red-50 dark:bg-red-950/20" : "border-border"}`}
                    >
                      <option value="">{field.required ? "— select column —" : "— skip —"}</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </>
                ))}
              </div>
            </div>
          )}

          {/* ── Step 3: Preview ── */}
          {step === "preview" && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 border-b border-border">
                    <tr>
                      {IMPORT_FIELDS.map(f => (
                        <th key={f.key} className="px-3 py-2 text-left font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                          {f.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {mappedRows.slice(0, 5).map((row, i) => (
                      <tr key={i} className="hover:bg-muted/20">
                        {IMPORT_FIELDS.map(f => (
                          <td key={f.key} className={`px-3 py-2 whitespace-nowrap
                            ${f.required && !row[f.key] ? "text-red-500 font-medium" : "text-foreground"}`}>
                            {row[f.key] || <span className="text-muted-foreground italic">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 5 && (
                <p className="text-xs text-muted-foreground text-center">…and {rows.length - 5} more rows</p>
              )}
              <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm">
                <p className="font-semibold text-amber-800 dark:text-amber-300 mb-1">Before you import:</p>
                <ul className="text-amber-700 dark:text-amber-400 space-y-0.5 text-xs list-disc list-inside">
                  <li>Each resident will be created and their site marked as <strong>occupied</strong></li>
                  <li>Park names must match "Kris Kay Park" or "Edgewood Village" (partial match is OK)</li>
                  <li>Site numbers must already exist — unrecognised sites will be skipped with an error report</li>
                  <li>All {rows.length} rows will be processed — this cannot be undone automatically</li>
                </ul>
              </div>
            </div>
          )}

          {/* ── Step 4: Done ── */}
          {step === "done" && result && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-4">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{result.created}</div>
                    <div className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">Residents imported</div>
                  </div>
                </div>
                <div className="p-5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-4">
                  <AlertCircle className="w-8 h-8 text-amber-500 shrink-0" />
                  <div>
                    <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">{result.skipped}</div>
                    <div className="text-sm text-amber-600 dark:text-amber-400 font-medium">Rows skipped</div>
                  </div>
                </div>
              </div>
              {result.errors.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-4 py-2 text-xs font-semibold uppercase text-muted-foreground">
                    Error Details
                  </div>
                  <div className="divide-y divide-border max-h-48 overflow-y-auto">
                    {result.errors.map((e, i) => (
                      <div key={i} className="px-4 py-2 text-xs flex gap-3">
                        <span className="font-mono font-bold text-muted-foreground shrink-0">Row {e.row}</span>
                        <span className="text-red-600 dark:text-red-400">{e.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {result.errors.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Fix the issues in your spreadsheet and re-import just the skipped rows — already-imported residents won't be duplicated (they share unique site numbers).
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex justify-between items-center p-6 border-t border-border shrink-0">
          <button onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground">
            {step === "done" ? "Close" : "Cancel"}
          </button>
          <div className="flex gap-3">
            {step === "map" && (
              <Button disabled={!requiredMapped} onClick={() => setStep("preview")}>
                Preview <ChevronRight className="w-4 h-4" />
              </Button>
            )}
            {step === "preview" && (
              <Button onClick={handleImport} disabled={importing}>
                {importing ? "Importing…" : `Import ${rows.length} Residents`}
              </Button>
            )}
            {step === "done" && result && result.errors.length > 0 && (
              <Button variant="outline" onClick={() => { setStep("upload"); setResult(null); setRows([]); setHeaders([]); setFileName(""); }}>
                Import Another File
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Add Single Resident Dialog ──────────────────────────────────────────────
function AddResidentDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { data: parks = [] } = useListParks();
  const { data: allSites = [] } = useListSites();
  const [selectedParkId, setSelectedParkId] = useState("");

  const sitesForPark = allSites.filter(s => s.parkId === Number(selectedParkId));

  const mutation = useCreateResident({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListResidentsQueryKey() });
        onClose();
      }
    }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    mutation.mutate({
      data: {
        firstName: fd.get("firstName") as string,
        lastName:  fd.get("lastName")  as string,
        phone:     fd.get("phone")     as string,
        email:     fd.get("email") as string || undefined,
        siteId:    Number(fd.get("siteId")),
        parkId:    Number(selectedParkId),
        moveInDate: new Date().toISOString(),
      }
    });
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
        <h2 className="text-2xl font-display font-bold mb-6">New Resident</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">First Name</label>
              <input name="firstName" required className="w-full p-2 border rounded-lg bg-background" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Last Name</label>
              <input name="lastName" required className="w-full p-2 border rounded-lg bg-background" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input name="phone" required className="w-full p-2 border rounded-lg bg-background" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input name="email" type="email" className="w-full p-2 border rounded-lg bg-background" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Park</label>
            <select
              value={selectedParkId}
              onChange={e => setSelectedParkId(e.target.value)}
              required
              className="w-full p-2 border border-border rounded-lg bg-background text-sm"
            >
              <option value="">— Select a park —</option>
              {parks.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Site / Lot</label>
            <select
              name="siteId"
              required
              disabled={!selectedParkId}
              className="w-full p-2 border border-border rounded-lg bg-background text-sm disabled:opacity-50"
            >
              <option value="">{selectedParkId ? "— Select a site —" : "— Select a park first —"}</option>
              {sitesForPark.map(s => (
                <option key={s.id} value={s.id}>
                  Site {s.siteNumber}{s.address ? ` — ${s.address}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending || !selectedParkId}>
              {mutation.isPending ? "Saving..." : "Add Resident"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
