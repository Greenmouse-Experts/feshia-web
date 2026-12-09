import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

const FESHIA_LOGO =
  'https://res.cloudinary.com/greenmouse-tech/image/upload/v1750848536/feshia%20Images/Frame_1_puzgs4.png'

export const Route = createFileRoute('/auth')({
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="FESHIA Home"
        >
          <img
            src={FESHIA_LOGO}
            alt="FESHIA"
            className="h-8 w-auto object-contain"
            draggable={false}
          />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to site
        </Link>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-16 sm:py-12">
        <Outlet />
      </main>

      <footer className="pb-16 pt-2 text-center text-xs text-muted-foreground sm:py-5">
        <span>FESHIA</span>
        <span className="mx-2 text-muted-foreground/50" aria-hidden="true">
          ·
        </span>
        <Link to="/contact" className="transition-colors hover:text-foreground">
          Need help?
        </Link>
      </footer>
    </div>
  )
}
