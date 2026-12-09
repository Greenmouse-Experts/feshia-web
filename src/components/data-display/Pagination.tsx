import { useCallback } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '@/api/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function parsePositivePage(value: unknown, fallback = 1): number {
  const num = Number(value)
  return Number.isFinite(num) && num >= 1 ? Math.floor(num) : fallback
}

/**
 * Reads the current page from TanStack Router URL searchParams and returns a
 * helper to update searchParams cleanly while keeping other query params intact.
 */
export function usePaginationSearchParams(paramName = 'page') {
  const rawSearch = useSearch({ strict: false }) as Record<string, unknown> | undefined
  const navigate = useNavigate()

  const page = parsePositivePage(rawSearch?.[paramName], 1)

  const setPage = useCallback(
    (nextPage: number) => {
      const normalized = Math.max(1, Math.floor(nextPage))
      void navigate({
        to: '.' as never,
        search: ((prev: Record<string, unknown>) => ({
          ...(prev ?? {}),
          [paramName]: normalized,
        })) as never,
      })
    },
    [navigate, paramName],
  )

  return { page, setPage }
}

function buildPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p++) {
    pages.push(p)
  }
  if (end < totalPages - 1) pages.push('ellipsis')

  pages.push(totalPages)
  return pages
}

export interface PaginationProps {
  meta?: PaginationMeta | null
  paramName?: string
  showSummary?: boolean
  hideWhenSinglePage?: boolean
  className?: string
}

export function Pagination({
  meta,
  paramName = 'page',
  showSummary = true,
  hideWhenSinglePage = true,
  className,
}: PaginationProps) {
  const { page: searchPage, setPage } = usePaginationSearchParams(paramName)

  if (!meta) return null

  const totalPages = Math.max(1, meta.totalPages)
  const currentPage = Math.min(totalPages, searchPage || meta.page || 1)

  if (hideWhenSinglePage && totalPages <= 1) {
    return null
  }

  const pageItems = buildPageNumbers(currentPage, totalPages)
  const startItem = meta.total === 0 ? 0 : (currentPage - 1) * meta.limit + 1
  const endItem = Math.min(meta.total, currentPage * meta.limit)

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      {showSummary ? (
        <p className="text-xs text-muted-foreground">
          Showing <span className="font-medium text-foreground">{startItem}</span>–
          <span className="font-medium text-foreground">{endItem}</span> of{' '}
          <span className="font-medium text-foreground">{meta.total.toLocaleString()}</span> • Page{' '}
          {currentPage} of {totalPages}
        </p>
      ) : (
        <span />
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={currentPage <= 1}
          onClick={() => setPage(currentPage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </Button>

        {pageItems.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-xs text-muted-foreground select-none"
            >
              …
            </span>
          ) : (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={item === currentPage ? 'accent' : 'outline'}
              className="min-w-8 px-2.5"
              aria-current={item === currentPage ? 'page' : undefined}
              onClick={() => setPage(item)}
            >
              {item}
            </Button>
          ),
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={currentPage >= totalPages}
          onClick={() => setPage(currentPage + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  )
}
