// src/components/docs/document-form-dialog.tsx
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const docSchema = z.object({
  title:      z.string().min(1).max(300),
  type:       z.enum(['prd','brd','sop','meeting_notes','technical','other']),
  status:     z.enum(['draft','review','approved','archived']),
  content:    z.string().optional().or(z.literal('')),
  product_id: z.string().optional().or(z.literal('')),
  project_id: z.string().optional().or(z.literal('')),
  tags:       z.string().optional().or(z.literal('')),
})
type DocFormValues = z.infer<typeof docSchema>

interface Props {
  open: boolean; onOpenChange: (v: boolean) => void
  products: any[]; projects: any[]; currentUserId: string
  doc?: { id: string; title: string; type: string; status: string; content: string | null; product_id: string | null; project_id: string | null; tags: string[] }
  onCreated?: (id: string) => void
}

export function DocumentFormDialog({ open, onOpenChange, products, projects, currentUserId, doc, onCreated }: Props) {
  const router = useRouter(); const isEdit = !!doc
  const defaults = {
    title: doc?.title ?? '', type: (doc?.type as DocFormValues['type']) ?? 'prd',
    status: (doc?.status as DocFormValues['status']) ?? 'draft',
    content: doc?.content ?? '', product_id: doc?.product_id ?? '',
    project_id: doc?.project_id ?? '', tags: doc?.tags?.join(', ') ?? '',
  }
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<DocFormValues>({ resolver: zodResolver(docSchema), defaultValues: defaults })
  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const type = watch('type'); const status = watch('status')
  const productId = watch('product_id'); const projectId = watch('project_id')

  const onSubmit = async (values: DocFormValues) => {
    const payload = {
      title: values.title, type: values.type, status: values.status,
      content: values.content || null, product_id: values.product_id || null,
      project_id: values.project_id || null,
      tags: values.tags ? values.tags.split(',').map(t=>t.trim()).filter(Boolean) : [],
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('documents')
    if (isEdit && doc) {
      // Save new version
      const newVersion = (doc as any).current_version + 1 || 2
      const { error } = await table.update({ ...payload, current_version: newVersion }).eq('id', doc.id)
      if (error) { toast.error(error.message); return }
      // Save version history
      if (values.content) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from as any)('document_versions').insert({
          document_id: doc.id, version_number: newVersion, content: values.content, author_id: currentUserId,
        })
      }
      toast.success('Document updated')
    } else {
      const { data, error } = await table.insert({ ...payload, author_id: currentUserId, current_version: 1 }).select('id').single()
      if (error) { toast.error(error.message); return }
      if (values.content && data?.id) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from as any)('document_versions').insert({ document_id: data.id, version_number: 1, content: values.content, author_id: currentUserId })
      }
      toast.success('Document created'); if (data?.id && onCreated) onCreated(data.id)
    }
    onOpenChange(false); router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Document' : 'New Document'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5"><Label>Title *</Label><Input {...register('title')} placeholder="Document title" />{errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Type</Label>
              <Select value={type} onValueChange={v => setValue('type', v as DocFormValues['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="prd">PRD</SelectItem><SelectItem value="brd">BRD</SelectItem>
                  <SelectItem value="sop">SOP</SelectItem><SelectItem value="meeting_notes">Meeting Notes</SelectItem>
                  <SelectItem value="technical">Technical</SelectItem><SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as DocFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem><SelectItem value="review">In Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem><SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Tags</Label><Input {...register('tags')} placeholder="api, v2 (comma-sep)" /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Product</Label>
              <Select value={productId} onValueChange={v => setValue('product_id', v)}>
                <SelectTrigger><SelectValue placeholder="— None —" /></SelectTrigger>
                <SelectContent><SelectItem value="">— None —</SelectItem>{products.map((p:any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Project</Label>
              <Select value={projectId} onValueChange={v => setValue('project_id', v)}>
                <SelectTrigger><SelectValue placeholder="— None —" /></SelectTrigger>
                <SelectContent><SelectItem value="">— None —</SelectItem>{projects.map((p:any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Content (Markdown)</Label>
            <Textarea {...register('content')} rows={14} placeholder="# Document Title&#10;&#10;Write your content in Markdown…" className="font-mono text-sm" />
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Create'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
