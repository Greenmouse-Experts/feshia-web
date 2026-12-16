import { useState } from 'react'
import { ExternalLink, Loader2, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCreateTuitionFee,
  useDeleteTuitionFee,
  useUpdateTuitionFee,
} from '@/api/adminApi'
import { useUniversity } from '@/api/publicApi'
import { extract_message } from '@/api/client'
import type {
  Programme,
  TuitionFeePeriod,
  TuitionFeeRecord,
  TuitionStudentCategory,
  University,
} from '@/api/types'
import { FormField } from '@/components/forms/FormField'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { formatCurrency } from '@/lib/utils'

const STUDENT_CATEGORY_OPTIONS: Array<{
  value: TuitionStudentCategory
  label: string
}> = [
  { value: 'INTERNATIONAL', label: 'International' },
  { value: 'DOMESTIC', label: 'Domestic' },
]

const FEE_PERIOD_OPTIONS: Array<{ value: TuitionFeePeriod; label: string }> = [
  { value: 'ANNUAL', label: 'Per year' },
  { value: 'SEMESTER', label: 'Per semester' },
  { value: 'FULL_PROGRAMME', label: 'Full programme' },
]

const CURRENCY_OPTIONS = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'NGN']

const STUDENT_CATEGORY_LABELS: Record<string, string> = {
  INTERNATIONAL: 'International',
  DOMESTIC: 'Domestic',
}

const FEE_PERIOD_LABELS: Record<string, string> = {
  ANNUAL: 'Per year',
  SEMESTER: 'Per semester',
  FULL_PROGRAMME: 'Full programme',
}

interface TuitionFeesModalProps {
  university: University
  onClose: () => void
}

