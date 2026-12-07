import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useCmsSections, useUpdateCmsSection } from '@/api/cmsApi'
import type { CmsSection } from '@/api/types'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/forms/FormField'

export const Route = createFileRoute('/cms/sections')({
  component: CmsSectionsPage,
})

function SectionEditor({ section }: { section: CmsSection }) {
  const { user } = useAuth()
  const updateMutation = useUpdateCmsSection()
  const [draft, setDraft] = useState<Record<string, string>>(section.content)

  useEffect(() => {
    setDraft(section.content)
  }, [section])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateMutation.mutateAsync({
      sectionKey: section.sectionKey,
      content: draft,
      updatedBy: user?.name ?? 'Article Admin',
    })
    toast.success(`${section.title} updated on public website!`)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{section.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          {Object.entries(draft).map(([key, value]) => (
            <FormField key={key} label={key}>
              {value.length > 80 ? (
                <Textarea
                  rows={3}
                  value={value}
                  onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                />
              ) : (
                <Input
                  value={value}
                  onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                />
              )}
            </FormField>
          ))}
          <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
            Save Section
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function CmsSectionsPage() {
  const { data: sections, isLoading } = useCmsSections()

  if (isLoading) return <PageLoader label="Loading CMS sections..." />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Content Sections"
        description="Update Home Hero, About Us, and Official Contact details without developer intervention."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {(sections ?? []).map((sec) => (
          <SectionEditor key={sec.id} section={sec} />
        ))}
      </div>
    </div>
  )
}
