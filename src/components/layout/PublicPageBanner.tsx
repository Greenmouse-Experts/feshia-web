import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

interface PublicPageBannerProps {
  eyebrow?: string
  title: string
  description: string
  breadcrumbLabel: string
  actions?: ReactNode
}

export function PublicPageBanner({
  eyebrow,
  title,
  description,
  breadcrumbLabel,
  actions,
}: PublicPageBannerProps) {
  return (
    <section className="relative overflow-hidden bg-[#141419] text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#ED268F]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-[#ED268F]/15 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center gap-1.5 text-xs text-zinc-400">
          <Link to="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#ED268F]" />
          <span className="text-zinc-200 font-medium">{breadcrumbLabel}</span>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2.5">
            {eyebrow && (
              <span className="inline-block rounded-full border border-[#ED268F]/40 bg-[#ED268F]/15 px-3 py-0.5 text-xs font-semibold text-pink-200">
                {eyebrow}
              </span>
            )}
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base leading-relaxed">
              {description}
            </p>
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>
    </section>
  )
}
