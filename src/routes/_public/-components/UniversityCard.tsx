import { Link } from '@tanstack/react-router'
import { Building2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { University } from '@/api/types'
import { formatUniversityLocation } from '@/lib/utils'

interface UniversityCardProps {
  uni: University
}

export function UniversityCard({ uni }: UniversityCardProps) {
  return (
    <Card
      key={uni.id}
      className="flex flex-col justify-between transition-all hover:border-[#ED268F]/40 hover:shadow-md"
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-accent">
            <Building2 className="h-5 w-5" />
          </div>
          <Badge variant="outline">{uni.country}</Badge>
        </div>
        <CardTitle className="mt-3">{uni.name}</CardTitle>
        <p className="text-xs text-muted-foreground">
          {formatUniversityLocation(uni)}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {uni.overview ?? 'Institutional overview unavailable.'}
        </p>
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-medium text-muted-foreground">
            {uni.programmes.length} programme{uni.programmes.length === 1 ? '' : 's'}
          </span>
          <Button asChild size="sm" variant="accent" className="rounded-full">
            <Link to="/universities/$id" params={{ id: uni.id }}>
              View Details
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
