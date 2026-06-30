// src/components/tasks/task-form-dialog.tsx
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

const taskSchema = z.object({
  title:           z.string().min(1, 'Title is required').max(300),
  description:     z.string().max(5000).optional().or(z.literal('')),
  type:            z.enum(['task', 'story', 'bug', 'epic']),
  status:          z.enum(['todo', 'in_progress', 'in_review', 'done', 'cancelled']),
  priority:        z.enum(['low', 'medium', 'high', 'critical']),
  project_id:      z.string().optional().or(z.literal('')),
  product_id:      z.string().optional().or(z.literal('')),
  assignee_id:     z.string().optional().or(z.literal('')),
  due_date:        z.string().optional().or(z.literal('')),
  story_points:    z.string().optional().or(z.literal('')),
  sprint:          z.string().max(100).optional().or(z.literal('')),
  labels:          z.string().max(500).optional().or(z.literal('')),
  estimated_hours: z.string().optional().or(z.literal('')),
})

type TaskFormValues = z.infer<typeof taskSchema>

interface Project  { id: string; name: string }
interface Product  { id: string; name: string }
interface Profile  { id: string; full_name: string | null }

interface TaskFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  projects: Project[]
  products: Product[]
  profiles: Profile[]
  currentUserId: string
  defaultProjectId?: string
  task?: {
    id: string; title: string; description: string | null; type: string; status: string
    priority: string; project_id: string | null; product_id: string | null
    assignee_id: string | null; due_date: string | null; story_points: number | null
    sprint: string | null; labels: string[]; estimated_hours: number | null
  }
  onCreated?: (taskId: string) => void
}

export function TaskFormDialog({
  open, onOpenChange, projects, products, profiles, currentUserId,
  defaultProjectId, task, onCreated,
}: TaskFormDialogProps) {
  const router = useRouter()
  const isEdit = !!task

  const defaults = {
    title:           task?.title ?? '',
    description:     task?.description ?? '',
    type:            (task?.type as TaskFormValues['type']) ?? 'task',
    status:          (task?.status as TaskFormValues['status']) ?? 'todo',
    priority:        (task?.priority as TaskFormValues['priority']) ?? 'medium',
    project_id:      task?.project_id ?? defaultProjectId ?? '',
    product_id:      task?.product_id ?? '',
    assignee_id:     task?.assignee_id ?? '',
    due_date:        task?.due_date ?? '',
    story_points:    task?.story_points != null ? String(task.story_points) : '',
    sprint:          task?.sprint ?? '',
    labels:          task?.labels?.join(', ') ?? '',
    estimated_hours: task?.estimated_hours != null ? String(task.estimated_hours) : '',
  }

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<TaskFormValues>({ resolver: zodResolver(taskSchema), defaultValues: defaults })

  useEffect(() => { if (open) reset(defaults) }, [open])  // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (values: TaskFormValues) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('Not authenticated'); return }

    const payload = {
      title:           values.title,
      description:     values.description || null,
      type:            values.type,
      status:          values.status,
      priority:        values.priority,
      project_id:      values.project_id || null,
      product_id:      values.product_id || null,
      assignee_id:     values.assignee_id || null,
      due_date:        values.due_date || null,
      story_points:    values.story_points ? parseInt(values.story_points) : null,
      sprint:          values.sprint || null,
      labels:          values.labels ? values.labels.split(',').map(s => s.trim()).filter(Boolean) : [],
      estimated_hours: values.estimated_hours ? parseFloat(values.estimated_hours) : null,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('tasks')
    if (isEdit && task) {
      const { error } = await table.update(payload).eq('id', task.id)
      if (error) { toast.error(error.message); return }
      toast.success('Task updated')
    } else {
      const { data, error } = await table
        .insert({ ...payload, reporter_id: user.id })
        .select('id').single()
      if (error) { toast.error(error.message); return }
      toast.success('Task created')
      if (data?.id && onCreated) onCreated(data.id)
    }

    onOpenChange(false)
    router.refresh()
  }

  const type = watch('type'); const status = watch('status')
  const priority = watch('priority'); const projectId = watch('project_id')
  const productId = watch('product_id'); const assigneeId = watch('assignee_id')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Task' : 'New Task'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="t-title">Title <span className="text-red-500">*</span></Label>
            <Input id="t-title" placeholder="What needs to be done?" {...register('title')} />
            {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="t-desc">Description</Label>
            <Textarea id="t-desc" rows={4} placeholder="Add more detail…" {...register('description')} />
          </div>

          {/* Type + Status + Priority */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={v => setValue('type', v as TaskFormValues['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="task">📋 Task</SelectItem>
                  <SelectItem value="story">📖 Story</SelectItem>
                  <SelectItem value="bug">🐛 Bug</SelectItem>
                  <SelectItem value="epic">⚡ Epic</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as TaskFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="in_review">In Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={v => setValue('priority', v as TaskFormValues['priority'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">🟢 Low</SelectItem>
                  <SelectItem value="medium">🟡 Medium</SelectItem>
                  <SelectItem value="high">🟠 High</SelectItem>
                  <SelectItem value="critical">🔴 Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Project + Product */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={v => setValue('project_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">— None —</SelectItem>
                  {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Product</Label>
              <Select value={productId} onValueChange={v => setValue('product_id', v)}>
                <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">— None —</SelectItem>
                  {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Assignee + Due date */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Select value={assigneeId} onValueChange={v => setValue('assignee_id', v)}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Unassigned</SelectItem>
                  {profiles.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name ?? p.id.slice(0, 8)}
                      {p.id === currentUserId ? ' (me)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-due">Due Date</Label>
              <Input id="t-due" type="date" {...register('due_date')} />
            </div>
          </div>

          {/* Story points + Sprint + Estimated hours */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-sp">Story Points</Label>
              <Input id="t-sp" type="number" min="0" max="100" placeholder="0" {...register('story_points')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-sprint">Sprint</Label>
              <Input id="t-sprint" placeholder="Sprint 1" {...register('sprint')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-est">Est. Hours</Label>
              <Input id="t-est" type="number" min="0" step="0.5" placeholder="0" {...register('estimated_hours')} />
            </div>
          </div>

          {/* Labels */}
          <div className="space-y-1.5">
            <Label htmlFor="t-labels">Labels</Label>
            <Input id="t-labels" placeholder="frontend, api, bug-fix (comma-separated)" {...register('labels')} />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
