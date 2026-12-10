import { useEffect, useState } from 'react'
import { CalendarOff, Clock, Plus, Save, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { extract_message } from '@/api/client'
import {
  useCrmAvailability,
  useDeleteDateOverride,
  useUpdateWeeklyAvailability,
  useUpsertDateOverrides,
} from '@/api/crmApi'
import type { DateAvailabilityOverride, WeeklyAvailabilityDay } from '@/api/types'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/forms/FormField'

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

const DAY_NAMES: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
}

function buildDefaultWeek(): WeeklyAvailabilityDay[] {
  return DAY_ORDER.map((dayOfWeek) => ({
    dayOfWeek,
    dayName: DAY_NAMES[dayOfWeek],
    isActive: dayOfWeek >= 1 && dayOfWeek <= 5,
    timeSlots:
      dayOfWeek >= 1 && dayOfWeek <= 5
        ? ['09:00', '10:00', '11:00', '14:00', '15:00']
        : [],
  }))
}

function normalizeSlots(slots: string[]): string[] {
  return Array.from(new Set(slots.map((s) => s.trim()).filter(Boolean))).sort()
}

export function AvailabilityManager() {
  const availabilityQuery = useCrmAvailability()
  const weeklyMutation = useUpdateWeeklyAvailability()
  const upsertDatesMutation = useUpsertDateOverrides()
  const deleteDateMutation = useDeleteDateOverride()

  const [weeklyDays, setWeeklyDays] = useState<WeeklyAvailabilityDay[]>(buildDefaultWeek)
  const [dayTimeInputs, setDayTimeInputs] = useState<Record<number, string>>({})

  const [overrideDate, setOverrideDate] = useState('')
  const [overrideClosed, setOverrideClosed] = useState(false)
  const [overrideSlots, setOverrideSlots] = useState<string[]>(['10:00', '11:30', '15:00'])
  const [overrideSlotInput, setOverrideSlotInput] = useState('14:00')
  const [overrideNote, setOverrideNote] = useState('')

  useEffect(() => {
    if (!availabilityQuery.data) return
    const byDay = new Map(
      availabilityQuery.data.weeklySchedule.map((d) => [d.dayOfWeek, d]),
    )
    setWeeklyDays(
      DAY_ORDER.map((dayOfWeek) => {
        const existing = byDay.get(dayOfWeek)
        return existing
          ? {
              ...existing,
              dayName: existing.dayName ?? DAY_NAMES[dayOfWeek],
              timeSlots: normalizeSlots(existing.timeSlots ?? []),
            }
          : {
              dayOfWeek,
              dayName: DAY_NAMES[dayOfWeek],
              isActive: false,
              timeSlots: [],
            }
      }),
    )
  }, [availabilityQuery.data])

  if (availabilityQuery.isLoading) {
    return <PageLoader label="Loading appointment availability..." />
  }

  if (availabilityQuery.isError) {
    return (
      <ErrorState
        title="Unable to load appointment availability"
        error={availabilityQuery.error}
        onRetry={() => availabilityQuery.refetch()}
      />
    )
  }

  const existingOverrides = availabilityQuery.data?.dateOverrides ?? []

  const toggleDayActive = (dayOfWeek: number, isActive: boolean) => {
    setWeeklyDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, isActive } : d)),
    )
  }

  const addDaySlot = (dayOfWeek: number) => {
    const raw = (dayTimeInputs[dayOfWeek] ?? '').trim()
    if (!raw) {
      toast.error('Select a time before adding a slot.')
      return
    }
    setWeeklyDays((prev) =>
      prev.map((d) =>
        d.dayOfWeek === dayOfWeek
          ? { ...d, isActive: true, timeSlots: normalizeSlots([...d.timeSlots, raw]) }
          : d,
      ),
    )
    setDayTimeInputs((prev) => ({ ...prev, [dayOfWeek]: '' }))
  }

  const removeDaySlot = (dayOfWeek: number, slot: string) => {
    setWeeklyDays((prev) =>
      prev.map((d) =>
        d.dayOfWeek === dayOfWeek
          ? { ...d, timeSlots: d.timeSlots.filter((s) => s !== slot) }
          : d,
      ),
    )
  }

  const handleSaveWeekly = async () => {
    try {
      await weeklyMutation.mutateAsync(
        weeklyDays.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          isActive: d.isActive,
          timeSlots: d.isActive ? normalizeSlots(d.timeSlots) : [],
        })),
      )
      toast.success('Weekly appointment slots saved!')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save weekly availability'))
    }
  }

  const addOverrideSlot = () => {
    const raw = overrideSlotInput.trim()
    if (!raw) return
    setOverrideSlots((prev) => normalizeSlots([...prev, raw]))
  }

  const removeOverrideSlot = (slot: string) => {
    setOverrideSlots((prev) => prev.filter((s) => s !== slot))
  }

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!overrideDate) {
      toast.error('Select a date for the override.')
      return
    }
    if (!overrideClosed && overrideSlots.length === 0) {
      toast.error('Add at least one time slot or mark the date as closed.')
      return
    }

    const nextEntry: DateAvailabilityOverride & { note?: string } = {
      date: overrideDate,
      isClosed: overrideClosed,
      timeSlots: overrideClosed ? [] : normalizeSlots(overrideSlots),
      ...(overrideNote.trim() ? { note: overrideNote.trim() } : {}),
    }

    const merged = [
      ...existingOverrides
        .filter((o) => o.date.slice(0, 10) !== overrideDate)
        .map((o) => ({
          date: o.date.slice(0, 10),
          isClosed: Boolean(o.isClosed),
          timeSlots: o.isClosed ? [] : normalizeSlots(o.timeSlots ?? []),
          ...(o.note?.trim() ? { note: o.note.trim() } : {}),
        })),
      nextEntry,
    ].sort((a, b) => a.date.localeCompare(b.date))

    try {
      await upsertDatesMutation.mutateAsync(merged)
      toast.success(`Availability updated for ${overrideDate}`)
      setOverrideDate('')
      setOverrideClosed(false)
      setOverrideNote('')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save date override'))
    }
  }

  const handleEditOverride = (item: DateAvailabilityOverride) => {
    setOverrideDate(item.date.slice(0, 10))
    setOverrideClosed(Boolean(item.isClosed))
    setOverrideSlots(normalizeSlots(item.timeSlots ?? []))
    setOverrideNote(item.note ?? '')
  }

  const handleDeleteOverride = async (date: string) => {
    const dateKey = date.slice(0, 10)
    try {
      await deleteDateMutation.mutateAsync(dateKey)
      toast.success(`Removed override for ${dateKey}`)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to delete date override'))
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-5">
      <Card className="xl:col-span-3">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" />
              Weekly Consultation Hours
            </CardTitle>
            <CardDescription className="mt-1">
              Configure recurring weekly slots in UTC that students can book across your calendar.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={weeklyMutation.isPending}
            onClick={handleSaveWeekly}
          >
            <Save className="h-3.5 w-3.5" />
            {weeklyMutation.isPending ? 'Saving...' : 'Save Weekly Schedule'}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {weeklyDays.map((day) => (
            <div
              key={day.dayOfWeek}
              className="rounded-xl border border-border p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Switch
                    checked={day.isActive}
                    onCheckedChange={(checked) => toggleDayActive(day.dayOfWeek, checked)}
                    aria-label={`Toggle ${day.dayName ?? DAY_NAMES[day.dayOfWeek]} availability`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {day.dayName ?? DAY_NAMES[day.dayOfWeek]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {day.isActive
                        ? `${day.timeSlots.length} slot${day.timeSlots.length === 1 ? '' : 's'} active`
                        : 'Unavailable'}
                    </p>
                  </div>
                </div>

                {day.isActive && (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={dayTimeInputs[day.dayOfWeek] ?? ''}
                      onChange={(e) =>
                        setDayTimeInputs((prev) => ({
                          ...prev,
                          [day.dayOfWeek]: e.target.value,
                        }))
                      }
                      className="h-8 w-32 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addDaySlot(day.dayOfWeek)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </div>
                )}
              </div>

              {day.isActive && (
                <div className="flex flex-wrap gap-1.5">
                  {day.timeSlots.length === 0 ? (
                    <span className="text-xs text-muted-foreground">
                      No time slots added yet.
                    </span>
                  ) : (
                    day.timeSlots.map((slot) => (
                      <span
                        key={slot}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-xs font-medium text-foreground tabular-nums"
                      >
                        <span>{slot}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${slot} on ${day.dayName}`}
                          onClick={() => removeDaySlot(day.dayOfWeek, slot)}
                          className="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarOff className="h-4 w-4 text-accent" />
              Date-Specific Override
            </CardTitle>
            <CardDescription>
              Set custom time slots or close a specific date (e.g. holidays).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveOverride} className="space-y-4">
              <FormField label="Date" required>
                <Input
                  type="date"
                  value={overrideDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setOverrideDate(e.target.value)}
                  required
                />
              </FormField>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">Mark Date Closed</p>
                  <p className="text-xs text-muted-foreground">
                    Disable all consultation bookings on this date.
                  </p>
                </div>
                <Switch checked={overrideClosed} onCheckedChange={setOverrideClosed} />
              </div>

              {!overrideClosed && (
                <FormField label="Custom Time Slots">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        value={overrideSlotInput}
                        onChange={(e) => setOverrideSlotInput(e.target.value)}
                        className="h-9 w-36 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addOverrideSlot}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Slot
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {overrideSlots.map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-xs font-medium tabular-nums"
                        >
                          <span>{slot}</span>
                          <button
                            type="button"
                            aria-label={`Remove override slot ${slot}`}
                            onClick={() => removeOverrideSlot(slot)}
                            className="rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </FormField>
              )}

              <FormField label="Note (Optional)">
                <Input
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  placeholder="e.g. Public holiday or extended hours"
                />
              </FormField>

              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={upsertDatesMutation.isPending}
              >
                {upsertDatesMutation.isPending ? 'Saving Override...' : 'Save Date Override'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Active Date Overrides ({existingOverrides.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {existingOverrides.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No date-specific overrides configured yet.
              </p>
            ) : (
              existingOverrides.map((item) => {
                const dateStr = item.date.slice(0, 10)
                return (
                  <div
                    key={item.id ?? dateStr}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground tabular-nums">
                          {dateStr}
                        </span>
                        <Badge variant={item.isClosed ? 'destructive' : 'info'}>
                          {item.isClosed ? 'Closed' : 'Custom Hours'}
                        </Badge>
                      </div>
                      {!item.isClosed && item.timeSlots?.length > 0 && (
                        <p className="text-muted-foreground tabular-nums">
                          Slots: {item.timeSlots.join(', ')}
                        </p>
                      )}
                      {item.note && (
                        <p className="text-muted-foreground">{item.note}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEditOverride(item)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={deleteDateMutation.isPending}
                        aria-label={`Delete override for ${dateStr}`}
                        onClick={() => handleDeleteOverride(dateStr)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
