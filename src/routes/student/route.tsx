import { Outlet, createFileRoute } from '@tanstack/react-router'
import {
  Bell,
  Calendar,
  CreditCard,
  FileText,
  LayoutDashboard,
  MessageSquare,
  UserCog,
} from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/student', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/student/enquiries', label: 'My Enquiries', icon: MessageSquare },
  { to: '/student/appointments', label: 'Appointments', icon: Calendar },
  { to: '/student/payments', label: 'Payments', icon: CreditCard },
  { to: '/student/blogs', label: 'Student Blogs', icon: FileText },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/profile', label: 'Profile Settings', icon: UserCog },
]

export const Route = createFileRoute('/student')({
  component: StudentLayout,
})

function StudentLayout() {
  return (
    <RoleGuard allowedRoles={['REGISTERED_STUDENT']}>
      <DashboardShell
        workspaceTitle="Student Portal"
        roleLabel="Registered Student"
        navItems={NAV_ITEMS}
        notificationsTo="/student/notifications"
        profileTo="/student/profile"
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
