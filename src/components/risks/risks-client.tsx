// src/components/risks/risks-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { cn, getStatusBadgeColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RiskHeatmap } from './risk-heatmap'
import { RiskFormDialog } from './risk-form-dialog'

export interface RiskRow {
  id: string; title: string; category: string; status: string
  probability: number; impact: number; severity: number
  owner_name: string | null; product_name: string | null; project_name: string | null
  due_date: string | null; mitigation_plan: string | null
}

interface Props {
  risks: RiskRow[]
  products: { id: string; name: string }[]
  projects: { id: string; name: string }[]
  profiles: { id: string; full_name: string | null }[]
  currentUserId: string
  canCreate: boolean
}

const SEV_LABEL = (s: number) => s >= 20 ? 'Critical' : s >= 15 ? 'Very High' : s >= 9 ? 'High' : s >= 4 ? 'Medium' : 'Low'
const SEV_COLOR = (s: number) => s >= 20 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : s >= 15 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : s >= 9 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'

const CAT_LABELS: Record<string,string> = { technical:'Technical', business:'Business', operational:'Operational', financial:'Financial', compliance:'Compliance', external:'External' }
const STATUS_LABELS: Record<string,string> = { identified:'Identified', assessed:'Assessed', mitigated:'Mitigated', accepted:'Accepted', closed:'Closed' }

export function RisksClient({ risks, products, projects, profiles, currentUserId, canCreate }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch]         = useState('')
  const [catFilter, setCat]         = useState('all')
  const [statusFilter, setStatus]   = useState('open')
  const [heatmapFilter, setHeatmap] = useState<{ p: number; i: number } | null>(null)
  const [showHeatmap, setShowHeatmap] = useState(true)

  useEffect(() => { if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true) }, [searchParams, canCreate])

  const filtered = useMemo(() => {
    return risks.filter(r => {
      if (search && !r.title.toLowerCase().includes(search.toLowerCase())) return false
      if (catFilter !== 'all' && r.category !== catFilter) return false
      if (statusFilter === 'open' && ['closed','accepted'].includes(r.status)) return false
      if (statusFilter !== 'all' && statusFilter !== 'open' && r.status !== statusFilter) return false
      if (heatmapFilter && (r.probability !== heatmapFilter.p || r.impact !== heatmapFilter.i)) return false
      return true
    })
  }, [risks, search, catFilter, statusFilter, heatmapFilter])

  return (
    <div className="space-y-5">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Risks', value: risks.length, color: 'text-foreground' },
          { label: 'Critical (≥20)', value: risks.filter(r=>r.severity>=20).length, color: 'text-red-500' },
          { label: 'High (9-19)', value: risks.filter(r=>r.severity>=9&&r.severity<20).length, color: 'text-orange-500' },
          { label: 'Open', value: risks.filter(r=>!['closed','accepted'].includes(r.status)).length, color: 'text-blue-500' },
        ].map(({ label, value, color }) => (
          <Card key={label}><CardContent className="p-4"><p className={`text-2xl font-bold ${color}`}>{value}</p><p className="text-xs text-muted-foreground">{label}</p></CardContent></Card>
        ))}
      </div>

      {/* Heatmap */}
      {showHeatmap && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Risk Heatmap</CardTitle>
              <div className="flex gap-2">
                {heatmapFilter && (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setHeatmap(null)}>
                    Clear filter
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowHeatmap(false)}>Hide</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <RiskHeatmap
              risks={risks.filter(r => !['closed','accepted'].includes(r.status))}
              onCellClick={(p, i) => setHeatmap(heatmapFilter?.p === p && heatmapFilter?.i === i ? null : { p, i })}
            />
          </CardContent>
        </Card>
      )}
      {!showHeatmap && <Button variant="outline" size="sm" onClick={() => setShowHeatmap(true)}>Show Heatmap</Button>}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search risks…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9" />
          </div>
          <Select value={catFilter} onValueChange={setCat}>
            <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {Object.entries(CAT_LABELS).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="open">Open (excl. closed)</SelectItem>
              {Object.entries(STATUS_LABELS).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Log Risk</Button>}
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} of {risks.length} risks{heatmapFilter ? ` (filtered by P${heatmapFilter.p}×I${heatmapFilter.i})` : ''}</p>

      {/* Risk list */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <ShieldAlert className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No risks found</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Log first risk</Button>}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.sort((a,b) => b.severity - a.severity).map(risk => (
            <Link key={risk.id} href={`/risks/${risk.id}`}>
              <div className="flex items-start gap-4 rounded-lg border bg-card px-4 py-3 hover:border-primary/50 hover:shadow-sm transition-all">
                <div className="h-10 w-1 rounded-full shrink-0" style={{ backgroundColor: risk.severity>=20?'#ef4444':risk.severity>=15?'#f97316':risk.severity>=9?'#eab308':'#22c55e' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <p className="text-sm font-medium truncate">{risk.title}</p>
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 h-4 border-transparent shrink-0', SEV_COLOR(risk.severity))}>
                      {SEV_LABEL(risk.severity)} · {risk.severity}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                    <span>{CAT_LABELS[risk.category]}</span>
                    <span>·</span>
                    <span>P{risk.probability} × I{risk.impact}</span>
                    {risk.product_name && <><span>·</span><span>{risk.product_name}</span></>}
                    {risk.project_name && <><span>·</span><span>{risk.project_name}</span></>}
                    {risk.owner_name && <><span>·</span><span>Owner: {risk.owner_name}</span></>}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(risk.status))}>{STATUS_LABELS[risk.status]}</Badge>
                  {risk.due_date && <p className="text-[10px] text-muted-foreground mt-1">Review: {new Date(risk.due_date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</p>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <RiskFormDialog open={createOpen} onOpenChange={setCreateOpen} products={products} projects={projects} profiles={profiles} currentUserId={currentUserId} />
    </div>
  )
}
