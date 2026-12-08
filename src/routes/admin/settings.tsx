import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { RefreshCw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  useReindexEmbeddings,
  useSystemSettings,
  useTriggerUniversitySync,
  useUpdateSystemSettings,
} from '@/api/adminApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/forms/FormField'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/admin/settings')({
  component: AdminSettingsPage,
})

function AdminSettingsPage() {
  const { data: settings, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const syncMutation = useTriggerUniversitySync()
  const reindexMutation = useReindexEmbeddings()

  const [expiryHours, setExpiryHours] = useState(72)
  const [countriesText, setCountriesText] = useState(
    'United Kingdom, United States, Canada, Germany, China, Russia',
  )
  const [forceReindex, setForceReindex] = useState(false)

  useEffect(() => {
    if (settings) {
      setExpiryHours(settings.invitation_token_expiry_hours)
      setCountriesText(settings.university_sync_countries.join(', '))
    }
  }, [settings])

  if (isLoading || !settings) return <PageLoader label="Loading system settings..." />

  const parsedCountries = countriesText
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateMutation.mutateAsync({
        invitation_token_expiry_hours: expiryHours,
        university_sync_countries: parsedCountries,
      })
      toast.success('System settings saved!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & API Sync Health"
        description="Configure registration invitation expiry, sync countries, university directory sync, and AI search embeddings."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Platform Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <FormField label="Registration Invitation Expiry (Hours)" required>
                <Input
                  type="number"
                  min={1}
                  value={expiryHours}
                  onChange={(e) => setExpiryHours(Number(e.target.value))}
                />
              </FormField>
              <FormField
                label="University Sync Countries"
                hint="Comma-separated country names synced from public university APIs"
              >
                <Input
                  value={countriesText}
                  onChange={(e) => setCountriesText(e.target.value)}
                />
              </FormField>
              <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>University API Sync Health</CardTitle>
              <Button
                size="sm"
                variant="outline"
                disabled={syncMutation.isPending}
                onClick={async () => {
                  try {
                    await syncMutation.mutateAsync({ countries: parsedCountries })
                    toast.success('University directory sync triggered!')
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Sync failed')
                  }
                }}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`}
                />
                Run Sync Now
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Last global sync:{' '}
                  {settings.lastUniversitySyncAt
                    ? formatDateTime(settings.lastUniversitySyncAt)
                    : 'Not yet synced'}
                </span>
                <span className="font-semibold text-foreground">
                  {settings.cachedUniversities.toLocaleString()} cached universities
                </span>
              </div>
              {settings.syncHealth.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                  No external sync runs recorded yet. Click "Run Sync Now" to populate the live university directory.
                </p>
              ) : (
                settings.syncHealth.map((item) => (
                  <div
                    key={item.provider}
                    className="flex items-center justify-between rounded-lg border border-border p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">{item.provider}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.recordsCount.toLocaleString()} cached records •{' '}
                        {formatDateTime(item.lastSync)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-accent" />
                AI Search Embeddings Index
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">Force Full Reindex</p>
                  <p className="text-xs text-muted-foreground">
                    Rebuild vector embeddings across universities, destinations, and blogs.
                  </p>
                </div>
                <Switch checked={forceReindex} onCheckedChange={setForceReindex} />
              </div>
              <Button
                variant="outline"
                disabled={reindexMutation.isPending}
                onClick={async () => {
                  try {
                    await reindexMutation.mutateAsync({
                      entityType: 'all',
                      forceReindex,
                    })
                    toast.success('AI embeddings reindex started!')
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Reindex failed')
                  }
                }}
              >
                <Sparkles className="h-4 w-4 text-accent" />
                {reindexMutation.isPending ? 'Reindexing...' : 'Reindex Embeddings'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
