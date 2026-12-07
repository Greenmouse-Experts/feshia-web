import { Outlet, createFileRoute } from '@tanstack/react-router'
import { ClipboardCheck, FolderKanban } from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/applications', label: 'Applications & Handovers', icon: FolderKanban, exact: true },
  { to: '/applications', label: 'Processing Pipeline', icon: ClipboardCheck },
]

export const Route = createFileRoute('/applications')({
  component: ApplicationsLayout,
})

function ApplicationsLayout() {
  return (
    <RoleGuard allowedRoles={['APPLICATION_ADMIN', 'SUPER_ADMIN']}>
      <DashboardShell
        workspaceTitle="Application Officer"
        roleLabel="Application Admin"
        navItems={NAV_ITEMS}
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
