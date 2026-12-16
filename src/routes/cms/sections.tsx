import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  SECTION_TITLE_MAP,
  toApiSectionKey,
  toFrontendSectionKey,
  useCmsSections,
  useUpdateCmsSection,
  useUpsertCmsSection,
} from "@/api/cmsApi";
import { extract_message } from "@/api/client";
import type { CmsSection } from "@/api/types";
import { useAuth } from "@/store/authStore";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageLoader } from "@/components/layout/PageLoader";
import { ErrorState } from "@/components/layout/ErrorState";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/forms/FormField";
import { ImageUploadField } from "@/components/forms/ImageUploadField";

export const Route = createFileRoute("/cms/sections")({
  component: CmsSectionsPage,
});

interface SectionPreset {
  sectionKey: string;
  label: string;
  description: string;
  defaultContent: Record<string, string>;
}

const SECTION_PRESETS: SectionPreset[] = [
  {
    sectionKey: "our_story",
    label: "Our Story",
    description: "About page story block",
    defaultContent: {
      title: "Our Story",
      body: "",
    },
  },
  {
    sectionKey: "what_we_do",
    label: "What We Do",
    description: "About page services overview",
    defaultContent: {
      title: "What We Do",
      body: "",
    },
  },
  {
    sectionKey: "our_mission",
    label: "Our Mission",
    description: "About page mission statement",
    defaultContent: {
      title: "Our Mission",
      body: "",
    },
  },
  {
    sectionKey: "our_vision",
    label: "Our Vision",
    description: "About page vision statement",
    defaultContent: {
      title: "Our Vision",
      body: "",
    },
  },
  {
    sectionKey: "home_hero",
    label: "Home Hero Banner",
    description: "Landing page hero banner",
    defaultContent: {
      headline: "Your Global Institution Journey Starts with FESHIA",
      subheadline:
        "Explore verified study destinations, search global universities, and get personalized admissions guidance from Edufacts Consulting.",
      ctaPrimary: "Explore Universities",
      ctaSecondary: "Talk to a Consultant",
    },
  },
  {
    sectionKey: "contact_info",
    label: "Official Contact Information",
    description: "Public contact page details",
    defaultContent: {
      email: "",
      phone: "",
      officeAddress: "",
      officeHours: "",
    },
  },
];

const SECTION_ORDER: string[] = [
  "home_hero",
  "our_story",
  "what_we_do",
  "our_mission",
  "our_vision",
  "about_us",
  "contact_info",
];

const IMAGE_FIELD_EXCLUSIONS = /(alt|caption|credit|description|title|text)$/i;
const IMAGE_FIELD_FLAG_PREFIX = /^(is|has|show|hide|enable)(?=[A-Z_])/;
const IMAGE_FIELD_PATTERN =
  /(?:image|image_?url|img_?url|photo(?:_?url)?|logo(?:_?url)?|thumbnail(?:_?url)?|avatar(?:_?url)?)$/i;

function isImageFieldKey(key: string): boolean {
  const trimmed = key.trim();
  if (
    !trimmed ||
    IMAGE_FIELD_EXCLUSIONS.test(trimmed) ||
    IMAGE_FIELD_FLAG_PREFIX.test(trimmed)
  ) {
    return false;
  }
  return IMAGE_FIELD_PATTERN.test(trimmed);
}

function isMultilineField(key: string, value: string): boolean {
  const lower = key.toLowerCase();
  return (
    value.length > 80 ||
    value.includes("\n") ||
    lower === "body" ||
    lower === "description" ||
    lower === "subheadline" ||
    lower === "summary"
  );
}

interface ContentFieldsEditorProps {
  draft: Record<string, string>;
  onChange: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  idPrefix: string;
  disabled?: boolean;
}

