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
import { useToast } from "@/hooks/use-toast";

interface AppSidebarProps {
  userRole: "patient" | "provider" | "admin";
}

const menuItems = {
  patient: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/patient", implemented: true },
    { title: "Care Journey", icon: Activity, url: "/patient/journey", implemented: false },
    { title: "Authorizations", icon: FileText, url: "/patient/authorizations", implemented: false },
    { title: "Appointments", icon: Calendar, url: "/patient/appointments", implemented: false },
    { title: "Cost Estimates", icon: DollarSign, url: "/patient/costs", implemented: false },
    { title: "Settings", icon: Settings, url: "/patient/settings", implemented: false },
  ],
  provider: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/provider", implemented: true },
    { title: "Patient Queue", icon: Users, url: "/provider/patients", implemented: false },
    { title: "Submit Authorization", icon: ClipboardList, url: "/provider/submit", implemented: true },
    { title: "Pending Requests", icon: FileText, url: "/provider/pending", implemented: false },
    { title: "Analytics", icon: BarChart3, url: "/provider/analytics", implemented: false },
    { title: "Settings", icon: Settings, url: "/provider/settings", implemented: false },
  ],
  admin: [
    { title: "Dashboard", icon: LayoutDashboard, url: "/admin", implemented: true },
    { title: "Authorization Queue", icon: ClipboardList, url: "/admin/queue", implemented: false },
    { title: "Analytics", icon: BarChart3, url: "/admin/analytics", implemented: false },
    { title: "Patients", icon: Users, url: "/admin/patients", implemented: false },
    { title: "Providers", icon: Activity, url: "/admin/providers", implemented: false },
    { title: "Settings", icon: Settings, url: "/admin/settings", implemented: false },
  ],
};

export function AppSidebar({ userRole }: AppSidebarProps) {
  const [location] = useLocation();
  const { toast } = useToast();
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
                const isActive = location === item.url;
                
                return (
                  <SidebarMenuItem key={item.title}>
                    {item.implemented ? (
                      <SidebarMenuButton asChild isActive={isActive}>
                        <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    ) : (
                      <SidebarMenuButton 
                        onClick={(e) => {
                          e.preventDefault();
                          toast({
                            title: "Coming Soon",
                            description: `${item.title} will be available in the full application.`,
                          });
                        }}
                        data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                        className="cursor-pointer opacity-60"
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
