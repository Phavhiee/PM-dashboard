// src/components/docs/docs-client.tsx
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Plus, Search, FileText } from 'lucide-react'
import Link from 'next/link'
import { cn, formatDate, getStatusBadgeColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { DocumentFormDialog } from './document-form-dialog'

const TYPE_ICONS: Record<string,string> = { prd:'📋', brd:'📊', sop:'📖', meeting_notes:'📝', technical:'⚙️', other:'📄' }
const TYPE_LABELS: Record<string,string> = { prd:'PRD', brd:'BRD', sop:'SOP', meeting_notes:'Meeting Notes', technical:'Technical', other:'Other' }
const STATUS_LABELS: Record<string,string> = { draft:'Draft', review:'In Review', approved:'Approved', archived:'Archived' }

export function DocsClient({ docs, products, projects, currentUserId, canCreate }: any) {
  const searchParams = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch]         = useState('')
  const [typeFilter, setType]       = useState('all')
  const [statusFilter, setStatus]   = useState('all')

  useEffect(() => { if (searchParams.get('new') === '1' && canCreate) setCreateOpen(true) }, [searchParams, canCreate])

  const filtered = useMemo(() => docs.filter((d: any) => {
    if (search && !d.title.toLowerCase().includes(search.toLowerCase()) && !d.tags?.some((t: string) => t.toLowerCase().includes(search.toLowerCase()))) return false
    if (typeFilter !== 'all' && d.type !== typeFilter) return false
    if (statusFilter !== 'all' && d.status !== statusFilter) return false
    return true
  }), [docs, search, typeFilter, statusFilter])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative flex-1 min-w-[160px] max-w-xs"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search docs…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-9" /></div>
          <Select value={typeFilter} onValueChange={setType}><SelectTrigger className="h-9 w-40"><SelectValue placeholder="Type" /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem>{Object.entries(TYPE_LABELS).map(([v,l]) => <SelectItem key={v} value={v}>{TYPE_ICONS[v]} {l}</SelectItem>)}</SelectContent></Select>
          <Select value={statusFilter} onValueChange={setStatus}><SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{Object.entries(STATUS_LABELS).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
        </div>
        {canCreate && <Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />New Doc</Button>}
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} of {docs.length} documents</p>
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 border border-dashed rounded-lg">
          <FileText className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-muted-foreground font-semibold">No documents found</p>
          {canCreate && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" />Create first doc</Button>}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc: any) => (
            <Link key={doc.id} href={`/docs/${doc.id}`}>
              <div className="group flex flex-col gap-3 rounded-xl border bg-card p-4 hover:border-primary/50 hover:shadow-md transition-all h-full">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xl">{TYPE_ICONS[doc.type]}</span>
                  <div className="flex gap-1 flex-wrap">
                    <Badge variant="outline" className="text-[10px]">{TYPE_LABELS[doc.type]}</Badge>
                    <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(doc.status))}>{STATUS_LABELS[doc.status]}</Badge>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold group-hover:text-primary transition-colors line-clamp-2">{doc.title}</p>
                  {doc.product_name && <p className="text-xs text-muted-foreground mt-1">📦 {doc.product_name}</p>}
                  {doc.project_name && <p className="text-xs text-muted-foreground">📁 {doc.project_name}</p>}
                </div>
                {doc.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1">{doc.tags.slice(0,3).map((t: string) => <span key={t} className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{t}</span>)}</div>
                )}
                <p className="text-[10px] text-muted-foreground">v{doc.current_version} · Updated {formatDate(doc.updated_at)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
      <DocumentFormDialog open={createOpen} onOpenChange={setCreateOpen} products={products} projects={projects} currentUserId={currentUserId} />
    </div>
  )
}
