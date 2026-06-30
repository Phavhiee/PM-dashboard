// src/components/tickets/tickets-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { cn, getStatusBadgeColor, getPriorityBadge, formatRelativeTime } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SlaBadge } from './sla-badge'
import { TicketFormDialog } from './ticket-form-dialog'

const TICKET_TYPE_ICONS: Record<string, string> = {
  bug: '🐛', incident: '🔥', feature_request: '✨', change_request: '🔄',
  service_request: '🎫', enhancement: '⚡', uat_feedback: '📋',
}
const TYPE_LABELS: Record<string, string> = {
  bug: 'Bug', incident: 'Incident', feature_request: 'Feature Request',
  change_request: 'Change Request', service_request: 'Service Request',
  enhancement: 'Enhancement', uat_feedback: 'UAT Feedback',
}
const STATUS_LABELS: Record<string, string> = {
  open: 'Open', in_progress: 'In Progress', pending: 'Pending',
  resolved: 'Resolved', closed: 'Closed', cancelled: 'Cancelled',
}

export interface TicketRow {
  id: string; ticket_number: number; title: string; type: string; status: string
  priority: string; severity: string; sla_deadline: string | null; sla_breached: boolean
  created_at: string; assignee_name: string | null; product_name: string | null
  project_name: string | null; resolved_at: string | null
}

interface Profile { id: string; full_name: string | null }
interface Project { id: string; name: string }
interface Product { id: string; name: string }

interface Props {
  tickets: TicketRow[]
  products: Product[]
  projects: Project[]
  profiles: Profile[]
  currentUserId: string
  canCreate: boolean
}

export function TicketsClient({ tickets, products, projects, profiles, currentUserId, canCreate }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch]         = useState('')
  const [statusFilter, setStatus]   = useState(searchParams.get('filter') === 'sla_breached' ? 'breached' : 'all')
  const [typeFilter, setType]       = useState('all')
  const [priorityFilter, setPrio]   = useState('all')
  const [productFilter, setProduct] = useState(searchParams.get('product') ?? 'all')

  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true)
  }, [searchParams, canCreate])

  const filtered = useMemo(() => {
    return tickets.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) &&
          !String(t.ticket_number).includes(search)) return false
      if (statusFilter === 'breached' && !t.sla_breached) return false
      if (statusFilter !== 'all' && statusFilter !== 'breached' && t.status !== statusFilter) return false
      if (typeFilter !== 'all' && t.type !== typeFilter) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (productFilter !== 'all' && t.product_name !== productFilter) return false
      return true
    })
  }, [tickets, search, statusFilter, typeFilter, priorityFilter, productFilter])

  const breachedCount = tickets.filter(t => t.sla_breached && !['resolved','closed'].includes(t.status)).length
  const openCount     = tickets.filter(t => ['open','in_progress','pending'].includes(t.status)).length
  const productNames  = [...new Set(tickets.map(t => t.product_name).filter(Boolean))] as string[]

  return (
    <div className="flex flex-col gap-5">
      {/* SLA breach banner */}
      {breachedCount > 0 && (
        <div
          onClick={() => setStatus('breached')}
          className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800/40 px-4 py-3 cursor-pointer hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
        >
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            {breachedCount} ticket{breachedCount > 1 ? 's have' : ' has'} breached SLA
          </p>
          <span className="ml-auto text-xs text-red-600 hover:underline">Filter to breached →</span>
        </div>
      )}

      {/* Quick stats */}
      <div className="flex gap-4 text-sm">
        <button onClick={() => setStatus('all')} className={cn('text-muted-foreground hover:text-foreground', statusFilter === 'all' && 'text-foreground font-semibold')}>
          All ({tickets.length})
        </button>
        <button onClick={() => setStatus('open')} className={cn('text-muted-foreground hover:text-foreground', statusFilter === 'open' && 'text-foreground font-semibold')}>
          Open ({openCount})
        </button>
        {breachedCount > 0 && (
          <button onClick={() => setStatus('breached')} className={cn('text-red-500 hover:text-red-600', statusFilter === 'breached' && 'font-semibold')}>
            Breached ({breachedCount})
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search tickets or TKT-#…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9" />
          </div>
          <Select value={typeFilter} onValueChange={setType}>
            <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{TICKET_TYPE_ICONS[v]} {l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPrio}>
            <SelectTrigger className="h-9 w-32"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="critical">🔴 Critical</SelectItem>
              <SelectItem value="high">🟠 High</SelectItem>
              <SelectItem value="medium">🟡 Medium</SelectItem>
              <SelectItem value="low">🟢 Low</SelectItem>
            </SelectContent>
          </Select>
          {productNames.length > 0 && (
            <Select value={productFilter} onValueChange={setProduct}>
              <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Product" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All products</SelectItem>
                {productNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        {canCreate && (
          <Button size="sm" onClick={() => setCreateOpen(true)} className="shrink-0">
            <Plus className="mr-1.5 h-4 w-4" /> New Ticket
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} of {tickets.length} ticket{tickets.length !== 1 ? 's' : ''}</p>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-lg border border-dashed">
          <p className="text-muted-foreground font-semibold">No tickets found</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />New Ticket</Button>}
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Ticket #</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>SLA</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Opened</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(t => {
                const isResolved = ['resolved','closed'].includes(t.status)
                return (
                  <TableRow
                    key={t.id}
                    className={cn('cursor-pointer', t.sla_breached && !isResolved && 'bg-red-50/50 dark:bg-red-950/10')}
                    onClick={() => router.push(`/tickets/${t.id}`)}
                  >
                    <TableCell>
                      <span className="font-mono text-xs text-muted-foreground">
                        TKT-{t.ticket_number}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      <p className="text-sm font-medium truncate">{t.title}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm" title={TYPE_LABELS[t.type]}>{TICKET_TYPE_ICONS[t.type]}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(t.status))}>
                        {STATUS_LABELS[t.status] ?? t.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(t.priority))}>
                        {t.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <SlaBadge deadline={t.sla_deadline} breached={t.sla_breached} resolved={isResolved} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{t.assignee_name ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{t.product_name ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatRelativeTime(t.created_at)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <TicketFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        products={products} projects={projects} profiles={profiles}
        currentUserId={currentUserId}
      />
    </div>
  )
}
