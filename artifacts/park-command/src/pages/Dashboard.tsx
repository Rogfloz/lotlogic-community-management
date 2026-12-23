import { useGetDashboardStats } from "@workspace/api-client-react";
import { PageHeader, Card } from "../components/Layout";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Activity, Home, AlertTriangle, Hammer, DollarSign, MessageSquare } from "lucide-react";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  if (isLoading) return <div className="animate-pulse space-y-8"><div className="h-32 bg-muted rounded-2xl" /></div>;
  if (!stats) return null;

  const parkChartData = stats.parks.map(p => ({
    name: p.name,
    Occupied: p.occupiedSites,
    Vacant: p.totalSites - p.occupiedSites,
  }));

  return (
    <>
      <PageHeader 
        title="Command Overview" 
        description="Real-time status of all park assets and operations."
      />

      {/* Top Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard icon={Home} label="Total Sites" value={stats.totalSites} />
        <StatCard icon={Activity} label="Occupied" value={stats.occupiedSites} trend={`${Math.round((stats.occupiedSites/stats.totalSites)*100)}% Capacity`} />
        <StatCard icon={Hammer} label="Open Work Orders" value={stats.openWorkOrders} variant="warning" />
        <StatCard icon={AlertTriangle} label="Active Violations" value={stats.openViolations} variant="danger" />
        <StatCard icon={DollarSign} label="Overdue Payments" value={stats.overduePayments} variant="danger" />
        <StatCard icon={MessageSquare} label="Pending Bulletins" value={stats.pendingBulletins} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <Card className="lg:col-span-2 p-6 flex flex-col">
          <h3 className="text-lg font-display font-semibold mb-6">Occupancy by Park</h3>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={parkChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="Occupied" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 4, 4]} />
                <Bar dataKey="Vacant" stackId="a" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Parks Summary List */}
        <Card className="p-0">
          <div className="p-6 border-b border-border">
            <h3 className="text-lg font-display font-semibold">Park Breakdown</h3>
          </div>
          <div className="divide-y border-border">
            {stats.parks.map(park => (
              <div key={park.id} className="p-6 hover:bg-muted/30 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-foreground">{park.name}</h4>
                  <span className="text-sm font-medium text-muted-foreground">{park.totalSites} Sites</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2.5 mb-2 overflow-hidden">
                  <div 
                    className="bg-primary h-2.5 rounded-full" 
                    style={{ width: `${(park.occupiedSites / park.totalSites) * 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-emerald-600 font-medium">{park.occupiedSites} Occupied</span>
                  <span className="text-muted-foreground">{park.totalSites - park.occupiedSites} Vacant</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function StatCard({ icon: Icon, label, value, trend, variant = 'default' }: any) {
  const colors = {
    default: "text-primary bg-primary/10",
    warning: "text-amber-600 bg-amber-100",
    danger: "text-destructive bg-destructive/10",
  };
  
  return (
    <Card className="p-6">
      <div className="flex justify-between items-start">
        <div className={`p-3 rounded-xl ${colors[variant as keyof typeof colors]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-3xl font-display font-bold text-foreground">{value}</h3>
        <p className="text-sm font-medium text-muted-foreground mt-1">{label}</p>
        {trend && <p className="text-xs text-emerald-600 font-medium mt-2">{trend}</p>}
      </div>
    </Card>
  );
}
