import { Outlet, createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  Bell,
  CreditCard,
  GraduationCap,
  History,
  Settings,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import {
  DashboardShell,
  type SidebarNavItem,
} from "@/components/layout/DashboardShell";
import { RoleGuard } from "@/components/layout/RoleGuard";

const NAV_ITEMS: SidebarNavItem[] = [
  { to: "/admin", label: "Analytics & Overview", icon: BarChart3, exact: true },
  { to: "/admin/users", label: "Users & RBAC", icon: ShieldCheck },
  { to: "/admin/universities", label: "Institutions", icon: GraduationCap },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
  { to: "/admin/settings", label: "Settings & API Sync", icon: Settings },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/profile", label: "Profile Settings", icon: UserCog },
];

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <DashboardShell
        workspaceTitle="Super Admin Console"
        roleLabel="Super Admin"
        navItems={NAV_ITEMS}
        notificationsTo="/admin/notifications"
        profileTo="/admin/profile"
      >
        <Outlet />
      </DashboardShell>
    </RoleGuard>
  );
}
