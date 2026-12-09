import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { ImageOff, Pencil, Plus, Trash2, X } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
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
import { formatDateTime } from '@/lib/utils'

export const Route = createFileRoute('/cms/events')({
  component: CmsEventsPage,
})

function parseImageUrls(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/\r?\n/)
        .map((url) => url.trim())
        .filter(Boolean),
    ),
  )
}

function ImagePreviewThumb({
  url,
  alt,
  onRemove,
}: {
  url: string
  alt: string
  onRemove?: () => void
}) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="group relative aspect-video overflow-hidden rounded-md border border-border bg-muted">
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-1 text-center text-[10px] text-muted-foreground">
          <ImageOff className="h-3.5 w-3.5" />
          <span className="w-full truncate px-1">Preview unavailable</span>
        </div>
      ) : (
        <img
          src={url}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${alt}`}
          className="absolute top-1 right-1 rounded-full bg-slate-950/75 p-0.5 text-white opacity-90 transition-opacity hover:bg-slate-950 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  )
}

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
  const [imagesText, setImagesText] = useState('')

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
    setImagesText('')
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
    setImagesText((evt.images ?? []).filter(Boolean).join('\n'))
    setOpen(true)
  }

  const parsedImages = parseImageUrls(imagesText)

  const handleRemoveGalleryImage = (targetUrl: string) => {
    setImagesText(parsedImages.filter((url) => url !== targetUrl).join('\n'))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const trimmedImageUrl = imageUrl.trim()
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          eventId: editing.id,
          title,
          description,
          eventDate: new Date(eventDate).toISOString(),
          locationOrLink,
          isVirtual,
          imageUrl: trimmedImageUrl || undefined,
          images: parsedImages,
        })
        toast.success('Event updated!')
      } else {
        await createMutation.mutateAsync({
          title,
          description,
          eventDate: new Date(eventDate).toISOString(),
          locationOrLink,
          isVirtual,
          isPublished: true,
          imageUrl: trimmedImageUrl || undefined,
          images: parsedImages.length > 0 ? parsedImages : undefined,
        })
        toast.success('Event created and published!')
      }
      setEditing(null)
      setTitle('')
      setDescription('')
      setLocationOrLink('')
      setImageUrl('')
      setImagesText('')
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
        <DialogContent className="max-w-xl">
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
            <FormField label="Description" required>
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
            </FormField>
            <FormField
              label="Cover Image URL"
              htmlFor="cms-event-cover-image"
              hint="Optional. Paste a direct image URL for the event banner."
            >
              <Input
                id="cms-event-cover-image"
                type="text"
                inputMode="url"
                placeholder="https://example.com/event-banner.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
              {imageUrl.trim() && (
                <div className="mt-2 max-w-[180px]">
                  <ImagePreviewThumb
                    key={imageUrl.trim()}
                    url={imageUrl.trim()}
                    alt="Event cover preview"
                    onRemove={() => setImageUrl('')}
                  />
                </div>
              )}
            </FormField>
            <FormField
              label="Gallery Image URLs"
              htmlFor="cms-event-gallery-images"
              hint="Optional. Enter one image URL per line."
            >
              <Textarea
                id="cms-event-gallery-images"
                rows={3}
                placeholder={'https://example.com/event-1.jpg\nhttps://example.com/event-2.jpg'}
                value={imagesText}
                onChange={(e) => setImagesText(e.target.value)}
              />
              {parsedImages.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {parsedImages.map((url, idx) => (
                    <ImagePreviewThumb
                      key={url}
                      url={url}
                      alt={`Event gallery image ${idx + 1}`}
                      onRemove={() => handleRemoveGalleryImage(url)}
                    />
                  ))}
                </div>
              )}
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="accent"
                disabled={createMutation.isPending || updateMutation.isPending}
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
