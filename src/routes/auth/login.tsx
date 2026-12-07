import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { GraduationCap, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { getDashboardRouteForRole, useLogin } from '@/api/authApi'
import { mockUsers } from '@/api/mockDb'
import { useAuth } from '@/store/authStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FormField } from '@/components/forms/FormField'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(4, 'Password is required'),
})

type LoginValues = z.infer<typeof loginSchema>

export const Route = createFileRoute('/auth/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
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

  const quickLogin = (email: string) => {
    const user = mockUsers.find((u) => u.email === email)
    if (!user) return
    login(user)
    toast.success(`Signed in as ${user.name} (${user.role})`)
    navigate({ to: getDashboardRouteForRole(user.role) })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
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
              Demo Role Accounts (1-Click)
            </CardTitle>
            <CardDescription className="text-slate-300">
              Preview every RBAC dashboard in FESHIA with pre-seeded dummy data.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {mockUsers
              .filter((u, idx, arr) => arr.findIndex((x) => x.role === u.role) === idx)
              .map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => quickLogin(u.email)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-left transition-colors hover:bg-white/10 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{u.name}</p>
                    <p className="text-xs text-slate-300">{u.email}</p>
                  </div>
                  <Badge variant="accent" className="bg-pink-500/20 text-pink-200 border-transparent">
                    {u.role}
                  </Badge>
                </button>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
