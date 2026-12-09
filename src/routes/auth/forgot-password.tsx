import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircle2, GraduationCap, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { useForgotPassword, useResetPassword } from '@/api/authApi'
import { extract_message } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/forms/FormField'

const forgotSearchSchema = z.object({
  token: z.string().optional(),
})

export const Route = createFileRoute('/auth/forgot-password')({
  validateSearch: (search) => forgotSearchSchema.parse(search),
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const { token: initialToken = '' } = Route.useSearch()
  const [mode, setMode] = useState<'request' | 'reset'>(initialToken ? 'reset' : 'request')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(initialToken)
  const [newPassword, setNewPassword] = useState('')
  const [sent, setSent] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const forgotMutation = useForgotPassword()
  const resetMutation = useResetPassword()

  useEffect(() => {
    if (initialToken) {
      setToken(initialToken)
      setMode('reset')
    }
  }, [initialToken])

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    try {
      await forgotMutation.mutateAsync(email.trim())
      setSent(true)
    } catch (err) {
      toast.error(extract_message(err, 'Unable to send reset email'))
    }
  }

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token.trim() || newPassword.length < 8) return
    try {
      await resetMutation.mutateAsync({
        token: token.trim(),
        newPassword,
      })
      setResetDone(true)
      toast.success('Password updated. You can now sign in.')
    } catch (err) {
      toast.error(extract_message(err, 'Unable to reset password'))
    }
  }

  return (
    <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Link to="/auth/login" className="mb-2 inline-flex items-center gap-2 text-primary font-bold">
            <GraduationCap className="h-5 w-5 text-accent" />
            <span>FESHIA</span>
          </Link>
          <CardTitle>{mode === 'reset' ? 'Set New Password' : 'Reset Password'}</CardTitle>
          <CardDescription>
            {mode === 'reset'
              ? 'Paste your recovery token and choose a new password.'
              : 'Enter your registered email address to receive password recovery instructions.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resetDone ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <p className="text-sm text-muted-foreground">
                Your password has been reset successfully.
              </p>
              <Button asChild variant="accent" className="w-full">
                <Link to="/auth/login">Continue to Sign In</Link>
              </Button>
            </div>
          ) : mode === 'reset' ? (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <FormField label="Reset Token" required>
                <Input
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste token from recovery email"
                  required
                />
              </FormField>
              <FormField label="New Password" required>
                <Input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                />
              </FormField>
              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={resetMutation.isPending}
              >
                <KeyRound className="h-4 w-4" />
                {resetMutation.isPending ? 'Updating Password...' : 'Confirm Password Reset'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setMode('request')}
              >
                Request a new reset link instead
              </Button>
            </form>
          ) : sent ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <p className="text-sm text-muted-foreground">
                If an account exists for <strong>{email}</strong>, a password reset link has been sent.
              </p>
              <Button
                variant="accent"
                className="w-full"
                onClick={() => {
                  setSent(false)
                  setMode('reset')
                }}
              >
                I Have My Reset Token
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth/login">Back to Sign In</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <FormField label="Email Address" required>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </FormField>
              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={forgotMutation.isPending}
              >
                {forgotMutation.isPending ? 'Sending...' : 'Send Reset Link'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => setMode('reset')}
              >
                Already have a reset token?
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
