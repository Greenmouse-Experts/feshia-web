import { Link } from '@tanstack/react-router'
import { BadgeCheck, Building2, ExternalLink, MapPin } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/layout/EmptyState'
import { formatUniversityLocation, toExternalUrl } from '@/lib/utils'
import type { University } from '@/api/types'
import { useUiStore } from '@/store/uiStore'
import { useUniversityGate } from '@/hooks/useUniversityGate'

export function UniversityGrid({
  universities,
  onResetFilters,
}: {
  universities: University[]
  onResetFilters: () => void
}) {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal)
  const { hasSubmittedEnquiry, handleDetailsClick, handleWebsiteClick } =
    useUniversityGate()

  if (universities.length === 0) {
    return (
      <EmptyState
        title="No matching universities found"
        description="Try adjusting your search query or clearing the country filter."
        action={
          <Button variant="outline" onClick={onResetFilters}>
            Reset Filters
          </Button>
        }
      />
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {universities.map((uni) => {
        const isVerified =
          uni.verificationStatus === 'VERIFIED' || uni.verificationStatus === 'PUBLISHED'
        const locationLabel = formatUniversityLocation(uni)
        const websiteHref = toExternalUrl(uni.website)
        return (
          <Card key={uni.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                {uni.logoUrl ? (
                  <img
                    src={uni.logoUrl}
                    alt={`${uni.name} logo`}
                    className="h-10 w-10 rounded-lg border border-border bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Building2 className="h-5 w-5" />
                  </div>
                )}
                <div className="flex flex-wrap justify-end gap-1.5">
                  <Badge variant="outline">{uni.country}</Badge>
                  {isVerified && (
                    <Badge variant="success" className="gap-1">
                      <BadgeCheck className="h-3 w-3" />
                      Verified
                    </Badge>
                  )}
                </div>
              </div>
              <CardTitle className="mt-3">{uni.name}</CardTitle>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{locationLabel}</span>
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="line-clamp-3 text-sm text-muted-foreground">
                {uni.overview ?? 'Institutional overview unavailable.'}
              </p>
              {(uni.institutionType || uni.domain) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {uni.institutionType && (
                    <Badge variant="secondary" className="text-[11px]">
                      {uni.institutionType}
                    </Badge>
                  )}
                  {uni.domain && (
                    <Badge variant="outline" className="text-[11px] font-normal text-muted-foreground">
                      {uni.domain}
                    </Badge>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                {websiteHref ? (
                  hasSubmittedEnquiry ? (
                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      Official Site
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handleWebsiteClick(e, uni, websiteHref)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      Official Site
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )
                ) : (
                  <span className="text-xs text-muted-foreground">Site unavailable</span>
                )}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      openEnquiryModal({
                        source: 'UNIVERSITY_KNOW_MORE',
                        universityId: uni.id,
                        universityName: uni.name,
                        destinationCountry: uni.country,
                      })
                    }
                  >
                    Know More
                  </Button>
                  <Button asChild size="sm" variant="accent">
                    <Link
                      to="/universities/$id"
                      params={{ id: uni.id }}
                      onClick={(e) => handleDetailsClick(e, uni)}
                    >
                      Details
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
