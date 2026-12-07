import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useCmsFaqs, useCreateCmsFaq, useToggleFaqPublish } from '@/api/cmsApi'
import type { FaqItem } from '@/api/types'
import { PageHeader } from '@/components/layout/PageHeader'
import { PageLoader } from '@/components/layout/PageLoader'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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

export const Route = createFileRoute('/cms/faqs')({
  component: CmsFaqsPage,
})

function CmsFaqsPage() {
  const { data: faqs, isLoading } = useCmsFaqs()
  const createMutation = useCreateCmsFaq()
  const toggleMutation = useToggleFaqPublish()
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [category, setCategory] = useState<FaqItem['category']>('Admissions')

  if (isLoading) return <PageLoader label="Loading FAQs..." />

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim() || !answer.trim()) return
    await createMutation.mutateAsync({
      question,
      answer,
      category,
      isPublished: true,
    })
    toast.success('FAQ added!')
    setQuestion('')
    setAnswer('')
    setOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="FAQs Management"
        description="Manage categorized frequently asked questions displayed on the public FAQ page."
        actions={
          <Button variant="accent" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add FAQ
          </Button>
        }
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Question</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(faqs ?? []).map((faq) => (
              <TableRow key={faq.id}>
                <TableCell className="font-mono text-xs">{faq.sortOrder}</TableCell>
                <TableCell className="font-medium max-w-md">{faq.question}</TableCell>
                <TableCell className="text-sm">{faq.category}</TableCell>
                <TableCell>
                  <StatusBadge status={faq.isPublished ? 'ACTIVE' : 'DRAFT'} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleMutation.mutate(faq.id)}
                  >
                    {faq.isPublished ? 'Unpublish' : 'Publish'}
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
            <DialogTitle>Add FAQ Item</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Category" required>
              <Select value={category} onValueChange={(v) => setCategory(v as FaqItem['category'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Admissions">Admissions</SelectItem>
                  <SelectItem value="Visas">Visas</SelectItem>
                  <SelectItem value="Scholarships">Scholarships</SelectItem>
                  <SelectItem value="FESHIA Platform">FESHIA Platform</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Question" required>
              <Input value={question} onChange={(e) => setQuestion(e.target.value)} required />
            </FormField>
            <FormField label="Answer" required>
              <Textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} required />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={createMutation.isPending}>
                Save FAQ
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
