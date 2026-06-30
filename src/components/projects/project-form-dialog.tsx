// src/components/projects/project-form-dialog.tsx
// Create or edit a project. Validates with Zod then mutates via Supabase client.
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
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

const projectSchema = z.object({
  name:        z.string().min(1, 'Name is required').max(150),
  description: z.string().max(2000).optional().or(z.literal('')),
  product_id:  z.string().optional().or(z.literal('')),
  status:      z.enum(['planning','active','at_risk','delayed','completed','cancelled']),
  priority:    z.enum(['low','medium','high','critical']),
  start_date:  z.string().optional().or(z.literal('')),
  end_date:    z.string().optional().or(z.literal('')),
  budget:      z.string().optional().or(z.literal('')),
  goals:       z.string().max(3000).optional().or(z.literal('')),
})

type ProjectFormValues = z.infer<typeof projectSchema>

interface Product { id: string; name: string }

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  products: Product[]
  defaultProductId?: string
  project?: {
    id: string; name: string; description: string | null; product_id: string | null
    status: string; priority: string; start_date: string | null; end_date: string | null
    budget: number | null; goals: string | null
  }
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  products,
  defaultProductId,
  project,
}: ProjectFormDialogProps) {
  const router = useRouter()
  const supabase = createClient()
  const isEdit = !!project

  const {
    register, handleSubmit, setValue, watch, reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name:        project?.name ?? '',
      description: project?.description ?? '',
      product_id:  project?.product_id ?? defaultProductId ?? '',
      status:      (project?.status as ProjectFormValues['status']) ?? 'planning',
      priority:    (project?.priority as ProjectFormValues['priority']) ?? 'medium',
      start_date:  project?.start_date ?? '',
      end_date:    project?.end_date ?? '',
      budget:      project?.budget ? String(project.budget) : '',
      goals:       project?.goals ?? '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        name:        project?.name ?? '',
        description: project?.description ?? '',
        product_id:  project?.product_id ?? defaultProductId ?? '',
        status:      (project?.status as ProjectFormValues['status']) ?? 'planning',
        priority:    (project?.priority as ProjectFormValues['priority']) ?? 'medium',
        start_date:  project?.start_date ?? '',
        end_date:    project?.end_date ?? '',
        budget:      project?.budget ? String(project.budget) : '',
        goals:       project?.goals ?? '',
      })
    }
  }, [open, project, defaultProductId, reset])

  const onSubmit = async (values: ProjectFormValues) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('Not authenticated'); return }

    const payload = {
      name:        values.name,
      description: values.description || null,
      product_id:  values.product_id || null,
      status:      values.status,
      priority:    values.priority,
      start_date:  values.start_date || null,
      end_date:    values.end_date || null,
      budget:      values.budget ? parseFloat(values.budget) : null,
      goals:       values.goals || null,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('projects')
    if (isEdit && project) {
      const { error } = await table.update(payload).eq('id', project.id)
      if (error) { toast.error(error.message); return }
      toast.success('Project updated')
    } else {
      const { data, error } = await table
        .insert({ ...payload, owner_id: user.id })
        .select('id')
        .single()
      if (error) { toast.error(error.message); return }
      toast.success('Project created')
      if (data?.id) router.push(`/projects/${data.id}`)
    }

    onOpenChange(false)
    router.refresh()
  }

  const status   = watch('status')
  const priority = watch('priority')
  const productId = watch('product_id')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Project' : 'New Project'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Project name <span className="text-red-500">*</span></Label>
            <Input id="name" placeholder="e.g. Q3 Platform Relaunch" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} placeholder="What is this project about?" {...register('description')} />
          </div>

          {/* Product link */}
          <div className="space-y-1.5">
            <Label>Linked Product</Label>
            <Select value={productId} onValueChange={(v) => setValue('product_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a product (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">— None —</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status + Priority */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Status <span className="text-red-500">*</span></Label>
              <Select value={status} onValueChange={(v) => setValue('status', v as ProjectFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="at_risk">At Risk</SelectItem>
                  <SelectItem value="delayed">Delayed</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority <span className="text-red-500">*</span></Label>
              <Select value={priority} onValueChange={(v) => setValue('priority', v as ProjectFormValues['priority'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Dates + Budget */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="start_date">Start Date</Label>
              <Input id="start_date" type="date" {...register('start_date')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end_date">End Date</Label>
              <Input id="end_date" type="date" {...register('end_date')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="budget">Budget ($)</Label>
              <Input id="budget" type="number" min="0" step="0.01" placeholder="0.00" {...register('budget')} />
            </div>
          </div>

          {/* Goals */}
          <div className="space-y-1.5">
            <Label htmlFor="goals">Goals & Success Criteria</Label>
            <Textarea id="goals" rows={3} placeholder="What does success look like for this project?" {...register('goals')} />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
