// src/components/projects/milestone-form-dialog.tsx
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

const milestoneSchema = z.object({
  name:        z.string().min(1, 'Name is required').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  due_date:    z.string().min(1, 'Due date is required'),
  status:      z.enum(['pending','in_progress','completed','missed']),
})

type MilestoneFormValues = z.infer<typeof milestoneSchema>

interface MilestoneFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projectId: string
  milestone?: { id: string; name: string; description: string | null; due_date: string; status: string }
}

export function MilestoneFormDialog({ open, onOpenChange, projectId, milestone }: MilestoneFormDialogProps) {
  const router = useRouter()
  const supabase = createClient()
  const isEdit = !!milestone

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<MilestoneFormValues>({
      resolver: zodResolver(milestoneSchema),
      defaultValues: {
        name:        milestone?.name ?? '',
        description: milestone?.description ?? '',
        due_date:    milestone?.due_date ?? '',
        status:      (milestone?.status as MilestoneFormValues['status']) ?? 'pending',
      },
    })

  useEffect(() => {
    if (open) reset({
      name:        milestone?.name ?? '',
      description: milestone?.description ?? '',
      due_date:    milestone?.due_date ?? '',
      status:      (milestone?.status as MilestoneFormValues['status']) ?? 'pending',
    })
  }, [open, milestone, reset])

  const status = watch('status')

  const onSubmit = async (values: MilestoneFormValues) => {
    const payload = {
      name:        values.name,
      description: values.description || null,
      due_date:    values.due_date,
      status:      values.status,
      project_id:  projectId,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('project_milestones')
    if (isEdit && milestone) {
      const { error } = await table.update(payload).eq('id', milestone.id)
      if (error) { toast.error(error.message); return }
      toast.success('Milestone updated')
    } else {
      const { error } = await table.insert(payload)
      if (error) { toast.error(error.message); return }
      toast.success('Milestone added')
    }

    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Milestone' : 'Add Milestone'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="m-name">Name <span className="text-red-500">*</span></Label>
            <Input id="m-name" placeholder="e.g. MVP Launch" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-desc">Description</Label>
            <Textarea id="m-desc" rows={2} {...register('description')} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="m-due">Due Date <span className="text-red-500">*</span></Label>
              <Input id="m-due" type="date" {...register('due_date')} />
              {errors.due_date && <p className="text-xs text-red-500">{errors.due_date.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setValue('status', v as MilestoneFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="missed">Missed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save' : 'Add Milestone'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
