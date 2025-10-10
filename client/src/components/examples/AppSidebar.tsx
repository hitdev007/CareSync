import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "../AppSidebar";

export default function AppSidebarExample() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-[600px] w-full">
        <AppSidebar userRole="patient" />
        <div className="flex-1 p-4 bg-background">
          <h3 className="font-semibold">Main Content Area</h3>
        </div>
      </div>
    </SidebarProvider>
  );
}
