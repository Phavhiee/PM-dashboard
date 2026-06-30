// src/components/risks/risk-form-dialog.tsx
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

const riskSchema = z.object({
  title:             z.string().min(1).max(300),
  description:       z.string().max(3000).optional().or(z.literal('')),
  category:          z.enum(['technical','business','operational','financial','compliance','external']),
  status:            z.enum(['identified','assessed','mitigated','accepted','closed']),
  probability:       z.string(),
  impact:            z.string(),
  product_id:        z.string().optional().or(z.literal('')),
  project_id:        z.string().optional().or(z.literal('')),
  owner_id:          z.string().optional().or(z.literal('')),
  mitigation_plan:   z.string().max(5000).optional().or(z.literal('')),
  contingency_plan:  z.string().max(5000).optional().or(z.literal('')),
  due_date:          z.string().optional().or(z.literal('')),
})
type RiskFormValues = z.infer<typeof riskSchema>

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  products: { id: string; name: string }[]
  projects: { id: string; name: string }[]
  profiles: { id: string; full_name: string | null }[]
  currentUserId: string
  risk?: {
    id: string; title: string; description: string | null; category: string; status: string
    probability: number; impact: number; product_id: string | null; project_id: string | null
    owner_id: string | null; mitigation_plan: string | null; contingency_plan: string | null; due_date: string | null
  }
  onCreated?: (id: string) => void
}

export function RiskFormDialog({ open, onOpenChange, products, projects, profiles, currentUserId, risk, onCreated }: Props) {
  const router = useRouter()
  const isEdit = !!risk

  const defaults = {
    title: risk?.title ?? '', description: risk?.description ?? '',
    category: (risk?.category as RiskFormValues['category']) ?? 'technical',
    status: (risk?.status as RiskFormValues['status']) ?? 'identified',
    probability: String(risk?.probability ?? 3), impact: String(risk?.impact ?? 3),
    product_id: risk?.product_id ?? '', project_id: risk?.project_id ?? '',
    owner_id: risk?.owner_id ?? currentUserId,
    mitigation_plan: risk?.mitigation_plan ?? '', contingency_plan: risk?.contingency_plan ?? '',
    due_date: risk?.due_date ?? '',
  }

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<RiskFormValues>({ resolver: zodResolver(riskSchema), defaultValues: defaults })

  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line

  const category = watch('category'); const status = watch('status')
  const probability = watch('probability'); const impact = watch('impact')
  const productId = watch('product_id'); const projectId = watch('project_id')
  const ownerId = watch('owner_id')

  const severity = (parseInt(probability) || 1) * (parseInt(impact) || 1)

  const onSubmit = async (values: RiskFormValues) => {
    const payload = {
      title: values.title, description: values.description || null,
      category: values.category, status: values.status,
      probability: parseInt(values.probability), impact: parseInt(values.impact),
      product_id: values.product_id || null, project_id: values.project_id || null,
      owner_id: values.owner_id || currentUserId,
      mitigation_plan: values.mitigation_plan || null,
      contingency_plan: values.contingency_plan || null,
      due_date: values.due_date || null,
    }
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('risks')
    if (isEdit && risk) {
      const { error } = await table.update(payload).eq('id', risk.id)
      if (error) { toast.error(error.message); return }
      toast.success('Risk updated')
    } else {
      const { data, error } = await table.insert(payload).select('id').single()
      if (error) { toast.error(error.message); return }
      toast.success('Risk logged')
      if (data?.id && onCreated) onCreated(data.id)
    }
    onOpenChange(false); router.refresh()
  }

  const severityColor = severity >= 20 ? 'text-red-500' : severity >= 15 ? 'text-orange-500' : severity >= 9 ? 'text-yellow-600' : 'text-green-600'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{isEdit ? 'Edit Risk' : 'Log Risk'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Title <span className="text-red-500">*</span></Label>
            <Input placeholder="What could go wrong?" {...register('title')} />
            {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={3} {...register('description')} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={v => setValue('category', v as RiskFormValues['category'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                  <SelectItem value="operational">Operational</SelectItem>
                  <SelectItem value="financial">Financial</SelectItem>
                  <SelectItem value="compliance">Compliance</SelectItem>
                  <SelectItem value="external">External</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={v => setValue('status', v as RiskFormValues['status'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="identified">Identified</SelectItem>
                  <SelectItem value="assessed">Assessed</SelectItem>
                  <SelectItem value="mitigated">Mitigated</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Owner</Label>
              <Select value={ownerId} onValueChange={v => setValue('owner_id', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name ?? p.id.slice(0,8)}{p.id === currentUserId ? ' (me)' : ''}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {/* Probability + Impact + Severity */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Probability (1-5)</Label>
              <Select value={probability} onValueChange={v => setValue('probability', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1,2,3,4,5].map(n => <SelectItem key={n} value={String(n)}>{n} — {['Very Low','Low','Medium','High','Very High'][n-1]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Impact (1-5)</Label>
              <Select value={impact} onValueChange={v => setValue('impact', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1,2,3,4,5].map(n => <SelectItem key={n} value={String(n)}>{n} — {['Negligible','Minor','Moderate','Major','Catastrophic'][n-1]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity Score</Label>
              <div className="h-10 flex items-center px-3 rounded-md border bg-muted">
                <span className={`text-lg font-bold ${severityColor}`}>{severity}</span>
                <span className="text-xs text-muted-foreground ml-2">/ 25</span>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Product</Label>
              <Select value={productId} onValueChange={v => setValue('product_id', v)}>
                <SelectTrigger><SelectValue placeholder="— None —" /></SelectTrigger>
                <SelectContent><SelectItem value="">— None —</SelectItem>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={v => setValue('project_id', v)}>
                <SelectTrigger><SelectValue placeholder="— None —" /></SelectTrigger>
                <SelectContent><SelectItem value="">— None —</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Mitigation Plan</Label>
            <Textarea rows={3} placeholder="How will you reduce this risk?" {...register('mitigation_plan')} />
          </div>
          <div className="space-y-1.5">
            <Label>Contingency Plan</Label>
            <Textarea rows={2} placeholder="If the risk occurs, what's the backup plan?" {...register('contingency_plan')} />
          </div>
          <div className="space-y-1.5">
            <Label>Review Date</Label>
            <Input type="date" {...register('due_date')} />
          </div>
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{isEdit ? 'Save' : 'Log Risk'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
