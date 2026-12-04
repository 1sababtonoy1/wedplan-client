import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { DashboardSidebar } from "../components/DashboardSidebar";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    return (
    <SidebarProvider>
      <DashboardSidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <SidebarTrigger className="mb-4" />
        {children}
      </main>
    </SidebarProvider>
  )

};

export default DashboardLayout;