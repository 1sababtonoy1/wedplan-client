import { BlockedAccountGuard } from "../components/BlockedAccountGuard"
import { DashboardSidebar } from "../components/DashboardSidebar"

export default function ProfileSettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:flex-row lg:items-start lg:gap-8 lg:p-8">
      <DashboardSidebar />
      <main className="min-w-0 flex-1">
        <BlockedAccountGuard>{children}</BlockedAccountGuard>
      </main>
    </div>
  )
}