export function TuitionFeesModal({ university, onClose }: TuitionFeesModalProps) {
  const detailQuery = useUniversity(university.id)
  const createMutation = useCreateTuitionFee()
  const updateMutation = useUpdateTuitionFee()
  const deleteMutation = useDeleteTuitionFee()

  const [formProgrammeId, setFormProgrammeId] = useState<string | null>(null)
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null)
  const [academicYear, setAcademicYear] = useState('')
  const [studentCategory, setStudentCategory] =
    useState<TuitionStudentCategory>('INTERNATIONAL')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [feePeriod, setFeePeriod] = useState<TuitionFeePeriod>('ANNUAL')
  const [sourceUrl, setSourceUrl] = useState('')
  const [markVerified, setMarkVerified] = useState(true)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [pendingFeeId, setPendingFeeId] = useState<string | null>(null)

  const resetForm = () => {
    setFormProgrammeId(null)
    setEditingFeeId(null)
    setAcademicYear('')
    setStudentCategory('INTERNATIONAL')
    setAmount('')
    setCurrency('USD')
    setFeePeriod('ANNUAL')
    setSourceUrl('')
    setMarkVerified(true)
  }

  const startAdd = (programme: Programme) => {
    resetForm()
    setFormProgrammeId(programme.id)
  }

  const startEdit = (fee: TuitionFeeRecord) => {
    setFormProgrammeId(fee.programmeId)
    setEditingFeeId(fee.id)
    setAcademicYear(fee.academicYear ?? '')
    setStudentCategory(
      fee.studentCategory === 'DOMESTIC' ? 'DOMESTIC' : 'INTERNATIONAL',
    )
    setAmount(fee.amount ?? '')
    setCurrency(fee.currency ?? 'USD')
    setFeePeriod(
      fee.feePeriod === 'SEMESTER' || fee.feePeriod === 'FULL_PROGRAMME'
        ? fee.feePeriod
        : 'ANNUAL',
    )
    setSourceUrl(fee.sourceUrl ?? '')
    setMarkVerified(Boolean(fee.verifiedAt))
    setConfirmDeleteId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formProgrammeId) return
    if (!academicYear.trim()) {
      toast.error('Please enter an academic year (e.g. 2026/2027).')
      return
    }
    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Please enter a valid tuition amount greater than zero.')
      return
    }

    const input = {
      academicYear: academicYear.trim(),
      studentCategory,
      amount: parsedAmount.toFixed(2),
      currency,
      feePeriod,
      sourceUrl: sourceUrl.trim() || undefined,
      markVerified,
    }

    try {
      if (editingFeeId) {
        await updateMutation.mutateAsync({ id: editingFeeId, ...input })
        toast.success('Tuition fee updated.')
      } else {
        await createMutation.mutateAsync({ programmeId: formProgrammeId, ...input })
        toast.success('Tuition fee added.')
      }
      resetForm()
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save tuition fee'))
    }
  }

  const handleDelete = async (fee: TuitionFeeRecord) => {
    setPendingFeeId(fee.id)
    try {
      await deleteMutation.mutateAsync(fee.id)
      if (editingFeeId === fee.id) resetForm()
      setConfirmDeleteId(null)
      toast.success('Tuition fee deleted.')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to delete tuition fee'))
    } finally {
      setPendingFeeId((curr) => (curr === fee.id ? null : curr))
    }
  }

  const programmes = detailQuery.data?.programmes ?? []
  const isSaving = createMutation.isPending || updateMutation.isPending

  const feeForm = (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-secondary/20 p-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Academic Year" required>
          <Input
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="e.g. 2026/2027"
          />
        </FormField>
        <FormField label="Amount" required>
          <Input
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 28500"
          />
        </FormField>
        <FormField label="Currency" required>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCY_OPTIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Student Category" required>
          <Select
            value={studentCategory}
            onValueChange={(v) => setStudentCategory(v as TuitionStudentCategory)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STUDENT_CATEGORY_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Fee Period" required>
          <Select
            value={feePeriod}
            onValueChange={(v) => setFeePeriod(v as TuitionFeePeriod)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEE_PERIOD_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Source URL" hint="Optional — link to the official fees page">
          <Input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://…"
          />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Switch
            id="tuition-mark-verified"
            checked={markVerified}
            onCheckedChange={setMarkVerified}
          />
          <Label htmlFor="tuition-mark-verified" className="cursor-pointer text-xs">
            Mark as verified
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={resetForm}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" size="sm" disabled={isSaving}>
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingFeeId ? 'Save Changes' : 'Add Tuition Fee'}
          </Button>
        </div>
      </div>
    </form>
  )

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5 shrink-0 text-accent" />
            Tuition Fees — {university.name}
          </DialogTitle>
          <DialogDescription>
            Set contextual tuition fee records per programme. Students see the
            verified fee for their category and period; programmes without a
            matching record show tuition as unavailable.
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isLoading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading programmes...
          </div>
        ) : detailQuery.isError ? (
          <div className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
            <span>
              {extract_message(detailQuery.error, 'Failed to load programmes')}
            </span>
            <Button size="sm" variant="outline" onClick={() => detailQuery.refetch()}>
              Retry
            </Button>
          </div>
        ) : programmes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No programmes are cached for this institution yet. Run an
            institution sync, then add tuition fees to its programmes.
          </p>
        ) : (
          <div className="space-y-4">
            {programmes.map((programme) => {
              const fees = programme.tuitionFees ?? []
              return (
                <div
                  key={programme.id}
                  className="space-y-3 rounded-xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground">
                        {programme.courseName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {[programme.level, programme.duration, programme.studyMode]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                      {programme.tuition && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Synced tuition: {programme.tuition}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={formProgrammeId === programme.id}
                      onClick={() => startAdd(programme)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Tuition Fee
                    </Button>
                  </div>

                  {fees.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No tuition fee records yet — add the first one.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {fees.map((fee) => {
                        const numericAmount = Number(fee.amount)
                        const isBusy = pendingFeeId === fee.id
                        const isConfirmingDelete = confirmDeleteId === fee.id
                        return (
                          <div
                            key={fee.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="font-semibold">
                                {Number.isFinite(numericAmount)
                                  ? formatCurrency(numericAmount, fee.currency)
                                  : fee.amount}{' '}
                                <span className="text-xs font-normal text-muted-foreground">
                                  {FEE_PERIOD_LABELS[fee.feePeriod] ?? fee.feePeriod}
                                </span>
                              </p>
                              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                <span>{fee.academicYear}</span>•
                                <span>
                                  {STUDENT_CATEGORY_LABELS[fee.studentCategory] ??
                                    fee.studentCategory}
                                </span>
                                {fee.verifiedAt ? (
                                  <Badge variant="success" className="text-[10px]">
                                    Verified
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[10px]">
                                    Unverified
                                  </Badge>
                                )}
                                {fee.sourceUrl && (
                                  <a
                                    href={fee.sourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-accent hover:underline"
                                  >
                                    Source
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </p>
                            </div>

                            {isConfirmingDelete ? (
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-destructive">
                                  Delete this fee?
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  disabled={isBusy}
                                  onClick={() => void handleDelete(fee)}
                                >
                                  {isBusy ? 'Deleting...' : 'Confirm'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Keep
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isBusy}
                                  onClick={() => startEdit(fee)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  disabled={isBusy}
                                  aria-label="Delete tuition fee"
                                  onClick={() => setConfirmDeleteId(fee.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {formProgrammeId === programme.id && feeForm}
                </div>
              )
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
