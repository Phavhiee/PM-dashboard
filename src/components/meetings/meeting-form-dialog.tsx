// src/components/meetings/meeting-form-dialog.tsx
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

const meetingSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().optional().or(z.literal('')),
  scheduled_date: z.string().min(1, 'Date required'),
  scheduled_time: z.string().min(1, 'Time required'),
  duration_minutes: z.string(),
  location: z.string().optional().or(z.literal('')),
  meeting_url: z.string().optional().or(z.literal('')),
  agenda: z.string().optional().or(z.literal('')),
  status: z.enum(['scheduled','in_progress','completed','cancelled']),
  product_id: z.string().optional().or(z.literal('')),
  project_id: z.string().optional().or(z.literal('')),
})
type MeetingFormValues = z.infer<typeof meetingSchema>

export function MeetingFormDialog({ open, onOpenChange, products, projects, currentUserId, meeting, onCreated }: any) {
  const router = useRouter(); const isEdit = !!meeting
  const existingDate = meeting?.scheduled_at ? new Date(meeting.scheduled_at) : null
  const defaults = {
    title: meeting?.title ?? '', description: meeting?.description ?? '',
    scheduled_date: existingDate ? existingDate.toISOString().split('T')[0] : '',
    scheduled_time: existingDate ? existingDate.toTimeString().slice(0,5) : '09:00',
    duration_minutes: String(meeting?.duration_minutes ?? 60),
    location: meeting?.location ?? '', meeting_url: meeting?.meeting_url ?? '',
    agenda: meeting?.agenda ?? '', status: (meeting?.status as MeetingFormValues['status']) ?? 'scheduled',
    product_id: meeting?.product_id ?? '', project_id: meeting?.project_id ?? '',
  }
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<MeetingFormValues>({ resolver: zodResolver(meetingSchema), defaultValues: defaults })
  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const status = watch('status'); const productId = watch('product_id'); const projectId = watch('project_id')

  const onSubmit = async (values: MeetingFormValues) => {
    const scheduledAt = new Date(`${values.scheduled_date}T${values.scheduled_time}`).toISOString()
    const payload = {
      title: values.title, description: values.description || null, scheduled_at: scheduledAt,
      duration_minutes: parseInt(values.duration_minutes), location: values.location || null,
      meeting_url: values.meeting_url || null, agenda: values.agenda || null, status: values.status,
      product_id: values.product_id || null, project_id: values.project_id || null,
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('meetings')
    if (isEdit && meeting) {
      const { error } = await table.update(payload).eq('id', meeting.id)
      if (error) { toast.error(error.message); return }
      toast.success('Meeting updated')
    } else {
      const { data, error } = await table.insert({ ...payload, facilitator_id: currentUserId }).select('id').single()
      if (error) { toast.error(error.message); return }
      toast.success('Meeting scheduled'); if (data?.id && onCreated) onCreated(data.id)
    }
    onOpenChange(false); router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Meeting' : 'Schedule Meeting'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5"><Label>Title *</Label><Input {...register('title')} placeholder="Sprint Planning" />{errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}</div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea rows={2} {...register('description')} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Date *</Label><Input type="date" {...register('scheduled_date')} />{errors.scheduled_date && <p className="text-xs text-red-500">{errors.scheduled_date.message}</p>}</div>
            <div className="space-y-1.5"><Label>Time *</Label><Input type="time" {...register('scheduled_time')} /></div>
            <div className="space-y-1.5"><Label>Duration (min)</Label><Input type="number" min="15" step="15" {...register('duration_minutes')} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Location</Label><Input {...register('location')} placeholder="Conference Room A" /></div>
            <div className="space-y-1.5"><Label>Meeting URL</Label><Input {...register('meeting_url')} placeholder="https://zoom.us/…" /></div>
          </div>
          <div className="space-y-1.5"><Label>Agenda</Label><Textarea rows={3} {...register('agenda')} placeholder="1. Review last sprint&#10;2. Plan next sprint" /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as MeetingFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="scheduled">Scheduled</SelectItem><SelectItem value="in_progress">In Progress</SelectItem><SelectItem value="completed">Completed</SelectItem><SelectItem value="cancelled">Cancelled</SelectItem></SelectContent>
              </Select>
            </div>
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
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Schedule'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
