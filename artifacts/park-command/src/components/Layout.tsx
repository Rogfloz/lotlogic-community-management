import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, Users, Map as MapIcon, Car, MessageSquare, 
  Megaphone, ClipboardList, AlertTriangle, CreditCard, Tent, Building, LogOut
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useListParks } from "@workspace/api-client-react";
import { useAuth } from "../lib/useAuth";
import KayAssistant from "./KayAssistant";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const NAV_ITEMS = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Sites", href: "/sites", icon: Tent },
  { name: "Residents", href: "/residents", icon: Users },
  { name: "Vehicles", href: "/vehicles", icon: Car },
  { name: "Messages", href: "/messages", icon: MessageSquare },
  { name: "Announcements", href: "/announcements", icon: Megaphone },
  { name: "Work Orders", href: "/work-orders", icon: ClipboardList },
  { name: "Violations", href: "/violations", icon: AlertTriangle },
  { name: "Utility Map", href: "/map", icon: MapIcon },
  { name: "Payments", href: "/payments", icon: CreditCard },
  { name: "Bulletins", href: "/bulletins", icon: Building },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: parks = [] } = useListParks();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen bg-background w-full">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-shrink-0 flex flex-col shadow-2xl z-20">
        <div className="p-6 flex items-center gap-3">
          <img 
            src={`${import.meta.env.BASE_URL}images/logo.png`} 
            alt="LotLogic Logo" 
            className="w-8 h-8 rounded-md bg-white p-1"
          />
          <div>
            <h1 className="text-base font-display font-bold text-white tracking-wide leading-tight">LotLogic</h1>
            <p className="text-[10px] text-sidebar-foreground/60 leading-tight tracking-wide">Community Management Engine</p>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="bg-sidebar-accent/50 rounded-lg p-3 border border-sidebar-border">
            <p className="text-xs text-sidebar-foreground/70 uppercase font-semibold tracking-wider mb-2">Active Parks</p>
            {parks.map((park, i) => (
              <div key={park.id} className={`flex items-center gap-2 text-sm text-white ${i < parks.length - 1 ? 'mb-1' : ''}`}>
                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate">{park.name}</span>
              </div>
            ))}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group text-sm font-medium",
                  isActive 
                    ? "bg-accent text-accent-foreground shadow-md shadow-accent/20" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-white" : "text-sidebar-foreground/60 group-hover:text-white")} />
                {item.name}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold text-sm shrink-0">
              {user ? `${user.firstName[0]}${user.lastName[0]}` : "?"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user ? `${user.firstName} ${user.lastName}` : "..."}</p>
              <p className="text-xs text-sidebar-foreground/70 capitalize">{user?.role ?? ""}</p>
            </div>
            <button onClick={logout} title="Sign out" className="text-sidebar-foreground/50 hover:text-white transition-colors shrink-0">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-8 shadow-sm z-10 shrink-0">
          <h2 className="text-xl font-display font-semibold text-foreground">
            {NAV_ITEMS.find(i => i.href === location)?.name || "Command Center"}
          </h2>
          <a
            href={`${import.meta.env.BASE_URL}login?role=resident`}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-primary/60 text-primary hover:bg-primary/8 hover:border-primary text-sm font-semibold rounded-xl px-4 py-1.5 transition-colors"
          >
            Resident Portal
          </a>
        </header>
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto space-y-8 pb-12">
            {children}
          </div>
        </div>
      </main>

      {/* Able — AI Assistant (admin/staff only) */}
      <KayAssistant />
    </div>
  );
}

export function PageHeader({ title, description, children }: { title: string, description?: string, children?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">{title}</h1>
        {description && <p className="text-muted-foreground mt-1">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode, className?: string }) {
  return (
    <div className={cn("bg-card rounded-2xl border border-border/50 shadow-lg shadow-black/5 overflow-hidden", className)}>
      {children}
    </div>
  );
}

export function Button({ 
  children, variant = 'primary', className, ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'destructive' }) {
  const variants = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
    outline: "border-2 border-border bg-transparent hover:border-primary/50 text-foreground",
    destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-md",
  };
  
  return (
    <button 
      className={cn(
        "px-4 py-2 rounded-xl font-medium transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, variant = 'default' }: { children: ReactNode, variant?: 'default' | 'success' | 'warning' | 'danger' }) {
  const variants = {
    default: "bg-secondary text-secondary-foreground",
    success: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    warning: "bg-amber-100 text-amber-800 border border-amber-200",
    danger: "bg-destructive/10 text-destructive border border-destructive/20",
  };
  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-semibold", variants[variant])}>
      {children}
    </span>
  );
}
