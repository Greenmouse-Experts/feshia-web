import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, FileCheck2, GraduationCap, Plane } from "lucide-react";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/store/uiStore";

export const Route = createFileRoute("/_public/talk-to-consultant")({
  component: TalkToConsultantPage,
});

function TalkToConsultantPage() {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);

  const services = [
    {
      title: "Institution & Course Shortlisting",
      desc: "Tailored recommendations across UK, USA, Canada, Germany, China, and Russia.",
      icon: GraduationCap,
    },
    {
      title: "Application & Document Review",
      desc: "SOP feedback, CV structuring, reference checks, and external portal readiness.",
      icon: FileCheck2,
    },
    {
      title: "Scholarship & Funding Guidance",
      desc: "Identify merit waivers, Chevening, CSC, DAAD, and assistantship pathways.",
      icon: CheckCircle2,
    },
    {
      title: "Visa & Pre-Departure Support",
      desc: "Maintenance fund timelines, CAS/I-20/PAL guidance, and embassy interview prep.",
      icon: Plane,
    },
  ];

  return (
    <>
      <PublicPageBanner
        eyebrow="Personalized Advisory"
        title="Talk to a FESHIA Consultant"
        description="Get personalized study abroad guidance from FESHIA advisors without needing an account first."
        breadcrumbLabel="Talk to a Consultant"
        actions={
          <Button
            size="lg"
            variant="accent"
            className="rounded-full"
            onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
          >
            Request Consultant Callback
          </Button>
        }
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="grid gap-6 md:grid-cols-2">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.title}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="h-5 w-5 text-accent" />
                    {s.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
