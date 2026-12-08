import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PublicNavbar } from '@/components/layout/PublicNavbar'
import { PublicFooter } from '@/components/layout/PublicFooter'

export const Route = createFileRoute('/auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#141419]">
      <PublicNavbar />
      <main className="relative flex flex-1 flex-col pt-20 overflow-hidden bg-gradient-to-br from-[#141419] via-[#1c131b] to-[#141419]">
        <div className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-[#ED268F]/20 blur-3xl" />
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}
