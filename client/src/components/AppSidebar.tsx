import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  FileText, 
  Calendar, 
  DollarSign, 
  Settings,
  Users,
  ClipboardList,
  BarChart3,
  Activity
} from "lucide-react";
import { Link, useLocation } from "wouter";

interface AppSidebarProps {
  userRole: "patient" | "provider" | "admin";
}

const menuItems = {
  patient: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/patient" },
    { title: "Care Journey", icon: Activity, url: "/patient/journey" },
    { title: "Authorizations", icon: FileText, url: "/patient/authorizations" },
    { title: "Appointments", icon: Calendar, url: "/patient/appointments" },
    { title: "Cost Estimates", icon: DollarSign, url: "/patient/costs" },
    { title: "Settings", icon: Settings, url: "/patient/settings" },
  ],
  provider: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/provider" },
    { title: "Patient Queue", icon: Users, url: "/provider/patients" },
    { title: "Submit Authorization", icon: ClipboardList, url: "/provider/submit" },
    { title: "Pending Requests", icon: FileText, url: "/provider/pending" },
    { title: "Analytics", icon: BarChart3, url: "/provider/analytics" },
    { title: "Settings", icon: Settings, url: "/provider/settings" },
  ],
  admin: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/admin" },
    { title: "Authorization Queue", icon: ClipboardList, url: "/admin/queue" },
    { title: "Analytics", icon: BarChart3, url: "/admin/analytics" },
    { title: "Patients", icon: Users, url: "/admin/patients" },
    { title: "Providers", icon: Activity, url: "/admin/providers" },
    { title: "Settings", icon: Settings, url: "/admin/settings" },
  ],
};

export function AppSidebar({ userRole }: AppSidebarProps) {
  const [location] = useLocation();
  const items = menuItems[userRole];
  const basePath = `/${userRole}`;

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href={basePath} className="flex items-center gap-2 hover-elevate rounded-md p-1 -m-1">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-semibold text-sm">CS</span>
          </div>
          <div>
            <div className="font-semibold">CareSync™</div>
            <div className="text-xs text-muted-foreground capitalize">{userRole} Portal</div>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isDashboard = item.title === "Dashboard";
                const isActive = location === item.url || (!isDashboard && location === basePath);
                
                return (
                  <SidebarMenuItem key={item.title}>
                    {isDashboard ? (
                      <SidebarMenuButton asChild isActive={isActive}>
                        <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    ) : (
                      <SidebarMenuButton 
                        onClick={() => console.log(`${item.title} - Coming soon in full application`)}
                        data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                        className="cursor-pointer"
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        <span className="ml-auto text-xs text-muted-foreground">Soon</span>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="text-xs text-muted-foreground">
          v1.0.0 • HIPAA Compliant
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
