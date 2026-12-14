import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Mail } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useForgotPassword, useResetPassword } from "@/api/authApi";
import { extract_message } from "@/api/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/forms/FormField";
import { AuthCard } from "./-components/AuthCard";
import { PasswordInput } from "./-components/PasswordInput";

const forgotSearchSchema = z.object({
  token: z.string().optional(),
});

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: (search) => forgotSearchSchema.parse(search),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { token: initialToken = "" } = Route.useSearch();
  const tokenFromUrl = Boolean(initialToken);
  const [mode, setMode] = useState<"request" | "reset">(
    initialToken ? "reset" : "request",
  );
  const [email, setEmail] = useState("");
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [resetError, setResetError] = useState("");
  const [sent, setSent] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const forgotMutation = useForgotPassword();
  const resetMutation = useResetPassword();

  useEffect(() => {
    if (initialToken) {
      setToken(initialToken);
      setMode("reset");
    }
  }, [initialToken]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setEmailError("Enter a valid email");
      return;
    }
    setEmailError("");
    try {
      await forgotMutation.mutateAsync(trimmed);
      setSent(true);
    } catch (err) {
      toast.error(extract_message(err, "Unable to send reset email"));
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      setResetError("Reset token is required");
      return;
    }
    if (newPassword.length < 8) {
      setResetError("Password must be at least 8 characters");
      return;
    }
    setResetError("");
    try {
      await resetMutation.mutateAsync({
        token: token.trim(),
        newPassword,
      });
      setResetDone(true);
      toast.success("Password updated");
    } catch (err) {
      toast.error(extract_message(err, "Unable to reset password"));
    }
  };

  const backToSignIn = (
    <Link
      to="/auth/login"
      className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6]"
    >
      Back to sign in
    </Link>
  );

  if (resetDone) {
    return (
      <AuthCard
        title="Password updated"
        description="Sign in with your new password."
      >
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Your password has been changed.</span>
          </div>
          <Button asChild variant="accent" className="w-full">
            <Link to="/auth/login">Sign in</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  if (mode === "reset") {
    return (
      <AuthCard
        title="New password"
        description={
          tokenFromUrl
            ? "Check your email — you arrived from the reset link we sent you. Choose a new password to continue."
            : "Enter your reset token and choose a password."
        }
        footer={
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setResetError("");
                setMode("request");
              }}
              className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6] cursor-pointer"
            >
              Request new link
            </button>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            {backToSignIn}
          </div>
        }
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          {tokenFromUrl ? (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2.5 text-sm text-secondary-foreground">
              <Mail className="h-4 w-4 shrink-0 text-accent" />
              <span>Opened from your email link — no token entry needed.</span>
            </div>
          ) : (
            <FormField label="Reset token" htmlFor="reset-token" required>
              <Input
                id="reset-token"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  if (resetError) setResetError("");
                }}
                placeholder="Paste token from email"
                required
              />
            </FormField>
          )}

          <FormField
            label="New password"
            htmlFor="reset-password"
            required
            error={resetError}
          >
            <PasswordInput
              id="reset-password"
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (resetError) setResetError("");
              }}
              placeholder="At least 8 characters"
              required
            />
          </FormField>

          <Button
            type="submit"
            variant="accent"
            className="mt-2 w-full"
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending ? "Updating…" : "Update password"}
          </Button>
        </form>
      </AuthCard>
    );
  }

  if (sent) {
    return (
      <AuthCard
        title="Check your email"
        description={
          <>
            If an account exists for{" "}
            <span className="font-medium text-foreground">{email}</span>, we
            sent a reset link. Check your email and open the link to set your
            new password.
          </>
        }
        footer={backToSignIn}
      >
        {/*<Button
          variant="accent"
          className="w-full"
          onClick={() => {
            setSent(false);
            setMode("reset");
          }}
        >
          Enter reset token
        </Button>*/}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset password"
      description="We’ll send a reset link to your email."
      footer={
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEmailError("");
              setMode("reset");
            }}
            className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6] cursor-pointer"
          >
            I have a token
          </button>
          <span className="text-white/25" aria-hidden="true">
            ·
          </span>
          {backToSignIn}
        </div>
      }
    >
      <form onSubmit={handleRequestSubmit} className="space-y-4">
        <FormField
          label="Email"
          htmlFor="forgot-email"
          required
          error={emailError}
        >
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            placeholder="name@feshia.com"
            required
          />
        </FormField>

        <Button
          type="submit"
          variant="accent"
          className="mt-2 w-full"
          disabled={forgotMutation.isPending}
        >
          {forgotMutation.isPending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </AuthCard>
  );
}
