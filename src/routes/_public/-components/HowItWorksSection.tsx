import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  Compass,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUiStore } from "@/store/uiStore";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Discover Universities & Courses",
    desc: "Browse cached records from Hipo, Univs, DEQAR & Edlink or ask our AI Deep Search.",
    icon: Compass,
    cardClass:
      "bg-gradient-to-br from-[#fff0f6] via-[#fce7f3] to-[#fbcfe8]/70 border-[#ED268F]/25",
    iconClass:
      "text-[#ED268F] group-hover:bg-[#ED268F] group-hover:text-white",
    numberClass: "text-[#ED268F]/35 group-hover:text-[#ED268F]/55",
  },
  {
    step: "02",
    title: "Submit an Enquiry Instantly",
    desc: "Click Know More on any institution to attach your interest and receive a unique reference number.",
    icon: BookOpenCheck,
    cardClass:
      "bg-gradient-to-br from-[#fdf4ff] via-[#fae8ff] to-[#f0abfc]/45 border-fuchsia-300/50",
    iconClass:
      "text-fuchsia-600 group-hover:bg-fuchsia-600 group-hover:text-white",
    numberClass: "text-fuchsia-500/35 group-hover:text-fuchsia-500/55",
  },
  {
    step: "03",
    title: "Receive Advisor Invite Link",
    desc: "Your Customer Rep emails a personalized registration link that links your account to your enquiry.",
    icon: UserCheck,
    cardClass:
      "bg-gradient-to-br from-[#eff6ff] via-[#eef2ff] to-[#c7d2fe]/60 border-indigo-300/50",
    iconClass:
      "text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white",
    numberClass: "text-indigo-500/35 group-hover:text-indigo-500/55",
  },
  {
    step: "04",
    title: "Track Progress & Admissions",
    desc: "Follow up in your Student Portal, book 1-to-1 consultations, and work with Application Officers.",
    icon: ShieldCheck,
    cardClass:
      "bg-gradient-to-br from-[#ecfdf5] via-[#f0fdfa] to-[#a7f3d0]/60 border-emerald-300/50",
    iconClass:
      "text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white",
    numberClass: "text-emerald-600/35 group-hover:text-emerald-600/55",
  },
] as const;

export function HowItWorksSection() {
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);

  return (
    <section className="border-b border-border bg-background py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="secondary">How FESHIA Works</Badge>
            <h2 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
              From Discovery to Global Admission
            </h2>
          </div>
          <Button
            variant="outline"
            className="w-fit rounded-full border-foreground/20 bg-white hover:border-[#ED268F] hover:bg-[#ED268F] hover:text-white"
            onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
          >
            Book a Consultant
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4 lg:gap-8">
          {HOW_IT_WORKS_STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isLast = idx === HOW_IT_WORKS_STEPS.length - 1;
            return (
              <div key={s.step} className="relative flex flex-col">
                <Card
                  className={`group relative flex h-full flex-col overflow-hidden shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${s.cardClass}`}
                >
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 shadow-xs transition-colors ${s.iconClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`text-2xl font-extrabold transition-colors ${s.numberClass}`}
                      >
                        {s.step}
                      </span>
                    </div>
                    <CardTitle className="text-foreground">{s.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-sm leading-relaxed text-foreground/75">
                      {s.desc}
                    </p>
                  </CardContent>
                </Card>

                {!isLast && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -right-8 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#ED268F]/25 bg-white text-[#ED268F] shadow-sm lg:flex"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none z-10 mx-auto mt-3 flex h-7 w-7 items-center justify-center rounded-full border border-[#ED268F]/25 bg-white text-[#ED268F] shadow-xs sm:hidden"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
