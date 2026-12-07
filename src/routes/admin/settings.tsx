import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import {
  useSystemSettings,
  useTriggerUniversitySync,
  useUpdateSystemSettings,
} from '@/api/adminApi'
import { useAuth } from '@/store/authStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/forms/FormField'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/admin/settings')({
  component: AdminSettingsPage,
})

function AdminSettingsPage() {
  const { user } = useAuth()
  const { data: settings, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const syncMutation = useTriggerUniversitySync()

  const [expiryHours, setExpiryHours] = useState(72)
  const [syncInterval, setSyncInterval] = useState(24)
  const [aiSearch, setAiSearch] = useState(true)
  const [aiChat, setAiChat] = useState(true)
  const [disclaimer, setDisclaimer] = useState('')

  useEffect(() => {
    if (settings) {
      setExpiryHours(settings.invitationExpiryHours)
      setSyncInterval(settings.apiSyncIntervalHours)
      setAiSearch(settings.enableAiDeepSearch)
      setAiChat(settings.enableAiChatbot)
      setDisclaimer(settings.aiDisclaimerText)
    }
  }, [settings])

  if (isLoading || !settings) return <PageLoader label="Loading system settings..." />

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateMutation.mutateAsync({
      invitationExpiryHours: expiryHours,
      apiSyncIntervalHours: syncInterval,
      enableAiDeepSearch: aiSearch,
      enableAiChatbot: aiChat,
      aiDisclaimerText: disclaimer,
    })
    toast.success('System settings saved!')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & API Sync Health"
        description="Configure registration invitation expiry, AI safety disclaimers, and external university API sync."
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
              <FormField label="University API Sync Interval (Hours)" required>
                <Input
                  type="number"
                  min={1}
                  value={syncInterval}
                  onChange={(e) => setSyncInterval(Number(e.target.value))}
                />
              </FormField>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span className="text-sm font-medium">Enable AI Deep Search</span>
                <Switch checked={aiSearch} onCheckedChange={setAiSearch} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span className="text-sm font-medium">Enable AI Conversational Chatbot</span>
                <Switch checked={aiChat} onCheckedChange={setAiChat} />
              </div>
              <FormField label="AI Non-Guarantee Disclaimer">
                <Textarea
                  rows={3}
                  value={disclaimer}
                  onChange={(e) => setDisclaimer(e.target.value)}
                />
              </FormField>
              <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
                Save Configuration
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>University API Sync Health</CardTitle>
            <Button
              size="sm"
              variant="outline"
              disabled={syncMutation.isPending}
              onClick={async () => {
                await syncMutation.mutateAsync({
                  actorId: user?.id ?? 'usr-super-1',
                  actorName: user?.name ?? 'Super Admin',
                })
                toast.success('University directory sync completed!')
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              Run Sync Now
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Last global sync: {formatDateTime(settings.lastUniversitySyncAt)}
            </p>
            {settings.syncHealth.map((item) => (
              <div
                key={item.provider}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div>
                  <p className="text-sm font-semibold">{item.provider}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.recordsCount.toLocaleString()} cached records • {formatDateTime(item.lastSync)}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
