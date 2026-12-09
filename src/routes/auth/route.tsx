import { Outlet, createFileRoute } from '@tanstack/react-router'
import { PublicNavbar } from '@/components/layout/PublicNavbar'
import { PublicFooter } from '@/components/layout/PublicFooter'

export const Route = createFileRoute('/auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#121117] text-foreground">
      <PublicNavbar />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#121117] via-[#1a121b] to-[#121117] px-4 pt-28 pb-16 sm:pt-32 sm:pb-20">
        {/* Ambient rose/plum radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_78%_14%,rgba(237,38,143,0.18),transparent_70%),radial-gradient(50%_45%_at_18%_86%,rgba(131,24,67,0.22),transparent_70%)]"
        />

        {/* Subtle radial-faded dot texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.085)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_50%,#000_35%,transparent_100%)]"
        />

        <div className="relative z-10 flex w-full justify-center">
          <Outlet />
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
