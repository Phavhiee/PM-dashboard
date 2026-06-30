// src/components/products/products-client.tsx
// Client shell: search/filter state + create dialog trigger.
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, LayoutGrid, LayoutList } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ProductCard } from './product-card'
import { ProductFormDialog } from './product-form-dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn, getStatusBadgeColor, getHealthColor } from '@/lib/utils'
import { HEALTH_COLORS } from '@/lib/dashboard'
import Link from 'next/link'

interface Category { id: string; name: string }
interface ProductRow {
  id: string; name: string; description: string | null; status: string; health_status: string
  tech_stack: string[]; category_name: string | null; owner_name: string | null
  owner_avatar: string | null; open_tickets: number; open_tasks: number
  project_count: number; target_date: string | null; category_id: string | null
}

interface Props {
  products: ProductRow[]
  categories: Category[]
  canCreate: boolean
}

const STATUS_LABELS: Record<string, string> = {
  planning: 'Planning', active: 'Active', archived: 'Archived', sunset: 'Sunset',
}

const HEALTH_LABELS: Record<string, string> = {
  healthy: 'Healthy', at_risk: 'At Risk', critical: 'Critical', unknown: 'Unknown',
}

export function ProductsClient({ products, categories, canCreate }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [healthFilter, setHealthFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')

  // Auto-open create dialog if ?new=1
  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true)
  }, [searchParams, canCreate])

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) &&
          !(p.description?.toLowerCase().includes(search.toLowerCase()))) return false
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (healthFilter !== 'all' && p.health_status !== healthFilter) return false
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false
      return true
    })
  }, [products, search, statusFilter, healthFilter, categoryFilter])

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9"
            />
          </div>

          {/* Status */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
              <SelectItem value="sunset">Sunset</SelectItem>
            </SelectContent>
          </Select>

          {/* Health */}
          <Select value={healthFilter} onValueChange={setHealthFilter}>
            <SelectTrigger className="h-9 w-36">
              <SelectValue placeholder="Health" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All health</SelectItem>
              <SelectItem value="healthy">🟢 Healthy</SelectItem>
              <SelectItem value="at_risk">🟡 At Risk</SelectItem>
              <SelectItem value="critical">🔴 Critical</SelectItem>
              <SelectItem value="unknown">⚪ Unknown</SelectItem>
            </SelectContent>
          </Select>

          {/* Category */}
          {categories.length > 0 && (
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* View toggle */}
          <div className="flex rounded-md border">
            <Button
              variant="ghost"
              size="icon"
              className={cn('h-9 w-9 rounded-r-none', view === 'grid' && 'bg-muted')}
              onClick={() => setView('grid')}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn('h-9 w-9 rounded-l-none border-l', view === 'list' && 'bg-muted')}
              onClick={() => setView('list')}
              aria-label="List view"
            >
              <LayoutList className="h-4 w-4" />
            </Button>
          </div>

          {canCreate && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              New Product
            </Button>
          )}
        </div>
      </div>

      {/* Count */}
      <p className="text-xs text-muted-foreground">
        {filtered.length} of {products.length} product{products.length !== 1 ? 's' : ''}
      </p>

      {/* Grid view */}
      {view === 'grid' && (
        <>
          {filtered.length === 0 ? (
            <EmptyState canCreate={canCreate} onNew={() => setCreateOpen(true)} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </>
      )}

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
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Health</TableHead>
                    <TableHead className="text-right">Projects</TableHead>
                    <TableHead className="text-right">Tickets</TableHead>
                    <TableHead>Target Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer" onClick={() => router.push(`/products/${p.id}`)}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: HEALTH_COLORS[p.health_status] ?? '#94a3b8' }}
                          />
                          <span className="font-medium text-sm">{p.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.category_name ?? '—'}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(p.status))}>
                          {STATUS_LABELS[p.status] ?? p.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={cn('text-xs font-medium', getHealthColor(p.health_status))}>
                          {HEALTH_LABELS[p.health_status] ?? p.health_status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-xs">{p.project_count}</TableCell>
                      <TableCell className="text-right">
                        <span className={cn('text-xs', p.open_tickets > 5 ? 'text-orange-500 font-medium' : 'text-muted-foreground')}>
                          {p.open_tickets}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {p.target_date
                          ? new Date(p.target_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {/* Create dialog */}
      <ProductFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        categories={categories}
      />
    </div>
  )
}

function EmptyState({ canCreate, onNew }: { canCreate: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-lg border border-dashed">
      <p className="text-lg font-semibold text-muted-foreground">No products found</p>
      <p className="text-sm text-muted-foreground">
        {canCreate ? 'Create your first product to get started.' : 'No products match your filters.'}
      </p>
      {canCreate && (
        <Button onClick={onNew} className="mt-1">
          <Plus className="mr-1.5 h-4 w-4" />
          New Product
        </Button>
      )}
    </div>
  )
}
