import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, GraduationCap, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { getDashboardRouteForRole, useLogin } from '@/api/authApi'
import { mockUsers } from '@/api/mockDb'
import { useAuth } from '@/store/authStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FormField } from '@/components/forms/FormField'
import { admin, editor, rep, super_auth } from '../../../test_auths_'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(4, 'Password is required'),
})

type LoginValues = z.infer<typeof loginSchema>

const TEST_ACCOUNTS = [
  { label: 'Super Admin', role: 'SUPER_ADMIN', ...super_auth },
  { label: 'Customer Representative', role: 'CUSTOMER_REP', ...rep },
  { label: 'Application Admin', role: 'APPLICATION_ADMIN', ...admin },
  { label: 'Article Admin', role: 'ARTICLE_ADMIN', ...editor },
] as const

export const Route = createFileRoute('/auth/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { user: currentUser, isAuthenticated, login, logout } = useAuth()
  const loginMutation = useLogin()

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const handleLogin = async (values: LoginValues) => {
    try {
      const user = await loginMutation.mutateAsync(values)
      login(user)
      toast.success(`Welcome back, ${user.name}`)
      navigate({ to: getDashboardRouteForRole(user.role) })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed')
    }
  }

  const quickLogin = async (email: string, password: string) => {
    form.setValue('email', email)
    form.setValue('password', password)
    await handleLogin({ email, password })
  }

  const studentDemo = mockUsers.find((u) => u.role === 'REGISTERED_STUDENT')

  return (
    <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12">
      {isAuthenticated && currentUser && (
        <div className="flex w-full max-w-4xl flex-col gap-3 rounded-xl border border-[#ED268F]/40 bg-white/95 p-4 shadow-lg sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Signed in as {currentUser.name} ({currentUser.role})
            </p>
            <p className="text-xs text-muted-foreground">{currentUser.email}</p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm" variant="accent">
              <Link to={getDashboardRouteForRole(currentUser.role)}>
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="sm" variant="outline" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>
      )}

      <div className="w-full max-w-4xl grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Link to="/" className="mb-2 inline-flex items-center gap-2 text-primary font-bold">
              <GraduationCap className="h-5 w-5 text-accent" />
              <span>FESHIA</span>
            </Link>
            <CardTitle className="text-xl">Sign in to your account</CardTitle>
            <CardDescription>
              Access your Student Portal or FESHIA Administrative Workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
              <FormField label="Email Address" required error={form.formState.errors.email?.message}>
                <Input type="email" placeholder="you@feshia.com" {...form.register('email')} />
              </FormField>
              <FormField label="Password" required error={form.formState.errors.password?.message}>
                <Input type="password" placeholder="••••••••" {...form.register('password')} />
              </FormField>
              <div className="flex items-center justify-between text-xs">
                <Link to="/auth/forgot-password" className="text-accent hover:underline">
                  Forgot password?
                </Link>
                <Link
                  to="/auth/register"
                  search={{ token: 'fsh-inv-daniel-2026' }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Have an invitation link?
                </Link>
              </div>
              <Button type="submit" variant="accent" className="w-full" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-white">
              <KeyRound className="h-5 w-5 text-pink-400" />
              Test Role Accounts (1-Click API Login)
            </CardTitle>
            <CardDescription className="text-slate-300">
              Sign in via <code className="text-pink-200">POST /auth/login</code> with seeded test credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {TEST_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loginMutation.isPending}
                onClick={() => quickLogin(acc.email, acc.password)}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer disabled:opacity-60"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{acc.label}</p>
                  <p className="text-xs text-slate-300">{acc.email}</p>
                </div>
                <Badge variant="accent" className="bg-pink-500/20 text-pink-200 border-transparent">
                  {acc.role}
                </Badge>
              </button>
            ))}

            {studentDemo && (
              <button
                type="button"
                onClick={() => {
                  login(studentDemo)
                  toast.success(`Signed in as ${studentDemo.name} (Student Demo)`)
                  navigate({ to: '/student' })
                }}
                className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{studentDemo.name}</p>
                  <p className="text-xs text-slate-300">{studentDemo.email} (Demo Preview)</p>
                </div>
                <Badge variant="accent" className="bg-pink-500/20 text-pink-200 border-transparent">
                  {studentDemo.role}
                </Badge>
              </button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
