// src/components/reports/reports-client.tsx
// Generates structured summary reports from live Supabase data, exportable as CSV/PDF.
'use client'

import { useState } from 'react'
import { FileBarChart, FileSpreadsheet, Download, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn, getStatusBadgeColor } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

const REPORT_TYPES = [
  { key: 'executive', label: 'Executive Summary', icon: '📊', desc: 'Portfolio-wide health & KPIs' },
  { key: 'project',   label: 'Project Report',    icon: '📁', desc: 'Status, progress & milestones' },
  { key: 'product',   label: 'Product Report',    icon: '📦', desc: 'Health, KPIs & team' },
  { key: 'ticket',    label: 'Ticket Report',     icon: '🎫', desc: 'SLA performance & volume' },
  { key: 'risk',      label: 'Risk Report',       icon: '⚠️', desc: 'Heatmap & mitigation status' },
]

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return
  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export function ReportsClient({ products, projects, tickets, risks }: any) {
  const [activeReport, setActiveReport] = useState<string | null>(null)

  const exportCsv = (type: string) => {
    if (type === 'project') downloadCsv('projects.csv', projects.map((p:any) => ({ Name: p.name, Status: p.status, Priority: p.priority, Completion: `${p.completion_percentage}%`, EndDate: p.end_date ?? '' })))
    if (type === 'product') downloadCsv('products.csv', products.map((p:any) => ({ Name: p.name, Status: p.status, Health: p.health_status })))
    if (type === 'ticket') downloadCsv('tickets.csv', tickets.map((t:any) => ({ Number: `TKT-${t.ticket_number}`, Title: t.title, Status: t.status, Priority: t.priority, SLABreached: t.sla_breached })))
    if (type === 'risk') downloadCsv('risks.csv', risks.map((r:any) => ({ Title: r.title, Category: r.category, Severity: r.severity, Status: r.status })))
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORT_TYPES.map(rt => (
          <Card key={rt.key} className={cn('cursor-pointer hover:border-primary/50 transition-colors', activeReport === rt.key && 'border-primary')} onClick={() => setActiveReport(rt.key)}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{rt.icon}</span>
                {rt.key !== 'executive' && (
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); exportCsv(rt.key) }}>
                    <Download className="h-3 w-3 mr-1" />CSV
                  </Button>
                )}
              </div>
              <CardTitle className="text-sm">{rt.label}</CardTitle>
              <CardDescription className="text-xs">{rt.desc}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      {activeReport && (
        <Card className="print:shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">{REPORT_TYPES.find(r=>r.key===activeReport)?.label}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5 mr-1.5" />Print / PDF</Button>
          </CardHeader>
          <CardContent>
            {activeReport === 'executive' && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Products" value={products.length} />
                <Stat label="Active Projects" value={projects.filter((p:any)=>p.status==='active').length} />
                <Stat label="Open Tickets" value={tickets.filter((t:any)=>['open','in_progress','pending'].includes(t.status)).length} />
                <Stat label="Open Risks" value={risks.filter((r:any)=>!['closed','accepted'].includes(r.status)).length} />
              </div>
            )}
            {activeReport === 'project' && (
              <div className="space-y-2">
                {projects.map((p:any) => (
                  <div key={p.id} className="flex items-center justify-between border-b py-2 text-sm">
                    <span className="font-medium">{p.name}</span>
                    <div className="flex gap-2 items-center">
                      <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(p.status))}>{p.status}</Badge>
                      <span className="text-muted-foreground text-xs">{p.completion_percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {activeReport === 'product' && (
              <div className="space-y-2">
                {products.map((p:any) => (
                  <div key={p.id} className="flex items-center justify-between border-b py-2 text-sm">
                    <span className="font-medium">{p.name}</span>
                    <Badge variant="outline" className={cn('text-[10px] border-transparent', getStatusBadgeColor(p.status))}>{p.health_status}</Badge>
                  </div>
                ))}
              </div>
            )}
            {activeReport === 'ticket' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <Stat label="Total" value={tickets.length} />
                  <Stat label="Open" value={tickets.filter((t:any)=>['open','in_progress','pending'].includes(t.status)).length} />
                  <Stat label="SLA Breached" value={tickets.filter((t:any)=>t.sla_breached).length} color="text-red-500" />
                </div>
              </div>
            )}
            {activeReport === 'risk' && (
              <div className="space-y-2">
                {risks.sort((a:any,b:any)=>b.severity-a.severity).slice(0,10).map((r:any) => (
                  <div key={r.id} className="flex items-center justify-between border-b py-2 text-sm">
                    <span className="font-medium">{r.title}</span>
                    <span className="text-xs text-muted-foreground">Severity {r.severity}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Stat({ label, value, color = 'text-foreground' }: { label: string; value: number; color?: string }) {
  return <div className="text-center rounded-lg bg-muted/40 p-3"><p className={cn('text-2xl font-bold', color)}>{value}</p><p className="text-xs text-muted-foreground mt-0.5">{label}</p></div>
}
