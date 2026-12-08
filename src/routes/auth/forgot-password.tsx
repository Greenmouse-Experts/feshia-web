import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircle2, GraduationCap } from 'lucide-react'
import { toast } from 'sonner'
import { useForgotPassword } from '@/api/authApi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/forms/FormField'

export const Route = createFileRoute('/auth/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const forgotMutation = useForgotPassword()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    try {
      await forgotMutation.mutateAsync(email.trim())
      setSent(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send reset email')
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
          <CardTitle>Reset Password</CardTitle>
          <CardDescription>
            Enter your registered email address to receive password recovery instructions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
              <p className="text-sm text-muted-foreground">
                If an account exists for <strong>{email}</strong>, a password reset link has been sent.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth/login">Back to Sign In</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
