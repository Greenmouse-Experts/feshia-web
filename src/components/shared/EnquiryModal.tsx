import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/forms/FormField";
import {
  SearchableCombobox,
  type ComboboxOption,
} from "@/components/forms/SearchableCombobox";
import { extract_message } from "@/api/client";
import {
  usePublicCountriesDirectory,
  usePublicIntakes,
  useSubmitEnquiry,
  useUniversitiesPage,
} from "@/api/publicApi";
import { useUiStore } from "@/store/uiStore";
import { useAuth } from "@/store/authStore";

const enquirySchema = z.object({
  fullName: z.string().min(2, "Please enter your full name"),
  email: z.string().email("Enter a valid email address"),
  countryCode: z.string().min(2, "Required"),
  phone: z.string().min(6, "Enter a valid phone number"),
  destinationCountry: z.string().min(2, "Select a study destination"),
  universityId: z.string().optional(),
  universityName: z.string().optional(),
  programmeInterest: z.string().min(2, "Enter programme or course of interest"),
  studyLevel: z.string().min(2, "Select intended study level"),
  intake: z.string().optional(),
  message: z.string().min(5, "Briefly describe how our consultants can help"),
  consentGiven: z.boolean().refine((v) => v === true, {
    message: "You must agree to the Terms and Conditions to submit an enquiry",
  }),
});

type EnquiryFormValues = z.infer<typeof enquirySchema>;

function splitPhoneForForm(rawPhone?: string | null): {
  countryCode: string;
  phone: string;
} {
  const trimmed = (rawPhone ?? "").trim();
  if (!trimmed) return { countryCode: "+234", phone: "" };
  const knownCodes = ["+234", "+44", "+1", "+49", "+86", "+7", "+61"];
  const matched = knownCodes.find((code) => trimmed.startsWith(code));
  if (matched) {
    return {
      countryCode: matched,
      phone: trimmed.slice(matched.length).trim(),
    };
  }
  return { countryCode: "+234", phone: trimmed };
}

