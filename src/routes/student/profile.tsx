import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useAuth } from '@/store/authStore'
import { extract_message } from '@/api/client'
import { useStudentProfile, useUpdateStudentProfile } from '@/api/studentApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/forms/FormField'

const profileSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(6),
  educationLevel: z.string().min(2),
  studyInterest: z.string().min(2),
  preferredDestinationsText: z.string(),
})

type ProfileValues = z.infer<typeof profileSchema>

export const Route = createFileRoute('/student/profile')({
  component: StudentProfilePage,
})

function StudentProfilePage() {
  const { user, login } = useAuth()
  const profileQuery = useStudentProfile(user?.id ?? '')
  const { data, isLoading } = profileQuery
  const updateMutation = useUpdateStudentProfile(user?.id ?? '')

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      phone: '',
      educationLevel: '',
      studyInterest: '',
      preferredDestinationsText: '',
    },
  })

  useEffect(() => {
    if (data?.user) {
      form.reset({
        name: data.user.name,
        phone: data.user.phone ?? '',
        educationLevel: data.profile?.educationLevel ?? '',
        studyInterest: data.profile?.studyInterest ?? '',
        preferredDestinationsText: (data.profile?.preferredDestinations ?? []).join(', '),
      })
    }
  }, [data, form])

  if (isLoading) return <PageLoader label="Loading profile..." />
  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Unable to load profile"
        error={profileQuery.error}
        onRetry={() => profileQuery.refetch()}
      />
    )
  }

  const onSubmit = async (values: ProfileValues) => {
    try {
      const res = await updateMutation.mutateAsync({
        name: values.name,
        phone: values.phone,
        educationLevel: values.educationLevel,
        studyInterest: values.studyInterest,
        preferredDestinations: values.preferredDestinationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
      if (res.user) login(res.user)
      toast.success('Profile updated')
    } catch (err) {
      toast.error(extract_message(err, 'Failed to update profile'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Student Profile"
        description="Keep your contact details, academic background, and preferred study destinations up to date."
      />
      <Card>
        <CardHeader>
          <CardTitle>Personal & Academic Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Full Name" required error={form.formState.errors.name?.message}>
                <Input {...form.register('name')} />
              </FormField>
              <FormField label="Email (Verified)" hint="Email cannot be changed directly">
                <Input value={data?.user?.email ?? ''} readOnly className="bg-secondary/50" />
              </FormField>
              <FormField label="Phone Number" required error={form.formState.errors.phone?.message}>
                <Input {...form.register('phone')} />
              </FormField>
              <FormField
                label="Current Education Level"
                required
                error={form.formState.errors.educationLevel?.message}
              >
                <Input {...form.register('educationLevel')} />
              </FormField>
              <FormField
                label="Study Interest / Target Course"
                required
                error={form.formState.errors.studyInterest?.message}
              >
                <Input {...form.register('studyInterest')} />
              </FormField>
              <FormField
                label="Preferred Destinations"
                hint="Comma-separated (e.g. United Kingdom, Canada)"
              >
                <Input {...form.register('preferredDestinationsText')} />
              </FormField>
            </div>
            <Button type="submit" variant="accent" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
