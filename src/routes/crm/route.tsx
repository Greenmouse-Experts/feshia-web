import { Outlet, createFileRoute } from '@tanstack/react-router'
import { LayoutDashboard, Users } from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/crm', label: 'Lead Queue', icon: LayoutDashboard, exact: true },
  { to: '/crm', label: 'All Prospects', icon: Users },
]

export const Route = createFileRoute('/crm')({
  component: CrmLayout,
})

function CrmLayout() {
  return (
    <RoleGuard allowedRoles={['CUSTOMER_REP', 'SUPER_ADMIN']}>
      <DashboardShell
        workspaceTitle="Customer Rep CRM"
        roleLabel="Customer Representative"
        navItems={NAV_ITEMS}
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
