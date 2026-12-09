import { useEffect } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, GraduationCap, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useRegisterInvited, useValidateInvitation } from '@/api/authApi'
import { extract_message } from '@/api/client'
import { useAuth } from '@/store/authStore'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FormField } from '@/components/forms/FormField'

const searchSchema = z.object({
  token: z.string().optional().default(''),
})

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(6, 'Phone number is required'),
  password: z.string().min(6, 'Minimum 6 characters'),
})

type RegisterValues = z.infer<typeof registerSchema>

export const Route = createFileRoute('/auth/register')({
  validateSearch: (search) => searchSchema.parse(search),
  component: RegisterInvitedPage,
})

function RegisterInvitedPage() {
  const { token } = Route.useSearch()
  const navigate = useNavigate()
  const { login } = useAuth()
  const validationQuery = useValidateInvitation(token)
  const registerMutation = useRegisterInvited()

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '' },
  })

  useEffect(() => {
    if (validationQuery.data?.valid) {
      form.reset({
        fullName: validationQuery.data.enquiry.fullName,
        email: validationQuery.data.enquiry.email,
        phone: '',
        password: '',
      })
    }
  }, [validationQuery.data, form])

  const onSubmit = async (values: RegisterValues) => {
    try {
      const user = await registerMutation.mutateAsync({ token, ...values })
      login(user)
      toast.success('Account created and linked to your enquiry!')
      navigate({ to: '/student' })
    } catch (err) {
      toast.error(extract_message(err, 'Registration failed'))
    }
  }

  return (
    <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <Link to="/" className="mb-2 inline-flex items-center gap-2 text-primary font-bold">
            <GraduationCap className="h-5 w-5 text-accent" />
            <span>FESHIA Student Registration</span>
          </Link>
          <CardTitle>Complete Your Invited Registration</CardTitle>
          <CardDescription>
            Registering via your Customer Representative’s link automatically links your account to your existing enquiry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token ? (
            <div className="space-y-4 text-center py-6">
              <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
              <p className="text-sm text-muted-foreground">
                A personalized registration invitation token is required to register and link an enquiry.
              </p>
              <Button asChild variant="outline">
                <Link to="/auth/login">Return to Sign In</Link>
              </Button>
            </div>
          ) : validationQuery.isLoading ? (
            <PageLoader label="Validating single-use invitation token..." />
          ) : validationQuery.isError ? (
            <ErrorState
              title="Unable to validate invitation"
              error={validationQuery.error}
              onRetry={() => validationQuery.refetch()}
              backTo="/auth/login"
              backLabel="Return to Sign In"
            />
          ) : !validationQuery.data?.valid ? (
            <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-5 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-destructive" />
              <p className="text-sm font-medium text-destructive">
                {validationQuery.data?.reason ?? 'Invalid invitation'}
              </p>
              <Button asChild variant="outline" size="sm">
                <Link to="/auth/login">Return to Sign In</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified Enquiry Linked
                </div>
                <p className="text-emerald-900">
                  Reference: <Badge variant="outline">{validationQuery.data.enquiry.referenceNumber}</Badge> •{' '}
                  {validationQuery.data.enquiry.universityName ?? validationQuery.data.enquiry.destinationCountry}
                </p>
              </div>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField label="Full Name" required error={form.formState.errors.fullName?.message}>
                  <Input {...form.register('fullName')} />
                </FormField>
                <FormField label="Email Address" required error={form.formState.errors.email?.message}>
                  <Input type="email" readOnly className="bg-secondary/50" {...form.register('email')} />
                </FormField>
                <FormField label="Phone Number" required error={form.formState.errors.phone?.message}>
                  <Input placeholder="+233 244 551 902" {...form.register('phone')} />
                </FormField>
                <FormField label="Create Password" required error={form.formState.errors.password?.message}>
                  <Input type="password" placeholder="Minimum 6 characters" {...form.register('password')} />
                </FormField>
                <Button type="submit" variant="accent" className="w-full" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? 'Creating Account...' : 'Create Account & Link Enquiry'}
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
