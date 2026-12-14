import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface AuthCardProps {
  title: string
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  extra?: ReactNode
  className?: string
}

export function AuthCard({
  title,
  description,
  children,
  footer,
  extra,
  className,
}: AuthCardProps) {
  return (
    <div className={cn('w-full max-w-[400px]', className)}>
      <div className="rounded-2xl border border-white/15 bg-card p-6 shadow-2xl shadow-black/45 sm:p-8">
        <div className="mb-6">
          <h1 className="text-[1.375rem] font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {children}
      </div>

      {footer && (
        <div className="mt-5 text-center text-sm text-zinc-300">
          {footer}
        </div>
      )}

      {extra}
    </div>
  )
}
