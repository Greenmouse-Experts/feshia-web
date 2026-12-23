import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { getDashboardRouteForRole, useLogin } from "@/api/authApi";
import { extract_message } from "@/api/client";
import { useAuth } from "@/store/authStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/forms/FormField";
import { AuthCard } from "./-components/AuthCard";
import { PasswordInput } from "./-components/PasswordInput";
import { admin, editor, rep, super_auth } from "../../../test_auths_";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(4, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

const TEST_ACCOUNTS = import.meta.env.DEV
  ? ([
      { label: "Super Admin", ...super_auth },
      { label: "Customer Rep", ...rep },
      { label: "Admissions", ...admin },
      { label: "Editorial", ...editor },
    ] as const)
  : ([] as const);

export const Route = createFileRoute("/auth/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated, login, logout } = useAuth();
  const loginMutation = useLogin();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const handleLogin = async (values: LoginValues) => {
    try {
      const user = await loginMutation.mutateAsync(values);
      login(user);
      if (user.mustChangePassword) {
        toast.warning(
          "Signed in with a temporary password. Please update your password in Profile Settings.",
        );
      } else {
        toast.success(`Welcome back, ${user.name}`);
      }
      navigate({ to: getDashboardRouteForRole(user.role) });
    } catch (err) {
      toast.error(extract_message(err, "Login failed"));
    }
  };

  const quickLogin = async (email: string, password: string) => {
    form.setValue("email", email);
    form.setValue("password", password);
    await handleLogin({ email, password });
  };

  const passwordError = form.formState.errors.password?.message;

  return (
    <div className="flex w-full max-w-[400px] flex-col items-center">
      {isAuthenticated && currentUser && (
        <div className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-card px-4 py-3 shadow-lg shadow-black/30">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {currentUser.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {currentUser.email}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button asChild size="sm" variant="accent">
              <Link to={getDashboardRouteForRole(currentUser.role)}>
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>
      )}

      <AuthCard
        title="Login"
        description="Student and staff portal"
        footer={
          <div className="flex flex-col items-center gap-1.5">
            <div>
              Have an invite?{" "}
              <Link
                to="/auth/register"
                search={{ token: "" }}
                className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6]"
              >
                Activate account
              </Link>
            </div>
            <div>
              Have a staff verification token?{" "}
              <Link
                to="/auth/verify-email"
                search={{ token: "" }}
                className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6]"
              >
                Verify email
              </Link>
            </div>
          </div>
        }
        extra={
          import.meta.env.DEV ? (
            <div className="mt-7 border-t border-white/10 pt-5">
              <p className="mb-2.5 text-center text-xs font-medium text-zinc-400">
                Quick demo
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {TEST_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    title={acc.email}
                    disabled={loginMutation.isPending}
                    onClick={() => quickLogin(acc.email, acc.password)}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          ) : undefined
        }
      >
        <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
          <FormField
            label="Email"
            htmlFor="login-email"
            required
            error={form.formState.errors.email?.message}
          >
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@feshia.com"
              {...form.register("email")}
            />
          </FormField>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="login-password"
                className="flex items-center gap-1 text-sm font-medium"
              >
                <span>Password</span>
                <span className="text-destructive">*</span>
              </Label>
              <Link
                to="/auth/forgot-password"
                className="text-xs font-medium text-[#be185d] underline-offset-4 hover:underline"
              >
                Forgot?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Enter password"
              {...form.register("password")}
            />
            {passwordError && (
              <p className="text-xs font-medium text-destructive">
                {passwordError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="accent"
            className="mt-2 w-full"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Signing in…" : "Login"}
          </Button>
        </form>
      </AuthCard>
    </div>
  );
}
