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
import { extract_message } from '@/api/client'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/forms/FormField'
import { CountryMultiSelect } from '@/components/forms/CountryMultiSelect'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/admin/settings')({
  component: AdminSettingsPage,
})

function AdminSettingsPage() {
  const { data: settings, isLoading, isError, error, refetch } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const syncMutation = useTriggerUniversitySync()
  const reindexMutation = useReindexEmbeddings()

  const [expiryHours, setExpiryHours] = useState(72)
  const [selectedCountries, setSelectedCountries] = useState<string[]>([
    'United Kingdom',
    'United States',
    'Canada',
    'Germany',
    'China',
    'Russia',
  ])
  const [forceReindex, setForceReindex] = useState(false)

  useEffect(() => {
    if (settings) {
      setExpiryHours(settings.invitation_token_expiry_hours)
      setSelectedCountries(settings.university_sync_countries)
    }
  }, [settings])

  if (isLoading) return <PageLoader label="Loading system settings..." />
  if (isError || !settings) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="System Settings & API Sync Health"
          description="Configure registration invitation expiry, sync countries, university directory sync, and AI search embeddings."
        />
        <ErrorState
          title="Failed to load system settings"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await updateMutation.mutateAsync({
        invitation_token_expiry_hours: expiryHours,
        university_sync_countries: selectedCountries,
      })
      toast.success('System settings saved!')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save settings'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & API Sync Health"
        description="Configure registration invitation expiry, sync countries, university directory sync, and AI search embeddings."
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Card className="min-w-0">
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
                  htmlFor="university-sync-countries"
                  hint="Select countries synced from public university APIs"
                >
                  <CountryMultiSelect
                    id="university-sync-countries"
                    value={selectedCountries}
                    onChange={setSelectedCountries}
                    disabled={updateMutation.isPending}
                  />
                </FormField>
                <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 shrink-0 text-accent" />
                AI Search Embeddings Index
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
                <div className="min-w-0">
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
                    toast.error(extract_message(err, 'Reindex failed'))
                  }
                }}
              >
                <Sparkles className="h-4 w-4 text-accent" />
                {reindexMutation.isPending ? 'Reindexing...' : 'Reindex Embeddings'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle>University API Sync Health</CardTitle>
            <Button
              size="sm"
              variant="outline"
              disabled={syncMutation.isPending}
              onClick={async () => {
                try {
                  await syncMutation.mutateAsync({ countries: selectedCountries })
                  toast.success('University directory sync triggered!')
                } catch (err) {
                  toast.error(extract_message(err, 'Sync failed'))
                }
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`}
              />
              Run Sync Now
            </Button>
          </CardHeader>
          <CardContent className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                Last global sync:{' '}
                {settings.lastUniversitySyncAt
                  ? formatDateTime(settings.lastUniversitySyncAt)
                  : 'Not yet synced'}
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {settings.cachedUniversities.toLocaleString()} cached universities
              </span>
            </div>
            {settings.syncHealth.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                No external sync runs recorded yet. Click "Run Sync Now" to populate the live university directory.
              </p>
            ) : (
              <div className="space-y-2.5">
                {settings.syncHealth.map((item) => {
                  const countLabel =
                    item.upserted !== undefined
                      ? `${item.upserted.toLocaleString()} upserted / ${(item.fetched ?? 0).toLocaleString()} fetched`
                      : `${item.recordsCount.toLocaleString()} cached records`
                  const durationLabel =
                    item.durationMs !== undefined && item.durationMs > 0
                      ? ` • ${(item.durationMs / 1000).toFixed(1)}s`
                      : ''
                  return (
                    <div
                      key={item.provider}
                      className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{item.provider}</p>
                            {item.rateLimited && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                Rate limited
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {countLabel}
                            {durationLabel} • {formatDateTime(item.lastSync)}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                      {item.error && (
                        <p className="break-words text-xs text-destructive">
                          Error: {item.error}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {settings.recentSources.length > 0 && (
              <div className="min-w-0 space-y-2 border-t border-border pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Recent Synced Sources ({settings.recentSources.length})
                </p>
                <div className="space-y-1.5">
                  {settings.recentSources.slice(0, 5).map((src) => (
                    <div
                      key={src.id}
                      className="flex min-w-0 flex-col gap-1 rounded-lg border border-border/60 bg-secondary/35 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span className="shrink-0 font-semibold text-foreground">
                          {src.provider}
                        </span>
                        <span
                          className="min-w-0 flex-1 truncate text-muted-foreground"
                          title={src.sourceUrl}
                        >
                          {src.sourceUrl}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(src.lastSyncedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