export function EnquiryModal() {
  const {
    enquiryModalOpen,
    enquiryPrefill,
    closeEnquiryModal,
    markEnquirySubmitted,
  } = useUiStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const submitMutation = useSubmitEnquiry();
  const countriesQuery = usePublicCountriesDirectory();
  const intakesQuery = usePublicIntakes();
  const availableIntakes = intakesQuery.data ?? [];

  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [duplicateNote, setDuplicateNote] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [countrySearch, setCountrySearch] = useState("");
  const [universitySearch, setUniversitySearch] = useState("");
  const [debouncedUniversitySearch, setDebouncedUniversitySearch] =
    useState("");

  const initialPhone = splitPhoneForForm(user?.phone);

  const form = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      fullName: user?.name || "",
      email: user?.email || "",
      countryCode: initialPhone.countryCode,
      phone: initialPhone.phone,
      destinationCountry: enquiryPrefill.destinationCountry || "",
      universityId: enquiryPrefill.universityId || "",
      universityName: enquiryPrefill.universityName || "",
      programmeInterest: enquiryPrefill.programmeInterest || "",
      studyLevel: "Postgraduate",
      intake: availableIntakes[0]?.label || "",
      message: "",
      consentGiven: false,
    },
  });

  const selectedCountry = form.watch("destinationCountry");
  const selectedUniversityId = form.watch("universityId");
  const selectedUniversityName = form.watch("universityName");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedUniversitySearch(universitySearch.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [universitySearch]);

  useEffect(() => {
    if (enquiryModalOpen) {
      const nextPhone = splitPhoneForForm(user?.phone);
      setSubmittedRef(null);
      setDuplicateNote(false);
      setSubmitError(null);
      setCountrySearch("");
      setUniversitySearch("");
      setDebouncedUniversitySearch("");
      form.reset({
        fullName: user?.name || "",
        email: user?.email || "",
        countryCode: nextPhone.countryCode,
        phone: nextPhone.phone,
        destinationCountry:
          enquiryPrefill.destinationCountry ||
          countriesQuery.data?.featuredCountries[0] ||
          "",
        universityId: enquiryPrefill.universityId || "",
        universityName: enquiryPrefill.universityName || "",
        programmeInterest: enquiryPrefill.programmeInterest || "",
        studyLevel: "Postgraduate",
        intake: availableIntakes[0]?.label || "",
        message: "",
        consentGiven: false,
      });
    }
  }, [enquiryModalOpen, enquiryPrefill, form, user]);

  useEffect(() => {
    if (
      enquiryModalOpen &&
      !selectedCountry &&
      !enquiryPrefill.destinationCountry &&
      countriesQuery.data?.featuredCountries[0]
    ) {
      form.setValue(
        "destinationCountry",
        countriesQuery.data.featuredCountries[0],
      );
    }
  }, [
    enquiryModalOpen,
    selectedCountry,
    enquiryPrefill.destinationCountry,
    countriesQuery.data,
    form,
  ]);

  const selectedIntake = form.watch("intake");
  useEffect(() => {
    if (!enquiryModalOpen || availableIntakes.length === 0) return;
    const isValid = availableIntakes.some(
      (item) => item.label === selectedIntake || item.id === selectedIntake,
    );
    if (!selectedIntake || !isValid) {
      form.setValue("intake", availableIntakes[0].label);
    }
  }, [enquiryModalOpen, availableIntakes, selectedIntake, form]);

  const universitiesQuery = useUniversitiesPage({
    search: debouncedUniversitySearch || undefined,
    country: selectedCountry || undefined,
    page: 1,
    limit: 25,
  });

  const countryOptions = useMemo<ComboboxOption[]>(() => {
    const featured = countriesQuery.data?.featuredCountries ?? [];
    const allDir = countriesQuery.data?.allDirectoryCountries ?? [];
    const countMap = new Map(
      allDir.map((c) => [c.country.toLowerCase(), c.count]),
    );
    const featuredSet = new Set(featured.map((c) => c.toLowerCase()));

    const allOptions: ComboboxOption[] = [];

    featured.forEach((country) => {
      const count = countMap.get(country.toLowerCase());
      allOptions.push({
        value: country,
        label: country,
        meta:
          count !== undefined
            ? `${count.toLocaleString()} institutions`
            : undefined,
        badge: "Popular",
        group: "Popular Destinations",
      });
    });

    allDir.forEach(({ country, count }) => {
      if (featuredSet.has(country.toLowerCase())) return;
      allOptions.push({
        value: country,
        label: country,
        meta: `${count.toLocaleString()} institutions`,
        group: featured.length > 0 ? "All Directory Countries" : undefined,
      });
    });

    if (
      selectedCountry &&
      !allOptions.some(
        (o) => o.value.toLowerCase() === selectedCountry.toLowerCase(),
      )
    ) {
      allOptions.unshift({
        value: selectedCountry,
        label: selectedCountry,
        group: "Selected",
      });
    }

    const q = countrySearch.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [countriesQuery.data, countrySearch, selectedCountry]);

  const universityItems = universitiesQuery.data?.items ?? [];
  const universityMeta = universitiesQuery.data?.meta;

  const universityOptions = useMemo<ComboboxOption[]>(
    () =>
      universityItems.map((uni) => ({
        value: uni.id,
        label: uni.name,
        meta: [uni.city, uni.stateProvince, uni.country]
          .filter(Boolean)
          .join(" • "),
        badge: uni.isFeatured ? "Featured" : undefined,
      })),
    [universityItems],
  );

  const universityFooterHint = useMemo(() => {
    if (!universityMeta || universityMeta.total <= universityItems.length) {
      return undefined;
    }
    return `Showing ${universityItems.length} of ${universityMeta.total.toLocaleString()} institutions — type to narrow search.`;
  }, [universityMeta, universityItems.length]);

  const onSubmit = async (values: EnquiryFormValues) => {
    setSubmitError(null);
    try {
      const res = await submitMutation.mutateAsync({
        fullName: values.fullName,
        email: values.email,
        countryCode: values.countryCode,
        phone: values.phone,
        destinationCountry: values.destinationCountry,
        universityId: values.universityId || null,
        universityName: values.universityName || null,
        programmeInterest: values.programmeInterest,
        studyLevel: values.studyLevel,
        intake: values.intake || null,
        message: values.message,
        source: enquiryPrefill.source,
        consentGiven: values.consentGiven,
      });
      markEnquirySubmitted();
      setSubmittedRef(res.enquiry.referenceNumber);
      setDuplicateNote(res.duplicateDetected);
      toast.success(
        `Enquiry submitted! Reference: ${res.enquiry.referenceNumber}`,
      );

      if (enquiryPrefill.pendingExternalUrl && typeof window !== "undefined") {
        window.open(
          enquiryPrefill.pendingExternalUrl,
          "_blank",
          "noopener,noreferrer",
        );
      } else if (enquiryPrefill.pendingRedirectTo) {
        const target = enquiryPrefill.pendingRedirectTo;
        closeEnquiryModal();
        navigate({ to: target });
      }
    } catch (err) {
      const msg = extract_message(err, "Failed to submit enquiry");
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  return (
    <Dialog
      open={enquiryModalOpen}
      onOpenChange={(open) => !open && closeEnquiryModal()}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl gap-3.5 overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:w-[calc(100%-2rem)] sm:gap-4 sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle className="flex items-start gap-2 text-base leading-snug sm:text-lg">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:h-5 sm:w-5" />
            <span className="min-w-0 break-words">
              {selectedUniversityName
                ? `Enquire About ${selectedUniversityName}`
                : "Submit a Study Abroad Enquiry"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed sm:text-sm">
            {enquiryPrefill.gateReason === "UNIVERSITY_WEBSITE"
              ? `Please fill and submit this form before opening ${selectedUniversityName ? `${selectedUniversityName}'s` : "the institution"} official website.`
              : enquiryPrefill.gateReason === "INSTITUTION_DETAILS"
                ? `Complete this quick enquiry form to view full details for ${selectedUniversityName || "this institution"} and get advisor support.`
                : user
                  ? "Submit a new study abroad enquiry and track advisor responses right from your student portal."
                  : "No account needed. A Customer Representative will review your request and send a personalized registration link to track your progress."}
          </DialogDescription>
        </DialogHeader>

        {submittedRef ? (
          <div className="space-y-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center sm:space-y-4 sm:p-6">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 sm:h-10 sm:w-10" />
            <h3 className="text-base font-semibold text-foreground sm:text-lg">
              Enquiry Received!
            </h3>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Your unique enquiry reference number is:
            </p>
            <div className="inline-block max-w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 font-mono text-base font-bold break-all text-primary sm:px-4 sm:text-lg">
              {submittedRef}
            </div>
            {duplicateNote && (
              <p className="text-xs text-amber-700">
                Note: We noticed a recent similar enquiry from your email; our
                advisory team has linked both for faster review.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Watch your inbox for an email from our Customer Representative
              with your single-use FESHIA registration link.
            </p>
            {enquiryPrefill.pendingExternalUrl && (
              <Button asChild variant="accent" className="mt-2 w-full gap-1.5">
                <a
                  href={enquiryPrefill.pendingExternalUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Official Website
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
            <Button
              variant={
                enquiryPrefill.pendingExternalUrl ? "outline" : "default"
              }
              onClick={closeEnquiryModal}
              className="mt-2 w-full"
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="min-w-0 space-y-3.5 sm:space-y-4">
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">{submitError}</span>
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <FormField
                label="Full Name"
                required
                error={form.formState.errors.fullName?.message}
              >
                <Input
                  placeholder="e.g. Amara Okafor"
                  {...form.register("fullName")}
                />
              </FormField>

              <FormField
                label="Email Address"
                required
                error={form.formState.errors.email?.message}
              >
                <Input
                  type="email"
                  placeholder="you@example.com"
                  {...form.register("email")}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="min-w-0">
                <FormField
                  label="Code"
                  required
                  error={form.formState.errors.countryCode?.message}
                >
                  <Input placeholder="+234" {...form.register("countryCode")} />
                </FormField>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <FormField
                  label="Phone Number"
                  required
                  error={form.formState.errors.phone?.message}
                >
                  <Input
                    type="tel"
                    inputMode="tel"
                    placeholder="803 412 8891"
                    {...form.register("phone")}
                  />
                </FormField>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <div className="min-w-0">
                <FormField
                  label="Study Destination "
                  required
                  error={form.formState.errors.destinationCountry?.message}
                >
                <Controller
                  control={form.control}
                  name="destinationCountry"
                  render={({ field }) => (
                    <SearchableCombobox
                      value={field.value}
                      selectedLabel={field.value}
                      options={countryOptions}
                      placeholder="Select Study Destination "
                      searchPlaceholder="Search countries..."
                      searchValue={countrySearch}
                      onSearchChange={setCountrySearch}
                      isLoading={countriesQuery.isLoading}
                      isError={countriesQuery.isError}
                      error={countriesQuery.error}
                      onRetry={() => countriesQuery.refetch()}
                      emptyMessage="No matching Study Destination ."
                      onSelect={(opt) => {
                        const nextCountry = opt?.value ?? "";
                        if (nextCountry !== field.value) {
                          form.setValue("universityId", "");
                          form.setValue("universityName", "");
                          setUniversitySearch("");
                          setDebouncedUniversitySearch("");
                        }
                        field.onChange(nextCountry);
                      }}
                    />
                  )}
                />
                </FormField>
              </div>

              <div className="min-w-0">
                <FormField
                  label="Study Level"
                  required
                  error={form.formState.errors.studyLevel?.message}
                >
                <Controller
                  control={form.control}
                  name="studyLevel"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Foundation">Foundation</SelectItem>
                        <SelectItem value="Undergraduate">
                          Undergraduate
                        </SelectItem>
                        <SelectItem value="Postgraduate">
                          Postgraduate
                        </SelectItem>
                        <SelectItem value="PhD">PhD / Research</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                </FormField>
              </div>
            </div>

            <div className="min-w-0">
              <FormField
                label="Preferred Institution"
              hint={
                selectedCountry
                  ? `Search verified institutions in ${selectedCountry} (optional)`
                  : "Optional — search verified institutions across the directory"
              }
            >
              <SearchableCombobox
                value={selectedUniversityId || selectedUniversityName || ""}
                selectedLabel={selectedUniversityName || ""}
                options={universityOptions}
                placeholder={
                  selectedCountry
                    ? `Search universities in ${selectedCountry} (optional)`
                    : "Search universities (optional)"
                }
                searchPlaceholder="Type institution name to search..."
                searchValue={universitySearch}
                onSearchChange={setUniversitySearch}
                isLoading={universitiesQuery.isLoading}
                isError={universitiesQuery.isError}
                error={universitiesQuery.error}
                onRetry={() => universitiesQuery.refetch()}
                allowClear
                clearLabel="Undecided / No specific institution"
                emptyMessage={
                  debouncedUniversitySearch
                    ? `No universities found matching "${debouncedUniversitySearch}".`
                    : "No universities available for this filter."
                }
                footerHint={universityFooterHint}
                onSelect={(opt) => {
                  if (!opt) {
                    form.setValue("universityId", "");
                    form.setValue("universityName", "");
                    return;
                  }
                  const matched = universityItems.find(
                    (u) => u.id === opt.value,
                  );
                  form.setValue("universityId", opt.value);
                  form.setValue("universityName", opt.label);
                  if (matched?.country && !selectedCountry) {
                    form.setValue("destinationCountry", matched.country);
                  }
                }}
              />
              </FormField>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
              <FormField
                label="Programme of Interest"
                required
                error={form.formState.errors.programmeInterest?.message}
              >
                <Input
                  placeholder="e.g. MSc Data Science"
                  {...form.register("programmeInterest")}
                />
              </FormField>
              <FormField
                label="Study Intake"
                hint={
                  availableIntakes.length === 0 && !intakesQuery.isLoading
                    ? "No active intakes configured"
                    : "Optional"
                }
              >
                <Controller
                  control={form.control}
                  name="intake"
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={field.onChange}
                      disabled={
                        intakesQuery.isLoading || availableIntakes.length === 0
                      }
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            intakesQuery.isLoading
                              ? "Loading intakes..."
                              : availableIntakes.length === 0
                                ? "No active intakes available"
                                : "Select target intake"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {availableIntakes.map((item) => (
                          <SelectItem key={item.id} value={item.label}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <FormField
              label="Message / Questions"
              required
              error={form.formState.errors.message?.message}
            >
              <Textarea
                rows={3}
                placeholder="Share your academic background, target intake, or scholarship questions..."
                {...form.register("message")}
              />
            </FormField>

            <div className="space-y-1">
              <div className="flex items-start gap-2.5">
                <Controller
                  control={form.control}
                  name="consentGiven"
                  render={({ field }) => (
                    <Checkbox
                      id="consent"
                      className="mt-0.5 shrink-0"
                      checked={field.value}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                    />
                  )}
                />
                <label
                  htmlFor="consent"
                  className="text-xs text-muted-foreground leading-relaxed"
                >
                  I have read, understood, and agree to the{" "}
                  <Link
                    to="/terms-and-conditions"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-accent underline underline-offset-2 hover:text-accent/80"
                  >
                    Terms and Conditions
                  </Link>
                  .
                </label>
              </div>
              {form.formState.errors.consentGiven && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.consentGiven.message}
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={closeEnquiryModal}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                className="w-full sm:w-auto"
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? "Submitting..." : "Submit Enquiry"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
