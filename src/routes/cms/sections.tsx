import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useCmsSections, useUpdateCmsSection } from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import type { CmsSection } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/forms/FormField'

export const Route = createFileRoute('/cms/sections')({
  component: CmsSectionsPage,
})

const SECTION_LABELS: Record<CmsSection['sectionKey'], string> = {
  home_hero: 'Home Hero Banner',
  about_us: 'About Us Page',
  contact_info: 'Official Contact Information',
}

const SECTION_ORDER: CmsSection['sectionKey'][] = ['home_hero', 'about_us', 'contact_info']

function SectionEditor({ section }: { section: CmsSection }) {
  const { user } = useAuth()
  const updateMutation = useUpdateCmsSection()
  const [draft, setDraft] = useState<Record<string, string>>(section.content ?? {})
  const displayTitle = section.title || SECTION_LABELS[section.sectionKey] || section.sectionKey

  useEffect(() => {
    setDraft(section.content ?? {})
  }, [section])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateMutation.mutateAsync({
        sectionKey: section.sectionKey,
        content: draft,
        updatedBy: user?.name ?? 'Article Admin',
      })
      toast.success(`${displayTitle} updated on public website!`)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update section'))
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{displayTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          {Object.entries(draft).map(([key, value]) => {
            const strValue = value ?? ''
            return (
              <FormField key={key} label={key}>
                {strValue.length > 80 ? (
                  <Textarea
                    rows={3}
                    value={strValue}
                    onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                  />
                ) : (
                  <Input
                    value={strValue}
                    onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                  />
                )}
              </FormField>
            )
          })}
          <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
            Save Section
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function CmsSectionsPage() {
  const { data: sections, isLoading, isError, error, refetch } = useCmsSections()

  if (isLoading) return <PageLoader label="Loading CMS sections..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Website Content Sections"
          description="Update Home Hero, About Us, and Official Contact details without developer intervention."
        />
        <ErrorState
          title="Failed to load website sections"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const orderedSections = [...(sections ?? [])].sort((a, b) => {
    const idxA = SECTION_ORDER.indexOf(a.sectionKey)
    const idxB = SECTION_ORDER.indexOf(b.sectionKey)
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB)
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Content Sections"
        description="Update Home Hero, About Us, and Official Contact details without developer intervention."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {orderedSections.map((sec) => (
          <SectionEditor key={sec.id} section={sec} />
        ))}
      </div>
    </div>
  )
}
