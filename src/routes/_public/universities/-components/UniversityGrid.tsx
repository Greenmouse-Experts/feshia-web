import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/layout/EmptyState'
import type { University } from '@/api/types'
import { UniversityCard } from './UniversityCard'

export function UniversityGrid({
  universities,
  onResetFilters,
}: {
  universities: University[]
  onResetFilters: () => void
}) {
  if (universities.length === 0) {
    return (
      <EmptyState
        title="No matching universities found"
        description="Try adjusting your search term, study level, or destination filter."
        action={
          <Button variant="outline" onClick={onResetFilters}>
            Reset Filters
          </Button>
        }
      />
    )
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {universities.map((uni) => (
        <UniversityCard key={uni.id} uni={uni} />
      ))}
    </div>
  )
}
