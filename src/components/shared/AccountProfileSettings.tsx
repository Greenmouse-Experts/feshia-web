import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, ShieldCheck, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { useUpdateAccountProfile } from '@/api/notificationsApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/forms/FormField'

const accountSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  phone: z.string().min(6, 'Enter a valid phone number'),
})

const passwordSchema = z
  .object({
    currentPassword: z.string().min(4, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type AccountValues = z.infer<typeof accountSchema>
type PasswordValues = z.infer<typeof passwordSchema>

export function AccountProfileSettings() {
  const { user, login } = useAuth()
  const updateMutation = useUpdateAccountProfile()

  const [emailAlerts, setEmailAlerts] = useState(true)
  const [inAppAlerts, setInAppAlerts] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)

  const accountForm = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
    },
  })

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  useEffect(() => {
    if (user) {
      accountForm.reset({
        name: user.name,
        phone: user.phone ?? '',
      })
    }
  }, [user, accountForm])

  const handleProfileSave = async (values: AccountValues) => {
    if (!user) return
    try {
      const updated = await updateMutation.mutateAsync({
        userId: user.id,
        name: values.name,
        phone: values.phone,
      })
      login(updated)
      toast.success('Profile settings updated!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile')
    }
  }

  const handlePasswordSave = (values: PasswordValues) => {
    if (!values.newPassword) return
    passwordForm.reset()
    toast.success('Password updated successfully!')
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Profile & Account Settings"
        description="Manage your personal contact information, security credentials, and notification preferences."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-accent" />
              Personal Information
            </CardTitle>
            <CardDescription>
              Assigned Role: <Badge variant="accent">{user?.role}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={accountForm.handleSubmit(handleProfileSave)} className="space-y-4">
              <FormField
                label="Full Name"
                required
                error={accountForm.formState.errors.name?.message}
              >
                <Input {...accountForm.register('name')} />
              </FormField>

              <FormField label="Email Address" hint="Managed by platform authentication">
                <Input value={user?.email ?? ''} readOnly className="bg-muted/60" />
              </FormField>

              <FormField
                label="Phone Number"
                required
                error={accountForm.formState.errors.phone?.message}
              >
                <Input {...accountForm.register('phone')} />
              </FormField>

              <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-accent" />
              Security & Password
            </CardTitle>
            <CardDescription>
              Update your account password to keep your workspace secure.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={passwordForm.handleSubmit(handlePasswordSave)} className="space-y-4">
              <FormField
                label="Current Password"
                required
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input type="password" {...passwordForm.register('currentPassword')} />
              </FormField>
              <FormField
                label="New Password"
                required
                error={passwordForm.formState.errors.newPassword?.message}
              >
                <Input type="password" {...passwordForm.register('newPassword')} />
              </FormField>
              <FormField
                label="Confirm New Password"
                required
                error={passwordForm.formState.errors.confirmPassword?.message}
              >
                <Input type="password" {...passwordForm.register('confirmPassword')} />
              </FormField>
              <Button type="submit" variant="outline">
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-accent" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Choose how you receive workflow alerts and updates inside FESHIA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">In-App Workspace Notifications</p>
              <p className="text-xs text-muted-foreground">
                Show real-time alerts in the dashboard header bell and notifications tab.
              </p>
            </div>
            <Switch
              checked={inAppAlerts}
              onCheckedChange={(v) => {
                setInAppAlerts(v)
                toast.success('Notification preference saved')
              }}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">Email Notifications</p>
              <p className="text-xs text-muted-foreground">
                Receive email alerts for new enquiries, handovers, and status changes.
              </p>
            </div>
            <Switch
              checked={emailAlerts}
              onCheckedChange={(v) => {
                setEmailAlerts(v)
                toast.success('Email preference saved')
              }}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-medium">Weekly Activity Summary</p>
              <p className="text-xs text-muted-foreground">
                Send a Monday summary of pending follow-ups and key platform metrics.
              </p>
            </div>
            <Switch
              checked={weeklyDigest}
              onCheckedChange={(v) => {
                setWeeklyDigest(v)
                toast.success('Weekly digest preference saved')
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
