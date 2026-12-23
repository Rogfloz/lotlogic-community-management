import { useState } from "react";
import {
  useListSites, useListResidents, useListVehicles,
  useListWorkOrders, useListViolations, useListPayments, useListParks
} from "@workspace/api-client-react";
import { PageHeader, Card, Badge } from "../components/Layout";
import {
  X, Phone, Mail, Car, Wrench, AlertTriangle, CreditCard,
  UserCheck, Home, ChevronRight, Calendar, DollarSign
} from "lucide-react";
import type { Site } from "@workspace/api-client-react";

export default function Sites() {
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const { data: sites = [], isLoading } = useListSites();
  const { data: parks = [] } = useListParks();

  const filteredSites = sites.filter(s =>
    (filter === "all" || s.status === filter) &&
    (search === "" || String(s.siteNumber).includes(search) || (s.residentName ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const parkName = (id: number) => parks.find(p => p.id === id)?.name ?? `Park ${id}`;

  return (
    <div className="flex gap-6 h-full">
      {/* Main grid */}
      <div className={`flex-1 min-w-0 transition-all duration-300 ${selectedSite ? "lg:flex-[0_0_auto] lg:w-[calc(100%-26rem)]" : ""}`}>
        <PageHeader title="Site Directory" description="Manage all lots across your properties.">
          <div className="flex gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search site or resident…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-3 pr-4 py-2 bg-card border border-border text-sm rounded-xl focus:ring-2 focus:ring-primary outline-none w-48"
              />
            </div>
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="bg-card border border-border text-sm rounded-xl px-4 py-2 focus:ring-2 focus:ring-primary outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="occupied">Occupied</option>
              <option value="vacant">Vacant</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </PageHeader>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-6">
            {[...Array(10)].map((_, i) => <div key={i} className="h-32 bg-muted animate-pulse rounded-2xl" />)}
          </div>
        ) : (
          <div className={`grid gap-3 mt-6 ${selectedSite ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}`}>
            {filteredSites.map(site => (
              <button
                key={site.id}
                onClick={() => setSelectedSite(s => s?.id === site.id ? null : site)}
                className={`text-left p-4 rounded-2xl border transition-all duration-200 group
                  ${selectedSite?.id === site.id
                    ? "border-primary bg-primary/5 shadow-lg shadow-primary/10 ring-2 ring-primary/30"
                    : "border-border bg-card hover:border-primary/40 hover:shadow-lg"
                  }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-lg font-display font-bold transition-colors ${selectedSite?.id === site.id ? "text-primary" : "group-hover:text-primary"}`}>
                    #{site.siteNumber}
                  </span>
                  <Badge variant={site.status === "occupied" ? "success" : site.status === "vacant" ? "default" : "warning"}>
                    {site.status}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-foreground truncate">
                  {site.residentName || "Vacant"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ${site.monthlyRent}/mo
                </p>
                {selectedSite?.id !== site.id && (
                  <div className="flex items-center gap-1 mt-2 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    View details <ChevronRight className="w-3 h-3" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        {!isLoading && filteredSites.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">No sites match your search.</div>
        )}
      </div>

      {/* Detail pane */}
      {selectedSite && (
        <div className="hidden lg:block w-96 shrink-0">
          <SiteDetailPane site={selectedSite} parkName={parkName(selectedSite.parkId)} onClose={() => setSelectedSite(null)} />
        </div>
      )}

      {/* Mobile: full-screen overlay */}
      {selectedSite && (
        <div className="lg:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-end">
          <div className="w-full max-h-[90vh] overflow-y-auto bg-background rounded-t-2xl shadow-2xl border-t border-border">
            <SiteDetailPane site={selectedSite} parkName={parkName(selectedSite.parkId)} onClose={() => setSelectedSite(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

function SiteDetailPane({ site, parkName, onClose }: { site: Site; parkName: string; onClose: () => void }) {
  const { data: residents = [] } = useListResidents();
  const { data: vehicles = [] } = useListVehicles();
  const { data: workOrders = [] } = useListWorkOrders();
  const { data: violations = [] } = useListViolations();
  const { data: payments = [] } = useListPayments();

  const resident = residents.find(r => r.siteId === site.id);
  const siteVehicles = vehicles.filter(v => v.residentId === resident?.id);
  const siteOrders = workOrders.filter(w => w.siteId === site.id).slice(0, 3);
  const siteViolations = violations.filter(v => v.residentId === resident?.id).slice(0, 3);
  const sitePayments = payments.filter(p => p.residentId === resident?.id).slice(0, 3);

  const statusColor = {
    occupied: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
    vacant: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
    maintenance: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  }[site.status] ?? "bg-muted text-muted-foreground";

  return (
    <div className="bg-card border border-border rounded-2xl shadow-xl flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <Home className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight">Site #{site.siteNumber}</div>
            <div className="text-xs text-muted-foreground">{parkName}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${statusColor}`}>{site.status}</span>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Site basics */}
        <Section title="Site Info">
          <InfoGrid>
            <InfoItem label="Monthly Rent" value={`$${site.monthlyRent}/mo`} icon={<DollarSign className="w-3.5 h-3.5" />} />
            {site.address && <InfoItem label="Address" value={site.address} icon={<Home className="w-3.5 h-3.5" />} />}
          </InfoGrid>
        </Section>

        {/* Resident */}
        {resident ? (
          <Section title="Resident">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                {resident.firstName[0]}{resident.lastName[0]}
              </div>
              <div>
                <div className="font-semibold">{resident.firstName} {resident.lastName}</div>
                <div className="text-xs text-muted-foreground capitalize">{resident.status.replace("_", " ")}</div>
              </div>
              {resident.orientationComplete && (
                <span className="ml-auto flex items-center gap-1 text-xs text-emerald-600 font-medium">
                  <UserCheck className="w-3.5 h-3.5" /> Oriented
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="w-3.5 h-3.5 shrink-0" /> {resident.phone}
              </div>
              {resident.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="w-3.5 h-3.5 shrink-0" /> {resident.email}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-3.5 h-3.5 shrink-0" /> Moved in {new Date(resident.moveInDate).toLocaleDateString()}
              </div>
            </div>
          </Section>
        ) : site.status === "vacant" ? (
          <Section title="Resident">
            <p className="text-sm text-muted-foreground italic">This site is vacant.</p>
          </Section>
        ) : null}

        {/* Vehicles */}
        {siteVehicles.length > 0 && (
          <Section title={`Vehicles (${siteVehicles.length})`}>
            <div className="space-y-2">
              {siteVehicles.map(v => (
                <div key={v.id} className="flex items-center gap-2 text-sm">
                  <Car className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="font-medium">{v.year} {v.make} {v.model}</span>
                  <span className="text-muted-foreground ml-auto font-mono text-xs">{v.licensePlate}</span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Recent Payments */}
        {sitePayments.length > 0 && (
          <Section title="Recent Payments">
            <div className="space-y-2">
              {sitePayments.map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="capitalize">{p.type.replace("_", " ")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">${Number(p.amount).toFixed(2)}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                      ${p.status === "paid" ? "bg-emerald-100 text-emerald-700" :
                        p.status === "overdue" ? "bg-red-100 text-red-700" :
                        "bg-amber-100 text-amber-700"}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Work Orders */}
        {siteOrders.length > 0 && (
          <Section title="Recent Work Orders">
            <div className="space-y-2">
              {siteOrders.map(w => (
                <div key={w.id} className="flex items-start gap-2 text-sm">
                  <Wrench className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{w.title}</div>
                    <div className="text-xs text-muted-foreground capitalize">{w.status.replace("_", " ")}</div>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Violations */}
        {siteViolations.length > 0 && (
          <Section title="Recent Violations">
            <div className="space-y-2">
              {siteViolations.map(v => (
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

        {!resident && site.status !== "vacant" && (
          <p className="text-sm text-muted-foreground italic text-center py-4">No data available for this site.</p>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{title}</h3>
      <div className="bg-muted/30 rounded-xl p-3 border border-border/50">
        {children}
      </div>
    </div>
  );
}

function InfoGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

function InfoItem({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-0.5">
        {icon}{label}
      </div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
