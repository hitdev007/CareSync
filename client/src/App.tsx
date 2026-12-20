import { Switch, Route, Redirect, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogOut, User as UserIcon, RefreshCw } from "lucide-react";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/LandingPage";
import RoleSelection from "@/pages/RoleSelection";
import PatientDashboard from "@/pages/PatientDashboard";
import ProviderDashboard from "@/pages/ProviderDashboard";
import ProviderSubmitAuth from "@/pages/ProviderSubmitAuth";
import AdminDashboard from "@/pages/AdminDashboard";
import ProviderAuthDetail from "@/pages/ProviderAuthDetail";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: "patient" | "provider" | "admin";
}

function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const { user } = useAuth();
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  const getUserInitials = () => {
    if (!user) return "U";
    const first = user.firstName?.charAt(0) || "";
    const last = user.lastName?.charAt(0) || "";
    return (first + last).toUpperCase() || user.email?.charAt(0).toUpperCase() || "U";
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar userRole={userRole} />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between px-4 py-3 border-b border-border">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" data-testid="button-user-menu">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.email || "User"} />
                      <AvatarFallback>{getUserInitials()}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled>
                    <UserIcon className="mr-2 h-4 w-4" />
                    <span>{user?.email}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <a href="/select-role" data-testid="link-change-role">
                      <RefreshCw className="mr-2 h-4 w-4" />
                      <span>Change Role</span>
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/api/logout" data-testid="link-logout">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppRouter() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <>
          <Route path="/" component={LandingPage} />
          <Route path="/:rest*">
            <Redirect to="/" />
          </Route>
        </>
      ) : !user?.role ? (
        <>
          <Route path="/" component={RoleSelection} />
          <Route path="/select-role" component={RoleSelection} />
          <Route path="/:rest*">
            <Redirect to="/" />
          </Route>
        </>
      ) : (
        <>
          <Route path="/">
            {() => {
              if (user.role === "patient") {
                return (
                  <DashboardLayout userRole="patient">
                    <PatientDashboard />
                  </DashboardLayout>
                );
              }
              if (user.role === "provider") {
                return (
                  <DashboardLayout userRole="provider">
                    <ProviderDashboard />
                  </DashboardLayout>
                );
              }
              if (user.role === "admin") {
                return (
                  <DashboardLayout userRole="admin">
                    <AdminDashboard />
                  </DashboardLayout>
                );
              }
              return <RoleSelection />;
            }}
          </Route>

          <Route path="/select-role" component={RoleSelection} />
          
          <Route path="/patient">
            <DashboardLayout userRole="patient">
              <PatientDashboard />
            </DashboardLayout>
          </Route>
          
          <Route path="/provider">
            <DashboardLayout userRole="provider">
              <ProviderDashboard />
            </DashboardLayout>
          </Route>

          <Route path="/provider/submit">
            <DashboardLayout userRole="provider">
              <ProviderSubmitAuth />
            </DashboardLayout>
          </Route>

          <Route path="/provider/authorization/:id">
            {(params) => (
              <DashboardLayout userRole="provider">
                <ProviderAuthDetail />
              </DashboardLayout>
            )}
          </Route>
          
          <Route path="/admin">
            <DashboardLayout userRole="admin">
              <AdminDashboard />
            </DashboardLayout>
          </Route>
          
          <Route component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          {import.meta.env.VITE_STATIC_DEMO === "true" ? (
            // GitHub Pages has no SPA rewrites — hash routing keeps deep
            // links working under the /CareSync/ base path.
            <Router hook={useHashLocation}>
              <AppRouter />
            </Router>
          ) : (
            <AppRouter />
          )}
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
