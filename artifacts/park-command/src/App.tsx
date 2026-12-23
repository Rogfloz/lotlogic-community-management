import { Switch, Route, Router as WouterRouter, useRoute } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { useAuth, AuthProvider } from "./lib/useAuth";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import ResetPassword from "./pages/ResetPassword";
import ResidentPortal from "./pages/ResidentPortal";

import { Layout } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Sites from "./pages/Sites";
import Residents from "./pages/Residents";
import Vehicles from "./pages/Vehicles";
import Messages from "./pages/Messages";
import Announcements from "./pages/Announcements";
import Bulletins from "./pages/Bulletins";
import WorkOrders from "./pages/WorkOrders";
import Violations from "./pages/Violations";
import UtilityMap from "./pages/UtilityMap";
import Payments from "./pages/Payments";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function AdminRouter() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/sites" component={Sites} />
        <Route path="/residents" component={Residents} />
        <Route path="/vehicles" component={Vehicles} />
        <Route path="/messages" component={Messages} />
        <Route path="/announcements" component={Announcements} />
        <Route path="/bulletins" component={Bulletins} />
        <Route path="/work-orders" component={WorkOrders} />
        <Route path="/violations" component={Violations} />
        <Route path="/map" component={UtilityMap} />
        <Route path="/payments" component={Payments} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function AppContent() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const [isResetPage] = useRoute("/reset-password");
  const [isLoginPage] = useRoute("/login");

  if (isResetPage) return <ResetPassword />;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0f172a 100%)" }}>
        <div className="text-white/30 text-sm">Loading…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (isLoginPage) return <Login />;
    return <LandingPage />;
  }

  if (user?.mustChangePassword) return <ChangePassword />;
  if (user?.role === "resident") return <ResidentPortal />;
  return <AdminRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppContent />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
