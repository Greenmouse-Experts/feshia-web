import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AlertCircle, CheckCircle2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { useVerifyEmail } from "@/api/authApi";
import { extract_message } from "@/api/client";
import { PageLoader } from "@/components/layout/PageLoader";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AuthCard } from "./-components/AuthCard";

const searchSchema = z.object({
  token: z.string().optional().default(""),
});

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: (search) => searchSchema.parse(search),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { token } = Route.useSearch();
  const [tokenInput, setTokenInput] = useState(token);
  const attemptedTokenRef = useRef<string | null>(null);
  const verifyMutation = useVerifyEmail();

  useEffect(() => {
    setTokenInput(token);
  }, [token]);

  useEffect(() => {
    const trimmed = token.trim();
    if (!trimmed || attemptedTokenRef.current === trimmed) return;
    attemptedTokenRef.current = trimmed;
    verifyMutation.mutate(trimmed, {
      onSuccess: (res) => {
        toast.success(res?.message ?? "Email verified successfully!");
      },
      onError: (err) => {
        toast.error(extract_message(err, "Email verification failed"));
      },
    });
  }, [token, verifyMutation]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) return;
    try {
      const res = await verifyMutation.mutateAsync(trimmed);
      toast.success(res?.message ?? "Email verified successfully!");
    } catch (err) {
      toast.error(extract_message(err, "Email verification failed"));
    }
  };

  const backFooter = (
    <>
      Ready to Login?{" "}
      <Link
        to="/auth/login"
        className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6]"
      >
        Back to Login
      </Link>
    </>
  );

  if (verifyMutation.isPending && Boolean(token.trim())) {
    return (
      <AuthCard
        title="Verifying email"
        description="Confirming your verification token with FESHIA."
        footer={backFooter}
      >
        <PageLoader label="Verifying email…" />
      </AuthCard>
    );
  }

  if (verifyMutation.isSuccess) {
    return (
      <AuthCard
        title="Email verified"
        description="Your account is now active and ready to use."
        footer={backFooter}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="space-y-1">
              <p className="font-medium">
                {verifyMutation.data?.message ??
                  "Your email address has been verified and your account is active."}
              </p>
              <p className="text-xs text-emerald-700">
                Login with your credentials. If an administrator set a temporary
                password for you, please update it in Account Settings after
                signing in.
              </p>
            </div>
          </div>

          <Button asChild variant="accent" className="w-full">
            <Link to="/auth/login">Continue to Login</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  const errorMessage = verifyMutation.isError
    ? extract_message(
        verifyMutation.error,
        "Verification token is invalid or has expired.",
      )
    : null;

  return (
    <AuthCard
      title="Verify your email"
      description="Confirm your staff onboarding token to activate your FESHIA account."
      footer={backFooter}
    >
      <form onSubmit={handleManualSubmit} className="space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <FormField
          label="Verification Token"
          htmlFor="verify-email-token"
          required
          hint="Paste the token from your onboarding or verification email."
        >
          <Input
            id="verify-email-token"
            placeholder="Paste verification token"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            required
          />
        </FormField>

        <Button
          type="submit"
          variant="accent"
          className="w-full"
          disabled={verifyMutation.isPending || !tokenInput.trim()}
        >
          <MailCheck className="mr-2 h-4 w-4" />
          {verifyMutation.isPending ? "Verifying…" : "Verify Email"}
        </Button>
      </form>
    </AuthCard>
  );
}