function ContentFieldsEditor({
  draft,
  onChange,
  idPrefix,
  disabled = false,
}: ContentFieldsEditorProps) {
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  const entries = Object.entries(draft);
  const isNewKeyImage = isImageFieldKey(newKey);

  const handleAddField = () => {
    const trimmedKey = newKey.trim();
    if (!trimmedKey) {
      toast.error("Please enter a field key name");
      return;
    }
    if (Object.prototype.hasOwnProperty.call(draft, trimmedKey)) {
      toast.error(`Field "${trimmedKey}" already exists`);
      return;
    }
    onChange((prev) => ({ ...prev, [trimmedKey]: newValue }));
    setNewKey("");
    setNewValue("");
  };

  const handleRemoveField = (key: string) => {
    onChange((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-secondary/20 px-4 py-5 text-center text-sm text-muted-foreground">
          This section has no content fields yet. Add a key/value field below.
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map(([key, value]) => {
            const strValue = value ?? "";
            const fieldId = `${idPrefix}-${key}`;
            const isImageField = isImageFieldKey(key);
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={fieldId} className="text-sm font-medium">
                    {key}
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    className="h-7 px-2 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemoveField(key)}
                    aria-label={`Remove ${key} field`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {isImageField ? (
                  <ImageUploadField
                    id={fieldId}
                    folder="cms"
                    value={strValue}
                    disabled={disabled}
                    previewAlt={`${key} preview`}
                    onChange={(nextUrl) =>
                      onChange((p) => ({ ...p, [key]: nextUrl }))
                    }
                  />
                ) : isMultilineField(key, strValue) ? (
                  <Textarea
                    id={fieldId}
                    rows={3}
                    disabled={disabled}
                    value={strValue}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, [key]: e.target.value }))
                    }
                  />
                ) : (
                  <Input
                    id={fieldId}
                    disabled={disabled}
                    value={strValue}
                    onChange={(e) =>
                      onChange((p) => ({ ...p, [key]: e.target.value }))
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-lg border border-border bg-secondary/20 p-3 space-y-2.5">
        <p className="text-xs font-medium text-muted-foreground">
          Add new field
        </p>
        {isNewKeyImage ? (
          <div className="space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
              <Input
                placeholder="Field key (e.g. imageUrl, backgroundImage, logo)"
                value={newKey}
                disabled={disabled}
                onChange={(e) => setNewKey(e.target.value)}
                aria-label="New field key"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={handleAddField}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Field
              </Button>
            </div>
            <ImageUploadField
              id={`${idPrefix}-new-image-field`}
              folder="cms"
              value={newValue}
              onChange={setNewValue}
              disabled={disabled}
              previewAlt={`${newKey.trim()} preview`}
              placeholder="Upload an image or paste an image URL"
            />
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center">
            <Input
              placeholder="Field key (e.g. title, body, imageUrl)"
              value={newKey}
              disabled={disabled}
              onChange={(e) => setNewKey(e.target.value)}
              aria-label="New field key"
            />
            <Input
              placeholder="Initial value"
              value={newValue}
              disabled={disabled}
              onChange={(e) => setNewValue(e.target.value)}
              aria-label="New field value"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={handleAddField}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Field
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionEditor({ section }: { section: CmsSection }) {
  const { user } = useAuth();
  const updateMutation = useUpdateCmsSection();
  const [draft, setDraft] = useState<Record<string, string>>(
    section.content ?? {},
  );
  const displayTitle =
    section.title ||
    SECTION_TITLE_MAP[section.sectionKey] ||
    section.sectionKey;
  const apiKey = toApiSectionKey(section.sectionKey);

  useEffect(() => {
    setDraft(section.content ?? {});
  }, [section]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMutation.mutateAsync({
        sectionKey: section.sectionKey,
        content: draft,
        updatedBy: user?.name ?? "Article Admin",
      });
      toast.success(`${displayTitle} updated on public website!`);
    } catch (err) {
      toast.error(extract_message(err, "Failed to update section"));
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1">
          <CardTitle>{displayTitle}</CardTitle>
          <CardDescription>
            Last updated by {section.updatedBy || "Article Admin"}
          </CardDescription>
        </div>
        <Badge variant="outline" className="shrink-0 font-mono text-[11px]">
          {apiKey}
        </Badge>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <ContentFieldsEditor
            draft={draft}
            onChange={setDraft}
            idPrefix={`section-${section.id || section.sectionKey}`}
            disabled={updateMutation.isPending}
          />
          <Button
            type="submit"
            variant="accent"
            disabled={updateMutation.isPending}
          >
            <Save className="h-4 w-4" />
            {updateMutation.isPending ? "Saving..." : "Save Section"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface UpsertSectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialKey: string;
  initialContent: Record<string, string>;
  existingSections: CmsSection[];
}

function UpsertSectionDialog({
  open,
  onOpenChange,
  initialKey,
  initialContent,
  existingSections,
}: UpsertSectionDialogProps) {
  const { user } = useAuth();
  const upsertMutation = useUpsertCmsSection();
  const [sectionKey, setSectionKey] = useState(initialKey);
  const [draft, setDraft] = useState<Record<string, string>>(initialContent);

  useEffect(() => {
    if (open) {
      setSectionKey(initialKey);
      setDraft(initialContent);
    }
  }, [open, initialKey, initialContent]);

  const trimmedKey = sectionKey.trim();
  const normalizedKey = toFrontendSectionKey(trimmedKey);
  const apiKey = toApiSectionKey(trimmedKey);
  const existingMatch = existingSections.find(
    (s) =>
      s.sectionKey === normalizedKey ||
      toApiSectionKey(s.sectionKey) === apiKey,
  );

  const handleSelectPreset = (preset: SectionPreset) => {
    setSectionKey(preset.sectionKey);
    const existing = existingSections.find(
      (s) => s.sectionKey === preset.sectionKey,
    );
    setDraft(
      existing && Object.keys(existing.content ?? {}).length > 0
        ? { ...existing.content }
        : { ...preset.defaultContent },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedKey) {
      toast.error("Section key is required");
      return;
    }
    try {
      await upsertMutation.mutateAsync({
        sectionKey: trimmedKey,
        content: draft,
        updatedBy: user?.name ?? "Article Admin",
      });
      const label = SECTION_TITLE_MAP[normalizedKey] || trimmedKey;
      toast.success(
        existingMatch
          ? `${label} upserted on public website!`
          : `${label} created on public website!`,
      );
      onOpenChange(false);
    } catch (err) {
      toast.error(extract_message(err, "Failed to save CMS section"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create or Upsert CMS Section</DialogTitle>
          <DialogDescription>
            Choose a website preset or enter any custom section key to create or
            replace its content.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">
              Presets
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {SECTION_PRESETS.map((preset) => {
                const isActive =
                  normalizedKey === preset.sectionKey ||
                  trimmedKey === preset.sectionKey;
                return (
                  <Button
                    key={preset.sectionKey}
                    type="button"
                    size="sm"
                    variant={isActive ? "accent" : "outline"}
                    onClick={() => handleSelectPreset(preset)}
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <FormField
            label="Section Key"
            htmlFor="upsert-section-key"
            required
            hint={
              trimmedKey
                ? `Saved to API as "${apiKey}"${existingMatch ? " (already exists — saving will upsert)" : ""}`
                : "Use snake_case keys such as our_story, what_we_do, our_mission, our_vision, or any custom key."
            }
          >
            <Input
              id="upsert-section-key"
              placeholder="e.g. our_story, what_we_do, custom_banner"
              value={sectionKey}
              onChange={(e) => setSectionKey(e.target.value)}
            />
          </FormField>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Section Content</Label>
            <ContentFieldsEditor
              draft={draft}
              onChange={setDraft}
              idPrefix="upsert-section"
              disabled={upsertMutation.isPending}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={upsertMutation.isPending}
            >
              <Save className="h-4 w-4" />
              {upsertMutation.isPending
                ? "Saving..."
                : existingMatch
                  ? "Upsert Section"
                  : "Create Section"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CmsSectionsPage() {
  const {
    data: sections,
    isLoading,
    isError,
    error,
    refetch,
  } = useCmsSections();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogInitialKey, setDialogInitialKey] = useState("");
  const [dialogInitialContent, setDialogInitialContent] = useState<
    Record<string, string>
  >({
    title: "",
    body: "",
  });

  if (isLoading) return <PageLoader label="Loading CMS sections..." />;
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Website Content Sections"
          description="Update Home Hero, About Us blocks, Official Contact details, and custom sections without developer intervention."
        />
        <ErrorState
          title="Failed to load website sections"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const sectionList = sections ?? [];
  const existingKeys = new Set(sectionList.map((s) => s.sectionKey));

  const orderedSections = [...sectionList].sort((a, b) => {
    const idxA = SECTION_ORDER.indexOf(a.sectionKey);
    const idxB = SECTION_ORDER.indexOf(b.sectionKey);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  const openCustomCreator = () => {
    setDialogInitialKey("");
    setDialogInitialContent({ title: "", body: "" });
    setDialogOpen(true);
  };

  const openPresetUpsert = (preset: SectionPreset) => {
    const existing = sectionList.find(
      (s) => s.sectionKey === preset.sectionKey,
    );
    setDialogInitialKey(preset.sectionKey);
    setDialogInitialContent(
      existing && Object.keys(existing.content ?? {}).length > 0
        ? { ...existing.content }
        : { ...preset.defaultContent },
    );
    setDialogOpen(true);
  };

  const missingPresetsCount = SECTION_PRESETS.filter(
    (preset) => !existingKeys.has(preset.sectionKey),
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Content Sections"
        description="Update Home Hero, About Us blocks, Official Contact details, and custom sections without developer intervention."
        actions={
          <Button variant="accent" onClick={openCustomCreator}>
            <Plus className="h-4 w-4" />
            Add / Upsert Section
          </Button>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-accent" />
                Quick-Create &amp; Preset Sections
              </CardTitle>
              <CardDescription>
                {missingPresetsCount > 0
                  ? `${missingPresetsCount} preset section${missingPresetsCount === 1 ? " is" : "s are"} not created yet. Click any preset to create or upsert it.`
                  : "All standard website sections are configured. Click any preset to upsert or add a custom section."}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openCustomCreator}
            >
              <Plus className="h-3.5 w-3.5" />
              Custom Section
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {SECTION_PRESETS.map((preset) => {
              const exists = existingKeys.has(preset.sectionKey);
              return (
                <button
                  key={preset.sectionKey}
                  type="button"
                  onClick={() => openPresetUpsert(preset)}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-accent/50 hover:bg-secondary/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {preset.label}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {preset.description}
                    </p>
                  </div>
                  {exists ? (
                    <Badge variant="success" className="shrink-0 gap-1">
                      <Check className="h-3 w-3" />
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="accent" className="shrink-0 gap-1">
                      <Plus className="h-3 w-3" />
                      Create
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {orderedSections.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No CMS sections have been created yet. Use a preset above or
              create a custom section.
            </p>
            <Button variant="accent" onClick={openCustomCreator}>
              <Plus className="h-4 w-4" />
              Create First Section
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {orderedSections.map((sec) => (
            <SectionEditor key={sec.id || sec.sectionKey} section={sec} />
          ))}
        </div>
      )}

      <UpsertSectionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialKey={dialogInitialKey}
        initialContent={dialogInitialContent}
        existingSections={sectionList}
      />
    </div>
  );
}
