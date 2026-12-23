import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/_public/terms-and-conditions")({
  component: TermsAndConditionsPage,
});

const TERMS_SECTIONS = [
  {
    number: "1",
    title: "Purpose of the Enquiry",
    clauses: [
      {
        id: "1.1",
        text: "The admission enquiry form allows prospective students to express interest in a university, institution, academic programme, or study destination listed on the Feshia platform.",
      },
      {
        id: "1.2",
        text: "The information submitted will enable Feshia to understand your admission interests and provide relevant information and guidance.",
      },
      {
        id: "1.3",
        text: "Submitting an enquiry does not constitute a formal application for admission to any university or educational institution.",
      },
    ],
  },
  {
    number: "2",
    title: "Accuracy of Information",
    clauses: [
      {
        id: "2.1",
        text: "You agree to provide accurate, complete, and up-to-date information when submitting your enquiry.",
      },
      {
        id: "2.2",
        text: "You are responsible for ensuring that all personal details, academic information, contact information, and other details supplied are correct.",
      },
      {
        id: "2.3",
        text: "Providing false, misleading, or incomplete information may affect the assistance Feshia can provide.",
      },
    ],
  },
  {
    number: "3",
    title: "Enquiry Submission and Account Registration",
    clauses: [
      {
        id: "3.1",
        text: "Upon successful submission of your admission enquiry, a signup link will automatically be sent to the email address you provided.",
      },
      {
        id: "3.2",
        text: "You are expected to use the link to create your Feshia account and follow the instructions provided.",
      },
      {
        id: "3.3",
        text: "Your account will enable Feshia to associate your registration with your original enquiry and facilitate further communication and admission support.",
      },
      {
        id: "3.4",
        text: "You are responsible for ensuring that the email address provided is valid and accessible, and for checking your inbox and spam or junk folder for the signup email.",
      },
    ],
  },
  {
    number: "4",
    title: "Enquiry Review and Follow-up",
    clauses: [
      {
        id: "4.1",
        text: "A Feshia Customer Representative may review your enquiry and contact you to discuss your admission interests and requirements.",
      },
      {
        id: "4.2",
        text: "The Customer Representative may request additional information or clarification where necessary.",
      },
      {
        id: "4.3",
        text: "Where you wish to proceed with the admission application process, your enquiry may be referred to the appropriate Feshia Application Officer for further assistance.",
      },
    ],
  },
  {
    number: "5",
    title: "Admission Processing Fees and Payments",
    clauses: [
      {
        id: "5.1",
        text: "Depending on the admission support services required, a Feshia Customer Representative may inform you of a processing fee payable to proceed with the admission application process.",
      },
      {
        id: "5.2",
        text: "Where a processing fee applies, you will be informed of the applicable amount, purpose, and payment instructions before payment is requested.",
      },
      {
        id: "5.3",
        text: "You are advised to make payments only through officially communicated and authorised Feshia payment channels.",
      },
      {
        id: "5.4",
        text: "You should retain proof of payment for reference and verification.",
      },
      {
        id: "5.5",
        text: "Payment of a Feshia processing fee does not guarantee admission, scholarship awards, visa approval, or any other specific outcome.",
      },
      {
        id: "5.6",
        text: "Any applicable refund conditions will be communicated to you before payment is made.",
      },
    ],
  },
  {
    number: "6",
    title: "Admission Support and University Information",
    clauses: [
      {
        id: "6.1",
        text: "Feshia provides information and guidance to help prospective students explore universities, programmes, study destinations, and admission opportunities.",
      },
      {
        id: "6.2",
        text: "University information displayed on the platform may be obtained from external sources, including university websites and available third-party data services.",
      },
      {
        id: "6.3",
        text: "Admission requirements, tuition fees, scholarships, application deadlines, and other institutional information may change. You are encouraged to verify important details directly with the relevant institution before making decisions or payments.",
      },
      {
        id: "6.4",
        text: "Feshia does not guarantee admission, scholarships, visa approval, or any particular outcome from an application.",
      },
    ],
  },
  {
    number: "7",
    title: "Application Processing",
    clauses: [
      {
        id: "7.1",
        text: "Where a student decides to proceed with admission support, the enquiry may be referred to a Feshia Application Officer for further assistance.",
      },
      {
        id: "7.2",
        text: "Application-related communication, document collection, and processing may take place outside the Feshia mobile application through agreed communication channels.",
      },
      {
        id: "7.3",
        text: "Students are responsible for providing genuine supporting documents and meeting the admission requirements and deadlines of their chosen institutions.",
      },
      {
        id: "7.4",
        text: "Feshia may require additional information or documents to facilitate the admission application process.",
      },
    ],
  },
  {
    number: "8",
    title: "Communication and Consent",
    clauses: [
      {
        id: "8.1",
        text: "By submitting an enquiry, you consent to being contacted by authorised Feshia representatives regarding your enquiry and related admission support.",
      },
      {
        id: "8.2",
        text: "Communication may take place through email, telephone calls, or other contact channels you provide.",
      },
      {
        id: "8.3",
        text: "You are responsible for ensuring that the contact details supplied are active and accessible.",
      },
    ],
  },
  {
    number: "9",
    title: "Personal Information and Privacy",
    clauses: [
      {
        id: "9.1",
        text: "Feshia will collect and use the information you provide for enquiry review, communication, admission guidance, and related service delivery.",
      },
      {
        id: "9.2",
        text: "Your information may be accessed by authorised Feshia personnel who require it to attend to your enquiry or provide admission support.",
      },
      {
        id: "9.3",
        text: "Your personal information will be handled in accordance with Feshia's Privacy Policy and applicable data protection requirements.",
      },
    ],
  },
] as const;

