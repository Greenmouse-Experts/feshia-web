import { useState } from 'react'
import { CalendarClock, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  useAdminIntakes,
  useCreateAdminIntake,
  useDeleteAdminIntake,
  useUpdateAdminIntake,
} from '@/api/adminApi'
import { extract_message } from '@/api/client'
import type { TargetIntake } from '@/api/types'
import { FormField } from '@/components/forms/FormField'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

function toDateInputValue(value?: string | null): string {
  if (!value) return ''
  const trimmed = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function formatIntakeDate(value?: string | null): string {
  const dateOnly = toDateInputValue(value)
  return dateOnly || '—'
}

export function TargetIntakesCard() {
  const intakesQuery = useAdminIntakes()
  const createMutation = useCreateAdminIntake()
  const updateMutation = useUpdateAdminIntake()
  const deleteMutation = useDeleteAdminIntake()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [isActive, setIsActive] = useState(true)
  const [pendingRowId, setPendingRowId] = useState<string | null>(null)

  const resetForm = () => {
    setEditingId(null)
    setLabel('')
    setStartDate('')
    setEndDate('')
    setSortOrder('0')
    setIsActive(true)
  }

  const startEdit = (item: TargetIntake) => {
    setEditingId(item.id)
    setLabel(item.label)
    setStartDate(toDateInputValue(item.startDate))
    setEndDate(toDateInputValue(item.endDate))
    setSortOrder(String(item.sortOrder ?? 0))
    setIsActive(item.isActive)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedLabel = label.trim()
    if (!trimmedLabel) {
      toast.error('Please enter an intake label (e.g. September 2027).')
      return
    }
    if (!endDate) {
      toast.error('Please select an end date.')
      return
    }

    const parsedOrder = Number.parseInt(sortOrder, 10)
    const normalizedOrder = Number.isFinite(parsedOrder) ? parsedOrder : 0

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          label: trimmedLabel,
          endDate,
          startDate: startDate || null,
          isActive,
          sortOrder: normalizedOrder,
        })
        toast.success(`Updated intake "${trimmedLabel}".`)
      } else {
        await createMutation.mutateAsync({
          label: trimmedLabel,
          endDate,
          startDate: startDate || undefined,
          isActive,
          sortOrder: normalizedOrder,
        })
        toast.success(`Created intake "${trimmedLabel}".`)
      }
      resetForm()
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save target intake'))
    }
  }

  const handleToggleActive = async (item: TargetIntake, nextActive: boolean) => {
    setPendingRowId(item.id)
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        isActive: nextActive,
      })
      toast.success(
        nextActive
          ? `"${item.label}" activated.`
          : `"${item.label}" deactivated.`,
      )
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update intake status'))
    } finally {
      setPendingRowId((curr) => (curr === item.id ? null : curr))
    }
  }

  const handleDelete = async (item: TargetIntake) => {
    setPendingRowId(item.id)
    try {
      await deleteMutation.mutateAsync(item.id)
      if (editingId === item.id) resetForm()
      toast.success(`Removed intake "${item.label}".`)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to delete target intake'))
    } finally {
      setPendingRowId((curr) => (curr === item.id ? null : curr))
    }
  }

  const intakes = intakesQuery.data ?? []
  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="h-4 w-4 text-accent" />
          Enquiry Target Intakes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-xs text-muted-foreground">
          Configure study intake options shown in the public enquiry form. Intakes automatically hide from students once their end date passes or when deactivated.
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-border bg-secondary/20 p-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Intake Label" required>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. September 2027"
              />
            </FormField>
            <FormField label="Start Date" hint="Optional">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </FormField>
            <FormField label="End Date" required hint="Active through 23:59:59 UTC">
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </FormField>
            <FormField label="Sort Order">
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </FormField>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Switch
                id="intake-active-switch"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <Label htmlFor="intake-active-switch" className="cursor-pointer text-xs">
                Active for students (until end date)
              </Label>
            </div>
            <div className="flex items-center gap-2">
              {editingId && (
                <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                  Cancel
                </Button>
              )}
              <Button type="submit" variant="accent" size="sm" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {editingId ? 'Save Changes' : 'Add Intake'}
              </Button>
            </div>
          </div>
        </form>

        {intakesQuery.isLoading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading configured intakes...
          </div>
        ) : intakesQuery.isError ? (
          <div className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <span>{extract_message(intakesQuery.error, 'Failed to load target intakes')}</span>
            <Button size="sm" variant="outline" onClick={() => intakesQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : intakes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No target intakes configured yet. Add one above to populate the enquiry form.
          </p>
        ) : (
          <div className="space-y-2">
            {intakes.map((item) => {
              const isBusy = pendingRowId === item.id
              const isAvailable =
                item.isAvailableToStudents ?? (item.isActive && !item.isExpired)
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-foreground">
                        {item.label}
                      </span>
                      {item.isExpired ? (
                        <Badge variant="destructive">Expired</Badge>
                      ) : isAvailable ? (
                        <Badge variant="success">Available</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.startDate ? `Starts ${formatIntakeDate(item.startDate)} • ` : ''}
                      Ends {formatIntakeDate(item.endDate)} • Order {item.sortOrder ?? 0}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      checked={item.isActive}
                      disabled={isBusy}
                      aria-label={`Toggle ${item.label} active`}
                      onCheckedChange={(checked) => handleToggleActive(item, checked)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => startEdit(item)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isBusy}
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
