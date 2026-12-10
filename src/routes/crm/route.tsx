import { Outlet, createFileRoute } from '@tanstack/react-router'
import { Bell, CalendarClock, LayoutDashboard, UserCog } from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'
import { useAuth } from '@/store/authStore'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/crm', label: 'Lead Queue', icon: LayoutDashboard, exact: true },
  { to: '/crm/appointments', label: 'Appointments', icon: CalendarClock },
  { to: '/crm/notifications', label: 'Notifications', icon: Bell },
  { to: '/crm/profile', label: 'Profile Settings', icon: UserCog },
]

export const Route = createFileRoute('/crm')({
  component: CrmLayout,
})

function CrmLayout() {
  const { user } = useAuth()
  const roleLabel =
    user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Customer Representative'

  return (
    <RoleGuard allowedRoles={['CUSTOMER_REP', 'SUPER_ADMIN']}>
      <DashboardShell
        workspaceTitle="Customer Rep CRM"
        roleLabel={roleLabel}
        navItems={NAV_ITEMS}
        notificationsTo="/crm/notifications"
        profileTo="/crm/profile"
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
