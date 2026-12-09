import { Link } from '@tanstack/react-router'
import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { extract_message } from '@/lib/extractMessage'
import { cn } from '@/lib/utils'

export interface ErrorStateProps {
  title?: string
  message?: string
  error?: unknown
  onRetry?: () => void
  backTo?: string
  backLabel?: string
  className?: string
}

export function ErrorState({
  title,
  message,
  error,
  onRetry,
  backTo,
  backLabel = 'Go Back',
  className,
}: ErrorStateProps) {
  const resolvedTitle = title ?? 'Unable to load data'
  const resolvedMessage =
    message ?? extract_message(error, 'Request failed. Please try again.')

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{resolvedTitle}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{resolvedMessage}</p>
      {(onRetry || backTo) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RotateCcw className="h-3.5 w-3.5" />
              Try Again
            </Button>
          )}
          {backTo && (
            <Button size="sm" variant="ghost" asChild>
              <Link to={backTo}>
                <ArrowLeft className="h-3.5 w-3.5" />
                {backLabel}
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
