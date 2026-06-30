// src/components/decisions/decision-form-dialog.tsx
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

const decisionSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().optional().or(z.literal('')),
  decision_date: z.string().min(1),
  impact: z.enum(['low','medium','high','critical']),
  status: z.enum(['proposed','decided','implemented','reversed']),
  reason: z.string().optional().or(z.literal('')),
  alternatives_considered: z.string().optional().or(z.literal('')),
  product_id: z.string().optional().or(z.literal('')),
  project_id: z.string().optional().or(z.literal('')),
})
type DecisionFormValues = z.infer<typeof decisionSchema>

export function DecisionFormDialog({ open, onOpenChange, products, projects, currentUserId, decision, onCreated }: any) {
  const router = useRouter(); const isEdit = !!decision
  const defaults = {
    title: decision?.title ?? '', description: decision?.description ?? '',
    decision_date: decision?.decision_date ?? new Date().toISOString().split('T')[0],
    impact: (decision?.impact as DecisionFormValues['impact']) ?? 'medium',
    status: (decision?.status as DecisionFormValues['status']) ?? 'decided',
    reason: decision?.reason ?? '', alternatives_considered: decision?.alternatives_considered ?? '',
    product_id: decision?.product_id ?? '', project_id: decision?.project_id ?? '',
  }
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<DecisionFormValues>({ resolver: zodResolver(decisionSchema), defaultValues: defaults })
  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const impact = watch('impact'); const status = watch('status')
  const productId = watch('product_id'); const projectId = watch('project_id')

  const onSubmit = async (values: DecisionFormValues) => {
    const payload = {
      title: values.title, description: values.description || null, decision_date: values.decision_date,
      impact: values.impact, status: values.status, reason: values.reason || null,
      alternatives_considered: values.alternatives_considered || null,
      product_id: values.product_id || null, project_id: values.project_id || null,
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('decisions')
    if (isEdit && decision) {
      const { error } = await table.update(payload).eq('id', decision.id)
      if (error) { toast.error(error.message); return }
      toast.success('Decision updated')
    } else {
      const { data, error } = await table.insert({ ...payload, owner_id: currentUserId }).select('id').single()
      if (error) { toast.error(error.message); return }
      toast.success('Decision logged'); if (data?.id && onCreated) onCreated(data.id)
    }
    onOpenChange(false); router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Decision' : 'Log Decision'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5"><Label>Title *</Label><Input {...register('title')} placeholder="What was decided?" />{errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}</div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea rows={3} {...register('description')} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Decision Date</Label><Input type="date" {...register('decision_date')} /></div>
            <div className="space-y-1.5"><Label>Impact</Label>
              <Select value={impact} onValueChange={v => setValue('impact', v as DecisionFormValues['impact'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="critical">Critical</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as DecisionFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="proposed">Proposed</SelectItem><SelectItem value="decided">Decided</SelectItem><SelectItem value="implemented">Implemented</SelectItem><SelectItem value="reversed">Reversed</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Reason / Rationale</Label><Textarea rows={3} {...register('reason')} placeholder="Why was this decision made?" /></div>
          <div className="space-y-1.5"><Label>Alternatives Considered</Label><Textarea rows={2} {...register('alternatives_considered')} /></div>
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
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Log Decision'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
