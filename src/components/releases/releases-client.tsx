// src/components/releases/releases-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Rocket } from 'lucide-react'
import Link from 'next/link'
import { cn, formatDate, getStatusBadgeColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ReleaseFormDialog } from './release-form-dialog'

const STATUS_LABELS: Record<string,string> = { planning:'Planning', ready:'Ready', in_progress:'In Progress', deployed:'Deployed', rolled_back:'Rolled Back' }
const ENV_ICONS: Record<string,string> = { development:'🔧', staging:'🧪', production:'🚀' }

export function ReleasesClient({ releases, products, projects, currentUserId, canCreate }: any) {
  const searchParams = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [envFilter, setEnv] = useState('all')

  useEffect(() => { if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true) }, [searchParams, canCreate])

  const filtered = useMemo(() => releases.filter((r:any) => envFilter === 'all' || r.environment === envFilter), [releases, envFilter])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Select value={envFilter} onValueChange={setEnv}>
          <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Environment" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All environments</SelectItem><SelectItem value="production">🚀 Production</SelectItem><SelectItem value="staging">🧪 Staging</SelectItem><SelectItem value="development">🔧 Development</SelectItem></SelectContent>
        </Select>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />New Release</Button>}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <Rocket className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No releases found</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Plan first release</Button>}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r:any) => (
            <Link key={r.id} href={`/releases/${r.id}`}>
              <div className="flex flex-col gap-2 rounded-xl border bg-card p-4 hover:border-primary/50 hover:shadow-md transition-all h-full">
                <div className="flex items-start justify-between">
                  <span className="text-lg">{ENV_ICONS[r.environment]}</span>
                  <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(r.status))}>{STATUS_LABELS[r.status]}</Badge>
                </div>
                <p className="text-sm font-semibold">{r.name}</p>
                <p className="text-xs text-muted-foreground font-mono">{r.version}</p>
                {r.product_name && <p className="text-xs text-muted-foreground">📦 {r.product_name}</p>}
                {r.planned_date && <p className="text-[10px] text-muted-foreground mt-1">Planned: {formatDate(r.planned_date)}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
      <ReleaseFormDialog open={createOpen} onOpenChange={setCreateOpen} products={products} projects={projects} currentUserId={currentUserId} />
    </div>
  )
}
