// src/components/tickets/ticket-form-dialog.tsx
// SLA deadline is set automatically by a DB trigger based on priority — never set by client.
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

const ticketSchema = z.object({
  title:                z.string().min(1, 'Title is required').max(300),
  description:          z.string().min(1, 'Description is required').max(10000),
  type:                 z.enum(['bug','incident','feature_request','change_request','service_request','enhancement','uat_feedback']),
  priority:             z.enum(['low','medium','high','critical']),
  severity:             z.enum(['low','medium','high','critical']),
  product_id:           z.string().optional().or(z.literal('')),
  project_id:           z.string().optional().or(z.literal('')),
  assignee_id:          z.string().optional().or(z.literal('')),
  environment:          z.string().max(100).optional().or(z.literal('')),
  steps_to_reproduce:   z.string().max(5000).optional().or(z.literal('')),
  expected_behaviour:   z.string().max(5000).optional().or(z.literal('')),
  actual_behaviour:     z.string().max(5000).optional().or(z.literal('')),
})

type TicketFormValues = z.infer<typeof ticketSchema>

const TICKET_TYPE_LABELS = [
  { value: 'bug',             label: '🐛 Bug' },
  { value: 'incident',        label: '🔥 Incident' },
  { value: 'feature_request', label: '✨ Feature Request' },
  { value: 'change_request',  label: '🔄 Change Request' },
  { value: 'service_request', label: '🎫 Service Request' },
  { value: 'enhancement',     label: '⚡ Enhancement' },
  { value: 'uat_feedback',    label: '📋 UAT Feedback' },
]

interface Profile { id: string; full_name: string | null }
interface Project { id: string; name: string }
interface Product { id: string; name: string }

interface TicketFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  products: Product[]
  projects: Project[]
  profiles: Profile[]
  currentUserId: string
  ticket?: {
    id: string; title: string; description: string | null; type: string; priority: string
    severity: string; product_id: string | null; project_id: string | null
    assignee_id: string | null; environment: string | null
    steps_to_reproduce: string | null; expected_behaviour: string | null; actual_behaviour: string | null
  }
}

export function TicketFormDialog({
  open, onOpenChange, products, projects, profiles, currentUserId, ticket,
}: TicketFormDialogProps) {
  const router = useRouter()
  const isEdit = !!ticket

  const defaults = {
    title:              ticket?.title ?? '',
    description:        ticket?.description ?? '',
    type:               (ticket?.type as TicketFormValues['type']) ?? 'bug',
    priority:           (ticket?.priority as TicketFormValues['priority']) ?? 'medium',
    severity:           (ticket?.severity as TicketFormValues['severity']) ?? 'medium',
    product_id:         ticket?.product_id ?? '',
    project_id:         ticket?.project_id ?? '',
    assignee_id:        ticket?.assignee_id ?? '',
    environment:        ticket?.environment ?? '',
    steps_to_reproduce: ticket?.steps_to_reproduce ?? '',
    expected_behaviour: ticket?.expected_behaviour ?? '',
    actual_behaviour:   ticket?.actual_behaviour ?? '',
  }

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } =
    useForm<TicketFormValues>({ resolver: zodResolver(ticketSchema), defaultValues: defaults })

  useEffect(() => { if (open) reset(defaults) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const type = watch('type'); const priority = watch('priority')
  const severity = watch('severity'); const productId = watch('product_id')
  const projectId = watch('project_id'); const assigneeId = watch('assignee_id')

  const onSubmit = async (values: TicketFormValues) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('Not authenticated'); return }

    const payload = {
      title:              values.title,
      description:        values.description,
      type:               values.type,
      priority:           values.priority,
      severity:           values.severity,
      product_id:         values.product_id || null,
      project_id:         values.project_id || null,
      assignee_id:        values.assignee_id || null,
      environment:        values.environment || null,
      steps_to_reproduce: values.steps_to_reproduce || null,
      expected_behaviour: values.expected_behaviour || null,
      actual_behaviour:   values.actual_behaviour || null,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('tickets')
    if (isEdit && ticket) {
      const { error } = await table.update(payload).eq('id', ticket.id)
      if (error) { toast.error(error.message); return }
      toast.success('Ticket updated')
    } else {
      const { data, error } = await table
        .insert({ ...payload, reporter_id: user.id })
        .select('id, ticket_number').single()
      if (error) { toast.error(error.message); return }
      toast.success(`Ticket TKT-${data?.ticket_number} created`)
      if (data?.id) router.push(`/tickets/${data.id}`)
    }

    onOpenChange(false)
    router.refresh()
  }

  const isBugOrIncident = type === 'bug' || type === 'incident'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Ticket' : 'New Ticket'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="tk-title">Title <span className="text-red-500">*</span></Label>
            <Input id="tk-title" placeholder="Brief summary of the issue or request" {...register('title')} />
            {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="tk-desc">Description <span className="text-red-500">*</span></Label>
            <Textarea id="tk-desc" rows={4} placeholder="Detailed description…" {...register('description')} />
            {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
          </div>

          {/* Type + Priority + Severity */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={v => setValue('type', v as TicketFormValues['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TICKET_TYPE_LABELS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={v => setValue('priority', v as TicketFormValues['priority'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">🔴 Critical (4h SLA)</SelectItem>
                  <SelectItem value="high">🟠 High (8h SLA)</SelectItem>
                  <SelectItem value="medium">🟡 Medium (24h SLA)</SelectItem>
                  <SelectItem value="low">🟢 Low (72h SLA)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select value={severity} onValueChange={v => setValue('severity', v as TicketFormValues['severity'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Product + Project + Assignee */}
          <div className="grid gap-3 sm:grid-cols-3">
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
              <Label>Assignee</Label>
              <Select value={assigneeId} onValueChange={v => setValue('assignee_id', v)}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Unassigned</SelectItem>
                  {profiles.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name ?? p.id.slice(0, 8)}{p.id === currentUserId ? ' (me)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bug/Incident specific fields */}
          {isBugOrIncident && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="tk-env">Environment</Label>
                <Input id="tk-env" placeholder="e.g. Production, Chrome 125, iOS 17.4" {...register('environment')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tk-steps">Steps to Reproduce</Label>
                <Textarea id="tk-steps" rows={3} placeholder="1. Go to…&#10;2. Click…&#10;3. See error" {...register('steps_to_reproduce')} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tk-expected">Expected Behaviour</Label>
                  <Textarea id="tk-expected" rows={2} {...register('expected_behaviour')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tk-actual">Actual Behaviour</Label>
                  <Textarea id="tk-actual" rows={2} {...register('actual_behaviour')} />
                </div>
              </div>
            </>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Ticket'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