const ACCEPTANCE_CONFIRMATIONS = [
  "You have read and understood these Terms and Conditions.",
  "The information you have provided is accurate to the best of your knowledge.",
  "You consent to Feshia contacting you regarding your enquiry and admission support.",
  "You understand that a signup link will automatically be sent to your email after successful enquiry submission.",
  "You understand that a processing fee may apply if you choose to proceed with the admission application process.",
  "You understand that paying a processing fee does not guarantee admission or any other specific outcome.",
] as const;

function TermsAndConditionsPage() {
  return (
    <>
      <PublicPageBanner
        title="Student Enquiry Terms and Conditions"
        breadcrumbLabel="Terms & Conditions"
        description="Please read these terms carefully before submitting an admission enquiry through the Feshia platform."
      />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <Card className="overflow-hidden rounded-2xl border-border/80 bg-card shadow-sm">
          <CardContent className="space-y-8 p-6 sm:p-10">
            <div className="border-b border-border pb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-accent">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-xs font-semibold tracking-widest text-accent uppercase">
                FESHIA
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                Student Enquiry Terms and Conditions
              </h2>
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                Effective Date: December 23, 2026
              </p>
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                By submitting an admission enquiry through the Feshia platform,
                you confirm that you have read, understood, and agreed to the
                following Terms and Conditions.
              </p>
            </div>

            <div className="space-y-7">
              {TERMS_SECTIONS.map((section) => (
                <section key={section.number} className="space-y-2.5">
                  <h3 className="text-base font-bold text-foreground sm:text-lg">
                    {section.number}. {section.title}
                  </h3>
                  <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                    {section.clauses.map((clause) => (
                      <p key={clause.id}>
                        <span className="font-semibold text-foreground/85">
                          {clause.id}.
                        </span>{" "}
                        {clause.text}
                      </p>
                    ))}
                  </div>
                </section>
              ))}

              <section className="space-y-3 rounded-xl border border-accent/20 bg-secondary/40 p-5 sm:p-6">
                <h3 className="text-base font-bold text-foreground sm:text-lg">
                  10. Acceptance of Terms
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  By ticking the acceptance checkbox and submitting the
                  admission enquiry form, you confirm that:
                </p>
                <ul className="space-y-2 text-sm leading-relaxed text-foreground/90">
                  {ACCEPTANCE_CONFIRMATIONS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-2 text-sm leading-relaxed text-muted-foreground">
                  Feshia reserves the right to update these Terms and Conditions
                  when necessary. Any updated version will be made available
                  through the platform.
                </p>
              </section>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
