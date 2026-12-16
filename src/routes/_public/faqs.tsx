import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HelpCircle } from "lucide-react";
import { usePublicFaqs } from "@/api/publicApi";
import { EmptyState } from "@/components/layout/EmptyState";
import { ErrorState } from "@/components/layout/ErrorState";
import { PublicPageBanner } from "@/components/layout/PublicPageBanner";
import { PageLoader } from "@/components/layout/PageLoader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/store/uiStore";

export const Route = createFileRoute("/_public/faqs")({
  component: FaqsPage,
});

const CATEGORIES = [
  "ALL",
  "FESHIA Platform",
  "Admissions",
  "Visas",
  "Scholarships",
] as const;

function FaqsPage() {
  const [category, setCategory] = useState<string>("ALL");
  const { data: faqs, isLoading, isError, error, refetch } = usePublicFaqs();
  const openEnquiryModal = useUiStore((s) => s.openEnquiryModal);

  if (isLoading) return <PageLoader label="Loading FAQs..." />;

  const filtered = (faqs ?? []).filter(
    (f) => category === "ALL" || f.category === category,
  );

  return (
    <>
      <PublicPageBanner
        eyebrow="Help Center"
        title="Frequently Asked Questions"
        description="Answers to common questions about studying abroad, institution admissions, and how FESHIA works."
        breadcrumbLabel="FAQs"
        actions={
          <Button
            variant="accent"
            className="rounded-full"
            onClick={() => openEnquiryModal({ source: "TALK_TO_CONSULTANT" })}
          >
            <HelpCircle className="h-4 w-4" />
            Ask a Consultant
          </Button>
        }
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {isError ? (
          <ErrorState
            title="Unable to load FAQs"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={category === cat ? "default" : "outline"}
                  onClick={() => setCategory(cat)}
                >
                  {cat === "ALL" ? "All Categories" : cat}
                </Button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                title="No FAQs found"
                description="No frequently asked questions are currently available for this category."
              />
            ) : (
              <Card>
                <CardContent className="p-6">
                  <Accordion type="single" collapsible className="w-full">
                    {filtered.map((faq) => (
                      <AccordionItem key={faq.id} value={faq.id}>
                        <AccordionTrigger>{faq.question}</AccordionTrigger>
                        <AccordionContent>{faq.answer}</AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </>
  );
}
