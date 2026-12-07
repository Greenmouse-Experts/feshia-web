import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useCmsEvents, useCreateCmsEvent, useToggleEventPublish } from '@/api/cmsApi'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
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

function CmsEventsPage() {
  const { data: events, isLoading } = useCmsEvents()
  const createMutation = useCreateCmsEvent()
  const toggleMutation = useToggleEventPublish()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [eventDate, setEventDate] = useState('2027-02-10T14:00')
  const [locationOrLink, setLocationOrLink] = useState('')
  const [description, setDescription] = useState('')
  const [isVirtual, setIsVirtual] = useState(true)

  if (isLoading) return <PageLoader label="Loading events..." />

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    await createMutation.mutateAsync({
      title,
      description,
      eventDate: new Date(eventDate).toISOString(),
      locationOrLink,
      isVirtual,
      isPublished: true,
    })
    toast.success('Event created and published!')
    setTitle('')
    setDescription('')
    setLocationOrLink('')
    setOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events Management"
        description="Create, publish, and manage admission fairs, webinars, and pre-departure briefings."
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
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
                  <StatusBadge status={evt.isPublished ? 'ACTIVE' : 'DRAFT'} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleMutation.mutate(evt.id)}
                  >
                    {evt.isPublished ? 'Unpublish' : 'Publish'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Educational Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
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
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={createMutation.isPending}>
                Save & Publish
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
