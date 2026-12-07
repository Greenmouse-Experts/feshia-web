import { Outlet, createFileRoute } from '@tanstack/react-router'
import {
  Calendar,
  CheckSquare,
  FileText,
  HelpCircle,
  LayoutTemplate,
} from 'lucide-react'
import { DashboardShell, type SidebarNavItem } from '@/components/layout/DashboardShell'
import { RoleGuard } from '@/components/layout/RoleGuard'

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/cms', label: 'Educational Blogs', icon: FileText, exact: true },
  { to: '/cms/moderation', label: 'Student Blog Moderation', icon: CheckSquare },
  { to: '/cms/events', label: 'Events Management', icon: Calendar },
  { to: '/cms/faqs', label: 'FAQs Management', icon: HelpCircle },
  { to: '/cms/sections', label: 'Website Sections', icon: LayoutTemplate },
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
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  )
}
