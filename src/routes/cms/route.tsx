import { Outlet, createFileRoute } from '@tanstack/react-router'
import {
  Bell,
  Calendar,
  CheckSquare,
  FileText,
  HelpCircle,
  LayoutTemplate,
  UserCog,
} from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/cms', label: 'Educational Blogs', icon: FileText, exact: true },
  { to: '/cms/moderation', label: 'Student Blog Moderation', icon: CheckSquare },
  { to: '/cms/events', label: 'Events Management', icon: Calendar },
  { to: '/cms/faqs', label: 'FAQs Management', icon: HelpCircle },
  { to: '/cms/sections', label: 'Website Sections', icon: LayoutTemplate },
  { to: '/cms/notifications', label: 'Notifications', icon: Bell },
  { to: '/cms/profile', label: 'Profile Settings', icon: UserCog },
]

export const Route = createFileRoute('/cms')({
  component: CmsLayout,
})

function CmsLayout() {
  return (
    <RoleGuard allowedRoles={['ARTICLE_ADMIN', 'SUPER_ADMIN']}>
      <DashboardShell
        workspaceTitle="Content & Editorial CMS"
        roleLabel="Article Admin"
        navItems={NAV_ITEMS}
        notificationsTo="/cms/notifications"
        profileTo="/cms/profile"
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
