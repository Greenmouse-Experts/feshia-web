import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { GraduationCap, Menu, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { getDashboardRouteForRole } from '@/api/authApi'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/universities', label: 'Universities' },
  { to: '/destinations', label: 'Destinations' },
  { to: '/ai-search', label: 'AI Search' },
  { to: '/events', label: 'Events' },
  { to: '/blogs', label: 'Blogs' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
] as const

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuth()
  const openChat = useUiStore((s) => s.openChat)
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-primary">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="text-lg tracking-tight">FESHIA</span>
            <span className="block text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Edufacts Consulting
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: 'text-accent bg-accent/10' }}
              className="rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Button variant="ghost" size="sm" onClick={openChat}>
            <Sparkles className="h-4 w-4 text-accent" />
            AI Assistant
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })}
          >
            Talk to a Consultant
          </Button>
          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <Button asChild variant="outline" size="sm">
                <Link to={getDashboardRouteForRole(user.role)}>Dashboard</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={logout}>
                Sign out
              </Button>
            </div>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/auth/login">Sign In</Link>
            </Button>
          )}
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-foreground lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setMobileOpen(false)
                openChat()
              }}
            >
              <Sparkles className="h-4 w-4 text-accent" />
              Ask AI Assistant
            </Button>
            <Button
              variant="accent"
              onClick={() => {
                setMobileOpen(false)
                openEnquiryModal({ source: 'TALK_TO_CONSULTANT' })
              }}
            >
              Talk to a Consultant
            </Button>
            {user ? (
              <Button asChild onClick={() => setMobileOpen(false)}>
                <Link to={getDashboardRouteForRole(user.role)}>Go to Dashboard</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                <Link to="/auth/login">Sign In</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
