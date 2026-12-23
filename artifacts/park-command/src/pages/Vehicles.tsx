import { useState } from "react";
import { useListVehicles, useListResidents, useListSites, useListParks, useListViolations } from "@workspace/api-client-react";
import { useAuth } from "../lib/useAuth";
import { PageHeader, Card, Badge } from "../components/Layout";
import { Car, X, MapPin, User, Phone, AlertTriangle, Calendar, Search, Shield } from "lucide-react";

const BASE = import.meta.env.BASE_URL ?? "/";
const apiUrl = (path: string) => `${BASE}api${path}`;

type Vehicle = {
  id: number; residentId: number; siteId: number;
  make: string; model: string; year: number;
  color: string; licensePlate: string; state: string;
  createdAt: string;
};

export default function Vehicles() {
  const { user } = useAuth();
  const { data: vehicles = [], isLoading } = useListVehicles();
  const { data: residents = [] } = useListResidents();
  const { data: sites = [] } = useListSites();
  const { data: parks = [] } = useListParks();
  const { data: violations = [] } = useListViolations();

  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [search, setSearch] = useState("");

  const canEdit = user?.role === "admin" || user?.role === "staff";

  const filtered = vehicles.filter((v: any) =>
    search === "" ||
    `${v.year} ${v.make} ${v.model}`.toLowerCase().includes(search.toLowerCase()) ||
    v.licensePlate.toLowerCase().includes(search.toLowerCase()) ||
    residents.find(r => r.id === v.residentId)?.lastName.toLowerCase().includes(search.toLowerCase())
  );

  const residentOf = (v: Vehicle) => residents.find(r => r.id === v.residentId);
  const siteOf = (v: Vehicle) => sites.find(s => s.id === v.siteId);
  const parkOf = (v: Vehicle) => {
    const s = siteOf(v);
    return s ? parks.find(p => p.id === s.parkId) : null;
  };

  return (
    <div className="flex gap-6 h-full">
      <div className="flex-1 min-w-0">
        <PageHeader title="Registered Vehicles" description="All authorized vehicles across both parks.">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search plate, make, or resident…"
              className="pl-9 pr-4 py-2 bg-card border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none w-64"
            />
          </div>
        </PageHeader>

        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 border-b border-border uppercase tracking-wider text-muted-foreground text-xs font-semibold">
                <tr>
                  <th className="px-5 py-4">Plate</th>
                  <th className="px-5 py-4">Vehicle</th>
                  <th className="px-5 py-4">Color</th>
                  <th className="px-5 py-4">Resident</th>
                  <th className="px-5 py-4">Site</th>
                  <th className="px-5 py-4">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Loading…</td></tr>
                )}
                {filtered.map((v: any) => {
                  const res = residentOf(v);
                  const site = siteOf(v);
                  const isSelected = selected?.id === v.id;
                  return (
                    <tr
                      key={v.id}
                      onClick={() => setSelected(isSelected ? null : v)}
                      className={`cursor-pointer transition-colors ${isSelected ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/20"}`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-mono bg-muted px-2 py-1 rounded font-bold border border-border inline-block text-foreground text-xs">
                          {v.state} · {v.licensePlate}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {v.year} {v.make} {v.model}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2 capitalize">
                          <div className="w-3 h-3 rounded-full border border-black/10 shadow-sm shrink-0"
                            style={{ backgroundColor: v.color.toLowerCase() }} />
                          {v.color}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-foreground">
                        {res ? `${res.firstName} ${res.lastName}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">
                        {site ? `Site #${site.siteNumber}` : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">
                        {new Date(v.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
                {!isLoading && filtered.length === 0 && (
                  <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No vehicles found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Desktop detail pane */}
      {selected && (
        <div className="hidden lg:block w-80 shrink-0">
          <VehicleDetail
            key={selected.id}
            vehicle={selected}
            resident={residentOf(selected) ?? null}
            site={siteOf(selected) ?? null}
            park={parkOf(selected) ?? null}
            violations={violations.filter((vio: any) => vio.residentId === selected.residentId)}
            canEdit={canEdit}
            onClose={() => setSelected(null)}
            onUpdated={() => setSelected(null)}
          />
        </div>
      )}

      {/* Mobile overlay */}
      {selected && (
        <div className="lg:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end">
          <div className="w-full max-h-[85vh] overflow-y-auto bg-background rounded-t-2xl border-t border-border shadow-2xl">
            <VehicleDetail
              key={selected.id}
              vehicle={selected}
              resident={residentOf(selected) ?? null}
              site={siteOf(selected) ?? null}
              park={parkOf(selected) ?? null}
              violations={violations.filter((vio: any) => vio.residentId === selected.residentId)}
              canEdit={canEdit}
              onClose={() => setSelected(null)}
              onUpdated={() => setSelected(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Vehicle Detail Pane ──────────────────────────────────────────────────────
function VehicleDetail({ vehicle, resident, site, park, violations, canEdit, onClose, onUpdated }: {
  vehicle: Vehicle;
  resident: any; site: any; park: any;
  violations: any[];
  canEdit: boolean;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState({
    make: vehicle.make, model: vehicle.model, year: String(vehicle.year),
    color: vehicle.color, licensePlate: vehicle.licensePlate, state: vehicle.state,
  });

  const saveEdit = async () => {
    setSaving(true);
    await fetch(apiUrl(`/vehicles/${vehicle.id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ...edit, year: Number(edit.year) }),
    });
    setSaving(false);
    setEditing(false);
    onUpdated();
  };

  const vehicleViolations = violations.slice(0, 3);

  return (
    <div className="bg-card border border-border rounded-2xl shadow-xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-border bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Car className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-bold">{vehicle.year} {vehicle.make} {vehicle.model}</div>
            <div className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border inline-block mt-0.5">
              {vehicle.state} · {vehicle.licensePlate}
            </div>
          </div>
        </div>
        <div className="flex gap-1">
          {canEdit && !editing && (
            <button onClick={() => setEditing(true)} className="text-xs text-primary hover:underline px-2 py-1 rounded-lg hover:bg-primary/10">
              Edit
            </button>
          )}
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Edit form */}
        {editing ? (
          <Section title="Edit Vehicle Info">
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: "make", label: "Make" }, { key: "model", label: "Model" },
                { key: "year", label: "Year", type: "number" }, { key: "color", label: "Color" },
                { key: "licensePlate", label: "Plate" }, { key: "state", label: "State" },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-xs text-muted-foreground">{f.label}</label>
                  <input
                    type={f.type ?? "text"}
                    value={(edit as any)[f.key]}
                    onChange={e => setEdit(x => ({ ...x, [f.key]: e.target.value }))}
                    className="w-full mt-0.5 text-sm border border-border rounded-lg px-2 py-1.5 bg-background"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => setEditing(false)} className="flex-1 text-sm border border-border rounded-xl py-2 hover:bg-muted">Cancel</button>
              <button onClick={saveEdit} disabled={saving} className="flex-1 text-sm bg-primary text-primary-foreground rounded-xl py-2 disabled:opacity-50">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </Section>
        ) : (
          <Section title="Vehicle Details">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <MetaRow label="Make / Model" value={`${vehicle.make} ${vehicle.model}`} />
              <MetaRow label="Year" value={String(vehicle.year)} />
              <MetaRow label="Color" value={vehicle.color} />
              <MetaRow label="Plate" value={`${vehicle.state} ${vehicle.licensePlate}`} />
              <MetaRow label="Registered" value={new Date(vehicle.createdAt).toLocaleDateString()} />
            </div>
          </Section>
        )}

        {/* Color swatch */}
        <div className="flex items-center gap-3 px-3 py-2 bg-muted/30 border border-border/50 rounded-xl">
          <div className="w-8 h-8 rounded-lg border border-black/10 shadow-inner shrink-0"
            style={{ backgroundColor: vehicle.color.toLowerCase() }} />
          <span className="text-sm capitalize font-medium">{vehicle.color}</span>
        </div>

        {/* Resident */}
        {resident && (
          <Section title="Registered To">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                {resident.firstName[0]}{resident.lastName[0]}
              </div>
              <div>
                <div className="text-sm font-semibold">{resident.firstName} {resident.lastName}</div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Phone className="w-3 h-3" /> {resident.phone}
                </div>
              </div>
            </div>
          </Section>
        )}

        {/* Site & Park */}
        {site && (
          <Section title="Location">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <div>
                <span className="font-semibold">Site #{site.siteNumber}</span>
                {park && <span className="text-muted-foreground ml-1">— {park.name}</span>}
              </div>
            </div>
          </Section>
        )}

        {/* Violations tied to resident */}
        {vehicleViolations.length > 0 && (
          <Section title={`Violations on Record (${vehicleViolations.length})`}>
            <div className="space-y-2">
              {vehicleViolations.map((v: any) => (
                <div key={v.id} className="flex items-start gap-2 text-sm">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{v.violationType}</div>
                    <div className="text-xs text-muted-foreground capitalize">{v.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}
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
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium capitalize mt-0.5 text-sm">{value}</div>
    </div>
  );
}
