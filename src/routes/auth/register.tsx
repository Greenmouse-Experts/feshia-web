import { useEffect } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useRegisterInvited, useValidateInvitation } from "@/api/authApi";
import { extract_message } from "@/api/client";
import { useAuth } from "@/store/authStore";
import { ErrorState } from "@/components/layout/ErrorState";
import { PageLoader } from "@/components/layout/PageLoader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/forms/FormField";
import { AuthCard } from "./-components/AuthCard";
import { PasswordInput } from "./-components/PasswordInput";

const searchSchema = z.object({
  token: z.string().optional().default(""),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(6, "Phone number is required"),
  password: z.string().min(6, "Minimum 6 characters"),
});

type RegisterValues = z.infer<typeof registerSchema>;

export const Route = createFileRoute("/auth/register")({
  validateSearch: (search) => searchSchema.parse(search),
  component: RegisterInvitedPage,
});

function RegisterInvitedPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const { login } = useAuth();
  const validationQuery = useValidateInvitation(token);
  const registerMutation = useRegisterInvited();

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "" },
  });

  useEffect(() => {
    if (validationQuery.data?.valid) {
      form.reset({
        fullName: validationQuery.data.enquiry.fullName,
        email: validationQuery.data.enquiry.email,
        phone: "",
        password: "",
      });
    }
  }, [validationQuery.data, form]);

  const onSubmit = async (values: RegisterValues) => {
    try {
      const user = await registerMutation.mutateAsync({ token, ...values });
      login(user);
      toast.success("Account created");
      navigate({ to: "/student" });
    } catch (err) {
      toast.error(extract_message(err, "Registration failed"));
    }
  };

  const signInFooter = (
    <>
      Already have an account?{" "}
      <Link
        to="/auth/login"
        className="font-medium text-white underline underline-offset-4 decoration-white/30 transition-colors hover:text-[#f472b6] hover:decoration-[#f472b6]"
      >
        Login
      </Link>
    </>
  );

  if (!token) {
    return (
      <AuthCard
        title="Invitation required"
        description="Use the link from your FESHIA advisor to create a student account."
      >
        <Button asChild variant="outline" className="w-full">
          <Link to="/auth/login">Back to Login</Link>
        </Button>
      </AuthCard>
    );
  }

  if (validationQuery.isLoading) {
    return (
      <AuthCard title="Checking invitation">
        <PageLoader label="Verifying link…" />
      </AuthCard>
    );
  }

  if (validationQuery.isError) {
    return (
      <AuthCard title="Invitation unavailable">
        <ErrorState
          title="Unable to verify invitation"
          error={validationQuery.error}
          onRetry={() => validationQuery.refetch()}
          backTo="/auth/login"
          backLabel="Back to Login"
        />
      </AuthCard>
    );
  }

  if (!validationQuery.data?.valid) {
    return (
      <AuthCard
        title="Invitation unavailable"
        description={
          validationQuery.data?.reason ??
          "This invitation link is invalid or has expired."
        }
      >
        <Button asChild variant="outline" className="w-full">
          <Link to="/auth/login">Back to Login</Link>
        </Button>
      </AuthCard>
    );
  }

  const enquiry = validationQuery.data.enquiry;

  return (
    <AuthCard
      title="Create your account"
      description={
        <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {enquiry.referenceNumber}
          </span>
          <span aria-hidden="true">·</span>
          <span>{enquiry.universityName ?? enquiry.destinationCountry}</span>
        </span>
      }
      footer={signInFooter}
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          label="Full name"
          htmlFor="register-name"
          required
          error={form.formState.errors.fullName?.message}
        >
          <Input
            id="register-name"
            autoComplete="name"
            {...form.register("fullName")}
          />
        </FormField>

        <FormField
          label="Email"
          htmlFor="register-email"
          required
          error={form.formState.errors.email?.message}
        >
          <Input
            id="register-email"
            type="email"
            readOnly
            autoComplete="email"
            className="bg-muted/60 text-muted-foreground cursor-default"
            {...form.register("email")}
          />
        </FormField>

        <FormField
          label="Phone"
          htmlFor="register-phone"
          required
          error={form.formState.errors.phone?.message}
        >
          <Input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+233 244 551 902"
            {...form.register("phone")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="register-password"
          required
          error={form.formState.errors.password?.message}
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            {...form.register("password")}
          />
        </FormField>

        <Button
          type="submit"
          variant="accent"
          className="mt-2 w-full"
          disabled={registerMutation.isPending}
        >
          {registerMutation.isPending ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
