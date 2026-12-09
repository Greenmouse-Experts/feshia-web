import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  ExternalLink,
  GraduationCap,
  LogOut,
  Menu,
  UserCog,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { NotificationsPopover } from '@/components/layout/NotificationsPopover'
import { useAuth } from '@/store/authStore'
import { cn } from '@/lib/utils'

export interface SidebarNavItem {
  to: string
  label: string
  icon: LucideIcon
  exact?: boolean
}

interface DashboardShellProps {
  workspaceTitle: string
  roleLabel: string
  navItems: SidebarNavItem[]
  notificationsTo?: string
  profileTo?: string
  children: ReactNode
}

export function DashboardShell({
  workspaceTitle,
  roleLabel,
  navItems,
  notificationsTo,
  profileTo,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate({ to: '/auth/login' })
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-primary text-primary-foreground lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-800 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">FESHIA</p>
            <p className="text-[11px] text-slate-300">{workspaceTitle}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.exact ?? false }}
                activeProps={{
                  className: 'bg-white/10 text-white font-semibold',
                }}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-800 p-4 space-y-3">
          <Link
            to="/"
            className="flex items-center gap-2 text-xs text-slate-300 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Website
          </Link>
          <div className="rounded-lg bg-white/5 p-3">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
            <Badge variant="accent" className="mt-2 bg-pink-500/20 text-pink-200 border-transparent">
              {roleLabel}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-primary text-primary-foreground">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="font-bold">FESHIA • {workspaceTitle}</span>
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
            <div className="border-t border-slate-800 p-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-2 text-foreground lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-sm font-semibold text-foreground sm:text-base">
              {workspaceTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <NotificationsPopover notificationsTo={notificationsTo} />
            {profileTo ? (
              <Link
                to={profileTo}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-secondary"
                title="Profile Settings"
              >
                <div className={cn('hidden text-right sm:block')}>
                  <p className="text-xs font-semibold text-foreground">{user?.name}</p>
                  <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-accent">
                  <UserCog className="h-4 w-4" />
                </div>
              </Link>
            ) : (
              <div className={cn('hidden text-right sm:block')}>
                <p className="text-xs font-semibold text-foreground">{user?.name}</p>
                <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {user?.mustChangePassword && (
            <div
              role="alert"
              className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold">Password change required</p>
                  <p className="text-xs text-amber-800">
                    You signed in with an initial temporary password. Update it in Account Settings to secure your workspace.
                  </p>
                </div>
              </div>
              {profileTo && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                >
                  <Link to={profileTo}>Update Password</Link>
                </Button>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  )
}
