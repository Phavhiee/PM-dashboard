// src/components/resources/resource-form-dialog.tsx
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

const allocSchema = z.object({
  user_id: z.string().min(1, 'Select a person'),
  project_id: z.string().min(1, 'Select a project'),
  allocated_hours_per_week: z.string().min(1),
  start_date: z.string().min(1),
  end_date: z.string().optional().or(z.literal('')),
  role: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
})
type AllocFormValues = z.infer<typeof allocSchema>

export function ResourceFormDialog({ open, onOpenChange, profiles, projects, allocation }: any) {
  const router = useRouter(); const isEdit = !!allocation
  const defaults = {
    user_id: allocation?.user_id ?? '', project_id: allocation?.project_id ?? '',
    allocated_hours_per_week: String(allocation?.allocated_hours_per_week ?? 10),
    start_date: allocation?.start_date ?? new Date().toISOString().split('T')[0],
    end_date: allocation?.end_date ?? '', role: allocation?.role ?? '', notes: allocation?.notes ?? '',
  }
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<AllocFormValues>({ resolver: zodResolver(allocSchema), defaultValues: defaults })
  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const userId = watch('user_id'); const projectId = watch('project_id')

  const onSubmit = async (values: AllocFormValues) => {
    const payload = {
      user_id: values.user_id, project_id: values.project_id,
      allocated_hours_per_week: parseFloat(values.allocated_hours_per_week),
      start_date: values.start_date, end_date: values.end_date || null,
      role: values.role || null, notes: values.notes || null,
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('resource_allocations')
    if (isEdit && allocation) {
      const { error } = await table.update(payload).eq('id', allocation.id)
      if (error) { toast.error(error.message); return }
      toast.success('Allocation updated')
    } else {
      const { error } = await table.insert(payload)
      if (error) { toast.error(error.message); return }
      toast.success('Resource allocated')
    }
    onOpenChange(false); router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Allocation' : 'Allocate Resource'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5"><Label>Team Member *</Label>
            <Select value={userId} onValueChange={v => setValue('user_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select person" /></SelectTrigger>
              <SelectContent>{profiles.map((p:any) => <SelectItem key={p.id} value={p.id}>{p.full_name ?? p.id.slice(0,8)}</SelectItem>)}</SelectContent>
            </Select>
            {errors.user_id && <p className="text-xs text-red-500">{errors.user_id.message}</p>}
          </div>
          <div className="space-y-1.5"><Label>Project *</Label>
            <Select value={projectId} onValueChange={v => setValue('project_id', v)}>
              <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
              <SelectContent>{projects.map((p:any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            {errors.project_id && <p className="text-xs text-red-500">{errors.project_id.message}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Hours/Week *</Label><Input type="number" min="1" max="60" {...register('allocated_hours_per_week')} /></div>
            <div className="space-y-1.5"><Label>Role</Label><Input {...register('role')} placeholder="Developer" /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Start Date *</Label><Input type="date" {...register('start_date')} /></div>
            <div className="space-y-1.5"><Label>End Date</Label><Input type="date" {...register('end_date')} /></div>
          </div>
          <div className="space-y-1.5"><Label>Notes</Label><Textarea rows={2} {...register('notes')} /></div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Allocate'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
