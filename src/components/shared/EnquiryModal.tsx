import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FormField } from '@/components/forms/FormField'
import { extract_message } from '@/api/client'
import { useSubmitEnquiry } from '@/api/publicApi'
import { useUiStore } from '@/store/uiStore'

const enquirySchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  email: z.string().email('Enter a valid email address'),
  countryCode: z.string().min(2, 'Required'),
  phone: z.string().min(6, 'Enter a valid phone number'),
  destinationCountry: z.string().min(2, 'Select a study destination'),
  universityName: z.string().optional(),
  programmeInterest: z.string().min(2, 'Enter programme or course of interest'),
  studyLevel: z.string().min(2, 'Select intended study level'),
  intake: z.string().optional(),
  message: z.string().min(5, 'Briefly describe how our consultants can help'),
  consentGiven: z.boolean().refine((v) => v === true, {
    message: 'You must consent to FESHIA data processing to submit an enquiry',
  }),
})

type EnquiryFormValues = z.infer<typeof enquirySchema>

export function EnquiryModal() {
  const { enquiryModalOpen, enquiryPrefill, closeEnquiryModal } = useUiStore()
  const submitMutation = useSubmitEnquiry()
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [duplicateNote, setDuplicateNote] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const form = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      fullName: '',
      email: '',
      countryCode: '+234',
      phone: '',
      destinationCountry: enquiryPrefill.destinationCountry || 'United Kingdom',
      universityName: enquiryPrefill.universityName || '',
      programmeInterest: enquiryPrefill.programmeInterest || '',
      studyLevel: 'Postgraduate',
      intake: 'September 2027',
      message: '',
      consentGiven: false,
    },
  })

  useEffect(() => {
    if (enquiryModalOpen) {
      setSubmittedRef(null)
      setDuplicateNote(false)
      setSubmitError(null)
      form.reset({
        fullName: '',
        email: '',
        countryCode: '+234',
        phone: '',
        destinationCountry: enquiryPrefill.destinationCountry || 'United Kingdom',
        universityName: enquiryPrefill.universityName || '',
        programmeInterest: enquiryPrefill.programmeInterest || '',
        studyLevel: 'Postgraduate',
        intake: 'September 2027',
        message: '',
        consentGiven: false,
      })
    }
  }, [enquiryModalOpen, enquiryPrefill, form])

  const onSubmit = async (values: EnquiryFormValues) => {
    setSubmitError(null)
    try {
      const res = await submitMutation.mutateAsync({
        ...values,
        universityId: enquiryPrefill.universityId ?? null,
        universityName: values.universityName || null,
        intake: values.intake || null,
        source: enquiryPrefill.source,
      })
      setSubmittedRef(res.enquiry.referenceNumber)
      setDuplicateNote(res.duplicateDetected)
      toast.success(`Enquiry submitted! Reference: ${res.enquiry.referenceNumber}`)
    } catch (err) {
      const msg = extract_message(err, 'Failed to submit enquiry')
      setSubmitError(msg)
      toast.error(msg)
    }
  }

  return (
    <Dialog open={enquiryModalOpen} onOpenChange={(open) => !open && closeEnquiryModal()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            {enquiryPrefill.universityName
              ? `Enquire About ${enquiryPrefill.universityName}`
              : 'Submit a Study Abroad Enquiry'}
          </DialogTitle>
          <DialogDescription>
            No account needed. A Customer Representative will review your request and send a personalized registration link to track your progress.
          </DialogDescription>
        </DialogHeader>

        {submittedRef ? (
          <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h3 className="text-lg font-semibold text-foreground">
              Enquiry Received!
            </h3>
            <p className="text-sm text-muted-foreground">
              Your unique enquiry reference number is:
            </p>
            <div className="inline-block rounded-lg border border-emerald-300 bg-white px-4 py-2 font-mono text-lg font-bold text-primary">
              {submittedRef}
            </div>
            {duplicateNote && (
              <p className="text-xs text-amber-700">
                Note: We noticed a recent similar enquiry from your email; our advisory team has linked both for faster review.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Watch your inbox for an email from our Customer Representative with your single-use FESHIA registration link.
            </p>
            <Button onClick={closeEnquiryModal} className="mt-2 w-full">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Full Name"
                required
                error={form.formState.errors.fullName?.message}
              >
                <Input placeholder="e.g. Amara Okafor" {...form.register('fullName')} />
              </FormField>

              <FormField
                label="Email Address"
                required
                error={form.formState.errors.email?.message}
              >
                <Input type="email" placeholder="you@example.com" {...form.register('email')} />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Code"
                required
                error={form.formState.errors.countryCode?.message}
              >
                <Input placeholder="+234" {...form.register('countryCode')} />
              </FormField>
              <div className="sm:col-span-2">
                <FormField
                  label="Phone Number"
                  required
                  error={form.formState.errors.phone?.message}
                >
                  <Input placeholder="803 412 8891" {...form.register('phone')} />
                </FormField>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Destination Country"
                required
                error={form.formState.errors.destinationCountry?.message}
              >
                <Controller
                  control={form.control}
                  name="destinationCountry"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="United States of America">United States of America</SelectItem>
                        <SelectItem value="Canada">Canada</SelectItem>
                        <SelectItem value="Germany">Germany</SelectItem>
                        <SelectItem value="China">China</SelectItem>
                        <SelectItem value="Russia">Russia</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Study Level"
                required
                error={form.formState.errors.studyLevel?.message}
              >
                <Controller
                  control={form.control}
                  name="studyLevel"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Foundation">Foundation</SelectItem>
                        <SelectItem value="Undergraduate">Undergraduate</SelectItem>
                        <SelectItem value="Postgraduate">Postgraduate</SelectItem>
                        <SelectItem value="PhD">PhD / Research</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Preferred University" hint="Optional if undecided">
                <Input
                  placeholder="e.g. University College London"
                  {...form.register('universityName')}
                />
              </FormField>
              <FormField
                label="Programme of Interest"
                required
                error={form.formState.errors.programmeInterest?.message}
              >
                <Input
                  placeholder="e.g. MSc Data Science"
                  {...form.register('programmeInterest')}
                />
              </FormField>
            </div>

            <FormField
              label="Message / Questions"
              required
              error={form.formState.errors.message?.message}
            >
              <Textarea
                rows={3}
                placeholder="Share your academic background, target intake, or scholarship questions..."
                {...form.register('message')}
              />
            </FormField>

            <div className="space-y-1">
              <div className="flex items-start gap-2.5">
                <Controller
                  control={form.control}
                  name="consentGiven"
                  render={({ field }) => (
                    <Checkbox
                      id="consent"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  )}
                />
                <label htmlFor="consent" className="text-xs text-muted-foreground leading-relaxed">
                  I consent to FESHIA processing my personal information to respond to my study abroad enquiry in accordance with NDPA privacy rules.
                </label>
              </div>
              {form.formState.errors.consentGiven && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.consentGiven.message}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeEnquiryModal}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={submitMutation.isPending}>
                {submitMutation.isPending ? 'Submitting...' : 'Submit Enquiry'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
