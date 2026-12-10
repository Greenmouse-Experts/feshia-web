import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCmsEvents,
  useCreateCmsEvent,
  useDeleteCmsEvent,
  useToggleEventPublish,
  useUpdateCmsEvent,
} from '@/api/cmsApi'
import { extract_message } from '@/api/client'
import type { EventItem } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { ErrorState } from '@/components/layout/ErrorState'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FormField } from '@/components/forms/FormField'
import {
  ImageGalleryUploadField,
  ImageUploadField,
} from '@/components/forms/ImageUploadField'
import { RichTextEditor } from '@/components/forms/RichTextEditor'
import { isRichTextEmpty, sanitizeRichTextHtml } from '@/lib/richText'
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/cms/events')({
  component: CmsEventsPage,
})

function CmsEventsPage() {
  const { data: events, isLoading, isError, error, refetch } = useCmsEvents()
  const createMutation = useCreateCmsEvent()
  const updateMutation = useUpdateCmsEvent()
  const deleteMutation = useDeleteCmsEvent()
  const toggleMutation = useToggleEventPublish()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<EventItem | null>(null)
  const [title, setTitle] = useState('')
  const [eventDate, setEventDate] = useState('2027-02-10T14:00')
  const [locationOrLink, setLocationOrLink] = useState('')
  const [description, setDescription] = useState('')
  const [isVirtual, setIsVirtual] = useState(true)
  const [imageUrl, setImageUrl] = useState('')
  const [images, setImages] = useState<string[]>([])

  const isSaving = createMutation.isPending || updateMutation.isPending

  if (isLoading) return <PageLoader label="Loading events..." />
  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Events Management"
          description="Create, publish, edit, and manage admission fairs, webinars, and pre-departure briefings."
        />
        <ErrorState
          title="Failed to load events"
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    )
  }

  const openCreate = () => {
    setEditing(null)
    setTitle('')
    setEventDate('2027-02-10T14:00')
    setLocationOrLink('')
    setDescription('')
    setIsVirtual(true)
    setImageUrl('')
    setImages([])
    setOpen(true)
  }

  const openEdit = (evt: EventItem) => {
    setEditing(evt)
    setTitle(evt.title)
    setEventDate(evt.eventDate ? new Date(evt.eventDate).toISOString().slice(0, 16) : '2027-02-10T14:00')
    setLocationOrLink(evt.locationOrLink)
    setDescription(evt.description)
    setIsVirtual(Boolean(evt.isVirtual))
    setImageUrl(evt.imageUrl ?? '')
    setImages(
      Array.from(
        new Set((evt.images ?? []).map((url) => url.trim()).filter(Boolean)),
      ),
    )
    setOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    if (isRichTextEmpty(description)) {
      toast.error('Event description is required')
      return
    }
    const cleanDescription = sanitizeRichTextHtml(description)
    const trimmedImageUrl = imageUrl.trim()
    const cleanImages = Array.from(
      new Set(images.map((url) => url.trim()).filter(Boolean)),
    )
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          eventId: editing.id,
          title,
          description: cleanDescription,
          eventDate: new Date(eventDate).toISOString(),
          locationOrLink,
          isVirtual,
          imageUrl: trimmedImageUrl || undefined,
          images: cleanImages,
        })
        toast.success('Event updated!')
      } else {
        await createMutation.mutateAsync({
          title,
          description: cleanDescription,
          eventDate: new Date(eventDate).toISOString(),
          locationOrLink,
          isVirtual,
          isPublished: true,
          imageUrl: trimmedImageUrl || undefined,
          images: cleanImages.length > 0 ? cleanImages : undefined,
        })
        toast.success('Event created and published!')
      }
      setEditing(null)
      setTitle('')
      setDescription('')
      setLocationOrLink('')
      setImageUrl('')
      setImages([])
      setOpen(false)
    } catch (err) {
      toast.error(extract_message(err, 'Failed to save event'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events Management"
        description="Create, publish, edit, and manage admission fairs, webinars, and pre-departure briefings."
        actions={
          <Button variant="accent" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Location / Link</TableHead>
              <TableHead>Format</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(events ?? []).map((evt) => (
              <TableRow key={evt.id}>
                <TableCell className="font-medium">{evt.title}</TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(evt.eventDate)}
                </TableCell>
                <TableCell className="text-xs max-w-xs truncate">{evt.locationOrLink}</TableCell>
                <TableCell>
                  <Badge variant={evt.isVirtual ? 'info' : 'secondary'}>
                    {evt.isVirtual ? 'Virtual' : 'In-Person'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <StatusBadge status={evt.isPublished ? 'ACTIVE' : 'DRAFT'} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={toggleMutation.isPending}
                      onClick={async () => {
                        try {
                          await toggleMutation.mutateAsync({
                            eventId: evt.id,
                            isPublished: !evt.isPublished,
                          })
                          toast.success(evt.isPublished ? 'Event unpublished' : 'Event published')
                        } catch (err) {
                          toast.error(extract_message(err, 'Failed to toggle publish'))
                        }
                      }}
                    >
                      {evt.isPublished ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openEdit(evt)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={deleteMutation.isPending}
                      onClick={async () => {
                        try {
                          await deleteMutation.mutateAsync(evt.id)
                          toast.success('Event deleted')
                        } catch (err) {
                          toast.error(extract_message(err, 'Delete failed'))
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Event' : 'Create Educational Event'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField label="Event Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </FormField>
            <FormField label="Date & Time" required>
              <Input type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
            </FormField>
            <FormField label="Location or Webinar URL" required>
              <Input value={locationOrLink} onChange={(e) => setLocationOrLink(e.target.value)} required />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isVirtual} onCheckedChange={(c) => setIsVirtual(c === true)} />
              Virtual / Online Event
            </label>
            <FormField label="Description" htmlFor="cms-event-description" required>
              <RichTextEditor
                key={`event-description-${editing?.id ?? 'new'}`}
                id="cms-event-description"
                value={description}
                onChange={setDescription}
                disabled={isSaving}
                placeholder="Describe the event agenda, speakers, and registration details..."
                minHeightClassName="min-h-[150px]"
              />
            </FormField>
            <FormField
              label="Featured Image"
              htmlFor="cms-event-cover-image"
              hint="Optional. Upload a banner image or paste an image URL."
            >
              <ImageUploadField
                key={`cover-${editing?.id ?? 'new'}`}
                id="cms-event-cover-image"
                folder="events"
                value={imageUrl}
                onChange={setImageUrl}
                disabled={isSaving}
                previewAlt="Event featured image"
                placeholder="Drag and drop event banner, or click to upload"
              />
            </FormField>
            <FormField
              label="Event Gallery Images"
              htmlFor="cms-event-gallery-images"
              hint="Optional. Upload multiple images, reorder them, or paste image URLs."
            >
              <ImageGalleryUploadField
                key={`gallery-${editing?.id ?? 'new'}`}
                id="cms-event-gallery-images"
                folder="events"
                value={images}
                onChange={setImages}
                disabled={isSaving}
                previewAlt="Event gallery image"
                placeholder="Drag and drop gallery images, or click to upload"
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={isSaving}
              >
                {editing ? 'Save Changes' : 'Save & Publish'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
