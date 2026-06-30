// src/components/projects/projects-client.tsx
// Client shell: search / filter state, view switcher, create dialog.
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, LayoutGrid, AlignJustify } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ProjectKanban } from './project-kanban'
import { ProjectFormDialog } from './project-form-dialog'
import { cn, getStatusBadgeColor, getPriorityBadge, formatDate } from '@/lib/utils'
import { PROJECT_STATUS_COLORS } from '@/lib/dashboard'

interface Product { id: string; name: string }
interface ProjectRow {
  id: string; name: string; description: string | null; status: string; priority: string
  completion_percentage: number; end_date: string | null; start_date: string | null
  product_id: string | null; product_name: string | null; owner_name: string | null
  budget: number | null; budget_used: number
}

interface Props {
  projects: ProjectRow[]
  products: Product[]
  canCreate: boolean
}

const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning', active: 'Active', at_risk: 'At Risk',
  delayed: 'Delayed', completed: 'Completed', cancelled: 'Cancelled',
}
const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
}

export function ProjectsClient({ projects, products, canCreate }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [productFilter, setProductFilter] = useState(searchParams.get('product') ?? 'all')
  const [view, setView] = useState<'list' | 'kanban'>('list')

  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true)
  }, [searchParams, canCreate])

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (priorityFilter !== 'all' && p.priority !== priorityFilter) return false
      if (productFilter !== 'all' && p.product_id !== productFilter) return false
      return true
    })
  }, [projects, search, statusFilter, priorityFilter, productFilter])

  const defaultProductId = searchParams.get('product') ?? undefined

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search projects…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="h-9 w-32">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {products.length > 0 && (
            <Select value={productFilter} onValueChange={setProductFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder="Product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All products</SelectItem>
                {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-md border">
            <Button
              variant="ghost" size="icon"
              className={cn('h-9 w-9 rounded-r-none', view === 'list' && 'bg-muted')}
              onClick={() => setView('list')} aria-label="List view"
            >
              <AlignJustify className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className={cn('h-9 w-9 rounded-l-none border-l', view === 'kanban' && 'bg-muted')}
              onClick={() => setView('kanban')} aria-label="Kanban view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
          {canCreate && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> New Project
            </Button>
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} of {projects.length} project{projects.length !== 1 ? 's' : ''}
      </p>

      {/* List view */}
      {view === 'list' && (
        <>
          {filtered.length === 0 ? (
            <EmptyState canCreate={canCreate} onNew={() => setCreateOpen(true)} />
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead className="text-right">Budget</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/projects/${p.id}`)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: PROJECT_STATUS_COLORS[p.status] ?? '#94a3b8' }}
                          />
                          <span className="text-sm font-medium">{p.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(p.status))}>
                          {STATUS_LABELS[p.status] ?? p.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getPriorityBadge(p.priority))}>
                          {PRIORITY_LABELS[p.priority] ?? p.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <Progress
                            value={p.completion_percentage}
                            className={cn(
                              'flex-1 h-1.5',
                              p.status === 'at_risk' || p.status === 'delayed' ? '[&>div]:bg-orange-500' :
                              p.status === 'completed' ? '[&>div]:bg-green-500' : ''
                            )}
                          />
                          <span className="text-xs text-muted-foreground w-8 text-right shrink-0">
                            {p.completion_percentage}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {p.product_name ?? '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.end_date ? (
                          <span className={cn(
                            new Date(p.end_date) < new Date() && p.status !== 'completed'
                              ? 'text-red-500 font-medium' : 'text-muted-foreground'
                          )}>
                            {formatDate(p.end_date, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {p.budget ? `$${p.budget.toLocaleString()}` : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {/* Kanban view */}
      {view === 'kanban' && (
        <>
          {filtered.length === 0 ? (
            <EmptyState canCreate={canCreate} onNew={() => setCreateOpen(true)} />
          ) : (
            <ProjectKanban projects={filtered} />
          )}
        </>
      )}

      <ProjectFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        products={products}
        defaultProductId={defaultProductId}
      />
    </div>
  )
}

function EmptyState({ canCreate, onNew }: { canCreate: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-lg border border-dashed">
      <p className="text-lg font-semibold text-muted-foreground">No projects found</p>
      <p className="text-sm text-muted-foreground">
        {canCreate ? 'Create your first project to get started.' : 'No projects match your filters.'}
      </p>
      {canCreate && (
        <Button onClick={onNew} className="mt-1">
          <Plus className="mr-1.5 h-4 w-4" /> New Project
        </Button>
      )}
    </div>
  )
}
