// src/components/releases/release-form-dialog.tsx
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

const releaseSchema = z.object({
  name: z.string().min(1).max(200),
  version: z.string().min(1).max(50),
  status: z.enum(['planning','ready','in_progress','deployed','rolled_back']),
  environment: z.enum(['development','staging','production']),
  planned_date: z.string().optional().or(z.literal('')),
  actual_date: z.string().optional().or(z.literal('')),
  release_notes: z.string().optional().or(z.literal('')),
  product_id: z.string().optional().or(z.literal('')),
  project_id: z.string().optional().or(z.literal('')),
})
type ReleaseFormValues = z.infer<typeof releaseSchema>

export function ReleaseFormDialog({ open, onOpenChange, products, projects, currentUserId, release, onCreated }: any) {
  const router = useRouter(); const isEdit = !!release
  const defaults = {
    name: release?.name ?? '', version: release?.version ?? '',
    status: (release?.status as ReleaseFormValues['status']) ?? 'planning',
    environment: (release?.environment as ReleaseFormValues['environment']) ?? 'production',
    planned_date: release?.planned_date ?? '', actual_date: release?.actual_date ?? '',
    release_notes: release?.release_notes ?? '', product_id: release?.product_id ?? '', project_id: release?.project_id ?? '',
  }
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<ReleaseFormValues>({ resolver: zodResolver(releaseSchema), defaultValues: defaults })
  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const status = watch('status'); const environment = watch('environment')
  const productId = watch('product_id'); const projectId = watch('project_id')

  const onSubmit = async (values: ReleaseFormValues) => {
    const payload = {
      name: values.name, version: values.version, status: values.status, environment: values.environment,
      planned_date: values.planned_date || null, actual_date: values.actual_date || null,
      release_notes: values.release_notes || null, product_id: values.product_id || null, project_id: values.project_id || null,
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('releases')
    if (isEdit && release) {
      const { error } = await table.update(payload).eq('id', release.id)
      if (error) { toast.error(error.message); return }
      toast.success('Release updated')
    } else {
      const { data, error } = await table.insert({ ...payload, owner_id: currentUserId }).select('id').single()
      if (error) { toast.error(error.message); return }
      toast.success('Release created'); if (data?.id && onCreated) onCreated(data.id)
    }
    onOpenChange(false); router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Release' : 'New Release'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Name *</Label><Input {...register('name')} placeholder="Q3 Platform Update" />{errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}</div>
            <div className="space-y-1.5"><Label>Version *</Label><Input {...register('version')} placeholder="v2.4.0" />{errors.version && <p className="text-xs text-red-500">{errors.version.message}</p>}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as ReleaseFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="planning">Planning</SelectItem><SelectItem value="ready">Ready</SelectItem><SelectItem value="in_progress">In Progress</SelectItem><SelectItem value="deployed">Deployed</SelectItem><SelectItem value="rolled_back">Rolled Back</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Environment</Label>
              <Select value={environment} onValueChange={v => setValue('environment', v as ReleaseFormValues['environment'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="development">Development</SelectItem><SelectItem value="staging">Staging</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Planned Date</Label><Input type="date" {...register('planned_date')} /></div>
            <div className="space-y-1.5"><Label>Actual Date</Label><Input type="date" {...register('actual_date')} /></div>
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
          <div className="space-y-1.5"><Label>Release Notes</Label><Textarea rows={4} {...register('release_notes')} placeholder="What's new in this release?" /></div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Create Release'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
